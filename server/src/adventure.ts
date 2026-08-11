import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import type { Server as HttpServer } from 'http';
import { getDatabase } from './database';

const JWT_SECRET = process.env.JWT_SECRET || 'adnd2e-secret-key-change-in-production';
const ROOM_MAX_MEMBERS = 8;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface AdventureMember {
  socketId: string;
  userId: string;
  username: string;
  characterId: string;
  characterName: string;
  isGM?: boolean;
}

interface AdventureRoom {
  code: string;
  hostSocketId: string;
  members: Map<string, AdventureMember>;
  createdAt: number;
}

let io: Server | null = null;
const rooms = new Map<string, AdventureRoom>();
// characterId -> roomCode — egy karakter egyszerre csak egy kalandban lehet
const characterRoom = new Map<string, string>();

function generateCode(): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `A${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

function getCharacter(characterId: string, userId: string): any {
  const db = getDatabase();
  return db.prepare('SELECT * FROM characters WHERE id = ? AND user_id = ?').get(characterId, userId) as any || null;
}

/** A szoba tagjaihoz tartozó karakterek legutóbbi dobás-logjai (időrendben). */
function getRoomLogs(members: AdventureMember[], limit = 60): any[] {
  const db = getDatabase();
  const characterIds = [...new Set(members.map((m) => m.characterId))];
  if (characterIds.length === 0) return [];
  const placeholders = characterIds.map(() => '?').join(', ');
  const rows = db.prepare(
    `SELECT * FROM combat_log WHERE character_id IN (${placeholders}) ORDER BY created_at DESC LIMIT ?`
  ).all(...characterIds, limit) as any[];

  const infoByChar = new Map(members.map((m) => [m.characterId, { characterName: m.characterName, username: m.username }]));
  return rows.reverse().map((row) => ({
    ...row,
    characterName: infoByChar.get(row.character_id)?.characterName || '?',
    username: infoByChar.get(row.character_id)?.username || '',
  }));
}

function membersOf(room: AdventureRoom): AdventureMember[] {
  return [...room.members.values()];
}

function sendMembers(room: AdventureRoom) {
  io?.to(`adventure:${room.code}`).emit('adventure:members', { members: membersOf(room) });
}

/** Eltávolítja a socketet az összes szobából (karakter és GM egyaránt). */
function removeSocketFromAllRooms(socket: Socket) {
  for (const [code, room] of [...rooms]) {
    if (room.members.has(socket.id)) {
      const member = room.members.get(socket.id)!;
      if (!member.isGM && member.characterId) {
        characterRoom.delete(member.characterId);
      }
      room.members.delete(socket.id);
      socket.leave(`adventure:${code}`);
      if (room.members.size === 0) rooms.delete(code);
      else sendMembers(room);
    }
  }
}

function handleCreate(socket: Socket, payload: { characterId?: string }) {
  const { characterId } = payload || {};
  const userId = socket.data.userId as string;
  const username = socket.data.username as string;
  const isGm = !characterId;

  let characterName = 'Mesélő';

  if (!isGm) {
    const character = getCharacter(characterId, userId);
    if (!character) {
      socket.emit('adventure:error', { message: 'A karakter nem található' });
      return;
    }
    characterName = character.name;
  }

  // Távolítsuk el a socketet minden korábbi szobából
  removeSocketFromAllRooms(socket);

  const code = generateCode();
  const room: AdventureRoom = {
    code,
    hostSocketId: socket.id,
    members: new Map(),
    createdAt: Date.now(),
  };
  rooms.set(code, room);

  if (!isGm) characterRoom.set(characterId, code);

  room.members.set(socket.id, {
    socketId: socket.id,
    userId,
    username,
    characterId: characterId || '',
    characterName,
    isGM: isGm,
  });
  socket.join(`adventure:${code}`);

  socket.emit('adventure:created', {
    code,
    members: membersOf(room),
    logs: getRoomLogs(membersOf(room)),
  });
}

function handleJoin(socket: Socket, payload: { code?: string; characterId?: string }) {
  const code = (payload?.code || '').trim().toUpperCase();
  const { characterId } = payload || {};
  const userId = socket.data.userId as string;
  const username = socket.data.username as string;
  const isGm = !characterId;

  if (!code) {
    socket.emit('adventure:error', { message: 'Hiányzó kód' });
    return;
  }

  let characterName = 'Mesélő';

  if (!isGm) {
    const character = getCharacter(characterId, userId);
    if (!character) {
      socket.emit('adventure:error', { message: 'A karakter nem található' });
      return;
    }
    characterName = character.name;
  }

  const room = rooms.get(code);
  if (!room) {
    socket.emit('adventure:error', { message: 'Nincs ilyen kódú kaland' });
    return;
  }
  if (room.members.size >= ROOM_MAX_MEMBERS && !room.members.has(socket.id)) {
    socket.emit('adventure:error', { message: 'A kaland megtelt' });
    return;
  }

  // Távolítsuk el a socketet minden korábbi szobából
  removeSocketFromAllRooms(socket);

  if (!isGm) characterRoom.set(characterId, code);

  room.members.set(socket.id, {
    socketId: socket.id,
    userId,
    username,
    characterId: characterId || '',
    characterName,
    isGM: isGm,
  });
  socket.join(`adventure:${code}`);

  sendMembers(room);
  socket.emit('adventure:joined', {
    code,
    members: membersOf(room),
    logs: getRoomLogs(membersOf(room)),
  });
}

function handleLeave(socket: Socket) {
  const userId = socket.data.userId as string;
  for (const [code, room] of [...rooms]) {
    const member = room.members.get(socket.id);
    if (member && member.userId === userId) {
      if (!member.isGM && member.characterId) {
        characterRoom.delete(member.characterId);
      }
      room.members.delete(socket.id);
      socket.leave(`adventure:${code}`);
      if (room.members.size === 0) rooms.delete(code);
      else sendMembers(room);
      socket.emit('adventure:left', { message: 'Kiléptél a kalandból' });
      return;
    }
  }
  socket.emit('adventure:left', { message: 'Nem voltál kalandban' });
}

/**
 * Visszasynceli a szoba aktuális állapotát a kliensnek (pl. újracsatlakozás
 * vagy visszanavigálás után). Ha a socket már nincs egyik szobában sem,
 * sync-error-t küld, hogy a kliens törölje a régi állapotot.
 */
function handleSync(socket: Socket) {
  for (const [code, room] of [...rooms]) {
    if (room.members.has(socket.id)) {
      socket.emit('adventure:synced', {
        code,
        members: membersOf(room),
        logs: getRoomLogs(membersOf(room)),
      });
      return;
    }
  }
  socket.emit('adventure:sync-error', { message: 'A kaland már nem létezik (szerver újraindult)' });
}

function handleDisconnect(socket: Socket) {
  removeSocketFromAllRooms(socket);
}

export function initAdventureServer(httpServer: HttpServer): void {
  io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      return next(new Error('Hiányzó token'));
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; username: string };
      socket.data.userId = decoded.userId;
      socket.data.username = decoded.username;
      next();
    } catch {
      next(new Error('Érvénytelen token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('adventure:create', (payload) => handleCreate(socket, payload));
    socket.on('adventure:join', (payload) => handleJoin(socket, payload));
    socket.on('adventure:leave', () => handleLeave(socket));
    socket.on('adventure:sync', () => handleSync(socket));
    socket.on('disconnect', () => handleDisconnect(socket));
  });
}

/** Megkeresi, melyik kaland-szobában van a karakter (ha van), hogy a szobatagok láthassák a lapját. */
export function findRoomForCharacter(characterId: string): AdventureRoom | null {
  const code = characterRoom.get(characterId);
  if (!code) return null;
  return rooms.get(code) || null;
}

/**
 * A combat route-ok hívják minden combat_log beszúrás után:
 * ha a karakter épp kalandban van, mindenki látja a dobást a chat-szerű logban.
 */
export function broadcastCharacterRoll(characterId: string, entry: any): void {
  if (!io) return;
  const code = characterRoom.get(characterId);
  if (!code) return;
  const room = rooms.get(code);
  if (!room) return;

  const db = getDatabase();
  const char = db.prepare(
    'SELECT c.name AS characterName, u.username FROM characters c LEFT JOIN users u ON u.id = c.user_id WHERE c.id = ?'
  ).get(characterId) as any;

  io.to(`adventure:${code}`).emit('adventure:roll', {
    ...entry,
    characterId,
    characterName: char?.characterName || '?',
    username: char?.username || '',
  });
}
