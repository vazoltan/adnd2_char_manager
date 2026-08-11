import { PRIEST_SPELLS } from '../data/priest_spells';
import { DRUID_SPELLS } from '../data/druid_spells';
import { WIZARD_SPELLS } from '../data/wizard_spells';

/**
 * AD&D 2nd Edition - Character Rules Engine
 * 
 * Pontos implementáció a szabályrendszer számításaihoz:
 * - Tulajdonság-módosítók
 * - Harci értékek (THAC0, AC, Saving Throws)
 * - Fajspecifikus módosítók
 * - Szintezés
 * - Multi-class & Dual-class
 */

// ============================================================
// TÍPUSOK
// ============================================================

export type Race = 'ember' | 'elf' | 'felelf' | 'torpe' | 'gnom' | 'felork' | 'halfling';

export type CharacterClass = 
  | 'fighter' | 'mage' | 'priest' | 'rogue'
  | 'paladin' | 'ranger' | 'bard' | 'druid';

export type MultiClassCombo =
  | 'fighter/mage' | 'fighter/thief' | 'fighter/cleric'
  | 'mage/thief' | 'mage/cleric' | 'cleric/thief'
  | 'fighter/mage/thief';

export type Alignment = 
  | 'lawful_good' | 'neutral_good' | 'chaotic_good'
  | 'lawful_neutral' | 'true_neutral' | 'chaotic_neutral'
  | 'lawful_evil' | 'neutral_evil' | 'chaotic_evil';

export interface AbilityScoreExceptional {
  base: number;
  exceptional?: number; // 0-100 for STR 18
}

export interface AbilityModifiers {
  str: StrengthModifiers;
  dex: DexterityModifiers;
  con: ConstitutionModifiers;
  int: IntelligenceModifiers;
  wis: WisdomModifiers;
  cha: CharismaModifiers;
}

export interface StrengthModifiers {
  hitProbability: number;
  damageAdjustment: number;
  weightAllowance: number;
  maximumPress: number;
  openDoors: string | number;
  bendBarsLiftGates: number;
  exceptional?: {
    hitProbability: number;
    damageAdjustment: number;
    weightAllowance: number;
    maximumPress: number;
    openDoors: string | number;
    bendBarsLiftGates: number;
  };
}

export interface DexterityModifiers {
  reactionAdjustment: number;
  missileAttackModifier: number;
  defensiveAdjustment: number;
}

export interface ConstitutionModifiers {
  hpBonus: number;
  resurrectionSurvival: number;
  systemShock: number;
}

export interface IntelligenceModifiers {
  spellLevel: number;
  chanceToLearnSpell: number;
  maximumSpellsPerLevel: number;
}

export interface WisdomModifiers {
  magicalDefenseAdjustment: number;
  bonusPriestSpells: number;
  spellFailure: number;
}

export interface CharismaModifiers {
  reactionAdjustment: number;
  maximumHenchmen: number;
  loyaltyBase: number;
}

export interface SavingThrows {
  paralyzation: number;
  rodStaffWand: number;
  petrification: number;
  breathWeapon: number;
  spell: number;
}

export interface CombatStats {
  thac0: number;
  armorClass: number;
  initiative: number;
  movementRate: number;
  attacksPerRound: string;
}

// ============================================================
// TULAJDONSÁG MÓDOSÍTÓK SZÁMÍTÁSA
// ============================================================

export function calculateStrengthModifiers(str: number, exceptional?: number): StrengthModifiers {
  let hitProbability = 0;
  let damageAdjustment = 0;
  let weightAllowance = 0;
  let maximumPress = 0;
  let openDoors = 1;
  let bendBarsLiftGates = 0;

  if (str >= 3 && str <= 18) {
    // Standard values — PHB STR tábla
    const table: Record<number, [number, number, number, number, string, number]> = {
      1:  [-5, -4, 1, 1,  '1', 0],
      2:  [-3, -2, 1, 1,  '1', 0],
      3:  [-3, -1, 5, 10, '1', 0],
      4:  [-2, -1, 10, 25, '1', 0],
      5:  [-2, -1, 10, 25, '1', 0],
      6:  [-1, 0, 15, 50, '2', 0],
      7:  [-1, 0, 30, 100, '2', 0],
      8:  [0, 0, 30, 100, '2', 0],
      9:  [0, 0, 35, 115, '1/2', 0],
      10: [0, 0, 40, 130, '1/2', 0],
      11: [0, 0, 40, 130, '1/2', 0],
      12: [0, 0, 45, 150, '1/2', 0],
      13: [0, 0, 45, 150, '1/2', 0],
      14: [0, 0, 55, 170, '2', 0],
      15: [0, 0, 55, 170, '2', 0],
      16: [0, 1, 70, 195, '2', 0],
      17: [1, 1, 85, 220, '2', 0],
      18: [1, 2, 100, 255, '3', 10],
    };

    const row = table[str] || table[10];
    hitProbability = row[0] as number;
    damageAdjustment = row[1] as number;
    weightAllowance = row[2] as number;
    maximumPress = row[3] as number;
    openDoors = row[4] as any;
    bendBarsLiftGates = row[5] as number;
  }

  // Exceptional Strength (18/xx) — PHB: a felső szintű értékeket is a kivételes
  // értékekre állítjuk, hogy a hívók (sebzés, THAC0) automatikusan a helyes bónuszt kapják.
  if (str === 18 && exceptional !== undefined && exceptional > 0) {
    let exc: [number, number, number, number, string, number];
    
    if (exceptional <= 50) {
      exc = [1, 3, 135, 280, '9', 20];     // 18/01-50
    } else if (exceptional <= 75) {
      exc = [2, 3, 160, 305, '10', 25];    // 18/51-75
    } else if (exceptional <= 90) {
      exc = [2, 4, 185, 330, '11', 30];    // 18/76-90
    } else if (exceptional <= 99) {
      exc = [2, 5, 210, 380, '12', 35];    // 18/91-99
    } else {
      // 18/00
      exc = [3, 6, 240, 480, '13', 40];
    }

    hitProbability = exc[0];
    damageAdjustment = exc[1];
    weightAllowance = exc[2];
    maximumPress = exc[3];
    openDoors = exc[4] as any;
    bendBarsLiftGates = exc[5];

    return {
      hitProbability,
      damageAdjustment,
      weightAllowance,
      maximumPress,
      openDoors,
      bendBarsLiftGates,
      exceptional: {
        hitProbability: exc[0],
        damageAdjustment: exc[1],
        weightAllowance: exc[2],
        maximumPress: exc[3],
        openDoors: exc[4],
        bendBarsLiftGates: exc[5],
      },
    };
  }

  return {
    hitProbability,
    damageAdjustment,
    weightAllowance,
    maximumPress,
    openDoors,
    bendBarsLiftGates,
  };
}

export function calculateDexterityModifiers(dex: number): DexterityModifiers {
  const table: Record<number, [number, number, number]> = {
    1: [-5, -5, 4],
    2: [-4, -4, 3],
    3: [-3, -3, 2],
    4: [-2, -2, 1],
    5: [-1, -1, 0],
    6: [0, 0, 0],
    7: [0, 0, 0],
    8: [0, 0, 0],
    9: [0, 0, 0],
    10: [0, 0, 0],
    11: [0, 0, 0],
    12: [0, 0, 0],
    13: [1, 0, 0],
    14: [1, 0, 0],
    15: [1, 1, -1],
    16: [2, 1, -2],
    17: [2, 2, -3],
    18: [2, 2, -4],
  };

  const row = table[Math.max(1, Math.min(18, dex))] || table[10];

  return {
    reactionAdjustment: row[0],
    missileAttackModifier: row[1],
    defensiveAdjustment: row[2],
  };
}

export function calculateConstitutionModifiers(con: number): ConstitutionModifiers {
  const table: Record<number, [number, number, number]> = {
    1: [-3, 40, 35],
    2: [-2, 45, 40],
    3: [-1, 50, 45],
    4: [0, 55, 50],
    5: [0, 60, 55],
    6: [0, 65, 60],
    7: [0, 70, 65],
    8: [0, 75, 70],
    9: [0, 80, 75],
    10: [0, 85, 80],
    11: [0, 90, 85],
    12: [0, 95, 90],
    13: [1, 95, 90],
    14: [1, 95, 95],
    15: [2, 100, 95],
    16: [2, 100, 100],
    17: [2, 100, 100],
    18: [2, 100, 100],
  };

  const row = table[Math.max(1, Math.min(18, con))] || table[10];

  return {
    hpBonus: row[0],
    resurrectionSurvival: row[1],
    systemShock: row[2],
  };
}

export function calculateIntelligenceModifiers(int: number): IntelligenceModifiers {
  const table: Record<number, [number, number, number]> = {
    1: [0, 0, 0],
    2: [0, 0, 0],
    3: [0, 0, 0],
    4: [0, 0, 0],
    5: [0, 0, 0],
    6: [0, 0, 0],
    7: [0, 0, 0],
    8: [0, 0, 0],
    9: [0, 0, 0],
    10: [6, 35, 6],
    11: [7, 40, 7],
    12: [7, 45, 7],
    13: [8, 50, 8],
    14: [8, 55, 8],
    15: [9, 60, 9],
    16: [9, 65, 9],
    17: [10, 70, 10],
    18: [10, 75, 10],
  };

  const row = table[Math.max(1, Math.min(18, int))] || table[10];

  return {
    spellLevel: row[0],
    chanceToLearnSpell: row[1],
    maximumSpellsPerLevel: row[2],
  };
}

export function calculateWisdomModifiers(wis: number): WisdomModifiers {
  const table: Record<number, [number, number, number]> = {
    1: [-4, 0, 60],
    2: [-3, 0, 50],
    3: [-2, 0, 40],
    4: [-1, 0, 30],
    5: [0, 0, 20],
    6: [0, 0, 10],
    7: [0, 0, 0],
    8: [0, 0, 0],
    9: [0, 0, 0],
    10: [0, 0, 0],
    11: [0, 0, 0],
    12: [0, 0, 0],
    13: [1, 0, 0],
    14: [1, 0, 0],
    15: [1, 1, -5],
    16: [2, 1, -10],
    17: [2, 2, -15],
    18: [2, 2, -20],
  };

  const row = table[Math.max(1, Math.min(18, wis))] || table[10];

  return {
    magicalDefenseAdjustment: row[0],
    bonusPriestSpells: row[1],
    spellFailure: row[2],
  };
}

export function calculateCharismaModifiers(cha: number): CharismaModifiers {
  const table: Record<number, [number, number, number]> = {
    1: [-7, 1, -8],
    2: [-6, 1, -7],
    3: [-5, 2, -6],
    4: [-3, 2, -5],
    5: [-2, 3, -4],
    6: [-1, 3, -3],
    7: [0, 4, -2],
    8: [0, 4, -1],
    9: [0, 4, 0],
    10: [0, 5, 0],
    11: [0, 5, 0],
    12: [0, 5, 0],
    13: [1, 6, 1],
    14: [1, 7, 3],
    15: [1, 8, 5],
    16: [2, 9, 7],
    17: [2, 10, 10],
    18: [3, 25, 15],
  };

  const row = table[Math.max(1, Math.min(18, cha))] || table[10];

  return {
    reactionAdjustment: row[0],
    maximumHenchmen: row[1],
    loyaltyBase: row[2],
  };
}

export function calculateAllModifiers(
  str: number,
  strExc: number | undefined,
  dex: number,
  con: number,
  int: number,
  wis: number,
  cha: number
): AbilityModifiers {
  return {
    str: calculateStrengthModifiers(str, strExc),
    dex: calculateDexterityModifiers(dex),
    con: calculateConstitutionModifiers(con),
    int: calculateIntelligenceModifiers(int),
    wis: calculateWisdomModifiers(wis),
    cha: calculateCharismaModifiers(cha),
  };
}

// ============================================================
// FAJSPECIFIKUS MÓDOSÍTÓK
// ============================================================

export interface RaceModifiers {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
  maxCon: number;
  thac0Bonus: number;
  speedBonus: number;
  other?: string;
}

export function getRaceModifiers(race: Race): RaceModifiers {
  const modifiers: Record<Race, RaceModifiers> = {
    ember: {
      str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0,
      maxCon: 18, thac0Bonus: 0, speedBonus: 0,
    },
    elf: {
      str: 0, dex: 1, con: -1, int: 0, wis: 0, cha: 0,
      maxCon: 17, thac0Bonus: 0, speedBonus: 0,
      other: 'Elf immunity to ghoul paralysis, +10% to XPs'
    },
    felelf: {
      str: 0, dex: 1, con: 0, int: 0, wis: 0, cha: 0,
      maxCon: 18, thac0Bonus: 0, speedBonus: 0,
      other: 'Half-elf charm resistance, detect secret doors'
    },
    torpe: {
      str: 0, dex: 0, con: 1, int: 0, wis: -1, cha: 0,
      maxCon: 19, thac0Bonus: 0, speedBonus: 0,
      other: 'Dwarf detect construction, underground'
    },
    gnom: {
      str: 0, dex: 0, con: 1, int: 0, wis: 0, cha: -1,
      maxCon: 19, thac0Bonus: 0, speedBonus: 0,
      other: 'Gnome detect slopes, underground, constructions'
    },
    felork: {
      str: 1, dex: 0, con: 1, int: -1, wis: 0, cha: -2,
      maxCon: 19, thac0Bonus: 0, speedBonus: 0,
      other: 'Half-orc infravision, resistance to mind-affecting spells'
    },
    halfling: {
      str: 0, dex: 1, con: 1, int: 0, wis: 0, cha: 0,
      maxCon: 18, thac0Bonus: 0, speedBonus: 0,
      other: 'Halfling +1 missile attacks, concealment bonus'
    },
  };
  
  return modifiers[race];
}

// ============================================================
// KASZT KÖVETELMÉNYEK
// ============================================================

export interface ClassRequirements {
  minStr?: number;
  minDex?: number;
  minCon?: number;
  minInt?: number;
  minWis?: number;
  minCha?: number;
  minStrExc?: number;
  maxCha?: number;
  alignments?: Alignment[];
  races?: Race[];
}

export function getClassRequirements(className: CharacterClass): ClassRequirements {
  const reqs: Record<CharacterClass, ClassRequirements> = {
    fighter: {
      alignments: [
        'lawful_good', 'neutral_good', 'chaotic_good',
        'lawful_neutral', 'true_neutral', 'chaotic_neutral',
        'lawful_evil', 'neutral_evil', 'chaotic_evil'
      ],
    },
    mage: {
      minInt: 9,
      alignments: [
        'lawful_good', 'neutral_good', 'chaotic_good',
        'lawful_neutral', 'true_neutral', 'chaotic_neutral',
        'lawful_evil', 'neutral_evil', 'chaotic_evil'
      ],
    },
    priest: {
      minWis: 9,
      alignments: [
        'lawful_good', 'neutral_good', 'chaotic_good',
        'lawful_neutral', 'true_neutral', 'chaotic_neutral',
        'lawful_evil', 'neutral_evil', 'chaotic_evil'
      ],
    },
    rogue: {
      minDex: 9,
      maxCha: 16,
      alignments: [
        'lawful_good', 'neutral_good', 'chaotic_good',
        'lawful_neutral', 'true_neutral', 'chaotic_neutral',
        'lawful_evil', 'neutral_evil', 'chaotic_evil'
      ],
    },
    paladin: {
      minStr: 12,
      minCon: 9,
      minCha: 17,
      alignments: ['lawful_good'],
      races: ['ember', 'felelf'],
    },
    ranger: {
      minStr: 13,
      minDex: 13,
      minCon: 14,
      minWis: 14,
      alignments: [
        'lawful_good', 'neutral_good', 'chaotic_good',
        'lawful_neutral', 'true_neutral'
      ],
      races: ['ember', 'elf', 'felelf'],
    },
    bard: {
      minStr: 15,
      minDex: 12,
      minInt: 13,
      minCha: 15,
      alignments: [
        'chaotic_good', 'chaotic_neutral'
      ],
      races: ['ember', 'felelf'],
    },
    druid: {
      minWis: 12,
      minCha: 15,
      alignments: ['true_neutral'],
      races: ['ember', 'elf', 'felelf'],
    },
  };

  return reqs[className] || {};
}

export function meetsClassRequirements(
  className: CharacterClass,
  race: Race,
  alignment: Alignment,
  str: number,
  strExc: number | undefined,
  dex: number,
  con: number,
  int: number,
  wis: number,
  cha: number
): { eligible: boolean; reasons: string[] } {
  const reqs = getClassRequirements(className);
  const reasons: string[] = [];

  if (reqs.races && !reqs.races.includes(race)) {
    reasons.push(`Csak ${reqs.races.join(', ')} fajok játszhatják ezt a kasztot.`);
  }

  if (reqs.alignments && !reqs.alignments.includes(alignment)) {
    reasons.push('A jellem nem megengedett ehhez a kaszthoz.');
  }

  if (reqs.minStr !== undefined && str < reqs.minStr) {
    reasons.push(`Minimum Erő: ${reqs.minStr}`);
  }

  if (reqs.minDex !== undefined && dex < reqs.minDex) {
    reasons.push(`Minimum Ügyesség: ${reqs.minDex}`);
  }

  if (reqs.minCon !== undefined && con < reqs.minCon) {
    reasons.push(`Minimum Állóképesség: ${reqs.minCon}`);
  }

  if (reqs.minInt !== undefined && int < reqs.minInt) {
    reasons.push(`Minimum Intelligencia: ${reqs.minInt}`);
  }

  if (reqs.minWis !== undefined && wis < reqs.minWis) {
    reasons.push(`Minimum Bölcsesség: ${reqs.minWis}`);
  }

  if (reqs.minCha !== undefined && cha < reqs.minCha) {
    reasons.push(`Minimum Karizma: ${reqs.minCha}`);
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

// ============================================================
// THAC0 SZÁMÍTÁS
// ============================================================

export function calculateTHAC0(level: number, className: CharacterClass): number {
  // AD&D 2E PHB Table 53 (Warrior Attack Progression) & Table 54 (Priest/Wizard/Rogue)
  // Warriors: THAC0 = 21 - level (20 at level 1, 19 at level 2, ...)
  // Priests/Wizards: THAC0 = 20 - floor((level-1)/3) (every 3 levels)
  // Rogues: THAC0 = 20 - floor((level-1)/2) (every 2 levels)

  // AD&D 2E DMG Table 37 & 38 — THAC0 Advancement
  // Group improvement rates:
  //   Warrior (fighter/paladin/ranger): 1/1 per level → THAC0 = 21 - level
  //   Rogue (rogue/bard):              1/2 per level → THAC0 = 20 - floor((level-1)/2)
  //   Priest (priest/druid):           2/3 per level → THAC0 = 20 - 2*floor((level-1)/3)
  //   Wizard (mage):                   1/3 per level → THAC0 = 20 - floor((level-1)/3)
  switch (className) {
    case 'fighter':
    case 'paladin':
    case 'ranger':
      return 21 - level;

    case 'rogue':
    case 'bard':
      return 20 - Math.floor((level - 1) / 2);

    case 'priest':
    case 'druid':
      return 20 - 2 * Math.floor((level - 1) / 3);

    case 'mage':
      return 20 - Math.floor((level - 1) / 3);

    default:
      return 20 - Math.floor((level - 1) / 3);
  }
}

// ============================================================
// FAJI ÉS KASZT MENTŐDOBÁS MÓDOSÍTÓK
// ============================================================

export interface SavingThrowModifiers {
  paralyzation: number;
  rodStaffWand: number;
  petrification: number;
  breathWeapon: number;
  spell: number;
}

export function getRaceSavingThrowModifiers(race: Race): SavingThrowModifiers {
  const modifiers: Record<Race, SavingThrowModifiers> = {
    ember:  { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 0 },
    elf:    { paralyzation: 2, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 2 },
    felelf: { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 1 },
    torpe:  { paralyzation: 4, rodStaffWand: 3, petrification: 0, breathWeapon: 0, spell: 3 },
    gnom:   { paralyzation: 4, rodStaffWand: 3, petrification: 0, breathWeapon: 0, spell: 1 },
    felork: { paralyzation: 4, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 0 },
    halfling: { paralyzation: 4, rodStaffWand: 3, petrification: 0, breathWeapon: 4, spell: 3 },
  };
  return modifiers[race] || modifiers.ember;
}

export function getClassSavingThrowModifiers(className: CharacterClass): SavingThrowModifiers {
  const modifiers: Record<string, SavingThrowModifiers> = {
    paladin: { paralyzation: 2, rodStaffWand: 2, petrification: 2, breathWeapon: 2, spell: 2 },
    druid:   { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 2, spell: 0 },
  };
  return modifiers[className] || { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 0 };
}

// ============================================================
// MENTŐDOBÁS SZÁMÍTÁS
// ============================================================

export function calculateSavingThrows(level: number, className: CharacterClass, wisdom: number = 10, race?: Race): SavingThrows {
  // Base saving throws by class and level
  // Simplified version based on PHB tables

  // AD&D 2E PHB Table 60 - Saving Throws
  // Values are the target number on 1d20 (roll >= target to save)
  // Each array has 20 entries: index 0 = level 1, index 19 = level 20
  const baseTable: Record<CharacterClass, {
    paralyzation: number[];
    rodStaffWand: number[];
    petrification: number[];
    breathWeapon: number[];
    spell: number[];
  }> = {
    fighter: {
      paralyzation: [14, 14, 13, 13, 11, 11, 10, 10, 8, 8, 7, 7, 5, 5, 4, 4, 3, 3, 3, 3],
      rodStaffWand: [16, 16, 15, 15, 13, 13, 12, 12, 10, 10, 9, 9, 7, 7, 6, 6, 5, 5, 5, 5],
      petrification: [15, 15, 14, 14, 12, 12, 11, 11, 9, 9, 8, 8, 6, 6, 5, 5, 4, 4, 4, 4],
      breathWeapon: [17, 17, 16, 16, 13, 13, 12, 12, 9, 9, 8, 8, 5, 5, 4, 4, 4, 4, 4, 4],
      spell: [17, 17, 16, 16, 14, 14, 13, 13, 11, 11, 10, 10, 8, 8, 7, 7, 6, 6, 6, 6],
    },
    mage: {
      paralyzation: [14, 14, 14, 14, 14, 13, 13, 13, 13, 13, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10],
      rodStaffWand: [11, 11, 11, 11, 11, 9, 9, 9, 9, 9, 7, 7, 7, 7, 7, 5, 5, 5, 5, 5],
      petrification: [13, 13, 13, 13, 13, 11, 11, 11, 11, 11, 9, 9, 9, 9, 9, 7, 7, 7, 7, 7],
      breathWeapon: [15, 15, 15, 15, 15, 13, 13, 13, 13, 13, 11, 11, 11, 11, 11, 9, 9, 9, 9, 9],
      spell: [12, 12, 12, 12, 12, 10, 10, 10, 10, 10, 8, 8, 8, 8, 8, 6, 6, 6, 6, 6],
    },
    priest: {
      paralyzation: [10, 10, 10, 9, 9, 9, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 2, 2],
      rodStaffWand: [14, 14, 14, 13, 13, 13, 11, 11, 11, 10, 10, 10, 9, 9, 9, 8, 8, 8, 6, 6],
      petrification: [13, 13, 13, 12, 12, 12, 10, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 5, 5],
      breathWeapon: [16, 16, 16, 15, 15, 15, 13, 13, 13, 12, 12, 12, 11, 11, 11, 10, 10, 10, 8, 8],
      spell: [15, 15, 15, 14, 14, 14, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 9, 9, 7, 7],
    },
    rogue: {
      paralyzation: [13, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9],
      rodStaffWand: [14, 14, 14, 14, 12, 12, 12, 12, 10, 10, 10, 10, 8, 8, 8, 8, 6, 6, 6, 6],
      petrification: [12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 8],
      breathWeapon: [16, 16, 16, 16, 15, 15, 15, 15, 14, 14, 14, 14, 13, 13, 13, 13, 12, 12, 12, 12],
      spell: [15, 15, 15, 15, 13, 13, 13, 13, 11, 11, 11, 11, 9, 9, 9, 9, 7, 7, 7, 7],
    },
    paladin: {
      paralyzation: [14, 14, 13, 13, 11, 11, 10, 10, 8, 8, 7, 7, 5, 5, 4, 4, 3, 3, 3, 3],
      rodStaffWand: [16, 16, 15, 15, 13, 13, 12, 12, 10, 10, 9, 9, 7, 7, 6, 6, 5, 5, 5, 5],
      petrification: [15, 15, 14, 14, 12, 12, 11, 11, 9, 9, 8, 8, 6, 6, 5, 5, 4, 4, 4, 4],
      breathWeapon: [17, 17, 16, 16, 13, 13, 12, 12, 9, 9, 8, 8, 5, 5, 4, 4, 4, 4, 4, 4],
      spell: [17, 17, 16, 16, 14, 14, 13, 13, 11, 11, 10, 10, 8, 8, 7, 7, 6, 6, 6, 6],
    },
    ranger: {
      paralyzation: [14, 14, 13, 13, 11, 11, 10, 10, 8, 8, 7, 7, 5, 5, 4, 4, 3, 3, 3, 3],
      rodStaffWand: [16, 16, 15, 15, 13, 13, 12, 12, 10, 10, 9, 9, 7, 7, 6, 6, 5, 5, 5, 5],
      petrification: [15, 15, 14, 14, 12, 12, 11, 11, 9, 9, 8, 8, 6, 6, 5, 5, 4, 4, 4, 4],
      breathWeapon: [17, 17, 16, 16, 13, 13, 12, 12, 9, 9, 8, 8, 5, 5, 4, 4, 4, 4, 4, 4],
      spell: [17, 17, 16, 16, 14, 14, 13, 13, 11, 11, 10, 10, 8, 8, 7, 7, 6, 6, 6, 6],
    },
    bard: {
      paralyzation: [13, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9],
      rodStaffWand: [14, 14, 14, 14, 12, 12, 12, 12, 10, 10, 10, 10, 8, 8, 8, 8, 6, 6, 6, 6],
      petrification: [12, 12, 12, 12, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 8],
      breathWeapon: [16, 16, 16, 16, 15, 15, 15, 15, 14, 14, 14, 14, 13, 13, 13, 13, 12, 12, 12, 12],
      spell: [15, 15, 15, 15, 13, 13, 13, 13, 11, 11, 11, 11, 9, 9, 9, 9, 7, 7, 7, 7],
    },
    druid: {
      paralyzation: [10, 10, 10, 9, 9, 9, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 2, 2],
      rodStaffWand: [14, 14, 14, 13, 13, 13, 11, 11, 11, 10, 10, 10, 9, 9, 9, 8, 8, 8, 6, 6],
      petrification: [13, 13, 13, 12, 12, 12, 10, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 5, 5],
      breathWeapon: [16, 16, 16, 15, 15, 15, 13, 13, 13, 12, 12, 12, 11, 11, 11, 10, 10, 10, 8, 8],
      spell: [15, 15, 15, 14, 14, 14, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 9, 9, 7, 7],
    },
  };

  const table = baseTable[className] || baseTable.fighter;
  const index = Math.min(level - 1, table.paralyzation.length - 1);

  // Apply Wisdom's magical defense adjustment to the Spell category
  // Positive modifier = better save (lower target number)
  const wisMod = calculateWisdomModifiers(Math.max(1, Math.min(18, wisdom)));
  const spellBase = Math.max(1, table.spell[Math.max(0, index)] - wisMod.magicalDefenseAdjustment);

  // Apply racial saving throw bonuses
  const raceMods = race ? getRaceSavingThrowModifiers(race) : { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 0 };

  // Apply class saving throw bonuses (paladin +2 all, druid +2 breath weapon)
  const classMods = getClassSavingThrowModifiers(className);

  const idx = Math.max(0, index);

  return {
    paralyzation: Math.max(1, table.paralyzation[idx] - raceMods.paralyzation - classMods.paralyzation),
    rodStaffWand: Math.max(1, table.rodStaffWand[idx] - raceMods.rodStaffWand - classMods.rodStaffWand),
    petrification: Math.max(1, table.petrification[idx] - raceMods.petrification - classMods.petrification),
    breathWeapon: Math.max(1, table.breathWeapon[idx] - raceMods.breathWeapon - classMods.breathWeapon),
    spell: Math.max(1, spellBase - raceMods.spell - classMods.spell),
  };
}

// ============================================================
// ÉLETERŐ SZÁMÍTÁS
// ============================================================

export function calculateHitDice(
  level: number,
  className: CharacterClass,
  conMod: number
): { hitDice: number; hpBonus: number } {
  const hitDice: Record<CharacterClass, number> = {
    fighter: 10,
    paladin: 10,
    ranger: 10,
    priest: 8,
    druid: 8,
    rogue: 6,
    mage: 4,
    bard: 6,
  };

  const base = hitDice[className] || 8;
  const hpBonus = conMod * level;

  return {
    hitDice: base,
    hpBonus,
  };
}

// ============================================================
// XP TÁBLÁK
// ============================================================

export function getXPRewardForLevel(
  className: CharacterClass,
  level: number
): number {
  const xpTable: Record<number, Record<number, number>> = {
    // Fighter XP progression
    1: { 1: 0, 2: 2000, 3: 4000, 4: 8000, 5: 16000, 6: 32000, 7: 64000, 8: 128000, 9: 256000, 10: 512000 },
    // Priest XP progression
    2: { 1: 0, 2: 1500, 3: 3000, 4: 6000, 5: 12000, 6: 25000, 7: 50000, 8: 100000, 9: 200000, 10: 400000 },
    // Mage XP progression
    3: { 1: 0, 2: 2500, 3: 5000, 4: 10000, 5: 20000, 6: 40000, 7: 60000, 8: 90000, 9: 135000, 10: 200000 },
    // Rogue XP progression
    4: { 1: 0, 2: 1250, 3: 2500, 4: 5000, 5: 10000, 6: 20000, 7: 42500, 8: 85000, 9: 170000, 10: 340000 },
  };

  const classIndex = className === 'fighter' || className === 'paladin' || className === 'ranger' ? 1
    : className === 'priest' || className === 'druid' ? 2
    : className === 'mage' || className === 'bard' ? 3
    : 4;

  return xpTable[classIndex]?.[level] || 0;
}

// ============================================================
// FEGYVER ADATBÁZIS
// ============================================================

export interface WeaponRange {
  short: number;
  medium: number;
  long: number;
}

export interface Weapon {
  id: string;
  name: string;
  damageSM: string;
  damageL: string;
  speedFactor: number;
  type: 'melee' | 'missile';
  size: 'small' | 'medium' | 'large';
  baseProficiencyPoints: number;
  attacksPerRound?: string;
  range?: WeaponRange;
  description?: string;
}

export const WEAPONS_DATABASE: Weapon[] = [
  // === KÖZELHARCI FEGYVEREK ===
  { id: 'battle_axe', name: 'Csatabárd', damageSM: '1d8', damageL: '1d8', speedFactor: 7, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'hand_axe', name: 'Kézi balta', damageSM: '1d6', damageL: '1d4', speedFactor: 4, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'club', name: 'Bunkó', damageSM: '1d6', damageL: '1d3', speedFactor: 4, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'dagger', name: 'Tőr', damageSM: '1d4', damageL: '1d3', speedFactor: 2, type: 'melee', size: 'small', baseProficiencyPoints: 1 },
  { id: 'flail', name: 'Gyalogos cséphadaró', damageSM: '1d6+1', damageL: '2d4', speedFactor: 7, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'footman_pick', name: 'Gyalogos csákány', damageSM: '1d6+1', damageL: '2d4', speedFactor: 7, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'horseman_flail', name: 'Lovas cséphadaró', damageSM: '1d4+1', damageL: '1d4+1', speedFactor: 6, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'horseman_mace', name: 'Lovas buzogány', damageSM: '1d6', damageL: '1d4', speedFactor: 6, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'horseman_pick', name: 'Lovas csákány', damageSM: '1d4+1', damageL: '1d4', speedFactor: 5, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'knife', name: 'Kés', damageSM: '1d3', damageL: '1d2', speedFactor: 2, type: 'melee', size: 'small', baseProficiencyPoints: 1 },
  { id: 'mace', name: 'Gyalogos buzogány', damageSM: '1d6+1', damageL: '1d6', speedFactor: 7, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'morning_star', name: 'Hajnalcsillag', damageSM: '2d4', damageL: '1d6+1', speedFactor: 7, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'quarterstaff', name: 'Bot', damageSM: '1d6', damageL: '1d6', speedFactor: 4, type: 'melee', size: 'large', baseProficiencyPoints: 1 },
  { id: 'sickle', name: 'Sarló', damageSM: '1d4+1', damageL: '1d4', speedFactor: 4, type: 'melee', size: 'small', baseProficiencyPoints: 1 },
  { id: 'spear', name: 'Lándzsa', damageSM: '1d6', damageL: '1d8', speedFactor: 6, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'whip', name: 'Korbács', damageSM: '1d2', damageL: '1', speedFactor: 8, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  // === KARDOK ===
  { id: 'bastard_sword', name: 'Fattyúkard', damageSM: '2d4', damageL: '2d8', speedFactor: 8, type: 'melee', size: 'medium', baseProficiencyPoints: 2 },
  { id: 'broad_sword', name: 'Széles kard', damageSM: '2d4', damageL: '1d6+1', speedFactor: 5, type: 'melee', size: 'medium', baseProficiencyPoints: 2 },
  { id: 'long_sword', name: 'Hosszú kard', damageSM: '1d8', damageL: '1d12', speedFactor: 5, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'short_sword', name: 'Rövid kard', damageSM: '1d6', damageL: '1d8', speedFactor: 3, type: 'melee', size: 'small', baseProficiencyPoints: 1 },
  { id: 'great_sword', name: 'Kétkezes kard', damageSM: '1d10', damageL: '3d6', speedFactor: 10, type: 'melee', size: 'large', baseProficiencyPoints: 2 },
  { id: 'scimitar', name: 'Handzsár', damageSM: '1d8', damageL: '1d8', speedFactor: 5, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  { id: 'rapier', name: 'Tőrkard', damageSM: '1d6', damageL: '1d8', speedFactor: 2, type: 'melee', size: 'small', baseProficiencyPoints: 1 },
  // === BALTÁK ===
  { id: 'greataxe', name: 'Nagy fejsze', damageSM: '1d8+1', damageL: '1d8+2', speedFactor: 7, type: 'melee', size: 'large', baseProficiencyPoints: 2 },
  // === ÜTŐFEGYVEREK ===
  { id: 'war_hammer', name: 'Háborús kalapács', damageSM: '1d4+1', damageL: '1d4', speedFactor: 4, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  // === SZÚRÓFEGYVEREK ===
  { id: 'trident', name: 'Háromágú szigony', damageSM: '1d6+1', damageL: '3d4', speedFactor: 7, type: 'melee', size: 'large', baseProficiencyPoints: 1 },
  // === LÁNDZSÁK ===
  { id: 'javelin', name: 'Dárda', damageSM: '1d6', damageL: '1d6', speedFactor: 4, type: 'missile', size: 'medium', baseProficiencyPoints: 1, attacksPerRound: '1', range: { short: 20, medium: 40, long: 60 } },
  { id: 'javelin_melee', name: 'Dárda (közelharc)', damageSM: '1d6', damageL: '1d6', speedFactor: 4, type: 'melee', size: 'medium', baseProficiencyPoints: 1 },
  // === NYELES FEGYVEREK (Polearmok) ===
  { id: 'glaive', name: 'Glaive', damageSM: '1d6+1', damageL: '2d4', speedFactor: 8, type: 'melee', size: 'large', baseProficiencyPoints: 2 },
  { id: 'glaive_guisarme', name: 'Glaive-guisarme', damageSM: '2d4', damageL: '2d6', speedFactor: 9, type: 'melee', size: 'large', baseProficiencyPoints: 2 },
  { id: 'halberd', name: 'Alabárd', damageSM: '1d10', damageL: '2d6', speedFactor: 9, type: 'melee', size: 'large', baseProficiencyPoints: 2 },
  // === LŐFEGYVEREK ===
  { id: 'dart', name: 'Dobótüske', damageSM: '1d3', damageL: '1d2', speedFactor: 2, type: 'missile', size: 'small', baseProficiencyPoints: 1, attacksPerRound: '3', range: { short: 10, medium: 20, long: 40 } },
  { id: 'short_bow', name: 'Rövid íj', damageSM: '1d6', damageL: '1d6', speedFactor: 7, type: 'missile', size: 'medium', baseProficiencyPoints: 1, attacksPerRound: '2', range: { short: 50, medium: 100, long: 150 } },
  { id: 'long_bow', name: 'Hosszú íj', damageSM: '1d8', damageL: '1d8', speedFactor: 8, type: 'missile', size: 'large', baseProficiencyPoints: 1, attacksPerRound: '2', range: { short: 70, medium: 140, long: 210 } },
  { id: 'light_crossbow', name: 'Könnyű nyílpuska', damageSM: '1d4', damageL: '1d4', speedFactor: 7, type: 'missile', size: 'medium', baseProficiencyPoints: 1, attacksPerRound: '1', range: { short: 60, medium: 120, long: 180 } },
  { id: 'heavy_crossbow', name: 'Nehéz nyílpuska', damageSM: '1d4+1', damageL: '1d6+1', speedFactor: 10, type: 'missile', size: 'medium', baseProficiencyPoints: 1, attacksPerRound: '1/2', range: { short: 80, medium: 160, long: 240 } },
  { id: 'sling', name: 'Parittya', damageSM: '1d4', damageL: '1d4', speedFactor: 6, type: 'missile', size: 'small', baseProficiencyPoints: 1, attacksPerRound: '1', range: { short: 50, medium: 100, long: 200 } },
];

// ============================================================
// KÖRÖNKÉNTI TÁMADÁSOK SZÁMA (Attacks Per Round)
// ============================================================

/**
 * PO:C&T specialist missile weapon rate of fire per character level bracket.
 * Index 0 = levels 1–6, 1 = levels 7–12, 2 = levels 13+.
 * Only applies when a fighter has proficiency level 2+ in the weapon.
 */
export const MISSILE_SPECIALIST_ROF: Record<string, number[]> = {
  bow: [2, 3, 4],
  light_crossbow: [1, 1.5, 2],
  heavy_crossbow: [0.5, 1, 1.5],
  sling: [1.5, 2, 2.5],
  javelin: [1.5, 2, 2.5],
  dart: [4, 5, 6],
};

/**
 * Map weapon IDs to PO:C&T missile specialist categories.
 */
export function getMissileCategory(weaponId: string): string | null {
  if (weaponId === 'short_bow' || weaponId === 'long_bow') return 'bow';
  if (weaponId === 'light_crossbow') return 'light_crossbow';
  if (weaponId === 'heavy_crossbow') return 'heavy_crossbow';
  if (weaponId === 'sling') return 'sling';
  if (weaponId === 'javelin') return 'javelin';
  if (weaponId === 'dart') return 'dart';
  return null;
}

/**
 * Format a numeric ROF value to a string (e.g. 1.5 → "3/2").
 */
export function formatROF(value: number): string {
  const table: Record<number, string> = {
    0.5: '1/2', 1: '1', 1.5: '3/2', 2: '2',
    2.5: '5/2', 3: '3', 3.5: '7/2', 4: '4',
    4.5: '9/2', 5: '5', 5.5: '11/2', 6: '6', 7: '7',
  };
  return table[value] || String(value);
}

/**
 * Calculate effective attacks per round based on:
 * - Weapon base APR (rate of fire for missile, 1 for melee)
 * - Character class (warriors get bonus APR at higher levels)
 * - Character level
 * - Weapon proficiency level (specialization/Grand Mastery APR bonuses)
 * 
 * AD&D 2E PHB Table 35 — Warrior Attacks Per Round:
 *   Levels 1-6: 1 attack/round
 *   Levels 7-12: 3/2 attacks/round
 *   Levels 13+: 2 attacks/round
 * 
 * PHB Weapon Specialization (proficiency 2-4, melee fighters only): +0.5 APR
 *   Levels 1-6: 3/2, Levels 7-12: 2, Levels 13+: 5/2
 * 
 * PO:C&T Grand Mastery (proficiency 5, melee fighters only): +1 APR
 *   Levels 1-6: 5/2, Levels 7-12: 3, Levels 13+: 7/2
 * 
 * PO:C&T Missile Weapon Mastery:
 *   Specialists (proficiency 2+) use a separate ROF progression per weapon type.
 *   Grand Mastery adds +1 attack on top of the specialist ROF.
 *   Non-specialists use the weapon's base listed ROF.
 */
export function calculateAttacksPerRound(
  weapon: Weapon | undefined,
  className: CharacterClass,
  level: number,
  proficiencyLevel?: number
): string {
  if (!weapon) return '1';

  const isFighter = className === 'fighter';

  // Missile weapons: specialist gets improved ROF per PO:C&T
  if (weapon.type === 'missile' && weapon.attacksPerRound) {
    const missileCat = getMissileCategory(weapon.id);
    if (isFighter && proficiencyLevel && proficiencyLevel >= 2 && missileCat) {
      const specialistTable = MISSILE_SPECIALIST_ROF[missileCat];
      const lvlIdx = level >= 13 ? 2 : level >= 7 ? 1 : 0;
      let specialistROF = specialistTable[lvlIdx];
      if (proficiencyLevel >= 5) {
        specialistROF += 1;
      }
      return formatROF(specialistROF);
    }
    return weapon.attacksPerRound;
  }

  // Melee weapons: APR depends on class and level
  const isWarrior = className === 'fighter' || className === 'paladin' || className === 'ranger';

  if (!isWarrior) {
    return '1';
  }

  let baseAPR = level >= 13 ? 2 : level >= 7 ? 1.5 : 1;

  if (isFighter && proficiencyLevel && proficiencyLevel >= 2) {
    if (proficiencyLevel >= 5) {
      baseAPR += 1;
    } else {
      baseAPR += 0.5;
    }
  }

  if (baseAPR === 2) return '2';
  if (baseAPR === 1.5) return '3/2';
  if (baseAPR === 2.5) return '5/2';
  if (baseAPR === 3) return '3';
  if (baseAPR === 3.5) return '7/2';
  return '1';
}

// ============================================================
// PÁNCÉL SEGÉDFÜGGVÉNYEK
// ============================================================

/**
 * PHB szabály: a DEX védekezési módosítót korlátozza a páncél maxDexBonus értéke.
 * Példa: DEX 18 (-4) + láncing (maxDexBonus: 2) → effektív: -2
 */
export function capDexBonusForArmor(
  dexDefensiveAdjustment: number,
  maxDexBonus: number
): number {
  return Math.max(dexDefensiveAdjustment, -maxDexBonus);
}

// ============================================================
// PÁNCÉL ADATBÁZIS
// ============================================================

export interface Armor {
  id: string;
  name: string;
  baseAC: number;
  weight: number;
  cost: number;
  maxDexBonus: number;
  spellFailure: number;
  movementPenalty: number;
}

export const ARMORS_DATABASE: Armor[] = [
  { id: 'padded', name: 'Pikkelypáncél', baseAC: 8, weight: 10, cost: 50, maxDexBonus: 8, spellFailure: 0, movementPenalty: 0 },
  { id: 'leather', name: 'Bőrvért', baseAC: 7, weight: 15, cost: 200, maxDexBonus: 6, spellFailure: 5, movementPenalty: 0 },
  { id: 'studded_leather', name: 'Kivert bőr', baseAC: 6, weight: 25, cost: 350, maxDexBonus: 5, spellFailure: 10, movementPenalty: 0 },
  { id: 'hide', name: 'Rejtett páncél', baseAC: 5, weight: 30, cost: 175, maxDexBonus: 4, spellFailure: 15, movementPenalty: 0 },
  { id: 'ring_mail', name: 'Gyűrűspostapáncél', baseAC: 5, weight: 35, cost: 300, maxDexBonus: 4, spellFailure: 15, movementPenalty: 0 },
  { id: 'chain_mail', name: 'Láncing', baseAC: 4, weight: 40, cost: 750, maxDexBonus: 2, spellFailure: 30, movementPenalty: 0 },
  { id: 'splint_mail', name: 'Merev páncél', baseAC: 3, weight: 45, cost: 800, maxDexBonus: 1, spellFailure: 35, movementPenalty: 1 },
  { id: 'banded_mail', name: 'Sávospáncél', baseAC: 3, weight: 45, cost: 900, maxDexBonus: 1, spellFailure: 35, movementPenalty: 1 },
  { id: 'plate_mail', name: 'Lemezvértezet', baseAC: 2, weight: 50, cost: 1500, maxDexBonus: 0, spellFailure: 40, movementPenalty: 1 },
  { id: 'full_plate', name: 'Teljes lemezvértezet', baseAC: 1, weight: 65, cost: 4500, maxDexBonus: 0, spellFailure: 50, movementPenalty: 2 },
  { id: 'shield', name: 'Pajzs', baseAC: -1, weight: 10, cost: 300, maxDexBonus: 0, spellFailure: 5, movementPenalty: 0 },
];

// ============================================================
// VARÁZSLAT ADATBÁZIS
// ============================================================

export interface Spell {
  id: string;
  name: string;
  type: 'wizard' | 'priest' | 'druid';
  level: number;
  school: string;
  components: string;
  castingTime: string;
  range: string;
  duration: string;
  area: string;
  save: string;
  description: string;
}

export const SPELLS_DATABASE: Spell[] = [
  { id: 'magic_missile', name: 'Varázslövedék', type: 'wizard', level: 1, school: 'Boszorkányság', components: 'V, S', castingTime: '1', range: '60 ft.', duration: 'Instant', area: '1 creature', save: 'None', description: '1d4+1 sebzés egy célpontra. +1 varázslat szintenként (max 5).' },
  { id: 'shield', name: 'Pajzs', type: 'wizard', level: 1, school: 'Megidézés', components: 'V, S', castingTime: '1', range: '0 ft.', duration: '1 rd./level', area: '1 creature', save: 'None', description: '+4 AC bónusz a varázslóra.' },
  { id: 'burning_hands', name: 'Égő kezek', type: 'wizard', level: 1, school: 'Boszorkányság', components: 'V, S', castingTime: '1', range: '0 ft.', duration: 'Instant', area: '15 ft. cone', save: '1/2', description: '1d4+1/tűz sebzés a kúp területén.' },
  { id: 'feather_fall', name: 'Tollas esés', type: 'wizard', level: 1, school: 'Átalakítás', components: 'V', castingTime: '1', range: '30 ft.', duration: '1 rd./level', area: '1 creature/level', save: 'None', description: 'Az érintettek lassan esnek, nem szenvednek esési sebzést.' },
  { id: 'detect_magic', name: 'Mágia érzékelés', type: 'wizard', level: 1, school: 'Jóslás', components: 'V, S', castingTime: '1', range: '0 ft.', duration: '2 rd./level', area: '30 ft. cone', save: 'None', description: 'Érzékeli a varázstárgyakat és mágikus lényeket.' },
  // Wizard Spells - Level 2
  { id: 'invisibility', name: 'Láthatatlanság', type: 'wizard', level: 2, school: 'Illusion', components: 'V, S', castingTime: '2', range: 'Touch', duration: 'Special', area: '1 creature', save: 'None', description: 'Az érintett lény láthatatlanná válik.' },
  { id: 'knock', name: 'Zárnyitás', type: 'wizard', level: 2, school: 'Átalakítás', components: 'V', castingTime: '1', range: '60 ft.', duration: 'Special', area: '1 door/lock', save: 'None', description: 'Kinyit egy zárt ajtót vagy ládát.' },
  // Wizard Spells - Level 3
  { id: 'fireball', name: 'Tűzgolyó', type: 'wizard', level: 3, school: 'Boszorkányság', components: 'V, S, M', castingTime: '3', range: '10 yds.+10/level', duration: 'Instant', area: '20 ft. radius', save: '1/2', description: '1d6/tűz sebzés. +1d6/2 szint.' },
  ...WIZARD_SPELLS,
  ...PRIEST_SPELLS,
  ...DRUID_SPELLS,
];

// ============================================================
// NEM FEGYVER KÉPZETTSÉGEK
// ============================================================

export interface NonWeaponProficiency {
  id: string;
  name: string;
  ability: string;
  baseSlots: number;
  difficultyClass: number;
  description: string;
}

export const NON_WEAPON_PROFICIENCIES: NonWeaponProficiency[] = [
  { id: 'acrobatics', name: 'Akrobatika', ability: 'dex', baseSlots: 2, difficultyClass: 15, description: 'Ugrás, egyensúlyozás, mutatványok.' },
  { id: 'animal_handling', name: 'Állatidomítás', ability: 'wis', baseSlots: 2, difficultyClass: 14, description: 'Állatok kezelése és idomítása.' },
  { id: 'animal_lore', name: 'Állatismeret', ability: 'int', baseSlots: 1, difficultyClass: 10, description: 'Állatok viselkedésének ismerete.' },
  { id: 'armorer', name: 'Páncélkészítés', ability: 'int', baseSlots: 3, difficultyClass: 14, description: 'Páncélok készítése és javítása.' },
  { id: 'blacksmithing', name: 'Kovács', ability: 'str', baseSlots: 2, difficultyClass: 14, description: 'Fém megmunkálása, kovácsolás.' },
  { id: 'brewing', name: 'Sörfőzés', ability: 'int', baseSlots: 2, difficultyClass: 13, description: 'Italok készítése.' },
  { id: 'direction_sense', name: 'Érzékelés irány', ability: 'wis', baseSlots: 1, difficultyClass: 9, description: 'Irányérzék, tájékozódás.' },
  { id: 'endurance', name: 'Állóképesség', ability: 'con', baseSlots: 2, difficultyClass: 15, description: 'Hosszú ideig tartó fizikai megterhelés.' },
  { id: 'healing', name: 'Gyógyítás', ability: 'wis', baseSlots: 2, difficultyClass: 14, description: 'Elsősegély és sebkezelés.' },
  { id: 'hunting', name: 'Vadászat', ability: 'wis', baseSlots: 2, difficultyClass: 11, description: 'Vadászat és zsákmányszerzés.' },
  { id: 'jumping', name: 'Ugrás', ability: 'str', baseSlots: 1, difficultyClass: 12, description: 'Távoli ugrások, magasugrás.' },
  { id: 'legislation', name: 'Jogismeret', ability: 'int', baseSlots: 2, difficultyClass: 16, description: 'Törvények és jogi ismeretek.' },
  { id: 'librarian', name: 'Könyvtáros', ability: 'int', baseSlots: 2, difficultyClass: 10, description: 'Könyvek és iratok kezelése.' },
  { id: 'mimicry', name: 'Utánzás', ability: 'wis', baseSlots: 1, difficultyClass: 14, description: 'Állatok és emberek hangjainak utánzása.' },
  { id: 'mountaineering', name: 'Hegymászás', ability: 'str', baseSlots: 1, difficultyClass: 12, description: 'Hegyek és meredek falak mászása.' },
  { id: 'navigation', name: 'Hajózás', ability: 'wis', baseSlots: 2, difficultyClass: 10, description: 'Tengeri és folyami navigáció.' },
  { id: 'observation', name: 'Megfigyelés', ability: 'wis', baseSlots: 1, difficultyClass: 13, description: 'Részletek észlelése és elemzése.' },
  { id: 'riding', name: 'Lovaglás', ability: 'dex', baseSlots: 1, difficultyClass: 10, description: 'Lovak és egyéb hátasállatok lovaglása.' },
  { id: 'rope_use', name: 'Kötélhasználat', ability: 'dex', baseSlots: 1, difficultyClass: 15, description: 'Kötélmunka, csomózás, kötéllel való mászás.' },
  { id: 'reading_writing', name: 'Írás-olvasás', ability: 'int', baseSlots: 1, difficultyClass: 6, description: 'Írott szövegek olvasása és írása.' },
  { id: 'running', name: 'Futás', ability: 'con', baseSlots: 2, difficultyClass: 13, description: 'Hosszú távú futás, gyorsaság.' },
  { id: 'scrounging', name: 'Szerzés', ability: 'cha', baseSlots: 1, difficultyClass: 10, description: 'Tárgyak beszerzése, alkudozás.' },
  { id: 'set_snares', name: 'Csapdák', ability: 'dex', baseSlots: 2, difficultyClass: 14, description: 'Csapdák készítése és kezelése.' },
  { id: 'sign_language', name: 'Jelbeszéd', ability: 'int', baseSlots: 1, difficultyClass: 8, description: 'Jelbeszéd használata.' },
  { id: 'swimming', name: 'Úszás', ability: 'str', baseSlots: 1, difficultyClass: 12, description: 'Úszás, vízi tevékenység.' },
  { id: 'tracking', name: 'Követés', ability: 'wis', baseSlots: 2, difficultyClass: 14, description: 'Nyomok követése, vadászat.' },
  { id: 'vine_crafting', name: 'Kötélkészítés', ability: 'dex', baseSlots: 2, difficultyClass: 15, description: 'Kötélok, hurkok készítése.' },
  { id: 'weather_wisdom', name: 'Időjárásjóslás', ability: 'wis', baseSlots: 1, difficultyClass: 9, description: 'Időjárás előrejelzése.' },
];

// ============================================================
// FAJI SZINTKORLÁTOK (AD&D 2E PHB DMG Table 7)
// ============================================================

/**
 * Faji/kaszt szintkorlátok táblázata.
 * Az érték null = korlátlan (ember), szám = maximális szint.
 */
export const RACE_CLASS_LEVEL_CAPS: Record<string, Record<string, number | null>> = {
  ember: {
    fighter: null, mage: null, priest: null, rogue: null,
    paladin: null, ranger: null, bard: null, druid: null,
  },
  torpe: {
    fighter: 15, mage: null, priest: 10, rogue: 12,
    paladin: null, ranger: null, bard: null, druid: null,
  },
  elf: {
    fighter: 12, mage: 15, priest: 12, rogue: 12,
    paladin: null, ranger: 15, bard: null, druid: null,  // DMG Table 7: tünde nem lehet druida
  },
  gnom: {
    fighter: 11, mage: null, priest: 9, rogue: 13,
    paladin: null, ranger: null, bard: null, druid: null, // DMG Table 7: gnóm nem lehet varázsló
  },
  felelf: {
    fighter: 14, mage: 12, priest: 14, rogue: 12,
    paladin: null, ranger: 16, bard: null, druid: 9,  // DMG Table 7: féltünde nem lehet lovag, druida 9. szint
  },
  halfling: {
    fighter: 9, mage: null, priest: 8, rogue: 15,
    paladin: null, ranger: null, bard: null, druid: null,
  },
  felork: {
    fighter: 12, mage: null, priest: null, rogue: null,
    paladin: null, ranger: null, bard: null, druid: null,
  },
};

/**
 * Visszaadja a faj+kaszt kombináció maximális elérhető szintjét.
 * null = korlátlan. Ha nincs adat az adott kombinációra, null.
 */
export function getRaceClassLevelCap(race: string, className: string): number | null {
  const raceCaps = RACE_CLASS_LEVEL_CAPS[race];
  if (!raceCaps) return null;
  return raceCaps[className] ?? null;
}

// ============================================================
// FŐTULAJONSÁG BÓNUSZ SZINTEK (AD&D 2E DMG Table 8)
// ============================================================

/**
 * Kasztok elsődleges tulajdonságai (Prime Requisite stats).
 */
export const PRIME_REQUISITE_STATS: Record<string, string[]> = {
  fighter: ['strength'],
  paladin: ['strength', 'charisma'],
  ranger: ['strength', 'dexterity', 'wisdom'],
  mage: ['intelligence'],
  priest: ['wisdom'],
  druid: ['wisdom', 'charisma'],
  rogue: ['dexterity'],
  bard: ['dexterity', 'charisma'],
};

/**
 * Prime Requisite bónusz szintek táblázata (DMG Table 8).
 */
export const PRIME_REQUISITE_BONUS_TABLE: Record<number, number> = {
  14: 1, 15: 1,
  16: 2, 17: 2,
  18: 3,
  19: 4,
};

/**
 * Visszaadja a kaszt elsődleges tulajdonságai közül a legalacsonyabb értéket.
 */
export function getPrimeRequisiteScore(
  className: string,
  abilityScores: { strength: number; dexterity: number; constitution: number; intelligence: number; wisdom: number; charisma: number }
): number {
  const stats = PRIME_REQUISITE_STATS[className];
  if (!stats || stats.length === 0) return 0;
  let lowest = Infinity;
  for (const stat of stats) {
    const val = (abilityScores as any)[stat];
    if (val === undefined || val === null) continue;
    if (val < lowest) lowest = val;
  }
  return lowest === Infinity ? 0 : lowest;
}

/**
 * Visszaadja, hogy hány plusz szintet ad a prime requisite bónusz.
 */
export function getPrimeRequisiteBonus(
  className: string,
  abilityScores: { strength: number; dexterity: number; constitution: number; intelligence: number; wisdom: number; charisma: number }
): number {
  const score = getPrimeRequisiteScore(className, abilityScores);
  if (score < 14) return 0;
  return PRIME_REQUISITE_BONUS_TABLE[Math.min(score, 19)] || 0;
}

/**
 * Visszaadja az effektív faji szintkorlátot, beleértve a PR bónuszt is.
 */
export function getEffectiveLevelCap(
  race: string,
  className: string,
  abilityScores?: { strength: number; dexterity: number; constitution: number; intelligence: number; wisdom: number; charisma: number }
): number | null {
  const baseCap = getRaceClassLevelCap(race, className);
  if (baseCap === null) return null;
  if (!abilityScores) return baseCap;
  const prBonus = getPrimeRequisiteBonus(className, abilityScores);
  if (prBonus === 0) return baseCap;
  return baseCap + prBonus;
}

// ============================================================
// KÉPZETTSÉG SZINT MÓDOSÍTÓK
// ============================================================

export interface ProficiencyLevel {
  level: number;
  name: string;
  thac0Bonus: number;
  damageBonus: number;
}

export const PROFICIENCY_LEVELS: ProficiencyLevel[] = [
  { level: 1, name: 'Alapképzettség', thac0Bonus: 0, damageBonus: 0 },
  { level: 2, name: 'Szakképzettség', thac0Bonus: 1, damageBonus: 2 },  // PHB: +1 THAC0, +2 sebzés
  { level: 3, name: 'Hozzáértő', thac0Bonus: 3, damageBonus: 3 },      // PO:C&T: +3 THAC0, +3 sebzés
  { level: 4, name: 'Mester', thac0Bonus: 3, damageBonus: 3 },         // +3/+3 (kritikus 16+, sebesség -3)
  { level: 5, name: 'Nagymester', thac0Bonus: 3, damageBonus: 3 },     // +3/+3 (kocka +1, +1 támadás)
];

// ============================================================
// TEHERBÍRÁS (ENCUMBRANCE)
// ============================================================

export function calculateEncumbrance(
  totalWeight: number,
  strengthMod: StrengthModifiers
): { movementPenalty: number; category: string } {
  let movementPenalty = 0;
  let category = 'Szabad';

  if (totalWeight <= strengthMod.weightAllowance * 0.33) {
    movementPenalty = 0;
    category = 'Szabad';
  } else if (totalWeight <= strengthMod.weightAllowance * 0.66) {
    movementPenalty = 3;
    category = 'Könnyű';
  } else if (totalWeight <= strengthMod.weightAllowance) {
    movementPenalty = 6;
    category = 'Közepes';
  } else if (totalWeight <= strengthMod.weightAllowance * 1.33) {
    movementPenalty = 9;
    category = 'Nehéz';
  } else {
    movementPenalty = 12;
    category = 'Túlterhelt';
  }

  return { movementPenalty, category };
}

// ============================================================
// SZINT XP KÖVETELMÉNYEK (Simplified)
// ============================================================

export function getXPForLevel(className: string, level: number): number {
  const tables: Record<string, number[]> = {
    fighter: [0, 2000, 4000, 8000, 16000, 32000, 64000, 128000, 256000, 512000,
      750000, 1000000, 1250000, 1500000, 1750000, 2000000, 2250000, 2500000, 2750000, 3000000],
    mage: [0, 2500, 5000, 10000, 20000, 40000, 60000, 90000, 135000, 200000,
      375000, 750000, 1125000, 1500000, 1875000, 2250000, 2625000, 3000000, 3375000, 3750000],
    priest: [0, 1500, 3000, 6000, 12000, 25000, 50000, 100000, 200000, 400000,
      675000, 900000, 1125000, 1350000, 1575000, 1800000, 2025000, 2250000, 2475000, 2700000],
    rogue: [0, 1250, 2500, 5000, 10000, 20000, 42500, 85000, 170000, 340000,
      510000, 680000, 850000, 1020000, 1190000, 1360000, 1530000, 1700000, 1870000, 2040000],
    paladin: [0, 2000, 4000, 8000, 16000, 32000, 64000, 128000, 256000, 512000,
      900000, 1200000, 1500000, 1800000, 2100000, 2400000, 2700000, 3000000, 3300000, 3600000],
    ranger: [0, 2000, 4000, 8000, 16000, 32000, 64000, 128000, 256000, 512000,
      900000, 1200000, 1500000, 1800000, 2100000, 2400000, 2700000, 3000000, 3300000, 3600000],
    bard: [0, 1250, 2500, 5000, 10000, 20000, 42500, 85000, 170000, 340000,
      510000, 680000, 850000, 1020000, 1190000, 1360000, 1530000, 1700000, 1870000, 2040000],
    druid: [0, 1500, 3000, 6000, 12000, 25000, 50000, 100000, 200000, 400000,
      675000, 900000, 1125000, 1350000, 1575000, 1800000, 2025000, 2250000, 2475000, 2700000],
  };

  const table = tables[className] || tables.fighter;
  return table[Math.min(level - 1, table.length - 1)] || 0;
}

// ============================================================
// PAP BÓNUSZ VARÁZSLAT (WIS alapján)
// ============================================================

export function getBonusPriestSpells(wis: number): number[] {
  const table: Record<number, number[]> = {
    1: [0, 0, 0, 0, 0, 0, 0],
    2: [0, 0, 0, 0, 0, 0, 0],
    3: [0, 0, 0, 0, 0, 0, 0],
    4: [0, 0, 0, 0, 0, 0, 0],
    5: [0, 0, 0, 0, 0, 0, 0],
    6: [0, 0, 0, 0, 0, 0, 0],
    7: [0, 0, 0, 0, 0, 0, 0],
    8: [0, 0, 0, 0, 0, 0, 0],
    9: [0, 0, 0, 0, 0, 0, 0],
    10: [0, 0, 0, 0, 0, 0, 0],
    11: [0, 0, 0, 0, 0, 0, 0],
    12: [1, 0, 0, 0, 0, 0, 0],
    13: [1, 1, 0, 0, 0, 0, 0],
    14: [1, 1, 1, 0, 0, 0, 0],
    15: [1, 1, 1, 1, 0, 0, 0],
    16: [1, 1, 1, 1, 1, 0, 0],
    17: [2, 1, 1, 1, 1, 1, 0],
    18: [2, 2, 1, 1, 1, 1, 1],
  };

  return table[Math.max(1, Math.min(18, wis))] || table[10];
}

// ============================================================
// KARAKTERLAP MÉRET ÉS JELLEM
// ============================================================

export const CHARACTER_SIZES: Record<Race, string> = {
  ember: 'Közepes',
  elf: 'Közepes',
  felelf: 'Közepes',
  torpe: 'Közepes',
  gnom: 'Kicsi',
  felork: 'Közepes',
  halfling: 'Kicsi',
};

export const ALIGNMENT_NAMES: Record<Alignment, string> = {
  lawful_good: 'Törvényes Jó (TJ)',
  neutral_good: 'Semleges Jó (SJ)',
  chaotic_good: 'Kaotikus Jó (KJ)',
  lawful_neutral: 'Törvényes Semleges (TS)',
  true_neutral: 'Valódi Semleges (VS)',
  chaotic_neutral: 'Kaotikus Semleges (KS)',
  lawful_evil: 'Törvényes Gonosz (TG)',
  neutral_evil: 'Semleges Gonosz (SG)',
  chaotic_evil: 'Kaotikus Gonosz (KG)',
};

export const RACE_NAMES: Record<Race, string> = {
  ember: 'Ember',
  elf: 'Tünde',
  felelf: 'Féltünde',
  torpe: 'Törp',
  gnom: 'Gnóm',
  felork: 'Félork',
  halfling: 'Hobbit',
};

export const CLASS_NAMES: Record<CharacterClass, string> = {
  fighter: 'Harcos',
  mage: 'Varázsló',
  priest: 'Pap',
  rogue: 'Csavargó',
  paladin: 'Lovag',
  ranger: 'Vándor',
  bard: 'Bárd',
  druid: 'Druida',
};
