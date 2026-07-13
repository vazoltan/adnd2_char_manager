import { Router, Request, Response } from 'express';
import { getDatabase } from '../database';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Get all proficiencies for a character
router.get('/:characterId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const { type } = req.query;

  try {
    let query = 'SELECT * FROM character_proficiencies WHERE character_id = ?';
    const params: any[] = [characterId];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY type, name';

    const proficiencies = db.prepare(query).all(...params);
    res.json(proficiencies);
  } catch (error) {
    res.status(500).json({ error: 'Hiba a képzettségek lekérésekor' });
  }
});

// Add proficiency
router.post('/:characterId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId } = req.params;
  const id = uuidv4();

  const { name, type, proficiency_level, ability, modifiers } = req.body;

  try {
    db.prepare(`
      INSERT INTO character_proficiencies (id, character_id, name, type, proficiency_level, ability, modifiers)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, characterId, name, type, proficiency_level || 1, ability, modifiers || '{}');

    res.status(201).json({ id, message: 'Képzettség sikeresen hozzáadva' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a képzettség hozzáadásakor' });
  }
});

// Update proficiency level
router.put('/:characterId/:profId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId, profId } = req.params;
  const { proficiency_level, name } = req.body;

  try {
    const updates: string[] = [];
    const values: any[] = [];

    if (proficiency_level !== undefined) {
      updates.push('proficiency_level = ?');
      values.push(proficiency_level);
    }
    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'Nincs módosítandó adat' });
    }

    values.push(profId, characterId);

    const result = db.prepare(
      `UPDATE character_proficiencies SET ${updates.join(', ')} WHERE id = ? AND character_id = ?`
    ).run(...values);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Képzettség nem található' });
    }

    res.json({ message: 'Képzettség sikeresen frissítve' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a képzettség frissítésekor' });
  }
});

// Delete proficiency
router.delete('/:characterId/:profId', (req: Request, res: Response) => {
  const db = getDatabase();
  const { characterId, profId } = req.params;

  try {
    const result = db.prepare(
      'DELETE FROM character_proficiencies WHERE id = ? AND character_id = ?'
    ).run(profId, characterId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Képzettség nem található' });
    }

    res.json({ message: 'Képzettség sikeresen törölve' });
  } catch (error) {
    res.status(500).json({ error: 'Hiba a képzettség törlésekor' });
  }
});

export default router;
