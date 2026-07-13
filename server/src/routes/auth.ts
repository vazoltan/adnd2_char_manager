import { Router, Request, Response } from 'express';
import { getDatabase } from '../database';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import { generateToken, authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// REGISTER
router.post('/register', (req: Request, res: Response) => {
  const db = getDatabase();
  const { username, password } = req.body;

  // Validate input
  if (!username || typeof username !== 'string' || username.trim().length < 3) {
    return res.status(400).json({ error: 'A felhasználónév minimum 3 karakter hosszú kell legyen' });
  }

  if (username.trim().length > 50) {
    return res.status(400).json({ error: 'A felhasználónév maximum 50 karakter lehet' });
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'A jelszó minimum 6 karakter hosszú kell legyen' });
  }

  // Check if username already exists
  try {
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username.trim());
    if (existing) {
      return res.status(409).json({ error: 'Ez a felhasználónév már foglalt' });
    }

    const id = uuidv4();
    const passwordHash = bcrypt.hashSync(password, 10);

    db.prepare(
      'INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)'
    ).run(id, username.trim(), passwordHash);

    const token = generateToken(id, username.trim());

    res.status(201).json({
      message: 'Sikeres regisztráció',
      token,
      user: { id, username: username.trim() },
    });
  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ error: 'Hiba a regisztráció során' });
  }
});

// LOGIN
router.post('/login', (req: Request, res: Response) => {
  const db = getDatabase();
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Felhasználónév és jelszó kötelező' });
  }

  try {
    const user = db.prepare(
      'SELECT id, username, password_hash FROM users WHERE username = ?'
    ).get(username.trim()) as { id: string; username: string; password_hash: string } | undefined;

    if (!user) {
      return res.status(401).json({ error: 'Helytelen felhasználónév vagy jelszó' });
    }

    const validPassword = bcrypt.compareSync(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Helytelen felhasználónév vagy jelszó' });
    }

    const token = generateToken(user.id, user.username);

    res.json({
      message: 'Sikeres bejelentkezés',
      token,
      user: { id: user.id, username: user.username },
    });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: 'Hiba a bejelentkezés során' });
  }
});

// GET current user profile (requires auth)
router.get('/me', authMiddleware, (req: AuthRequest, res: Response) => {
  res.json({
    user: {
      id: req.userId,
      username: req.username,
    },
  });
});

export default router;
