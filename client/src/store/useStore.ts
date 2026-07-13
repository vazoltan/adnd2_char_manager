import { create } from 'zustand';
import type { Character, ThemeMode } from '../types';

interface AuthUser {
  id: string;
  username: string;
}

interface AppState {
  theme: ThemeMode;
  currentCharacterId: string | null;
  characters: Character[];
  characterCache: Record<string, Character>;
  isLoading: boolean;
  error: string | null;
  // Auth state
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  // Theme
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  // Characters
  setCurrentCharacter: (id: string | null) => void;
  setCharacters: (characters: Character[]) => void;
  addCharacter: (character: Character) => void;
  updateCharacter: (id: string, updates: Partial<Character>) => void;
  removeCharacter: (id: string) => void;
  setCachedCharacter: (id: string, character: Character) => void;
  getCachedCharacter: (id: string) => Character | undefined;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  // Auth actions
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
  setUser: (user: AuthUser) => void;
}

const loadTheme = (): ThemeMode => {
  if (typeof window !== 'undefined') {
    return (localStorage.getItem('adnd-theme') as ThemeMode) || 'dark';
  }
  return 'dark';
};

const loadToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('adnd-auth-token');
  }
  return null;
};

const loadUser = (): AuthUser | null => {
  if (typeof window !== 'undefined') {
    const raw = localStorage.getItem('adnd-auth-user');
    if (raw) {
      try { return JSON.parse(raw); } catch { return null; }
    }
  }
  return null;
};

export const useStore = create<AppState>((set, get) => ({
  theme: loadTheme(),
  currentCharacterId: null,
  characters: [],
  characterCache: {},
  isLoading: false,
  error: null,
  // Auth initial state
  user: loadUser(),
  token: loadToken(),
  isAuthenticated: !!(loadToken() && loadUser()),

  // Theme
  setTheme: (theme) => {
    localStorage.setItem('adnd-theme', theme);
    set({ theme });
  },

  toggleTheme: () =>
    set((state) => {
      const newTheme = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('adnd-theme', newTheme);
      return { theme: newTheme };
    }),

  // Characters
  setCurrentCharacter: (id) => set({ currentCharacterId: id }),

  setCharacters: (characters) => set({ characters }),

  addCharacter: (character) =>
    set((state) => ({
      characters: [character, ...state.characters],
      characterCache: { ...state.characterCache, [character.id]: character },
    })),

  updateCharacter: (id, updates) =>
    set((state) => ({
      characters: state.characters.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
      characterCache: state.characterCache[id]
        ? { ...state.characterCache, [id]: { ...state.characterCache[id], ...updates } }
        : state.characterCache,
    })),

  removeCharacter: (id) =>
    set((state) => {
      const { [id]: _, ...rest } = state.characterCache;
      return {
        characters: state.characters.filter((c) => c.id !== id),
        characterCache: rest,
        currentCharacterId:
          state.currentCharacterId === id ? null : state.currentCharacterId,
      };
    }),

  setCachedCharacter: (id, character) =>
    set((state) => ({
      characterCache: { ...state.characterCache, [id]: character },
    })),

  getCachedCharacter: (id) => get().characterCache[id],

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  // Auth actions
  login: (token, user) => {
    localStorage.setItem('adnd-auth-token', token);
    localStorage.setItem('adnd-auth-user', JSON.stringify(user));
    set({ token, user, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem('adnd-auth-token');
    localStorage.removeItem('adnd-auth-user');
    set({ token: null, user: null, isAuthenticated: false, characters: [], characterCache: {} });
  },

  setUser: (user) => {
    localStorage.setItem('adnd-auth-user', JSON.stringify(user));
    set({ user });
  },
}));
