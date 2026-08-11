import { Router, Request, Response } from 'express';
import { getDatabase } from '../database';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// Helper: fetch character and verify ownership in one call
function getOwnedCharacter(db: any, id: string, userId: string): any | null {
  return db.prepare('SELECT * FROM characters WHERE id = ? AND user_id = ?').get(id, userId);
}

// Get all characters with optional filters (requires auth)
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { name, race, class_name, level } = req.query;
  
  let query = 'SELECT * FROM characters WHERE is_active = 1 AND user_id = ?';
  const params: any[] = [req.userId];

  if (name) {
    query += ' AND name LIKE ?';
    params.push(`%${name}%`);
  }
  if (race) {
    query += ' AND race = ?';
    params.push(race);
  }
  if (class_name) {
    query += ' AND class_name = ?';
    params.push(class_name);
  }
  if (level) {
    query += ' AND level = ?';
    params.push(parseInt(level as string));
  }

  query += ' ORDER BY updated_at DESC';

  try {
    const characters = db.prepare(query).all(...params);
    res.json(characters);
  } catch (error) {
    res.status(500).json({ error: 'Hiba a karakterek lekérésekor' });
  }
});

// Get single character with all related data (requires auth)
router.get('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { id } = req.params;

  try {
    const character = getOwnedCharacter(db, id, req.userId!);
    if (!character) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    const proficiencies = db.prepare(
      'SELECT * FROM character_proficiencies WHERE character_id = ?'
    ).all(id);

    const equipment = db.prepare(
      'SELECT * FROM character_equipment WHERE character_id = ?'
    ).all(id);

    const spells = db.prepare(
      'SELECT * FROM character_spells WHERE character_id = ?'
    ).all(id);

    const combatLog = db.prepare(
      'SELECT * FROM combat_log WHERE character_id = ? ORDER BY created_at DESC LIMIT 50'
    ).all(id);

    const savingThrows = db.prepare(
      'SELECT * FROM saving_throws WHERE character_id = ?'
    ).get(id);

    res.json({
      ...character,
      proficiencies,
      equipment,
      spells,
      combatLog,
      savingThrows,
    });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a karakter lekérésekor' });
  }
});

// Create new character (requires auth)
router.post('/', authMiddleware, (req: AuthRequest, res: Response) => {
  // If client sends user_id, validate it matches the authenticated user
  if (req.body.user_id !== undefined && req.body.user_id !== req.userId) {
    return res.status(403).json({ error: 'Érvénytelen felhasználói azonosító. A karakter csak a saját felhasználódhoz tartozhat.' });
  }

  const db = getDatabase();
  const id = uuidv4();

  const {
    name, race, class_name, sub_class, kit, gender, age, height, weight,
    alignment, origin, backstory, experience_points, level, hit_points,
    current_hit_points, max_hit_points, strength, strength_exceptional,
    intelligence, wisdom, dexterity, constitution, charisma, gold, silver,
    copper, gemstones, weapon_slots, non_weapon_slots,
  } = req.body;

  try {
    db.prepare(`
      INSERT INTO characters (
        id, user_id, name, race, class_name, sub_class, kit, gender, age, height, weight,
        alignment, origin, backstory, experience_points, level, hit_points,
        current_hit_points, max_hit_points, strength, strength_exceptional,
        intelligence, wisdom, dexterity, constitution, charisma, gold, silver,
        copper, gemstones, weapon_slots, non_weapon_slots
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, req.userId, name, race, class_name, sub_class, kit, gender, age, height, weight,
      alignment, origin, backstory, experience_points || 0, level || 1, hit_points || 6,
      current_hit_points || hit_points || 6, max_hit_points || hit_points || 6,
      strength || 10, strength_exceptional, intelligence || 10, wisdom || 10,
      dexterity || 10, constitution || 10, charisma || 10, gold || 0, silver || 0,
      copper || 0, gemstones || 0, weapon_slots || 4, non_weapon_slots || 4
    );

    res.status(201).json({ id, message: 'Karakter sikeresen létrehozva' });
  } catch (error) {
    console.error('Error creating character:', error);
    res.status(500).json({ error: 'Hiba a karakter létrehozásakor' });
  }
});

// Update character (requires auth)
router.put('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { id } = req.params;

  const fields = [
    'name', 'race', 'class_name', 'sub_class', 'kit', 'gender', 'age', 'height', 'weight',
    'alignment', 'origin', 'backstory', 'experience_points', 'level', 'hit_points',
    'current_hit_points', 'max_hit_points', 'strength', 'strength_exceptional',
    'intelligence', 'wisdom', 'dexterity', 'constitution', 'charisma', 'gold', 'silver',
    'copper', 'gemstones', 'weapon_slots', 'non_weapon_slots', 'thac0', 'armor_class', 'movement',
    'wizard_spell_slots', 'priest_spell_slots', 'favorite_weapons', 'thief_skill_points',
  ];

  const updates: string[] = [];
  const values: any[] = [];
  let newHp: number | undefined;
  let previousHp: number | undefined;
  let maxHp: number | undefined;

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = ?`);
      values.push(req.body[field]);
    }
  }

  // Track HP changes for logging
  if (req.body.current_hit_points !== undefined) {
    newHp = req.body.current_hit_points;
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'Nincs módosítandó adat' });
  }

  updates.push("updated_at = datetime('now')");

  // Add user_id to the WHERE clause to enforce ownership
  values.push(id, req.userId);

  try {
    // Read current HP before updating, for history logging
    if (newHp !== undefined) {
      const before = db.prepare(
        'SELECT current_hit_points, max_hit_points FROM characters WHERE id = ? AND user_id = ?'
      ).get(id, req.userId) as { current_hit_points: number; max_hit_points: number } | undefined;
      if (before) {
        previousHp = before.current_hit_points;
        maxHp = before.max_hit_points;
      }
    }

    const result = db.prepare(
      `UPDATE characters SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`
    ).run(...values);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    // Log HP change if HP was updated and the value actually changed
    if (newHp !== undefined && previousHp !== undefined && maxHp !== undefined && newHp !== previousHp) {
      const change = newHp - previousHp;
      // Allow client to specify the source (e.g. 'level_up') via _hp_source meta-field
      const hpSource = req.body._hp_source || 'manual';
      const isLevelUp = hpSource === 'level_up';
      db.prepare(`
        INSERT INTO hp_history (id, character_id, previous_hp, new_hp, max_hp, change, source, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        uuidv4(),
        id,
        previousHp,
        newHp,
        maxHp,
        change,
        hpSource,
        isLevelUp ? `Szintlépés: +${change} ÉP` : (change > 0 ? 'Gyógyítás' : 'Sebzés')
      );
    }

    res.json({ message: 'Karakter sikeresen frissítve' });
  } catch (error) {
    console.error('Error updating character:', error);
    res.status(500).json({ error: 'Hiba a karakter frissítésekor' });
  }
});

// GET HP history for a character (requires auth)
router.get('/:id/hp-history', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { id } = req.params;
  const limit = parseInt(req.query.limit as string) || 50;

  try {
    // Check ownership
    if (!getOwnedCharacter(db, id, req.userId!)) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    const history = db.prepare(
      'SELECT * FROM hp_history WHERE character_id = ? ORDER BY created_at DESC LIMIT ?'
    ).all(id, limit);

    res.json(history);
  } catch (error) {
    console.error('Error fetching HP history:', error);
    res.status(500).json({ error: 'Hiba az ÉP előzmények lekérésekor' });
  }
});

// Manually log an HP change (requires auth)
router.post('/:id/hp-history', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { id } = req.params;
  const { previous_hp, new_hp, max_hp, source, notes } = req.body;

  if (previous_hp === undefined || new_hp === undefined || max_hp === undefined) {
    return res.status(400).json({ error: 'Hiányzó adatok: previous_hp, new_hp, max_hp kötelező' });
  }

  // Check ownership
  if (!getOwnedCharacter(db, id, req.userId!)) {
    return res.status(404).json({ error: 'Karakter nem található' });
  }

  const change = new_hp - previous_hp;

  try {
    db.prepare(`
      INSERT INTO hp_history (id, character_id, previous_hp, new_hp, max_hp, change, source, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), id, previous_hp, new_hp, max_hp, change, source || 'manual', notes || null);

    res.status(201).json({ message: 'ÉP változás rögzítve' });
  } catch (error) {
    console.error('Error logging HP change:', error);
    res.status(500).json({ error: 'Hiba az ÉP változás rögzítésekor' });
  }
});

// Delete non-level-up HP history entries (reset, requires auth)
router.delete('/:id/hp-history', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { id } = req.params;

  try {
    // Check ownership
    if (!getOwnedCharacter(db, id, req.userId!)) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    const result = db.prepare(
      "DELETE FROM hp_history WHERE character_id = ? AND source != 'level_up'"
    ).run(id);

    res.json({
      message: 'ÉP előzmények visszaállítva (csak szintlépések maradtak)',
      deleted: result.changes,
    });
  } catch (error) {
    console.error('Error resetting HP history:', error);
    res.status(500).json({ error: 'Hiba az ÉP előzmények törlésekor' });
  }
});

// Delete character (soft delete, requires auth)
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { id } = req.params;

  try {
    const result = db.prepare(
      "UPDATE characters SET is_active = 0, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
    ).run(id, req.userId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    res.json({ message: 'Karakter sikeresen törölve' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a karakter törlésekor' });
  }
});

// Export character as JSON (requires auth)
router.get('/:id/export', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { id } = req.params;

  try {
    const character = getOwnedCharacter(db, id, req.userId!) as Record<string, any> | undefined;
    if (!character) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    const proficiencies = db.prepare(
      'SELECT * FROM character_proficiencies WHERE character_id = ?'
    ).all(id);

    const equipment = db.prepare(
      'SELECT * FROM character_equipment WHERE character_id = ?'
    ).all(id);

    const spells = db.prepare(
      'SELECT * FROM character_spells WHERE character_id = ?'
    ).all(id);

    const combatLog = db.prepare(
      'SELECT * FROM combat_log WHERE character_id = ?'
    ).all(id);

    const savingThrows = db.prepare(
      'SELECT * FROM saving_throws WHERE character_id = ?'
    ).get(id);

    const exportData = {
      version: '1.1',
      exportDate: new Date().toISOString(),
      appVersion: APP_VERSION,
      character,
      proficiencies,
      equipment,
      spells,
      combatLog,
      savingThrows,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${character.name || 'character'}.json"`);
    res.json(exportData);
  } catch (error) {
    res.status(500).json({ error: 'Hiba az exportálás során' });
  }
});

// ============================================================
// IMPORT VALIDATION
// ============================================================

const APP_VERSION = process.env.APP_VERSION || require('../../package.json').version;

const LATEST_EXPORT_VERSION = '1.1';
const SUPPORTED_VERSIONS = ['1.0', '1.1'];

const VALID_RACES = ['ember', 'elf', 'felelf', 'torpe', 'gnom', 'felork', 'halfling'];
const VALID_CLASSES = ['fighter', 'mage', 'priest', 'rogue', 'paladin', 'ranger', 'bard', 'druid'];
const VALID_ALIGNMENTS = ['lawful_good', 'neutral_good', 'chaotic_good', 'lawful_neutral', 'true_neutral', 'chaotic_neutral', 'lawful_evil', 'neutral_evil', 'chaotic_evil'];
const VALID_PROF_TYPES = ['weapon', 'non_weapon'];
const VALID_SPELL_TYPES = ['wizard', 'priest', 'druid'];

interface ValidationError {
  field: string;
  message: string;
}

function validateCharacterData(character: any): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!character || typeof character !== 'object') {
    errors.push({ field: 'character', message: 'Hiányzó vagy érvénytelen karakter objektum' });
    return errors;
  }

  // Required string fields
  if (!character.name || typeof character.name !== 'string' || character.name.trim().length === 0) {
    errors.push({ field: 'character.name', message: 'A karakter neve kötelező' });
  } else if (character.name.length > 100) {
    errors.push({ field: 'character.name', message: 'A karakter neve maximum 100 karakter lehet' });
  }

  if (!character.race || !VALID_RACES.includes(character.race)) {
    errors.push({ field: 'character.race', message: `Érvénytelen faj: "${character.race}". Elfogadott: ${VALID_RACES.join(', ')}` });
  }

  if (!character.class_name || !VALID_CLASSES.includes(character.class_name)) {
    errors.push({ field: 'character.class_name', message: `Érvénytelen kaszt: "${character.class_name}". Elfogadott: ${VALID_CLASSES.join(', ')}` });
  }

  if (character.alignment && !VALID_ALIGNMENTS.includes(character.alignment)) {
    errors.push({ field: 'character.alignment', message: `Érvénytelen jellem: "${character.alignment}". Elfogadott: ${VALID_ALIGNMENTS.join(', ')}` });
  }

  // Numeric fields with range validation
  const numericFields: { name: string; min: number; max: number; default?: number }[] = [
    { name: 'strength', min: 3, max: 18, default: 10 },
    { name: 'intelligence', min: 3, max: 18, default: 10 },
    { name: 'wisdom', min: 3, max: 18, default: 10 },
    { name: 'dexterity', min: 3, max: 18, default: 10 },
    { name: 'constitution', min: 3, max: 18, default: 10 },
    { name: 'charisma', min: 3, max: 18, default: 10 },
    { name: 'level', min: 1, max: 20, default: 1 },
    { name: 'experience_points', min: 0, max: 999999999, default: 0 },
    { name: 'hit_points', min: 1, max: 999, default: 6 },
    { name: 'current_hit_points', min: 0, max: 999, default: 6 },
    { name: 'max_hit_points', min: 1, max: 999, default: 6 },
    { name: 'gold', min: 0, max: 9999999, default: 0 },
    { name: 'silver', min: 0, max: 9999999, default: 0 },
    { name: 'copper', min: 0, max: 9999999, default: 0 },
    { name: 'gemstones', min: 0, max: 9999999, default: 0 },
    { name: 'thac0', min: 1, max: 30, default: 20 },
    { name: 'armor_class', min: -20, max: 20, default: 10 },
    { name: 'movement', min: 1, max: 48, default: 12 },
    { name: 'weapon_slots', min: 0, max: 20, default: 4 },
    { name: 'non_weapon_slots', min: 0, max: 20, default: 4 },
  ];

  for (const field of numericFields) {
    const val = character[field.name];
    if (val !== undefined && val !== null) {
      if (typeof val !== 'number' || !Number.isFinite(val) || val < field.min || val > field.max) {
        errors.push({
          field: `character.${field.name}`,
          message: `"${field.name}" értéke ${val} érvénytelen. Elfogadott tartomány: ${field.min}-${field.max}`,
        });
      }
    }
  }

  // Optional numeric fields
  if (character.strength_exceptional !== undefined && character.strength_exceptional !== null) {
    const se = character.strength_exceptional;
    if (typeof se !== 'number' || !Number.isFinite(se) || se < 1 || se > 100) {
      errors.push({ field: 'character.strength_exceptional', message: 'Kivételes erő értéke 1-100 között lehet' });
    }
  }

  if (character.age !== undefined && character.age !== null) {
    if (typeof character.age !== 'number' || !Number.isFinite(character.age) || character.age < 0 || character.age > 9999) {
      errors.push({ field: 'character.age', message: 'Kor értéke 0-9999 között lehet' });
    }
  }

  if (character.weight !== undefined && character.weight !== null) {
    if (typeof character.weight !== 'number' || !Number.isFinite(character.weight) || character.weight < 0 || character.weight > 9999) {
      errors.push({ field: 'character.weight', message: 'Súly értéke 0-9999 között lehet' });
    }
  }

  return errors;
}

function validateProficiencies(proficiencies: any): ValidationError[] {
  const errors: ValidationError[] = [];
  if (proficiencies === undefined || proficiencies === null) return [];
  if (!Array.isArray(proficiencies)) {
    errors.push({ field: 'proficiencies', message: 'A képzettségek mező értéke érvénytelen (tömböt vártam)' });
    return errors;
  }

  proficiencies.forEach((prof, i) => {
    if (!prof.name || typeof prof.name !== 'string') {
      errors.push({ field: `proficiencies[${i}].name`, message: 'Képzettség neve kötelező' });
    }
    if (!prof.type || !VALID_PROF_TYPES.includes(prof.type)) {
      errors.push({ field: `proficiencies[${i}].type`, message: `Érvénytelen típus: "${prof.type}". Elfogadott: ${VALID_PROF_TYPES.join(', ')}` });
    }
    if (prof.proficiency_level !== undefined && prof.proficiency_level !== null) {
      if (typeof prof.proficiency_level !== 'number' || prof.proficiency_level < 1 || prof.proficiency_level > 5) {
        errors.push({ field: `proficiencies[${i}].proficiency_level`, message: 'Képzettségi szint 1-5 között lehet' });
      }
    }
  });

  return errors;
}

function validateEquipment(equipment: any): ValidationError[] {
  const errors: ValidationError[] = [];
  if (equipment === undefined || equipment === null) return [];
  if (!Array.isArray(equipment)) {
    errors.push({ field: 'equipment', message: 'A felszerelések mező értéke érvénytelen (tömböt vártam)' });
    return errors;
  }

  equipment.forEach((item, i) => {
    if (!item.name || typeof item.name !== 'string') {
      errors.push({ field: `equipment[${i}].name`, message: 'Felszerelés neve kötelező' });
    }
    if (!item.item_type || typeof item.item_type !== 'string') {
      errors.push({ field: `equipment[${i}].item_type`, message: 'Felszerelés típusa kötelező' });
    }
    if (item.weight !== undefined && item.weight !== null) {
      if (typeof item.weight !== 'number' || item.weight < 0 || item.weight > 99999) {
        errors.push({ field: `equipment[${i}].weight`, message: 'Súly 0-99999 között lehet' });
      }
    }
    if (item.quantity !== undefined && item.quantity !== null) {
      if (typeof item.quantity !== 'number' || item.quantity < 1 || item.quantity > 9999) {
        errors.push({ field: `equipment[${i}].quantity`, message: 'Mennyiség 1-9999 között lehet' });
      }
    }
    if (item.is_equipped !== undefined && item.is_equipped !== null) {
      if (![0, 1].includes(item.is_equipped)) {
        errors.push({ field: `equipment[${i}].is_equipped`, message: 'Értéke csak 0 vagy 1 lehet' });
      }
    }
  });

  return errors;
}

function validateSpells(spells: any): ValidationError[] {
  const errors: ValidationError[] = [];
  if (spells === undefined || spells === null) return [];
  if (!Array.isArray(spells)) {
    errors.push({ field: 'spells', message: 'A varázslatok mező értéke érvénytelen (tömböt vártam)' });
    return errors;
  }

  spells.forEach((spell, i) => {
    if (!spell.name || typeof spell.name !== 'string') {
      errors.push({ field: `spells[${i}].name`, message: 'Varázslat neve kötelező' });
    }
    if (!spell.spell_type || !VALID_SPELL_TYPES.includes(spell.spell_type)) {
      errors.push({ field: `spells[${i}].spell_type`, message: `Érvénytelen típus: "${spell.spell_type}". Elfogadott: ${VALID_SPELL_TYPES.join(', ')}` });
    }
    if (spell.level !== undefined && spell.level !== null) {
      if (typeof spell.level !== 'number' || spell.level < 1 || spell.level > 9) {
        errors.push({ field: `spells[${i}].level`, message: 'Varázslat szint 1-9 között lehet' });
      }
    }
    if (spell.is_memorized !== undefined && spell.is_memorized !== null) {
      if (![0, 1].includes(spell.is_memorized)) {
        errors.push({ field: `spells[${i}].is_memorized`, message: 'Értéke csak 0 vagy 1 lehet' });
      }
    }
    if (spell.is_in_spellbook !== undefined && spell.is_in_spellbook !== null) {
      if (![0, 1].includes(spell.is_in_spellbook)) {
        errors.push({ field: `spells[${i}].is_in_spellbook`, message: 'Értéke csak 0 vagy 1 lehet' });
      }
    }
  });

  return errors;
}

// ============================================================
// EXPORT/IMPORT VERSION MIGRATORS
// ============================================================

/**
 * Migrators transform imported data from an older version to the next one.
 * Each migrator receives data in version X and produces version X+1.
 * The chain runs until the data matches LATEST_EXPORT_VERSION.
 */
const EXPORT_MIGRATORS: Record<string, (data: any) => any> = {
  '1.0': (data) => ({
    ...data,
    version: '1.1',
    // 1.0 → 1.1: no breaking changes, just added appVersion to export
    // Future migrators can reshape fields, add defaults, etc.
    character: {
      ...data.character,
    },
  }),
};

/**
 * Run import data through the migrator chain to bring it up to the latest version.
 * Returns the migrated data, or throws if an unsupported version is encountered.
 */
function migrateExportData(data: any): any {
  if (!data.version) {
    throw new Error('Hiányzó verziószám az import fájlban');
  }

  if (!SUPPORTED_VERSIONS.includes(data.version)) {
    throw new Error(
      `Nem támogatott verzió: "${data.version}". Támogatott: ${SUPPORTED_VERSIONS.join(', ')}`
    );
  }

  let current = { ...data };

  while (current.version !== LATEST_EXPORT_VERSION) {
    const migrator = EXPORT_MIGRATORS[current.version];
    if (!migrator) {
      throw new Error(
        `Nem található migrátor a(z) "${current.version}" verzióhoz. ` +
        `Legfrissebb verzió: ${LATEST_EXPORT_VERSION}`
      );
    }
    current = migrator(current);
  }

  return current;
}

function validateSavingThrows(st: any): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!st) return [];
  if (typeof st !== 'object') {
    errors.push({ field: 'savingThrows', message: 'Érvénytelen mentődobás objektum' });
    return errors;
  }

  const fields = ['paralyzation', 'rod_staff_wand', 'petrification', 'breath_weapon', 'spell'];
  for (const f of fields) {
    const val = st[f];
    if (val !== undefined && val !== null) {
      if (typeof val !== 'number' || !Number.isFinite(val) || val < 1 || val > 20) {
        errors.push({ field: `savingThrows.${f}`, message: `Mentődobás értéke ${val} érvénytelen. Elfogadott: 1-20` });
      }
    }
  }

  return errors;
}

// Import character from JSON (requires auth)
router.post('/import', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  let migratedData: any;
  try {
    migratedData = migrateExportData(req.body);
  } catch (err: any) {
    return res.status(400).json({
      error: 'Importálás sikertelen',
      details: [{ field: 'version', message: err.message }],
    });
  }

  const { character, proficiencies, equipment, spells, savingThrows } = migratedData;

  if (!character) {
    return res.status(400).json({
      error: 'Importálás sikertelen',
      details: [{ field: 'character', message: 'Hiányzó karakter adat az import fájlban' }],
    });
  }

  // === Validate all sections ===
  const allErrors: ValidationError[] = [
    ...validateCharacterData(character),
    ...validateProficiencies(proficiencies),
    ...validateEquipment(equipment),
    ...validateSpells(spells),
    ...validateSavingThrows(savingThrows),
  ];

  if (allErrors.length > 0) {
    return res.status(400).json({
      error: `Importálás sikertelen: ${allErrors.length} hiba`,
      details: allErrors,
    });
  }

  const newId = uuidv4();

  try {
    // Create new character with new ID, linked to authenticated user
    const charFields = Object.keys(character).filter(k => k !== 'id' && k !== 'user_id');
    const placeholders = charFields.map(() => '?').join(', ');
    const values = charFields.map(f => character[f]);

    db.prepare(
      `INSERT INTO characters (id, user_id, ${charFields.join(', ')}) VALUES (?, ?, ${placeholders})`
    ).run(newId, req.userId, ...values);

    // Import proficiencies
    if (proficiencies && proficiencies.length > 0) {
      const insertProf = db.prepare(
        'INSERT INTO character_proficiencies (id, character_id, name, type, proficiency_level, ability, modifiers) VALUES (?, ?, ?, ?, ?, ?, ?)'
      );
      for (const prof of proficiencies) {
        insertProf.run(uuidv4(), newId, prof.name, prof.type, prof.proficiency_level, prof.ability, prof.modifiers || '{}');
      }
    }

    // Import equipment
    if (equipment && equipment.length > 0) {
      const insertEquip = db.prepare(
        'INSERT INTO character_equipment (id, character_id, item_type, name, weight, quantity, value, damage_s_m, damage_l, speed_factor, armor_class_bonus, is_equipped, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      for (const item of equipment) {
        insertEquip.run(uuidv4(), newId, item.item_type, item.name, item.weight, item.quantity, item.value, item.damage_s_m, item.damage_l, item.speed_factor, item.armor_class_bonus, item.is_equipped, item.description);
      }
    }

    // Import spells
    if (spells && spells.length > 0) {
      const insertSpell = db.prepare(
        'INSERT INTO character_spells (id, character_id, spell_type, name, school, level, components, casting_time, range, duration, area, save, description, is_memorized, is_in_spellbook) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      for (const spell of spells) {
        insertSpell.run(uuidv4(), newId, spell.spell_type, spell.name, spell.school, spell.level, spell.components, spell.casting_time, spell.range, spell.duration, spell.area, spell.save, spell.description, spell.is_memorized, spell.is_in_spellbook);
      }
    }

    // Import saving throws
    if (savingThrows) {
      db.prepare(
        'INSERT INTO saving_throws (id, character_id, paralyzation, rod_staff_wand, petrification, breath_weapon, spell) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(uuidv4(), newId, savingThrows.paralyzation, savingThrows.rod_staff_wand, savingThrows.petrification, savingThrows.breath_weapon, savingThrows.spell);
    }

    res.status(201).json({ id: newId, message: 'Karakter sikeresen importálva' });
  } catch (error) {
    console.error('Error importing character:', error);
    res.status(500).json({ error: 'Hiba az importálás során', details: [{ field: 'database', message: 'Adatbázis hiba az importálás közben' }] });
  }
});

export default router;
