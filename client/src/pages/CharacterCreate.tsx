import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { puter } from '@heyputer/puter.js';
import { api } from '../services/api';
import { useStore } from '../store/useStore';
import {
  ALL_RACES, ALL_CLASSES, ALL_ALIGNMENTS, RACE_NAMES, CLASS_NAMES, ALIGNMENT_NAMES,
  calculateTHAC0, calculateSavingThrows, calculateAllModifiers,
  getRaceClassLevelCap, getEffectiveLevelCap, getPrimeRequisiteBonus,
} from '../rules/adnd2e';
import { CLASS_DESCRIPTIONS } from '../rules/descriptions';
import { getKitsForClass } from '../rules/kits';
import AbilityScoreGenerator from '../components/AbilityScoreGenerator';
import toast from 'react-hot-toast';
import type { Race, CharacterClass, Alignment } from '../types';

interface Form {
  name: string;
  race: Race;
  class_name: CharacterClass;
  sub_class: string;
  kit: string;
  gender: string;
  age: number | '';
  height: string;
  weight: number | '';
  alignment: Alignment;
  origin: string;
  backstory: string;
  experience_points: number;
  strength: number;
  strength_exceptional: number | '';
  intelligence: number;
  wisdom: number;
  dexterity: number;
  constitution: number;
  charisma: number;
}

const defaultForm: Form = {
  name: '', race: 'ember', class_name: 'fighter', sub_class: '', kit: '',
  gender: '', age: '', height: '', weight: '', alignment: 'true_neutral',
  origin: '', backstory: '', experience_points: 0,
  strength: 10, strength_exceptional: '', intelligence: 10, wisdom: 10,
  dexterity: 10, constitution: 10, charisma: 10,
};

export default function CharacterCreate() {
  const navigate = useNavigate();
  const { user } = useStore();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(defaultForm);
  type MethodId = 'method_i' | 'method_ii' | 'method_iii' | 'method_iv' | 'method_v' | 'point_buy';
  const [saving, setSaving] = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState<MethodId>('method_iv');
  const [backstoryKeywords, setBackstoryKeywords] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatedStats, setGeneratedStats] = useState<{
    strength: number;
    strength_exceptional?: number | '';
    intelligence: number;
    wisdom: number;
    dexterity: number;
    constitution: number;
    charisma: number;
  } | null>(null);

  const set = (field: keyof Form, value: any) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleGenerateBackstory = async () => {
    if (!backstoryKeywords.trim()) { toast.error('Adj meg néhány kulcsszót a háttértörténethez!'); return; }
    setGenerating(true);
    try {
      const characterInfo = form.name ? `
Karakter adatok:
- Név: ${form.name}
- Faj: ${RACE_NAMES[form.race]}
- Kaszt: ${CLASS_NAMES[form.class_name]}
- Jellem: ${ALIGNMENT_NAMES[form.alignment]}
` : '';

      const prompt = `[RENDSZER UTASÍTÁSOK]
Te egy profi AD&D 2. kiadású fantasy szerepjáték világépítője és történetírója vagy magyar nyelven.

A feladatod, hogy egy rövid kulcsszólista alapján írj egy 10-20 mondatos, klasszikus fantasy karakterleírást és háttértörténetet.

A szöveg:
- Legyen hangulatos és részletes, mintha egy regényből származna
- Tartalmazzon konkrét helyszíneket, eseményeket és motivációkat
- Illeszkedjen az AD&D 2E Forgotten Realms / Greyhawk low-fantasy hangulatához
- Magyar nyelven íródjon, irodalmi stílusban
- Tartalmazzon utalásokat a karakter múltjára, családjára, képzésére és arra, miért lett kalandor
- NE legyen sablonos vagy túl általános
- 10-20 mondat hosszú legyen
[/RENDSZER UTASÍTÁSOK]

${characterInfo}
Kulcsszavak: "${backstoryKeywords.trim()}"

Kérlek, írj meg egy egyedi, hangulatos háttértörténetet ezek alapján!`;

      const response = await puter.ai.chat(prompt, {
        model: 'gpt-4o-mini',
        temperature: 0.8,
        max_tokens: 1024,
      });

      const fallback = response as any;
      const text = String(typeof response === 'object' && response !== null
        ? fallback.text ?? fallback.message?.content ?? response
        : response);
      if (!text.trim()) throw new Error('A generálás nem adott vissza szöveget.');

      set('backstory', text.trim());
      toast.success('Háttértörténet elkészült!');
    } catch (err: any) {
      const msg = err?.message || 'Hiba a generálás során';
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error('Adj nevet a karakternek!'); return; }
    setSaving(true);
    try {
      const level = 1;
      const thac0 = calculateTHAC0(level, form.class_name);
      const hp = rollHP();
      // user_id is set server-side from JWT via authMiddleware — no need to send it from client
      const result = await api.createCharacter({
        name: form.name,
        race: form.race,
        class_name: form.class_name,
        sub_class: form.sub_class,
        kit: form.kit,
        gender: form.gender,
        age: form.age || null,
        height: form.height,
        weight: form.weight || null,
        alignment: form.alignment,
        origin: form.origin,
        backstory: form.backstory,
        experience_points: form.experience_points,
        strength: effectiveStr,
        strength_exceptional: effectiveStr === 18 ? (form.strength_exceptional || null) : null,
        intelligence: effectiveInt,
        wisdom: effectiveWis,
        dexterity: effectiveDex,
        constitution: effectiveCon,
        charisma: effectiveCha,
        level, thac0, armor_class: 10, initiative: 0, movement: 12,
        hit_points: hp, current_hit_points: hp, max_hit_points: hp,
      });
      toast.success('Karakter létrehozva!');
      navigate(`/characters/${result.id}`);
    } catch {
      toast.error('Hiba a létrehozás során');
    } finally {
      setSaving(false);
    }
  };

  const raceModifiers = {
    ember: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    elf: { str: 0, dex: 1, con: -1, int: 0, wis: 0, cha: 0 },
    felelf: { str: 0, dex: 1, con: 0, int: 0, wis: 0, cha: 0 },
    torpe: { str: 0, dex: 0, con: 1, int: 0, wis: -1, cha: 0 },
    gnom: { str: 0, dex: 0, con: 1, int: 0, wis: 0, cha: -1 },
    felork: { str: 1, dex: 0, con: 1, int: -1, wis: 0, cha: -2 },
    halfling: { str: 0, dex: 1, con: 1, int: 0, wis: 0, cha: 0 },
  };
  const effectiveStr = Math.min(18, Math.max(3, form.strength + raceModifiers[form.race].str));
  const effectiveDex = Math.min(18, Math.max(3, form.dexterity + raceModifiers[form.race].dex));
  const effectiveCon = Math.min(18, Math.max(3, form.constitution + raceModifiers[form.race].con));
  const effectiveInt = Math.min(18, Math.max(3, form.intelligence + raceModifiers[form.race].int));
  const effectiveWis = Math.min(18, Math.max(3, form.wisdom + raceModifiers[form.race].wis));
  const effectiveCha = Math.min(18, Math.max(3, form.charisma + raceModifiers[form.race].cha));
  const modifiers = calculateAllModifiers(
    effectiveStr, effectiveStr === 18 ? (form.strength_exceptional as number || undefined) : undefined,
    effectiveDex, effectiveCon, effectiveInt, effectiveWis, effectiveCha
  );

  // AD&D 2E class prerequisites: ability scores, allowed races, required alignment
  const classPrereqs: Record<string, {
    stats?: Partial<Record<'strength' | 'intelligence' | 'wisdom' | 'dexterity' | 'constitution' | 'charisma', number>>;
    races?: Race[];
    alignment?: Alignment;
  }> = {
    fighter: { stats: { strength: 9 } },
    mage: { stats: { intelligence: 9 } },
    priest: { stats: { wisdom: 9 } },
    rogue: { stats: { dexterity: 9 } },
    paladin: {
      stats: { strength: 12, constitution: 9, wisdom: 13, charisma: 17 },
      alignment: 'lawful_good',
    },
    ranger: {
      stats: { strength: 13, dexterity: 13, constitution: 14, wisdom: 14 },
      races: ['ember', 'elf', 'felelf'],
    },
    bard: {
      stats: { strength: 15, dexterity: 12, intelligence: 13, charisma: 15 },
      races: ['ember', 'felelf'],
    },
    druid: {
      stats: { wisdom: 12, charisma: 15 },
      alignment: 'true_neutral',
    },
  };

  const statLabels: Record<string, string> = {
    strength: 'Erő', intelligence: 'Intelligencia', wisdom: 'Bölcsesség',
    dexterity: 'Ügyesség', constitution: 'Egészség', charisma: 'Karizma',
  };
  const meetsClassPrereqs = (cls: string): { ok: boolean; missing: string[]; warnings: string[] } => {
    const prereqs = classPrereqs[cls];
    if (!prereqs) return { ok: true, missing: [], warnings: [] };
    const eff: Record<string, number> = {
      strength: effectiveStr, intelligence: effectiveInt, wisdom: effectiveWis,
      dexterity: effectiveDex, constitution: effectiveCon, charisma: effectiveCha,
    };
    const missing: string[] = [];
    const warnings: string[] = [];
    // Check ability score prerequisites
    if (prereqs.stats) {
      for (const [stat, min] of Object.entries(prereqs.stats)) {
        if ((eff[stat] || 0) < min) missing.push(`${statLabels[stat]} ${min}+`);
      }
    }
    // Check race prerequisites (race is selected in same step, so this is a hard blocker)
    if (prereqs.races && !prereqs.races.includes(form.race)) {
      missing.push(`${prereqs.races.map((r) => RACE_NAMES[r]).join(' vagy ')} faj kell`);
    }
    // Check alignment prerequisites (alignment is selected before this step, so this is a hard blocker)
    if (prereqs.alignment && form.alignment !== prereqs.alignment) {
      missing.push(`${ALIGNMENT_NAMES[prereqs.alignment]} jellem kell`);
    }
    return { ok: missing.length === 0, missing, warnings };
  };

  const hitDiceByClass: Record<string, number> = {
    fighter: 10, paladin: 10, ranger: 10, priest: 8, druid: 8, rogue: 6, mage: 4, bard: 6,
  };
  const rollHP = () => {
    const sides = hitDiceByClass[form.class_name] || 8;
    return Math.max(1, Math.floor(Math.random() * sides) + 1 + modifiers.con.hpBonus);
  };

  const steps = ['Alapadatok', 'Tulajdonságok', 'Jellem', 'Faj & Kaszt', 'Háttér', 'Áttekintés'];

  // Auto-switch class when current selection becomes ineligible
  useEffect(() => {
    const { ok } = meetsClassPrereqs(form.class_name);
    if (!ok) {
      const eligible = ALL_CLASSES.filter(c => meetsClassPrereqs(c).ok);
      if (eligible.length > 0 && eligible[0] !== form.class_name) {
        set('class_name', eligible[0]);
        set('kit', '');
      }
    }
  }, [form.alignment, form.race, effectiveStr, effectiveDex, effectiveCon, effectiveInt, effectiveWis, effectiveCha]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-cinzel font-bold text-adnd-red dark:text-adnd-gold text-center">
        ⚔️ Új Karakter Létrehozása
      </h1>

      {/* User badge */}
      {user && (
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-crimson bg-adnd-gold/10 border border-adnd-gold/30 text-adnd-red dark:text-adnd-gold">
            <span>👤</span>
            <span className="font-bold">{user.username}</span>
            <span className="text-black dark:text-gray-400">— karakter létrehozása</span>
          </div>
        </div>
      )}

      {/* Step Indicator */}
      <div className="flex justify-center gap-2 flex-wrap">
        {steps.map((s, i) => (
          <button key={i} onClick={() => setStep(i)}
            className={`px-3 py-1 rounded text-xs font-cinzel transition-all ${
              step === i ? 'bg-adnd-gold text-gray-900' :
              step > i ? 'bg-adnd-red/20 text-adnd-red dark:text-adnd-gold' :
              'bg-gray-200 dark:bg-gray-700 text-black'
            }`}>
            {i + 1}. {s}
          </button>
        ))}
      </div>

      <div className="card-ornate">
        {/* Step 0: Basic Info */}
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="section-title">📝 Alapadatok</h2>
            <div>
              <label className="block text-sm font-cinzel mb-1">Név *</label>
              <input value={form.name} onChange={(e) => set('name', e.target.value)}
                className="input-field" placeholder="Karakter neve" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-cinzel mb-1">Nem</label>
                <select value={form.gender} onChange={(e) => set('gender', e.target.value)} className="select-field">
                  <option value="">--</option><option value="Férfi">Férfi</option><option value="Nő">Nő</option><option value="Egyéb">Egyéb</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-cinzel mb-1">Kor</label>
                <input type="number" value={form.age} onChange={(e) => set('age', parseInt(e.target.value) || '')}
                  className="input-field" placeholder="Évek" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-cinzel mb-1">Magasság</label>
                <input value={form.height} onChange={(e) => set('height', e.target.value)}
                  className="input-field" placeholder="pl. 175 cm" />
              </div>
              <div>
                <label className="block text-sm font-cinzel mb-1">Súly</label>
                <input type="number" value={form.weight} onChange={(e) => set('weight', parseFloat(e.target.value) || '')}
                  className="input-field" placeholder="kg" />
              </div>
            </div>
          </div>
        )}

        {/* Step 1: Ability Scores — Új generátor komponens */}
        {step === 1 && (
          <AbilityScoreGenerator
            defaultMethodId={selectedMethodId}
            onMethodChange={(id) => setSelectedMethodId(id)}
            initialStats={generatedStats}
            onStatsChange={(stats) => setGeneratedStats(stats)}
            onAccept={(stats) => {
              setForm(prev => ({
                ...prev,
                strength: stats.strength,
                strength_exceptional: stats.strength_exceptional || '',
                intelligence: stats.intelligence,
                wisdom: stats.wisdom,
                dexterity: stats.dexterity,
                constitution: stats.constitution,
                charisma: stats.charisma,
              }));
              setStep(2);
            }}
            onCancel={() => setStep(0)}
          />
        )}

        {/* Step 3: Race & Class */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="section-title">🧬 Faj & Kaszt</h2>
            <div>
              <label className="block text-sm font-cinzel mb-1">Faj</label>
              <select value={form.race} onChange={(e) => set('race', e.target.value)} className="select-field">
                {ALL_RACES.map((r) => <option key={r} value={r}>{RACE_NAMES[r]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-cinzel mb-2">Kaszt</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(() => {
                  // Only hide classes that fail alignment; dim those that fail stats/race
                  const alignmentOk = (cls: string) => {
                    const prereqs = classPrereqs[cls];
                    return !prereqs?.alignment || prereqs.alignment === form.alignment;
                  };
                  return ALL_CLASSES.map((c) => {
                    const { ok, missing, warnings } = meetsClassPrereqs(c);
                    const data = CLASS_DESCRIPTIONS[c];
                    const isSelected = form.class_name === c;
                    const hiddenDueToAlignment = !alignmentOk(c);
                    if (hiddenDueToAlignment) return null;
                    return (
                      <div key={c}>
                        <button
                          type="button"
                          onClick={() => { set('class_name', c); set('kit', ''); }}
                          className={`w-full text-left p-3 rounded border transition-all ${
                            isSelected
                              ? 'border-adnd-gold bg-adnd-gold/10 ring-1 ring-adnd-gold/30'
                              : ok
                                ? 'border-parchment-300 dark:border-gray-600 hover:border-adnd-gold/50 dark:hover:border-adnd-gold/50 bg-white/50 dark:bg-gray-800/50'
                                : 'border-parchment-300/50 dark:border-gray-700/50 bg-gray-100/50 dark:bg-gray-800/30 opacity-60'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className={`font-cinzel text-sm font-bold ${
                              isSelected ? 'text-adnd-red dark:text-adnd-gold' : ok ? 'text-gray-800 dark:text-gray-200' : 'text-black dark:text-gray-400'
                            }`}>
                              {data?.name || CLASS_NAMES[c]}{!ok ? ' ⛔' : ''}
                            </span>
                            <span className="text-xs font-crimson text-black dark:text-gray-400">
                              {data?.hitDie}
                            </span>
                          </div>
                          <p className="text-xs font-crimson text-gray-600 dark:text-gray-400">
                            {data?.description || ''}
                          </p>
                          {!ok && missing.length > 0 && (
                            <p className="text-xs text-adnd-red dark:text-adnd-gold font-crimson mt-1">
                              {missing.join(', ')}
                            </p>
                          )}
                          {warnings.length > 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 font-crimson mt-1">
                              ⚠️ {warnings[0]}
                            </p>
                          )}
                        </button>
                        {isSelected && data && (
                          <div className="mt-1 p-3 rounded bg-parchment-50 dark:bg-gray-800 border border-parchment-300 dark:border-gray-700 space-y-2 text-xs font-crimson">
                            <div className="grid grid-cols-2 gap-2">
                              <div><span className="font-cinzel text-black dark:text-gray-400">Életkocka:</span> <span className="text-gray-700 dark:text-gray-300">{data.hitDie}</span></div>
                              <div><span className="font-cinzel text-black dark:text-gray-400">Fegyverek:</span> <span className="text-gray-700 dark:text-gray-300">{data.weapons}</span></div>
                            </div>
                            <div>
                              <span className="font-cinzel text-black dark:text-gray-400">Képességek:</span>
                              <ul className="mt-1 space-y-0.5 ml-1 text-gray-600 dark:text-gray-400">
                                {data.abilities.map((a, i) => <li key={i}>• {a}</li>)}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
            {(() => {
              const baseCap = getRaceClassLevelCap(form.race, form.class_name);
              const abilityScores = {
                strength: effectiveStr, dexterity: effectiveDex, constitution: effectiveCon,
                intelligence: effectiveInt, wisdom: effectiveWis, charisma: effectiveCha,
              };
              const effectiveCap = getEffectiveLevelCap(form.race, form.class_name, abilityScores);
              const prBonus = baseCap !== null ? getPrimeRequisiteBonus(form.class_name, abilityScores) : 0;
              if (baseCap !== null) {
                return (
                  <div className="p-3 rounded bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 text-xs font-crimson">
                    <span className="font-cinzel font-bold text-amber-700 dark:text-amber-300">⛔ Faji szintkorlát:</span>
                    {' '}A(z) {RACE_NAMES[form.race]} {CLASS_NAMES[form.class_name]} kombináció maximum <strong>{baseCap}. szintig</strong> fejlődhet.
                    {prBonus > 0 && (
                      <> Prime Requisite bónusz: <strong>+{prBonus}</strong> → effektív max: <strong>{effectiveCap}. szint</strong></>
                    )}
                  </div>
                );
              }
              return (
                <div className="p-3 rounded bg-green-50 dark:bg-green-900/20 border border-green-300 dark:border-green-700 text-xs font-crimson">
                  <span className="font-cinzel font-bold text-green-700 dark:text-green-300">✅ Korlátlan:</span>
                  {' '}A(z) {RACE_NAMES[form.race]} {CLASS_NAMES[form.class_name]} kombinációnak nincs faji szintkorlátja.
                </div>
              );
            })()}
            {(() => {
              const availableKits = getKitsForClass(form.class_name);
              if (availableKits.length === 0) return null;
              const selectedKit = availableKits.find(k => k.id === form.kit);
              return (
                <div className="space-y-2">
                  <label className="block text-sm font-cinzel mb-1">Alkaszt / Kit</label>
                  <select value={form.kit} onChange={(e) => set('kit', e.target.value)} className="select-field">
                    <option value="">-- Alap kaszt (nincs kit) --</option>
                    {availableKits.map((k) => (
                      <option key={k.id} value={k.id}>{k.name}</option>
                    ))}
                  </select>
                  {selectedKit && (
                    <div className="p-3 rounded bg-parchment-50 dark:bg-gray-800 border border-parchment-300 dark:border-gray-700 text-xs font-crimson">
                      <p className="font-cinzel text-sm font-bold text-adnd-red dark:text-adnd-gold mb-1">{selectedKit.name}</p>
                      <p className="text-gray-600 dark:text-gray-400 mb-2">{selectedKit.description}</p>
                      <ul className="space-y-0.5 ml-1 text-black dark:text-gray-400">
                        {selectedKit.effects.map((e, i) => <li key={i}>✦ {e}</li>)}
                      </ul>
                      {selectedKit.startingEquipment.length > 0 && (
                        <>
                          <p className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold mt-2 mb-1">Kezdeti felszerelés:</p>
                          <ul className="space-y-0.5 ml-1 text-black dark:text-gray-400">
                            {selectedKit.startingEquipment.map((e, i) => <li key={i}>🎒 {e}</li>)}
                          </ul>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Step 2: Alignment */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="section-title">⚖️ Jellem</h2>
            <div>
              <label className="block text-sm font-cinzel mb-1">Jellem</label>
              <select value={form.alignment} onChange={(e) => set('alignment', e.target.value)} className="select-field">
                {ALL_ALIGNMENTS.map((a) => <option key={a} value={a}>{ALIGNMENT_NAMES[a]}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Step 4: Background */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="section-title">📜 Háttér</h2>

            {/* AI generator */}
            <div className="p-4 rounded-lg bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border-2 border-indigo-200 dark:border-indigo-700/50">
              <p className="text-xs font-cinzel font-bold text-indigo-700 dark:text-indigo-300 mb-2">
                🤖 Háttértörténet generálása mesterséges intelligenciával
              </p>
              <p className="text-[11px] font-crimson text-indigo-500 dark:text-indigo-400 mb-3">
                Írj pár kulcsszót a karakteredről (pl. származás, család, események, motivációk), és az AI generál egy 10-20 mondatos klasszikus fantasy háttértörténetet.
              </p>
              <p className="text-[10px] font-crimson text-indigo-400/70 dark:text-indigo-400/50 mb-3 italic">
                Első használatkor a Puter fiókba való bejelentkezés kérhet — ezt követően azonnal működik, nincs szükség API kulcsra.
              </p>
              <div className="flex gap-2">
                <input
                  value={backstoryKeywords}
                  onChange={(e) => setBackstoryKeywords(e.target.value)}
                  className="input-field flex-1 text-sm"
                  placeholder="pl. elveszett nemesi család, erdei felnevelés, bosszú a gyilkosokon"
                  disabled={generating}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleGenerateBackstory(); }}
                />
                <button
                  onClick={handleGenerateBackstory}
                  disabled={generating || !backstoryKeywords.trim()}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-cinzel text-xs font-bold transition-all disabled:opacity-40 shadow-md hover:shadow-lg flex items-center gap-1.5 shrink-0"
                >
                  {generating ? (
                    <>
                      <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Generálás...
                    </>
                  ) : (
                    <>
                      ✨ Generálás
                    </>
                  )}
                </button>
              </div>
              {generating && (
                <div className="mt-2 text-[10px] font-crimson text-indigo-400 animate-pulse">
                  🎲 Varázslat folyamatban...
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-cinzel mb-1">Származás</label>
              <input value={form.origin} onChange={(e) => set('origin', e.target.value)}
                className="input-field" placeholder="pl. Waterdeep, Északi Földek" />
            </div>
            <div>
              <label className="block text-sm font-cinzel mb-1">Háttértörténet</label>
              <textarea value={form.backstory} onChange={(e) => set('backstory', e.target.value)}
                className={`input-field h-48 transition-all ${generating ? 'opacity-60' : ''}`}
                placeholder={generating ? 'Generálás folyamatban...' : 'Írd le karaktered történetét, vagy használd az AI generáló mezőt fent!'} />
            </div>
            <div>
              <label className="block text-sm font-cinzel mb-1">Tapasztalati Pont</label>
              <input type="number" min={0} value={form.experience_points}
                onChange={(e) => set('experience_points', parseInt(e.target.value) || 0)}
                className="input-field" />
            </div>
          </div>
        )}

        {/* Step 5: Review */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="section-title">🔍 Áttekintés</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="font-cinzel">Név:</span> {form.name || '(nincs)'}</div>
              <div><span className="font-cinzel">Faj:</span> {RACE_NAMES[form.race]}</div>
              <div><span className="font-cinzel">Kaszt:</span> {CLASS_NAMES[form.class_name]}</div>
              <div><span className="font-cinzel">Jellem:</span> {ALIGNMENT_NAMES[form.alignment]}</div>
              {form.kit && (() => { const kit = getKitsForClass(form.class_name).find(k => k.id === form.kit); return kit ? <div><span className="font-cinzel">Kit:</span> {kit.name}</div> : null; })()}
              {form.gender && <div><span className="font-cinzel">Nem:</span> {form.gender}</div>}
            </div>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-center">
              {([
                ['STR', form.strength], ['DEX', form.dexterity], ['CON', form.constitution],
                ['INT', form.intelligence], ['WIS', form.wisdom], ['CHA', form.charisma],
              ] as [string, number][]).map(([label, val]) => (
                <div key={label} className="stat-box">
                  <div className="font-bold text-adnd-red dark:text-adnd-gold">{val}</div>
                  <div className="text-xs font-cinzel">{label}</div>
                </div>
              ))}
            </div>
            {form.backstory && (
              <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
                <span className="font-cinzel text-sm">Háttértörténet:</span>
                <p className="font-crimson text-sm mt-1">{form.backstory}</p>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-6 pt-4 border-t border-parchment-300 dark:border-gray-600">
          <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}
            className="btn-secondary disabled:opacity-50">← Vissza</button>
          {step < steps.length - 1 ? (
            <button onClick={() => {
              if (step === 1 && generatedStats) {
                setForm(prev => ({
                  ...prev,
                  strength: generatedStats.strength,
                  strength_exceptional: generatedStats.strength_exceptional || '',
                  intelligence: generatedStats.intelligence,
                  wisdom: generatedStats.wisdom,
                  dexterity: generatedStats.dexterity,
                  constitution: generatedStats.constitution,
                  charisma: generatedStats.charisma,
                }));
              }
              setStep(step + 1);
            }}
              disabled={(step === 1 && !generatedStats) || (step === 3 && !meetsClassPrereqs(form.class_name).ok)}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed">Következő →</button>
          ) : (
            <button onClick={handleSubmit} disabled={saving} className="btn-gold disabled:opacity-50">
              {saving ? 'Létrehozás...' : '⚔️ Karakter Létrehozása'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
