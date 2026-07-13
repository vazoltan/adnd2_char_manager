import { Router, Request, Response } from 'express';
import { getDatabase } from '../database';
import { v4 as uuidv4 } from 'uuid';
import { ARMORS_DATABASE, capDexBonusForArmor, calculateDexterityModifiers } from '../rules/adnd2e';

const router = Router();

// Get all equipment for a character
router.get('/:characterId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;

  try {
    const equipment = db.prepare(
      'SELECT * FROM character_equipment WHERE character_id = ? ORDER BY item_type, name'
    ).all(characterId);
    res.json(equipment);
  } catch (error) {
    res.status(500).json({ error: 'Hiba a felszerelés lekérésekor' });
  }
});

// Add equipment item
router.post('/:characterId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const id = uuidv4();

  const {
    item_type, name, weight, quantity, value, damage_s_m, damage_l,
    speed_factor, armor_class_bonus, is_equipped, description
  } = req.body;

  try {
    db.prepare(`
      INSERT INTO character_equipment (
        id, character_id, item_type, name, weight, quantity, value,
        damage_s_m, damage_l, speed_factor, armor_class_bonus, is_equipped, description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, characterId, item_type, name, weight || 0, quantity || 1, value || 0,
      damage_s_m, damage_l, speed_factor, armor_class_bonus || 0,
      is_equipped ? 1 : 0, description
    );

    res.status(201).json({ id, message: 'Tárgy sikeresen hozzáadva' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a tárgy hozzáadásakor' });
  }
});

// Update equipment item
router.put('/:characterId/:itemId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId, itemId } = req.params;

  const fields = ['item_type', 'name', 'weight', 'quantity', 'value', 'damage_s_m',
    'damage_l', 'speed_factor', 'armor_class_bonus', 'is_equipped', 'description'];

  const updates: string[] = [];
  const values: any[] = [];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'Nincs módosítandó adat' });
  }

  values.push(itemId, characterId);

  try {
    const result = db.prepare(
      `UPDATE character_equipment SET ${updates.join(', ')} WHERE id = ? AND character_id = ?`
    ).run(...values);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Tárgy nem található' });
    }

    res.json({ message: 'Tárgy sikeresen frissítve' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a tárgy frissítésekor' });
  }
});

// Delete equipment item
router.delete('/:characterId/:itemId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId, itemId } = req.params;

  try {
    const result = db.prepare(
      'DELETE FROM character_equipment WHERE id = ? AND character_id = ?'
    ).run(itemId, characterId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Tárgy nem található' });
    }

    res.json({ message: 'Tárgy sikeresen törölve' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a tárgy törlésekor' });
  }
});

// Toggle equipped status — also recalculates character AC with maxDexBonus cap
router.patch('/:characterId/:itemId/toggle-equip', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId, itemId } = req.params;

  try {
    const item = db.prepare(
      'SELECT * FROM character_equipment WHERE id = ? AND character_id = ?'
    ).get(itemId, characterId) as any;

    if (!item) {
      return res.status(404).json({ error: 'Tárgy nem található' });
    }

    const newEquipped = item.is_equipped ? 0 : 1;

    db.prepare(
      'UPDATE character_equipment SET is_equipped = ? WHERE id = ?'
    ).run(newEquipped, itemId);

    // Recalculate character AC based on equipped armor + DEX (with maxDexBonus cap)
    const equippedArmors = db.prepare(
      "SELECT * FROM character_equipment WHERE character_id = ? AND item_type = 'armor' AND is_equipped = 1"
    ).all(characterId) as any[];

    const character = db.prepare('SELECT * FROM characters WHERE id = ?').get(characterId) as any;
    if (character) {
      const dexMod = calculateDexterityModifiers(character.dexterity);
      let armorBaseValue = 10;
      let shieldBonus = 0;
      let bodyArmorMaxDex: number | null = null;

      for (const eq of equippedArmors) {
        const armorData = ARMORS_DATABASE.find(a => a.name === eq.name);
        if (armorData) {
          if (armorData.id === 'shield') {
            shieldBonus = armorData.baseAC;
          } else {
            armorBaseValue = armorData.baseAC;
            bodyArmorMaxDex = armorData.maxDexBonus;
          }
        }
      }

      const effectiveDexAC = bodyArmorMaxDex !== null
        ? capDexBonusForArmor(dexMod.defensiveAdjustment, bodyArmorMaxDex)
        : dexMod.defensiveAdjustment;

      const newAC = armorBaseValue + shieldBonus + effectiveDexAC;

      db.prepare('UPDATE characters SET armor_class = ? WHERE id = ?')
        .run(newAC, characterId);
    }

    res.json({ message: 'Felszerelési állapot frissítve', is_equipped: !!newEquipped });
  } catch (error) {
    console.error('Toggle equip error:', error);
    res.status(500).json({ error: 'Hiba a felszerelési állapot frissítésekor', details: String(error) });
  }
});

// Get total weight
router.get('/:characterId/weight', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;

  try {
    const result = db.prepare(
      'SELECT COALESCE(SUM(weight * quantity), 0) as total_weight FROM character_equipment WHERE character_id = ?'
    ).get(characterId) as any;

    res.json({ totalWeight: result.total_weight });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a súly számításakor' });
  }
});

export default router;
