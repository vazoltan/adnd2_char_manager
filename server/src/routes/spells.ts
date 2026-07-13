import { Router, Request, Response } from 'express';
import { getDatabase } from '../database';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Get all spells for a character
router.get('/:characterId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const { type } = req.query;

  try {
    let query = 'SELECT * FROM character_spells WHERE character_id = ?';
    const params: any[] = [characterId];

    if (type) {
      query += ' AND spell_type = ?';
      params.push(type);
    }

    query += ' ORDER BY level, name';

    const spells = db.prepare(query).all(...params);
    res.json(spells);
  } catch (error) {
    res.status(500).json({ error: 'Hiba a varázslatok lekérésekor' });
  }
});

// Add spell to spellbook/memorization
router.post('/:characterId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const id = uuidv4();

  const {
    spell_type, name, school, level, components, casting_time,
    range, duration, area, save, description, is_memorized, is_in_spellbook
  } = req.body;

  try {
    db.prepare(`
      INSERT INTO character_spells (
        id, character_id, spell_type, name, school, level, components,
        casting_time, range, duration, area, save, description,
        is_memorized, is_in_spellbook
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, characterId, spell_type, name, school, level, components,
      casting_time, range, duration, area, save, description,
      is_memorized ? 1 : 0, is_in_spellbook !== false ? 1 : 0
    );

    res.status(201).json({ id, message: 'Varázslat sikeresen hozzáadva' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a varázslat hozzáadásakor' });
  }
});

// Toggle memorized status
router.patch('/:characterId/:spellId/memorize', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId, spellId } = req.params;

  try {
    const spell = db.prepare(
      'SELECT * FROM character_spells WHERE id = ? AND character_id = ?'
    ).get(spellId, characterId) as any;

    if (!spell) {
      return res.status(404).json({ error: 'Varázslat nem található' });
    }

    db.prepare(
      'UPDATE character_spells SET is_memorized = ? WHERE id = ?'
    ).run(spell.is_memorized ? 0 : 1, spellId);

    res.json({ message: 'Memorizálás állapot frissítve', is_memorized: !spell.is_memorized });
  } catch (error) {
    console.error('Memorize error:', error);
    res.status(500).json({ error: 'Hiba a memorizálás frissítésekor' });
  }
});

// Delete spell
router.delete('/:characterId/:spellId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId, spellId } = req.params;

  try {
    const result = db.prepare(
      'DELETE FROM character_spells WHERE id = ? AND character_id = ?'
    ).run(spellId, characterId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Varázslat nem található' });
    }

    res.json({ message: 'Varázslat sikeresen törölve' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a varázslat törlésekor' });
  }
});

// Get spell slots
router.get('/:characterId/slots', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;

  try {
    const character = db.prepare(
      'SELECT wizard_spell_slots, priest_spell_slots, level, class_name, dexterity, intelligence, wisdom FROM characters WHERE id = ?'
    ).get(characterId) as any;

    if (!character) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    res.json({
      wizard: JSON.parse(character.wizard_spell_slots || '{}'),
      priest: JSON.parse(character.priest_spell_slots || '{}'),
      level: character.level,
      className: character.class_name,
    });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a varázslat slotok lekérésekor' });
  }
});

export default router;
