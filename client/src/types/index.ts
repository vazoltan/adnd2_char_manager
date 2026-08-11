// ============================================================
// AD&D 2E CHARACTER TYPES
// ============================================================

export type Race = 'ember' | 'elf' | 'felelf' | 'torpe' | 'gnom' | 'felork' | 'halfling';

export type CharacterClass =
  | 'fighter' | 'mage' | 'priest' | 'rogue'
  | 'paladin' | 'ranger' | 'bard' | 'druid';

export type Alignment =
  | 'lawful_good' | 'neutral_good' | 'chaotic_good'
  | 'lawful_neutral' | 'true_neutral' | 'chaotic_neutral'
  | 'lawful_evil' | 'neutral_evil' | 'chaotic_evil';

export interface Character {
  id: string;
  user_id?: string;
  name: string;
  race: Race;
  class_name: CharacterClass;
  sub_class?: string;
  kit?: string;
  gender?: string;
  age?: number;
  height?: string;
  weight?: number;
  alignment?: Alignment;
  origin?: string;
  backstory?: string;
  experience_points: number;
  level: number;
  hit_points: number;
  current_hit_points: number;
  max_hit_points: number;
  strength: number;
  strength_exceptional?: number;
  intelligence: number;
  wisdom: number;
  dexterity: number;
  constitution: number;
  charisma: number;
  thac0: number;
  armor_class: number;
  initiative: number;
  movement: number;
  gold: number;
  silver: number;
  copper: number;
  gemstones: number;
  wizard_spell_slots?: string;
  priest_spell_slots?: string;
  weapon_slots: number;
  non_weapon_slots: number;
  created_at: string;
  updated_at: string;
  is_active: number;
  // JSON-encoded fields from server
  favorite_weapons?: string;
  thief_skill_points?: string;
  _hp_source?: string;
  // Relations
  proficiencies?: Proficiency[];
  equipment?: Equipment[];
  spells?: Spell[];
  combatLog?: CombatLogEntry[];
  savingThrows?: SavingThrows;
}

export interface Proficiency {
  id: string;
  character_id: string;
  name: string;
  type: 'weapon' | 'non_weapon';
  proficiency_level: number;
  ability?: string;
  modifiers?: string;
}

export interface Equipment {
  id: string;
  character_id: string;
  item_type: string;
  name: string;
  weight: number;
  quantity: number;
  value: number;
  damage_s_m?: string;
  damage_l?: string;
  speed_factor?: number;
  armor_class_bonus: number;
  is_equipped: number;
  description?: string;
}

export interface Spell {
  id: string;
  character_id: string;
  spell_type: 'wizard' | 'priest' | 'druid';
  name: string;
  school?: string;
  level: number;
  components?: string;
  casting_time?: string;
  range?: string;
  duration?: string;
  area?: string;
  save?: string;
  description?: string;
  is_memorized: number;
  is_in_spellbook: number;
}

export interface CombatLogEntry {
  id: string;
  character_id: string;
  action_type: string;
  roll_type: string;
  natural_roll?: number;
  modifiers?: string;
  total?: number;
  damage?: number;
  target?: string;
  weapon_name?: string;
  result?: string;
  notes?: string;
  created_at: string;
}

export interface HpHistoryEntry {
  id: string;
  character_id: string;
  previous_hp: number;
  new_hp: number;
  max_hp: number;
  change: number;
  source: string;
  notes?: string;
  created_at: string;
}

export interface SavingThrows {
  id?: string;
  character_id?: string;
  paralyzation: number;
  rod_staff_wand: number;
  petrification: number;
  breath_weapon: number;
  spell: number;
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
  openDoors: number;
  bendBarsLiftGates: number;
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

export interface WeaponRange {
  short: number;  // short range in yards
  medium: number; // medium range in yards
  long: number;   // long range in yards (maximum)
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
  attacksPerRound?: string; // e.g. "1", "3/2", "2", "1/2"
  range?: WeaponRange;      // range in yards (missile weapons only)
}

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

// ============================================================
// UI STATE TYPES
// ============================================================

export type ThemeMode = 'dark' | 'light';

export interface AppState {
  theme: ThemeMode;
  currentCharacterId: string | null;
  characters: Character[];
  isLoading: boolean;
  error: string | null;
}
