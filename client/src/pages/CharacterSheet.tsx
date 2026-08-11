import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useCharacter } from '../hooks/useCharacter';
import {
  calculateAllModifiers, calculateTHAC0, calculateSavingThrows,
  RACE_NAMES, CLASS_NAMES, ALIGNMENT_NAMES,
  calculateWeaponProfSlots, getWeaponProfSlotGains, canSpecialise,
  WEAPON_PROF_LEVELS, WEAPON_PROF_BONUS, WEAPON_PROF_DAMAGE_BONUS,
  getMasteryData, WEAPON_MASTERY,
  calculateLevelFromXP, calculateLevelUpPreview, getXPForLevel,
  getRaceClassLevelCap, getEffectiveLevelCap, getPrimeRequisiteBonus,
  getClassAbilities, getNewAbilitiesForLevel,
  getRaceSavingThrowModifiers, getClassSavingThrowModifiers,
  getRaceAbilityModifiers, getClassAbilityModifiers,
  SAVE_LABELS, SAVE_KEYS,
  type AbilityScoreModifiers,
} from '../rules/adnd2e';
import { RACE_DESCRIPTIONS, CLASS_DESCRIPTIONS, ALIGNMENT_DESCRIPTIONS } from '../rules/descriptions';
import { getKitsForClass } from '../rules/kits';
import { useStore } from '../store/useStore';
import CharacterTabBar, { isSpellcaster } from '../components/CharacterTabBar';
import ConfirmDialog from '../components/ConfirmDialog';
import toast from 'react-hot-toast';
import type { Character, HpHistoryEntry } from '../types';

export default function CharacterSheet() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { character, loading, error } = useCharacter(id);
  const setCachedCharacter = useStore((s) => s.setCachedCharacter);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Character>>({});
  const [infoModal, setInfoModal] = useState<{ type: 'race' | 'class' | 'alignment'; key: string } | null>(null);
  const [showTHAC0Table, setShowTHAC0Table] = useState(false);
  const [showSavingTable, setShowSavingTable] = useState(false);
  const [showWeaponProfTable, setShowWeaponProfTable] = useState(false);
  const [editingXP, setEditingXP] = useState(false);
  const [xpInput, setXpInput] = useState(0);
  const [showXPTable, setShowXPTable] = useState(false);
  const [levelUpPreview, setLevelUpPreview] = useState<{
    newLevel: number;
    hpGain: number;
    changes: { label: string; oldValue: string | number; newValue: string | number; improved: boolean }[];
    gainedProficiency: boolean;
    newSlots: number;
  } | null>(null);
  const [savingRollResult, setSavingRollResult] = useState<{
    label: string; roll: number; target: number; success: boolean;
    raceMod: number; raceLabel: string;
    classMod: number; classLabel: string;
  } | null>(null);
  const [abilityRollResult, setAbilityRollResult] = useState<{
    label: string; roll: number; target: number; success: boolean;
    raceMod: number; raceLabel: string;
    classMod: number; classLabel: string;
  } | null>(null);
  const [editingHP, setEditingHP] = useState(false);
  const [hpValue, setHpValue] = useState(0);
  const [hpHistory, setHpHistory] = useState<HpHistoryEntry[]>([]);
  const [showHpHistory, setShowHpHistory] = useState(false);
  const [loadingHpHistory, setLoadingHpHistory] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const SAVE_KEY_MAP: Record<string, 'paralyzation' | 'rodStaffWand' | 'petrification' | 'breathWeapon' | 'spell'> = {
    [SAVE_LABELS.paralyzation]: 'paralyzation',
    [SAVE_LABELS.rodStaffWand]: 'rodStaffWand',
    [SAVE_LABELS.petrification]: 'petrification',
    [SAVE_LABELS.breathWeapon]: 'breathWeapon',
    [SAVE_LABELS.spell]: 'spell',
  };

  const rollSavingThrow = (label: string, target: number) => {
    const roll = Math.floor(Math.random() * 20) + 1;
    const saveKey = SAVE_KEY_MAP[label];
    if (!saveKey || !character) {
      setSavingRollResult({ label, roll, target, success: roll >= target, raceMod: 0, raceLabel: '', classMod: 0, classLabel: '' });
      if (id) api.logRoll(id, { action_type: 'saving', roll_type: 'd20', natural_roll: roll, total: roll, target, modifiers: [], result: `${label}: ${roll} >= ${target} — ${roll >= target ? 'SIKER' : 'KUDARC'}` }).catch(() => {});
      return;
    }
    const raceMods = getRaceSavingThrowModifiers(character.race);
    const classMods = getClassSavingThrowModifiers(character.class_name as any);
    const raceMod = raceMods[saveKey];
    const classMod = classMods[saveKey];
    const raceLabel = raceMod !== 0 ? `${RACE_NAMES[character.race]}` : '';
    const classLabel = classMod !== 0 ? `${CLASS_NAMES[character.class_name as keyof typeof CLASS_NAMES]}` : '';
    setSavingRollResult({ label, roll, target, success: roll >= target, raceMod, raceLabel, classMod, classLabel });
    // Faji/kaszt bónuszok a modifiers JSON mezőben — a kaland naplóban is megjelennek
    const savingMods: { name: string; value: number; source?: string }[] = [];
    if (raceMod !== 0) savingMods.push({ name: 'Faji módosító', value: raceMod, source: raceLabel });
    if (classMod !== 0) savingMods.push({ name: 'Kaszt módosító', value: classMod, source: classLabel });
    if (id) api.logRoll(id, { action_type: 'saving', roll_type: 'd20', natural_roll: roll, total: roll, target, modifiers: savingMods, result: `${label}: ${roll} >= ${target} — ${roll >= target ? 'SIKER' : 'KUDARC'}` }).catch(() => {});
  };

  const ABILITY_KEY_MAP: Record<string, keyof AbilityScoreModifiers> = {
    'STR': 'strength',
    'DEX': 'dexterity',
    'CON': 'constitution',
    'INT': 'intelligence',
    'WIS': 'wisdom',
    'CHA': 'charisma',
  };

  const rollAbilityCheck = (label: string, target: number) => {
    const roll = Math.floor(Math.random() * 20) + 1;
    const abilityKey = ABILITY_KEY_MAP[label];
    if (!abilityKey || !character) {
      const success = roll === 1 ? true : roll === 20 ? false : roll <= target;
      setAbilityRollResult({ label, roll, target, success, raceMod: 0, raceLabel: '', classMod: 0, classLabel: '' });
      if (id) api.logRoll(id, { action_type: 'ability', roll_type: 'd20', natural_roll: roll, total: roll, target, modifiers: [], result: `${label}: ${roll} <= ${target} — ${success ? 'SIKER' : 'KUDARC'}` }).catch(() => {});
      return;
    }
    const raceMods = getRaceAbilityModifiers(character.race);
    const classMods = getClassAbilityModifiers(character.class_name as any);
    const raceMod = raceMods[abilityKey];
    const classMod = classMods[abilityKey];
    const raceLabel = raceMod !== 0 ? `${RACE_NAMES[character.race]}` : '';
    const classLabel = classMod !== 0 ? `${CLASS_NAMES[character.class_name as keyof typeof CLASS_NAMES]}` : '';
    // AD&D 2E: d20 ≤ tulajdonság érték = siker (1 mindig siker, 20 mindig bukás)
    const success = roll === 1 ? true : roll === 20 ? false : roll <= target;
    setAbilityRollResult({ label, roll, target, success, raceMod, raceLabel, classMod, classLabel });
    // Faji/kaszt bónuszok a modifiers JSON mezőben — a kaland naplóban is megjelennek
    const abilityMods: { name: string; value: number; source?: string }[] = [];
    if (raceMod !== 0) abilityMods.push({ name: 'Faji módosító', value: raceMod, source: raceLabel });
    if (classMod !== 0) abilityMods.push({ name: 'Kaszt módosító', value: classMod, source: classLabel });
    if (id) api.logRoll(id, { action_type: 'ability', roll_type: 'd20', natural_roll: roll, total: roll, target, modifiers: abilityMods, result: `${label}: ${roll} <= ${target} — ${success ? 'SIKER' : 'KUDARC'}` }).catch(() => {});
  };



  // Load HP history when character is available
  useEffect(() => {
    if (!id || !character) return;
    (async () => {
      try {
        const history = await api.getHpHistory(id, 50);
        setHpHistory(history);
      } catch { /* non-critical */ }
    })();
  }, [id, character]);

  // Navigate away if character not found (only on fresh load, not cache)
  useEffect(() => {
    if (!id) return;
    if (!loading && !character && error) {
      toast.error('Karakter nem található');
      navigate('/characters');
    }
  }, [id, loading, character, error, navigate]);

  // Auto-expand all collapsible sections before printing
  useEffect(() => {
    const beforePrint = () => {
      setShowTHAC0Table(true);
      setShowSavingTable(true);
      setShowWeaponProfTable(true);
    };
    window.addEventListener('beforeprint', beforePrint);
    return () => window.removeEventListener('beforeprint', beforePrint);
  }, []);

  const handleSaveXP = async (newXP: number) => {
    if (!id || !character) return;
    const cls = character.class_name as any;
    const con = character.constitution;
    const oldLevel = character.level;
    const abilityScores = {
      strength: character.strength, dexterity: character.dexterity, constitution: character.constitution,
      intelligence: character.intelligence, wisdom: character.wisdom, charisma: character.charisma,
    };
    const newLevel = calculateLevelFromXP(newXP, cls, character.race, abilityScores);

    // If level changed, show preview
    if (newLevel > oldLevel) {
      const preview = calculateLevelUpPreview(oldLevel, newLevel, cls, character.wisdom, character.race, con);
      setLevelUpPreview({
        newLevel,
        hpGain: preview.hpGain,
        changes: preview.changes,
        gainedProficiency: preview.gainedProficiency,
        newSlots: preview.newSlots,
      });
      // Store new XP for later save
      setXpInput(newXP);
    } else {
      // No level change, just save XP
      try {
        await api.updateCharacter(id, { experience_points: newXP });
        if (id && character) setCachedCharacter(id, { ...character, experience_points: newXP });
        setEditingXP(false);
        toast.success('XP frissítve!');
      } catch {
        toast.error('Hiba az XP mentése során');
      }
    }
  };

  const confirmLevelUp = async () => {
    if (!id || !character || !levelUpPreview) return;
    try {
      const newMaxHP = character.max_hit_points + levelUpPreview.hpGain;
      await api.updateCharacter(id, {
        experience_points: xpInput,
        level: levelUpPreview.newLevel,
        max_hit_points: newMaxHP,
        current_hit_points: Math.min(character.current_hit_points + levelUpPreview.hpGain, newMaxHP),
        thac0: calculateTHAC0(levelUpPreview.newLevel, character.class_name as any),
        _hp_source: 'level_up',
      });
      const refreshed = await api.getCharacter(id);
      if (id) setCachedCharacter(id, refreshed);
      setEditingXP(false);
      setLevelUpPreview(null);
      const profMsg = levelUpPreview.gainedProficiency ? ` — 🏷️ Új fegyver képzettség slot (${levelUpPreview.newSlots})` : '';
      toast.success(`⬆️ Szintlépés! → ${levelUpPreview.newLevel}. szint — ❤️ +${levelUpPreview.hpGain} ÉP${profMsg}`, { duration: 5000 });
    } catch {
      toast.error('Hiba a szintlépés mentése során');
    }
  };

  const cancelLevelUp = () => {
    setLevelUpPreview(null);
    setXpInput(character?.experience_points ?? 0);
    setEditingXP(false);
  };

  const loadHpHistory = async () => {
    if (!id || !character) return;
    setLoadingHpHistory(true);
    try {
      const history = await api.getHpHistory(id, 50);
      setHpHistory(history);
    } catch {
      // Silently fail — history is non-critical
    } finally {
      setLoadingHpHistory(false);
    }
  };

  const saveHP = async (value: number) => {
    if (!id || !character) return;
    const clamped = Math.max(0, Math.min(value, character.max_hit_points));
    try {
      await api.updateCharacter(id, { current_hit_points: clamped });
      if (id && character) setCachedCharacter(id, { ...character, current_hit_points: clamped });
      setEditingHP(false);
      // Refresh HP history after change
      loadHpHistory();
    } catch {
      toast.error('Hiba az ÉP mentése során');
    }
  };

  const saveChanges = async () => {
    if (!id) return;
    try {
      // Recalculate derived stats
      const mods = calculateAllModifiers(
        editForm.strength ?? character?.strength ?? 10,
        editForm.strength_exceptional as number || undefined,
        editForm.dexterity ?? character?.dexterity ?? 10,
        editForm.constitution ?? character?.constitution ?? 10,
        editForm.intelligence ?? character?.intelligence ?? 10,
        editForm.wisdom ?? character?.wisdom ?? 10,
        editForm.charisma ?? character?.charisma ?? 10,
      );

      const cls = editForm.class_name || character?.class_name || 'fighter';
      const level = editForm.level ?? character?.level ?? 1;
      const updates = {
        ...editForm,
        thac0: calculateTHAC0(level, cls as any),
      };
      await api.updateCharacter(id, updates);
      const refreshed = await api.getCharacter(id);
      if (id) setCachedCharacter(id, refreshed);
      setEditing(false);
      toast.success('Karakter frissítve!');
    } catch {
      toast.error('Hiba a mentés során');
    }
  };

  if (loading && !character) return <div className="text-center py-12 font-crimson text-black">Betöltés...</div>;
  if (!character) return null;

  const abilityScores = {
    strength: character.strength, dexterity: character.dexterity, constitution: character.constitution,
    intelligence: character.intelligence, wisdom: character.wisdom, charisma: character.charisma,
  };

  const mods = calculateAllModifiers(
    character.strength, character.strength_exceptional as number || undefined,
    character.dexterity, character.constitution, character.intelligence, character.wisdom, character.charisma
  );

  const savingThrows = calculateSavingThrows(character.level, character.class_name as any, character.wisdom, character.race);

  const set = (field: string, value: any) => setEditForm((prev) => ({ ...prev, [field]: value }));

  const InputField = ({ field, label, type = 'text', min, max, placeholder }: {
    field: string; label: string; type?: string; min?: number; max?: number; placeholder?: string;
  }) => (
    <div>
      <label className="block text-xs font-cinzel mb-0.5 text-gray-600 dark:text-gray-400">{label}</label>
      {editing ? (
        <input type={type} min={min} max={max} value={(editForm as any)[field] ?? (character as any)[field] ?? ''}
          onChange={(e) => set(field, type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value)}
          className="input-field text-sm" placeholder={placeholder} />
      ) : (
        <div className="font-crimson text-sm">{(character as any)[field] || '—'}</div>
      )}
    </div>
  );

  return (
    <div className="space-y-6" id="character-sheet">
      {/* TabBar + Action Buttons */}
      <div className="no-print">
        <CharacterTabBar characterId={id!} characterName={`📜 ${character.name}`} canCastSpells={isSpellcaster(character.class_name)} />
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button onClick={() => { setEditing(!editing); setEditForm({}); }}
            className="btn-secondary text-sm">{editing ? '❌ Mégse' : '✏️ Szerkesztés'}</button>
          {editing && <button onClick={saveChanges} className="btn-primary text-sm">💾 Mentés</button>}
          <button onClick={() => window.print()} className="btn-secondary text-sm">🖨️ Nyomtatás</button>
          <button onClick={async () => {
            try {
              const data = await api.exportCharacter(id!);
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${character.name}.json`;
              a.click();
              URL.revokeObjectURL(url);
              toast.success('Exportálás sikeres');
            } catch {
              toast.error('Hiba az exportálás során');
            }
          }} className="btn-secondary text-sm">💾 Export</button>
          <button onClick={() => setShowDeleteConfirm(true)} className="btn-danger text-sm">🗑️</button>
        </div>
      </div>

      {/* Character Sheet Card */}
      <div className="card-ornate border-2 border-adnd-gold/40 print:border-black print:shadow-none">
        {/* Title */}
        <div className="text-center mb-6 border-b-2 border-adnd-gold/30 pb-4">
          <h2 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
            Karakterlap
          </h2>
          <p className="font-crimson text-gray-600 dark:text-gray-400 text-sm">
            AD&D 2nd Edition
          </p>
        </div>

        {/* Basic Info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <InputField field="name" label="Név" placeholder="Karakter neve" />
          <div>
            <label className="block text-xs font-cinzel mb-0.5 text-gray-600 dark:text-gray-400">Faj</label>
            {editing ? (
              <select value={editForm.race ?? character.race} onChange={(e) => set('race', e.target.value)}
                className="select-field text-sm">
                {Object.entries(RACE_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            ) : (
              <div className="font-crimson text-sm flex items-center gap-1">
                {RACE_NAMES[character.race]}
                <button onClick={() => setInfoModal({ type: 'race', key: character.race })}
                  className="text-adnd-gold hover:text-adnd-red text-xs cursor-pointer" title="Faj leírása">ℹ️</button>
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-cinzel mb-0.5 text-gray-600 dark:text-gray-400">Kaszt</label>
            {editing ? (
              <select value={editForm.class_name ?? character.class_name} onChange={(e) => set('class_name', e.target.value)}
                className="select-field text-sm">
                {Object.entries(CLASS_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            ) : (
              <div className="font-crimson text-sm flex items-center gap-1">
                {CLASS_NAMES[character.class_name as keyof typeof CLASS_NAMES] || character.class_name}
                <button onClick={() => setInfoModal({ type: 'class', key: character.class_name })}
                  className="text-adnd-gold hover:text-adnd-red text-xs cursor-pointer" title="Kaszt leírása">ℹ️</button>
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-cinzel mb-0.5 text-gray-600 dark:text-gray-400">Jellem</label>
            {editing ? (
              <select value={editForm.alignment ?? character.alignment} onChange={(e) => set('alignment', e.target.value)}
                className="select-field text-sm">
                {Object.entries(ALIGNMENT_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            ) : (
              <div className="font-crimson text-sm flex items-center gap-1">
                {ALIGNMENT_NAMES[character.alignment as keyof typeof ALIGNMENT_NAMES] || '—'}
                <button onClick={() => setInfoModal({ type: 'alignment', key: character.alignment || '' })}
                  className="text-adnd-gold hover:text-adnd-red text-xs cursor-pointer" title="Jellem leírása">ℹ️</button>
              </div>
            )}
          </div>
          <InputField field="gender" label="Nem" />
          <InputField field="age" label="Kor" type="number" />
          <InputField field="height" label="Magasság" />
          <InputField field="weight" label="Súly (kg)" type="number" />
          {character.kit && (() => {
            const kits = getKitsForClass(character.class_name);
            const kit = kits.find(k => k.id === character.kit);
            return kit ? (
              <div className="col-span-2 bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
                <label className="block text-xs font-cinzel mb-0.5 text-gray-600 dark:text-gray-400">Kit / Alkaszt</label>
                <div className="font-cinzel text-sm font-bold text-adnd-red dark:text-adnd-gold">{kit.name}</div>
                <p className="text-xs font-crimson text-gray-600 dark:text-gray-400 mt-1">{kit.description}</p>
                <ul className="mt-2 space-y-0.5">
                  {kit.effects.map((e, i) => (
                    <li key={i} className="text-xs font-crimson text-black dark:text-gray-400">✦ {e}</li>
                  ))}
                </ul>
              </div>
            ) : null;
          })()}
        </div>

        {/* Ability Scores */}
        <div className="mb-6">
          <h3 className="section-title">📊 Tulajdonságok</h3>
          <div className="grid grid-cols-3 md:grid-cols-7 gap-2">
            {[
              { field: 'strength', label: 'STR', val: character.strength, mod: `Támadás: ${mods.str.hitProbability >= 0 ? '+' : ''}${mods.str.hitProbability}`, mod2: `Sebzés: ${mods.str.damageAdjustment >= 0 ? '+' : ''}${mods.str.damageAdjustment}` },
              { field: 'dexterity', label: 'DEX', val: character.dexterity, mod: `Reakció: ${mods.dex.reactionAdjustment >= 0 ? '+' : ''}${mods.dex.reactionAdjustment}`, mod2: `AC: ${mods.dex.defensiveAdjustment >= 0 ? '+' : ''}${mods.dex.defensiveAdjustment}` },
              { field: 'constitution', label: 'CON', val: character.constitution, mod: `ÉP bónusz: ${mods.con.hpBonus >= 0 ? '+' : ''}${mods.con.hpBonus}`, mod2: `Életbenmaradás: ${mods.con.resurrectionSurvival}%` },
              { field: 'intelligence', label: 'INT', val: character.intelligence, mod: `Max varázslat szint: ${mods.int.spellLevel}`, mod2: `Tanulás: ${mods.int.chanceToLearnSpell}%` },
              { field: 'wisdom', label: 'WIS', val: character.wisdom, mod: `Mágikus védelem: ${mods.wis.magicalDefenseAdjustment >= 0 ? '+' : ''}${mods.wis.magicalDefenseAdjustment}`, mod2: `Pap bónusz: ${mods.wis.bonusPriestSpells}` },
              { field: 'charisma', label: 'CHA', val: character.charisma, mod: `Reakció: ${mods.cha.reactionAdjustment >= 0 ? '+' : ''}${mods.cha.reactionAdjustment}`, mod2: `Max szolgák: ${mods.cha.maximumHenchmen}` },
            ].map((s) => (
              <div key={s.field}
                className="stat-box cursor-pointer hover:ring-2 hover:ring-adnd-gold/50 hover:shadow-lg hover:shadow-adnd-gold/10 transition-all duration-200"
                onClick={() => !editing && rollAbilityCheck(s.label, s.val)}
                title={editing ? '' : 'Kattints a tulajdonságpróbához'}>
                <div className="font-cinzel text-xs text-black mb-0.5">{s.label}</div>
                {editing ? (
                  <input type="number" min={3} max={18} value={(editForm as any)[s.field] ?? s.val}
                    onChange={(e) => set(s.field, parseInt(e.target.value) || 3)}
                    onClick={(e) => e.stopPropagation()}
                    className="input-field text-center text-lg font-bold py-1" />
                ) : (
                  <div className="text-2xl font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{s.val}</div>
                )}
                <div className="text-xs font-crimson text-black mt-1">{s.mod}</div>
                <div className="text-xs font-crimson text-black">{s.mod2}</div>
                {!editing && (
                  <div className="text-[10px] font-crimson text-gray-400 mt-0.5 opacity-0 hover:opacity-100 transition-opacity">d20</div>
                )}
                {s.field === 'strength' && character.strength === 18 && character.strength_exceptional && (
                  <div className="text-xs font-cinzel text-adnd-gold mt-0.5">18/{String(character.strength_exceptional).padStart(2, '0')}</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Combat Stats */}
        <div className="mb-6">
          <h3 className="section-title">⚔️ Harci Értékek</h3>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="stat-box">
              <div className="text-xs font-cinzel text-black">THAC0</div>
              <div className="text-2xl font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{character.thac0}</div>
            </div>
            <div className="stat-box">
              <div className="text-xs font-cinzel text-black">AC</div>
              <div className="text-2xl font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{character.armor_class}</div>
            </div>
            <div className="stat-box">
              <div className="text-xs font-cinzel text-black">ÉP</div>
              {editingHP ? (
                <div className="flex items-center justify-center gap-1">
                  <input type="number" min={0} max={character.max_hit_points} value={hpValue}
                    onChange={(e) => setHpValue(parseInt(e.target.value) || 0)}
                    onBlur={() => saveHP(hpValue)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveHP(hpValue);
                      if (e.key === 'Escape') { setEditingHP(false); setHpValue(character.current_hit_points); }
                    }}
                    autoFocus className="input-field text-center text-lg font-bold py-0.5 w-20" />
                  <span className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">/{character.max_hit_points}</span>
                </div>
              ) : (
                <div className="text-2xl font-bold font-cinzel text-adnd-red dark:text-adnd-gold cursor-pointer hover:underline"
                  onClick={() => { setHpValue(character.current_hit_points); setEditingHP(true); }}>
                  {character.current_hit_points}/{character.max_hit_points}
                </div>
              )}
            </div>
            <div className="stat-box relative group">
              <div className="text-xs font-cinzel text-black">Szint</div>
              <div className="text-2xl font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{character.level}</div>
              {/* Level cap tooltip */}
              {(() => {
                const baseCap = getRaceClassLevelCap(character.race, character.class_name as any);
                const effectiveCap = getEffectiveLevelCap(character.race, character.class_name as any, abilityScores);
                const prBonus = baseCap !== null ? getPrimeRequisiteBonus(character.class_name as any, abilityScores) : 0;
                const isAtCap = effectiveCap !== null && character.level >= effectiveCap;
                return (
                  <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-gray-900 dark:bg-gray-800 text-white text-xs font-crimson shadow-xl border border-gray-700 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                    {effectiveCap !== null ? (
                      <>
                        <div className="font-cinzel font-bold text-adnd-gold mb-1">⛔ Faji szintkorlát</div>
                        <div className="space-y-0.5">
                          <div>Alap maximum: <span className="font-bold">{baseCap}.</span></div>
                          {prBonus > 0 && (
                            <div className="text-green-400">PR bónusz: <span className="font-bold">+{prBonus}</span></div>
                          )}
                          <div>Effektív max: <span className="font-bold">{effectiveCap}.</span></div>
                          <div>Jelenlegi szint: <span className="font-bold text-adnd-red">{character.level}.</span></div>
                          {isAtCap ? (
                            <div className="text-amber-400 font-bold mt-1">✅ Elérve!</div>
                          ) : (
                            <div>Hátralévő: <span className="font-bold text-green-400">{effectiveCap - character.level} szint</span></div>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="font-cinzel font-bold text-green-400 mb-1">✅ Nincs faji korlát</div>
                        <div className="text-gray-300">Ennek a faj+kaszt kombinációnak nincs szintkorlátja.</div>
                      </>
                    )}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 dark:bg-gray-800 rotate-45 -mt-1 border-r border-b border-gray-700"></div>
                  </div>
                );
              })()}
            </div>
            <div className="stat-box">
              <div className="text-xs font-cinzel text-black">Mozgás</div>
              <div className="text-2xl font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{character.movement}</div>
            </div>
            <div className="stat-box">
              <div className="text-xs font-cinzel text-black">XP</div>
              {editingXP ? (
                <div className="flex items-center gap-1">
                  <input type="number" min={0} value={xpInput}
                    onChange={(e) => setXpInput(parseInt(e.target.value) || 0)}
                    onBlur={() => handleSaveXP(xpInput)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveXP(xpInput);
                      if (e.key === 'Escape') { setEditingXP(false); setXpInput(character.experience_points); }
                    }}
                    autoFocus className="input-field text-center text-lg font-bold py-0.5 w-28" />
                </div>
              ) : (
                <div>
                  <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold cursor-pointer hover:underline flex items-center justify-center gap-1"
                    onClick={() => { setXpInput(character.experience_points); setEditingXP(true); }}>
                    {character.experience_points.toLocaleString()}
                    <span onClick={(e) => { e.stopPropagation(); setShowXPTable(true); }}
                      className="text-xs cursor-pointer text-adnd-gold hover:text-adnd-red transition-colors" title="Szintlépési követelmények">ℹ️</span>
                  </div>
                  {(() => {
                    const effectiveCap = getEffectiveLevelCap(character.race, character.class_name as any, abilityScores);
                    if (effectiveCap !== null && character.level >= effectiveCap) {
                      return <div className="text-xs font-crimson text-amber-600 dark:text-amber-400 mt-0.5">⛔ Max szint!</div>;
                    }
                    if (effectiveCap !== null && effectiveCap - character.level <= 2) {
                      return <div className="text-xs font-crimson text-amber-500 dark:text-amber-400 mt-0.5">⚠️ Max: {effectiveCap}. szint</div>;
                    }
                    return null;
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* HP History */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <h3 className="section-title mb-0">📊 ÉP Előzmények</h3>
            <div className="flex items-center gap-2">
              {hpHistory.length > 0 && showHpHistory && (
                <button onClick={async () => {
                  if (!confirm('Biztosan törlöd a nem szintlépésből származó ÉP előzményeket?')) return;
                  try {
                    await api.clearHpHistory(id!);
                    toast.success('ÉP előzmények visszaállítva');
                    loadHpHistory();
                  } catch { toast.error('Hiba a törlés során'); }
                }}
                  className="text-xs font-cinzel text-red-500 hover:text-red-700 cursor-pointer px-2 py-1 rounded border border-red-300 hover:border-red-500 transition-colors">
                  🗑️ Reset
                </button>
              )}
              <button onClick={() => { setShowHpHistory(!showHpHistory); if (!showHpHistory && hpHistory.length === 0) loadHpHistory(); }}
                className="text-xs font-cinzel text-adnd-gold hover:text-adnd-red cursor-pointer px-2 py-1 rounded border border-adnd-gold/30 hover:border-adnd-gold/60 transition-colors">
                {showHpHistory ? '▼ Rejtés' : '▶ Mutatás'}
              </button>
            </div>
          </div>
          {showHpHistory && (
            <div className="mt-3">
              {loadingHpHistory ? (
                <p className="text-center py-4 font-crimson text-gray-400 text-sm">Betöltés...</p>
              ) : hpHistory.length === 0 ? (
                <p className="text-center py-4 font-crimson text-gray-400 text-sm">Még nincsenek ÉP változások rögzítve.</p>
              ) : (
                <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                  {hpHistory.map((entry) => {
                    const isHeal = entry.change > 0;
                    const isDamage = entry.change < 0;
                    const maxDiff = entry.max_hp - (entry.new_hp ?? entry.previous_hp);
                    return (
                      <div key={entry.id} className={`flex items-center justify-between p-2 rounded border text-xs font-crimson ${
                        isHeal
                          ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                          : isDamage
                            ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                            : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600'
                      }`}>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`font-bold text-base ${
                            isHeal ? 'text-green-600 dark:text-green-400' :
                            isDamage ? 'text-red-600 dark:text-red-400' :
                            'text-black'
                          }`}>
                            {isHeal ? `+${entry.change}` : entry.change}
                          </span>
                          <div className="min-w-0">
                            <div className="text-gray-700 dark:text-gray-300 font-medium">
                              {entry.previous_hp} → {entry.new_hp} / {entry.max_hp}
                            </div>
                            <div className="text-black dark:text-gray-400 text-[10px]">
                              {entry.notes || (isHeal ? 'Gyógyítás' : isDamage ? 'Sebzés' : 'Változás')}
                            </div>
                          </div>
                        </div>
                        <div className="text-[10px] text-gray-400 dark:text-black shrink-0 ml-2 text-right">
                          {new Date(entry.created_at).toLocaleString('hu-HU')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* THAC0 with table lookup */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <h3 className="section-title mb-0">⚔️ THAC0 Táblázat</h3>
            <button onClick={() => setShowTHAC0Table(!showTHAC0Table)}
              className="text-xs font-cinzel text-adnd-gold hover:text-adnd-red cursor-pointer px-2 py-1 rounded border border-adnd-gold/30 hover:border-adnd-gold/60 transition-colors">
              {showTHAC0Table ? '▼ Rejtés' : '▶ Táblázat'}
            </button>
          </div>
          {showTHAC0Table && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-xs font-crimson">
                <thead>
                  <tr className="border-b border-adnd-gold/30">
                    <th className="px-2 py-1 text-left font-cinzel text-black">Szint</th>
                    <th className="px-2 py-1 text-center font-cinzel text-black">Harcos/Lovag/Vándor</th>
                    <th className="px-2 py-1 text-center font-cinzel text-black">Varázsló/Bárd</th>
                    <th className="px-2 py-1 text-center font-cinzel text-black">Pap/Druida</th>
                    <th className="px-2 py-1 text-center font-cinzel text-black">Tolvaj</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 18 }, (_, i) => i + 1).map((lvl) => {
                    const fighterTHAC0 = calculateTHAC0(lvl, 'fighter');
                    const mageTHAC0 = calculateTHAC0(lvl, 'mage');
                    const priestTHAC0 = calculateTHAC0(lvl, 'priest');
                    const rogueTHAC0 = calculateTHAC0(lvl, 'rogue');
                    const isCurrentLevel = lvl === character.level;
                    return (
                      <tr key={lvl} className={`border-b border-parchment-200 dark:border-gray-700 ${isCurrentLevel ? 'bg-adnd-gold/10 dark:bg-adnd-gold/5 font-bold' : ''}`}>
                        <td className="px-2 py-1 font-cinzel text-gray-600 dark:text-gray-400">
                          {isCurrentLevel && '▸ '}{lvl}
                        </td>
                        <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{fighterTHAC0}</td>
                        <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{mageTHAC0}</td>
                        <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{priestTHAC0}</td>
                        <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{rogueTHAC0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Saving Throws */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <h3 className="section-title mb-0">🎲 Mentődobások</h3>
            <button onClick={() => setShowSavingTable(!showSavingTable)}
              className="text-xs font-cinzel text-adnd-gold hover:text-adnd-red cursor-pointer px-2 py-1 rounded border border-adnd-gold/30 hover:border-adnd-gold/60 transition-colors">
              {showSavingTable ? '▼ Rejtés' : '▶ Táblázat'}
            </button>
          </div>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-2 text-center">
            {SAVE_KEYS.map((key) => {
              const label = SAVE_LABELS[key];
              const val = savingThrows[key];
              return (
                <div key={label}
                  className="stat-box cursor-pointer hover:ring-2 hover:ring-adnd-gold/50 hover:shadow-lg hover:shadow-adnd-gold/10 transition-all duration-200"
                  onClick={() => rollSavingThrow(label, val)}
                  title="Kattints a mentődobás próbához">
                  <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{val}</div>
                  <div className="text-xs font-crimson text-black">{label}</div>
                  <div className="text-[10px] font-crimson text-gray-400 mt-0.5 opacity-0 hover:opacity-100 transition-opacity">d20</div>
                </div>
              );
            })}
          </div>
          {showSavingTable && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-xs font-crimson">
                <thead>
                  <tr className="border-b border-adnd-gold/30">
                    <th className="px-2 py-1 text-left font-cinzel text-black">Szint</th>
                    <th className="px-2 py-1 text-center font-cinzel text-black">{SAVE_LABELS.paralyzation}</th>
                    {SAVE_KEYS.map((key) => (
                      <th key={key} className="px-2 py-1 text-center font-cinzel text-black">{SAVE_LABELS[key]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 18 }, (_, i) => i + 1).map((lvl) => {
                    const st = calculateSavingThrows(lvl, character.class_name as any, character.wisdom, character.race);
                    const isCurrentLevel = lvl === character.level;
                    return (
                      <tr key={lvl} className={`border-b border-parchment-200 dark:border-gray-700 ${isCurrentLevel ? 'bg-adnd-gold/10 dark:bg-adnd-gold/5 font-bold' : ''}`}>
                        <td className="px-2 py-1 font-cinzel text-gray-600 dark:text-gray-400">
                          {isCurrentLevel && '▸ '}{lvl}
                        </td>
                        {SAVE_KEYS.map((key) => (
                          <td key={key} className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{st[key]}</td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Weapon Proficiency Progression */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <h3 className="section-title mb-0">🗡️ Fegyver Képzettség Fejlődés</h3>
            <button onClick={() => setShowWeaponProfTable(!showWeaponProfTable)}
              className="text-xs font-cinzel text-adnd-gold hover:text-adnd-red cursor-pointer px-2 py-1 rounded border border-adnd-gold/30 hover:border-adnd-gold/60 transition-colors">
              {showWeaponProfTable ? '▼ Rejtés' : '▶ Táblázat'}
            </button>
          </div>
          {(() => {
            const totalSlots = calculateWeaponProfSlots(character.class_name as any, character.level);
            const slotGains = getWeaponProfSlotGains(character.class_name as any);
            const canSpec = canSpecialise(character.class_name as any);
            return (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
                  <div className="stat-box">
                    <div className="text-xs font-cinzel text-black">Összes Slot</div>
                    <div className="text-2xl font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{totalSlots}</div>
                    <div className="text-xs font-crimson text-black">Jelenlegi szinten</div>
                  </div>
                  <div className="stat-box">
                    <div className="text-xs font-cinzel text-black">Speciálizáció</div>
                    <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{canSpec ? '✅ Lehetséges' : '❌ Nem'}</div>
                    <div className="text-xs font-crimson text-black">Csak harcos kasztok</div>
                  </div>
                  <div className="stat-box">
                    <div className="text-xs font-cinzel text-black">Következő Slot</div>
                    <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">
                      {(() => {
                        const next = slotGains.find((l) => l > character.level);
                        return next ? `${next}. szint` : 'Nincs több';
                      })()}
                    </div>
                    <div className="text-xs font-crimson text-black">Szintlépéskor</div>
                  </div>
                </div>
                {showWeaponProfTable && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-xs font-crimson">
                      <thead>
                        <tr className="border-b border-adnd-gold/30">
                          <th className="px-2 py-1 text-left font-cinzel text-black">Szint</th>
                          <th className="px-2 py-1 text-center font-cinzel text-black">Harcos/Lovag/Vándor</th>
                          <th className="px-2 py-1 text-center font-cinzel text-black">Pap/Druida</th>
                          <th className="px-2 py-1 text-center font-cinzel text-black">Tolvaj</th>
                          <th className="px-2 py-1 text-center font-cinzel text-black">Varázsló/Bárd</th>
                          <th className="px-2 py-1 text-center font-cinzel text-black">Slot</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: 18 }, (_, i) => i + 1).map((lvl) => {
                          const warriorSlots = 4 + Math.floor((lvl - 1) / 2);
                          const priestDruidSlots = 3 + Math.floor((lvl - 1) / 3);
                          const rogueSlots = 2 + Math.floor((lvl - 1) / 3);
                          const wizardBardSlots = 2 + Math.floor((lvl - 1) / 4);
                          const currentSlots = calculateWeaponProfSlots(character.class_name as any, lvl);
                          const isCurrentLevel = lvl === character.level;
                          return (
                            <tr key={lvl} className={`border-b border-parchment-200 dark:border-gray-700 ${isCurrentLevel ? 'bg-adnd-gold/10 dark:bg-adnd-gold/5 font-bold' : ''}`}>
                              <td className="px-2 py-1 font-cinzel text-gray-600 dark:text-gray-400">
                                {isCurrentLevel && '▸ '}{lvl}
                              </td>
                              <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{warriorSlots}</td>
                              <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{priestDruidSlots}</td>
                              <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{rogueSlots}</td>
                              <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{wizardBardSlots}</td>
                              <td className="px-2 py-1 text-center text-adnd-red dark:text-adnd-gold">{currentSlots}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <div className="mt-3 p-3 bg-parchment-50 dark:bg-gray-700/50 rounded border border-parchment-300 dark:border-gray-600">
                      <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-2">Speciálizációs Szintek</h4>
                      <div className="grid grid-cols-5 gap-2 text-center">
                        {WEAPON_PROF_LEVELS.slice(1).map((name, i) => {
                          const mastery = WEAPON_MASTERY[i];
                          return (
                            <div key={i} className="p-2 rounded border border-parchment-300 dark:border-gray-600">
                              <div className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold">Lv {i + 1}</div>
                              <div className="font-crimson text-xs text-gray-600 dark:text-gray-400 mt-0.5">{name}</div>
                              <div className="text-xs font-crimson text-black mt-0.5">+{WEAPON_PROF_BONUS[i + 1]} THAC0/+{WEAPON_PROF_DAMAGE_BONUS[i + 1]} Sebzés</div>
                              {mastery.minCharLevel > 1 && (
                                <div className="text-[10px] font-crimson text-yellow-600 dark:text-yellow-400 mt-0.5">📋 Min. {mastery.minCharLevel}. szint</div>
                              )}
                              {mastery.effects.length > 0 && (
                                <div className="mt-1 flex flex-col gap-0.5">
                                  {mastery.effects.map((eff, j) => (
                                    <span key={j} className="text-[10px] font-crimson text-blue-600 dark:text-blue-400">{eff}</span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {!canSpec && (
                        <p className="font-crimson text-xs text-black dark:text-gray-400 mt-2">
                          ⚠️ A(z) {CLASS_NAMES[character.class_name as keyof typeof CLASS_NAMES]} kaszt nem specializálódhat. Csak a harcos kasztok (Harcos, Lovag, Vándor) érhetik el a 2+ szintű fegyver képzettséget.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>

        {/* Class Abilities */}
        <div className="mb-6">
          <h3 className="section-title">⚡ Kaszt Képességek</h3>
          {(() => {
            const abilities = getClassAbilities(character.class_name as any, character.level);
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {abilities.map((ability, i) => {
                  const isNewLevel = character.level === ability.level;
                  return (
                    <div key={i} className={`p-3 rounded border text-xs font-crimson ${
                      ability.type === 'combat'
                        ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
                        : ability.type === 'spellcasting'
                          ? 'bg-purple-50 dark:bg-purple-900/10 border-purple-200 dark:border-purple-800'
                          : ability.type === 'active'
                            ? 'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800'
                            : 'bg-gray-50 dark:bg-gray-700/30 border-gray-200 dark:border-gray-700'
                    } ${isNewLevel ? 'ring-2 ring-adnd-gold/50' : ''}`}>
                      <div className="flex items-start gap-1.5">
                        <span className={`mt-0.5 text-xs ${
                          ability.type === 'combat' ? 'text-red-500' :
                          ability.type === 'spellcasting' ? 'text-purple-500' :
                          ability.type === 'active' ? 'text-blue-500' : 'text-black'
                        }`}>
                          {ability.type === 'combat' ? '⚔️' :
                           ability.type === 'spellcasting' ? '🧙' :
                           ability.type === 'active' ? '✨' : '📖'}
                        </span>
                        <div className="flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-cinzel font-bold text-gray-800 dark:text-gray-200 text-xs">
                              {ability.name}
                            </span>
                            <span className="text-[10px] font-cinzel text-gray-400 dark:text-black">
                              ({ability.level}. szint)
                            </span>
                            {isNewLevel && (
                              <span className="text-[10px] font-cinzel text-adnd-gold font-bold">
                                ★ ÚJ
                              </span>
                            )}
                          </div>
                          <p className="text-gray-600 dark:text-gray-400 mt-0.5">
                            {ability.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {abilities.length === 0 && (
                  <p className="text-sm font-crimson text-black col-span-2 text-center py-4">
                    Nincsenek kaszt-képességek ehhez a kaszthoz.
                  </p>
                )}
              </div>
            );
          })()}
        </div>

        {/* Modifier Details */}
        <div className="mb-6">
          <h3 className="section-title">📋 Módosító Részletek</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm font-crimson">
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
              <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-1">Erő (STR)</h4>
              <p>Támadás: {mods.str.hitProbability >= 0 ? '+' : ''}{mods.str.hitProbability}</p>
              <p>Sebzés: {mods.str.damageAdjustment >= 0 ? '+' : ''}{mods.str.damageAdjustment}</p>
              <p>Teherbírás: {mods.str.weightAllowance} font</p>
              <p>Ajtó nyitás: {mods.str.openDoors}</p>
              <p>Rúdás: {mods.str.bendBarsLiftGates}%</p>
            </div>
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
              <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-1">Ügyesség (DEX)</h4>
              <p>Reakció: {mods.dex.reactionAdjustment >= 0 ? '+' : ''}{mods.dex.reactionAdjustment}</p>
              <p>Lövés: {mods.dex.missileAttackModifier >= 0 ? '+' : ''}{mods.dex.missileAttackModifier}</p>
              <p>Védelem: {mods.dex.defensiveAdjustment >= 0 ? '+' : ''}{mods.dex.defensiveAdjustment}</p>
            </div>
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
              <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-1">Állóképesség (CON)</h4>
              <p>ÉP bónusz: {mods.con.hpBonus >= 0 ? '+' : ''}{mods.con.hpBonus}</p>
              <p>Életbenmaradás: {mods.con.resurrectionSurvival}%</p>
              <p>Rendszer sokk: {mods.con.systemShock}%</p>
            </div>
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
              <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-1">Intelligencia (INT)</h4>
              <p>Max varázslat szint: {mods.int.spellLevel}</p>
              <p>Tanulási esély: {mods.int.chanceToLearnSpell}%</p>
              <p>Max varázslatok/szint: {mods.int.maximumSpellsPerLevel}</p>
            </div>
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
              <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-1">Bölcsesség (WIS)</h4>
              <p>Mágikus védelem: {mods.wis.magicalDefenseAdjustment >= 0 ? '+' : ''}{mods.wis.magicalDefenseAdjustment}</p>
              <p>Pap bónusz varázslat: {mods.wis.bonusPriestSpells}</p>
              <p>Varázslat sikertelenség: {mods.wis.spellFailure}%</p>
            </div>
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
              <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-1">Karizma (CHA)</h4>
              <p>Reakció: {mods.cha.reactionAdjustment >= 0 ? '+' : ''}{mods.cha.reactionAdjustment}</p>
              <p>Max szolgák: {mods.cha.maximumHenchmen}</p>
              <p>Hűség: {mods.cha.loyaltyBase >= 0 ? '+' : ''}{mods.cha.loyaltyBase}</p>
            </div>
          </div>
        </div>

        {/* Backstory */}
        {(character.backstory || character.origin) && (
          <div className="mb-6">
            <h3 className="section-title">📖 Háttértörténet</h3>
            {character.origin && (
              <p className="font-crimson text-sm text-gray-600 dark:text-gray-400 mb-2">
                <span className="font-cinzel font-bold">Származás:</span> {character.origin}
              </p>
            )}
            {character.backstory && (
              <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600 font-crimson text-sm italic">
                "{character.backstory}"
              </div>
            )}
          </div>
        )}
      </div>

      {/* Ability Check Roll Result Modal */}
      {abilityRollResult && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
          onClick={() => setAbilityRollResult(null)}>
          <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-sm w-full shadow-xl"
            onClick={(e) => e.stopPropagation()}>
            <div className="p-6 text-center">
              <div className="text-6xl mb-4">🎲</div>
              <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">
                Tulajdonságpróba: {abilityRollResult.label}
              </h3>
              <p className="text-xs font-crimson text-black dark:text-gray-400 mb-6">
                A karakter próbálkozik egy képességpróbával.
              </p>

              <div className="flex justify-center items-center gap-6 mb-6">
                <div className="text-center">
                  <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">🎲 Dobás</div>
                  <div className={`text-5xl font-bold font-cinzel transition-colors duration-300 ${
                    abilityRollResult.roll === 1
                      ? 'text-green-500 animate-pulse'
                      : abilityRollResult.roll === 20
                        ? 'text-red-500 animate-pulse'
                        : abilityRollResult.success
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                  }`}>
                    {abilityRollResult.roll}
                  </div>
                  {abilityRollResult.roll === 1 && (
                    <div className="text-[10px] font-cinzel text-green-500 mt-1">💰 Automatikus siker!</div>
                  )}
                  {abilityRollResult.roll === 20 && (
                    <div className="text-[10px] font-cinzel text-red-500 mt-1">💀 Automatikus bukás!</div>
                  )}
                </div>
                <div className="text-3xl font-cinzel text-gray-400 dark:text-black">vs</div>
                <div className="text-center">
                  <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">🎯 Tulajdonság</div>
                  <div className="text-5xl font-bold font-cinzel text-adnd-gold">{abilityRollResult.target}</div>
                </div>
              </div>

              {/* Modifier Breakdown */}
              {(abilityRollResult.raceMod !== 0 || abilityRollResult.classMod !== 0) && (
                <div className="mb-4 bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                  <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">
                    🏷️ Faji módosítók
                  </div>
                  <div className="space-y-1.5 text-left">
                    {abilityRollResult.raceMod !== 0 && (
                      <div className="flex items-center justify-between text-xs font-crimson">
                        <span className="text-gray-600 dark:text-gray-400">
                          🧝 {abilityRollResult.raceLabel}
                        </span>
                        <span className={`font-bold ${abilityRollResult.raceMod > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                          {abilityRollResult.raceMod > 0 ? '+' : ''}{abilityRollResult.raceMod}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className={`p-4 rounded-lg text-sm font-crimson font-bold border-2 ${
                abilityRollResult.success
                  ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-400 dark:border-green-600'
                  : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-400 dark:border-red-600'
              }`}>
                <div className="text-2xl mb-2">{abilityRollResult.success ? '✅' : '❌'}</div>
                <div className="font-cinzel">
                  {abilityRollResult.success
                    ? `${abilityRollResult.roll} ≤ ${abilityRollResult.target} — SIKER!`
                    : `${abilityRollResult.roll} > ${abilityRollResult.target} — KUDARC!`}
                </div>
                <p className="font-crimson font-normal text-xs mt-1 opacity-80">
                  {abilityRollResult.success
                    ? 'A karakter sikeresen teljesítette a próbát!'
                    : 'A karakter nem járt sikerrel...'}
                </p>
              </div>

              <button onClick={() => setAbilityRollResult(null)}
                className="mt-4 btn-secondary text-sm">
                ✕ Bezárás
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Saving Throw Roll Result Modal */}
      {savingRollResult && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
          onClick={() => setSavingRollResult(null)}>
          <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-sm w-full shadow-xl"
            onClick={(e) => e.stopPropagation()}>
            <div className="p-6 text-center">
              <div className="text-6xl mb-4">🎲</div>
              <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">
                Mentődobás: {savingRollResult.label}
              </h3>
              <p className="text-xs font-crimson text-black dark:text-gray-400 mb-6">
                A karakter próbál ellenállni a hatásnak.
              </p>

              <div className="flex justify-center items-center gap-6 mb-6">
                <div className="text-center">
                  <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">🎲 Dobás</div>
                  <div className={`text-5xl font-bold font-cinzel transition-colors duration-300 ${
                    savingRollResult.roll === 20
                      ? 'text-green-500 animate-pulse'
                      : savingRollResult.roll === 1
                        ? 'text-red-500 animate-pulse'
                        : savingRollResult.success
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                  }`}>
                    {savingRollResult.roll}
                  </div>
                  {savingRollResult.roll === 20 && (
                    <div className="text-[10px] font-cinzel text-green-500 mt-1">💰 NAT 20!</div>
                  )}
                  {savingRollResult.roll === 1 && (
                    <div className="text-[10px] font-cinzel text-red-500 mt-1">💀 NAT 1!</div>
                  )}
                </div>
                <div className="text-3xl font-cinzel text-gray-400 dark:text-black">vs</div>
                <div className="text-center">
                  <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">🎯 Célérték</div>
                  <div className="text-5xl font-bold font-cinzel text-adnd-gold">{savingRollResult.target}</div>
                </div>
              </div>

              {/* Modifier Breakdown */}
              {(savingRollResult.raceMod !== 0 || savingRollResult.classMod !== 0) && (
                <div className="mb-4 bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                  <div className="text-xs font-cinzel text-black dark:text-gray-400 mb-2">
                    🏷️ Módosítók
                  </div>
                  <div className="space-y-1.5 text-left">
                    {savingRollResult.raceMod !== 0 && (
                      <div className="flex items-center justify-between text-xs font-crimson">
                        <span className="text-gray-600 dark:text-gray-400">
                          🧝 Faj ({savingRollResult.raceLabel})
                        </span>
                        <span className="font-bold text-green-600 dark:text-green-400">
                          +{savingRollResult.raceMod}
                        </span>
                      </div>
                    )}
                    {savingRollResult.classMod !== 0 && (
                      <div className="flex items-center justify-between text-xs font-crimson">
                        <span className="text-gray-600 dark:text-gray-400">
                          ⚔️ Kaszt ({savingRollResult.classLabel})
                        </span>
                        <span className="font-bold text-green-600 dark:text-green-400">
                          +{savingRollResult.classMod}
                        </span>
                      </div>
                    )}
                    {savingRollResult.raceMod !== 0 || savingRollResult.classMod !== 0 ? (
                      <div className="border-t border-gray-200 dark:border-gray-600 pt-1.5 mt-1.5 flex items-center justify-between text-xs font-crimson">
                        <span className="text-black dark:text-gray-400">
                          🔢 Összes bónusz
                        </span>
                        <span className="font-bold text-green-600 dark:text-green-400">
                          +{savingRollResult.raceMod + savingRollResult.classMod}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}

              <div className={`p-4 rounded-lg text-sm font-crimson font-bold border-2 ${
                savingRollResult.success
                  ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-400 dark:border-green-600'
                  : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-400 dark:border-red-600'
              }`}>
                <div className="text-2xl mb-2">{savingRollResult.success ? '✅' : '❌'}</div>
                <div className="font-cinzel">
                  {savingRollResult.success
                    ? `${savingRollResult.roll} ≥ ${savingRollResult.target} — SIKER!`
                    : `${savingRollResult.roll} < ${savingRollResult.target} — KUDARC!`}
                </div>
                <p className="font-crimson font-normal text-xs mt-1 opacity-80">
                  {savingRollResult.success
                    ? 'A karakter ellenállt a hatásnak!'
                    : 'A karakter nem tudott ellenállni...'}
                </p>
              </div>

              <button onClick={() => setSavingRollResult(null)}
                className="mt-4 btn-secondary text-sm">
                ✕ Bezárás
              </button>
            </div>
          </div>
        </div>
      )}

      {/* XP Requirements Table Modal */}
      {showXPTable && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
          onClick={() => setShowXPTable(false)}>
          <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-md w-full max-h-[80vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
                  📈 Szintlépési Követelmények
                </h3>
                <button onClick={() => setShowXPTable(false)} className="text-black hover:text-red-500 text-xl font-bold">✕</button>
              </div>

              <p className="text-xs font-crimson text-black dark:text-gray-400 mb-4">
                A(z) {CLASS_NAMES[character.class_name as keyof typeof CLASS_NAMES] || character.class_name} kaszt számára szükséges XP mennyiség szintenként.
              </p>
              {(() => {
                const baseCap = getRaceClassLevelCap(character.race, character.class_name as any);
                const effectiveCap = getEffectiveLevelCap(character.race, character.class_name as any, abilityScores);
                const prBonus = baseCap !== null ? getPrimeRequisiteBonus(character.class_name as any, abilityScores) : 0;
                if (baseCap === null) return null;
                return (
                  <div className={`text-xs font-crimson mb-4 p-2 rounded ${
                    character.level >= effectiveCap!
                      ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                      : 'bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-600'
                  }`}>
                    ⛔ Faji szintkorlát: maximum <strong>{baseCap}. szint</strong> érhető el alapból.
                    {prBonus > 0 && (
                      <> PR bónusz: <strong>+{prBonus} szint</strong> → effektív max: <strong>{effectiveCap}. szint</strong></>
                    )}
                    {prBonus === 0 && (
                      <> A karakter maximum <strong>{baseCap}. szintig</strong> fejlődhet ezzel a faj+kaszt kombinációval.</>
                    )}
                    {character.level >= (effectiveCap ?? 0) && ' A karakter elérte a maximális szintet!'}
                  </div>
                );
              })()}

              <table className="w-full text-xs font-crimson">
                <thead>
                  <tr className="border-b border-adnd-gold/30">
                    <th className="px-3 py-1.5 text-left font-cinzel text-black">Szint</th>
                    <th className="px-3 py-1.5 text-right font-cinzel text-black">Szükséges XP</th>
                    <th className="px-3 py-1.5 text-right font-cinzel text-black">Különbség</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const cls = character.class_name;
                    const currentXP = character.experience_points;
                    const nextLevel = calculateLevelFromXP(currentXP, cls as any) + 1;
                    const rows: { level: number; xp: number }[] = [];
                    for (let lvl = 1; lvl <= 20; lvl++) {
                      const required = getXPForLevel(cls, lvl);
                      if (required === 0) break; // No more data beyond this level
                      rows.push({ level: lvl, xp: required });
                    }
                    return rows.map(({ level, xp }) => {
                      const isCurrent = level === character.level;
                      const isNext = level === nextLevel;
                      const diff = xp - currentXP;
                      return (
                        <tr key={level} className={`border-b border-parchment-200 dark:border-gray-700 ${
                          isNext
                            ? 'bg-green-50 dark:bg-green-900/20 font-bold'
                            : isCurrent
                              ? 'bg-adnd-gold/10 dark:bg-adnd-gold/5 font-bold'
                              : ''
                        }`}>
                          <td className="px-3 py-1.5 font-cinzel text-gray-600 dark:text-gray-400">
                            {isCurrent && '▸ '}{isNext && '▶ '}{level}.
                            {isNext && <span className="text-green-600 dark:text-green-400 ml-1 text-[10px]">(következő)</span>}
                          </td>
                          <td className={`px-3 py-1.5 text-right font-cinzel ${
                            isNext ? 'text-green-700 dark:text-green-300' : isCurrent ? 'text-adnd-red dark:text-adnd-gold' : 'text-gray-600 dark:text-gray-400'
                          }`}>
                            {xp.toLocaleString()}
                          </td>
                          <td className="px-3 py-1.5 text-right font-crimson text-black dark:text-gray-400">
                            {diff <= 0 ? '—' : `${diff.toLocaleString()} XP`}
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>

              <div className="mt-4 text-[10px] font-crimson text-gray-400 dark:text-black text-center">
                Jelenlegi XP: <span className="font-bold text-adnd-red dark:text-adnd-gold">{character.experience_points.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Level Up Preview Modal */}
      {levelUpPreview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
          onClick={() => {}}>
          <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
                  ⬆️ Szintlépés!
                </h3>
              </div>

              <div className="text-center mb-4">
                <span className="text-3xl font-cinzel font-bold text-adnd-gold">{levelUpPreview.newLevel}. szint</span>
              </div>

              {/* HP Gain */}
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded border border-green-300 dark:border-green-700 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">❤️</span>
                  <div>
                    <div className="font-cinzel font-bold text-sm text-green-700 dark:text-green-300">
                      +{levelUpPreview.hpGain} Életerőpont
                    </div>
                    <div className="text-xs font-crimson text-green-600 dark:text-green-400">
                      Az új maximum ÉP automatikusan hozzáadódik.
                    </div>
                  </div>
                </div>
              </div>

              {/* Changes List */}
              {levelUpPreview.changes.length > 0 && (
                <div className="mb-4">
                  <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-2">
                    Változó értékek:
                  </h4>
                  <div className="space-y-1.5">
                    {levelUpPreview.changes.map((change, i) => (
                      <div key={i} className={`flex items-center justify-between p-2 rounded text-sm ${
                        change.improved
                          ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                          : 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
                      }`}>
                        <span className="font-crimson text-gray-700 dark:text-gray-300">{change.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-cinzel text-gray-400 line-through">{change.oldValue}</span>
                          <span className="text-adnd-gold font-bold font-cinzel">→ {change.newValue}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Proficiency warning */}
              {levelUpPreview.gainedProficiency && (
                <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded border border-amber-300 dark:border-amber-700 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">🏷️</span>
                    <div>
                      <div className="font-cinzel font-bold text-sm text-amber-700 dark:text-amber-300">
                        Új fegyver képzettség slot!
                      </div>
                      <div className="text-xs font-crimson text-amber-600 dark:text-amber-400">
                        Összesen {levelUpPreview.newSlots} slot érhető el. Ne felejtsd elkölteni a Képzettségek oldalon!
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* New Class Abilities */}
              {(() => {
                const newAbilities = getNewAbilitiesForLevel(character.class_name as any, levelUpPreview.newLevel);
                if (newAbilities.length === 0) return null;
                return (
                  <div className="mb-4">
                    <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-2">
                      ⚡ Új kaszt képességek:
                    </h4>
                    <div className="space-y-1.5">
                      {newAbilities.map((ability, i) => (
                        <div key={i} className={`p-2 rounded text-sm ${
                          ability.type === 'combat'
                            ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                            : ability.type === 'spellcasting'
                              ? 'bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800'
                              : ability.type === 'active'
                                ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                                : 'bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600'
                        }`}>
                          <div className="flex items-center gap-2">
                            <span>{ability.type === 'combat' ? '⚔️' : ability.type === 'spellcasting' ? '🧙' : ability.type === 'active' ? '✨' : '📖'}</span>
                            <div>
                              <div className="font-cinzel font-bold text-xs text-gray-800 dark:text-gray-200">
                                {ability.name}
                              </div>
                              <p className="text-xs font-crimson text-gray-600 dark:text-gray-400 mt-0.5">
                                {ability.description}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* No changes message */}
              {levelUpPreview.changes.length === 0 && !levelUpPreview.gainedProficiency && (() => {
                const newAbilities = getNewAbilitiesForLevel(character.class_name as any, levelUpPreview.newLevel);
                return newAbilities.length === 0 ? (
                  <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded border border-gray-200 dark:border-gray-600 mb-4">
                    <p className="text-sm font-crimson text-black dark:text-gray-400 text-center">
                      Ezen a szinten nincs változás a harci értékekben vagy mentődobásokban.
                    </p>
                  </div>
                ) : null;
              })()}

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end mt-2">
                <button onClick={cancelLevelUp}
                  className="btn-secondary text-sm">❌ Mégse</button>
                <button onClick={confirmLevelUp}
                  className="btn-primary text-sm">✅ Elfogadás</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={showDeleteConfirm}
        title="Karakter törlése"
        message={`Biztosan törlöd a következő karaktert: ${character.name}? Ez a művelet nem visszavonható, és az összes kapcsolódó adat (felszerelés, varázslatok, képzettségek, harci napló) is törlődik.`}
        confirmLabel="🗑️ Törlés"
        cancelLabel="Mégse"
        confirmVariant="danger"
        loading={deleting}
        onConfirm={async () => {
          setDeleting(true);
          try {
            await api.deleteCharacter(id!);
            toast.success('Törölve');
            navigate('/characters');
          } catch {
            toast.error('Hiba a törlés során');
            setDeleting(false);
            setShowDeleteConfirm(false);
          }
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      {/* Info Modal */}
      {infoModal && (() => {
        if (infoModal.type === 'alignment') {
          const data = ALIGNMENT_DESCRIPTIONS[infoModal.key];
          if (!data) return null;
          return (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
              onClick={() => setInfoModal(null)}>
              <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-xl"
                onClick={(e) => e.stopPropagation()}>
                <div className="p-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
                      ⚖️ {data.name} <span className="text-sm font-normal text-black">({data.abbreviation})</span>
                    </h3>
                    <button onClick={() => setInfoModal(null)} className="text-black hover:text-red-500 text-xl font-bold">✕</button>
                  </div>
                  <p className="font-crimson text-sm text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
                    {data.description}
                  </p>
                  {data.examples && data.examples.length > 0 && (
                    <div>
                      <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-2">Példák</h4>
                      <ul className="space-y-1">
                        {data.examples.map((a, i) => (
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
        }
        const isRace = infoModal.type === 'race';
        const data = isRace ? RACE_DESCRIPTIONS[infoModal.key] : CLASS_DESCRIPTIONS[infoModal.key];
        if (!data) return null;
        return (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
            onClick={() => setInfoModal(null)}>
            <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-xl"
              onClick={(e) => e.stopPropagation()}>
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
                    {isRace ? '🧝' : '⚔️'} {data.name}
                  </h3>
                  <button onClick={() => setInfoModal(null)} className="text-black hover:text-red-500 text-xl font-bold">✕</button>
                </div>
                <p className="font-crimson text-sm text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
                  {data.description}
                </p>
                {'modifiers' in data && (
                  <div className="bg-parchment-100 dark:bg-gray-700/50 p-3 rounded mb-3">
                    <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-1">Módosítók</h4>
                    <p className="font-crimson text-sm text-gray-600 dark:text-gray-400">{data.modifiers}</p>
                  </div>
                )}
                {'hitDie' in data && (
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                      <span className="font-cinzel text-xs text-black">Életkocka:</span>
                      <span className="font-crimson text-sm ml-1">{(data as any).hitDie}</span>
                    </div>
                    <div className="bg-parchment-100 dark:bg-gray-700/50 p-2 rounded">
                      <span className="font-cinzel text-xs text-black">Fegyverek:</span>
                      <span className="font-crimson text-sm ml-1">{(data as any).weapons}</span>
                    </div>
                  </div>
                )}
                {'requirements' in data && (
                  <div className="bg-parchment-100 dark:bg-gray-700/50 p-3 rounded mb-3">
                    <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-1">Követelmények</h4>
                    <p className="font-crimson text-sm text-gray-600 dark:text-gray-400">{(data as any).requirements}</p>
                  </div>
                )}
                <div>
                  <h4 className="font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold mb-2">
                    {isRace ? 'Különleges képességek' : 'Képességek'}
                  </h4>
                  <ul className="space-y-1">
                    {data.abilities.map((a, i) => (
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
