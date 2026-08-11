import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useCharacter } from '../hooks/useCharacter';
import { WEAPONS, NON_WEAPON_PROFICIENCIES, RACE_NAMES, CLASS_NAMES, WEAPON_PROF_BONUS, WEAPON_PROF_DAMAGE_BONUS, calculateWeaponProfSlots, calculateNWPSlots, canSpecialise, canAdvanceWeaponProf, getMasteryData, getWeaponProficiencyName, getRaceAbilityModifiers } from '../rules/adnd2e';
import CharacterTabBar, { isSpellcaster } from '../components/CharacterTabBar';
import toast from 'react-hot-toast';
import type { Proficiency } from '../types';

export default function ProficienciesPage() {
  const { id } = useParams<{ id: string }>();
  const { character, loading } = useCharacter(id);
  const [proficiencies, setProficiencies] = useState<Proficiency[]>([]);
  const [loadingProfs, setLoadingProfs] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [addType, setAddType] = useState<'weapon' | 'non_weapon'>('non_weapon');
  const [selectedNWP, setSelectedNWP] = useState('');
  const [selectedWeapon, setSelectedWeapon] = useState('');
  const [customWeaponName, setCustomWeaponName] = useState('');
  const [filter, setFilter] = useState<'all' | 'weapon' | 'non_weapon'>('all');
  const [nwpRollResult, setNwpRollResult] = useState<{
    label: string; roll: number; target: number; success: boolean;
    abilityLabel: string; abilityScore: number; checkMod: number;
    raceMod: number; raceLabel: string;
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    api.getProficiencies(id)
      .then(setProficiencies)
      .catch(() => toast.error('Hiba'))
      .finally(() => setLoadingProfs(false));
  }, [id]);

  const handleAddNWP = async () => {
    if (!id || !selectedNWP) return;
    const nwp = NON_WEAPON_PROFICIENCIES.find((n) => n.id === selectedNWP);
    if (!nwp) return;
    try {
      await api.addProficiency(id, {
        name: nwp.name,
        type: 'non_weapon',
        proficiency_level: 1,
        ability: nwp.ability,
        modifiers: JSON.stringify({ difficultyClass: nwp.difficultyClass }),
      });
      const profs = await api.getProficiencies(id);
      setProficiencies(profs);
      setShowAdd(false);
      setSelectedNWP('');
      toast.success('Képzettség hozzáadva!');
    } catch {
      toast.error('Hiba');
    }
  };

  const availableWeapons = WEAPONS.filter(
    (w) => !proficiencies.find((p) => p.type === 'weapon' && p.name === getWeaponProficiencyName(w))
  );

  const handleAddWeapon = async (weaponName?: string) => {
    if (!id) return;
    const name = weaponName || customWeaponName.trim();
    if (!name) return;
    try {
      await api.addProficiency(id, {
        name,
        type: 'weapon',
        proficiency_level: 1,
        ability: 'str',
        modifiers: '{}',
      });
      const profs = await api.getProficiencies(id);
      setProficiencies(profs);
      setShowAdd(false);
      setSelectedWeapon('');
      setCustomWeaponName('');
      toast.success('Fegyver képzettség hozzáadva!');
    } catch {
      toast.error('Hiba');
    }
  };

  const handleDelete = async (profId: string) => {
    if (!id) return;
    try {
      await api.deleteProficiency(id, profId);
      setProficiencies((prev) => prev.filter((p) => p.id !== profId));
      toast.success('Képzettség törölve');
    } catch {
      toast.error('Hiba');
    }
  };

  const handleLevelChange = async (profId: string, newLevel: number) => {
    if (!id) return;
    const clamped = Math.max(1, Math.min(5, newLevel));
    try {
      await api.updateProficiency(id, profId, { proficiency_level: clamped });
      setProficiencies((prev) => prev.map((p) =>
        p.id === profId ? { ...p, proficiency_level: clamped } : p
      ));
    } catch {
      toast.error('Hiba');
    }
  };

  if (loading || loadingProfs) return <div className="text-center py-12 font-crimson text-black">Betöltés...</div>;
  if (!character) return null;

  const filtered = filter === 'all' ? proficiencies : proficiencies.filter((p) => p.type === filter);
  const weaponProf = filtered.filter((p) => p.type === 'weapon');
  const nwpProf = filtered.filter((p) => p.type === 'non_weapon');

  const PROF_LEVELS = ['', 'Alapképzettség', 'Szakképzettség', 'Hozzáértő', 'Mester', 'Nagymester'];
  // NWP proficiency check modifiers per AD&D 2E PHB Table 7
  const NWP_CHECK_MOD = [0, -3, -1, 0, 1, 2];
  const PROF_COLORS = [
    '',
    'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400',           // 1: basic
    'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700',  // 2: specialist
    'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700', // 3: expert
    'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700', // 4: master
    'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-700',        // 5: grand master
  ];

  // Weapon proficiency slot calculation (uses full proficiencies, not filtered)
  const allWeaponProf = proficiencies.filter((p) => p.type === 'weapon');
  const maxWeaponSlots = calculateWeaponProfSlots(character.class_name as any, character.level);
  const usedWeaponSlots = allWeaponProf.reduce((sum, p) => sum + p.proficiency_level, 0);
  const remainingWeaponSlots = Math.max(0, maxWeaponSlots - usedWeaponSlots);

  // NWP slot calculation (uses full proficiencies, not filtered)
  const allNWPProf = proficiencies.filter((p) => p.type === 'non_weapon');
  const maxNWPSlots = calculateNWPSlots(character.intelligence);
  const usedNWPSlots = allNWPProf.reduce((sum, p) => sum + (p.proficiency_level || 1), 0);
  const remainingNWPSlots = Math.max(0, maxNWPSlots - usedNWPSlots);

  const availableNWP = NON_WEAPON_PROFICIENCIES.filter(
    (n) => !proficiencies.find((p) => p.name === n.name) &&
      (!n.allowedClasses || n.allowedClasses.includes(character.class_name as any))
  );

  return (
    <div className="space-y-6">
      <div className="no-print">
        <CharacterTabBar characterId={id!} characterName="🏷️ Képzettségek" canCastSpells={isSpellcaster(character.class_name)} />
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button onClick={() => setShowAdd(!showAdd)} className="btn-primary text-sm">
            {showAdd ? '❌ Mégse' : '➕ Képzettség Hozzáadása'}
          </button>
        </div>
      </div>

      {/* Add Panel */}
      {showAdd && (
        <div className="card-ornate">
          <h3 className="section-title">➕ Új Képzettség</h3>
          <div className="flex gap-2 mb-3">
            {(['weapon', 'non_weapon'] as const).map((t) => (
              <button key={t} onClick={() => setAddType(t)}
                className={`px-3 py-1 rounded text-xs font-cinzel ${
                  addType === t ? 'bg-adnd-gold text-gray-900' : 'bg-gray-200 dark:bg-gray-700'
                }`}>
                {t === 'weapon' ? '⚔️ Fegyver' : '📚 Nem-Fegyver'}
              </button>
            ))}
          </div>

          {addType === 'non_weapon' ? (
            <div>
              <select value={selectedNWP} onChange={(e) => setSelectedNWP(e.target.value)} className="select-field text-sm mb-2">
                <option value="">-- Válassz képzettséget --</option>
                {availableNWP.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name} ({n.ability.toUpperCase()}) - DC: {n.difficultyClass}
                  </option>
                ))}
              </select>
              {selectedNWP && (() => {
                const nwp = NON_WEAPON_PROFICIENCIES.find((n) => n.id === selectedNWP);
                if (!nwp) return null;
                return (
                  <div className="p-3 bg-parchment-50 dark:bg-gray-700/50 rounded border border-parchment-300 dark:border-gray-600 text-sm mb-2">
                    <p className="font-cinzel font-bold">{nwp.name}</p>
                    <p className="font-crimson text-gray-600 dark:text-gray-400">
                      Alap tulajdonság: {nwp.ability.toUpperCase()} | Nehézség: DC {nwp.difficultyClass} | Slotok: {nwp.baseSlots}
                    </p>
                  </div>
                );
              })()}
              <button onClick={handleAddNWP} disabled={!selectedNWP} className="btn-gold text-sm disabled:opacity-50">
                Hozzáadás
              </button>
            </div>
          ) : (
            <div>
              <select value={selectedWeapon} onChange={(e) => {
                if (e.target.value === '__custom') {
                  setSelectedWeapon('__custom');
                } else {
                  setSelectedWeapon(e.target.value);
                  setCustomWeaponName('');
                }
              }} className="select-field text-sm mb-2">
                <option value="">-- Válassz fegyvert --</option>
                {availableWeapons.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name} ({w.damageSM}) - {w.type === 'melee' ? 'Közelharc' : 'Lövész'} - Sebesség: {w.speedFactor}
                  </option>
                ))}
                <option value="__custom">✏️ Egyéb fegyver (saját megadás)...</option>
              </select>
              {selectedWeapon && selectedWeapon !== '__custom' && (() => {
                const w = WEAPONS.find((we) => we.name === selectedWeapon);
                if (!w) return null;
                return (
                  <div className="p-3 bg-parchment-50 dark:bg-gray-700/50 rounded border border-parchment-300 dark:border-gray-600 text-sm mb-2">
                    <p className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold">{w.name}</p>
                    <p className="font-crimson text-gray-600 dark:text-gray-400">
                      Sebzés: {w.damageSM} (S/M) | {w.damageL} (L) | Sebesség: {w.speedFactor} | Típus: {w.type === 'melee' ? 'Közelharc' : 'Lőfegyver'}
                    </p>
                    <button onClick={() => handleAddWeapon(getWeaponProficiencyName(w) || w.name)} className="btn-gold text-sm mt-2">
                      Hozzáadás
                    </button>
                  </div>
                );
              })()}
              {selectedWeapon === '__custom' && (
                <div className="flex gap-2">
                  <input value={customWeaponName} onChange={(e) => setCustomWeaponName(e.target.value)}
                    className="input-field text-sm flex-1" placeholder="Fegyver neve" autoFocus />
                  <button onClick={() => handleAddWeapon()} disabled={!customWeaponName.trim()} className="btn-gold text-sm disabled:opacity-50">
                    Hozzáadás
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2">
        {(['all', 'weapon', 'non_weapon'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded text-sm font-cinzel transition-all ${
              filter === f ? 'bg-adnd-gold text-gray-900' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
            }`}>
            {f === 'all' ? 'Összes' : f === 'weapon' ? '⚔️ Fegyver' : '📚 Nem-Fegyver'}
          </button>
        ))}
      </div>

      {/* Weapon Proficiencies */}
      {(weaponProf.length > 0 || filter === 'weapon') && (
        <div className="card-ornate">
          <div className="flex items-center justify-between mb-3">
            <h3 className="section-title mb-0">⚔️ Fegyver Képzettségek</h3>
            <div className={`text-xs font-cinzel px-3 py-1 rounded ${
              remainingWeaponSlots === 0
                ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
            }`}>
              Slotok: {usedWeaponSlots}/{maxWeaponSlots} ({remainingWeaponSlots} szabad)
            </div>
          </div>
          {!canSpecialise(character.class_name as any) && (
            <p className="text-xs font-crimson text-black mb-3">
              ⚠️ A(z) {CLASS_NAMES[character.class_name as keyof typeof CLASS_NAMES]} kaszt nem specializálódhat. Csak a harcos kasztok érhetik el a 2+ szintű fegyver képzettséget.
            </p>
          )}
          <div className="space-y-2">
            {weaponProf.map((p) => {
              const isSpecialist = p.proficiency_level >= 2;
              const stars = p.proficiency_level >= 2 ? '⭐'.repeat(p.proficiency_level - 1) : '';
              return (
                <div key={p.id} className={`flex justify-between items-center p-2 rounded transition-all ${
                  isSpecialist ? PROF_COLORS[p.proficiency_level] : 'bg-white/50 dark:bg-gray-700/50'
                }`}>
                  <div className="flex-1">
                    <span className="font-cinzel text-sm font-bold">{p.name}</span>
                    {stars && <span className="ml-1 text-xs">{stars}</span>}
                    <span className="text-xs font-crimson text-black ml-2">
                      {PROF_LEVELS[p.proficiency_level]} (+{WEAPON_PROF_BONUS[p.proficiency_level]} THAC0/+{WEAPON_PROF_DAMAGE_BONUS[p.proficiency_level]} Sebzés)
                    </span>
                    {isSpecialist && (
                      <span className="text-xs font-cinzel ml-2 opacity-70">
                        {p.proficiency_level === 2 && 'Szakértő'}
                        {p.proficiency_level === 3 && 'Hozzáértő'}
                        {p.proficiency_level === 4 && 'Mester'}
                        {p.proficiency_level === 5 && 'Nagymester'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleLevelChange(p.id, p.proficiency_level - 1)}
                      disabled={p.proficiency_level <= 1}
                      className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-30">−</button>
                    <span className="text-sm font-cinzel w-8 text-center">{p.proficiency_level}</span>
                    <button onClick={() => handleLevelChange(p.id, p.proficiency_level + 1)}
                      disabled={!canAdvanceWeaponProf(p.proficiency_level, character.class_name as any, character.level).allowed}
                      className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-30">+</button>
                    {(() => {
                      const adv = canAdvanceWeaponProf(p.proficiency_level, character.class_name as any, character.level);
                      return !adv.allowed && p.proficiency_level < 5 ? (
                        <span className="text-[10px] font-crimson text-amber-500 dark:text-amber-400">{adv.reason}</span>
                      ) : null;
                    })()}
                    <button onClick={() => handleDelete(p.id)} className="text-xs px-2 py-1 rounded bg-red-100 dark:bg-red-900/30 hover:bg-red-200">🗑️</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Non-Weapon Proficiencies */}
      {(nwpProf.length > 0 || filter === 'non_weapon') && (
        <div className="card-ornate">
          <div className="flex items-center justify-between mb-3">
            <h3 className="section-title mb-0">📚 Nem-Fegyver Képzettségek</h3>
            <div className={`text-xs font-cinzel px-3 py-1 rounded ${
              remainingNWPSlots === 0
                ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
            }`}>
              Slotok: {usedNWPSlots}/{maxNWPSlots} ({remainingNWPSlots} szabad)
            </div>
          </div>
          <div className="space-y-2">
            {nwpProf.map((p) => {
              const nwpDef = NON_WEAPON_PROFICIENCIES.find((n) => n.name === p.name);
              const isAdvanced = p.proficiency_level >= 2;
              const stars = p.proficiency_level >= 2 ? '⭐'.repeat(p.proficiency_level - 1) : '';
              const checkMod = NWP_CHECK_MOD[p.proficiency_level] || 0;
              const ABILITY_KEYS: Record<string, keyof typeof character> = {
                str: 'strength', dex: 'dexterity', con: 'constitution',
                int: 'intelligence', wis: 'wisdom', cha: 'charisma',
              };
              const ABILITY_LABELS: Record<string, string> = {
                str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA',
              };
              const abilityKey = p.ability ? ABILITY_KEYS[p.ability] : undefined;
              const abilityScore = abilityKey ? (character[abilityKey] as number) : 0;
              return (
                <div key={p.id}
                  className={`flex justify-between items-center p-2 rounded transition-all cursor-pointer hover:ring-2 hover:ring-adnd-gold/50 hover:shadow-lg hover:shadow-adnd-gold/10 ${
                    isAdvanced ? PROF_COLORS[p.proficiency_level] : 'bg-white/50 dark:bg-gray-700/50'
                  }`}
                  onClick={() => {
                    const target = abilityScore + checkMod;
                    const roll = Math.floor(Math.random() * 20) + 1;
                    const success = roll === 1 ? true : roll === 20 ? false : roll <= target;
                    const raceMods = getRaceAbilityModifiers(character.race);
                    const ability = p.ability as keyof typeof raceMods;
                    const raceMod = ability ? raceMods[ability] : 0;
                    const raceLabel = raceMod !== 0 ? `${RACE_NAMES[character.race]}` : '';
                    setNwpRollResult({
                      label: p.name,
                      roll, target, success,
                      abilityLabel: ABILITY_LABELS[p.ability || ''] || p.ability?.toUpperCase() || '—',
                      abilityScore,
                      checkMod,
                      raceMod, raceLabel,
                    });
                  }}
                  title="Kattints a képzettségpróbához">
                  <div className="flex-1">
                    <span className="font-cinzel text-sm font-bold">{p.name}</span>
                    {stars && <span className="ml-1 text-xs">{stars}</span>}
                    <span className="text-xs font-crimson text-black ml-2">
                      {p.ability?.toUpperCase()} | {PROF_LEVELS[p.proficiency_level]}
                      {checkMod !== 0 && (
                        <span className={`font-bold ${checkMod > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {' '}({checkMod >= 0 ? '+' : ''}{checkMod} ellenőrzés)
                        </span>
                      )}
                      {nwpDef && ` | DC: ${nwpDef.difficultyClass}`}
                    </span>
                    <div className="text-[10px] font-crimson text-gray-400 mt-0.5 opacity-0 hover:opacity-100 transition-opacity">d20</div>
                  </div>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => handleLevelChange(p.id, p.proficiency_level - 1)}
                      disabled={p.proficiency_level <= 1}
                      className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-30">−</button>
                    <span className="text-sm font-cinzel w-8 text-center">{p.proficiency_level}</span>
                    <button onClick={() => handleLevelChange(p.id, p.proficiency_level + 1)}
                      disabled={p.proficiency_level >= 5}
                      className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 disabled:opacity-30">+</button>
                    <button onClick={() => handleDelete(p.id)} className="text-xs px-2 py-1 rounded bg-red-100 dark:bg-red-900/30 hover:bg-red-200">🗑️</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {proficiencies.length === 0 && (
        <div className="card text-center py-8">
          <p className="font-crimson text-black">Még nincsenek képzettségek. Adj hozzá!</p>
        </div>
      )}

      {/* NWP Check Result Modal */}
      {nwpRollResult && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
          onClick={() => setNwpRollResult(null)}>
          <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-sm w-full shadow-xl"
            onClick={(e) => e.stopPropagation()}>
            <div className="p-6 text-center">
              <div className="text-6xl mb-4">📚</div>
              <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">
                Képzettségpróba: {nwpRollResult.label}
              </h3>
              <p className="text-xs font-crimson text-black dark:text-gray-400 mb-6">
                A karakter próbálkozik a képzettség használatával.
              </p>

              <div className="flex justify-center items-center gap-6 mb-6">
                <div className="text-center">
                  <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">🎲 Dobás</div>
                  <div className={`text-5xl font-bold font-cinzel transition-colors duration-300 ${
                    nwpRollResult.roll === 1
                      ? 'text-green-500 animate-pulse'
                      : nwpRollResult.roll === 20
                        ? 'text-red-500 animate-pulse'
                        : nwpRollResult.success
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                  }`}>
                    {nwpRollResult.roll}
                  </div>
                  {nwpRollResult.roll === 1 && (
                    <div className="text-[10px] font-cinzel text-green-500 mt-1">💰 Automatikus siker!</div>
                  )}
                  {nwpRollResult.roll === 20 && (
                    <div className="text-[10px] font-cinzel text-red-500 mt-1">💀 Automatikus bukás!</div>
                  )}
                </div>
                <div className="text-3xl font-cinzel text-gray-400 dark:text-black">vs</div>
                <div className="text-center">
                  <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">🎯 Célérték</div>
                  <div className="text-5xl font-bold font-cinzel text-adnd-gold">{nwpRollResult.target}</div>
                </div>
              </div>

              {/* Modifier Breakdown */}
              <div className="mb-4 bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">
                  📊 Számítás
                </div>
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center justify-between text-xs font-crimson">
                    <span className="text-gray-600 dark:text-gray-400">
                      🎯 Alap ({nwpRollResult.abilityLabel})
                    </span>
                    <span className="font-bold text-adnd-gold">{nwpRollResult.abilityScore}</span>
                  </div>
                  {nwpRollResult.checkMod !== 0 && (
                    <div className="flex items-center justify-between text-xs font-crimson">
                      <span className="text-gray-600 dark:text-gray-400">
                        🏅 Képzettség szint
                      </span>
                      <span className={`font-bold ${nwpRollResult.checkMod > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {nwpRollResult.checkMod >= 0 ? '+' : ''}{nwpRollResult.checkMod}
                      </span>
                    </div>
                  )}
                  {nwpRollResult.raceMod !== 0 && (
                    <div className="flex items-center justify-between text-xs font-crimson">
                      <span className="text-gray-600 dark:text-gray-400">
                        🧝 Faj ({nwpRollResult.raceLabel})
                      </span>
                      <span className={`font-bold ${nwpRollResult.raceMod > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {nwpRollResult.raceMod >= 0 ? '+' : ''}{nwpRollResult.raceMod}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-gray-200 dark:border-gray-600 pt-1.5 mt-1.5 flex items-center justify-between text-xs font-crimson">
                    <span className="text-black dark:text-gray-400 font-bold">
                      🔢 Célérték
                    </span>
                    <span className="font-bold text-adnd-gold">
                      {nwpRollResult.target} {nwpRollResult.target <= 0 ? '(lehetetlen)' : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className={`p-4 rounded-lg text-sm font-crimson font-bold border-2 ${
                nwpRollResult.success
                  ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-400 dark:border-green-600'
                  : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-400 dark:border-red-600'
              }`}>
                <div className="text-2xl mb-2">{nwpRollResult.success ? '✅' : '❌'}</div>
                <div className="font-cinzel">
                  {nwpRollResult.success
                    ? `${nwpRollResult.roll} ≤ ${nwpRollResult.target} — SIKER!`
                    : `${nwpRollResult.roll} > ${nwpRollResult.target} — KUDARC!`}
                </div>
                <p className="font-crimson font-normal text-xs mt-1 opacity-80">
                  {nwpRollResult.success
                    ? 'A karakter sikeresen alkalmazta a képzettséget!'
                    : 'A karakter nem járt sikerrel...'}
                </p>
              </div>

              <button onClick={() => setNwpRollResult(null)}
                className="mt-4 btn-secondary text-sm">
                ✕ Bezárás
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
