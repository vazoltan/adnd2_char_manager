import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { RACE_NAMES, CLASS_NAMES } from '../rules/adnd2e';

export default function Dashboard() {
  const [characters, setCharacters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listCharacters().then(setCharacters).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="card-ornate text-center py-12">
        <h1 className="text-3xl md:text-4xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-4">
          AD&D 2nd Edition
        </h1>
        <p className="text-lg font-crimson text-gray-700 dark:text-parchment-300 mb-6">
          Karakterkezelő &mdash; Hozd létre, kezeld és használd karaktereidet!
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/characters/new" className="btn-primary text-lg no-underline">
            ⚔️ Új Karakter Létrehozása
          </Link>
          <Link to="/characters" className="btn-secondary text-lg no-underline">
            📜 Karakterek Megtekintése
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-box">
          <div className="text-3xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
            {loading ? '...' : characters.length}
          </div>
          <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">Karakter</div>
        </div>
        <div className="stat-box">
          <div className="text-3xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
            7
          </div>
          <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">Faj</div>
        </div>
        <div className="stat-box">
          <div className="text-3xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
            8
          </div>
          <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">Kaszt</div>
        </div>
        <div className="stat-box">
          <div className="text-3xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
            ∞
          </div>
          <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">Kaland</div>
        </div>
      </div>

      {/* Recent Characters */}
      {characters.length > 0 && (
        <div className="card-ornate">
          <h2 className="section-title">📜 Legutóbbi Karakterek</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {characters.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                to={`/characters/${c.id}`}
                className="block p-4 rounded-lg border border-parchment-300 dark:border-gray-600
                           hover:border-adnd-gold/50 hover:shadow-md transition-all no-underline
                           bg-white/50 dark:bg-gray-700/50"
              >
                <div className="font-cinzel font-bold text-lg text-gray-900 dark:text-parchment-100">
                  {c.name}
                </div>
                <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">
                  {RACE_NAMES[c.race as keyof typeof RACE_NAMES] || c.race}{' '}
                  {CLASS_NAMES[c.class_name as keyof typeof CLASS_NAMES] || c.class_name}
                </div>
                <div className="text-xs font-crimson text-black dark:text-black mt-1">
                  Szint: {c.level} | ÉP: {c.hit_points} | AC: {c.armor_class}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">⚔️ Harci Rendszer</h3>
          <p className="font-crimson text-sm text-gray-600 dark:text-gray-400">
            Automatikus THAC0, AC, mentődobások számítása. Támadás és sebzés dobások.
          </p>
        </div>
        <div className="card">
          <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">🧙 Varázslók & Papok</h3>
          <p className="font-crimson text-sm text-gray-600 dark:text-gray-400">
            Varázslatok kezelése, memorizálás, varázslatkönyv. Pap bonusz varázslatok.
          </p>
        </div>
        <div className="card">
          <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">🛡️ Felszerelés</h3>
          <p className="font-crimson text-sm text-gray-600 dark:text-gray-400">
            Fegyverek, páncélok, pajzsok. Automatikus teherbírás számítás.
          </p>
        </div>
        <div className="card">
          <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">📊 Tulajdonságok</h3>
          <p className="font-crimson text-sm text-gray-600 dark:text-gray-400">
            Teljes módosító számítás: STR/DEX/CON/INT/WIS/CHA. 18/xx kivételes erő.
          </p>
        </div>
        <div className="card">
          <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">🏷️ Képzettségek</h3>
          <p className="font-crimson text-sm text-gray-600 dark:text-gray-400">
            Fegyver és nem-fegyver képzettségek. Szintezés és specializáció.
          </p>
        </div>
        <div className="card">
          <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">💾 Mentés & Export</h3>
          <p className="font-crimson text-sm text-gray-600 dark:text-gray-400">
            JSON export/import. Local Storage offline támogatás. PDF nyomtatás.
          </p>
        </div>
      </div>
    </div>
  );
}
