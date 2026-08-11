/**
 * API Client for AD&D 2E Character Manager
 */

const API_BASE = '/api';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('adnd-auth-token');
  if (token) {
    return { 'Authorization': `Bearer ${token}` };
  }
  return {};
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
    ...(options?.headers || {}),
  } as Record<string, string>;

  const response = await fetch(`${API_BASE}${path}`, {
    headers,
    ...options,
  });
  if (!response.ok) {
    // If 401 unauthorized, clear auth and redirect
    if (response.status === 401) {
      localStorage.removeItem('adnd-auth-token');
      localStorage.removeItem('adnd-auth-user');
      window.location.href = '/';
    }
    const error = await response.json().catch(() => ({ error: 'Hálózati hiba' }));
    // Preserve validation error details for display
    const err = new Error(error.error || 'Ismeretlen hiba') as any;
    if (error.details) err.details = error.details;
    throw err;
  }
  return response.json();
}

export interface CharacterListParams {
  name?: string;
  race?: string;
  class_name?: string;
  level?: number;
}

export const api = {
  // Auth
  async register(username: string, password: string) {
    return apiFetch<{ message: string; token: string; user: { id: string; username: string } }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  async login(username: string, password: string) {
    return apiFetch<{ message: string; token: string; user: { id: string; username: string } }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  async getMe() {
    return apiFetch<{ user: { id: string; username: string } }>('/auth/me');
  },

  // Characters
  async listCharacters(params?: CharacterListParams) {
    const query = new URLSearchParams();
    if (params?.name) query.set('name', params.name);
    if (params?.race) query.set('race', params.race);
    if (params?.class_name) query.set('class_name', params.class_name);
    if (params?.level) query.set('level', String(params.level));
    const qs = query.toString();
    return apiFetch<any[]>(`/characters${qs ? `?${qs}` : ''}`);
  },

  async getCharacter(id: string) {
    return apiFetch<any>(`/characters/${id}`);
  },

  async createCharacter(data: any) {
    return apiFetch<{ id: string; message: string }>('/characters', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCharacter(id: string, data: any) {
    return apiFetch<{ message: string }>(`/characters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteCharacter(id: string) {
    return apiFetch<{ message: string }>(`/characters/${id}`, {
      method: 'DELETE',
    });
  },

  async exportCharacter(id: string) {
    // apiFetch automatikusan csatolja az Authorization headert — a nyers fetch
    // nem tette, ezért a szerver 'Hiányzó vagy érvénytelen token' hibát adott.
    return apiFetch<any>(`/characters/${id}/export`);
  },

  async importCharacter(data: any) {
    return apiFetch<{ id: string; message: string }>('/characters/import', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Health / Version
  async getHealth() {
    return apiFetch<{ status: string; version: string; message: string }>('/health');
  },

  // Equipment
  async getEquipment(characterId: string) {
    return apiFetch<any[]>(`/equipment/${characterId}`);
  },

  async addEquipment(characterId: string, data: any) {
    return apiFetch<{ id: string; message: string }>(`/equipment/${characterId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateEquipment(characterId: string, itemId: string, data: any) {
    return apiFetch<{ message: string }>(`/equipment/${characterId}/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteEquipment(characterId: string, itemId: string) {
    return apiFetch<{ message: string }>(`/equipment/${characterId}/${itemId}`, {
      method: 'DELETE',
    });
  },

  async toggleEquip(characterId: string, itemId: string) {
    return apiFetch<{ message: string; is_equipped: boolean }>(
      `/equipment/${characterId}/${itemId}/toggle-equip`,
      { method: 'PATCH' }
    );
  },

  async getTotalWeight(characterId: string) {
    return apiFetch<{ totalWeight: number }>(`/equipment/${characterId}/weight`);
  },

  // Combat
  async getHpHistory(characterId: string, limit?: number) {
    const qs = limit ? `?limit=${limit}` : '';
    return apiFetch<any[]>(`/characters/${characterId}/hp-history${qs}`);
  },

  async logHpChange(characterId: string, data: { previous_hp: number; new_hp: number; max_hp: number; source?: string; notes?: string }) {
    return apiFetch<{ message: string }>(`/characters/${characterId}/hp-history`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async clearHpHistory(characterId: string) {
    return apiFetch<{ message: string; deleted: number }>(`/characters/${characterId}/hp-history`, {
      method: 'DELETE',
    });
  },

  async getCombatLog(characterId: string, limit?: number) {
    const qs = limit ? `?limit=${limit}` : '';
    return apiFetch<any[]>(`/combat/${characterId}${qs}`);
  },

  async rollAttack(characterId: string, data: { weapon_id?: string; weapon_name: string; weapon_type?: 'melee' | 'missile'; heavy_armor_penalty?: number; range_category?: string; range_distance?: number; natural_roll?: number; total?: number; result?: string; modifiers?: { name: string; value: number; source?: string }[] }) {
    return apiFetch<any>(`/combat/${characterId}/attack`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async rollDamage(characterId: string, data: { weapon_id?: string; weapon_name: string; damage_dice: string; str_bonus?: number; natural_roll?: number; total?: number; result?: string }) {
    return apiFetch<any>(`/combat/${characterId}/damage`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async logInitiative(characterId: string, data: { d10: number; speed_factor: number; dex_bonus: number; kit_bonus?: number; armor_penalty?: number; total: number; weapon_name?: string }) {
    return apiFetch<any>(`/combat/${characterId}/initiative`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async clearCombatLog(characterId: string) {
    return apiFetch<{ message: string }>(`/combat/${characterId}`, {
      method: 'DELETE',
    });
  },

  // Általános dobás logolás (képzettségpróba, tolvajképesség…) — a kaland-szobába is broadcastolódik
  async logRoll(characterId: string, data: { action_type: string; roll_type?: string; natural_roll?: number; total?: number; target?: string | number; result?: string; weapon_name?: string; notes?: string; modifiers?: { name: string; value: number; source?: string }[] }) {
    return apiFetch<{ id: string }>(`/combat/${characterId}/log`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Kaland — szobatag karakterlapjának csak-olvasható lekérése (mesélői nézet)
  async getAdventureCharacter(characterId: string) {
    return apiFetch<any>(`/adventure/characters/${characterId}`);
  },

  // Spells
  async getSpells(characterId: string, type?: string) {
    const qs = type ? `?type=${type}` : '';
    return apiFetch<any[]>(`/spells/${characterId}${qs}`);
  },

  async addSpell(characterId: string, data: any) {
    return apiFetch<{ id: string; message: string }>(`/spells/${characterId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async toggleMemorize(characterId: string, spellId: string) {
    return apiFetch<{ message: string; is_memorized: boolean }>(
      `/spells/${characterId}/${spellId}/memorize`,
      { method: 'PATCH' }
    );
  },

  async deleteSpell(characterId: string, spellId: string) {
    return apiFetch<{ message: string }>(`/spells/${characterId}/${spellId}`, {
      method: 'DELETE',
    });
  },

  // Proficiencies
  async getProficiencies(characterId: string, type?: string) {
    const qs = type ? `?type=${type}` : '';
    return apiFetch<any[]>(`/proficiencies/${characterId}${qs}`);
  },

  async addProficiency(characterId: string, data: any) {
    return apiFetch<{ id: string; message: string }>(`/proficiencies/${characterId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateProficiency(characterId: string, profId: string, data: any) {
    return apiFetch<{ message: string }>(`/proficiencies/${characterId}/${profId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteProficiency(characterId: string, profId: string) {
    return apiFetch<{ message: string }>(`/proficiencies/${characterId}/${profId}`, {
      method: 'DELETE',
    });
  },
};
