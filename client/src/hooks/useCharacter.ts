import { useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { api } from '../services/api';
import type { Character } from '../types';

interface UseCharacterResult {
  character: Character | null;
  loading: boolean;
  error: string | null;
}

/**
 * Custom hook that returns cached character data instantly if available,
 * and refetches in the background when navigating between tabs.
 * 
 * - First render: returns cached data immediately (no loading state)
 * - Then fetches fresh data in background and updates cache
 * - If no cache: shows loading state, fetches, updates cache
 */
export function useCharacter(id: string | undefined): UseCharacterResult {
  const cache = useStore((s) => s.characterCache);
  const setCached = useStore((s) => s.setCachedCharacter);

  const [loading, setLoading] = useState(!id || !cache[id]);
  const [error, setError] = useState<string | null>(null);

  // Get initial value from cache synchronously
  const cached: Character | null = id ? cache[id] ?? null : null;

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetch = async () => {
      setLoading(true);
      setError(null);
      try {
        const char = await api.getCharacter(id);
        if (!cancelled) {
          setCached(id, char);
          setLoading(false);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Hiba a karakter betöltésekor');
          setLoading(false);
        }
      }
    };

    fetch();

    return () => { cancelled = true; };
  }, [id, setCached]);

  // If we have cached data, show it immediately even while loading
  if (cached && loading) {
    return { character: cached, loading: true, error: null };
  }

  return { character: cached, loading, error };
}
