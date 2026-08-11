import { Router, Request, Response } from 'express';
import { getDatabase } from '../database';
import { v4 as uuidv4 } from 'uuid';
import { rollD20, rollDice, getCombatModifiers, getStrDamageBonus } from '../rules/combat';
import { getKitCombatBonuses } from '../rules/kit_bonuses';
import { broadcastCharacterRoll } from '../adventure';

const router = Router();

// Általános dobás logolás (képzettségpróbák, tolvajképességek, stb.) —
// beszúrja a combat_log-ba ÉS broadcastolja a kaland-szobába, ha a karakter szobában van.
router.post('/:characterId/log', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const { action_type, roll_type, natural_roll, total, target, result, weapon_name, notes, modifiers } = req.body;

  try {
    const character = db.prepare('SELECT * FROM characters WHERE id = ?').get(characterId) as any;
    if (!character) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    // A kliens által küldött módosítók (pl. faji/kaszt bónusz mentődobásnál) JSON-ként tárolva
    const modifiersJson = Array.isArray(modifiers) && modifiers.length > 0 ? JSON.stringify(modifiers) : '[]';

    const logId = uuidv4();
    db.prepare(`
      INSERT INTO combat_log (id, character_id, action_type, roll_type, natural_roll, modifiers, total, target, weapon_name, result, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      logId, characterId,
      action_type || 'custom',
      roll_type || 'd20',
      natural_roll ?? null,
      modifiersJson,
      total ?? null,
      target ?? null,
      weapon_name || null,
      result || '',
      notes || null
    );

    const entry = db.prepare('SELECT * FROM combat_log WHERE id = ?').get(logId);
    broadcastCharacterRoll(characterId, entry);

    res.json({ id: logId, entry });
  } catch (error) {
    console.error('Roll log error:', error);
    res.status(500).json({ error: 'Hiba a dobás naplózásakor' });
  }
});

// Get combat log for a character
router.get('/:characterId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const { limit } = req.query;

  try {
    const query = `SELECT * FROM combat_log WHERE character_id = ? ORDER BY created_at DESC LIMIT ?`;
    const logs = db.prepare(query).all(characterId, parseInt(limit as string) || 50);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Hiba a harci napló lekérésekor' });
  }
});

// Roll attack
router.post('/:characterId/attack', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const { weapon_id, weapon_name, heavy_armor_penalty, range_category, range_distance, natural_roll: clientNaturalRoll, total: clientTotal, result: clientResult, modifiers: clientModifiers } = req.body;

  try {
    const character = db.prepare('SELECT * FROM characters WHERE id = ?').get(characterId) as any;
    if (!character) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    const weaponType: 'melee' | 'missile' = req.body.weapon_type || 'melee';

    // Kit bonus applied to attack rolls
    let kitAttackBonus = 0;
    if (character.kit && character.class_name) {
      const kitBonuses = getKitCombatBonuses(character.class_name, character.kit);
      if (kitBonuses.attackBonus) kitAttackBonus = kitBonuses.attackBonus;
    }

    const modifiers = getCombatModifiers(character, weaponType);
    if (kitAttackBonus !== 0) {
      modifiers.modifiersList.push({ name: 'Kit bónusz', value: kitAttackBonus, source: character.kit });
      modifiers.totalModifier += kitAttackBonus;
    }

    // Heavy armor penalty for non-warrior classes (sent from client)
    const heavyArmorPenalty = heavy_armor_penalty || 0;
    if (heavyArmorPenalty !== 0) {
      modifiers.modifiersList.push({ name: 'Nehéz páncél', value: heavyArmorPenalty, source: 'Páncélzat' });
      modifiers.totalModifier += heavyArmorPenalty;
    }

    // Range modifier for missile weapons (sent from client)
    if (range_category && range_category !== 'out_of_range') {
      const rangeModifiers: Record<string, number> = {
        point_blank: 2,
        short: 0,
        medium: -2,
        long: -5,
      };
      const rangeMod = rangeModifiers[range_category] || 0;
      if (rangeMod !== 0) {
        const label: Record<string, string> = {
          point_blank: 'Pusztító távolság',
          short: 'Közel',
          medium: 'Közepes',
          long: 'Távol',
        };
        modifiers.modifiersList.push({
          name: `Távolság (${label[range_category] || range_category})`,
          value: rangeMod,
          source: `Távolság: ${range_distance}yd`,
        });
        modifiers.totalModifier += rangeMod;
      }
    }
    // A kliens már dobott (hogy a harc oldal és a közös napló ugyanazt mutassa) —
    // használjuk az értékeit, csak külső hívásnál dobunk szerver oldalon.
    const naturalRoll = typeof clientNaturalRoll === 'number' ? clientNaturalRoll : rollD20();
    const total = typeof clientTotal === 'number' ? clientTotal : naturalRoll + modifiers.totalModifier;
    const thac0 = character.thac0 || 20;

    const isCrit = naturalRoll === 20;
    const isFumble = naturalRoll === 1;
    
    // THAC0 rendszer: acHit = THAC0 - total
    // Ha acHit <= 0, minden AC-t eltalál
    // Ha acHit > 0, csak az adott AC-t vagy magasabbat találja el
    const acHit = thac0 - total;
    const hitsAny = acHit <= 0;

    let result = clientResult || '';
    if (!result) {
      if (isCrit) result = 'KRITIKUS TALÁLAT!';
      else if (isFumble) result = 'Természetes 1 - Elhibázás!';
      else if (hitsAny) result = `Találat! Üti a(z) ${acHit} AC-t vagy jobbat!`;
      else result = `Találat! Üti a(z) ${acHit} AC-t vagy rosszabbat!`;
    }

    // Ha a kliens küldte a módosítóit (amiket ő számolt, pl. fegyver képzettség, aktív képesség),
    // azokat tároljuk, hogy a napló chip-jei egyezzenek az összeggel.
    const attackModifiersJson = Array.isArray(clientModifiers) && clientModifiers.length > 0
      ? JSON.stringify(clientModifiers)
      : JSON.stringify(modifiers.modifiersList);

    const logId = uuidv4();
    db.prepare(`
      INSERT INTO combat_log (id, character_id, action_type, roll_type, natural_roll, modifiers, total, target, weapon_name, result)
      VALUES (?, ?, 'attack', 'd20', ?, ?, ?, ?, ?, ?)
    `).run(logId, characterId, naturalRoll, attackModifiersJson, total, `AC ${acHit}`, weapon_name, result);

    const entry = db.prepare('SELECT * FROM combat_log WHERE id = ?').get(logId);
    broadcastCharacterRoll(characterId, entry);

    res.json({
      id: logId,
      naturalRoll,
      modifiers: modifiers.modifiersList,
      total,
      thac0,
      acHit,
      hitsAny,
      result,
      isCrit,
      isFumble,
    });
  } catch (error) {
    console.error('Attack roll error:', error);
    res.status(500).json({ error: 'Hiba a támadásdobás során' });
  }
});

// Roll damage
router.post('/:characterId/damage', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const { weapon_id, weapon_name, damage_dice, natural_roll: clientBaseRoll, total: clientDamageTotal, result: clientResult } = req.body;

  try {
    const character = db.prepare('SELECT * FROM characters WHERE id = ?').get(characterId) as any;
    if (!character) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    const dice = damage_dice || '1d8';
    // A kliens már dobott (hogy a harc oldal és a közös napló ugyanazt mutassa) —
    // használjuk az értékeit, csak külső hívásnál dobunk szerver oldalon.
    const baseDamage = typeof clientBaseRoll === 'number' ? clientBaseRoll : rollDice(dice);
    // Automatikus STR sebzés bónusz számítás a PHB táblázat alapján
    const strDmgBonus = getStrDamageBonus(character.strength, character.strength_exceptional);

    // Kit bonus applied to damage
    let kitDmgBonus = 0;
    if (character.kit && character.class_name) {
      const kitBonuses = getKitCombatBonuses(character.class_name, character.kit);
      if (kitBonuses.damageBonus) kitDmgBonus = kitBonuses.damageBonus;
    }

    const totalDamage = typeof clientDamageTotal === 'number' ? clientDamageTotal : Math.max(0, baseDamage + strDmgBonus + kitDmgBonus);

    const dmgModifiers = [{ name: 'Erő sebzés', value: strDmgBonus, source: `STR ${character.strength}` }];
    if (kitDmgBonus !== 0) {
      dmgModifiers.push({ name: 'Kit bónusz', value: kitDmgBonus, source: character.kit });
    }

    // Ha a kliens küldött eredményszöveget (amit a Harc oldalon látott), azt tároljuk —
    // különben szerver oldalon állítjuk elő.
    const dmgResultStr = clientResult || `${dice}: ${baseDamage}${strDmgBonus !== 0 ? ` + ${strDmgBonus}` : ''}${kitDmgBonus !== 0 ? ` + ${kitDmgBonus} (kit)` : ''} = ${totalDamage} sebzés`;

    const logId = uuidv4();
    db.prepare(`
      INSERT INTO combat_log (id, character_id, action_type, roll_type, natural_roll, modifiers, total, weapon_name, result)
      VALUES (?, ?, 'damage', ?, ?, ?, ?, ?, ?)
    `).run(logId, characterId, dice, baseDamage, JSON.stringify(dmgModifiers), totalDamage, weapon_name, dmgResultStr);

    const entry = db.prepare('SELECT * FROM combat_log WHERE id = ?').get(logId);
    broadcastCharacterRoll(characterId, entry);

    res.json({
      id: logId,
      baseDamage,
      strBonus: strDmgBonus,
      kitDmgBonus,
      totalDamage,
      dice,
    });
  } catch (error) {
    console.error('Damage roll error:', error);
    res.status(500).json({ error: 'Hiba a sebzésdobás során' });
  }
});

// Log initiative roll
router.post('/:characterId/initiative', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const { d10, speed_factor, dex_bonus, kit_bonus, armor_penalty, total, weapon_name } = req.body;

  try {
    const modifiers = [
      { name: 'Fegyver sebesség', value: speed_factor, source: weapon_name || '' },
      { name: 'Ügyesség', value: dex_bonus, source: 'DEX' },
    ];
    if (kit_bonus && kit_bonus !== 0) {
      modifiers.push({ name: 'Kit bónusz', value: kit_bonus, source: 'Kit' });
    }
    if (armor_penalty && armor_penalty !== 0) {
      modifiers.push({ name: 'Páncél mozgás', value: armor_penalty, source: 'Páncél' });
    }

    let resultStr = `Kezdeményezés: 1d10(${d10}) + sebesség(+${speed_factor})`;
    // A DEX bónusz a kezdeményezésnél levonás (alacsonyabb = korábban cselekszik),
    // a kliens már negált értéket küld (pl. DEX 18 → -2), így a jel helyesen jelenik meg.
    if (dex_bonus !== 0) resultStr += ` ${dex_bonus > 0 ? '+' : '-'} DEX(${Math.abs(dex_bonus)})`;
    if (kit_bonus && kit_bonus !== 0) resultStr += ` + Kit(${kit_bonus >= 0 ? '+' : ''}${kit_bonus})`;
    if (armor_penalty && armor_penalty !== 0) resultStr += ` + Páncél(+${armor_penalty})`;
    resultStr += ` = ${total}`;

    const logId = uuidv4();
    db.prepare(`
      INSERT INTO combat_log (id, character_id, action_type, roll_type, natural_roll, modifiers, total, weapon_name, result)
      VALUES (?, ?, 'initiative', 'd10', ?, ?, ?, ?, ?)
    `).run(logId, characterId, d10, JSON.stringify(modifiers), total, weapon_name || '', resultStr);

    const entry = db.prepare('SELECT * FROM combat_log WHERE id = ?').get(logId);
    broadcastCharacterRoll(characterId, entry);

    res.json({ id: logId });
  } catch (error) {
    console.error('Initiative log error:', error);
    res.status(500).json({ error: 'Hiba a kezdeményezés naplózásakor' });
  }
});

// Clear combat log
router.delete('/:characterId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;

  try {
    db.prepare('DELETE FROM combat_log WHERE character_id = ?').run(characterId);
    res.json({ message: 'Harci napló törölve' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a harci napló törlésekor' });
  }
});

export default router;
