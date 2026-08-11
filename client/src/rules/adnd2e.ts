/**
 * AD&D 2E Rules Client
 * Client-side calculations for ability score modifiers, THAC0, saving throws, etc.
 */

import type {
  Character, AbilityModifiers, StrengthModifiers, DexterityModifiers,
  ConstitutionModifiers, IntelligenceModifiers, WisdomModifiers,
  CharismaModifiers, Race, CharacterClass, Alignment, Weapon, Armor,
} from '../types';

// ============================================================
// ABILITY SCORE MODIFIERS
// ============================================================

export function calculateStrengthModifiers(str: number, exceptional?: number): StrengthModifiers {
  let hitProbability = 0;
  let damageAdjustment = 0;
  let weightAllowance = 0;
  let maximumPress = 0;
  let openDoors = 1;
  let bendBarsLiftGates = 0;

  const table: Record<number, number[]> = {
    // PHB STR table: [hitProbability, damageAdjustment, weightAllowance, maximumPress, bendBars]
    1: [-5, -4, 1, 1, 0],
    2: [-3, -2, 1, 1, 0],
    3: [-3, -1, 5, 10, 0],
    4: [-2, -1, 10, 25, 0],
    5: [-2, -1, 10, 25, 0],
    6: [-1, 0, 15, 50, 0],
    7: [-1, 0, 30, 100, 0],
    8: [0, 0, 30, 100, 0],
    9: [0, 0, 35, 115, 0],
    10: [0, 0, 40, 130, 0],
    11: [0, 0, 40, 130, 0],
    12: [0, 0, 45, 150, 0],
    13: [0, 0, 45, 150, 0],
    14: [0, 0, 55, 170, 0],
    15: [0, 0, 55, 170, 0],
    16: [0, 1, 70, 195, 0],
    17: [1, 1, 85, 220, 0],
    18: [1, 2, 100, 255, 10],
  };

  if (str >= 1 && str <= 18) {
    const row = table[str];
    hitProbability = row[0];
    damageAdjustment = row[1];
    weightAllowance = row[2];
    maximumPress = row[3];
    openDoors = str <= 7 ? 1 : str <= 16 ? 2 : 3;
    bendBarsLiftGates = row[4];
  }

  // Kivételes erő (18/xx) — PHB: a felső szintű értékeket is a kivételes értékekre
  // állítjuk, hogy a hívók (sebzés, THAC0) automatikusan a helyes bónuszt kapják.
  if (str === 18 && exceptional !== undefined && exceptional > 0) {
    // PHB STR tábla: [hitProbability, damageAdjustment, weightAllowance, maximumPress, bendBars]
    let exc: number[];
    if (exceptional <= 50) {
      exc = [1, 3, 135, 280, 20];    // 18/01-50
    } else if (exceptional <= 75) {
      exc = [2, 3, 160, 305, 25];    // 18/51-75
    } else if (exceptional <= 90) {
      exc = [2, 4, 185, 330, 30];    // 18/76-90
    } else if (exceptional <= 99) {
      exc = [2, 5, 210, 380, 35];    // 18/91-99
    } else {
      exc = [3, 6, 240, 480, 40];    // 18/00
    }
    hitProbability = exc[0];
    damageAdjustment = exc[1];
    weightAllowance = exc[2];
    maximumPress = exc[3];
    bendBarsLiftGates = exc[4];
    openDoors = 4;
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
  const table: Record<number, number[]> = {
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
  return { reactionAdjustment: row[0], missileAttackModifier: row[1], defensiveAdjustment: row[2] };
}

export function calculateConstitutionModifiers(con: number): ConstitutionModifiers {
  const table: Record<number, number[]> = {
    1: [-3, 40, 35], 2: [-2, 45, 40], 3: [-1, 50, 45],
    4: [0, 55, 50], 5: [0, 60, 55], 6: [0, 65, 60],
    7: [0, 70, 65], 8: [0, 75, 70], 9: [0, 80, 75],
    10: [0, 85, 80], 11: [0, 90, 85], 12: [0, 95, 90],
    13: [1, 95, 90], 14: [1, 95, 95], 15: [2, 100, 95],
    16: [2, 100, 100], 17: [2, 100, 100], 18: [2, 100, 100],
  };
  const row = table[Math.max(1, Math.min(18, con))] || table[10];
  return { hpBonus: row[0], resurrectionSurvival: row[1], systemShock: row[2] };
}

export function calculateIntelligenceModifiers(int: number): IntelligenceModifiers {
  const table: Record<number, number[]> = {
    1: [0, 0, 0], 2: [0, 0, 0], 3: [0, 0, 0],
    4: [0, 0, 0], 5: [0, 0, 0], 6: [0, 0, 0],
    7: [0, 0, 0], 8: [0, 0, 0], 9: [0, 0, 0],
    10: [6, 35, 6], 11: [7, 40, 7], 12: [7, 45, 7],
    13: [8, 50, 8], 14: [8, 55, 8], 15: [9, 60, 9],
    16: [9, 65, 9], 17: [10, 70, 10], 18: [10, 75, 10],
  };
  const row = table[Math.max(1, Math.min(18, int))] || table[10];
  return { spellLevel: row[0], chanceToLearnSpell: row[1], maximumSpellsPerLevel: row[2] };
}

export function calculateWisdomModifiers(wis: number): WisdomModifiers {
  const table: Record<number, number[]> = {
    1: [-4, 0, 60], 2: [-3, 0, 50], 3: [-2, 0, 40],
    4: [-1, 0, 30], 5: [0, 0, 20], 6: [0, 0, 10],
    7: [0, 0, 0], 8: [0, 0, 0], 9: [0, 0, 0],
    10: [0, 0, 0], 11: [0, 0, 0], 12: [0, 0, 0],
    13: [1, 0, 0], 14: [1, 0, 0], 15: [1, 1, -5],
    16: [2, 1, -10], 17: [2, 2, -15], 18: [2, 2, -20],
  };
  const row = table[Math.max(1, Math.min(18, wis))] || table[10];
  return { magicalDefenseAdjustment: row[0], bonusPriestSpells: row[1], spellFailure: row[2] };
}

export function calculateCharismaModifiers(cha: number): CharismaModifiers {
  const table: Record<number, number[]> = {
    1: [-7, 1, -8], 2: [-6, 1, -7], 3: [-5, 2, -6],
    4: [-3, 2, -5], 5: [-2, 3, -4], 6: [-1, 3, -3],
    7: [0, 4, -2], 8: [0, 4, -1], 9: [0, 4, 0],
    10: [0, 5, 0], 11: [0, 5, 0], 12: [0, 5, 0],
    13: [1, 6, 1], 14: [1, 7, 3], 15: [1, 8, 5],
    16: [2, 9, 7], 17: [2, 10, 10], 18: [3, 25, 15],
  };
  const row = table[Math.max(1, Math.min(18, cha))] || table[10];
  return { reactionAdjustment: row[0], maximumHenchmen: row[1], loyaltyBase: row[2] };
}

export function calculateAllModifiers(
  str: number, strExc: number | undefined, dex: number,
  con: number, int: number, wis: number, cha: number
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
// THAC0 CALCULATION
// ============================================================

export function calculateTHAC0(level: number, className: CharacterClass): number {
  // AD&D 2E PHB THAC0 Progression:
  // Warriors (fighter/paladin/ranger): 20 at 1st level, improves by 1 every level
  // Rogues: 20 at 1st level, improves by 1 every level (same as warriors)
  // Warriors/Clerics (mage/bard/priest/druid): 20 at 1st level, improves every 3 levels
  // Formula: base - floor((level - 1) / improvementRate)
  // Warriors/Rogues: rate = 1, so THAC0 = 21 - level
  // Warriors/Clerics: rate = 3, so THAC0 = 20 - floor((level - 1) / 3)
  // Warriors: THAC0 = 21 - level (20 at 1st, 19 at 2nd, etc.)
  // Rogues: THAC0 = 20 - floor((level-1)/2) (every 2 levels)
  // Casters: THAC0 = 20 - floor((level-1)/3) (every 3 levels)
  // AD&D 2E DMG Table 37 & 38 — THAC0 Advancement
  // Group improvement rates:
  //   Warrior (fighter/paladin/ranger): 1/1 per level → THAC0 = 21 - level
  //   Rogue (rogue/bard):              1/2 per level → THAC0 = 20 - floor((level-1)/2)
  //   Priest (priest/druid):           2/3 per level → THAC0 = 20 - 2*floor((level-1)/3)
  //   Wizard (mage):                   1/3 per level → THAC0 = 20 - floor((level-1)/3)
  switch (className) {
    case 'fighter': case 'paladin': case 'ranger':
      return 21 - level;
    case 'rogue': case 'bard':
      return 20 - Math.floor((level - 1) / 2);
    case 'priest': case 'druid':
      return 20 - 2 * Math.floor((level - 1) / 3);
    case 'mage':
      return 20 - Math.floor((level - 1) / 3);
    default:
      return 21 - level;
  }
}

// ============================================================
// FAJI ÉS KASZT MENTŐDOBÁS MÓDOSÍTÓK
// ============================================================

/**
 * AD&D 2E PHB faji mentődobás módosítók.
 * Visszaadja a mentődobás kategóriánkénti bónuszokat.
 * Pozitív érték = alacsonyabb (jobb) mentődobás.
 */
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
    elf:    { paralyzation: 2, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 2 }, // +2 vs enchantment/charm (Spell), +2 vs ghoul paralysis (Paralyzation)
    felelf: { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 1 }, // +1 vs enchantment/charm
    torpe:  { paralyzation: 4, rodStaffWand: 3, petrification: 0, breathWeapon: 0, spell: 3 }, // +4 poison, +3 vs magic, +3 vs rod/staff/wand
    gnom:   { paralyzation: 4, rodStaffWand: 3, petrification: 0, breathWeapon: 0, spell: 1 }, // +4 poison, +1 vs illusions (Spell), +3 vs rod/staff/wand
    felork: { paralyzation: 4, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 0 }, // +4 vs poison
    halfling: { paralyzation: 4, rodStaffWand: 3, petrification: 0, breathWeapon: 4, spell: 3 }, // +4 poison, +4 breath weapon, +3 vs magic, +3 vs rod/staff/wand
  };
  return modifiers[race] || modifiers.ember;
}

/**
 * AD&D 2E PHB kaszt mentődobás módosítók.
 */
export function getClassSavingThrowModifiers(className: CharacterClass): SavingThrowModifiers {
  const modifiers: Record<string, SavingThrowModifiers> = {
    paladin: { paralyzation: 2, rodStaffWand: 2, petrification: 2, breathWeapon: 2, spell: 2 }, // +2 to all saves
    druid:   { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 2, spell: 0 }, // +2 vs fire/lightning
  };
  return modifiers[className] || { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 0 };
}

/**
 * AD&D 2E PHB faji tulajdonság módosítók.
 * Visszaadja a hat tulajdonságra (STR/DEX/CON/INT/WIS/CHA) vonatkozó faji bónuszokat.
 * Pozitív érték = növeli a tulajdonságot, negatív = csökkenti.
 */
export interface AbilityScoreModifiers {
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

export function getRaceAbilityModifiers(race: Race): AbilityScoreModifiers {
  const modifiers: Record<Race, AbilityScoreModifiers> = {
    ember:    { strength: 0, dexterity: 0, constitution: 0, intelligence: 0, wisdom: 0, charisma: 0 },
    elf:      { strength: 0, dexterity: 1, constitution: -1, intelligence: 0, wisdom: 0, charisma: 0 },  // Tünde: +1 DEX, -1 CON
    felelf:   { strength: 0, dexterity: 0, constitution: 0, intelligence: 0, wisdom: 0, charisma: 0 },  // Féltünde: nincs módosító
    torpe:    { strength: 0, dexterity: 0, constitution: 1, intelligence: 0, wisdom: 0, charisma: -1 }, // Törp: +1 CON, -1 CHA
    gnom:     { strength: 0, dexterity: 0, constitution: 1, intelligence: 0, wisdom: 0, charisma: -1 }, // Gnóm: +1 CON, -1 CHA
    felork:   { strength: 1, dexterity: 0, constitution: 1, intelligence: -2, wisdom: 0, charisma: -2 },// Félork: +1 STR, +1 CON, -2 INT, -2 CHA
    halfling: { strength: -1, dexterity: 1, constitution: 0, intelligence: 0, wisdom: 0, charisma: 0 }, // Félszerzet: -1 STR, +1 DEX
  };
  return modifiers[race] || modifiers.ember;
}

/**
 * AD&D 2E PHB: kasztok nem adnak közvetlen tulajdonság módosítókat,
 * csak minimum követelményeket. Ez a függvény a konzisztencia miatt létezik.
 */
export function getClassAbilityModifiers(_className: CharacterClass): AbilityScoreModifiers {
  return { strength: 0, dexterity: 0, constitution: 0, intelligence: 0, wisdom: 0, charisma: 0 };
}

// ============================================================
// SAVING THROWS
// ============================================================

export function calculateSavingThrows(level: number, className: CharacterClass, wisdom: number = 10, race?: Race) {
  // AD&D 2E PHB Table 60 — correct values
  // Ordered: [paralyzation, rodStaffWand, petrification, breathWeapon, spell]
  // Index 0 = level 1, index 17 = level 18
  const tables: Record<string, number[][]> = {
    fighter: [
      [14, 16, 15, 17, 17], [14, 16, 15, 17, 17], [13, 15, 14, 16, 16], [13, 15, 14, 16, 16],
      [11, 13, 12, 13, 14], [11, 13, 12, 13, 14], [10, 12, 11, 12, 13], [10, 12, 11, 12, 13],
      [8,  10, 9,  9,  11], [8,  10, 9,  9,  11], [7,  9,  8,  8,  10], [7,  9,  8,  8,  10],
      [5,  7,  6,  5,  8],  [5,  7,  6,  5,  8],  [4,  6,  5,  4,  7],  [4,  6,  5,  4,  7],
      [3,  5,  4,  4,  6],  [3,  5,  4,  4,  6],
    ],
    mage: [
      [14, 11, 13, 15, 12], [14, 11, 13, 15, 12], [14, 11, 13, 15, 12], [14, 11, 13, 15, 12],
      [14, 11, 13, 15, 12], [13, 9,  11, 13, 10], [13, 9,  11, 13, 10], [13, 9,  11, 13, 10],
      [13, 9,  11, 13, 10], [13, 9,  11, 13, 10], [11, 7,  9,  11, 8],  [11, 7,  9,  11, 8],
      [11, 7,  9,  11, 8],  [11, 7,  9,  11, 8],  [11, 7,  9,  11, 8],  [10, 5,  7,  9,  6],
      [10, 5,  7,  9,  6],  [10, 5,  7,  9,  6],
    ],
    priest: [
      [10, 14, 13, 16, 15], [10, 14, 13, 16, 15], [10, 14, 13, 16, 15], [9,  13, 12, 15, 14],
      [9,  13, 12, 15, 14], [9,  13, 12, 15, 14], [7,  11, 10, 13, 12], [7,  11, 10, 13, 12],
      [7,  11, 10, 13, 12], [6,  10, 9,  12, 11], [6,  10, 9,  12, 11], [6,  10, 9,  12, 11],
      [5,  9,  8,  11, 10], [5,  9,  8,  11, 10], [5,  9,  8,  11, 10], [4,  8,  7,  10, 9],
      [4,  8,  7,  10, 9],  [4,  8,  7,  10, 9],
    ],
    rogue: [
      [13, 14, 12, 16, 15], [13, 14, 12, 16, 15], [13, 14, 12, 16, 15], [13, 14, 12, 16, 15],
      [12, 12, 11, 15, 13], [12, 12, 11, 15, 13], [12, 12, 11, 15, 13], [12, 12, 11, 15, 13],
      [11, 10, 10, 14, 11], [11, 10, 10, 14, 11], [11, 10, 10, 14, 11], [11, 10, 10, 14, 11],
      [10, 8,  9,  13, 9],  [10, 8,  9,  13, 9],  [10, 8,  9,  13, 9],  [10, 8,  9,  13, 9],
      [9,  6,  8,  12, 7],  [9,  6,  8,  12, 7],
    ],
  };

  const classMapping: Record<string, string> = {
    paladin: 'fighter', ranger: 'fighter', bard: 'rogue', druid: 'priest',
  };
  const tableKey = classMapping[className] || className;
  const table = tables[tableKey] || tables.fighter;
  const idx = Math.min(level - 1, table.length - 1);
  const row = table[Math.max(0, idx)];

  // Apply Wisdom's magical defense adjustment to the Spell category
  // Positive modifier = better save (lower target number)
  const wisMod = calculateWisdomModifiers(Math.max(1, Math.min(18, wisdom)));
  const spellBase = Math.max(1, row[4] - wisMod.magicalDefenseAdjustment);

  // Apply racial saving throw bonuses
  const raceMods = race ? getRaceSavingThrowModifiers(race) : { paralyzation: 0, rodStaffWand: 0, petrification: 0, breathWeapon: 0, spell: 0 };

  // Apply class saving throw bonuses (paladin +2 all, druid +2 breath weapon)
  const classMods = getClassSavingThrowModifiers(className);

  return {
    paralyzation: Math.max(1, row[0] - raceMods.paralyzation - classMods.paralyzation),
    rodStaffWand: Math.max(1, row[1] - raceMods.rodStaffWand - classMods.rodStaffWand),
    petrification: Math.max(1, row[2] - raceMods.petrification - classMods.petrification),
    breathWeapon: Math.max(1, row[3] - raceMods.breathWeapon - classMods.breathWeapon),
    spell: Math.max(1, spellBase - raceMods.spell - classMods.spell),
  };
}

// ============================================================
// KÖRÖNKÉNTI TÁMADÁSOK SZÁMA (Attacks Per Round)
// ============================================================

/**
 * PO:C&T specialist missile weapon rate of fire per character level bracket.
 * Index 0 = levels 1–6, 1 = levels 7–12, 2 = levels 13+.
 * Only applies when a fighter has proficiency level 2+ in the weapon.
 */
export const MISSILE_SPECIALIST_ROF: Record<string, number[]> = {
  bow: [2, 3, 4],             // level 1-6: 2/1, 7-12: 3/1, 13+: 4/1
  light_crossbow: [1, 1.5, 2], // 1-6: 1/1, 7-12: 3/2, 13+: 2/1
  heavy_crossbow: [0.5, 1, 1.5], // 1-6: 1/2, 7-12: 1/1, 13+: 3/2
  sling: [1.5, 2, 2.5],        // 1-6: 3/2, 7-12: 2/1, 13+: 5/2
  javelin: [1.5, 2, 2.5],      // 1-6: 3/2, 7-12: 2/1, 13+: 5/2
  dart: [4, 5, 6],             // 1-6: 4/1, 7-12: 5/1, 13+: 6/1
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
 * Visszaadja a fegyver képzettségének a nevét (amivel a harcban a bónuszok számolódnak).
 * A közelharci dárda (javelin_melee) ugyanazt a 'Dárda' képzettséget használja, mint a
 * dobó dárda — AD&D 2E szerint a dárda-képzettség lefedi a dobást és a közelharcot is.
 */
export function getWeaponProficiencyName(weapon: Weapon | undefined): string | undefined {
  if (!weapon) return undefined;
  if (weapon.id === 'javelin_melee') return 'Dárda';
  return weapon.name;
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
  proficiencyLevel?: number  // 1-5: specialization/Grand Mastery APR bonus
): string {
  if (!weapon) return '1';

  const isFighter = className === 'fighter';

  // Missile weapons: specialist gets improved ROF per PO:C&T
  if (weapon.type === 'missile' && weapon.attacksPerRound) {
    const missileCat = getMissileCategory(weapon.id);
    if (isFighter && proficiencyLevel && proficiencyLevel >= 2 && missileCat) {
      // PO:C&T specialist missile ROF progression
      const specialistTable = MISSILE_SPECIALIST_ROF[missileCat];
      const lvlIdx = level >= 13 ? 2 : level >= 7 ? 1 : 0;
      let specialistROF = specialistTable[lvlIdx];
      // Grand Mastery adds +1 attack on top of specialist ROF
      if (proficiencyLevel >= 5) {
        specialistROF += 1;
      }
      return formatROF(specialistROF);
    }
    // Non-specialist: use the weapon's base listed ROF
    return weapon.attacksPerRound;
  }

  // Melee weapons: APR depends on class and level
  // Only warriors (fighter, paladin, ranger) gain extra attacks at higher levels
  const isWarrior = className === 'fighter' || className === 'paladin' || className === 'ranger';

  if (!isWarrior) {
    return '1';
  }

  // Warrior melee progression (PHB Table 35)
  let baseAPR = level >= 13 ? 2 : level >= 7 ? 1.5 : 1;

  // PHB Weapon Specialization: extra attacks for single-class fighters only
  if (isFighter && proficiencyLevel && proficiencyLevel >= 2) {
    if (proficiencyLevel >= 5) {
      // Grand Mastery (PO:C&T): +1 attack/round
      baseAPR += 1;
    } else {
      // Specialization/Expertise/Mastery (PHB/PO:C&T): +0.5 attack/round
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
// NEHÉZ PÁNCÉL BÜNTETÉS RENDSZER
// ============================================================

/**
 * Nehéz páncél AC küszöb: az ennél alacsonyabb (jobb) baseAC-jű páncélok számítanak nehéznek.
 * Érték: 3 = Merev páncél, Sávospáncél, Lemezvértezet, Teljes lemezvértezet.
 */
export const HEAVY_ARMOR_BASE_AC_THRESHOLD = 3;

/**
 * Nehéz páncél támadás büntetés nem-harcos kasztoknak.
 */
export const HEAVY_ARMOR_ATTACK_PENALTY = -1;

/**
 * Nehéz páncél kasztok, akikre NEM vonatkozik a támadás büntetés.
 */
export const WARRIOR_CLASSES: CharacterClass[] = ['fighter', 'paladin', 'ranger'];

/**
 * Ellenőrzi, hogy egy páncél nehéz páncélnak számít-e.
 * A pajzsot kizárja.
 */
export function isHeavyArmor(armor: Armor): boolean {
  return armor.id !== 'shield' && armor.baseAC <= HEAVY_ARMOR_BASE_AC_THRESHOLD;
}

/**
 * PHB szabály: a DEX védekezési módosítót korlátozza a páncél maxDexBonus értéke.
 * Példa: DEX 18 (defensiveAdjustment: -4) + láncing (maxDexBonus: 2) → effektív: -2
 */
export function capDexBonusForArmor(
  dexDefensiveAdjustment: number,
  maxDexBonus: number
): number {
  // descending AC-ben a negatívabb módosító = jobb AC.
  // A maxDexBonus korlátozza, mennyivel lehet jobb.
  return Math.max(dexDefensiveAdjustment, -maxDexBonus);
}

/**
 * Visszaadja a nehéz páncél támadás büntetését, ha a kaszt nem harcos típusú.
 */
export function getHeavyArmorAttackPenalty(
  hasHeavyArmor: boolean,
  className: CharacterClass
): number {
  if (!hasHeavyArmor) return 0;
  if (WARRIOR_CLASSES.includes(className)) return 0;
  return HEAVY_ARMOR_ATTACK_PENALTY;
}

// ============================================================
// ENCUMBRANCE
// ============================================================

export function calculateEncumbrance(totalWeight: number, weightAllowance: number) {
  if (totalWeight <= weightAllowance * 0.33) return { movementPenalty: 0, category: 'Szabad' };
  if (totalWeight <= weightAllowance * 0.66) return { movementPenalty: 3, category: 'Könnyű' };
  if (totalWeight <= weightAllowance) return { movementPenalty: 6, category: 'Közepes' };
  if (totalWeight <= weightAllowance * 1.33) return { movementPenalty: 9, category: 'Nehéz' };
  return { movementPenalty: 12, category: 'Túlterhelt' };
}

// ============================================================
// LABELS (Hungarian)
// ============================================================

export const RACE_NAMES: Record<Race, string> = {
  ember: 'Ember', elf: 'Tünde', felelf: 'Féltünde', torpe: 'Törp',
  gnom: 'Gnóm', felork: 'Félork', halfling: 'Félszerzet',
};

export const CLASS_NAMES: Record<CharacterClass, string> = {
  fighter: 'Harcos', mage: 'Varázsló', priest: 'Pap', rogue: 'Tolvaj',
  paladin: 'Lovag', ranger: 'Vándor', bard: 'Bárd', druid: 'Druida',
};

export const ALIGNMENT_NAMES: Record<Alignment, string> = {
  lawful_good: 'Törvényes Jó (TJ)', neutral_good: 'Semleges Jó (SJ)', chaotic_good: 'Kaotikus Jó (KJ)',
  lawful_neutral: 'Törvényes Semleges (TS)', true_neutral: 'Valódi Semleges (VS)', chaotic_neutral: 'Kaotikus Semleges (KS)',
  lawful_evil: 'Törvényes Gonosz (TG)', neutral_evil: 'Semleges Gonosz (SG)', chaotic_evil: 'Kaotikus Gonosz (KG)',
};

export const ALL_RACES: Race[] = ['ember', 'elf', 'felelf', 'torpe', 'gnom', 'felork', 'halfling'];
export const ALL_CLASSES: CharacterClass[] = ['fighter', 'mage', 'priest', 'rogue', 'paladin', 'ranger', 'bard', 'druid'];
export const ALL_ALIGNMENTS: Alignment[] = [
  'lawful_good', 'neutral_good', 'chaotic_good',
  'lawful_neutral', 'true_neutral', 'chaotic_neutral',
  'lawful_evil', 'neutral_evil', 'chaotic_evil',
];

/**
 * Mentődobás kategóriák magyar elnevezései.
 * Kulcs: a SavingThrowModifiers interfész mezőnevei.
 */
export const SAVE_LABELS: Record<keyof SavingThrowModifiers, string> = {
  paralyzation: 'Bénítás/Méreg',
  rodStaffWand: 'Pálca/Bot',
  petrification: 'Kővévállás',
  breathWeapon: 'Sárkánylehellet',
  spell: 'Mágia',
};

/**
 * Mentődobás mezőnevek tömbje.
 */
export const SAVE_KEYS = ['paralyzation', 'rodStaffWand', 'petrification', 'breathWeapon', 'spell'] as const;

export type SaveKey = keyof SavingThrowModifiers;

// ============================================================
// WEAPON DATABASE
// ============================================================

export const WEAPONS: Weapon[] = [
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
// ARMOR DATABASE
// ============================================================

export const ARMORS: Armor[] = [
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
// TÁVOLSÁGI KATEGÓRIÁK ÉS MÓDOSÍTÓK (AD&D 2E PHB Table 45)
// ============================================================

/**
 * AD&D 2E PHB range categories.
 * Point Blank: specialists only. Bows 6-30ft (2-10yd), crossbows 6-60ft (2-20yd).
 *   +2 THAC0, may fire before initiative.
 * Short: no penalty.
 * Medium: -2 THAC0.
 * Long: -5 THAC0.
 */
export type RangeCategory = 'point_blank' | 'short' | 'medium' | 'long' | 'out_of_range';

/**
 * Range modifiers by category.
 */
export const RANGE_MODIFIERS: Record<RangeCategory, number> = {
  point_blank: 2,  // +2 THAC0 bonus (point blank is easier)
  short: 0,
  medium: -2,
  long: -5,
  out_of_range: 0,
};

/**
 * Get the range category for a given distance in yards.
 * @param range - Weapon range data (short/medium/long in yards)
 * @param distance - Distance to target in yards
 * @param isSpecialist - Whether the character is a specialist in this weapon
 * @param weaponId - Weapon ID (to determine if bow or crossbow for point blank)
 */
export function getRangeCategory(
  range: { short: number; medium: number; long: number } | undefined,
  distance: number,
  isSpecialist: boolean,
  weaponId: string
): RangeCategory {
  if (!range) return 'short';

  // Point Blank: specialists only
  // Bows & thrown: 2–10 yards, crossbows: 2–20 yards (PHB Weapon Specialization)
  if (isSpecialist) {
    const isCrossbow = weaponId === 'light_crossbow' || weaponId === 'heavy_crossbow';
    if (isCrossbow && distance <= 20) return 'point_blank';
    if (!isCrossbow && distance <= 10) return 'point_blank';
  }

  if (distance <= range.short) return 'short';
  if (distance <= range.medium) return 'medium';
  if (distance <= range.long) return 'long';
  return 'out_of_range';
}

/**
 * Get the Hungarian label for a range category.
 */
export function getRangeCategoryLabel(category: RangeCategory): string {
  const labels: Record<RangeCategory, string> = {
    point_blank: 'Pusztító távolság',
    short: 'Közel',
    medium: 'Közepes',
    long: 'Távol',
    out_of_range: 'Hatótávon kívül',
  };
  return labels[category];
}

// ============================================================
// NON-WEAPON PROFICIENCIES
// ============================================================

export interface NWPEntry {
  id: string;
  name: string;
  ability: string;
  baseSlots: number;
  difficultyClass: number;
  description?: string;
  allowedClasses?: CharacterClass[]; // null/undefined = all classes allowed
}

export const NON_WEAPON_PROFICIENCIES: NWPEntry[] = [
  // === A ===
  { id: 'acrobatics', name: 'Akrobatika', ability: 'dex', baseSlots: 2, difficultyClass: 15, description: 'Közelharcban elkerülhető sebzés elkerülése, ugrások, egyensúlyozás, zsonglőrködés. Magasabb szinten hármas- és négyszögugrás.' },
  { id: 'alchemy', name: 'Alkímia', ability: 'int', baseSlots: 2, difficultyClass: 12, description: 'Alapvető vegyszerek, anyagok és eszközök ismerete. Porok, kenőcsök, tinktúrák és mérgek készítése. Kísérletezés új anyagokkal.' },
  { id: 'animal_lore', name: 'Állatismeret', ability: 'int', baseSlots: 1, difficultyClass: 10, description: 'Állatok viselkedésének, táplálkozásának és élőhelyének ismerete. Megmondhatja egy állat szokásait, értékét és felhasználhatóságát.' },
  { id: 'animal_training', name: 'Állatidomítás', ability: 'wis', baseSlots: 2, difficultyClass: 15, description: 'Háziállatok, lovak és harci állatok idomítása és kezelése. Egy-egy specifikus állatfajta megtanítása parancsokra.' },
  { id: 'armorer', name: 'Páncélkészítés', ability: 'int', baseSlots: 3, difficultyClass: 14, description: 'Páncélok és vasruhák készítése, javítása és karbantartása. Pajzsok és fejvédők előállítása.' },
  // === B ===
  { id: 'blacksmithing', name: 'Kovács', ability: 'str', baseSlots: 2, difficultyClass: 14, description: 'Fémek megmunkálása, patkók, szögek, szerszámok és egyéb vasáruk kovácsolása./javítása.' },
  { id: 'bowyer', name: 'Íjkészítés', ability: 'dex', baseSlots: 2, difficultyClass: 15, description: 'Íjak és nyilak készítése, javítása és karbantartása. Húrok és vesszők előállítása.' },
  { id: 'brewing', name: 'Sörfőzés', ability: 'int', baseSlots: 2, difficultyClass: 13, description: 'Sörök, borok és egyéb italok készítése. Erjesztési folyamatok és receptek ismerete.' },
  // === C ===
  { id: 'carpentry', name: 'Ács', ability: 'str', baseSlots: 2, difficultyClass: 15, description: 'Fák kivágása, feldolgozása és építőanyagok előállítása. Kerítések, lépcsők, tartószerkezetek építése.' },
  { id: 'chirurgeon', name: 'Sebészet', ability: 'wis', baseSlots: 3, difficultyClass: 15, description: 'Sebek kezelése és műtéti beavatkozások. Csonkítás, varrás, fertőtlenítés. Nem helyettesíti a varázslatos gyógyítást.' },
  { id: 'cooking', name: 'Szakácsművészet', ability: 'int', baseSlots: 1, difficultyClass: 10, description: 'Ételek készítése különböző alapanyagokból. Italok keverése, fűszerezés, ételízesítés.' },
  { id: 'set_snares', name: 'Csapdák', ability: 'dex', baseSlots: 2, difficultyClass: 14, description: 'Egyszerű csapdák és csapdahálók készítése. Nyakzsineg, szöges doboz, hurokcsapda.' },
  // === D ===
  { id: 'direction_sense', name: 'Irányérzék', ability: 'wis', baseSlots: 1, difficultyClass: 9, description: 'Égtájak meghatározása természetes jelekből. Tájékozódás ismeretlen területen. Csillagok, nap, szél alapján.' },
  // === E ===
  { id: 'endurance', name: 'Állóképesség', ability: 'con', baseSlots: 2, difficultyClass: 15, description: 'Hosszú ideig tartó fizikai megterhelés elviselése. Futás, menetelés, munka fáradtság nélkül. Ellenállás a kimerültségnek.' },
  // === F ===
  { id: 'fire_building', name: 'Tüzek kezelése', ability: 'dex', baseSlots: 1, difficultyClass: 14, description: 'Tüzek rakása és kezelése. Gyújtóanyagok, száraz fa, szén és parázs ismerete.' },
  { id: 'fishing', name: 'Horgászat', ability: 'wis', baseSlots: 1, difficultyClass: 10, description: 'Halak és vízi élőlények kifogása. Csalik, horgok és hálók használata. Vízfolyások, tavak ismerete.' },
  { id: 'forging', name: 'Kovácsolás', ability: 'str', baseSlots: 2, difficultyClass: 14, description: 'Fémek összeolvasztása és alakítása. Pajzsok, vasrudak, láncszemek és egyéb fém tárgyak készítése.' },
  // === G ===
  { id: 'gem_cutting', name: 'Ékszerészet', ability: 'dex', baseSlots: 2, difficultyClass: 12, description: 'Drágakövek csiszolása, foglalása és ékszerek készítése. Az ékszerek értékének meghatározása.' },
  { id: 'healing', name: 'Gyógyítás', ability: 'wis', baseSlots: 2, difficultyClass: 14, description: 'Sebek ellátása, törések kezelése, betegségek diagnosztizálása. Nem varázslatos gyógyítás, természetes gyógymódok.' },
  { id: 'hunting', name: 'Vadászat', ability: 'wis', baseSlots: 2, difficultyClass: 11, description: ' vadak követése, elrejtőzés és elejtés. Vadnyomok felismerése, vadászcsapdák állítása.' },
  // === I ===
  // === J ===
  { id: 'jumping', name: 'Ugrás', ability: 'str', baseSlots: 1, difficultyClass: 12, description: 'Távolugrás, magasugrás és akadályok átugrása. Kisebb lépcsők, falak és árkok átugrása.' },
  // === K ===
  { id: 'kissing', name: 'Csók', ability: 'cha', baseSlots: 1, difficultyClass: 14, description: 'A csók művészete és romantikus közeledés. Flörtölés, báj és vonzerő alkalmazása.' },
  { id: 'legislation', name: 'Jog', ability: 'int', baseSlots: 2, difficultyClass: 10, description: 'Törvények és jogi szabályozások ismerete. Szerződések, peres ügyek és jogi eljárások.' },
  { id: 'librarian', name: 'Könyvtáros', ability: 'int', baseSlots: 1, difficultyClass: 12, description: 'Könyvek, tekercsek és dokumentumok rendszerezése és kutatása. Katalógusok és hivatkozások használata.' },
  { id: 'looting', name: 'Fosztogatás', ability: 'dex', baseSlots: 1, difficultyClass: 12, description: 'Harcok közbeni gyors kutatás és zsákmánygyűjtés. Értékes tárgyak gyors megtalálása.' },
  { id: 'riding', name: 'Lovaglás', ability: 'dex', baseSlots: 1, difficultyClass: 10, description: 'Házi lovak, szamarak és egyéb hátasállatok lovaglása. Ügetés, vágta és lovaglás harc közben.' },
  { id: 'rope_use', name: 'Kötélhasználat', ability: 'dex', baseSlots: 1, difficultyClass: 15, description: 'Kötelek kötése, csomózása és használata. Mászás, leereszkedés, kötélhídak és csapdák.' },
  // === M ===
  { id: 'mapping', name: 'Térképészet', ability: 'int', baseSlots: 1, difficultyClass: 10, description: 'Térképek készítése és olvasása. Távolságok és irányok meghatározása, útvonalak tervezése.' },
  { id: 'meditation', name: 'Meditáció', ability: 'wis', baseSlots: 1, difficultyClass: 12, description: 'Lelki béke és koncentráció elérése. Stressz kezelése, belső harmónia, spiritualitás.' },
  { id: 'observation', name: 'Megfigyelés', ability: 'wis', baseSlots: 1, difficultyClass: 13, description: 'Rejtett tárgyak, csapdák és titkos ajtók észlelése. Környezet alapos átvizsgálása.' },
  { id: 'potion_making', name: 'Főzés', ability: 'int', baseSlots: 2, difficultyClass: 12, description: 'Alapvető italok, főzetek és húslevek készítése. Nem varázslatos főzetek előállítása.' },
  // === P ===
  { id: 'persistence', name: 'Kitartás', ability: 'con', baseSlots: 1, difficultyClass: 15, description: 'Fizikai és szellemi kitartás extrém körülmények között. Éhség, szomjúság és fáradtság elviselése.' },
  // === R ===
  { id: 'riding_gwp', name: 'Nagy vadállat lovaglás', ability: 'dex', baseSlots: 2, difficultyClass: 15, description: 'Nagyobb vadállatok, például medve, nagy macska vagy dromedár lovaglása.' },
  // === S ===
  { id: 'spellcraft', name: 'Varázslat ismeret', ability: 'int', baseSlots: 2, difficultyClass: 12, description: 'Varázslatok felismerése és azonosítása. Mágikus tárgyak hatásának megbecslése.' },
  { id: 'steed_handling', name: 'Háborús mén kezelése', ability: 'wis', baseSlots: 1, difficultyClass: 10, description: 'Háborús lovak kezelése és irányítása. Harci lovak felkészítése és használata.' },
  { id: 'swimming', name: 'Úszás', ability: 'str', baseSlots: 1, difficultyClass: 12, description: 'Úszás különböző vizekben. Hosszú távú úszás, búvárkodás, vízi akadályok leküzdése.' },
  // === T ===
  { id: 'tracking', name: 'Követés', ability: 'wis', baseSlots: 2, difficultyClass: 14, description: 'Lények és személyek nyomainak követése természetben. Nyomok, lábnyomok és egyéb jelek felismerése.' },
  // === U ===
  // === V ===
  // === Z ===
  { id: 'weather_wisdom', name: 'Időjárásjóslás', ability: 'wis', baseSlots: 1, difficultyClass: 9, description: 'Természetes jelekből az időjárás előrejelzése. Felhők, szél, nyomás és légköri változások.' },
];

// ============================================================
// SPELL SLOT TABLES (AD&D 2E PHB)
// ============================================================

/**
 * AD&D 2E spell slots per level per class level.
 * Tables are indexed by [classLevel-1][spellLevel].
 * A value of 0 means the class cannot cast that spell level.
 */

// Mage spell slots (1st - 18th level)
const MAGE_SPELL_SLOTS: number[][] = [
  // [1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th, 9th]
  [1, 0, 0, 0, 0, 0, 0, 0, 0], // 1st
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // 2nd
  [2, 1, 0, 0, 0, 0, 0, 0, 0], // 3rd
  [3, 2, 0, 0, 0, 0, 0, 0, 0], // 4th
  [4, 2, 1, 0, 0, 0, 0, 0, 0], // 5th
  [4, 2, 2, 0, 0, 0, 0, 0, 0], // 6th
  [4, 3, 2, 1, 0, 0, 0, 0, 0], // 7th
  [4, 3, 3, 2, 0, 0, 0, 0, 0], // 8th
  [4, 3, 3, 2, 1, 0, 0, 0, 0], // 9th
  [4, 4, 3, 3, 2, 0, 0, 0, 0], // 10th
  [4, 4, 4, 3, 2, 1, 0, 0, 0], // 11th
  [4, 4, 4, 3, 3, 2, 0, 0, 0], // 12th
  [5, 4, 4, 4, 3, 2, 1, 0, 0], // 13th
  [5, 5, 4, 4, 3, 3, 2, 0, 0], // 14th
  [5, 5, 5, 4, 4, 3, 2, 1, 0], // 15th
  [5, 5, 5, 5, 4, 3, 3, 2, 0], // 16th
  [5, 5, 5, 5, 5, 4, 3, 2, 1], // 17th
  [5, 5, 5, 5, 5, 5, 4, 3, 2], // 18th
];

// Priest spell slots (1st - 18th level)
const PRIEST_SPELL_SLOTS: number[][] = [
  // [1st, 2nd, 3rd, 4th, 5th, 6th, 7th]
  [1, 0, 0, 0, 0, 0, 0], // 1st
  [2, 0, 0, 0, 0, 0, 0], // 2nd
  [2, 1, 0, 0, 0, 0, 0], // 3rd
  [3, 2, 0, 0, 0, 0, 0], // 4th
  [3, 2, 1, 0, 0, 0, 0], // 5th
  [3, 2, 2, 0, 0, 0, 0], // 6th
  [4, 3, 2, 1, 0, 0, 0], // 7th
  [4, 3, 3, 2, 0, 0, 0], // 8th
  [4, 3, 3, 2, 1, 0, 0], // 9th
  [5, 4, 3, 3, 2, 0, 0], // 10th
  [5, 4, 4, 3, 2, 1, 0], // 11th
  [5, 4, 4, 3, 3, 2, 0], // 12th
  [6, 5, 4, 4, 3, 2, 1], // 13th
  [6, 5, 5, 4, 3, 3, 2], // 14th
  [6, 5, 5, 5, 4, 3, 2], // 15th
  [6, 6, 5, 5, 5, 4, 3], // 16th
  [6, 6, 6, 5, 5, 4, 3], // 17th
  [7, 6, 6, 6, 5, 4, 4], // 18th
];

// Bard spell slots (1st - 18th level, starts at 2nd level)
const BARD_SPELL_SLOTS: number[][] = [
  // [1st, 2nd, 3rd, 4th, 5th]
  [0, 0, 0, 0, 0], // 1st (no spells)
  [1, 0, 0, 0, 0], // 2nd
  [2, 0, 0, 0, 0], // 3rd
  [2, 1, 0, 0, 0], // 4th
  [3, 2, 0, 0, 0], // 5th
  [3, 2, 1, 0, 0], // 6th
  [3, 2, 2, 0, 0], // 7th
  [4, 3, 2, 1, 0], // 8th
  [4, 3, 3, 2, 0], // 9th
  [4, 4, 3, 2, 1], // 10th
  [5, 4, 3, 3, 2], // 11th
  [5, 4, 4, 3, 3], // 12th
  [5, 5, 4, 4, 4], // 13th
  [6, 5, 5, 4, 4], // 14th
  [6, 6, 5, 5, 5], // 15th
  [6, 6, 6, 5, 5], // 16th
  [7, 6, 6, 6, 6], // 17th
  [7, 7, 6, 6, 6], // 18th
];

// Druid spell slots (1st - 18th level)
const DRUID_SPELL_SLOTS: number[][] = [
  // [1st, 2nd, 3rd, 4th, 5th]
  [0, 0, 0, 0, 0], // 1st (no spells)
  [1, 0, 0, 0, 0], // 2nd
  [2, 0, 0, 0, 0], // 3rd
  [2, 1, 0, 0, 0], // 4th
  [3, 2, 0, 0, 0], // 5th
  [3, 2, 1, 0, 0], // 6th
  [3, 2, 2, 0, 0], // 7th
  [4, 3, 2, 1, 0], // 8th
  [4, 3, 3, 2, 0], // 9th
  [4, 4, 3, 2, 1], // 10th
  [5, 4, 3, 3, 2], // 11th
  [5, 4, 4, 3, 3], // 12th
  [6, 5, 4, 4, 4], // 13th
  [6, 5, 5, 4, 4], // 14th
  [6, 6, 5, 5, 5], // 15th
  [7, 6, 6, 5, 5], // 16th
  [7, 7, 6, 6, 6], // 17th
  [8, 7, 7, 6, 6], // 18th
];

// Paladin spell slots (starts at 9th level, wizard-type spells)
const PALADIN_SPELL_SLOTS: number[][] = [
  // [1st, 2nd, 3rd, 4th]
  [0, 0, 0, 0], // 1st
  [0, 0, 0, 0], // 2nd
  [0, 0, 0, 0], // 3rd
  [0, 0, 0, 0], // 4th
  [0, 0, 0, 0], // 5th
  [0, 0, 0, 0], // 6th
  [0, 0, 0, 0], // 7th
  [0, 0, 0, 0], // 8th
  [1, 0, 0, 0], // 9th
  [2, 0, 0, 0], // 10th
  [2, 1, 0, 0], // 11th
  [3, 1, 1, 0], // 12th
  [3, 2, 1, 0], // 13th
  [3, 2, 2, 0], // 14th
  [4, 2, 2, 1], // 15th
  [4, 3, 2, 1], // 16th
  [5, 3, 2, 2], // 17th
  [5, 3, 3, 2], // 18th
];

// Ranger spell slots (starts at 8th level, priest-type spells)
const RANGER_SPELL_SLOTS: number[][] = [
  // [1st, 2nd, 3rd, 4th]
  [0, 0, 0, 0], // 1st
  [0, 0, 0, 0], // 2nd
  [0, 0, 0, 0], // 3rd
  [0, 0, 0, 0], // 4th
  [0, 0, 0, 0], // 5th
  [0, 0, 0, 0], // 6th
  [0, 0, 0, 0], // 7th
  [1, 0, 0, 0], // 8th
  [2, 0, 0, 0], // 9th
  [2, 1, 0, 0], // 10th
  [3, 1, 1, 0], // 11th
  [3, 2, 1, 0], // 12th
  [3, 2, 2, 0], // 13th
  [4, 2, 2, 1], // 14th
  [4, 3, 2, 1], // 15th
  [4, 3, 3, 1], // 16th
  [5, 3, 3, 2], // 17th
  [5, 4, 3, 2], // 18th
];

/**
 * WIS bonus priest spell slots (PHB Table 12)
 * bonusSpells[bonusLevel] = [1st, 2nd, 3rd, 4th, 5th, 6th, 7th]
 * Index 0 = bonus for 13-14 WIS, index 1 = 15-16, etc.
 */
const WIS_BONUS_PRIEST_SPELLS: number[][] = [
  [0, 0, 0, 0, 0, 0, 0], // WIS 1-12: no bonus
  [0, 0, 0, 0, 0, 0, 0], // WIS 13-14: no bonus (handled by index 3)
  [0, 0, 0, 0, 0, 0, 0], // placeholder
  [1, 0, 0, 0, 0, 0, 0], // WIS 13-14: +1 1st level
  [2, 0, 0, 0, 0, 0, 0], // WIS 15-16: +2 1st level
  [2, 1, 0, 0, 0, 0, 0], // WIS 17: +2 1st, +1 2nd
  [2, 1, 1, 0, 0, 0, 0], // WIS 18: +2 1st, +1 2nd, +1 3rd
];

/**
 * INT bonus wizard spell slots (PHB Table 11)
 * bonusSpells[bonusLevel] = [1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th, 9th]
 * Index 0 = bonus for 13-14 INT, index 1 = 15-16, etc.
 */
const INT_BONUS_WIZARD_SPELLS: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // INT 1-12: no bonus
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // INT 13-14: no bonus (handled by index 3)
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // placeholder
  [1, 0, 0, 0, 0, 0, 0, 0, 0], // INT 13-14: +1 1st level
  [2, 0, 0, 0, 0, 0, 0, 0, 0], // INT 15-16: +2 1st level
  [2, 1, 0, 0, 0, 0, 0, 0, 0], // INT 17: +2 1st, +1 2nd
  [2, 1, 1, 0, 0, 0, 0, 0, 0], // INT 18: +2 1st, +1 2nd, +1 3rd
];

export interface SpellSlotInfo {
  maxSlots: number[];  // max slots per spell level (0-indexed = spell level 1)
  maxSpellLevel: number; // highest spell level available
  spellType: 'wizard' | 'priest';
}

/**
 * Get base spell slots for a class at a given level.
 * Returns array of slots per spell level (index 0 = spell level 1).
 */
function getBaseSpellSlots(
  className: CharacterClass,
  level: number
): { slots: number[]; spellType: 'wizard' | 'priest'; maxSpellLevel: number } {
  const idx = Math.max(0, Math.min(level - 1, 17));
  
  switch (className) {
    case 'mage': {
      const slots = MAGE_SPELL_SLOTS[idx];
      return { slots, spellType: 'wizard', maxSpellLevel: 9 };
    }
    case 'priest': {
      const slots = PRIEST_SPELL_SLOTS[idx];
      return { slots, spellType: 'priest', maxSpellLevel: 7 };
    }
    case 'bard': {
      const slots = BARD_SPELL_SLOTS[idx];
      return { slots, spellType: 'wizard', maxSpellLevel: 5 };
    }
    case 'druid': {
      const slots = DRUID_SPELL_SLOTS[idx];
      return { slots, spellType: 'priest', maxSpellLevel: 5 };
    }
    case 'paladin': {
      const slots = PALADIN_SPELL_SLOTS[idx];
      return { slots, spellType: 'priest', maxSpellLevel: 4 };
    }
    case 'ranger': {
      const slots = RANGER_SPELL_SLOTS[idx];
      return { slots, spellType: 'priest', maxSpellLevel: 4 };
    }
    default:
      return { slots: [], spellType: 'wizard', maxSpellLevel: 0 };
  }
}

/**
 * Interface for spell slot breakdown (base + bonus).
 */
export interface SpellSlotBreakdown {
  baseSlots: number[];       // base slots per spell level (index 0 = level 1)
  bonusSlots: number[];      // bonus slots per spell level (from INT/WIS)
  totalSlots: number[];      // base + bonus
  maxSpellLevel: number;
  spellType: 'wizard' | 'priest';
  bonusSource: string;       // e.g. "INT 16" or "WIS 15"
  bonusTable: string;        // e.g. "+2 1st" or "+2 1st, +1 2nd"
}

/**
 * Get a detailed breakdown of base + bonus spell slots.
 * Shows what the class gets naturally and what comes from INT/WIS bonuses.
 */
export function getSpellSlotBreakdown(
  className: CharacterClass,
  level: number,
  intelligence: number,
  wisdom: number,
  spellType: 'wizard' | 'priest'
): SpellSlotBreakdown | null {
  const base = getBaseSpellSlots(className, level);

  if (base.slots.length === 0 || base.spellType !== spellType) {
    return null;
  }

  const baseSlots = [...base.slots];
  const bonusSlots = new Array(baseSlots.length).fill(0);

  if (spellType === 'wizard') {
    let bonusIdx = 0;
    if (intelligence >= 18) bonusIdx = 6;
    else if (intelligence >= 17) bonusIdx = 5;
    else if (intelligence >= 15) bonusIdx = 4;
    else if (intelligence >= 13) bonusIdx = 3;

    if (bonusIdx > 0 && bonusIdx < INT_BONUS_WIZARD_SPELLS.length) {
      const bonusArr = INT_BONUS_WIZARD_SPELLS[bonusIdx];
      for (let i = 0; i < baseSlots.length && i < bonusArr.length; i++) {
        bonusSlots[i] = bonusArr[i];
      }
    }
  } else {
    let bonusIdx = 0;
    if (wisdom >= 18) bonusIdx = 6;
    else if (wisdom >= 17) bonusIdx = 5;
    else if (wisdom >= 15) bonusIdx = 4;
    else if (wisdom >= 13) bonusIdx = 3;

    if (bonusIdx > 0 && bonusIdx < WIS_BONUS_PRIEST_SPELLS.length) {
      const bonusArr = WIS_BONUS_PRIEST_SPELLS[bonusIdx];
      for (let i = 0; i < baseSlots.length && i < bonusArr.length; i++) {
        bonusSlots[i] = bonusArr[i];
      }
    }
  }

  const totalSlots = baseSlots.map((b, i) => b + bonusSlots[i]);

  // Build human-readable descriptions
  const bonusSource = spellType === 'wizard'
    ? `INT ${intelligence}`
    : `BÖLCS ${wisdom}`;

  const bonusParts: string[] = [];
  for (let i = 0; i < bonusSlots.length; i++) {
    if (bonusSlots[i] > 0) {
      bonusParts.push(`+${bonusSlots[i]} ${i + 1}.`);
    }
  }
  const bonusTable = bonusParts.length > 0 ? bonusParts.join(', ') : 'Nincs bónusz slot';

  return {
    baseSlots,
    bonusSlots,
    totalSlots,
    maxSpellLevel: base.maxSpellLevel,
    spellType: base.spellType,
    bonusSource,
    bonusTable,
  };
}

/**
 * Calculate total spell slots including ability score bonuses.
 * @param className - Character class
 * @param level - Character level
 * @param intelligence - INT score for wizard bonus slots
 * @param wisdom - WIS score for priest bonus slots
 * @param spellType - 'wizard' or 'priest' to filter by type
 */
export function calculateSpellSlots(
  className: CharacterClass,
  level: number,
  intelligence: number,
  wisdom: number,
  spellType: 'wizard' | 'priest'
): SpellSlotInfo | null {
  const base = getBaseSpellSlots(className, level);
  
  if (base.slots.length === 0 || base.spellType !== spellType) {
    return null; // Class cannot cast this type
  }
  
  // Apply ability score bonuses
  const maxSlots = [...base.slots];
  
  if (spellType === 'wizard') {
    let bonusIdx = 0;
    if (intelligence >= 18) bonusIdx = 6;
    else if (intelligence >= 17) bonusIdx = 5;
    else if (intelligence >= 15) bonusIdx = 4;
    else if (intelligence >= 13) bonusIdx = 3;
    
    if (bonusIdx > 0 && bonusIdx <= INT_BONUS_WIZARD_SPELLS.length) {
      const bonus = INT_BONUS_WIZARD_SPELLS[bonusIdx];
      for (let i = 0; i < maxSlots.length && i < bonus.length; i++) {
        maxSlots[i] += bonus[i];
      }
    }
  } else {
    let bonusIdx = 0;
    if (wisdom >= 18) bonusIdx = 6;
    else if (wisdom >= 17) bonusIdx = 5;
    else if (wisdom >= 15) bonusIdx = 4;
    else if (wisdom >= 13) bonusIdx = 3;
    
    if (bonusIdx > 0 && bonusIdx <= WIS_BONUS_PRIEST_SPELLS.length) {
      const bonus = WIS_BONUS_PRIEST_SPELLS[bonusIdx];
      for (let i = 0; i < maxSlots.length && i < bonus.length; i++) {
        maxSlots[i] += bonus[i];
      }
    }
  }
  
  return {
    maxSlots,
    maxSpellLevel: base.maxSpellLevel,
    spellType: base.spellType,
  };
}

/**
 * Count currently memorized spells per spell level.
 * Uses any object with is_memorized and spell_type properties.
 */
export function countMemorizedSpells(
  spells: { is_memorized: number; spell_type: string; level: number }[],
  spellType: 'wizard' | 'priest' | 'druid'
): number[] {
  const memorized = spells.filter(s => s.is_memorized && s.spell_type === spellType);
  const counts: number[] = [];
  
  memorized.forEach(s => {
    const lvl = s.level - 1; // Convert to 0-indexed
    while (counts.length <= lvl) counts.push(0);
    counts[lvl]++;
  });
  
  return counts;
}

/**
 * Check if a spell can be memorized (within slot limits).
 */
/**
 * Get the minimum level required to start casting spells for a class.
 * Returns 0 if the class casts from level 1.
 */
/**
 * AD&D 2E Weapon Proficiency Levels
 */
export const WEAPON_PROF_LEVELS = [
  '',
  'Alapképzettség',    // 1 - Proficient
  'Szakképzettség',    // 2 - Specialist
  'Hozzáértő',         // 3 - Expert
  'Mester',            // 4 - Master
  'Nagymester',        // 5 - Grand Master
];

export const WEAPON_PROF_BONUS = [0, 0, 1, 3, 3, 3];

/**
 * Weapon Proficiency Damage Bonus per level.
 * AD&D 2E PHB: Specialization (level 2) gives +2 damage.
 * PO: Combat & Tactics: Mastery (level 3+) gives +3 damage.
 * Index: 0=unused, 1=Proficient, 2=Specialist, 3=Expert, 4=Master, 5=Grand Master
 */
export const WEAPON_PROF_DAMAGE_BONUS = [0, 0, 2, 3, 3, 3];

// ============================================================
// PO: COMBAT & TACTICS — TELJES FEGYVERMESTERI RENDSZER
// ============================================================

/**
 * Weapon Mastery Level data from PO: Combat & Tactics.
 * Level 1: Proficiency (Alapképzettség)
 * Level 2: Specialization (Szakképzettség) — fighter only
 * Level 3: Mastery (Hozzáértő) — requires character level 5+
 * Level 4: High Mastery (Mester) — requires character level 6+, crit on 16+, speed factor -3
 * Level 5: Grand Mastery (Nagymester) — requires character level 9+, +1 attack/round, die upgrade
 */
export interface WeaponMasteryLevel {
  level: number;         // 1–5
  name: string;
  thac0Bonus: number;
  damageBonus: number;
  slotCost: number;      // total slots consumed
  minCharLevel: number;  // minimum character level required to unlock
  effects: string[];     // human-readable effects
  /** High Mastery: natural roll ≥ this threshold = crit */
  critThreshold?: number;
  /** High Mastery: applies a bonus (negative = better) to weapon speed factor */
  speedFactorBonus?: number;
  /** Grand Mastery: number of die steps to upgrade (d6→d8 = 1 step) */
  damageDieUpgrade?: number;
  /** Grand Mastery: grants +1 attack per round */
  extraAttack?: boolean;
}

export const WEAPON_MASTERY: WeaponMasteryLevel[] = [
  {
    level: 1,
    name: 'Alapképzettség',
    thac0Bonus: 0,
    damageBonus: 0,
    slotCost: 1,
    minCharLevel: 1,
    effects: [],
  },
  {
    level: 2,
    name: 'Szakképzettség',
    thac0Bonus: 1,
    damageBonus: 2,
    slotCost: 2,
    minCharLevel: 1,
    effects: ['+1 THAC0', '+2 Sebzés'],
  },
  {
    level: 3,
    name: 'Hozzáértő',
    thac0Bonus: 3,
    damageBonus: 3,
    slotCost: 3,
    minCharLevel: 5,
    effects: ['+3 THAC0', '+3 Sebzés', '5. szinttől érhető el'],
  },
  {
    level: 4,
    name: 'Mester',
    thac0Bonus: 3,
    damageBonus: 3,
    slotCost: 4,
    minCharLevel: 6,
    effects: ['+3 THAC0', '+3 Sebzés', 'Kritikus 16+', 'Sebesség -2', '6. szinttől érhető el'],
    critThreshold: 16,
    speedFactorBonus: -2,
  },
  {
    level: 5,
    name: 'Nagymester',
    thac0Bonus: 3,
    damageBonus: 3,
    slotCost: 5,
    minCharLevel: 9,
    effects: ['+3 THAC0', '+3 Sebzés', 'Kritikus 16+', 'Sebesség -2', '+1 Támadás/kör', 'Kocka +1 szint', '9. szinttől érhető el'],
    critThreshold: 16,
    speedFactorBonus: -2,
    damageDieUpgrade: 1,
    extraAttack: true,
  },
];

/** Return mastery data for a given proficiency level (1–5). */
export function getMasteryData(profLevel: number): WeaponMasteryLevel {
  return WEAPON_MASTERY[Math.max(1, Math.min(5, profLevel)) - 1] || WEAPON_MASTERY[0];
}

/**
 * Get the effective crit threshold for a given proficiency level.
 * Returns undefined for levels without improved crit (default = 20).
 */
export function getMasteryCritThreshold(profLevel: number): number | undefined {
  return getMasteryData(profLevel).critThreshold;
}

/**
 * Get the speed factor bonus for a given proficiency level.
 * Returns 0 if no bonus applies.
 */
export function getMasterySpeedFactorBonus(profLevel: number): number {
  return getMasteryData(profLevel).speedFactorBonus || 0;
}

/**
 * Get the number of die upgrade steps for a given proficiency level.
 * Returns 0 if no upgrade.
 */
export function getMasteryDieUpgrade(profLevel: number): number {
  return getMasteryData(profLevel).damageDieUpgrade || 0;
}

/**
 * Whether the mastery level grants an extra attack per round.
 */
export function getMasteryExtraAttack(profLevel: number): boolean {
  return getMasteryData(profLevel).extraAttack || false;
}

/**
 * Check whether a character can advance to the NEXT proficiency level.
 * Considers class restrictions AND character level requirements.
 */
export function canAdvanceWeaponProf(
  currentProfLevel: number,
  className: CharacterClass,
  charLevel: number
): { allowed: boolean; reason?: string } {
  if (currentProfLevel >= 5) {
    return { allowed: false, reason: 'Maximális szint elérve (5. szint — Nagymester)' };
  }
  // Only fighters can go beyond level 1 (basic proficiency)
  if (currentProfLevel >= 1 && !canSpecialise(className)) {
    return { allowed: false, reason: 'Csak harcos kasztok specializálódhatnak' };
  }
  const nextLevel = currentProfLevel + 1;
  const req = WEAPON_MASTERY[nextLevel - 1]?.minCharLevel || 1;
  if (charLevel < req) {
    return { allowed: false, reason: `${req}. szinttől érhető el` };
  }
  return { allowed: true };
}

/**
 * Die progression for Grand Mastery damage die upgrades.
 * Each step moves to the next larger die.
 */
const DIE_PROGRESSION = ['d0', 'd1', 'd2', 'd3', 'd4', 'd6', 'd8', 'd10', 'd12'];

/**
 * Upgrade a dice notation by a number of steps.
 * Examples:
 *   1d6 +1 step → 1d8
 *   1d8 +1 step → 1d10
 *   2d4 +1 step → 2d6
 *   1d4+1 +1 step → 1d6+1
 */
export function upgradeDamageDice(dice: string, steps: number): string {
  if (steps <= 0) return dice;
  const match = dice.match(/^(\d*)d(\d+)(?:([+-])(\d+))?$/i);
  if (!match) return dice;
  const count = match[1] ? parseInt(match[1]) : 1;
  const sides = parseInt(match[2]);
  const sign = match[3] === '-' ? -1 : 1;
  const modifier = match[4] ? parseInt(match[4]) * sign : 0;

  let newSides = sides;
  for (let i = 0; i < steps; i++) {
    const idx = DIE_PROGRESSION.indexOf(`d${newSides}`);
    if (idx >= 0 && idx < DIE_PROGRESSION.length - 1) {
      newSides = parseInt(DIE_PROGRESSION[idx + 1].slice(1));
    } else {
      break;
    }
  }
  const countStr = count > 1 ? `${count}` : '';
  if (modifier !== 0) {
    const signChar = sign > 0 ? '+' : '-';
    return `${countStr}d${newSides}${signChar}${Math.abs(modifier)}`;
  }
  return `${countStr}d${newSides}`;
}

/**
 * Calculate weapon proficiency slots for a class at a given level.
 * AD&D 2E PHB Table 5 & 6:
 * - Warrior (fighter/paladin/ranger): 4 base + 1 every 2 levels
 * - Priest: 3 base + 1 every 3 levels
 * - Rogue: 2 base + 1 every 3 levels
 * - Wizard: 2 base + 1 every 4 levels
 * - Bard: 2 base + 1 every 4 levels
 * - Druid: 2 base + 1 every 3 levels
 */
// ============================================================
// FAJI SZINTKORLÁTOK (AD&D 2E PHB DMG Table 7)
// ============================================================

/**
 * Faji/kaszt szintkorlátok táblázata.
 * Az érték null = korlátlan (ember), szám = maximális szint.
 * Forrás: AD&D 2E DMG Table 7 - Racial Class and Level Limits
 */
export const RACE_CLASS_LEVEL_CAPS: Record<Race, Record<string, number | null>> = {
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
    paladin: null, ranger: 15, bard: null, druid: null,  // X: druida nem engedélyezett tündének (DMG Table 7)
  },
  gnom: {
    fighter: 11, mage: null, priest: 9, rogue: 13,
    paladin: null, ranger: null, bard: null, druid: null, // X: gnóm nem lehet varázsló (csak illuzionista)
  },
  felelf: {
    fighter: 14, mage: 12, priest: 14, rogue: 12,
    paladin: null, ranger: 16, bard: null, druid: 9,  // X: lovag nem engedélyezett, druida 9. szint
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

// ============================================================
// FŐTULAJONSÁG BÓNUSZ SZINTEK (AD&D 2E DMG Table 8)
// ============================================================

/**
 * Kasztok elsődleges tulajdonságai (Prime Requisite stats).
 * Ha egy kasztnak több PR-je van, a legkisebbet kell használni.
 * Forrás: AD&D 2E Player's Handbook
 */
export const PRIME_REQUISITE_STATS: Record<CharacterClass, string[]> = {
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
 * A magas elsődleges tulajdonság plusz szinteket ad a faji szintkorláthoz.
 */
export const PRIME_REQUISITE_BONUS_TABLE: Record<number, number> = {
  14: 1, 15: 1,
  16: 2, 17: 2,
  18: 3,
  19: 4,
};

/**
 * Visszaadja a kaszt elsődleges tulajdonságai közül a legalacsonyabb értéket.
 * Ha több PR van, a legkisebbet használjuk a szabálykönyv szerint.
 * A faji módosítók MÁR alkalmazva kell legyenek (effektív érték).
 */
export function getPrimeRequisiteScore(
  className: CharacterClass,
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
 * 0-t ad vissza, ha nincs bónusz (ember, vagy nem éri el a 14-et).
 */
export function getPrimeRequisiteBonus(
  className: CharacterClass,
  abilityScores: { strength: number; dexterity: number; constitution: number; intelligence: number; wisdom: number; charisma: number }
): number {
  const score = getPrimeRequisiteScore(className, abilityScores);
  if (score < 14) return 0;
  return PRIME_REQUISITE_BONUS_TABLE[Math.min(score, 19)] || 0;
}

/**
 * Visszaadja az effektív faji szintkorlátot, beleértve a PR bónuszt is.
 * null = korlátlan (ember, vagy nincs faji korlát).
 * Ha van PR bónusz, azt hozzáadja az alap korláthoz.
 */
export function getEffectiveLevelCap(
  race: Race,
  className: CharacterClass,
  abilityScores?: { strength: number; dexterity: number; constitution: number; intelligence: number; wisdom: number; charisma: number }
): number | null {
  const baseCap = getRaceClassLevelCap(race, className);
  if (baseCap === null) return null; // Korlátlan
  if (!abilityScores) return baseCap;
  const prBonus = getPrimeRequisiteBonus(className, abilityScores);
  if (prBonus === 0) return baseCap;
  return baseCap + prBonus;
}

/**
 * Visszaadja a faj+kaszt kombináció maximális elérhető szintjét.
 * null = korlátlan (ember, vagy kaszt amihez nincs korlát).
 * Ha nincs adat az adott kombinációra, null-t ad vissza.
 */
export function getRaceClassLevelCap(race: Race, className: CharacterClass): number | null {
  const raceCaps = RACE_CLASS_LEVEL_CAPS[race];
  if (!raceCaps) return null;
  return raceCaps[className] ?? null;
}

/**
 * Ellenőrzi, hogy a karakter elérte-e a faji szintkorlátot.
 */
export function isLevelCapped(race: Race, className: CharacterClass, currentLevel: number): { capped: boolean; maxLevel: number | null; atCap: boolean } {
  const maxLevel = getRaceClassLevelCap(race, className);
  if (maxLevel === null) return { capped: false, maxLevel: null, atCap: false };
  return { capped: currentLevel >= maxLevel, maxLevel, atCap: currentLevel >= maxLevel };
}

// ============================================================
// XP TÁBLÁK
// ============================================================

/**
 * Visszaadja az adott kaszt és szint eléréséhez szükséges XP-t.
 */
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
// SZINTLÉPÉS SZÁMÍTÁS
// ============================================================

/**
 * Kiszámolja a maximális szintet az XP, kaszt, faji szintkorlát és PR bónusz alapján.
 */
export function calculateLevelFromXP(
  xp: number,
  className: CharacterClass,
  race?: Race,
  abilityScores?: { strength: number; dexterity: number; constitution: number; intelligence: number; wisdom: number; charisma: number }
): number {
  const cap = race ? getEffectiveLevelCap(race, className, abilityScores) : null;
  let level = 1;
  for (let lvl = 1; lvl <= 20; lvl++) {
    // Ha van faji korlát és elértük, álljunk meg
    if (cap !== null && lvl > cap) break;
    const required = getXPForLevel(className, lvl);
    if (xp >= required) {
      level = lvl;
    } else {
      break;
    }
  }
  return level;
}

/**
 * Szintlépés előnézet: milyen változások történnek, ha a karakter elér egy új szintet.
 */
export interface LevelUpChange {
  label: string;
  oldValue: string | number;
  newValue: string | number;
  improved: boolean;
}

const HIT_DICE: Record<string, number> = {
  fighter: 10, paladin: 10, ranger: 10,
  priest: 8, druid: 8,
  rogue: 6, bard: 6,
  mage: 4,
};

const HP_AFTER_NAME_LEVEL: Record<string, number> = {
  fighter: 9, paladin: 9, ranger: 9,
  priest: 9, druid: 9,
  rogue: 10, bard: 10,
  mage: 10,
};

const HP_PER_LEVEL_AFTER_NAME: Record<string, number> = {
  fighter: 3, paladin: 3, ranger: 3,
  priest: 2, druid: 2,
  rogue: 2, bard: 2,
  mage: 1,
};

/**
 * Kiszámolja, hogy hány plusz HP-t kapna a karakter egy adott szintlépéskor.
 * AD&D 2E: minden szinten dob (vagy átlag) életkocka + CON bónusz.
 * A névleges szint utáni szinteken fix HP-t kap.
 */
export function calculateHPGain(className: CharacterClass, newLevel: number, conMod: number): number {
  const nameLevel = HP_AFTER_NAME_LEVEL[className] || 9;
  if (newLevel > nameLevel) {
    return (HP_PER_LEVEL_AFTER_NAME[className] || 2) + conMod;
  }
  const die = HIT_DICE[className] || 8;
  return Math.floor(die / 2) + 1 + Math.max(0, conMod); // average rounded up + CON
}

/**
 * Előnézeti változások listája szintlépéskor.
 */
export function calculateLevelUpPreview(
  oldLevel: number,
  newLevel: number,
  className: CharacterClass,
  wisdom: number,
  race: Race,
  con: number,
): { changes: LevelUpChange[]; hpGain: number; newSlots: number; gainedProficiency: boolean } {
  const changes: LevelUpChange[] = [];
  const conMod = calculateConstitutionModifiers(con).hpBonus;

  if (newLevel <= oldLevel) {
    return { changes: [], hpGain: 0, newSlots: 0, gainedProficiency: false };
  }

  // HP gain calculation for each level gained
  let totalHPGain = 0;
  for (let lvl = oldLevel + 1; lvl <= newLevel; lvl++) {
    totalHPGain += calculateHPGain(className, lvl, conMod);
  }

  // THAC0
  const oldTHAC0 = calculateTHAC0(oldLevel, className);
  const newTHAC0 = calculateTHAC0(newLevel, className);
  if (newTHAC0 !== oldTHAC0) {
    changes.push({ label: 'THAC0', oldValue: oldTHAC0, newValue: newTHAC0, improved: newTHAC0 < oldTHAC0 });
  }

  // Saving throws
  const oldSaves = calculateSavingThrows(oldLevel, className, wisdom, race);
  const newSaves = calculateSavingThrows(newLevel, className, wisdom, race);
  SAVE_KEYS.forEach((key) => {
    if (newSaves[key] !== oldSaves[key]) {
      changes.push({
        label: SAVE_LABELS[key],
        oldValue: oldSaves[key],
        newValue: newSaves[key],
        improved: newSaves[key] < oldSaves[key],
      });
    }
  });

  // Weapon proficiency slots
  const oldSlots = calculateWeaponProfSlots(className, oldLevel);
  const newSlotsCount = calculateWeaponProfSlots(className, newLevel);
  const gainedProficiency = newSlotsCount > oldSlots;

  return {
    changes,
    hpGain: totalHPGain,
    newSlots: newSlotsCount,
    gainedProficiency,
  };
}

export function calculateWeaponProfSlots(className: CharacterClass, level: number): number {
  switch (className) {
    case 'fighter': case 'paladin': case 'ranger':
      return 4 + Math.floor((level - 1) / 2);
    case 'priest': case 'druid':
      return 3 + Math.floor((level - 1) / 3);
    case 'rogue':
      return 2 + Math.floor((level - 1) / 3);
    case 'mage': case 'bard':
      return 2 + Math.floor((level - 1) / 4);
    default:
      return 4;
  }
}

/**
 * Check if a class can specialise (reach proficiency level 2+).
 * Only warriors can specialise in AD&D 2E.
 */
/**
 * Calculate non-weapon proficiency slots based on INT score.
 * AD&D 2E PHB Table 7:
 * - INT 1-8: 0 slots
 * - INT 9-12: 3 slots
 * - INT 13-14: 4 slots
 * - INT 15-16: 5 slots
 * - INT 17: 7 slots
 * - INT 18: 9 slots
 */
export function calculateNWPSlots(intelligence: number): number {
  if (intelligence <= 8) return 0;
  if (intelligence <= 12) return 3;
  if (intelligence <= 14) return 4;
  if (intelligence <= 16) return 5;
  if (intelligence === 17) return 7;
  return 9; // 18+
}

/**
 * Check if a class can specialise (reach proficiency level 2+).
 * AD&D 2E PHB: Only single-class Fighters can specialise.
 * Paladins and Rangers can use "Weapon Expertise" (PO:C&T), not full specialization.
 */
export function canSpecialise(className: CharacterClass): boolean {
  return className === 'fighter';
}

/**
 * Get the level at which a new weapon proficiency slot is gained.
 * Returns the level numbers where slots are gained (excluding level 1).
 */
export function getWeaponProfSlotGains(className: CharacterClass): number[] {
  const gains: number[] = [];
  let lastGainLevel = 1;
  for (let lvl = 2; lvl <= 18; lvl++) {
    if (calculateWeaponProfSlots(className, lvl) > calculateWeaponProfSlots(className, lvl - 1)) {
      gains.push(lvl);
    }
  }
  return gains;
}

export function getSpellLevelRequirement(className: CharacterClass): number {
  switch (className) {
    case 'paladin': return 9;
    case 'ranger': return 8;
    case 'bard': return 2;
    case 'druid': return 2;
    default: return 1; // mage, priest cast from level 1
  }
}

export function canMemorizeSpell(
  spells: { is_memorized: number; spell_type: string; level: number }[],
  spellType: 'wizard' | 'priest' | 'druid',
  spellLevel: number,
  maxSlots: number[]
): boolean {
  const counts = countMemorizedSpells(spells, spellType);
  const lvlIdx = spellLevel - 1;
  const current = counts[lvlIdx] || 0;
  const max = maxSlots[lvlIdx] || 0;
  return current < max;
}

// ============================================================
// TULAJDONSÁG GENERÁLÁSI MÓDSZEREK (AD&D 2E PHB / PO)
// ============================================================

/**
 * Egy kockadobás eredménye: a dobott értékek és hogy melyiket dobtuk el.
 */
export interface DieRollResult {
  rolls: number[];      // az egyes kockák eredményei
  dropped: number[];    // az eldobott kocka értéke(i)
  total: number;        // végeredmény (összeg az eldobás után)
}

/**
 * Hat tulajdonság dobási eredménye.
 */
export interface StatRollSet {
  strength: DieRollResult;
  intelligence: DieRollResult;
  wisdom: DieRollResult;
  dexterity: DieRollResult;
  constitution: DieRollResult;
  charisma: DieRollResult;
}

/**
 * Generálási módszer leírása.
 */
export interface GenerationMethod {
  id: string;
  name: string;
  shortDesc: string;
  fullDesc: string;
  book: string;
  style: string;        // pl. "hardcore", "klasszikus", "heroic", "high power"
  official: boolean;
  strength: string;     // milyen karaktereket ad
  diceCount: number;    // hány kocka egy dobáshoz
  dropLowest: boolean;  // eldobjuk a legkisebbet?
  totalRolls: number;   // hány dobásból áll egy sorozat
  keepBest: number;     // hányat tartunk meg (0 = mindet)
  inOrder: boolean;     // sorrendben kell elosztani?
  setsCount: number;    // hány teljes sorozatot dobunk
}

export const GENERATION_METHODS: GenerationMethod[] = [
  {
    id: 'method_i',
    name: 'I. módszer — Standard',
    shortDesc: '4d6, legkisebb eldobása, 6x, szabad kiosztás',
    fullDesc: 'A PHB elsődleges módszere. Dobj 4d6-ot, dobd el a legkisebbet, és add össze a maradék hármat! Ismételd meg hatszor. A hat értéket szabadon oszthatod el a hat tulajdonság között. Ez a legnépszerűbb és legkiegyensúlyozottabb módszer, erős, de nem túlzó karaktereket ad.',
    book: 'Player\'s Handbook (1989), 1. fejezet',
    style: 'Klasszikus — a legtöbb kampányban ezt használják',
    official: true,
    strength: '🏆 Átlag feletti hősök (átlag ~12.5/tulajdonság)',
    diceCount: 4,
    dropLowest: true,
    totalRolls: 6,
    keepBest: 0,
    inOrder: false,
    setsCount: 1,
  },
  {
    id: 'method_ii',
    name: 'II. módszer — Bőséges',
    shortDesc: '3d6, 12x, legjobb 6, szabad kiosztás',
    fullDesc: 'Dobj 3d6-ot tizenkétszer! A hat legjobb eredményt tartsd meg, a többit dobd el. A megmaradt értékeket szabadon oszthatod el. Ez a módszer nagyobb esélyt ad a magas értékekre, de némi szerencse is kell hozzá.',
    book: 'Player\'s Handbook (1989), 1. fejezet',
    style: 'Megbocsátó — kevésbé random, több kontroll',
    official: true,
    strength: '🏆 Erős karakterek (átlag ~11.5/tulajdonság, de nagyobb a csúcs)',
    diceCount: 3,
    dropLowest: false,
    totalRolls: 12,
    keepBest: 6,
    inOrder: false,
    setsCount: 1,
  },
  {
    id: 'method_iii',
    name: 'III. módszer — Klasszikus',
    shortDesc: '3d6, sorrendben, 6x, nincs áthelyezés',
    fullDesc: 'A legrégebbi és legkeményebb módszer, az eredeti D&D-ből. Dobj 3d6-ot minden tulajdonságra SORRENDBEN (STR, INT, WIS, DEX, CON, CHA). Amit dobtál, az lesz — nem lehet áthelyezni! Ez a leginkább „szerepjáték-központú" módszer, ahol a karakter gyengeségeiből is történetet kell kovácsolni.',
    book: 'Player\'s Handbook (1989), 1. fejezet (eredeti D&D örökség)',
    style: 'Hardcore — a sors kegyelmére bízva, true old-school',
    official: true,
    strength: '😱 Gyenge–átlagos karakterek (átlag ~10.5/tulajdonság, nagy szórás)',
    diceCount: 3,
    dropLowest: false,
    totalRolls: 6,
    keepBest: 0,
    inOrder: true,
    setsCount: 1,
  },
  {
    id: 'method_iv',
    name: 'IV. módszer — Válogatós',
    shortDesc: '3d6, 12 sorozat, válaszd a legjobbat',
    fullDesc: 'Dobj 3d6-ot hatszor (egy teljes tulajdonságsort), majd ismételd meg még 11-szer! A tizenkét sorozat közül válaszd ki a legjobbnak ítéltet. Ez az egyik legerősebb módszer, mert rengeteg opciód van, de sok dobást igényel.',
    book: 'Player\'s Handbook (1989), 1. fejezet',
    style: 'Taktikus — sok lehetőség, a játékos dönt',
    official: true,
    strength: '🏆🏆 Eres karakterek (átlag ~10.5/sorozat, de válogathatsz!)',
    diceCount: 3,
    dropLowest: false,
    totalRolls: 6,
    keepBest: 0,
    inOrder: false,
    setsCount: 12,
  },
  {
    id: 'method_v',
    name: 'V. módszer — Szuperhős',
    shortDesc: '4d6 legkisebb eldobása, 12x, legjobb 6',
    fullDesc: 'A legerősebb PHB módszer. Dobj 4d6-ot, dobd el a legkisebbet, és ismételd meg tizenkétszer! A tizenkét eredményből a hat legjobbat tartsd meg. Ez a módszer kifejezetten magas szintű, „epic" kampányokhoz készült, ahol a karakterek eleve erősebbek az átlagnál.',
    book: 'Player\'s Handbook (1989), 1. fejezet',
    style: 'High Power — túlhajtott hősök, epikus kampány',
    official: true,
    strength: '🏆🏆🏆 Nagyon erős karakterek (átlag ~13.5/tulajdonság)',
    diceCount: 4,
    dropLowest: true,
    totalRolls: 12,
    keepBest: 6,
    inOrder: false,
    setsCount: 1,
  },
  {
    id: 'point_buy',
    name: 'Pontvásárlás (Player\'s Option)',
    shortDesc: '75–85 pont szabad elosztása',
    fullDesc: 'A Player\'s Option: Skills & Powers opcionális rendszere. A játékos kap egy pontkészletet (75/80/85 pont), amit szabadon oszthat el a hat tulajdonság között. Minden tulajdonság 3 és 18 között lehet, 1 pont = 1 tulajdonságpont. Ez a legkiegyensúlyozottabb módszer: a játékos pontosan olyan karaktert építhet, amilyet szeretne, de nincs lehetőség a szerencsére hagyatkozni.',
    book: 'Player\'s Option: Skills & Powers (1995)',
    style: 'Tervező — teljes kontroll, nincs random faktor',
    official: true,
    strength: '🎯 Pontosan olyan karakter, amilyet szeretnél',
    diceCount: 0,
    dropLowest: false,
    totalRolls: 0,
    keepBest: 0,
    inOrder: false,
    setsCount: 1,
  },
];

/**
 * Dobj adott mennyiségű kockát, opcionálisan eldobva a legkisebb(ek)et.
 */
export function rollDicePool(count: number, dropLowest: boolean): DieRollResult {
  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(Math.floor(Math.random() * 6) + 1);
  }
  let dropped: number[] = [];
  if (dropLowest && rolls.length >= 2) {
    const min = Math.min(...rolls);
    // only drop one instance of the minimum
    const idx = rolls.indexOf(min);
    dropped = [rolls[idx]];
    const remaining = [...rolls];
    remaining.splice(idx, 1);
    const total = remaining.reduce((a, b) => a + b, 0);
    return { rolls, dropped, total };
  }
  const total = rolls.reduce((a, b) => a + b, 0);
  return { rolls, dropped, total };
}

/**
 * Generálj egy teljes tulajdonságsort a megadott módszer szerint.
 */
export function generateStats(method: GenerationMethod): { statSet: StatRollSet; allResults: DieRollResult[]; sets: StatRollSet[] } {
  if (method.id === 'point_buy') {
    // Point buy: minden érték alapból 8, a felhasználó növeli/csökkenti
    const baseRoll = (v: number): DieRollResult => ({ rolls: [v], dropped: [], total: v });
    const emptyStat: StatRollSet = {
      strength: baseRoll(8), intelligence: baseRoll(8), wisdom: baseRoll(8),
      dexterity: baseRoll(8), constitution: baseRoll(8), charisma: baseRoll(8),
    };
    return { statSet: emptyStat, allResults: [], sets: [emptyStat] };
  }

  const allResults: DieRollResult[] = [];
  const statKeys: (keyof StatRollSet)[] = ['strength', 'intelligence', 'wisdom', 'dexterity', 'constitution', 'charisma'];
  const sets: StatRollSet[] = [];

  // Method IV: 12 sets
  if (method.setsCount > 1) {
    for (let s = 0; s < method.setsCount; s++) {
      const set = {} as StatRollSet;
      for (let i = 0; i < method.totalRolls; i++) {
        const result = rollDicePool(method.diceCount, method.dropLowest);
        allResults.push(result);
        set[statKeys[i]] = result;
      }
      sets.push(set);
    }
    // Visszaadjuk az összes sorozatot, a UI választja ki a legjobbat
    return { statSet: sets[0], allResults, sets };
  }

  // Standard: dobj N értéket, tartsd meg a legjobb K-t (ha keepBest > 0)
  const rawResults: DieRollResult[] = [];
  for (let i = 0; i < method.totalRolls; i++) {
    const result = rollDicePool(method.diceCount, method.dropLowest);
    rawResults.push(result);
    allResults.push(result);
  }

  // Ha kell, tartsuk meg a legjobbakat
  let finalResults: DieRollResult[];
  if (method.keepBest > 0) {
    const sorted = [...rawResults].sort((a, b) => b.total - a.total);
    finalResults = sorted.slice(0, method.keepBest);
  } else {
    finalResults = rawResults;
  }

  // Ha sorrendben kell: STR, INT, WIS, DEX, CON, CHA
  if (method.inOrder) {
    const statSet = {} as StatRollSet;
    for (let i = 0; i < Math.min(finalResults.length, 6); i++) {
      statSet[statKeys[i]] = finalResults[i];
    }
    // Ha nincs elég, töltsük fel alapértékkel
    for (let i = finalResults.length; i < 6; i++) {
      const baseRoll = { rolls: [8], dropped: [], total: 8 };
      statSet[statKeys[i]] = baseRoll;
      allResults.push(baseRoll);
    }
    return { statSet, allResults, sets: [] };
  }

  // Szabad kiosztás: a legjobb értékeket adjuk a felhasználónak
  const statSet = {} as StatRollSet;
  const sorted = [...finalResults].sort((a, b) => b.total - a.total);
  // Just assign descending to fixed stats for now — user drags to reorder
  for (let i = 0; i < Math.min(sorted.length, 6); i++) {
    statSet[statKeys[i]] = sorted[i];
  }
  // Fill missing
  for (let i = sorted.length; i < 6; i++) {
    statSet[statKeys[i]] = { rolls: [], dropped: [], total: 8 };
  }

  return { statSet, allResults, sets: [] };
}

/**
 * Dobj Exceptional Strength értéket (d100).
 */
export function rollExceptionalStrength(): { roll: number; label: string } {
  const roll = Math.floor(Math.random() * 100) + 1; // 1-100
  let label: string;
  if (roll >= 1 && roll <= 50) label = '01–50';
  else if (roll <= 75) label = '51–75';
  else if (roll <= 90) label = '76–90';
  else if (roll <= 99) label = '91–99';
  else label = '00';
  return { roll, label };
}

/**
 * Milyen kasztok javasoltak a tulajdonságok alapján?
 */
export function getRecommendedClasses(stats: { strength: number; dexterity: number; constitution: number; intelligence: number; wisdom: number; charisma: number }): { className: string; reason: string; priority: number }[] {
  const recommendations: { className: string; reason: string; priority: number }[] = [];

  // Fighter: STR 9+
  if (stats.strength >= 9) {
    recommendations.push({ className: 'fighter', reason: `Erő ${stats.strength}`, priority: stats.strength });
  }
  // Mage: INT 9+
  if (stats.intelligence >= 9) {
    recommendations.push({ className: 'mage', reason: `INT ${stats.intelligence}`, priority: stats.intelligence });
  }
  // Priest: WIS 9+
  if (stats.wisdom >= 9) {
    recommendations.push({ className: 'priest', reason: `Bölcs ${stats.wisdom}`, priority: stats.wisdom });
  }
  // Rogue: DEX 9+
  if (stats.dexterity >= 9) {
    recommendations.push({ className: 'rogue', reason: `DEX ${stats.dexterity}`, priority: stats.dexterity });
  }
  // Paladin: STR 12+, CON 9+, WIS 13+, CHA 17+
  if (stats.strength >= 12 && stats.constitution >= 9 && stats.wisdom >= 13 && stats.charisma >= 17) {
    recommendations.push({ className: 'paladin', reason: 'STR 12+ CON 9+ BÖLCS 13+ KAR 17+', priority: 100 });
  }
  // Ranger: STR 13+, DEX 13+, CON 14+, WIS 14+
  if (stats.strength >= 13 && stats.dexterity >= 13 && stats.constitution >= 14 && stats.wisdom >= 14) {
    recommendations.push({ className: 'ranger', reason: 'STR 13+ DEX 13+ CON 14+ BÖLCS 14+', priority: 99 });
  }
  // Bard: STR 15+, DEX 12+, INT 13+, CHA 15+
  if (stats.strength >= 15 && stats.dexterity >= 12 && stats.intelligence >= 13 && stats.charisma >= 15) {
    recommendations.push({ className: 'bard', reason: 'STR 15+ DEX 12+ INT 13+ KAR 15+', priority: 98 });
  }
  // Druid: WIS 12+, CHA 15+
  if (stats.wisdom >= 12 && stats.charisma >= 15) {
    recommendations.push({ className: 'druid', reason: `BÖLCS ${stats.wisdom} KAR ${stats.charisma}`, priority: stats.wisdom + stats.charisma });
  }

  return recommendations.sort((a, b) => b.priority - a.priority).slice(0, 5);
}

// ============================================================
// CSAVARGÓ / TOLVAJ KÉPESSÉGEK (AD&D 2E PHB)
// ============================================================

/**
 * Thief skill identifiers.
 */
export type ThiefSkillId = 'pp' | 'ol' | 'frt' | 'ms' | 'hs' | 'dn' | 'cw' | 'rl';

/**
 * Thief skill definition.
 */
export interface ThiefSkillDef {
  id: ThiefSkillId;
  name: string;
  shortName: string;
  description: string;
  hasDexMod: boolean; // DEX reaction adjustment applies
}

/**
 * All 8 AD&D 2E thief skills with Hungarian names.
 */
export const THIEF_SKILLS: ThiefSkillDef[] = [
  { id: 'pp', name: 'Zsebmetszés', shortName: 'PP', description: 'Pénztárca, apró tárgyak elvétele észrevétlenül.', hasDexMod: true },
  { id: 'ol', name: 'Zárnyitás', shortName: 'OL', description: 'Zárak és lakatok kinyitása szerszámokkal.', hasDexMod: true },
  { id: 'frt', name: 'Csapdakeresés/Eltávolítás', shortName: 'F/RT', description: 'Csapdák felkutatása és hatástalanítása.', hasDexMod: true },
  { id: 'ms', name: 'Lopakodás', shortName: 'MS', description: 'Hangtalan mozgás észrevétlenül.', hasDexMod: false },
  { id: 'hs', name: 'Rejtőzés', shortName: 'HS', description: 'Árnyékban és sötétben való elrejtőzés.', hasDexMod: false },
  { id: 'dn', name: 'Zajérzékelés', shortName: 'DN', description: 'Halk hangok és neszek érzékelése.', hasDexMod: false },
  { id: 'cw', name: 'Mászás', shortName: 'CW', description: 'Falak és meredek felületek megmászása.', hasDexMod: false },
  { id: 'rl', name: 'Nyelvismeret', shortName: 'RL', description: 'Idegen írott nyelvek megértése.', hasDexMod: false },
];

/**
 * Rogue (Tolvaj/Csavargó) thief skill base percentages by level.
 * Index 0 = level 1, index 9 = level 10. Order: PP, OL, F/RT, MS, HS, DN, CW, RL.
 * Forrás: AD&D 2E Player's Handbook Table 26 — Thief Skill Base Scores
 */
export const ROGUE_THIEF_SKILLS_TABLE: number[][] = [
  // Lvl  PP  OL  F/RT MS  HS  DN  CW   RL
  [      30, 25, 20,  20, 10, 15, 85,  0  ], // 1
  [      35, 29, 25,  25, 15, 20, 88,  0  ], // 2
  [      40, 33, 30,  30, 20, 25, 91,  5  ], // 3
  [      45, 37, 35,  35, 25, 30, 94,  10 ], // 4
  [      50, 41, 40,  40, 30, 35, 97,  15 ], // 5
  [      55, 45, 45,  45, 35, 40, 100, 20 ], // 6
  [      62, 50, 50,  50, 40, 45, 100, 25 ], // 7
  [      69, 55, 55,  55, 45, 50, 100, 30 ], // 8
  [      76, 60, 60,  60, 50, 55, 100, 35 ], // 9
  [      83, 65, 65,  65, 55, 60, 100, 40 ], // 10
];

/**
 * Bard thief skill base percentages by level.
 * Index 0 = level 1, index 9 = level 10. Order: PP, OL, F/RT, MS, HS, DN, CW, RL.
 * Bárdok lassabban fejlődnek a tolvajképességekben.
 */
export const BARD_THIEF_SKILLS_TABLE: number[][] = [
  // Lvl PP  OL  F/RT MS  HS  DN  CW  RL
  [      15, 10, 5,   10, 5,  10, 50, 0  ], // 1
  [      20, 14, 10,  15, 10, 15, 55, 0  ], // 2
  [      25, 18, 15,  20, 15, 20, 60, 0  ], // 3
  [      30, 22, 20,  25, 20, 25, 65, 0  ], // 4
  [      35, 26, 25,  30, 25, 30, 70, 0  ], // 5
  [      40, 30, 30,  35, 30, 35, 75, 0  ], // 6
  [      45, 34, 35,  40, 35, 40, 80, 5  ], // 7
  [      50, 38, 40,  45, 40, 45, 85, 10 ], // 8
  [      55, 42, 45,  50, 45, 50, 90, 15 ], // 9
  [      60, 46, 50,  55, 50, 55, 95, 20 ], // 10
];

/**
 * Race modifiers for thief skills.
 * Order: PP, OL, F/RT, MS, HS, DN, CW, RL.
 * Forrás: AD&D 2E Player's Handbook
 */
export const RACE_THIEF_MODIFIERS: Record<Race, number[]> = {
  ember:    [0,   0,  0,  0,  0,  0,  0,   0],
  elf:      [-5,  0,  0,  5,  5,  0,  0,   0],
  felelf:   [10,  0,  0,  0,  0,  10, 0,   0],
  torpe:    [0,   0,  1,  0,  0,  1,  0,   0],
  gnom:     [-5,  1,  5,  0,  0,  5,  0,   0],
  felork:   [-5, -10, 0,  0,  0,  0,  10,  0],
  halfling: [10,  5,  5,  5,  5,  5,  0,   0],
};

/**
 * Get base thief skill percentage for a given class, level, and skill index.
 * Extends beyond level 10 using PHB point distribution model.
 */
export function getThiefSkillBase(className: CharacterClass, level: number, skillIdx: number): number {
  const isRogue = className === 'rogue' || className === 'bard';
  if (!isRogue) return 0;

  const table = className === 'rogue' ? ROGUE_THIEF_SKILLS_TABLE : BARD_THIEF_SKILLS_TABLE;
  const idx = Math.min(level - 1, table.length - 1);
  return table[idx][skillIdx];
}

/**
 * Calculate how many thief skill points a character earns at a given level.
 * Rogue: 60 for levels 1-4, 30 for 5-8, 15 for 9+.
 * Bard: 15 per level always.
 * At level 1, points are already allocated into the base table values.
 * So level 1 returns 0 (points earned = points we can distribute beyond the table).
 */
export function getThiefPointsPerLevel(className: CharacterClass, level: number): number {
  if (className === 'rogue') {
    if (level <= 1) return 0; // Base table covers level 1
    if (level <= 4) return 60;
    if (level <= 8) return 30;
    return 15;
  }
  if (className === 'bard') {
    if (level <= 1) return 0;
    return 15;
  }
  return 0;
}

/**
 * Get total thief skill points earned up to a given level (excluding level 1 base).
 */
export function getThiefTotalPoints(className: CharacterClass, level: number): number {
  let total = 0;
  for (let lvl = 2; lvl <= level; lvl++) {
    total += getThiefPointsPerLevel(className, lvl);
  }
  return total;
}

/**
 * Calculate the effective thief skill percentage for a character,
 * including class base, race modifiers, DEX adjustments, and allocated points.
 */
export interface ThiefSkillBreakdown {
  id: ThiefSkillId;
  name: string;
  shortName: string;
  description: string;
  base: number;
  allocatedPoints: number;
  raceMod: number;
  dexMod: number;
  armorPenalty: number;
  total: number;
  modifiers: { label: string; value: number }[];
}

/**
 * Armor penalties for thief skills by armor ID.
 * AD&D 2E: thieves in leather/no armor have no penalty.
 * Studded leather and above impose penalties.
 */
export function getThiefArmorPenalty(equipment: { name: string; is_equipped: number; item_type: string }[]): number {
  const equippedArmor = equipment.filter(e => e.is_equipped && e.item_type === 'armor');
  let penalty = 0;
  for (const a of equippedArmor) {
    const armorData = ARMORS.find(ar => ar.name === a.name);
    if (!armorData || armorData.id === 'shield') continue;
    // Thieves can wear leather without penalty
    if (armorData.id === 'leather' || armorData.id === 'padded') continue;
    // Studded leather and above: -10 penalty per skill
    penalty += 10;
  }
  return penalty;
}

/**
 * Calculate all thief skill breakdowns for a character, including allocated points.
 * @param allocatedPoints Optional record of skill ID → allocated points (from character data)
 */
export function calculateThiefSkills(
  className: CharacterClass,
  level: number,
  race: Race,
  dexterity: number,
  equipment: { name: string; is_equipped: number; item_type: string }[],
  allocatedPoints?: Record<string, number>
): ThiefSkillBreakdown[] {
  const isThiefClass = className === 'rogue' || className === 'bard';
  if (!isThiefClass) return THIEF_SKILLS.map(s => ({
    id: s.id,
    name: s.name,
    shortName: s.shortName,
    description: s.description,
    base: 0,
    allocatedPoints: 0,
    raceMod: 0,
    dexMod: 0,
    armorPenalty: 0,
    total: 0,
    modifiers: [{ label: 'Nem tolvaj kaszt', value: 0 }],
  }));

  const raceMods = RACE_THIEF_MODIFIERS[race] || RACE_THIEF_MODIFIERS.ember;
  const dexMods = calculateDexterityModifiers(dexterity);
  const armorPenalty = getThiefArmorPenalty(equipment);

  return THIEF_SKILLS.map((skill, i) => {
    const base = getThiefSkillBase(className, level, i);
    const raceMod = raceMods[i];
    const dexMod = skill.hasDexMod ? dexMods.reactionAdjustment : 0;
    const allocated = allocatedPoints?.[skill.id] ?? 0;
    const total = Math.max(0, Math.min(100, base + allocated + raceMod + dexMod - armorPenalty));

    const modifiers: { label: string; value: number }[] = [];
    modifiers.push({ label: 'Alap', value: base });
    if (allocated > 0) {
      modifiers.push({ label: 'Elosztott pontok', value: allocated });
    }
    if (raceMod !== 0) {
      modifiers.push({ label: `Faj (${RACE_NAMES[race]})`, value: raceMod });
    }
    if (dexMod !== 0) {
      modifiers.push({ label: 'Ügyesség (DEX)', value: dexMod });
    }
    if (armorPenalty > 0) {
      modifiers.push({ label: 'Páncélbüntetés', value: -armorPenalty });
    }

    return {
      id: skill.id,
      name: skill.name,
      shortName: skill.shortName,
      description: skill.description,
      base,
      allocatedPoints: allocated,
      raceMod,
      dexMod,
      armorPenalty,
      total,
      modifiers,
    };
  });
}

// ============================================================
// KASZT KÉPESSÉGEK (AD&D 2E PHB)
// ============================================================

export interface ClassAbility {
  level: number;
  name: string;
  description: string;
  type: 'passive' | 'active' | 'spellcasting' | 'combat';
}

/**
 * Kaszt-specifikus képességek, amelyek bizonyos szinteken oldódnak fel.
 * Forrás: AD&D 2E Player's Handbook
 */
export const CLASS_ABILITIES: Record<CharacterClass, ClassAbility[]> = {
  fighter: [
    { level: 1, name: 'Fegyver specializáció', description: 'A harcos kasztok specializálódhatnak egy fegyverben, +1 THAC0 és +2 sebzés bónuszért (opcionális szabály).', type: 'passive' },
    { level: 7, name: '3/2 támadás körönként', description: 'Minden második körben két támadás (egy teljes körben 1, a következőben 2).', type: 'combat' },
    { level: 13, name: '2 támadás körönként', description: 'Körönként két támadás végrehajtása közelharcban.', type: 'combat' },
  ],
  mage: [
    { level: 1, name: 'Varázskönyv', description: '1. szintű varázslatok tanulása és memorizálása. Maximum 1 varázslat/nap.', type: 'spellcasting' },
    { level: 1, name: 'Idézhető csalétek (Familiar)', description: 'A varázsló idézhet egy kis állatot (macska, bagoly, varjú stb.), aki segíti a varázslásban.', type: 'active' },
    { level: 3, name: '2. szintű varázslatok', description: '2. szintű varázslatok elérhetővé válnak. Maximum 2 varázslat/nap.', type: 'spellcasting' },
    { level: 5, name: '3. szintű varázslatok', description: '3. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 7, name: '4. szintű varázslatok', description: '4. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 9, name: '5. szintű varázslatok', description: '5. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 11, name: '6. szintű varázslatok', description: '6. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 12, name: '7. szintű varázslatok', description: '7. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 13, name: '8. szintű varázslatok', description: '8. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 14, name: '9. szintű varázslatok', description: '9. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
  ],
  priest: [
    { level: 1, name: 'Halott felélesztése (Turn Undead)', description: 'A pap elűzheti vagy megsemmisítheti az élőholtakat. Hatás erőssége a szinttől függ.', type: 'active' },
    { level: 1, name: '1. szintű varázslatok', description: '1. szintű varázslatok elérhetővé válnak. Maximum 1 varázslat/nap.', type: 'spellcasting' },
    { level: 3, name: '2. szintű varázslatok', description: '2. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 5, name: '3. szintű varázslatok', description: '3. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 7, name: '4. szintű varázslatok', description: '4. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 9, name: '5. szintű varázslatok', description: '5. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 11, name: '6. szintű varázslatok', description: '6. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 13, name: '7. szintű varázslatok', description: '7. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
  ],
  rogue: [
    { level: 1, name: 'Hátbatámadás (×2)', description: 'Rejtőzködésből végrehajtott támadás dupla sebzést okoz. +4 THAC0 bónusz.', type: 'combat' },
    { level: 4, name: 'Nyelvismeret', description: '80% eséllyel megért idegen nyelvek írott változatát.', type: 'passive' },
    { level: 5, name: 'Hátbatámadás (×3)', description: 'A hátbatámadás sebzés-szorzója háromszorosra nő.', type: 'combat' },
    { level: 9, name: 'Hátbatámadás (×4)', description: 'A hátbatámadás sebzés-szorzója négyszeresre nő.', type: 'combat' },
    { level: 13, name: 'Hátbatámadás (×5)', description: 'A hátbatámadás sebzés-szorzója ötszörösre nő.', type: 'combat' },
  ],
  paladin: [
    { level: 1, name: 'Gonosz érzékelése (Detect Evil)', description: 'A paladin akaratlagosan érzékeli a gonosz szándékú lényeket 60 láb távolságban.', type: 'active' },
    { level: 1, name: 'Kézrátétel (Lay on Hands)', description: 'Naponta egyszer a paladin szintenként 2 ÉP-t gyógyíthat kézrátétellel.', type: 'active' },
    { level: 1, name: 'Gonosz elleni védelem', description: 'A paladint 10 láb sugarú védelem veszi körül a gonosz lények ellen (+1 AC, +1 mentő).', type: 'passive' },
    { level: 3, name: 'Halott felélesztése', description: 'A paladin elűzheti az élőholtakat, mint egy 2 szinttel alacsonyabb pap.', type: 'active' },
    { level: 3, name: 'Betegség immunitás', description: 'A paladin immunissá válik minden természetes és varázslatos betegségre.', type: 'passive' },
    { level: 4, name: 'Szent hátas (Holy Mount)', description: 'A paladin idézhet egy szent hátast (ló), amely hűségesen szolgálja.', type: 'active' },
    { level: 6, name: 'Mentődobás bónusz +1', description: 'A paladin +1 bónuszt kap minden mentődobásra.', type: 'passive' },
    { level: 9, name: 'Papi varázslatok', description: '1. szintű papi varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 12, name: 'Mentődobás bónusz +2', description: 'A paladin +2 bónuszt kap minden mentődobásra.', type: 'passive' },
    { level: 15, name: 'Mentődobás bónusz +3', description: 'A paladin +3 bónuszt kap minden mentődobásra.', type: 'passive' },
  ],
  ranger: [
    { level: 1, name: 'Nyomkövetés', description: 'A vándor kiváló nyomkövető: vadállatok, emberek és más lények nyomait képes követni.', type: 'passive' },
    { level: 1, name: 'Óriás típusúak elleni sebzés', description: '+4 sebzés bónusz óriás típusú lények (óriások, ogrék, trollok stb.) ellen.', type: 'combat' },
    { level: 1, name: 'Osonás és Rejtőzés', description: '20% esély a hangtalan mozgásra és 15% esély a rejtőzködésre természetes környezetben.', type: 'passive' },
    { level: 4, name: 'Óriás sebzés +5', description: 'Az óriás típusúak elleni sebzés bónusz +5-re nő.', type: 'combat' },
    { level: 7, name: 'Óriás sebzés +6', description: 'Az óriás típusúak elleni sebzés bónusz +6-re nő.', type: 'combat' },
    { level: 8, name: 'Vándor varázslatok', description: '1. szintű papi varázslatok elérhetővé válnak (erősen specializált lista).', type: 'spellcasting' },
    { level: 10, name: 'Óriás sebzés +7', description: 'Az óriás típusúak elleni sebzés bónusz +7-re nő.', type: 'combat' },
  ],
  bard: [
    { level: 1, name: 'Zsebmetszés', description: 'A bárd tolvajképességekkel rendelkezik a zsebmetszés terén, egy fele szintű tolvaj szintjén.', type: 'passive' },
    { level: 2, name: 'Varázslatok', description: '1. szintű varázslói varázslatok elérhetővé válnak. A bárdok a varázsló varázslatlistájából merítenek.', type: 'spellcasting' },
    { level: 5, name: 'Bájos ének (Charm)', description: 'A bárd elbűvölhet egy hallgatóságot énekével vagy zenéjével. A hatás a közönség szintjétől függ.', type: 'active' },
    { level: 10, name: 'Legendák ismerete (Legend Lore)', description: 'A bárd 50% eséllyel felidézhet legendás tárgyakról vagy személyekről szóló történeteket.', type: 'passive' },
  ],
  druid: [
    { level: 1, name: 'Druida nyelv', description: 'A druidák saját titkos nyelvet beszélnek, amelyet más kasztok nem értenek.', type: 'passive' },
    { level: 1, name: 'Növény- és állatazonosítás', description: 'A druida automatikusan azonosítja a növényeket, állatokat és természetes anyagokat.', type: 'passive' },
    { level: 1, name: 'Lábnyom nélkül', description: 'A druida természetes környezetben nyom nélkül haladhat el.', type: 'passive' },
    { level: 2, name: '1. szintű druida varázslatok', description: '1. szintű varázslatok elérhetővé válnak.', type: 'spellcasting' },
    { level: 3, name: 'Erdei lények immunitás', description: 'A druida immunis az erdei lények bűbáj és bűvölés varázslataira.', type: 'passive' },
    { level: 7, name: 'Alakváltás (3x/nap)', description: 'A druida naponta háromszor állati formát ölthet (madár, hüllő, emlős).', type: 'active' },
  ],
};

/**
 * Visszaadja az adott kaszt és szint számára elérhető képességeket.
 * Csak azokat a képességeket adja vissza, amelyek szintkövetelménye teljesül.
 */
export function getClassAbilities(className: CharacterClass, level: number): ClassAbility[] {
  const abilities = CLASS_ABILITIES[className];
  if (!abilities) return [];
  return abilities.filter(a => level >= a.level);
}

/**
 * Visszaadja azokat a képességeket, amelyeket a karakter az adott szintlépéskor kapott.
 * (Pontosan a newLevel szinten oldódnak fel, nem korábban.)
 */
export function getNewAbilitiesForLevel(className: CharacterClass, newLevel: number): ClassAbility[] {
  const abilities = CLASS_ABILITIES[className];
  if (!abilities) return [];
  return abilities.filter(a => a.level === newLevel);
}

// ============================================================
// SPELL DATABASE
// ============================================================

import { CLIENT_DRUID_SPELLS } from '../data/druid_spells';
import { CLIENT_WIZARD_SPELLS } from '../data/wizard_spells';

export interface SpellEntry {
  id: string;
  name: string;
  type: 'wizard' | 'priest' | 'druid';
  level: number;
  school: string;
  components: string;
  castingTime: string;
  range: string;
  duration: string;
  description: string;
}

export const SPELLS_DATABASE: SpellEntry[] = [
  // Wizard Level 1
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 1),
  // Wizard Level 2
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 2),
  // Wizard Level 3
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 3),
  // Wizard Level 4
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 4),
  // Wizard Level 5
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 5),
  // Wizard Level 6
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 6),
  // Wizard Level 7
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 7),
  // Wizard Level 8
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 8),
  // Wizard Level 9
  ...CLIENT_WIZARD_SPELLS.filter(s => s.level === 9),
  // Priest Level 1
  { id: 'cure_light_wounds', name: 'Enyhe sebek gyógyítása', type: 'priest', level: 1, school: 'Nekromancia', components: 'V, S', castingTime: '5', range: 'Érintés', duration: 'Azonnali', description: '1d8+1 sebzés gyógyítása.' },
  { id: 'detect_evil', name: 'Gonoszérzékelés', type: 'priest', level: 1, school: 'Jóslás', components: 'V, S', castingTime: '1', range: '0', duration: '10 perc/szint', description: 'Érzékeli gonosz lényeket/tárgyakat.' },
  // Priest Level 2
  { id: 'cure_serious_wounds', name: 'Súlyos sebek gyógyítása', type: 'priest', level: 2, school: 'Nekromancia', components: 'V, S', castingTime: '5', range: 'Érintés', duration: 'Azonnali', description: '2d8+2 sebzés gyógyítása.' },
  // Priest Level 3
  { id: 'cure_critical_wounds', name: 'Kritikus sebek gyógyítása', type: 'priest', level: 3, school: 'Nekromancia', components: 'V, S', castingTime: '5', range: 'Érintés', duration: 'Azonnali', description: '3d8+3 sebzés gyógyítása.' },

  // Druid Level 1
  ...CLIENT_DRUID_SPELLS.filter(s => s.level === 1),
  // Druid Level 2
  ...CLIENT_DRUID_SPELLS.filter(s => s.level === 2),
  // Druid Level 3
  ...CLIENT_DRUID_SPELLS.filter(s => s.level === 3),
  // Druid Level 4
  ...CLIENT_DRUID_SPELLS.filter(s => s.level === 4),
  // Druid Level 5
  ...CLIENT_DRUID_SPELLS.filter(s => s.level === 5),
];
