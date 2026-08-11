/**
 * Combat helper functions for AD&D 2E (Server side)
 */

// Roll a single die with given sides
export function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

// Roll d20
export function rollD20(): number {
  return rollDie(20);
}

// Roll dice notation like "2d6+3"
export function rollDice(notation: string): number {
  const match = notation.match(/^(\d+)d(\d+)(?:([+-])(\d+))?$/i);
  if (!match) {
    const num = parseInt(notation);
    return isNaN(num) ? 0 : num;
  }
  const count = parseInt(match[1]);
  const sides = parseInt(match[2]);
  const sign = match[3] === '-' ? -1 : 1;
  const modifier = match[4] ? parseInt(match[4]) * sign : 0;
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += rollDie(sides);
  }
  return total + modifier;
}

// Combat modifiers calculation
export interface CombatModifier {
  name: string;
  value: number;
  source: string;
}

export interface CombatModifiersResult {
  totalModifier: number;
  modifiersList: CombatModifier[];
}

export function getCombatModifiers(character: any, weaponType?: 'melee' | 'missile'): CombatModifiersResult {
  const modifiers: CombatModifier[] = [];
  let totalModifier = 0;

  // Strength hit probability (mind közeli, mind lőfegyvernél)
  const strBonus = getStrHitBonus(character.strength, character.strength_exceptional);
  if (strBonus !== 0) {
    modifiers.push({ name: 'Erő támadás', value: strBonus, source: `STR ${character.strength}` });
    totalModifier += strBonus;
  }

  // Dexterity bonus CSAK lőfegyvereknél
  if (weaponType === 'missile') {
    const dexBonus = getDexMissileBonus(character.dexterity);
    if (dexBonus !== 0) {
      modifiers.push({ name: 'Ügyesség lövés', value: dexBonus, source: `DEX ${character.dexterity}` });
      totalModifier += dexBonus;
    }
  }

  return { totalModifier, modifiersList: modifiers };
}

function getStrHitBonus(str: number, strExc?: number): number {
  // PHB STR hit probability table
  if (str <= 0) return -5;
  if (str === 1) return -5;
  if (str === 2 || str === 3) return -3;
  if (str === 4 || str === 5) return -2;
  if (str === 6 || str === 7) return -1;
  if (str >= 8 && str <= 15) return 0;
  if (str === 16) return 0;
  if (str === 17) return 1;
  if (str === 18) {
    if (!strExc || strExc <= 50) return 1;
    if (strExc <= 75) return 2;
    if (strExc <= 90) return 2;
    if (strExc <= 99) return 2;
    return 3; // 18/00
  }
  return 0;
}

// STR damage adjustment (separate from hit bonus per PHB)
export function getStrDamageBonus(str: number, strExc?: number): number {
  // PHB STR sebzés-módosító tábla
  if (str <= 0) return -4;
  if (str === 1) return -4;
  if (str === 2) return -2;
  if (str === 3) return -1;
  if (str === 4 || str === 5) return -1;
  if (str >= 6 && str <= 15) return 0;
  if (str === 16) return 1;
  if (str === 17) return 1;
  if (str === 18) {
    if (!strExc) return 2;      // 18
    if (strExc <= 50) return 3; // 18/01-50
    if (strExc <= 75) return 3; // 18/51-75
    if (strExc <= 90) return 4; // 18/76-90
    if (strExc <= 99) return 5; // 18/91-99
    return 6;                   // 18/00
  }
  return 0;
}

function getDexMissileBonus(dex: number): number {
  // PHB DEX missile attack modifier table
  const clamped = Math.max(1, Math.min(18, dex));
  if (clamped <= 5) return -2;
  if (clamped >= 6 && clamped <= 8) return -1;
  if (clamped >= 9 && clamped <= 14) return 0;
  if (clamped === 15 || clamped === 16) return 1;
  if (clamped >= 17) return 2;
  return 0;
}
