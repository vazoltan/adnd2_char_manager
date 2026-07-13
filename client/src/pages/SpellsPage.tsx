import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import { SPELLS_DATABASE, CLASS_NAMES, calculateSpellSlots, countMemorizedSpells, canMemorizeSpell, getSpellLevelRequirement, getSpellSlotBreakdown } from '../rules/adnd2e';
import { SPELL_SCHOOL_DESCRIPTIONS, SPELL_COMPONENT_ICONS, SPELL_SCHOOL_COLORS, SPELL_CASTING_TIME_ICONS, SPELL_RANGE_ICONS, SPELL_DURATION_ICONS } from '../rules/descriptions';
import CharacterTabBar from '../components/CharacterTabBar';
import { useCharacter } from '../hooks/useCharacter';
import toast from 'react-hot-toast';
import type { Character, Spell } from '../types';

export default function SpellsPage() {
  const { id } = useParams<{ id: string }>();
  const { character, loading } = useCharacter(id);
  const [spells, setSpells] = useState<Spell[]>([]);
  const [loadingSpells, setLoadingSpells] = useState(true);
  const [filter, setFilter] = useState<'all' | 'wizard' | 'priest' | 'druid'>('all');
  const [schoolFilter, setSchoolFilter] = useState<string>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [addSpellId, setAddSpellId] = useState('');
  const [selectedSpell, setSelectedSpell] = useState<string | null>(null);
  const [schoolModal, setSchoolModal] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoadingSpells(true);
    api.getSpells(id).then((s) => {
      setSpells(s);
    }).catch(() => toast.error('Hiba'))
      .finally(() => setLoadingSpells(false));
  }, [id]);

  const handleAdd = async () => {
    if (!id || !addSpellId) return;
    const spellDef = SPELLS_DATABASE.find((s) => s.id === addSpellId);
    if (!spellDef) return;
    try {
      await api.addSpell(id, {
        spell_type: spellDef.type,
        name: spellDef.name,
        school: spellDef.school,
        level: spellDef.level,
        components: spellDef.components,
        casting_time: spellDef.castingTime,
        range: spellDef.range,
        duration: spellDef.duration,
        area: '',
        save: '',
        description: spellDef.description,
        is_memorized: false,
        is_in_spellbook: true,
      });
      const s = await api.getSpells(id);
      setSpells(s);
      setShowAdd(false);
      setAddSpellId('');
      toast.success('Varázslat hozzáadva!');
    } catch {
      toast.error('Hiba a varázslat hozzáadásakor');
    }
  };

  const handleMemorize = async (spellId: string) => {
    if (!id) return;
    const spell = spells.find((s) => s.id === spellId);
    if (!spell) return;

    // If unmemorizing, allow it
    if (spell.is_memorized) {
      try {
        await api.toggleMemorize(id, spellId);
        setSpells((prev) => prev.map((s) =>
          s.id === spellId ? { ...s, is_memorized: 0 } : s
        ));
      } catch {
        toast.error('Hiba');
      }
      return;
    }

    // Check slot limits for memorizing
    // Use priest slot table for druid spells, but count druid-type spells separately
    const slotType = spell.spell_type === 'druid' ? 'druid' : spell.spell_type;
    const slots = spell.spell_type === 'wizard' ? wizardSlots : priestSlots;
    if (slots) {
      if (!canMemorizeSpell(spells, slotType, spell.level, slots.maxSlots)) {
        const className = spell.spell_type === 'wizard' ? 'Varázsló' : spell.spell_type === 'druid' ? 'Druida' : 'Pap';
        toast.error(`Nincs szabad slot a ${spell.level}. szintű varázslatokhoz! (${className})`);
        return;
      }
    }

    try {
      await api.toggleMemorize(id, spellId);
      setSpells((prev) => prev.map((s) =>
        s.id === spellId ? { ...s, is_memorized: 1 } : s
      ));
    } catch {
      toast.error('Hiba');
    }
  };

  const handleDelete = async (spellId: string) => {
    if (!id) return;
    try {
      await api.deleteSpell(id, spellId);
      setSpells((prev) => prev.filter((s) => s.id !== spellId));
      toast.success('Varázslat törölve');
    } catch {
      toast.error('Hiba');
    }
  };

  if ((loading || loadingSpells) && !character) return <div className="text-center py-12 font-crimson text-black">Betöltés...</div>;
  if (!character) return null;

  // Determine spell types available for this class
  const classSpellTypes: ('wizard' | 'priest' | 'druid')[] = (() => {
    switch (character.class_name) {
      case 'mage': case 'bard': return ['wizard'];
      case 'priest': case 'paladin': case 'ranger': return ['priest'];
      case 'druid': return ['druid'];
      default: return [];
    }
  })();
  const canCastSpells = classSpellTypes.length > 0;
  const spellLevelReq = getSpellLevelRequirement(character.class_name);
  const meetsLevelReq = character.level >= spellLevelReq;

  // Calculate spell slots
  const wizardSlots = canCastSpells && classSpellTypes.includes('wizard')
    ? calculateSpellSlots(character.class_name, character.level, character.intelligence, character.wisdom, 'wizard')
    : null;
  const priestSlots = canCastSpells && (classSpellTypes.includes('priest') || classSpellTypes.includes('druid'))
    ? calculateSpellSlots(character.class_name, character.level, character.intelligence, character.wisdom, 'priest')
    : null;

  // Count currently memorized spells per level
  const wizardMemorized = countMemorizedSpells(spells, 'wizard');
  const priestMemorized = countMemorizedSpells(spells, 'priest');
  const druidMemorized = countMemorizedSpells(spells, 'druid');

  // Get unique schools from available spells for this class
  const availableSchools = [...new Set(
    SPELLS_DATABASE
      .filter((s) => classSpellTypes.includes(s.type))
      .map((s) => s.school)
  )].sort();

  // Filter spells by type and school
  const filtered = spells.filter((s) => {
    if (filter !== 'all' && s.spell_type !== filter) return false;
    if (schoolFilter !== 'all' && s.school !== schoolFilter) return false;
    return true;
  });
  const memorized = filtered.filter((s) => s.is_memorized);
  const inSpellbook = filtered.filter((s) => !s.is_memorized);

  const availableSpells = SPELLS_DATABASE
    .filter((s) => classSpellTypes.includes(s.type))
    .filter((s) => schoolFilter === 'all' || s.school === schoolFilter)
    .filter((s) => !spells.find((ps) => ps.name === s.name));

  return (
    <div className="space-y-6">
      <div className="no-print">
        <CharacterTabBar characterId={id!} characterName="🧙 Varázslatok" />
        {canCastSpells && meetsLevelReq && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <button onClick={() => setShowAdd(!showAdd)} className="btn-primary text-sm">
              {showAdd ? '❌ Mégse' : '➕ Varázslat Hozzáadása'}
            </button>
          </div>
        )}
      </div>

      {/* Add Spell Panel */}
      {showAdd && (
        <div className="card-ornate">
          <h3 className="section-title">➕ Új Varázslat</h3>
          <div className="flex gap-3">
            <select value={addSpellId} onChange={(e) => setAddSpellId(e.target.value)} className="select-field flex-1">
              <option value="">-- Válassz varázslatot --</option>
              {availableSpells.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.level}. szint] {s.name} ({s.type === 'wizard' ? 'Varázsló' : s.type === 'druid' ? '🌿 Druida' : 'Pap'})
                </option>
              ))}
            </select>
            <button onClick={handleAdd} disabled={!addSpellId} className="btn-gold disabled:opacity-50">
              Hozzáadás
            </button>
          </div>
          {addSpellId && (() => {
            const sp = SPELLS_DATABASE.find((s) => s.id === addSpellId);
            if (!sp) return null;
            return (
              <div className="mt-3 p-3 bg-parchment-50 dark:bg-gray-700/50 rounded border border-parchment-300 dark:border-gray-600 text-sm">
                <p className="font-cinzel font-bold">{sp.name} {(() => {
                  const sc = sp.school ? SPELL_SCHOOL_COLORS[sp.school] : null;
                  return sc ? (
                    <span className={`text-xs font-normal ml-1 px-1.5 py-0.5 rounded border ${sc.bg} ${sc.text} ${sc.border} ${sc.darkBg} ${sc.darkText} ${sc.darkBorder}`}>{sp.school}</span>
                  ) : (
                    <span className="font-normal text-black">[{sp.school}]</span>
                  );
                })()}</p>
                <p className="font-crimson text-gray-600 dark:text-gray-400">{sp.description}</p>
                <div className="font-crimson text-xs text-black mt-1 flex items-center gap-2">
                  <span>Komponensek:</span>
                  {sp.components.split(',').map((c) => c.trim()).filter(Boolean).map((comp) => {
                    const compData = SPELL_COMPONENT_ICONS[comp];
                    return compData ? (
                      <span key={comp} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-parchment-100 dark:bg-gray-600 border border-parchment-300 dark:border-gray-500" title={`${compData.name}: ${compData.description}`}>
                        <span>{compData.icon}</span>
                        <span className="font-bold">{comp}</span>
                      </span>
                    ) : (
                      <span key={comp} className="px-1 py-0.5">{comp}</span>
                    );
                  })}
                  <span>| Idő: </span>
                  {(() => {
                    const ct = SPELL_CASTING_TIME_ICONS[sp.castingTime];
                    return ct ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300" title={`${ct.name}: ${ct.description}`}>
                        <span>{ct.icon}</span>
                        <span className="font-bold">{sp.castingTime}</span>
                      </span>
                    ) : (
                      <span>{sp.castingTime}</span>
                    );
                  })()}
                  <span> | Hatótáv: </span>
                  {(() => {
                    const rg = SPELL_RANGE_ICONS[sp.range];
                    return rg ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-900/40 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300" title={`${rg.name}: ${rg.description}`}>
                        <span>{rg.icon}</span>
                        <span className="font-bold">{sp.range}</span>
                      </span>
                    ) : (
                      <span>{sp.range}</span>
                    );
                  })()}
                  <span> | Időtartam: </span>
                  {(() => {
                    const dur = SPELL_DURATION_ICONS[sp.duration];
                    return dur ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/40 border border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-300" title={`${dur.name}: ${dur.description}`}>
                        <span>{dur.icon}</span>
                        <span className="font-bold">{sp.duration}</span>
                      </span>
                    ) : (
                      <span>{sp.duration}</span>
                    );
                  })()}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Filters */}
      {canCastSpells && (
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex gap-2">
            {(['all', 'wizard', 'priest', 'druid'] as const).filter((f) => f === 'all' || classSpellTypes.includes(f as 'wizard' | 'priest' | 'druid')).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded text-sm font-cinzel transition-all ${
                  filter === f ? 'bg-adnd-gold text-gray-900' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}>
                {f === 'all' ? 'Összes' : f === 'wizard' ? '🧙 Varázsló' : f === 'druid' ? '🌿 Druida' : '⛪ Pap'}
              </button>
            ))}
          </div>
          {availableSchools.length > 1 && (
            <select value={schoolFilter} onChange={(e) => setSchoolFilter(e.target.value)}
              className="select-field text-sm py-1 w-auto">
              <option value="all">🏛️ Minden iskola</option>
              {availableSchools.map((school) => (
                <option key={school} value={school}>{school}</option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* No spells message for non-casting classes */}
      {!canCastSpells && (
        <div className="card-ornate">
          <div className="text-center py-8">
            <p className="text-lg font-cinzel text-black dark:text-gray-400 mb-2">🚫</p>
            <p className="font-cinzel text-black dark:text-gray-400">
              A(z) {CLASS_NAMES[character.class_name]} kaszt nem használhat varázslatokat.
            </p>
            <p className="font-crimson text-sm text-gray-400 dark:text-black mt-1">
              Ez a kaszt nem rendelkezik varázslási képességekkel az AD&D 2E szabályai szerint.
            </p>
          </div>
        </div>
      )}

      {/* Level requirement not met */}
      {canCastSpells && !meetsLevelReq && (
        <div className="card-ornate">
          <div className="text-center py-8">
            <p className="text-lg font-cinzel text-black dark:text-gray-400 mb-2">🔒</p>
            <p className="font-cinzel text-black dark:text-gray-400">
              A(z) {CLASS_NAMES[character.class_name]} kaszt {spellLevelReq}. szinttől használhat varázslatokat.
            </p>
            <p className="font-crimson text-sm text-gray-400 dark:text-black mt-1">
              Jelenlegi szint: {character.level}. Még {spellLevelReq - character.level} szintet kell lépned a varázsláshoz.
            </p>
            <div className="mt-4 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
              <div
                className="bg-adnd-gold h-3 rounded-full transition-all"
                style={{ width: `${Math.min(100, (character.level / spellLevelReq) * 100)}%` }}
              />
            </div>
            <p className="font-crimson text-xs text-gray-400 dark:text-black mt-1">
              {character.level}/{spellLevelReq} szint
            </p>
          </div>
        </div>
      )}

      {/* Spell Slots Display */}
      {canCastSpells && (
        <div className="card-ornate">
          <h3 className="section-title">📊 Varázslat Slotok</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Wizard Slots */}
            {wizardSlots && (
              <div>
                <h4 className="font-cinzel text-sm font-bold text-adnd-gold mb-2">🧙 Varázsló Slotok</h4>
                <div className="grid grid-cols-3 gap-2">
                  {wizardSlots.maxSlots.map((max, i) => {
                    if (max === 0) return null;
                    const current = wizardMemorized[i] || 0;
                    const isFull = current >= max;
                    return (
                      <div key={i} className={`p-2 rounded border ${isFull ? 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700' : 'bg-parchment-50 dark:bg-gray-700/50 border-parchment-300 dark:border-gray-600'}`}>
                        <div className="text-xs font-cinzel text-black">{i + 1}. szint</div>
                        <div className="font-crimson text-lg font-bold">
                          <span className={isFull ? 'text-green-700 dark:text-green-400' : 'text-adnd-gold'}>{current}</span>
                          <span className="text-gray-400"> / {max}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {/* Priest Slots */}
            {priestSlots && classSpellTypes.includes('priest') && (
              <div>
                <h4 className="font-cinzel text-sm font-bold text-adnd-gold mb-2">⛪ Pap Slotok</h4>
                <div className="grid grid-cols-3 gap-2">
                  {priestSlots.maxSlots.map((max, i) => {
                    if (max === 0) return null;
                    const current = priestMemorized[i] || 0;
                    const isFull = current >= max;
                    return (
                      <div key={i} className={`p-2 rounded border ${isFull ? 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700' : 'bg-parchment-50 dark:bg-gray-700/50 border-parchment-300 dark:border-gray-600'}`}>
                        <div className="text-xs font-cinzel text-black">{i + 1}. szint</div>
                        <div className="font-crimson text-lg font-bold">
                          <span className={isFull ? 'text-green-700 dark:text-green-400' : 'text-adnd-gold'}>{current}</span>
                          <span className="text-gray-400"> / {max}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {/* Druid Slots */}
            {priestSlots && classSpellTypes.includes('druid') && (
              <div>
                <h4 className="font-cinzel text-sm font-bold text-green-600 dark:text-green-400 mb-2">🌿 Druida Slotok</h4>
                <div className="grid grid-cols-3 gap-2">
                  {priestSlots.maxSlots.map((max, i) => {
                    if (max === 0) return null;
                    const current = druidMemorized[i] || 0;
                    const isFull = current >= max;
                    return (
                      <div key={i} className={`p-2 rounded border ${isFull ? 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-700' : 'bg-parchment-50 dark:bg-gray-700/50 border-parchment-300 dark:border-gray-600'}`}>
                        <div className="text-xs font-cinzel text-black">{i + 1}. szint</div>
                        <div className="font-crimson text-lg font-bold">
                          <span className={isFull ? 'text-green-700 dark:text-green-400' : 'text-green-600 dark:text-green-400'}>{current}</span>
                          <span className="text-gray-400"> / {max}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bonus slots detailed breakdown */}
      {canCastSpells && meetsLevelReq && (() => {
        const wizBreakdown = wizardSlots ? getSpellSlotBreakdown(character.class_name, character.level, character.intelligence, character.wisdom, 'wizard') : null;
        const priBreakdown = priestSlots ? getSpellSlotBreakdown(character.class_name, character.level, character.intelligence, character.wisdom, 'priest') : null;

        const renderBreakdown = (bd: ReturnType<typeof getSpellSlotBreakdown>, label: string, icon: string) => {
          if (!bd) return null;
          const hasBonus = bd.bonusSlots.some(s => s > 0);
          return (
            <div>
              <h4 className="font-cinzel text-sm font-bold text-adnd-gold mb-2">{icon} {label}</h4>
              <div className="space-y-2">
                {bd.totalSlots.map((total, i) => {
                  if (total === 0 && bd.baseSlots[i] === 0) return null;
                  return (
                    <div key={i} className="flex items-center gap-2 p-2 rounded bg-white/50 dark:bg-gray-700/30 border border-parchment-200 dark:border-gray-600">
                      <span className="font-cinzel text-xs font-bold text-black w-10">{i + 1}. szint</span>
                      <div className="flex-1">
                        <div className="flex items-center gap-1">
                          <span className="font-crimson text-sm">
                            <span className="font-bold text-adnd-gold">{bd.baseSlots[i]}</span>
                            {bd.bonusSlots[i] > 0 && (
                              <span className="text-green-600 dark:text-green-400 font-bold"> +{bd.bonusSlots[i]}</span>
                            )}
                            <span className="text-gray-400"> = </span>
                            <span className="font-bold text-adnd-red dark:text-adnd-gold">{total}</span>
                          </span>
                          {bd.bonusSlots[i] > 0 ? (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-crimson bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-700">
                              🎁 +{bd.bonusSlots[i]} bónusz
                            </span>
                          ) : (
                            <span className="text-[10px] font-crimson text-gray-400">—</span>
                          )}
                        </div>
                        <div className="flex gap-1 mt-0.5">
                          <span className="text-[10px] font-crimson text-gray-400">Alap: {bd.baseSlots[i]}</span>
                          {bd.bonusSlots[i] > 0 && (
                            <span className="text-[10px] font-crimson text-green-600 dark:text-green-400">
                              Bónusz ({bd.bonusSource}): +{bd.bonusSlots[i]}
                            </span>
                          )}
                        </div>
                      </div>
                      {/* Visual bar showing base + bonus */}
                      <div className="w-24 h-4 rounded bg-gray-200 dark:bg-gray-700 overflow-hidden flex">
                        <div
                          className="h-full bg-adnd-gold/60 transition-all"
                          style={{ width: `${bd.baseSlots[i] > 0 ? (bd.baseSlots[i] / Math.max(total, 1)) * 100 : 0}%` }}
                        />
                        {bd.bonusSlots[i] > 0 && (
                          <div
                            className="h-full bg-green-500/50 transition-all"
                            style={{ width: `${(bd.bonusSlots[i] / Math.max(total, 1)) * 100}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {!hasBonus && (
                <div className="p-3 rounded bg-parchment-50 dark:bg-gray-700/50 border border-parchment-200 dark:border-gray-600 text-sm font-crimson text-black">
                  🧙 Nincs bónusz slot. {bd.bonusSource} nem elég magas a bónusz slotokhoz.
                  <div className="mt-1 text-xs text-gray-400">
                    {bd.spellType === 'wizard' ? (
                      <>
                        <strong>INT bónusz tábla (PHB Table 11):</strong>
                        <ul className="list-disc list-inside mt-1 space-y-0.5">
                          <li>INT 13-14: +1 1. szint</li>
                          <li>INT 15-16: +2 1. szint</li>
                          <li>INT 17: +2 1., +1 2. szint</li>
                          <li>INT 18: +2 1., +1 2., +1 3. szint</li>
                        </ul>
                      </>
                    ) : (
                      <>
                        <strong>BÖLCS bónusz tábla (PHB Table 12):</strong>
                        <ul className="list-disc list-inside mt-1 space-y-0.5">
                          <li>BÖLCS 13-14: +1 1. szint</li>
                          <li>BÖLCS 15-16: +2 1. szint</li>
                          <li>BÖLCS 17: +2 1., +1 2. szint</li>
                          <li>BÖLCS 18: +2 1., +1 2., +1 3. szint</li>
                        </ul>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        };

        return (
          <div className="card-ornate">
            <h3 className="section-title">🎁 Bónusz Slotok — Részletes Bontás</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {wizBreakdown && renderBreakdown(wizBreakdown, 'Varázsló', '🧙')}
              {priBreakdown && classSpellTypes.includes('priest') && renderBreakdown(priBreakdown, 'Pap', '⛪')}
              {priBreakdown && classSpellTypes.includes('druid') && renderBreakdown(priBreakdown, 'Druida', '🌿')}
            </div>
            <div className="mt-2 p-2 rounded bg-parchment-50 dark:bg-gray-700/30 text-[10px] font-crimson text-gray-400">
              📊 Színkód: <span className="text-adnd-gold">■</span> Alap slotok | <span className="text-green-500">■</span> Bónusz slotok (INT/BÖLCS)
            </div>
          </div>
        );
      })()}

      {/* Memorized Spells */}
      {memorized.length > 0 && (
        <div className="card-ornate">
          <h3 className="section-title">📖 Memorizált Varázslatok ({memorized.length})</h3>
          <div className="space-y-2">
            {memorized.sort((a, b) => a.level - b.level).map((s) => (
              <div key={s.id} className="flex justify-between items-center p-2 rounded bg-adnd-gold/5 border border-adnd-gold/20">
                <div>
                  <span className="font-cinzel text-sm font-bold">{s.name}</span>
                  <span className="text-xs font-crimson text-black ml-2">[{s.level}. szint]</span>
                  {(() => {
                    const sc = s.school ? SPELL_SCHOOL_COLORS[s.school] : null;
                    return sc ? (
                      <button onClick={() => setSchoolModal(s.school || null)} className={`text-xs font-crimson ml-1 cursor-pointer px-1.5 py-0.5 rounded border ${sc.bg} ${sc.text} ${sc.border} ${sc.darkBg} ${sc.darkText} ${sc.darkBorder}`} title="Iskola leírása">{s.school} ℹ️</button>
                    ) : (
                      <button onClick={() => setSchoolModal(s.school || null)} className="text-xs font-crimson text-adnd-gold hover:text-adnd-red ml-1 cursor-pointer" title="Iskola leírása">{s.school} ℹ️</button>
                    );
                  })()}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setSelectedSpell(selectedSpell === s.id ? null : s.id)}
                    className="text-xs px-2 py-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600">
                    📋
                  </button>
                  <button onClick={() => handleMemorize(s.id)}
                    className="text-xs px-2 py-1 rounded bg-yellow-100 dark:bg-yellow-900/30 hover:bg-yellow-200 dark:hover:bg-yellow-800/30">
                    💭 Elfelejtés
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Spellbook */}
      <div className="card-ornate">
        <h3 className="section-title">📚 Varázslatkönyv ({inSpellbook.length})</h3>
        {inSpellbook.length === 0 ? (
          <p className="text-center py-6 font-crimson text-black">A varázslatkönyv üres.</p>
        ) : (
          <div className="space-y-2">
            {inSpellbook.sort((a, b) => a.level - b.level).map((s) => (
              <div key={s.id} className="flex justify-between items-center p-2 rounded bg-white/50 dark:bg-gray-700/50 border border-parchment-300 dark:border-gray-600">
                <div>
                  <span className="font-cinzel text-sm font-bold">{s.name}</span>
                  <span className="text-xs font-crimson text-black ml-2">[{s.level}. szint]</span>
                  {(() => {
                    const sc = s.school ? SPELL_SCHOOL_COLORS[s.school] : null;
                    return sc ? (
                      <button onClick={() => setSchoolModal(s.school || null)} className={`text-xs font-crimson ml-1 cursor-pointer px-1.5 py-0.5 rounded border ${sc.bg} ${sc.text} ${sc.border} ${sc.darkBg} ${sc.darkText} ${sc.darkBorder}`} title="Iskola leírása">{s.school} ℹ️</button>
                    ) : (
                      <button onClick={() => setSchoolModal(s.school || null)} className="text-xs font-crimson text-adnd-gold hover:text-adnd-red ml-1 cursor-pointer" title="Iskola leírása">{s.school} ℹ️</button>
                    );
                  })()}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setSelectedSpell(selectedSpell === s.id ? null : s.id)}
                    className="text-xs px-2 py-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600">
                    📋
                  </button>
                  <button onClick={() => handleMemorize(s.id)}
                    className="text-xs px-2 py-1 rounded bg-green-100 dark:bg-green-900/30 hover:bg-green-200 dark:hover:bg-green-800/30">
                    📖 Memorizálás
                  </button>
                  <button onClick={() => handleDelete(s.id)}
                    className="text-xs px-2 py-1 rounded bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-800/30">
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Spell Detail */}
      {selectedSpell && (() => {
        const spell = spells.find((s) => s.id === selectedSpell);
        if (!spell) return null;
        return (
          <div className="card-ornate">
            <h3 className="section-title">📋 {spell.name}</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-3">
              <div><span className="font-cinzel text-xs text-black">Szint:</span> {spell.level}</div>
              <div><span className="font-cinzel text-xs text-black">Iskola:</span> {(() => {
                const sc = spell.school ? SPELL_SCHOOL_COLORS[spell.school] : null;
                return sc ? (
                  <button onClick={() => setSchoolModal(spell.school || null)} className={`text-xs font-crimson ml-1 cursor-pointer px-1.5 py-0.5 rounded border ${sc.bg} ${sc.text} ${sc.border} ${sc.darkBg} ${sc.darkText} ${sc.darkBorder}`}>{spell.school} ℹ️</button>
                ) : (
                  <button onClick={() => setSchoolModal(spell.school || null)} className="text-adnd-gold hover:text-adnd-red cursor-pointer ml-1">{spell.school} ℹ️</button>
                );
              })()}</div>
              <div className="col-span-2">
                <span className="font-cinzel text-xs text-black">Komponensek:</span>
                <span className="ml-1">
                  {(spell.components || '').split(',').map((c) => c.trim()).filter(Boolean).map((comp) => {
                    const compData = SPELL_COMPONENT_ICONS[comp];
                    return compData ? (
                      <span key={comp} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-parchment-100 dark:bg-gray-600 border border-parchment-300 dark:border-gray-500 mr-1" title={`${compData.name}: ${compData.description}`}>
                        <span>{compData.icon}</span>
                        <span className="font-bold">{comp}</span>
                      </span>
                    ) : (
                      <span key={comp} className="mr-1">{comp}</span>
                    );
                  })}
                </span>
              </div>
              <div><span className="font-cinzel text-xs text-black">Idő:</span> {(() => {
                const ct = SPELL_CASTING_TIME_ICONS[spell.casting_time || ''];
                return ct ? (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 ml-1" title={`${ct.name}: ${ct.description}`}>
                    <span>{ct.icon}</span>
                    <span className="font-bold">{spell.casting_time}</span>
                  </span>
                ) : (
                  <span className="ml-1">{spell.casting_time}</span>
                );
              })()}</div>
              <div><span className="font-cinzel text-xs text-black">Hatótáv:</span> {(() => {
                const rg = SPELL_RANGE_ICONS[spell.range || ''];
                return rg ? (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-900/40 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300 ml-1" title={`${rg.name}: ${rg.description}`}>
                    <span>{rg.icon}</span>
                    <span className="font-bold">{spell.range}</span>
                  </span>
                ) : (
                  <span className="ml-1">{spell.range}</span>
                );
              })()}</div>
              <div><span className="font-cinzel text-xs text-black">Időtartam:</span> {(() => {
                const dur = SPELL_DURATION_ICONS[spell.duration || ''];
                return dur ? (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/40 border border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-300 ml-1" title={`${dur.name}: ${dur.description}`}>
                    <span>{dur.icon}</span>
                    <span className="font-bold">{spell.duration}</span>
                  </span>
                ) : (
                  <span className="ml-1">{spell.duration}</span>
                );
              })()}</div>
            </div>
            <p className="font-crimson text-sm text-gray-700 dark:text-gray-300">{spell.description}</p>
          </div>
        );
      })()}

      {/* School Info Modal */}
      {schoolModal && (() => {
        const schoolData = SPELL_SCHOOL_DESCRIPTIONS[schoolModal];
        if (!schoolData) return null;
        return (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
            onClick={() => setSchoolModal(null)}>
            <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-xl"
              onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
                    🧙 {schoolData.name} <span className="text-sm font-normal text-black">({schoolData.englishName})</span>
                  </h3>
                  <button onClick={() => setSchoolModal(null)} className="text-black hover:text-red-500 text-xl font-bold">✕</button>
                </div>
                <p className="font-crimson text-sm text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
                  {schoolData.description}
                </p>
                <div>
                  <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-2">
                    Képességek
                  </h4>
                  <ul className="space-y-1">
                    {schoolData.abilities.map((a, i) => (
                      <li key={i} className="font-crimson text-sm text-gray-600 dark:text-gray-400 flex items-start gap-2">
                        <span className="text-adnd-gold mt-0.5">•</span>
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
