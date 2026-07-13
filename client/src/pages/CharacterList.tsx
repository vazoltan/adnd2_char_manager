import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { RACE_NAMES, CLASS_NAMES } from '../rules/adnd2e';
import toast from 'react-hot-toast';

export default function CharacterList() {
  const [characters, setCharacters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState({ name: '', race: '', class_name: '' });

  const loadCharacters = async () => {
    setLoading(true);
    try {
      const data = await api.listCharacters(search);
      setCharacters(data);
    } catch {
      toast.error('Hiba a karakterek betöltésekor');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCharacters(); }, []);

  const handleSearch = () => { loadCharacters(); };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Biztosan törölni szeretnéd: ${name}?`)) return;
    try {
      await api.deleteCharacter(id);
      toast.success(`${name} törölve`);
      setCharacters((prev) => prev.filter((c) => c.id !== id));
    } catch {
      toast.error('Hiba a törlés során');
    }
  };

  const handleExport = async (id: string, name: string) => {
    try {
      const data = await api.exportCharacter(id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${name}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exportálás sikeres');
    } catch {
      toast.error('Hiba az exportálás során');
    }
  };

  const handleImport = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        const result = await api.importCharacter(data);
        toast.success('Importálás sikeres!');
        loadCharacters();
      } catch (err: any) {
        const msg = err.details?.slice(0, 5).map((d: any) => d.message).join(' | ');
        const suffix = err.details?.length > 5 ? ` (+${err.details.length - 5} további hiba)` : '';
        toast.error(msg ? msg + suffix : (err.message || 'Hiba az importálás során'), { duration: 5000 });
      }
    };
    input.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">📜 Karakterek</h1>
        <div className="flex gap-2">
          <Link to="/characters/new" className="btn-primary no-underline text-sm">➕ Új Karakter</Link>
          <button onClick={handleImport} className="btn-secondary text-sm">📥 Importálás</button>
        </div>
      </div>

      {/* Search/Filter */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Keresés név szerint..."
            value={search.name}
            onChange={(e) => setSearch({ ...search, name: e.target.value })}
            className="input-field"
          />
          <select
            value={search.race}
            onChange={(e) => setSearch({ ...search, race: e.target.value })}
            className="select-field"
          >
            <option value="">Összes faj</option>
            {Object.entries(RACE_NAMES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <select
            value={search.class_name}
            onChange={(e) => setSearch({ ...search, class_name: e.target.value })}
            className="select-field"
          >
            <option value="">Összes kaszt</option>
            {Object.entries(CLASS_NAMES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <button onClick={handleSearch} className="btn-primary">🔍 Keresés</button>
        </div>
      </div>

      {/* Character List */}
      {loading ? (
        <div className="text-center py-12 text-black font-crimson">Betöltés...</div>
      ) : characters.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-lg font-crimson text-black mb-4">Még nincsenek karakterek.</p>
          <Link to="/characters/new" className="btn-primary no-underline">⚔️ Első Karakter Létrehozása</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {characters.map((c) => (
            <div key={c.id} className="card-ornate hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start mb-2">
                <Link to={`/characters/${c.id}`} className="no-underline">
                  <h3 className="font-cinzel font-bold text-lg text-gray-900 dark:text-parchment-100 hover:text-adnd-gold transition-colors">
                    {c.name}
                  </h3>
                </Link>
                <span className="text-xs bg-adnd-red/10 text-adnd-red dark:text-adnd-gold px-2 py-1 rounded font-cinzel">
                  {c.level}. szint
                </span>
              </div>
              <div className="font-crimson text-sm text-gray-600 dark:text-gray-400 mb-3">
                {RACE_NAMES[c.race as keyof typeof RACE_NAMES] || c.race}{' '}
                {CLASS_NAMES[c.class_name as keyof typeof CLASS_NAMES] || c.class_name}
                {c.gender && ` • ${c.gender}`}
                {c.age && ` • ${c.age} év`}
              </div>
              <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                <div className="stat-box text-xs">
                  <div className="font-bold text-adnd-red dark:text-adnd-gold">{c.hit_points}</div>
                  <div className="text-black">ÉP</div>
                </div>
                <div className="stat-box text-xs">
                  <div className="font-bold text-adnd-red dark:text-adnd-gold">{c.armor_class}</div>
                  <div className="text-black">AC</div>
                </div>
                <div className="stat-box text-xs">
                  <div className="font-bold text-adnd-red dark:text-adnd-gold">{c.thac0}</div>
                  <div className="text-black">THAC0</div>
                </div>
              </div>
              <div className="flex gap-1 flex-wrap">
                <Link to={`/characters/${c.id}`} className="btn-secondary text-xs no-underline flex-1 text-center">📜 Lap</Link>
                <Link to={`/characters/${c.id}/combat`} className="btn-secondary text-xs no-underline flex-1 text-center">⚔️ Harc</Link>
                <button onClick={() => handleExport(c.id, c.name)} className="btn-secondary text-xs flex-1">💾 Export</button>
                <button onClick={() => handleDelete(c.id, c.name)} className="btn-danger text-xs flex-1">🗑️</button>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
