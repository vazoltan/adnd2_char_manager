/**
 * Kit combat bonuses - server-side mirror of client kit data
 * Only the structured bonus data needed for combat calculations
 */

interface KitCombatBonuses {
  attackBonus?: number;
  damageBonus?: number;
  acBonus?: number;
}

const KIT_BONUSES: Record<string, Record<string, KitCombatBonuses>> = {
  fighter: {
    swashbuckler: { attackBonus: 1 },
    mercenary: { attackBonus: 1 },
    gladiator: { attackBonus: 1, damageBonus: 1 },
    berserker: { attackBonus: 2, damageBonus: 2, acBonus: -4 },
    peasant: {},
  },
  mage: {
    elementalist: {},
    witch: {},
    abjurer: { acBonus: -2 },
    conjurer: {},
    specialist_other: {},
  },
  priest: {
    war_priest: { attackBonus: 1 },
    scholar: {},
    healer: {},
    gadgeteer: {},
    patriarch: { damageBonus: 1 },
  },
  rogue: {
    assassin: { attackBonus: 2, damageBonus: 1 },
    acrobat: { acBonus: -1 },
    bounty_hunter: { attackBonus: 1 },
    charlatan: {},
    smuggler: {},
  },
  paladin: {
    cavalier: { attackBonus: 1, acBonus: -1 },
    inquisitor: { attackBonus: 2 },
    undeadhunter: { attackBonus: 2, damageBonus: 1 },
    chevalier: { attackBonus: 2, acBonus: -2 },
  },
  ranger: {
    beastmaster: { attackBonus: 1 },
    pathfinder: { attackBonus: 1 },
    guardian: { acBonus: -2 },
    farslayer: { attackBonus: 2 },
  },
  bard: {
    jester: { attackBonus: -1 },
    skald: { attackBonus: 1 },
    chanter: {},
    gallant: { attackBonus: 1 },
  },
  druid: {
    shapeshifter: { acBonus: -2 },
    guardian_druid: { acBonus: -2, attackBonus: 2 },
    totemist: { attackBonus: 1 },
    alpha: { damageBonus: 1 },
  },
};

export function getKitCombatBonuses(className: string, kitId: string): KitCombatBonuses {
  if (!kitId) return {};
  const classKits = KIT_BONUSES[className];
  if (!classKits) return {};
  return classKits[kitId] || {};
}
