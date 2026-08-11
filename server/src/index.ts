import express from 'express';
import cors from 'cors';
import path from 'path';
import http from 'http';
import { initializeDatabase } from './database';
import { initAdventureServer } from './adventure';
import authRouter from './routes/auth';
import charactersRouter from './routes/characters';
import equipmentRouter from './routes/equipment';
import combatRouter from './routes/combat';
import spellsRouter from './routes/spells';
import proficienciesRouter from './routes/proficiencies';
import adventureRouter from './routes/adventure';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Initialize database
initializeDatabase();

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/characters', charactersRouter);
app.use('/api/equipment', equipmentRouter);
app.use('/api/combat', combatRouter);
app.use('/api/spells', spellsRouter);
app.use('/api/proficiencies', proficienciesRouter);
app.use('/api/adventure', adventureRouter);

const APP_VERSION = process.env.APP_VERSION || require('../package.json').version;

// Health check
app.get('/api/health', (_, res) => {
  res.json({
    status: 'ok',
    version: APP_VERSION,
    message: 'AD&D 2E Character Manager API',
  });
});

// Serve static frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../client/dist')));
  app.get('*', (_, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
  });
}

// HTTP szerver + Socket.IO (kaland-szobák a dobáslogok valós idejű megosztásához)
const server = http.createServer(app);
initAdventureServer(server);

server.listen(PORT, () => {
  console.log(`⚔️  AD&D 2E Character Manager Server running on http://localhost:${PORT}`);
});
