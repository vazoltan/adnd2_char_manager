import { useState, useEffect, useCallback, useRef } from 'react';
import {
  GENERATION_METHODS, generateStats, rollExceptionalStrength, getRecommendedClasses, CLASS_NAMES,
  calculateStrengthModifiers, calculateDexterityModifiers, calculateConstitutionModifiers,
  calculateIntelligenceModifiers, calculateWisdomModifiers, calculateCharismaModifiers,
  type GenerationMethod, type StatRollSet,
} from '../rules/adnd2e';
import type { CharacterClass } from '../types';

// ============================================================
// TÍPUSOK
// ============================================================

interface AbilityScoreGeneratorProps {
  onAccept: (stats: {
    strength: number;
    strength_exceptional?: number;
    intelligence: number;
    wisdom: number;
    dexterity: number;
    constitution: number;
    charisma: number;
  }) => void;
  onCancel?: () => void;
  defaultMethodId?: MethodId;
  onMethodChange?: (methodId: MethodId) => void;
  initialStats?: {
    strength: number;
    strength_exceptional?: number | '';
    intelligence: number;
    wisdom: number;
    dexterity: number;
    constitution: number;
    charisma: number;
  } | null;
  onStatsChange?: (stats: {
    strength: number;
    strength_exceptional?: number;
    intelligence: number;
    wisdom: number;
    dexterity: number;
    constitution: number;
    charisma: number;
  }) => void;
}

type MethodId = 'method_i' | 'method_ii' | 'method_iii' | 'method_iv' | 'method_v' | 'point_buy';

const STAT_LABELS: Record<string, { short: string; long: string; icon: string }> = {
  strength: { short: 'STR', long: 'Erő', icon: '💪' },
  dexterity: { short: 'DEX', long: 'Ügyesség', icon: '🏃' },
  constitution: { short: 'CON', long: 'Állóképesség', icon: '❤️' },
  intelligence: { short: 'INT', long: 'Intelligencia', icon: '🧠' },
  wisdom: { short: 'WIS', long: 'Bölcsesség', icon: '🕯️' },
  charisma: { short: 'CHA', long: 'Karizma', icon: '👑' },
};

const STAT_KEYS: (keyof StatRollSet)[] = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];

// ============================================================
// MÓDOSÍTÓ MEGJELENÍTŐ
// ============================================================

function getModifierString(statKey: string, value: number, exceptional?: { roll: number; label: string } | null): string | null {
  if (value < 3) return null;

  const formatNum = (n: number): string => n > 0 ? `+${n}` : `${n}`;

  switch (statKey) {
    case 'strength': {
      const strExc = exceptional
        ? exceptional.label === '00' ? 100 : exceptional.roll
        : undefined;
      const mod = calculateStrengthModifiers(value, strExc);
      const parts: string[] = [];
      if (mod.hitProbability !== 0) parts.push(`${formatNum(mod.hitProbability)} hit`);
      if (mod.damageAdjustment !== 0) parts.push(`${formatNum(mod.damageAdjustment)} sebzés`);
      if (mod.openDoors > 1) parts.push(`ajtó ${mod.openDoors}`);
      return parts.length > 0 ? parts.join(' / ') : null;
    }
    case 'dexterity': {
      const mod = calculateDexterityModifiers(value);
      const parts: string[] = [];
      if (mod.defensiveAdjustment !== 0) parts.push(`AC ${formatNum(mod.defensiveAdjustment)}`);
      if (mod.missileAttackModifier !== 0) parts.push(`távolsági ${formatNum(mod.missileAttackModifier)}`);
      if (mod.reactionAdjustment !== 0) parts.push(`reakció ${formatNum(mod.reactionAdjustment)}`);
      return parts.length > 0 ? parts.join(' / ') : null;
    }
    case 'constitution': {
      const mod = calculateConstitutionModifiers(value);
      const parts: string[] = [];
      if (mod.hpBonus !== 0) parts.push(`${formatNum(mod.hpBonus)} HP`);
      return parts.length > 0 ? parts.join(' / ') : null;
    }
    case 'intelligence': {
      const mod = calculateIntelligenceModifiers(value);
      const parts: string[] = [];
      if (mod.spellLevel > 0) parts.push(`${mod.spellLevel}. szintű varázslat`);
      if (mod.chanceToLearnSpell > 0) parts.push(`${mod.chanceToLearnSpell}% tanulás`);
      if (mod.maximumSpellsPerLevel > 0) parts.push(`max ${mod.maximumSpellsPerLevel} varázslat/szint`);
      return parts.length > 0 ? parts.join(' / ') : null;
    }
    case 'wisdom': {
      const mod = calculateWisdomModifiers(value);
      const parts: string[] = [];
      if (mod.magicalDefenseAdjustment !== 0) parts.push(`mentő ${formatNum(mod.magicalDefenseAdjustment)}`);
      if (mod.bonusPriestSpells > 0) parts.push(`${formatNum(mod.bonusPriestSpells)} bónusz pap varázslat`);
      return parts.length > 0 ? parts.join(' / ') : null;
    }
    case 'charisma': {
      const mod = calculateCharismaModifiers(value);
      const parts: string[] = [];
      if (mod.reactionAdjustment !== 0) parts.push(`reakció ${formatNum(mod.reactionAdjustment)}`);
      if (mod.maximumHenchmen > 0) parts.push(`max ${mod.maximumHenchmen} fegyverhordozó`);
      return parts.length > 0 ? parts.join(' / ') : null;
    }
    default:
      return null;
  }
}

// ============================================================
// TULAJDONSÁG KÁRTYA
// ============================================================

function StatCard({
  statKey, label, icon, value, isRolling, exceptional, onExceptionalRoll,
  pointBuyValue, onPointBuyChange, isPointBuy, showModifiers,
}: {
  statKey: string; label: string; icon: string;
  value: number; isRolling: boolean;
  exceptional?: { roll: number; label: string } | null; onExceptionalRoll?: () => void;
  pointBuyValue?: number; onPointBuyChange?: (delta: number) => void; isPointBuy?: boolean;
  showModifiers?: boolean;
}) {
  const SHORT_TO_KEY: Record<string, string> = {
    'STR': 'strength', 'DEX': 'dexterity', 'CON': 'constitution',
    'INT': 'intelligence', 'WIS': 'wisdom', 'CHA': 'charisma',
  };
  const modifierText = showModifiers ? getModifierString(SHORT_TO_KEY[statKey] || statKey.toLowerCase(), value, exceptional) : null;

  return (
    <div className={`relative p-3 rounded-lg border-2 transition-all ${
      isRolling ? 'border-adnd-gold/60 bg-adnd-gold/5 animate-pulse' : 'border-parchment-300 dark:border-gray-600 bg-parchment-50 dark:bg-gray-700/50'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-lg">{icon}</span>
          <span className="font-cinzel text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
            {statKey}
          </span>
          <span className="font-crimson text-[10px] text-gray-400">({label})</span>
        </div>
      </div>

      {/* Value display */}
      <div className="flex items-baseline gap-1">
        <span className={`text-3xl font-cinzel font-bold transition-colors ${
          value >= 15 ? 'text-green-600 dark:text-green-400' :
          value >= 12 ? 'text-adnd-gold' :
          value >= 9 ? 'text-gray-700 dark:text-gray-300' :
          'text-red-500 dark:text-red-400'
        }`}>
          {value}
        </span>
        {exceptional && (
          <span className="text-xs font-crimson text-adnd-red dark:text-adnd-gold bg-adnd-red/10 dark:bg-adnd-gold/10 px-1.5 py-0.5 rounded">
            18/{exceptional.label}
          </span>
        )}
      </div>

      {/* Modifier display */}
      {modifierText && (
        <div className="mt-1 text-[10px] font-crimson text-black dark:text-gray-400 leading-tight">
          {modifierText}
        </div>
      )}

      {/* Point buy controls */}
      {isPointBuy && onPointBuyChange && (
        <div className="mt-2 flex items-center gap-2">
          <button onClick={() => onPointBuyChange(-1)} disabled={(pointBuyValue || 0) <= 3}
            className="w-7 h-7 rounded-full border border-adnd-gold/40 text-adnd-gold hover:bg-adnd-gold/10 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-sm">
            −
          </button>
          <span className="font-crimson text-xs text-black">{pointBuyValue}</span>
          <button onClick={() => onPointBuyChange(1)} disabled={(pointBuyValue || 0) >= 18}
            className="w-7 h-7 rounded-full border border-adnd-gold/40 text-adnd-gold hover:bg-adnd-gold/10 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-sm">
            +
          </button>
        </div>
      )}

      {/* Exceptional STR */}
      {statKey === 'strength' && value === 18 && !exceptional && onExceptionalRoll && (
        <button onClick={onExceptionalRoll}
          className="mt-2 w-full px-2 py-1 rounded text-[10px] font-cinzel font-bold bg-adnd-red/10 border border-adnd-red/30 text-adnd-red dark:text-adnd-gold dark:border-adnd-gold/30 hover:bg-adnd-red/20 transition-colors">
          🎲 Dobj Exceptional Strength-öt!
        </button>
      )}
    </div>
  );
}

// ============================================================
// MÓDSZER LEÍRÓ PANEL
// ============================================================

function MethodDescription({ method }: { method: GenerationMethod }) {
  if (!method) return null;

  const styleColors: Record<string, string> = {
    'Klasszikus': 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700',
    'Hardcore': 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700',
    'Megbocsátó': 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700',
    'Taktikus': 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700',
    'High Power': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-300 dark:border-yellow-700',
    'Tervező': 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700',
  };

  return (
    <div className="space-y-4 font-crimson">
      {/* Style badge */}
      <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-cinzel font-bold border ${
        styleColors[method.style.split(' — ')[0]] || 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
      }`}>
        🎯 {method.style}
      </div>

      {/* Full description */}
      <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
        {method.fullDesc}
      </div>

      {/* Stats box */}
      <div className="bg-parchment-100 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600 text-xs space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="font-cinzel text-black dark:text-gray-400 min-w-[80px]">Könyv:</span>
          <span className="text-gray-700 dark:text-gray-300 italic">{method.book}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-cinzel text-black dark:text-gray-400 min-w-[80px]">Jellemző:</span>
          <span className="text-gray-700 dark:text-gray-300">{method.strength}</span>
        </div>
      </div>

      {/* How to roll */}
      <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
        <p className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold uppercase tracking-wider">📋 Dobás menete</p>
        <ul className="list-disc list-inside space-y-0.5">
          <li>Dobj <strong>{method.diceCount}d6</strong>-ot{method.dropLowest ? ', a legkisebbet dobd el' : ''}</li>
          <li>Ismételd meg <strong>{method.totalRolls}-szor</strong></li>
          {method.keepBest > 0 && <li>Tartsd meg a legjobb <strong>{method.keepBest}</strong> eredményt</li>}
          {method.setsCount > 1 && <li>Dobj <strong>{method.setsCount} teljes sorozatot</strong>, válaszd ki a legjobbat</li>}
          <li>{method.inOrder ? 'A kapott értékek sorrendben kerülnek a tulajdonságokhoz — nem lehet áthelyezni!' : 'Az értékeket szabadon oszthatod el a tulajdonságok között'}</li>
        </ul>
      </div>
    </div>
  );
}

// ============================================================
// FŐ KOMPONENS
// ============================================================

export default function AbilityScoreGenerator({ onAccept, onCancel, defaultMethodId, onMethodChange, initialStats, onStatsChange }: AbilityScoreGeneratorProps) {
  const [methodId, setMethodId] = useState<MethodId>(defaultMethodId || 'method_iv');

  const handleMethodChange = (newId: MethodId) => {
    setMethodId(newId);
    onMethodChange?.(newId);
  };
  const [statSet, setStatSet] = useState<StatRollSet | null>(null);
  const [sets, setSets] = useState<StatRollSet[]>([]);
  const [selectedSetIndex, setSelectedSetIndex] = useState<number>(-1);
  const [assignedValues, setAssignedValues] = useState<Record<string, number>>({});
  const [exceptionalStr, setExceptionalStr] = useState<{ roll: number; label: string } | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [rollingStat, setRollingStat] = useState<string | null>(null);

  // Point buy
  const [pointBudget, setPointBudget] = useState(75);
  const [pointValues, setPointValues] = useState<Record<string, number>>({
    strength: 8, intelligence: 8, wisdom: 8, dexterity: 8, constitution: 8, charisma: 8,
  });

  // Generated stats for free assignment
  const [availableValues, setAvailableValues] = useState<number[]>([]);

  // Method IV: sorting & filtering
  const [sortMethodIvBySum, setSortMethodIvBySum] = useState(false);
  const [minRequirements, setMinRequirements] = useState<Record<string, number>>({});
  const [showFilter, setShowFilter] = useState(false);

  // Track previous methodId to distinguish mount from method change
  const prevMethodIdRef = useRef(methodId);

  const method = GENERATION_METHODS.find(m => m.id === methodId)!;
  const isPointBuy = methodId === 'point_buy';
  const isInOrder = method.inOrder;

  const totalPoints = Object.values(assignedValues).reduce((a, b) => a + b, 0);
  const average = totalPoints / 6;
  const maxVal = Math.max(...Object.values(assignedValues));
  const minVal = Math.min(...Object.values(assignedValues));

  const pointBuyTotal = Object.values(pointValues).reduce((a, b) => a + b, 0);
  const pointBuyRemaining = pointBudget - pointBuyTotal;

  // Ajánlott kasztok
  const recommendations = getRecommendedClasses({
    strength: assignedValues.strength || 8,
    dexterity: assignedValues.dexterity || 8,
    constitution: assignedValues.constitution || 8,
    intelligence: assignedValues.intelligence || 8,
    wisdom: assignedValues.wisdom || 8,
    charisma: assignedValues.charisma || 8,
  });

  // ============================================================
  // DOBÁS LOGIKA
  // ============================================================

  const doRollAll = useCallback(() => {
    setExceptionalStr(null);
    setIsRolling(true);

    const result = generateStats(method);

    if (methodId === 'point_buy') {
      setIsRolling(false);
      return;
    }

    if (method.setsCount > 1) {
      setSets(result.sets);
      setSelectedSetIndex(-1);
      setStatSet(null);
      setAssignedValues({});
      setIsRolling(false);
      return;
    }

    const newStatSet = result.statSet;
    setStatSet(newStatSet);

    // Animate: rapid dice cycling for 500ms, then settle
    let animFrame = 0;
    const totalAnimFrames = 10;
    const animInterval = setInterval(() => {
      animFrame++;
      // Create temp rolled-looking values on the stat cards
      if (animFrame < totalAnimFrames) {
        setRollingStat('all');
      } else {
        clearInterval(animInterval);
        setRollingStat(null);
        // Build assigned values
        if (!isInOrder) {
          const values = STAT_KEYS.map(k => newStatSet[k].total);
          setAvailableValues(values);
          const defaultAssign: Record<string, number> = {};
          STAT_KEYS.forEach((k, i) => { defaultAssign[k] = values[i] || 8; });
          setAssignedValues(defaultAssign);
        } else {
          const defaultAssign: Record<string, number> = {};
          STAT_KEYS.forEach((k, i) => { defaultAssign[k] = newStatSet[k].total; });
          setAssignedValues(defaultAssign);
        }
        setIsRolling(false);
      }
    }, 60);

    return () => clearInterval(animInterval);
  }, [method, methodId, isInOrder]);

  // 1) Restore from initialStats on mount (idempotent — safe for Strict Mode double-fire)
  useEffect(() => {
    if (!initialStats) return;
    setAssignedValues({
      strength: initialStats.strength,
      dexterity: initialStats.dexterity,
      constitution: initialStats.constitution,
      intelligence: initialStats.intelligence,
      wisdom: initialStats.wisdom,
      charisma: initialStats.charisma,
    });
    setAvailableValues(STAT_KEYS.map(k => {
      const map: Record<string, number> = {
        strength: initialStats.strength, dexterity: initialStats.dexterity,
        constitution: initialStats.constitution, intelligence: initialStats.intelligence,
        wisdom: initialStats.wisdom, charisma: initialStats.charisma,
      };
      return map[k] || 0;
    }));
    if (initialStats.strength === 18 && initialStats.strength_exceptional) {
      const exc = typeof initialStats.strength_exceptional === 'number'
        ? initialStats.strength_exceptional
        : parseInt(String(initialStats.strength_exceptional));
      setExceptionalStr({ roll: exc, label: String(initialStats.strength_exceptional) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Auto-roll on first mount when there is no initialStats
  useEffect(() => {
    if (initialStats) return;
    const timer = setTimeout(() => doRollAll(), 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 3) Auto-roll on method change (skip on mount — prevMethodIdRef starts equal to methodId)
  useEffect(() => {
    if (prevMethodIdRef.current === methodId) return;
    prevMethodIdRef.current = methodId;
    const timer = setTimeout(() => doRollAll(), 200);
    return () => clearTimeout(timer);
  }, [methodId]);

  // Report current stats to parent
  useEffect(() => {
    if (isPointBuy) {
      onStatsChange?.({
        strength: pointValues.strength,
        strength_exceptional: exceptionalStr ? exceptionalStr.label === '00' ? 100 : parseInt(exceptionalStr.roll.toString()) : undefined,
        intelligence: pointValues.intelligence,
        wisdom: pointValues.wisdom,
        dexterity: pointValues.dexterity,
        constitution: pointValues.constitution,
        charisma: pointValues.charisma,
      });
    } else if (Object.keys(assignedValues).length === 6) {
      onStatsChange?.({
        strength: assignedValues.strength || 8,
        strength_exceptional: exceptionalStr ? exceptionalStr.label === '00' ? 100 : parseInt(exceptionalStr.roll.toString()) : undefined,
        intelligence: assignedValues.intelligence || 8,
        wisdom: assignedValues.wisdom || 8,
        dexterity: assignedValues.dexterity || 8,
        constitution: assignedValues.constitution || 8,
        charisma: assignedValues.charisma || 8,
      });
    }
  }, [assignedValues, pointValues, exceptionalStr, isPointBuy]);

  const handleSelectSet = (index: number) => {
    const selected = sets[index];
    if (!selected) return;
    setSelectedSetIndex(index);
    setStatSet(selected);

    const values = STAT_KEYS.map(k => selected[k].total);
    setAvailableValues(values);
    const defaultAssign: Record<string, number> = {};
    STAT_KEYS.forEach((k, i) => { defaultAssign[k] = values[i] || 8; });
    setAssignedValues(defaultAssign);
  };

  const handleExceptionalStr = () => {
    const result = rollExceptionalStrength();
    setExceptionalStr(result);
  };

  const handleAssignValue = (statKey: string, valueIndex: number) => {
    if (isInOrder) return;
    const value = availableValues[valueIndex];
    if (value === undefined) return;

    // Check if this value is already assigned to another stat
    const currentAssigned = Object.entries(assignedValues).find(([k, v]) => k === statKey);
    const alreadyUsed = Object.entries(assignedValues).find(([k, v]) => v === value && k !== statKey);

    if (alreadyUsed) {
      // Swap
      setAssignedValues(prev => {
        const next = { ...prev };
        next[alreadyUsed[0]] = prev[statKey];
        next[statKey] = value;
        return next;
      });
    } else {
      setAssignedValues(prev => ({ ...prev, [statKey]: value }));
    }
  };

  const handlePointBuyChange = (statKey: string, delta: number) => {
    const current = pointValues[statKey] || 8;
    const next = current + delta;
    if (next < 3 || next > 18) return;
    if (pointBuyRemaining - delta < 0) return;
    setPointValues(prev => ({ ...prev, [statKey]: next }));
    // Reset exceptional STR if STR changes away from 18
    if (statKey === 'strength' && next !== 18) {
      setExceptionalStr(null);
    }
  };

  const handleAccept = () => {
    onAccept({
      strength: assignedValues.strength || 8,
      strength_exceptional: exceptionalStr ? exceptionalStr.label === '00' ? 100 : parseInt(exceptionalStr.roll.toString()) : undefined,
      intelligence: assignedValues.intelligence || 8,
      wisdom: assignedValues.wisdom || 8,
      dexterity: assignedValues.dexterity || 8,
      constitution: assignedValues.constitution || 8,
      charisma: assignedValues.charisma || 8,
    });
  };

  // ============================================================
  // UI: SZŰKÍTETT METÓDUS LISTA (bal panel)
  // ============================================================

  const renderMethodList = () => (
    <div className="space-y-2">
      <h3 className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold uppercase tracking-wider mb-3">
        📜 Generálási Módszer
      </h3>
      {GENERATION_METHODS.map((m) => {
        const isSelected = methodId === m.id;
        const methodIds = m.id as MethodId;
        return (
          <button
            key={m.id}
            onClick={() => handleMethodChange(methodIds)}
            className={`w-full text-left p-3 rounded-lg border-2 transition-all cursor-pointer ${
              isSelected
                ? 'border-adnd-gold bg-adnd-gold/10 dark:bg-adnd-gold/5 shadow-md'
                : 'border-parchment-300 dark:border-gray-600 bg-white/50 dark:bg-gray-800/30 hover:border-adnd-gold/40 hover:bg-adnd-gold/5'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`flex items-center gap-1.5 font-cinzel text-xs font-bold ${isSelected ? 'text-adnd-red dark:text-adnd-gold' : 'text-gray-700 dark:text-gray-300'}`}>
                {m.name}
                {m.official && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-cinzel bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-700 leading-none">
                    📖 PHB
                  </span>
                )}
                {!m.official && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-cinzel bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700 leading-none">
                    ⚙️ PO
                  </span>
                )}
              </span>
              <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                isSelected ? 'border-adnd-gold bg-adnd-gold' : 'border-gray-400 dark:border-gray-500'
              }`}>
                {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
              </span>
            </div>
            <p className="text-[11px] font-crimson text-black dark:text-gray-400 mt-1 line-clamp-2">
              {m.shortDesc}
            </p>
          </button>
        );
      })}
    </div>
  );

  // ============================================================
  // UI: EREDMÉNYEK (jobb panel)
  // ============================================================

  const renderResults = () => {
    if (methodId === 'point_buy') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold uppercase tracking-wider">
              🎯 Pontvásárlás
            </h3>
            <div className="flex items-center gap-1">
              {[75, 80, 85].map(b => (
                <button key={b} onClick={() => { setPointBudget(b); }}
                  className={`px-2 py-0.5 rounded text-[10px] font-cinzel font-bold border transition-all ${
                    pointBudget === b
                      ? 'bg-adnd-gold text-gray-900 border-adnd-gold'
                      : 'border-parchment-300 dark:border-gray-600 text-black dark:text-gray-400 hover:border-adnd-gold/50'
                  }`}>
                  {b}
                </button>
              ))}
            </div>
          </div>

          <div className={`px-3 py-2 rounded text-xs font-cinzel font-bold text-center border ${
            pointBuyRemaining >= 0
              ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700 text-green-700 dark:text-green-300'
              : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700 text-red-700 dark:text-red-300'
          }`}>
            {pointBuyRemaining >= 0
              ? `💰 ${pointBuyRemaining} pont felhasználható`
              : `😱 ${Math.abs(pointBuyRemaining)} pont túllépés!`
            }
          </div>

          <div className="grid grid-cols-2 gap-2">
            {STAT_KEYS.map(k => {
              const sl = STAT_LABELS[k];
              const val = pointValues[k];
              const isExceptionalStr = k === 'strength' && val === 18;
              return (
                <StatCard
                  key={k}
                  statKey={sl.short}
                  label={sl.long}
                  icon={sl.icon}
                  value={val}
                  isRolling={false}
                  isPointBuy={true}
                  showModifiers={true}
                  pointBuyValue={val}
                  onPointBuyChange={(delta) => handlePointBuyChange(k, delta)}
                  exceptional={isExceptionalStr ? exceptionalStr : undefined}
                  onExceptionalRoll={isExceptionalStr ? handleExceptionalStr : undefined}
                />
              );
            })}
          </div>
        </div>
      );
    }

    // Method IV: set selection
    if (method.setsCount > 1 && sets.length > 0) {
      // Compute filtered & sorted list of index + metadata
      const setData = sets.map((set, idx) => {
        const vals = STAT_KEYS.map(k => set[k].total);
        return { idx, vals, sum: vals.reduce((a, b) => a + b, 0) };
      });

      // Apply filtering
      const hasActiveFilters = Object.keys(minRequirements).length > 0;
      const passesFilter = (sd: typeof setData[0]) =>
        !hasActiveFilters || sd.vals.every((v, i) => v >= (minRequirements[STAT_KEYS[i]] || 3));

      const filteredSetData = sortMethodIvBySum
        ? [...setData].sort((a, b) => b.sum - a.sum)
        : setData;

      const visibleSetData = filteredSetData.filter(passesFilter);
      const selectedIsFilteredOut = selectedSetIndex >= 0 && !passesFilter(setData[selectedSetIndex]);

      return (
        <div className="space-y-3">
          {/* Header with sort + filter controls */}
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold uppercase tracking-wider">
              🎲 Válassz egy sorozatot ({sets.length} dobás)
            </h3>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setSortMethodIvBySum(!sortMethodIvBySum)}
                className={`px-2 py-1 rounded text-[10px] font-cinzel font-bold border transition-all ${
                  sortMethodIvBySum
                    ? 'bg-adnd-gold text-gray-900 border-adnd-gold'
                    : 'border-parchment-300 dark:border-gray-600 text-black dark:text-gray-400 hover:border-adnd-gold/50'
                }`}>
                ↓ Össz.
              </button>
              <button onClick={() => setShowFilter(!showFilter)}
                className={`px-2 py-1 rounded text-[10px] font-cinzel font-bold border transition-all ${
                  showFilter
                    ? 'bg-adnd-gold/20 text-adnd-gold border-adnd-gold'
                    : 'border-parchment-300 dark:border-gray-600 text-black dark:text-gray-400 hover:border-adnd-gold/50'
                }`}>
                🔍 Szűrő
              </button>
            </div>
          </div>

          {/* Filter panel */}
          {showFilter && (
            <div className="p-2 rounded-lg bg-parchment-100 dark:bg-gray-700/30 border border-parchment-300 dark:border-gray-600">
              <p className="text-[10px] font-crimson text-black dark:text-gray-400 mb-1.5">Minimum követelmények:</p>
              <div className="grid grid-cols-6 gap-1">
                {STAT_KEYS.map(k => {
                  const sl = STAT_LABELS[k];
                  const cur = minRequirements[k] || 3;
                  return (
                    <div key={k} className="flex flex-col items-center gap-0.5">
                      <span className="text-[9px] font-cinzel font-bold text-black dark:text-gray-400">{sl.short}</span>
                      <div className="flex items-center gap-0.5">
                        <button onClick={() => {
                          const next = Math.max(3, cur - 1);
                          setMinRequirements(prev => {
                            const nextR = { ...prev, [k]: next };
                            if (next <= 3) delete nextR[k];
                            return nextR;
                          });
                        }}
                          className="w-4 h-4 rounded border border-adnd-gold/30 text-adnd-gold hover:bg-adnd-gold/10 flex items-center justify-center text-[8px] font-bold leading-none">−</button>
                        <span className="w-4 text-center text-[10px] font-cinzel font-bold text-gray-700 dark:text-gray-300">{cur}</span>
                        <button onClick={() => {
                          const next = Math.min(18, cur + 1);
                          setMinRequirements(prev => ({ ...prev, [k]: next }));
                        }}
                          className="w-4 h-4 rounded border border-adnd-gold/30 text-adnd-gold hover:bg-adnd-gold/10 flex items-center justify-center text-[8px] font-bold leading-none">+</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[10px] font-crimson text-black dark:text-gray-400">
                  {visibleSetData.length} / {sets.length} sorozat felel meg
                </span>
                <button onClick={() => setMinRequirements({})}
                  className="text-[10px] font-crimson text-adnd-red dark:text-adnd-gold hover:underline">
                  Törlés
                </button>
              </div>
            </div>
          )}

          {/* Set list */}
          <div className="grid grid-cols-1 gap-1.5 max-h-64 overflow-y-auto pr-1">
            {filteredSetData.map((sd) => {
              const { idx, vals, sum } = sd;
              const meetsMin = passesFilter(sd);
              const isSelected = selectedSetIndex === idx;
              return (
                <button key={idx} onClick={() => meetsMin && handleSelectSet(idx)}
                  disabled={!meetsMin}
                  className={`w-full text-left p-2 rounded border transition-all ${
                    isSelected
                      ? 'bg-adnd-gold/10 border-adnd-gold shadow-md'
                      : meetsMin
                        ? 'bg-white/50 dark:bg-gray-800/30 border-parchment-300 dark:border-gray-600 hover:border-adnd-gold/40 cursor-pointer'
                        : 'bg-gray-100/30 dark:bg-gray-800/10 border-gray-200 dark:border-gray-700 cursor-not-allowed opacity-35'
                  }`}>
                  <div className="flex items-center justify-between text-xs font-crimson">
                    <span className={`font-cinzel font-bold ${isSelected ? 'text-adnd-red dark:text-adnd-gold' : 'text-gray-600 dark:text-gray-400'}`}>
                      #{idx + 1}
                    </span>
                    <span className="text-black dark:text-gray-400">
                      Össz: <strong className={sum >= 75 ? 'text-green-600 dark:text-green-400' : sum >= 65 ? 'text-adnd-gold' : 'text-gray-700 dark:text-gray-300'}>{sum}</strong>
                    </span>
                  </div>
                  <div className="flex gap-1 mt-1">
                    {vals.map((v, i) => (
                      <span key={i} className={`flex-1 text-center text-xs font-cinzel font-bold py-0.5 rounded ${
                        meetsMin ? (
                          v >= 15 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
                          v >= 12 ? 'bg-adnd-gold/20 text-adnd-gold' :
                          v >= 9 ? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400' :
                          'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                        ) : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-black'
                      }`}>
                        {v}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Warning when selected set is filtered out */}
          {selectedIsFilteredOut && (
            <div className="p-2 rounded text-[10px] font-crimson text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-center">
              ⚠️ A kiválasztott sorozat nem felel meg a minimum követelményeknek — válassz másikat!
            </div>
          )}

          {selectedSetIndex >= 0 && statSet && !selectedIsFilteredOut && (
            <div className="grid grid-cols-2 gap-2 mt-2">
              {STAT_KEYS.map(k => {
                const sl = STAT_LABELS[k];
                const dr = statSet[k];
                return (                  <StatCard
                    key={k}
                    statKey={sl.short}
                    label={sl.long}
                    icon={sl.icon}
                    value={dr.total}
                    isRolling={isRolling || rollingStat === k}
                    showModifiers={true}
                  />
              );
            })}
            </div>
          )}
        </div>
      );
    }

    // Standard method: show stats with assignment
    return (
      <div className="space-y-3">
        <h3 className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold uppercase tracking-wider">
          🎲 Dobási Eredmények
        </h3>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-2">
          {STAT_KEYS.map(k => {
            const sl = STAT_LABELS[k];
            const dr = statSet?.[k];
            const val = assignedValues[k] || dr?.total || 8;
            const isExceptionalStr = k === 'strength' && val === 18;

            return (
              <StatCard
                key={k}
                statKey={sl.short}
                label={sl.long}
                icon={sl.icon}
                value={val}
                isRolling={isRolling || rollingStat === k}
                exceptional={isExceptionalStr ? exceptionalStr : undefined}
                onExceptionalRoll={isExceptionalStr ? handleExceptionalStr : undefined}
                showModifiers={true}
              />
            );
          })}
        </div>

        {/* Value assignment (for non-in-order methods) */}
        {!isInOrder && availableValues.length > 0 && (
          <div className="mt-2 p-3 rounded-lg bg-parchment-100 dark:bg-gray-700/30 border border-parchment-300 dark:border-gray-600">
            <p className="text-[10px] font-cinzel font-bold text-black dark:text-gray-400 mb-2 uppercase tracking-wider">
              📍 Értékek elosztása — kattints egy tulajdonságra, majd válaszd ki az értéket
            </p>
            <div className="flex flex-wrap gap-1.5">
              {availableValues.map((v, i) => {
                const isUsed = Object.values(assignedValues).includes(v);
                return (
                  <button key={i}
                    onClick={() => {
                      // Find first stat without a value from availableValues, or ask user
                      const unassigned = STAT_KEYS.find(k => {
                        const av = availableValues.indexOf(Object.values(assignedValues)[STAT_KEYS.indexOf(k)]);
                        return av === -1;
                      });
                      if (unassigned) {
                        handleAssignValue(unassigned, availableValues.indexOf(v));
                      }
                    }}
                    disabled={isUsed}
                    className={`w-10 h-10 rounded-lg font-cinzel font-bold text-sm border-2 transition-all ${
                      isUsed
                        ? 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-400 dark:text-black line-through cursor-not-allowed'
                        : 'bg-white dark:bg-gray-700 border-adnd-gold/40 text-gray-800 dark:text-gray-200 hover:bg-adnd-gold/10 hover:border-adnd-gold cursor-pointer'
                    }`}>
                    {v}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ============================================================
  // UI: STATISZTIKA + AJÁNLÁSOK
  // ============================================================

  const renderStatsPanel = () => {
    const statEntries = STAT_KEYS.map(k => ({
      key: k,
      label: STAT_LABELS[k].short,
      value: isPointBuy ? (pointValues[k] || 8) : (assignedValues[k] || 0),
    }));
    const vals = statEntries.map(e => e.value);
    if (vals.length === 0 || vals.every(v => v === 0)) return null;

    const s = vals.reduce((a, b) => a + b, 0);
    const avg = s / vals.length;
    const mx = Math.max(...vals);
    const mn = Math.min(...vals);

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
        {/* Statistics */}
        <div className="p-3 rounded-lg bg-parchment-50 dark:bg-gray-700/50 border border-parchment-300 dark:border-gray-600">
          <h4 className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold uppercase tracking-wider mb-2">
            📊 Statisztika
          </h4>
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-2 rounded bg-white/50 dark:bg-gray-800/30">
              <div className={`text-lg font-cinzel font-bold ${s >= 75 ? 'text-green-600 dark:text-green-400' : 'text-adnd-gold'}`}>
                {s}
              </div>
              <div className="text-[10px] font-crimson text-black dark:text-gray-400">Összesen</div>
            </div>
            <div className="p-2 rounded bg-white/50 dark:bg-gray-800/30">
              <div className="text-lg font-cinzel font-bold text-adnd-gold">{avg.toFixed(1)}</div>
              <div className="text-[10px] font-crimson text-black dark:text-gray-400">Átlag</div>
            </div>
            <div className="p-2 rounded bg-white/50 dark:bg-gray-800/30">
              <div className="text-lg font-cinzel font-bold text-green-600 dark:text-green-400">{mx}</div>
              <div className="text-[10px] font-crimson text-black dark:text-gray-400">Max</div>
            </div>
            <div className="p-2 rounded bg-white/50 dark:bg-gray-800/30">
              <div className={`text-lg font-cinzel font-bold ${mn < 9 ? 'text-red-500 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}`}>
                {mn}
              </div>
              <div className="text-[10px] font-crimson text-black dark:text-gray-400">Min</div>
            </div>
          </div>
          {/* Visual bar — STAT_KEYS order: STR DEX CON INT WIS CHA */}
          <div className="mt-2 flex gap-1 h-16 items-end">
            {statEntries.map(({ key, label, value }) => (
              <div key={key} className="flex-1 flex flex-col items-center gap-0.5">
                <span className="text-[8px] font-cinzel font-bold text-gray-600 dark:text-gray-400 leading-none">
                  {value}
                </span>
                <div className="w-full rounded-sm transition-all"
                  style={{
                    backgroundColor: value >= 15 ? '#16a34a' : value >= 12 ? '#b8860b' : value >= 9 ? '#6b7280' : '#dc2626',
                    opacity: 0.7 + (value / 18) * 0.3,
                    height: `${(value / 18) * 100}%`,
                    minHeight: value > 0 ? '4px' : '0px',
                  }}
                />
                <span className="text-[8px] font-cinzel font-bold text-gray-500 dark:text-gray-400 leading-none">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended classes */}
        {recommendations.length > 0 && (
          <div className="p-3 rounded-lg bg-parchment-50 dark:bg-gray-700/50 border border-parchment-300 dark:border-gray-600">
            <h4 className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold uppercase tracking-wider mb-2">
              ⚔️ Ajánlott Kasztok
            </h4>
            <div className="space-y-1.5">
              {recommendations.map((rec, i) => (
                <div key={rec.className} className="flex items-center justify-between p-2 rounded bg-white/50 dark:bg-gray-800/30 border border-parchment-200 dark:border-gray-600">
                  <div className="flex items-center gap-2">
                    <span className={`font-cinzel text-xs font-bold ${
                      i === 0 ? 'text-adnd-gold' : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      {i === 0 && '🏆 '}{CLASS_NAMES[rec.className as CharacterClass] || rec.className}
                    </span>
                  </div>
                  <span className="text-[10px] font-crimson text-black dark:text-gray-400">{rec.reason}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ============================================================
  // UI: GOMBOK
  // ============================================================

  const canAccept = isPointBuy
    ? pointBuyRemaining >= 0 && Object.values(pointValues).every(v => v >= 3 && v <= 18)
    : Object.values(assignedValues).length === 6 && Object.values(assignedValues).every(v => v > 0);

  const handleConfirm = () => {
    if (isPointBuy) {
      onAccept({
        strength: pointValues.strength,
        strength_exceptional: exceptionalStr ? exceptionalStr.label === '00' ? 100 : parseInt(exceptionalStr.roll.toString()) : undefined,
        intelligence: pointValues.intelligence,
        wisdom: pointValues.wisdom,
        dexterity: pointValues.dexterity,
        constitution: pointValues.constitution,
        charisma: pointValues.charisma,
      });
    } else {
      handleAccept();
    }
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="space-y-4">
      {/* Three-panel layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Method selection */}
        <div className="lg:col-span-3">
          <div className="p-3 rounded-xl border-2 border-parchment-300 dark:border-gray-600 bg-white/80 dark:bg-gray-800/80 shadow-sm"
            style={{ boxShadow: 'inset 0 0 20px rgba(0,0,0,0.03)' }}>
            {renderMethodList()}
          </div>
        </div>

        {/* Center: Method description */}
        <div className="lg:col-span-4">
          <div className="p-4 rounded-xl border-2 border-parchment-300 dark:border-gray-600 bg-white/80 dark:bg-gray-800/80 shadow-sm"
            style={{ boxShadow: 'inset 0 0 20px rgba(0,0,0,0.03)' }}>
            <MethodDescription method={method} />
          </div>
        </div>

        {/* Right: Roll results */}
        <div className="lg:col-span-5">
          <div className="p-4 rounded-xl border-2 border-parchment-300 dark:border-gray-600 bg-white/80 dark:bg-gray-800/80 shadow-sm min-h-[300px]"
            style={{ boxShadow: 'inset 0 0 20px rgba(0,0,0,0.03)' }}>
            {!statSet && !isPointBuy && sets.length === 0 && Object.keys(assignedValues).length === 0 ? (
              <div className="flex items-center justify-center h-48">
                <div className="text-center">
                  <div className="text-4xl mb-2 animate-bounce">🎲</div>
                  <p className="font-crimson text-sm text-black dark:text-gray-400">Dobás...</p>
                </div>
              </div>
            ) : (
              renderResults()
            )}
          </div>
        </div>
      </div>

      {/* Stats panel */}
      {renderStatsPanel()}

      {/* Action buttons */}
      <div className="flex justify-end items-center pt-4 border-t border-parchment-300 dark:border-gray-600">
          <button onClick={() => doRollAll()} disabled={isRolling}
            className="px-4 py-2 rounded-lg border-2 border-adnd-gold/40 text-adnd-gold font-cinzel text-xs font-bold hover:bg-adnd-gold/10 transition-all disabled:opacity-40">
            🎲 Újradobás
          </button>
      </div>
    </div>
  );
}
