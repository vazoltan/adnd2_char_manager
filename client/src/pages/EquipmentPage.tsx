import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import { WEAPONS, ARMORS, RACE_NAMES, CLASS_NAMES, calculateAttacksPerRound } from '../rules/adnd2e';
import { WEAPON_DESCRIPTIONS, ARMOR_DESCRIPTIONS } from '../rules/descriptions';
import CharacterTabBar, { isSpellcaster } from '../components/CharacterTabBar';
import { useCharacter } from '../hooks/useCharacter';
import { useStore } from '../store/useStore';
import toast from 'react-hot-toast';
import type { Equipment } from '../types';

// Szerkeszthető pénznemek a pénztárca boxban
const CURRENCIES = [
  { field: 'gold', label: 'Arany', icon: '🪙' },
  { field: 'silver', label: 'Ezüst', icon: '🥈' },
  { field: 'copper', label: 'Réz', icon: '🟤' },
  { field: 'gemstones', label: 'Drágakő', icon: '💎' },
] as const;

type CurrencyField = typeof CURRENCIES[number]['field'];

export default function EquipmentPage() {
  const { id } = useParams<{ id: string }>();
  const { character, loading } = useCharacter(id);
  const setCachedCharacter = useStore((s) => s.setCachedCharacter);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loadingEq, setLoadingEq] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [addType, setAddType] = useState<'weapon' | 'armor' | 'other'>('weapon');
  const [customName, setCustomName] = useState('');
  const [customWeight, setCustomWeight] = useState<number>(0);
  const [customValue, setCustomValue] = useState<number>(0);
  const [selectedPreset, setSelectedPreset] = useState('');
  const [infoModal, setInfoModal] = useState<{ type: 'weapon' | 'armor'; key: string } | null>(null);
  // Szerkesztés alatt álló pénznem (field + pillanatnyi input érték)
  const [editingCurrency, setEditingCurrency] = useState<{ field: CurrencyField; value: number } | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoadingEq(true);
    api.getEquipment(id).then((eq) => {
      setEquipment(eq);
    }).catch(() => toast.error('Hiba'))
      .finally(() => setLoadingEq(false));
  }, [id]);

  const handleAddPreset = async () => {
    if (!id || !selectedPreset) return;
    try {
      if (addType === 'weapon') {
        const w = WEAPONS.find((wp) => wp.id === selectedPreset);
        if (!w) return;
        await api.addEquipment(id, {
          item_type: 'weapon', name: w.name, weight: 5, quantity: 1, value: 0,
          damage_s_m: w.damageSM, damage_l: w.damageL, speed_factor: w.speedFactor,
          armor_class_bonus: 0, is_equipped: 1,
        });
      } else if (addType === 'armor') {
        const a = ARMORS.find((ar) => ar.id === selectedPreset);
        if (!a) return;
        await api.addEquipment(id, {
          item_type: 'armor', name: a.name, weight: a.weight, quantity: 1, value: a.cost,
          damage_s_m: undefined, damage_l: undefined, speed_factor: undefined,
          armor_class_bonus: -a.baseAC, is_equipped: 1,
        });
      }
      const eq = await api.getEquipment(id);
      setEquipment(eq);
      setShowAdd(false);
      setSelectedPreset('');
      toast.success('Tárgy hozzáadva!');
    } catch {
      toast.error('Hiba a tárgy hozzáadásakor');
    }
  };

  const handleAddCustom = async () => {
    if (!id || !customName.trim()) return;
    try {
      await api.addEquipment(id, {
        item_type: addType, name: customName, weight: customWeight,
        quantity: 1, value: customValue, damage_s_m: undefined, damage_l: undefined,
        speed_factor: undefined, armor_class_bonus: 0, is_equipped: 0,
      });
      const eq = await api.getEquipment(id);
      setEquipment(eq);
      setShowAdd(false);
      setCustomName('');
      setCustomWeight(0);
      setCustomValue(0);
      toast.success('Tárgy hozzáadva!');
    } catch {
      toast.error('Hiba');
    }
  };

  const handleDelete = async (itemId: string) => {
    if (!id) return;
    try {
      await api.deleteEquipment(id, itemId);
      setEquipment((prev) => prev.filter((e) => e.id !== itemId));
      toast.success('Törölve');
    } catch {
      toast.error('Hiba');
    }
  };

  const handleToggleEquip = async (itemId: string) => {
    if (!id) return;
    try {
      await api.toggleEquip(id, itemId);
      setEquipment((prev) => prev.map((e) =>
        e.id === itemId ? { ...e, is_equipped: e.is_equipped ? 0 : 1 } : e
      ));
    } catch {
      toast.error('Hiba');
    }
  };

  // Pénznem szerkesztés mentése (kattintás → input, Enter/blur ment, Escape visszavon)
  const saveCurrency = async (field: CurrencyField, rawValue: number) => {
    setEditingCurrency(null);
    if (!id || !character) return;
    const value = Math.max(0, Math.floor(rawValue) || 0);
    try {
      await api.updateCharacter(id, { [field]: value });
      if (id && character) setCachedCharacter(id, { ...character, [field]: value });
      toast.success('Pénz frissítve');
    } catch {
      toast.error('Hiba a pénz mentésekor');
    }
  };

  if ((loading || loadingEq) && !character) return <div className="text-center py-12 font-crimson text-black">Betöltés...</div>;
  if (!character) return null;

  const totalWeight = equipment.reduce((sum, e) => sum + (e.weight * e.quantity), 0);
  const weapons = equipment.filter((e) => e.item_type === 'weapon');
  const armors = equipment.filter((e) => e.item_type === 'armor');
  const other = equipment.filter((e) => e.item_type !== 'weapon' && e.item_type !== 'armor');

  return (
    <div className="space-y-6">
      <div className="no-print">
        <CharacterTabBar characterId={id!} characterName="🛡️ Felszerelés" canCastSpells={isSpellcaster(character.class_name)} />
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button onClick={() => setShowAdd(!showAdd)} className="btn-primary text-sm">
            {showAdd ? '❌ Mégse' : '➕ Tárgy Hozzáadása'}
          </button>
        </div>
      </div>

      {/* Súly + Pénztárca összefoglaló */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          <div className="stat-box text-center">
            <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{totalWeight} font</div>
            <div className="text-xs font-cinzel text-black">Összsúly</div>
          </div>
          <div className="rounded border-2 border-adnd-gold/40 bg-parchment-50 dark:bg-gray-800 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-cinzel font-bold text-adnd-red dark:text-adnd-gold">💰 Pénztárca</span>
              <span className="text-[10px] font-crimson text-gray-400">Kattints a szerkesztéshez</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CURRENCIES.map((c) => {
                const isEditing = editingCurrency?.field === c.field;
                const value = character[c.field] ?? 0;
                return (
                  <div key={c.field}
                    className="text-center rounded border border-parchment-300 dark:border-gray-600 bg-white/60 dark:bg-gray-700/50 p-1.5 cursor-pointer hover:ring-2 hover:ring-adnd-gold/50 transition-all duration-150"
                    title={`${c.label} szerkesztése`}
                    onClick={() => setEditingCurrency({ field: c.field, value })}>
                    {isEditing ? (
                      <input
                        type="number"
                        min={0}
                        value={editingCurrency!.value}
                        autoFocus
                        onChange={(e) => setEditingCurrency({ field: c.field, value: parseInt(e.target.value) || 0 })}
                        onBlur={() => saveCurrency(c.field, editingCurrency!.value)}
                        onKeyDown={(e) => {
                          // Enter: csak blur-t váltunk ki — az onBlur ment egyszer, így nincs dupla mentés
                          if (e.key === 'Enter') e.currentTarget.blur();
                          if (e.key === 'Escape') setEditingCurrency(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="input-field text-center text-lg font-bold py-0.5 w-full" />
                    ) : (
                      <>
                        <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold leading-tight">
                          {value.toLocaleString()}
                        </div>
                        <div className="text-[10px] font-cinzel text-black">{c.icon} {c.label}</div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="stat-box text-center">
            <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{equipment.length}</div>
            <div className="text-xs font-cinzel text-black">Tárgyak</div>
          </div>
        </div>
      </div>

      {/* Add Panel */}
      {showAdd && (
        <div className="card-ornate">
          <h3 className="section-title">➕ Új Tárgy</h3>
          <div className="flex gap-2 mb-3">
            {(['weapon', 'armor', 'other'] as const).map((t) => (
              <button key={t} onClick={() => setAddType(t)}
                className={`px-3 py-1 rounded text-xs font-cinzel ${
                  addType === t ? 'bg-adnd-gold text-gray-900' : 'bg-gray-200 dark:bg-gray-700'
                }`}>
                {t === 'weapon' ? '⚔️ Fegyver' : t === 'armor' ? '🛡️ Páncél' : '🎒 Egyéb'}
              </button>
            ))}
          </div>

          {addType === 'weapon' && (
            <div className="mb-3">
              <select value={selectedPreset} onChange={(e) => setSelectedPreset(e.target.value)} className="select-field text-sm">
                <option value="">-- Válassz fegyvert --</option>
                {WEAPONS.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.damageSM})</option>
                ))}
              </select>
            </div>
          )}
          {addType === 'armor' && (
            <div className="mb-3">
              <select value={selectedPreset} onChange={(e) => setSelectedPreset(e.target.value)} className="select-field text-sm">
                <option value="">-- Válassz páncélt --</option>
                {ARMORS.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} (AC {a.baseAC})</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-2">
            {(addType !== 'weapon' || !selectedPreset) && (
              <>
                <input value={customName} onChange={(e) => setCustomName(e.target.value)}
                  className="input-field text-sm flex-1" placeholder="Tárgy neve" />
                <input type="number" value={customWeight} onChange={(e) => setCustomWeight(parseFloat(e.target.value) || 0)}
                  className="input-field text-sm w-24" placeholder="Súly" />
                <input type="number" value={customValue} onChange={(e) => setCustomValue(parseInt(e.target.value) || 0)}
                  className="input-field text-sm w-24" placeholder="Érték" />
              </>
            )}
            <button onClick={selectedPreset ? handleAddPreset : handleAddCustom}
              disabled={addType === 'weapon' && !selectedPreset && !customName.trim()}
              className="btn-gold text-sm disabled:opacity-50">
              Hozzáadás
            </button>
          </div>
        </div>
      )}

      {/* Weapons */}
      {weapons.length > 0 && (
        <div className="card-ornate">
          <h3 className="section-title">⚔️ Fegyverek ({weapons.length})</h3>
          <div className="space-y-2">
            {weapons.map((w) => (
              <div key={w.id} className={`flex justify-between items-center p-2 rounded ${
                w.is_equipped ? 'bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-700' : 'bg-white/50 dark:bg-gray-700/50'
              }`}>
                <div className="flex-1">
                  <span className="font-cinzel text-sm font-bold">{w.name}</span>
                  {w.damage_s_m && <span className="text-xs font-crimson text-black ml-2">S/M: {w.damage_s_m}</span>}
                  {w.damage_l && <span className="text-xs font-crimson text-black ml-1">L: {w.damage_l}</span>}
                  {w.speed_factor && <span className="text-xs font-crimson text-black ml-1">Seb: {w.speed_factor}</span>}
                  <span className="text-xs font-crimson text-black ml-1">{w.weight} font</span>
                  {character && (() => {
                    const wp = WEAPONS.find(we => we.name === w.name);
                    if (!wp) return null;
                    const apr = calculateAttacksPerRound(wp, character.class_name as any, character.level);
                    return <span className="text-xs font-crimson text-adnd-gold ml-1 font-bold">Tám/kör: {apr}</span>;
                  })()}
                  <button onClick={() => setInfoModal({ type: 'weapon', key: w.name })}
                    className="text-adnd-gold hover:text-adnd-red text-xs ml-1 cursor-pointer" title="Fegyver leírása">ℹ️</button>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => handleToggleEquip(w.id)}
                    className={`text-xs px-2 py-1 rounded ${w.is_equipped ? 'bg-green-200 dark:bg-green-800' : 'bg-gray-200 dark:bg-gray-700'}`}>
                    {w.is_equipped ? '✅ Felszerelve' : '📌'}
                  </button>
                  <button onClick={() => handleDelete(w.id)} className="text-xs px-2 py-1 rounded bg-red-100 dark:bg-red-900/30 hover:bg-red-200">
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Armors */}
      {armors.length > 0 && (
        <div className="card-ornate">
          <h3 className="section-title">🛡️ Páncélok ({armors.length})</h3>
          <div className="space-y-2">
            {armors.map((a) => (
              <div key={a.id} className={`flex justify-between items-center p-2 rounded ${
                a.is_equipped ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-300 dark:border-blue-700' : 'bg-white/50 dark:bg-gray-700/50'
              }`}>
                <div className="flex-1">
                  <span className="font-cinzel text-sm font-bold">{a.name}</span>
                  {a.armor_class_bonus !== 0 && <span className="text-xs font-crimson text-black ml-2">AC: {a.armor_class_bonus > 0 ? '+' : ''}{a.armor_class_bonus}</span>}
                  <span className="text-xs font-crimson text-black ml-1">{a.weight} font</span>
                  <button onClick={() => setInfoModal({ type: 'armor', key: a.name })}
                    className="text-adnd-gold hover:text-adnd-red text-xs ml-1 cursor-pointer" title="Páncél leírása">ℹ️</button>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => handleToggleEquip(a.id)}
                    className={`text-xs px-2 py-1 rounded ${a.is_equipped ? 'bg-blue-200 dark:bg-blue-800' : 'bg-gray-200 dark:bg-gray-700'}`}>
                    {a.is_equipped ? '✅ Felszerelve' : '📌'}
                  </button>
                  <button onClick={() => handleDelete(a.id)} className="text-xs px-2 py-1 rounded bg-red-100 dark:bg-red-900/30 hover:bg-red-200">
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Other */}
      {other.length > 0 && (
        <div className="card-ornate">
          <h3 className="section-title">🎒 Egyéb Tárgyak ({other.length})</h3>
          <div className="space-y-2">
            {other.map((e) => (
              <div key={e.id} className="flex justify-between items-center p-2 rounded bg-white/50 dark:bg-gray-700/50">
                <div className="flex-1">
                  <span className="font-cinzel text-sm font-bold">{e.name}</span>
                  <span className="text-xs font-crimson text-black ml-2">{e.weight} font</span>
                  {e.quantity > 1 && <span className="text-xs font-crimson text-black ml-1">x{e.quantity}</span>}
                </div>
                <button onClick={() => handleDelete(e.id)} className="text-xs px-2 py-1 rounded bg-red-100 dark:bg-red-900/30 hover:bg-red-200">
                  🗑️
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {equipment.length === 0 && (
        <div className="card text-center py-8">
          <p className="font-crimson text-black">A felszerelés üres. Adj hozzá tárgyakat!</p>
        </div>
      )}

      {/* Info Modal */}
      {infoModal && (() => {
        const isWeapon = infoModal.type === 'weapon';
        const data = isWeapon
          ? Object.values(WEAPON_DESCRIPTIONS).find((w) => w.name === infoModal.key)
          : Object.values(ARMOR_DESCRIPTIONS).find((a) => a.name === infoModal.key);
        if (!data) return null;
        return (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
            onClick={() => setInfoModal(null)}>
            <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-xl"
              onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
                    {isWeapon ? '⚔️' : '🛡️'} {data.name}
                  </h3>
                  <button onClick={() => setInfoModal(null)} className="text-black hover:text-red-500 text-xl font-bold">✕</button>
                </div>
                <p className="font-crimson text-sm text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
                  {data.description}
                </p>
                {isWeapon ? (
                  <>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">S/M Sebzés:</span>
                        <span className="font-crimson text-sm ml-1 font-bold">{(data as any).damageSM}</span>
                      </div>
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">L Sebzés:</span>
                        <span className="font-crimson text-sm ml-1 font-bold">{(data as any).damageL}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-2 mb-3">
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Típus:</span>
                        <span className="font-crimson text-sm ml-1">{((data as any).type === 'melee' || (data as any).type === 'Közeli') ? 'Közelharc' : 'Lőfegyver'}</span>
                      </div>
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Méret:</span>
                        <span className="font-crimson text-sm ml-1">{(data as any).size}</span>
                      </div>
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Sebesség:</span>
                        <span className="font-crimson text-sm ml-1">{(data as any).speedFactor}</span>
                      </div>
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Támadás/kör:</span>
                        <span className="font-crimson text-sm ml-1 font-bold text-adnd-red dark:text-adnd-gold">{character ? calculateAttacksPerRound(data as any, character.class_name as any, character.level) : (data as any).attacksPerRound || '1'}</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Alap AC:</span>
                        <span className="font-crimson text-sm ml-1 font-bold">{(data as any).baseAC}</span>
                      </div>
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Súly:</span>
                        <span className="font-crimson text-sm ml-1">{(data as any).weight} font</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Max DEX bónusz:</span>
                        <span className="font-crimson text-sm ml-1">+{(data as any).maxDexBonus}</span>
                      </div>
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Varázskudarc:</span>
                        <span className="font-crimson text-sm ml-1">{(data as any).spellFailure}%</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Mozgásbüntetés:</span>
                        <span className="font-crimson text-sm ml-1">-{(data as any).movementPenalty}</span>
                      </div>
                      <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                        <span className="font-cinzel text-xs text-black">Érték:</span>
                        <span className="font-crimson text-sm ml-1">{(data as any).cost} arany</span>
                      </div>
                    </div>
                  </>
                )}
                {data.specialAbilities && data.specialAbilities.length > 0 && (
                  <div>
                    <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-2">
                      Különlegességek
                    </h4>
                    <ul className="space-y-1">
                      {data.specialAbilities.map((a, i) => (
                        <li key={i} className="font-crimson text-sm text-gray-600 dark:text-gray-400 flex items-start gap-2">
                          <span className="text-adnd-gold mt-0.5">•</span>
                          {a}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
