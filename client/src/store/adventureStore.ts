import { create, type StoreApi } from 'zustand';
import { getAdventureSocket, disconnectAdventureSocket } from '../services/adventureSocket';

export interface AdventureMember {
  socketId: string;
  userId: string;
  username: string;
  characterId: string;
  characterName: string;
  isGM?: boolean;
}

export interface AdventureLogEntry {
  id: string;
  character_id: string;
  characterName: string;
  username: string;
  action_type: string;
  roll_type: string;
  natural_roll?: number;
  total?: number;
  /** A próba célértéke (pl. mentődobás érték, tolvajképesség %, NWP cél) */
  target?: string | number;
  weapon_name?: string;
  result?: string;
  notes?: string;
  /** JSON string — a dobás módosítói (pl. faji/kaszt bónusz) */
  modifiers?: string;
  created_at: string;
}

type AdventureStatus = 'offline' | 'connecting' | 'online';

interface AdventureState {
  status: AdventureStatus;
  roomCode: string | null;
  members: AdventureMember[];
  logs: AdventureLogEntry[];
  error: string | null;
  connect: () => void;
  disconnect: () => void;
  createRoom: (characterId?: string) => void;
  joinRoom: (code: string, characterId?: string) => void;
  leaveRoom: () => void;
  clearError: () => void;
}

import type { Socket } from 'socket.io-client';

let listenersWired = false;

type AdventureSet = StoreApi<AdventureState>['setState'];

function wireListeners(set: AdventureSet, socket: Socket) {
  if (listenersWired) return;
  listenersWired = true;

  socket.on('connect', () => set({ status: 'online', error: null }));
  socket.on('disconnect', () => set({ status: 'offline', roomCode: null, members: [], logs: [] }));
  socket.on('connect_error', (err: any) => set({ status: 'offline', error: err?.message || 'Nem sikerült csatlakozni' }));

  socket.on('adventure:created', (data: any) => set({
    status: 'online',
    roomCode: data.code,
    members: data.members || [],
    logs: data.logs || [],
    error: null,
  }));
  socket.on('adventure:joined', (data: any) => set({
    status: 'online',
    roomCode: data.code,
    members: data.members || [],
    logs: data.logs || [],
    error: null,
  }));
  socket.on('adventure:members', (data: any) => set({ members: data.members || [] }));
  socket.on('adventure:roll', (entry: AdventureLogEntry) => set((s) => ({ logs: [...s.logs, entry].slice(-200) })));
  socket.on('adventure:left', () => set({ roomCode: null, members: [], logs: [], error: null }));
  socket.on('adventure:error', (data: any) => set({ error: data?.message || 'Hiba történt' }));

  // Szoba állapot szinkron (visszanavigálás / újracsatlakozás után)
  socket.on('adventure:synced', (data: any) => set({
    status: 'online',
    roomCode: data.code,
    members: data.members || [],
    logs: data.logs || [],
    error: null,
  }));
  socket.on('adventure:sync-error', (data: any) => set({
    roomCode: null,
    members: [],
    logs: [],
    error: data?.message || 'A kaland megszakadt',
  }));
}

export const useAdventureStore = create<AdventureState>((set, get) => ({
  status: 'offline',
  roomCode: null,
  members: [],
  logs: [],
  error: null,

  connect: () => {
    const socket = getAdventureSocket();
    wireListeners(set, socket);
    // Ha már eleve csatlakozva volt (pl. másik fülön), frissítsük a státuszt
    set({ status: socket.connected ? 'online' : 'connecting', error: null });
  },

  disconnect: () => {
    disconnectAdventureSocket();
    listenersWired = false;
    set({ status: 'offline', roomCode: null, members: [], logs: [], error: null });
  },

  createRoom: (characterId?: string) => {
    const socket = getAdventureSocket();
    wireListeners(set, socket);
    if (!socket.connected) {
      set({ error: 'Nincs kapcsolat a szerverrel' });
      return;
    }
    set({ error: null });
    if (characterId) {
      socket.emit('adventure:create', { characterId });
    } else {
      socket.emit('adventure:create', {});
    }
  },

  joinRoom: (code, characterId?: string) => {
    const socket = getAdventureSocket();
    wireListeners(set, socket);
    if (!socket.connected) {
      set({ error: 'Nincs kapcsolat a szerverrel' });
      return;
    }
    set({ error: null });
    if (characterId) {
      socket.emit('adventure:join', { code, characterId });
    } else {
      socket.emit('adventure:join', { code });
    }
  },

  leaveRoom: () => {
    const socket = getAdventureSocket();
    if (socket?.connected) socket.emit('adventure:leave');
    set({ roomCode: null, members: [], logs: [], error: null });
  },

  clearError: () => set({ error: null }),
}));
