import { Router, Response } from 'express';
import { getDatabase } from '../database';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { findRoomForCharacter } from '../adventure';

const router = Router();

/**
 * Egy kaland-szobában lévő karakterlap csak-olvasható lekérése.
 * Csak olyan bejelentkezett felhasználó kérheti, aki ugyanabban a
 * kaland-szobában van, mint a karakter (mesélő vagy másik játékos).
 */
router.get('/characters/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const db = getDatabase();
  const { id } = req.params;

  try {
    const room = findRoomForCharacter(id);
    if (!room) {
      return res.status(404).json({ error: 'A karakter nincs kalandban' });
    }

    const isMember = [...room.members.values()].some((m) => m.username === req.username);
    if (!isMember) {
      return res.status(403).json({ error: 'Nem vagy ennek a kalandnak a tagja' });
    }

    const character = db.prepare('SELECT * FROM characters WHERE id = ?').get(id);
    if (!character) {
      return res.status(404).json({ error: 'Karakter nem található' });
    }

    const proficiencies = db.prepare(
      'SELECT * FROM character_proficiencies WHERE character_id = ?'
    ).all(id);

    const equipment = db.prepare(
      'SELECT * FROM character_equipment WHERE character_id = ?'
    ).all(id);

    const savingThrows = db.prepare(
      'SELECT * FROM saving_throws WHERE character_id = ?'
    ).get(id);

    res.json({
      ...(character as object),
      proficiencies,
      equipment,
      savingThrows,
    });
  } catch (error) {
    console.error('Adventure character fetch error:', error);
    res.status(500).json({ error: 'Hiba a karakter lekérésekor' });
  }
});

export default router;
