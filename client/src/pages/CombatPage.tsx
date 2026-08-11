import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useCharacter } from '../hooks/useCharacter';
import { WEAPONS, CLASS_NAMES, RACE_NAMES, NON_WEAPON_PROFICIENCIES, WEAPON_PROF_BONUS, WEAPON_PROF_DAMAGE_BONUS, calculateDexterityModifiers, calculateStrengthModifiers, ARMORS, calculateAttacksPerRound, isHeavyArmor, capDexBonusForArmor, getHeavyArmorAttackPenalty, getRaceAbilityModifiers, getMasteryCritThreshold, getMasterySpeedFactorBonus, getMasteryDieUpgrade, getMasteryData, getWeaponProficiencyName, upgradeDamageDice, getRangeCategory, getRangeCategoryLabel, RANGE_MODIFIERS, THIEF_SKILLS, calculateThiefSkills, getThiefTotalPoints, type ThiefSkillBreakdown } from '../rules/adnd2e';
import { getKitsForClass, getKitCombatBonuses } from '../rules/kits';
import { useStore } from '../store/useStore';
import CharacterTabBar, { isSpellcaster } from '../components/CharacterTabBar';
import toast from 'react-hot-toast';
import type { CombatLogEntry, HpHistoryEntry } from '../types';

interface RollResult {
  naturalRoll: number;
  modifiers: { name: string; value: number }[];
  total: number;
  thac0: number;
  acHit: number;
  hitsAny: boolean;
  result: string;
  isCrit: boolean;
  isFumble: boolean;
}

interface DamageResult {
  baseDamage: number;
  critSecondRoll: number; // 0 if not crit, second dice roll if crit
  strBonus: number;
  kitDmgBonus: number;
  profBonus: number;
  profLevel: number;
  isCrit: boolean;
  totalDamage: number;
  dice: string;
}

export default function CombatPage() {
  const { id } = useParams<{ id: string }>();
  const { character, loading } = useCharacter(id);
  const setCachedCharacter = useStore((s) => s.setCachedCharacter);
  const [log, setLog] = useState<CombatLogEntry[]>([]);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [loadingCombat, setLoadingCombat] = useState(true);
  const [attackRoll, setAttackRoll] = useState<RollResult | null>(null);
  const [damageResult, setDamageResult] = useState<DamageResult | null>(null);
  const [selectedWeapon, setSelectedWeapon] = useState<string>('long_sword');
  const [rolling, setRolling] = useState(false);
  const [initiativeResult, setInitiativeResult] = useState<{
    d10: number;
    speedFactor: number;
    effectiveSpeedFactor: number;
    masterySpeedBonus: number;
    dexBonus: number;
    kitInitiativeBonus: number;
    armorMovementPenalty: number;
    effectiveKitArmorPenalty: number;
    total: number;
  } | null>(null);
  const [activeAbility, setActiveAbility] = useState(false);
  const [selectedArmorDetail, setSelectedArmorDetail] = useState<string | null>(null);
  const [editingHP, setEditingHP] = useState(false);
  const [editingXP, setEditingXP] = useState(false);
  const [hpValue, setHpValue] = useState(0);
  const [xpValue, setXpValue] = useState(0);
  const [hpHistory, setHpHistory] = useState<HpHistoryEntry[]>([]);
  const [showHpHistory, setShowHpHistory] = useState(false);
  const [loadingHpHistory, setLoadingHpHistory] = useState(false);
  const [favoriteWeapons, setFavoriteWeapons] = useState<string[]>([]);
  const [showSlotPicker, setShowSlotPicker] = useState<number | null>(null);
  const [slotPickerSearch, setSlotPickerSearch] = useState('');
  const [proficiencies, setProficiencies] = useState<any[]>([]);
  const [rangeDistance, setRangeDistance] = useState(30); // yards
  const [selectedNwp, setSelectedNwp] = useState('');
  const [nwpRollResult, setNwpRollResult] = useState<{
    label: string; roll: number; target: number; success: boolean;
    abilityLabel: string; abilityScore: number; checkMod: number;
    raceMod: number; raceLabel: string;
  } | null>(null);
  const [thiefSkills, setThiefSkills] = useState<ThiefSkillBreakdown[]>([]);
  const [thiefRollResult, setThiefRollResult] = useState<{
    skillName: string;
    roll: number;
    target: number;
    success: boolean;
    modifiers: { label: string; value: number }[];
  } | null>(null);
  const [thiefSkillPoints, setThiefSkillPoints] = useState<Record<string, number>>({});
  const [editingThiefSkills, setEditingThiefSkills] = useState(false);
  const [savingPoints, setSavingPoints] = useState(false);

  // Persist favorite weapons to server
  const persistFavorites = useCallback(async (favs: string[]) => {
    if (!id) return;
    try {
      await api.updateCharacter(id, { favorite_weapons: JSON.stringify(favs) });
    } catch { /* ignore - will retry on next change */ }
  }, [id]);

  const toggleFavorite = (weaponId: string) => {
    setFavoriteWeapons(prev => {
      const exists = prev.includes(weaponId);
      const next = exists ? prev.filter(w => w !== weaponId) : [...prev.slice(0, 2), weaponId];
      persistFavorites(next);
      return next;
    });
  };

  const addToSlot = (slot: number, weaponId: string) => {
    setFavoriteWeapons(prev => {
      const filtered = prev.filter(w => w !== weaponId);
      const next = [...filtered];
      while (next.length <= slot) next.push('');
      next[slot] = weaponId;
      persistFavorites(next);
      return next;
    });
    setShowSlotPicker(null);
    setSlotPickerSearch('');
  };

  const removeFromSlot = (slot: number) => {
    setFavoriteWeapons(prev => {
      const next = [...prev];
      next[slot] = '';
      // Clean up trailing empty strings
      while (next.length > 0 && next[next.length - 1] === '') next.pop();
      persistFavorites(next);
      return next;
    });
  };

  // Load secondary data (combat log, equipment, proficiencies) when character is cached/loaded
  useEffect(() => {
    if (!id || !character) return;
    
    setLoadingCombat(true);
    Promise.all([
      api.getCombatLog(id, 20),
      api.getEquipment(id),
      api.getProficiencies(id),
    ]).then(([logs, eq, profs]) => {
      setLog(logs);
      setEquipment(eq);
      setProficiencies(profs);
      setHpValue(character.current_hit_points);
      setXpValue(character.experience_points);
      // Load favorite weapons from server data
      try {
        if (character.favorite_weapons) {
          const parsed = JSON.parse(character.favorite_weapons);
          if (Array.isArray(parsed)) setFavoriteWeapons(parsed);
        }
      } catch { /* ignore malformed data */ }
      // Load thief skill points from server data
      try {
        if (character.thief_skill_points) {
          const parsed = JSON.parse(character.thief_skill_points);
          if (typeof parsed === 'object' && !Array.isArray(parsed)) {
            setThiefSkillPoints(parsed);
          }
        }
      } catch { /* ignore malformed data */ }
      // Load HP history
      api.getHpHistory(id, 50).then(setHpHistory).catch(() => {});
    }).catch(() => toast.error('Hiba az adatok betöltésekor'))
      .finally(() => setLoadingCombat(false));
  }, [id, character]);

  // Roll dice notation (e.g. '1d8', '2d6+3')
  const rollDice = (notation: string): number => {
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
      total += Math.floor(Math.random() * sides) + 1;
    }
    return total + modifier;
  };

  const handleAttack = async () => {
    if (!id || !character || rolling) return;
    setRolling(true);
    setAttackRoll(null);

    const weapon = WEAPONS.find((w) => w.id === selectedWeapon);
    const weaponType = weapon?.type || 'melee';

    // Locally calculate all modifiers
    const strMods = calculateStrengthModifiers(character.strength, character.strength_exceptional as number || undefined);
    const dexMods = calculateDexterityModifiers(character.dexterity);
    const kitBonuses = getKitCombatBonuses(character.class_name as any, character.kit || '');

    const modifiers: { name: string; value: number }[] = [];
    let totalModifier = 0;

    const strHitBonus = strMods.hitProbability;
    if (strHitBonus !== 0) {
      modifiers.push({ name: 'Erő támadás', value: strHitBonus });
      totalModifier += strHitBonus;
    }

    const dexMissileBonus = weaponType === 'missile' ? dexMods.missileAttackModifier : 0;
    if (dexMissileBonus !== 0) {
      modifiers.push({ name: 'Ügyesség lövés', value: dexMissileBonus });
      totalModifier += dexMissileBonus;
    }

    const kitAttackBonus = kitBonuses.attackBonus || 0;
    if (kitAttackBonus !== 0) {
      modifiers.push({ name: 'Kit bónusz', value: kitAttackBonus });
      totalModifier += kitAttackBonus;
    }

    if (heavyArmorAttackPenalty !== 0) {
      modifiers.push({ name: 'Nehéz páncél', value: heavyArmorAttackPenalty });
      totalModifier += heavyArmorAttackPenalty;
    }

    if (activeAbility && currentKit?.specialAbility?.attackBonus) {
      modifiers.push({ name: currentKit.specialAbility.name, value: currentKit.specialAbility.attackBonus });
      totalModifier += currentKit.specialAbility.attackBonus;
    }

    // Weapon proficiency specialization bonus
    const weaponName = getWeaponProficiencyName(weapon);
    const weaponProf = weaponName ? proficiencies.find((p: any) => p.type === 'weapon' && p.name === weaponName) : null;
    const profBonus = weaponProf ? WEAPON_PROF_BONUS[weaponProf.proficiency_level] || 0 : 0;
    if (profBonus !== 0) {
      modifiers.push({ name: `Fegyver képzettség (${weaponProf!.proficiency_level}. szint)`, value: profBonus });
      totalModifier += profBonus;
    }

    // Range modifier for missile weapons
    const isMissile = weaponType === 'missile';
    const isSpecialist = character.class_name === 'fighter' && weaponProf && weaponProf.proficiency_level >= 2;
    let rangeCategory: ReturnType<typeof getRangeCategory> = 'short';
    let rangeMod = 0;
    if (isMissile && weapon?.range) {
      rangeCategory = getRangeCategory(weapon.range, rangeDistance, isSpecialist, weapon.id);
      rangeMod = RANGE_MODIFIERS[rangeCategory];
      if (rangeMod !== 0) {
        modifiers.push({
          name: `Távolság (${getRangeCategoryLabel(rangeCategory)})`,
          value: rangeMod,
        });
        totalModifier += rangeMod;
      }
    }

    // Weapon proficiency level (for mastery effects)
    const profLevel = weaponProf?.proficiency_level || 1;

    const naturalRoll = Math.floor(Math.random() * 20) + 1;
    const total = naturalRoll + totalModifier;
    const thac0 = character.thac0 || 20;
    const masteryCritThreshold = getMasteryCritThreshold(profLevel);
    const isCrit = masteryCritThreshold ? naturalRoll >= masteryCritThreshold : naturalRoll === 20;
    const isFumble = naturalRoll === 1;
    const acHit = thac0 - total;
    const hitsAny = acHit <= 0;

    let result = '';
    if (isCrit) result = 'KRITIKUS TALÁLAT!';
    else if (isFumble) result = 'Természetes 1 - Elhibázás!';
    else if (hitsAny) result = `Találat! Üti a(z) ${acHit} AC-t vagy jobbat!`;
    else result = `Találat! Üti a(z) ${acHit} AC-t vagy rosszabbat!`;

    // Set state immediately for instant feedback
    setAttackRoll({ naturalRoll, modifiers, total, thac0, acHit, hitsAny, result, isCrit, isFumble });

    if (isCrit) toast.success('🎲 KRITIKUS TALÁLAT!');
    else if (isFumble) toast.error('🎲 Természetes 1!');

    // Log to server (async, doesn't block UI)
    try {
      await api.rollAttack(id, {
        weapon_id: selectedWeapon,
        weapon_name: weapon?.name || selectedWeapon,
        weapon_type: weaponType,
        heavy_armor_penalty: heavyArmorAttackPenalty,
        range_category: rangeCategory,
        range_distance: rangeDistance,
        // A kliens dobott — küldjük el a szervernek, hogy a közös napló ugyanazt mutassa
        natural_roll: naturalRoll,
        total,
        result,
        modifiers,
      });
      const logs = await api.getCombatLog(id, 20);
      setLog(logs);
    } catch { /* result already visible locally */ }

    setRolling(false);
  };

  const handleDamage = async () => {
    if (!id || !character || rolling) return;
    setRolling(true);
    setDamageResult(null);

    const weapon = WEAPONS.find((w) => w.id === selectedWeapon);
    const dice = weapon?.damageSM || '1d8';

    // Locally calculate damage
    const isCrit = attackRoll?.isCrit ?? false;
    // const firstRoll & effectiveDice are now computed below after mastery die upgrade
    const strMods = calculateStrengthModifiers(character.strength, character.strength_exceptional as number || undefined);
    const strDmgBonus = strMods.damageAdjustment;
    const kitBonuses = getKitCombatBonuses(character.class_name as any, character.kit || '');
    const kitDmgBonus = kitBonuses.damageBonus || 0;
    const activeDmgBonus = activeAbility && currentKit?.specialAbility ? currentKit.specialAbility.damageBonus : 0;
    // Weapon proficiency specialization bonus
    const weaponName = getWeaponProficiencyName(weapon);
    const weaponProf = weaponName ? proficiencies.find((p: any) => p.type === 'weapon' && p.name === weaponName) : null;
    const profBonus = weaponProf ? WEAPON_PROF_DAMAGE_BONUS[weaponProf.proficiency_level] || 0 : 0;
    const profLevel = weaponProf?.proficiency_level || 1;
    // PO:C&T Grand Mastery (5): upgrade damage die by 1 step
    const dieUpgrade = getMasteryDieUpgrade(profLevel);
    const effectiveDice = dieUpgrade > 0 ? upgradeDamageDice(dice, dieUpgrade) : dice;
    const firstRoll = rollDice(effectiveDice);
    const critSecondRoll = isCrit ? rollDice(effectiveDice) : 0;
    const totalBaseDamage = firstRoll + critSecondRoll;
    // Only base dice is rolled twice on crit, modifiers are added only once
    const totalDamage = Math.max(0, totalBaseDamage + strDmgBonus + kitDmgBonus + activeDmgBonus + profBonus);

    // Set state immediately for instant feedback
    setDamageResult({ baseDamage: firstRoll, critSecondRoll, strBonus: strDmgBonus, kitDmgBonus, profBonus, profLevel, isCrit, totalDamage, dice: effectiveDice });

    // Log to server (async, doesn't block UI)
    try {
      // Ugyanazt a bontást írjuk a naplóba is, mint amit a játékos a Harc oldalon lát
      const dmgLogResult = `${effectiveDice}: ${totalBaseDamage}${strDmgBonus !== 0 ? ` + ${strDmgBonus} (erő)` : ''}${kitDmgBonus !== 0 ? ` + ${kitDmgBonus} (kit)` : ''}${profBonus !== 0 ? ` + ${profBonus} (fegyver képz.)` : ''}${activeDmgBonus !== 0 ? ` + ${activeDmgBonus} (képesség)` : ''} = ${totalDamage} sebzés`;
      await api.rollDamage(id, {
        weapon_id: selectedWeapon,
        weapon_name: weapon?.name || selectedWeapon,
        damage_dice: dice,
        str_bonus: strDmgBonus,
        // A kliens dobott — küldjük el a szervernek, hogy a közös napló ugyanazt mutassa
        natural_roll: totalBaseDamage,
        total: totalDamage,
        result: dmgLogResult,
      });
      const logs = await api.getCombatLog(id, 20);
      setLog(logs);
    } catch { /* result already visible locally */ }

    setRolling(false);
  };

  const loadHpHistory = async () => {
    if (!id) return;
    setLoadingHpHistory(true);
    try {
      const history = await api.getHpHistory(id, 50);
      setHpHistory(history);
    } catch { /* non-critical */ }
    setLoadingHpHistory(false);
  };

  const saveHP = async (value: number) => {
    if (!id) return;
    const clamped = Math.max(0, Math.min(value, character?.max_hit_points ?? 999));
    try {
      await api.updateCharacter(id, { current_hit_points: clamped });
      if (character) setCachedCharacter(id, { ...character, current_hit_points: clamped });
      setHpValue(clamped);
      setEditingHP(false);
      loadHpHistory();
    } catch { toast.error('Hiba a mentés során'); }
  };

  const saveXP = async (value: number) => {
    if (!id) return;
    try {
      await api.updateCharacter(id, { experience_points: value });
      if (character) setCachedCharacter(id, { ...character, experience_points: value });
      setXpValue(value);
      setEditingXP(false);
    } catch { toast.error('Hiba a mentés során'); }
  };

  // Calculate thief skills whenever character, equipment, or allocated points change
  useEffect(() => {
    if (!character) return;
    const skills = calculateThiefSkills(
      character.class_name,
      character.level,
      character.race,
      character.dexterity,
      equipment,
      thiefSkillPoints
    );
    setThiefSkills(skills);
  }, [character, equipment, thiefSkillPoints]);

  // Persist thief skill points to server
  const persistThiefSkillPoints = useCallback(async (points: Record<string, number>) => {
    if (!id) return;
    setSavingPoints(true);
    try {
      await api.updateCharacter(id, { thief_skill_points: JSON.stringify(points) });
    } catch { /* will retry on next change */ }
    setSavingPoints(false);
  }, [id]);

  // Allocate or remove points from a thief skill
  const adjustThiefSkillPoint = (skillId: string, delta: number) => {
    if (!character) return;
    const className = character.class_name as 'rogue' | 'bard';
    const totalAvailable = getThiefTotalPoints(className, character.level);
    const currentSpent = Object.values(thiefSkillPoints).reduce((a, b) => a + b, 0);
    if (!editingThiefSkills) return;

    setThiefSkillPoints(prev => {
      const current = prev[skillId] || 0;
      const newVal = Math.max(0, Math.min(99, current + delta));

      // Calculate what the new total would be (sum all except current skill)
      const otherTotal = Object.entries(prev)
        .filter(([k]) => k !== skillId)
        .reduce((sum, [, v]) => sum + v, 0);
      const newTotal = otherTotal + newVal;

      // Don't allow going over total available
      if (newTotal > totalAvailable) {
        toast.error(`Nincs elég pont! Maximum: ${totalAvailable}, jelenleg: ${currentSpent}`);
        return prev;
      }
      if (newVal === current) return prev;

      const next = { ...prev, [skillId]: newVal };
      persistThiefSkillPoints(next);
      return next;
    });
  };

  const handleThiefSkillRoll = (skill: ThiefSkillBreakdown) => {
    const roll = Math.floor(Math.random() * 100) + 1;
    const success = roll === 1 ? true : roll === 100 ? false : roll <= skill.total;
    setThiefRollResult({
      skillName: skill.name,
      roll,
      target: skill.total,
      success,
      modifiers: skill.modifiers,
    });
    if (success) {
      toast.success(`🎭 ${skill.name}: ${roll}% — SIKER! (cél: ${skill.total}%)`);
    } else {
      toast.error(`🎭 ${skill.name}: ${roll}% — KUDARC! (cél: ${skill.total}%)`);
    }
    // Logolás + broadcast a kaland-szobába (ha a karakter szobában van)
    if (id) {
      // A skill.modifiers (pl. ügyesség bónusz, páncélbüntetés) a modifiers JSON mezőbe kerül
      const thiefMods: { name: string; value: number; source?: string }[] = skill.modifiers.map((m) => ({ name: m.label, value: m.value }));
      api.logRoll(id, {
        action_type: 'thief',
        roll_type: 'd100',
        natural_roll: roll,
        total: roll,
        target: skill.total,
        modifiers: thiefMods,
        result: `${skill.name}: ${roll}% — ${success ? 'SIKER' : 'KUDARC'} (cél: ${skill.total}%)`,
      }).catch(() => {});
    }
  };

  const clearLog = async () => {
    if (!id) return;
    await api.clearCombatLog(id);
    setLog([]);
    toast.success('Napló törölve');
  };

  if ((loading && !character) || loadingCombat) return <div className="text-center py-12 font-crimson text-black">Betöltés...</div>;
  if (!character) return null;

  const weapon = WEAPONS.find((w) => w.id === selectedWeapon);
  const equippedArmor = equipment.filter(e => e.is_equipped && e.item_type === 'armor');
  const equippedWeapons = equipment.filter(e => e.is_equipped && e.item_type === 'weapon');

  // Calculate effective AC: armor baseAC replaces the base 10 (descending scale), shield is a -1 modifier
  const dexMod = calculateDexterityModifiers(character.dexterity);
  let armorBaseValue = 10; // unarmored base AC
  let shieldBonus = 0;
  let bodyArmorMaxDex: number | null = null; // track maxDexBonus for DEX cap
  let hasHeavyArmor = false;
  if (character) {
    equippedArmor.forEach(a => {
      const armorData = ARMORS.find(ar => ar.name === a.name);
      if (armorData) {
        if (armorData.id === 'shield') {
          shieldBonus = armorData.baseAC; // shield provides a direct -1 AC bonus
        } else {
          armorBaseValue = armorData.baseAC; // body armor sets the AC value (e.g. leather = AC 7)
          bodyArmorMaxDex = armorData.maxDexBonus; // track for DEX cap
        }
        if (isHeavyArmor(armorData) && armorData.id !== 'shield') hasHeavyArmor = true;
      }
    });
  }
  const kitBonuses = getKitCombatBonuses(character.class_name, character.kit || '');
  const kitACBonus = kitBonuses.acBonus || 0;

  // Get kit special ability and apply active bonus
  const currentKit = character.kit ? getKitsForClass(character.class_name).find(k => k.id === character.kit) : null;
  const specialAbility = currentKit?.specialAbility;

  // Check armor restriction (skip shields)
  const armorViolations: { name: string; baseAC: number }[] = [];
  if (currentKit?.armorRestriction) {
    equippedArmor.forEach(a => {
      const armorData = ARMORS.find(ar => ar.name === a.name);
      if (armorData && armorData.id !== 'shield' && armorData.baseAC < currentKit!.armorRestriction!.maxArmorAC) {
        armorViolations.push({ name: a.name, baseAC: armorData.baseAC });
      }
    });
  }
  const activeAttackBonus = activeAbility && specialAbility ? specialAbility.attackBonus : 0;
  const activeDamageBonus = activeAbility && specialAbility ? specialAbility.damageBonus : 0;
  const activeACBonus = activeAbility && specialAbility ? specialAbility.acBonus : 0;

  // PHB: cap DEX AC bonus by armor's maxDexBonus
  const effectiveDexAC = bodyArmorMaxDex !== null
    ? capDexBonusForArmor(dexMod.defensiveAdjustment, bodyArmorMaxDex)
    : dexMod.defensiveAdjustment;
  const dexCapped = bodyArmorMaxDex !== null && dexMod.defensiveAdjustment < -bodyArmorMaxDex;

  // Heavy armor attack penalty for non-warrior classes
  const heavyArmorAttackPenalty = getHeavyArmorAttackPenalty(hasHeavyArmor, character.class_name as any);

  const effectiveAC = armorBaseValue + shieldBonus + effectiveDexAC + kitACBonus + activeACBonus;
  const acBreakdown = [
    armorBaseValue !== 10 ? `${armorBaseValue} (páncél)` : '10 (alap)',
    shieldBonus !== 0 ? `${shieldBonus} (pajzs)` : null,
    dexCapped
      ? `${dexMod.defensiveAdjustment}→${effectiveDexAC} (DEX, max ${bodyArmorMaxDex})`
      : dexMod.defensiveAdjustment !== 0
        ? `${dexMod.defensiveAdjustment >= 0 ? '+' : ''}${dexMod.defensiveAdjustment} (DEX)`
        : null,
    kitACBonus !== 0 ? `${kitACBonus >= 0 ? '+' : ''}${kitACBonus} (kit)` : null,
    activeACBonus !== 0 ? `${activeACBonus} (${currentKit?.specialAbility?.name || 'képesség'})` : null,
  ].filter(Boolean).join(' + ');

  const kitBonusesIni = getKitCombatBonuses(character.class_name, character.kit || '');
  const kitInitiativeBonus = kitBonusesIni.initiativeBonus || 0;
  const kitArmorInitiativePenalty = kitBonusesIni.armorInitiativePenalty || 0;

  // Calculate total armor movement penalty for initiative
  let armorMovementPenalty = 0;
  let hasArmor = false;
  equippedArmor.forEach(a => {
    const armorData = ARMORS.find(ar => ar.name === a.name);
    if (armorData && armorData.id !== 'shield') {
      armorMovementPenalty += armorData.movementPenalty;
      hasArmor = true;
    }
  });
  const effectiveKitArmorPenalty = hasArmor ? kitArmorInitiativePenalty : 0;

  const handleInitiative = async () => {
    if (!character || !id) return;
    const d10 = Math.floor(Math.random() * 10) + 1;
    const weaponName = getWeaponProficiencyName(weapon);
    const weaponProf = weaponName ? proficiencies.find((p: any) => p.type === 'weapon' && p.name === weaponName) : null;
    const profLevel = weaponProf?.proficiency_level || 1;
    const speedFactor = weapon?.speedFactor ?? 5;
    // PO:C&T Mastery/High Mastery reduces speed factor by 2
    const masterySpeedBonus = getMasterySpeedFactorBonus(profLevel);
    const effectiveSpeedFactor = Math.max(0, speedFactor + masterySpeedBonus);
    const dexMod = calculateDexterityModifiers(character.dexterity);
    // AD&D 2E: a kezdeményezésnél alacsonyabb érték = jobb (korábban cselekszik),
    // ezért a DEX reakció-módosítót (magas ügyességnél pozitív) LE kell vonni,
    // nem hozzáadni. A kezdeményezéshez mindig a reakció-módosító tartozik,
    // a lövés-bónusz (missileAttackModifier) a THAC0-ra vonatkozik.
    const dexBonus = -dexMod.reactionAdjustment;
    const total = d10 + effectiveSpeedFactor + dexBonus + kitInitiativeBonus + armorMovementPenalty + effectiveKitArmorPenalty;
    setInitiativeResult({
      d10,
      speedFactor,
      effectiveSpeedFactor,
      masterySpeedBonus,
      dexBonus,
      kitInitiativeBonus,
      armorMovementPenalty,
      effectiveKitArmorPenalty,
      total,
    });
    try {
      await api.logInitiative(id, { d10, speed_factor: effectiveSpeedFactor, dex_bonus: dexBonus, kit_bonus: kitInitiativeBonus, armor_penalty: armorMovementPenalty, total, weapon_name: weapon?.name });
      const logs = await api.getCombatLog(id, 20);
      setLog(logs);
    } catch {
      // Initiative still shows locally even if log fails
    }
  };

  return (
    <div className="space-y-6">
      {/* TabBar */}
      <div className="no-print">
        <CharacterTabBar characterId={id!} characterName="⚔️ Harc" canCastSpells={isSpellcaster(character.class_name)} />
      </div>

      {/* Kit Combat Bonuses */}
      {character.kit && (() => {
        const kits = getKitsForClass(character.class_name);
        const kit = kits.find(k => k.id === character.kit);
        if (!kit) return null;
        return (
          <div className="card-ornate border-adnd-gold/40">
            <h2 className="section-title">🛡️ Kit: {kit.name}</h2>
            <p className="text-xs font-crimson text-black mb-3">{kit.description}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {kit.effects.map((effect, i) => (
                <div key={i} className="flex items-start gap-2 p-2 rounded bg-parchment-50 dark:bg-gray-700/50 border border-parchment-200 dark:border-gray-600">
                  <span className="text-adnd-gold mt-0.5">✦</span>
                  <span className="text-xs font-crimson text-gray-700 dark:text-gray-300">{effect}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Kit Special Ability Toggle */}
      {specialAbility && (
        <div className="card-ornate">
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title mb-0">✨ Különleges Képesség</h2>
            <button
              onClick={() => setActiveAbility(!activeAbility)}
              className={`px-3 py-1 rounded text-xs font-cinzel transition-all ${
                activeAbility
                  ? 'bg-adnd-red text-white border border-adnd-red shadow-lg shadow-adnd-red/30'
                  : 'bg-parchment-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-parchment-300 dark:border-gray-600 hover:border-adnd-gold'
              }`}
            >
              {activeAbility ? '🔴 AKTÍV — Kikapcsolás' : `⚡ ${specialAbility.name} — Bekapcsolás`}
            </button>
          </div>
          <p className="text-xs font-crimson text-black mb-2">{specialAbility.description}</p>
          <div className="flex flex-wrap gap-2 text-xs font-crimson">
            {specialAbility.attackBonus !== 0 && (
              <span className={`px-2 py-0.5 rounded ${specialAbility.attackBonus > 0 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'}`}>
                Támadás: {specialAbility.attackBonus > 0 ? '+' : ''}{specialAbility.attackBonus}
              </span>
            )}
            {specialAbility.damageBonus !== 0 && (
              <span className={`px-2 py-0.5 rounded ${specialAbility.damageBonus > 0 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'}`}>
                Sebzés: {specialAbility.damageBonus > 0 ? '+' : ''}{specialAbility.damageBonus}
              </span>
            )}
            {specialAbility.acBonus !== 0 && (
              <span className={`px-2 py-0.5 rounded ${specialAbility.acBonus < 0 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'}`}>
                AC: {specialAbility.acBonus} ({specialAbility.acBonus < 0 ? 'jobb' : 'rosszabb'})
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
              Időtartam: {specialAbility.durationLabel}
            </span>
          </div>
          {activeAbility && (
            <div className="mt-2 p-2 rounded bg-adnd-red/10 border border-adnd-red/30 text-xs font-crimson text-adnd-red dark:text-adnd-gold">
              ⚡ {specialAbility.name} AKTÍV — A bónuszok hozzáadódnak a következő dobásokhoz!
            </div>
          )}
        </div>
      )}

      {/* Combat Panel */}
      <div className="card-ornate">
        <h2 className="section-title">⚔️ Harci Műveletek</h2>

        {/* Favorite Weapons Quick-Switch */}
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-cinzel text-xs text-black">⭐ Kedvenc fegyverek:</span>
            {[0, 1, 2].map(slot => {
              const favId = favoriteWeapons[slot];
              const favWeapon = favId ? WEAPONS.find(w => w.id === favId) : null;
              return (
                <div key={slot} className="relative group">
                  <button
                    onClick={() => {
                      if (favId) {
                        setSelectedWeapon(favId);
                      } else {
                        setShowSlotPicker(slot);
                      }
                    }}
                    className={`px-2 py-0.5 rounded text-xs font-crimson transition-all cursor-pointer min-w-[80px] ${
                      favWeapon
                        ? favId === selectedWeapon
                          ? 'bg-adnd-gold/30 border-2 border-adnd-gold text-adnd-red dark:text-adnd-gold font-bold'
                          : 'bg-parchment-100 dark:bg-gray-700 border border-parchment-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-adnd-gold/20 hover:border-adnd-gold/50'
                        : 'border border-dashed border-gray-300 dark:border-gray-600 text-gray-400 dark:text-black hover:border-adnd-gold/50 hover:text-adnd-gold'
                    }`}
                    title={favId ? 'Fegyver kiválasztása' : 'Fegyver hozzáadása a slot-hoz'}
                  >
                    {favWeapon ? `${favWeapon.name} (${favWeapon.damageSM})` : `+ Slot ${slot + 1}`}
                  </button>
                  {favWeapon && (
                    <button
                      onClick={(e) => { e.stopPropagation(); removeFromSlot(slot); }}
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-500 hover:bg-red-600 text-white text-[10px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm cursor-pointer"
                      title="Eltávolítás a kedvencek közül"
                    >✕</button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Weapon Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-cinzel mb-1 text-gray-600 dark:text-gray-400">Fegyver</label>
            <div className="flex items-center gap-1">
              <select value={selectedWeapon} onChange={(e) => setSelectedWeapon(e.target.value)}
                className="select-field text-sm flex-1">
                {WEAPONS.map((w) => {
                  const wp = proficiencies.find((p: any) => p.type === 'weapon' && p.name === getWeaponProficiencyName(w));
                  const wApr = calculateAttacksPerRound(w, character.class_name as any, character.level, wp?.proficiency_level);
                  return (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.damageSM}) - {wApr}/kör - {w.type === 'melee' ? 'Közeli' : 'Lövész'}
                    </option>
                  );
                })}
              </select>
              <button
                onClick={() => toggleFavorite(selectedWeapon)}
                className={`px-2 py-1.5 rounded border text-sm transition-all cursor-pointer ${
                  favoriteWeapons.includes(selectedWeapon)
                    ? 'bg-adnd-gold/20 border-adnd-gold text-adnd-gold'
                    : 'bg-parchment-100 dark:bg-gray-700 border-parchment-300 dark:border-gray-600 text-gray-400 hover:text-adnd-gold hover:border-adnd-gold/50'
                }`}
                title={favoriteWeapons.includes(selectedWeapon) ? 'Eltávolítás a kedvencek közül' : 'Hozzáadás a kedvencekhez'}
              >
                {favoriteWeapons.includes(selectedWeapon) ? '★' : '☆'}
              </button>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button onClick={handleAttack} disabled={rolling}
              className="btn-primary flex-1 text-sm disabled:opacity-50">
              🎲 Támadás Dobás
            </button>
            <button onClick={handleDamage} disabled={rolling}
              className="btn-gold flex-1 text-sm disabled:opacity-50">
              💥 Sebzés Dobás
            </button>
            <button onClick={handleInitiative} disabled={rolling}
              className="btn-secondary flex-1 text-sm disabled:opacity-50">
              ⏱️ Kezdeményezés
            </button>
          </div>
        </div>

        {/* Weapon Info + Range Selector */}
        {weapon && (() => {
          const wp = proficiencies.find((p: any) => p.type === 'weapon' && p.name === getWeaponProficiencyName(weapon));
          const apr = calculateAttacksPerRound(weapon, character.class_name as any, character.level, wp?.proficiency_level);
          const mastery = wp ? getMasteryData(wp.proficiency_level) : null;
          const isMissile = weapon.type === 'missile';
          const isSpecialist = character.class_name === 'fighter' && wp && wp.proficiency_level >= 2;
          const range = weapon.range;
          const currentRangeCategory = isMissile && range
            ? getRangeCategory(range, rangeDistance, isSpecialist, weapon.id)
            : 'short' as const;
          const rangeMod = isMissile ? RANGE_MODIFIERS[currentRangeCategory] : 0;

          return (
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600 mb-4 text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold">{weapon.name}</span>
                <span className="font-crimson">
                  S/M: {weapon.damageSM} | L: {weapon.damageL} | Sebesség: {weapon.speedFactor} | Támadás/kör: <strong className="text-adnd-red dark:text-adnd-gold">{apr}</strong> | Típus: {weapon.type === 'melee' ? 'Közelharc' : 'Lőfegyver'}
                </span>
              </div>

              {/* Range selector for missile weapons */}
              {isMissile && range && (
                <div className="mt-2 pt-2 border-t border-parchment-300 dark:border-gray-600">
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex-1 min-w-[200px]">
                      <label className="text-xs font-cinzel text-black dark:text-gray-400">
                        🎯 Távolság: <strong>{rangeDistance}</strong> yard
                        {currentRangeCategory === 'point_blank' && (
                          <span className="ml-2 text-green-600 dark:text-green-400 font-bold">(Pusztító!)</span>
                        )}
                      </label>
                      <input
                        type="range"
                        min={2}
                        max={range.long}
                        value={rangeDistance}
                        onChange={(e) => setRangeDistance(parseInt(e.target.value))}
                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-parchment-200 dark:bg-gray-600 accent-adnd-gold"
                      />
                      <div className="flex justify-between text-[10px] font-crimson text-gray-400">
                        <span title={range.short > 0 ? `Közel — ${range.short} yard` : ''}>⬆️ {range.short}yd</span>
                        <span title={`Közepes — ${range.medium} yard`}>⬆️ {range.medium}yd</span>
                        <span title={`Távol — ${range.long} yard`}>⬆️ {range.long}yd</span>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-cinzel font-bold ${
                        currentRangeCategory === 'point_blank' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-700' :
                        currentRangeCategory === 'short' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700' :
                        currentRangeCategory === 'medium' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-700' :
                        currentRangeCategory === 'long' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-700' :
                        'bg-gray-100 dark:bg-gray-700 text-black border border-gray-300 dark:border-gray-600'
                      }`}>
                        {getRangeCategoryLabel(currentRangeCategory)}
                        {rangeMod !== 0 && (
                          <span className={`font-bold ${rangeMod > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            ({rangeMod >= 0 ? '+' : ''}{rangeMod} THAC0)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {currentRangeCategory === 'point_blank' && (
                    <div className="mt-1 text-xs font-crimson text-green-600 dark:text-green-400">
                      🏹 Pusztító távolság: +2 THAC0, lövés a kezdeményezés előtt (specialista bónusz)
                    </div>
                  )}
                </div>
              )}

              {mastery && mastery.effects.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {mastery.effects.map((eff, i) => (
                    <span key={i} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-crimson bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      ⚡ {eff}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Attack Roll Result */}
        {attackRoll && (
          <div className={`p-4 rounded border-2 mb-4 ${
            attackRoll.isCrit ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' :
            attackRoll.isFumble ? 'border-red-500 bg-red-50 dark:bg-red-900/20' :
            'border-adnd-gold/30 bg-parchment-50 dark:bg-gray-700/50'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`text-4xl font-cinzel font-bold ${
                attackRoll.isCrit ? 'text-yellow-600 dark:text-yellow-400' :
                attackRoll.isFumble ? 'text-red-600' :
                'text-adnd-red dark:text-adnd-gold'
              }`}>
                {attackRoll.total}
              </div>
              <div className="flex-1">
                <div className="font-cinzel font-bold text-lg">
                  {attackRoll.result}
                </div>
            <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">
              Nyers dobás: {attackRoll.naturalRoll} | Módosítók: {attackRoll.modifiers.map((m) =>
                `${m.name}: ${m.value >= 0 ? '+' : ''}${m.value}`).join(', ') || 'Nincs'}
            </div>
            <div className="text-xs font-crimson text-yellow-600 dark:text-yellow-400 mt-0.5 space-x-2">
              {attackRoll.isCrit && (
                <span>💥 Kritikus találat{attackRoll.naturalRoll === 20 ? '' : ` (${attackRoll.naturalRoll})`}!</span>
              )}
            </div>
            <div className="text-sm font-cinzel mt-1 font-bold text-adnd-red dark:text-adnd-gold">
                  THAC0: {attackRoll.thac0} - Összesen: {attackRoll.total} = Üti a(z) {attackRoll.acHit} AC-t{attackRoll.hitsAny ? ' vagy jobbat!' : ''}
                </div>
              </div>
              {attackRoll.isCrit && <span className="text-3xl">💥</span>}
              {attackRoll.isFumble && <span className="text-3xl">😵</span>}
            </div>
          </div>
        )}

        {/* Damage Result */}
        {damageResult && (
          <div className={`p-4 rounded border-2 mb-4 ${
            damageResult.isCrit
              ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20'
              : 'border-adnd-red/30 bg-red-50 dark:bg-red-900/20'
          }`}>
            <div className="flex items-center gap-4">
              <div className={`text-4xl font-cinzel font-bold ${
                damageResult.isCrit ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
              }`}>
                {damageResult.totalDamage}
              </div>
              <div className="flex-1">
                <div className="font-cinzel font-bold text-lg text-red-800 dark:text-red-300">
                  {damageResult.isCrit && <span className="text-yellow-600 dark:text-yellow-400 mr-2">💥 KRITIKUS!</span>}
                  Sebzés: {damageResult.dice}
                </div>
                <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">
                  {damageResult.isCrit ? (
                    <>
                      Alap: {damageResult.baseDamage} + {damageResult.critSecondRoll} (kritikus, 2 dobás) = {damageResult.baseDamage + damageResult.critSecondRoll}
                    </>
                  ) : (
                    <>
                      Alap: {damageResult.baseDamage}
                    </>
                  )}
                  {damageResult.strBonus !== 0 && <span> + Erő: {damageResult.strBonus >= 0 ? '+' : ''}{damageResult.strBonus}</span>}
                  {damageResult.kitDmgBonus !== 0 && <span> + Kit: +{damageResult.kitDmgBonus}</span>}
                  {damageResult.profBonus !== 0 && <span> + Fegyver képz.: +{damageResult.profBonus} ({damageResult.profLevel}. szint)</span>}
                  <span> = {damageResult.totalDamage}</span>
                </div>
              </div>
              <span className="text-3xl">{damageResult.isCrit ? '💥' : '🩸'}</span>
            </div>
          </div>
        )}

        {/* Initiative Result */}
        {initiativeResult && (
          <div className="p-4 rounded border-2 border-purple-500/30 bg-purple-50 dark:bg-purple-900/20 mb-4">
            <div className="flex items-start gap-6">
              <div className="text-center">
                <div className="text-4xl font-cinzel font-bold text-purple-600 dark:text-purple-400">
                  {initiativeResult.total}
                </div>
                <div className="text-xs font-crimson text-purple-500 mt-0.5">Összesen</div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-cinzel font-bold text-lg text-purple-800 dark:text-purple-300 mb-2">
                  ⏱️ Kezdeményezés
                </div>
                <div className="font-crimson text-sm space-y-1">
                  {/* d10 roll */}
                  <div className="flex items-center justify-between py-0.5">
                    <span className="text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-purple-200 dark:bg-purple-700 text-[10px] font-bold text-purple-700 dark:text-purple-300">d10</span>
                      1k10 dobás
                    </span>
                    <span className="font-bold text-gray-800 dark:text-gray-200 tabular-nums">{initiativeResult.d10}</span>
                  </div>
                  {/* Speed factor — a nyers érték, a mesteri bónusz külön sorban */}
                  <div className="flex items-center justify-between py-0.5">
                    <span className="text-gray-600 dark:text-gray-400">
                      Fegyver sebesség
                      {initiativeResult.speedFactor > 0 && (
                        <span className="text-gray-400 dark:text-black ml-1">({initiativeResult.speedFactor})</span>
                      )}
                    </span>
                    <span className="font-medium text-gray-700 dark:text-gray-300 tabular-nums">+{initiativeResult.speedFactor}</span>
                  </div>
                  {/* Mastery speed bonus */}
                  {initiativeResult.masterySpeedBonus !== 0 && (
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-blue-600 dark:text-blue-400">
                        ⚡ Fegyver mesteri
                      </span>
                      <span className="font-medium text-blue-600 dark:text-blue-400 tabular-nums">{initiativeResult.masterySpeedBonus >= 0 ? '+' : ''}{initiativeResult.masterySpeedBonus}</span>
                    </div>
                  )}
                  {/* Dexterity */}
                  {initiativeResult.dexBonus !== 0 && (
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-green-600 dark:text-green-400">
                        🦎 Ügyesség (DEX)
                      </span>
                      <span className={`font-medium tabular-nums ${
                        initiativeResult.dexBonus < 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                      }`}>
                        {initiativeResult.dexBonus >= 0 ? '+' : ''}{initiativeResult.dexBonus}
                      </span>
                    </div>
                  )}
                  {/* Kit bonus */}
                  {initiativeResult.kitInitiativeBonus !== 0 && (
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-indigo-600 dark:text-indigo-400">
                        🛡️ Kit bónusz
                      </span>
                      <span className="font-medium text-indigo-600 dark:text-indigo-400 tabular-nums">+{initiativeResult.kitInitiativeBonus}</span>
                    </div>
                  )}
                  {/* Armor movement penalty */}
                  {initiativeResult.armorMovementPenalty !== 0 && (
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-amber-600 dark:text-amber-400">
                        🛡️ Páncél mozgásbüntetés
                      </span>
                      <span className="font-medium text-amber-600 dark:text-amber-400 tabular-nums">+{initiativeResult.armorMovementPenalty}</span>
                    </div>
                  )}
                  {/* Kit armor penalty */}
                  {initiativeResult.effectiveKitArmorPenalty !== 0 && (
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-amber-600 dark:text-amber-400">
                        🛡️ Kit páncélbüntetés
                      </span>
                      <span className="font-medium text-amber-600 dark:text-amber-400 tabular-nums">+{initiativeResult.effectiveKitArmorPenalty}</span>
                    </div>
                  )}
                  {/* Divider */}
                  <div className="border-t border-purple-300 dark:border-purple-600 my-1.5"></div>
                  {/* Total */}
                  <div className="flex items-center justify-between py-0.5">
                    <span className="font-cinzel font-bold text-purple-800 dark:text-purple-300">
                      = Összesen
                    </span>
                    <span className="font-cinzel font-bold text-lg text-purple-600 dark:text-purple-400 tabular-nums">
                      {initiativeResult.total}
                      {(() => {
                        // Show the formula as a tooltip
                        const parts: string[] = [];
                        parts.push(`${initiativeResult.d10} (d10)`);
                        if (initiativeResult.speedFactor > 0) parts.push(`${initiativeResult.speedFactor} (sebesség)`);
                        if (initiativeResult.masterySpeedBonus !== 0) parts.push(`${initiativeResult.masterySpeedBonus >= 0 ? '+' : ''}${initiativeResult.masterySpeedBonus} (mesteri)`);
                        if (initiativeResult.dexBonus !== 0) parts.push(`${initiativeResult.dexBonus >= 0 ? '+' : ''}${initiativeResult.dexBonus} (DEX)`);
                        if (initiativeResult.kitInitiativeBonus !== 0) parts.push(`+${initiativeResult.kitInitiativeBonus} (kit)`);
                        if (initiativeResult.armorMovementPenalty !== 0) parts.push(`+${initiativeResult.armorMovementPenalty} (páncél)`);
                        if (initiativeResult.effectiveKitArmorPenalty !== 0) parts.push(`+${initiativeResult.effectiveKitArmorPenalty} (kit páncél)`);
                        return <span className="text-xs font-crimson font-normal text-purple-400 dark:text-purple-500 ml-2 cursor-help" title={parts.join(' + ')}>ⓘ</span>;
                      })()}
                    </span>
                  </div>
                </div>
                <div className="text-xs font-crimson text-purple-500 mt-2">
                  ⚡ Alacsonyabb érték = korábban cselekszik
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Armor Restriction Warning */}
        {armorViolations.length > 0 && currentKit?.armorRestriction && (
          <div className="mb-4 p-3 rounded border-2 border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20">
            <div className="flex items-start gap-2">
              <span className="text-xl">⚠️</span>
              <div>
                <div className="font-cinzel font-bold text-sm text-yellow-800 dark:text-yellow-300">
                  Páncélkorlátozás megsértve — {currentKit.name}
                </div>
                <div className="text-xs font-crimson text-yellow-700 dark:text-yellow-400 mt-1">
                  {currentKit.armorRestriction.label}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {armorViolations.map((v, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-yellow-200/50 dark:bg-yellow-800/30 border border-yellow-400 dark:border-yellow-600 text-xs font-crimson text-yellow-800 dark:text-yellow-200">
                      🚫 {v.name} (AC {v.baseAC})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Equipped Armor */}
        {equippedArmor.length > 0 && (
          <div className="mb-4">
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
              <span className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold">🛡️ Bekészített páncélzat:</span>
              <div className="mt-1 flex flex-wrap gap-2">
                {equippedArmor.map((a) => {
                  const armorData = ARMORS.find(ar => ar.name === a.name);
                  const isExpanded = selectedArmorDetail === a.id;
                  return (
                    <button
                      key={a.id}
                      onClick={() => setSelectedArmorDetail(isExpanded ? null : a.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-crimson transition-all cursor-pointer ${
                        isExpanded
                          ? 'bg-adnd-gold/30 border-2 border-adnd-gold text-adnd-red dark:text-adnd-gold shadow-sm'
                          : 'bg-adnd-gold/10 border border-adnd-gold/30 text-gray-700 dark:text-gray-300 hover:bg-adnd-gold/20 hover:border-adnd-gold/50'
                      }`}
                    >
                      {a.name}
                      {armorData && <span className="text-black dark:text-gray-400">(AC {armorData.baseAC})</span>}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Armor Detail Card */}
            {selectedArmorDetail && (() => {
              const a = equippedArmor.find(eq => eq.id === selectedArmorDetail);
              if (!a) return null;
              const armorData = ARMORS.find(ar => ar.name === a.name);
              if (!armorData) return null;
              return (
                <div className="mt-2 p-3 rounded bg-adnd-gold/5 border border-adnd-gold/20 text-xs font-crimson">
                  <div className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold mb-2">🛡️ {armorData.name}</div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    <div><span className="text-black">AC:</span> <span className="font-bold text-adnd-red dark:text-adnd-gold">{armorData.baseAC}</span></div>
                    <div><span className="text-black">Súly:</span> <span className="font-bold">{armorData.weight} font</span></div>
                    <div><span className="text-black">Ár:</span> <span className="font-bold">{armorData.cost} arany</span></div>
                    <div><span className="text-black">Max DEX:</span> <span className="font-bold">+{armorData.maxDexBonus}</span></div>
                    <div><span className="text-black">Varázslás:</span> <span className="font-bold">{armorData.spellFailure}%</span></div>
                    <div><span className="text-black">Mozgás:</span> <span className="font-bold">{armorData.movementPenalty === 0 ? 'Nincs' : `-${armorData.movementPenalty}`}</span></div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Equipped Weapons */}
        {equippedWeapons.length > 0 && (
          <div className="mb-4">
            <div className="bg-parchment-50 dark:bg-gray-700/50 p-3 rounded border border-parchment-300 dark:border-gray-600">
              <span className="font-cinzel text-xs font-bold text-adnd-red dark:text-adnd-gold">⚔️ Bekészített fegyverek:</span>
              <div className="mt-1 flex flex-wrap gap-2">
                {equippedWeapons.map((w) => {
                  const weaponData = WEAPONS.find(we => we.name === w.name);
                  const isSelected = weaponData && weaponData.id === selectedWeapon;
                  return (
                    <div key={w.id} className="relative group">
                      <button
                        onClick={() => weaponData && setSelectedWeapon(weaponData.id)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-crimson transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-adnd-gold/30 border-2 border-adnd-gold text-adnd-red dark:text-adnd-gold shadow-sm'
                            : 'bg-adnd-gold/10 border border-adnd-gold/30 text-gray-700 dark:text-gray-300 hover:bg-adnd-gold/20 hover:border-adnd-gold/50'
                        }`}
                      >
                        {isSelected && <span>✓</span>}
                        {w.name}
                        {weaponData && <span className="text-black dark:text-gray-400">({weaponData.damageSM})</span>}
                      </button>
                      {weaponData && (() => {
                        const wp = proficiencies.find((p: any) => p.type === 'weapon' && p.name === getWeaponProficiencyName(weaponData));
                        const apr = calculateAttacksPerRound(weaponData, character.class_name as any, character.level, wp?.proficiency_level);
                        const mastery = wp ? getMasteryData(wp.proficiency_level) : null;
                        return (
                          <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-gray-900 dark:bg-gray-800 text-white text-xs font-crimson shadow-xl border border-gray-700 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                            <div className="font-cinzel font-bold text-adnd-gold mb-1">{weaponData.name}</div>
                            <div className="space-y-0.5">
                              <div>Sebzés: <span className="font-bold">{weaponData.damageSM}</span> (S/M) | <span className="font-bold">{weaponData.damageL}</span> (L)</div>
                              <div>Sebesség: <span className="font-bold">{weaponData.speedFactor}</span> | Támadás/kör: <span className="font-bold text-adnd-gold">{apr}</span> | Típus: <span className="font-bold">{weaponData.type === 'melee' ? 'Közelharc' : 'Lőfegyver'}</span></div>
                              {mastery && mastery.effects.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {mastery.effects.map((eff, i) => (
                                    <span key={i} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-crimson bg-blue-900/40 text-blue-200 border border-blue-700">
                                      ⚡ {eff}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 dark:bg-gray-800 rotate-45 -mt-1 border-r border-b border-gray-700"></div>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-center">
          <div className="stat-box">
            <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{character.thac0}</div>
            <div className="text-xs font-cinzel text-black">THAC0</div>
          </div>
          <div className="stat-box">
            <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{effectiveAC}</div>
            <div className="text-xs font-cinzel text-black">AC</div>
            <div className="text-[10px] font-crimson text-gray-400 mt-0.5">{acBreakdown}</div>
          </div>
          <div className="stat-box">
            {editingHP ? (
              <div className="flex items-center gap-1">
                <input type="number" min={0} max={character.max_hit_points} value={hpValue}
                  onChange={(e) => setHpValue(parseInt(e.target.value) || 0)}
                  onBlur={() => saveHP(hpValue)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveHP(hpValue); if (e.key === 'Escape') { setEditingHP(false); setHpValue(character.current_hit_points); } }}
                  autoFocus className="input-field text-center text-lg font-bold py-0.5 w-20" />
                <span className="text-sm text-black">/{character.max_hit_points}</span>
              </div>
            ) : (
              <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold cursor-pointer hover:underline" onClick={() => { setHpValue(character.current_hit_points); setEditingHP(true); }}>
                {character.current_hit_points}/{character.max_hit_points}
              </div>
            )}
            <div className="text-xs font-cinzel text-black">ÉP</div>
          </div>
          <div className="stat-box">
            <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{character.level}</div>
            <div className="text-xs font-cinzel text-black">Szint</div>
          </div>
          <div className="stat-box">
            <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{character.movement}</div>
            <div className="text-xs font-cinzel text-black">Mozgás</div>
          </div>
          <div className="stat-box">
            <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold">{character.strength}</div>
            <div className="text-xs font-cinzel text-black">STR</div>
          </div>
          <div className="stat-box col-span-3 md:col-span-6">
            {editingXP ? (
              <div className="flex items-center justify-center gap-2">
                <label className="text-xs font-cinzel text-black">XP:</label>
                <input type="number" min={0} value={xpValue}
                  onChange={(e) => setXpValue(parseInt(e.target.value) || 0)}
                  onBlur={() => saveXP(xpValue)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveXP(xpValue); if (e.key === 'Escape') { setEditingXP(false); setXpValue(character.experience_points); } }}
                  autoFocus className="input-field text-center text-sm font-bold py-0.5 w-28" />
              </div>
            ) : (
              <div className="text-lg font-bold font-cinzel text-adnd-red dark:text-adnd-gold cursor-pointer hover:underline" onClick={() => { setXpValue(character.experience_points); setEditingXP(true); }}>
                {character.experience_points.toLocaleString()} XP
              </div>
            )}
            <div className="text-xs font-cinzel text-black">Tapasztalat</div>
          </div>
        </div>

        {/* HP History */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <h3 className="section-title mb-0 text-base">📊 ÉP Előzmények</h3>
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
      </div>

      {/* NWP Check Section */}
      <div className="card-ornate">
        <h2 className="section-title">📚 Képzettségpróba (NWP)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-cinzel mb-1 text-gray-600 dark:text-gray-400">Képzettség</label>
            <select value={selectedNwp} onChange={(e) => setSelectedNwp(e.target.value)}
              className="select-field text-sm">
              <option value="">-- Válassz képzettséget --</option>
              {proficiencies
                .filter((p: any) => p.type === 'non_weapon')
                .map((p: any) => {
                  const nwpDef = NON_WEAPON_PROFICIENCIES.find((n) => n.name === p.name);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.ability?.toUpperCase()}) — {nwpDef ? `DC ${nwpDef.difficultyClass}` : ''}
                    </option>
                  );
                })}
              {proficiencies.filter((p: any) => p.type === 'non_weapon').length === 0 && (
                <option value="" disabled>Nincs nem-fegyver képzettség</option>
              )}
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                if (!character || !selectedNwp) return;
                const prof = proficiencies.find((p: any) => p.id === selectedNwp);
                if (!prof) return;

                const NWP_CHECK_MOD = [0, -3, -1, 0, 1, 2];
                const ABILITY_KEYS: Record<string, keyof typeof character> = {
                  str: 'strength', dex: 'dexterity', con: 'constitution',
                  int: 'intelligence', wis: 'wisdom', cha: 'charisma',
                };
                const ABILITY_LABELS: Record<string, string> = {
                  str: 'STR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'WIS', cha: 'CHA',
                };

                const abilityKey = prof.ability ? ABILITY_KEYS[prof.ability] : undefined;
                const abilityScore = abilityKey ? (character[abilityKey] as number) : 0;
                const checkMod = NWP_CHECK_MOD[prof.proficiency_level] || 0;
                const target = abilityScore + checkMod;
                const roll = Math.floor(Math.random() * 20) + 1;
                const success = roll === 1 ? true : roll === 20 ? false : roll <= target;
                const raceMods = getRaceAbilityModifiers(character.race);
                // A prof.ability rövid kód (pl. 'str'), a raceMods kulcsai teljes nevek (pl. 'strength')
                const raceAbilityKey = prof.ability ? ABILITY_KEYS[prof.ability] : undefined;
                const raceMod = raceAbilityKey ? (raceMods[raceAbilityKey as keyof typeof raceMods] || 0) : 0;
                const raceLabel = raceMod !== 0 ? `${RACE_NAMES[character.race]}` : '';

                setNwpRollResult({
                  label: prof.name,
                  roll, target, success,
                  abilityLabel: ABILITY_LABELS[prof.ability || ''] || prof.ability?.toUpperCase() || '—',
                  abilityScore,
                  checkMod,
                  raceMod, raceLabel,
                });
                // Logolás + broadcast a kaland-szobába (ha a karakter szobában van)
                if (id) {
                  // Képzettségi szint- és faji módosítók a modifiers JSON mezőbe kerülnek
                  const nwpMods: { name: string; value: number; source?: string }[] = [];
                  if (checkMod !== 0) nwpMods.push({ name: 'Képzettségi szint', value: checkMod, source: `${prof.proficiency_level}. szint` });
                  if (raceMod !== 0) nwpMods.push({ name: 'Faji módosító', value: raceMod, source: raceLabel });
                  api.logRoll(id, {
                    action_type: 'nwp',
                    roll_type: 'd20',
                    natural_roll: roll,
                    total: roll,
                    target,
                    modifiers: nwpMods,
                    result: `${prof.name}: 1k20 (${roll}) — ${success ? 'SIKER' : 'KUDARC'} (cél: ${target})`,
                    weapon_name: prof.name,
                  }).catch(() => {});
                }
              }}
              disabled={!selectedNwp}
              className="btn-primary text-sm disabled:opacity-50">
              🎲 Képzettségpróba
            </button>
          </div>
        </div>

        {/* NWP Check Result */}
        {nwpRollResult && (
          <div className={`p-4 rounded border-2 mb-4 ${
              nwpRollResult.success
                ? 'bg-green-50 dark:bg-green-900/20 border-green-400 dark:border-green-600'
                : 'bg-red-50 dark:bg-red-900/20 border-red-400 dark:border-red-600'
            }`}>
            <div className="flex items-center gap-4">
              <div className={`text-4xl font-cinzel font-bold ${
                nwpRollResult.roll === 1 ? 'text-green-500' :
                nwpRollResult.roll === 20 ? 'text-red-500' :
                nwpRollResult.success ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}>
                {nwpRollResult.roll}
              </div>
              <div className="flex-1">
                <div className="font-cinzel font-bold text-lg">
                  {nwpRollResult.label} — {nwpRollResult.success ? 'SIKER!' : 'KUDARC!'}
                  {nwpRollResult.roll === 1 && <span className="ml-2 text-green-500 text-sm">💰 Auto siker!</span>}
                  {nwpRollResult.roll === 20 && <span className="ml-2 text-red-500 text-sm">💀 Auto bukás!</span>}
                </div>
                <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">
                  Célérték: {nwpRollResult.target}
                  {nwpRollResult.raceMod !== 0 && (
                    <span> | 🧝 Faj: {nwpRollResult.raceMod >= 0 ? '+' : ''}{nwpRollResult.raceMod}</span>
                  )}
                </div>
                <div className="text-xs font-crimson text-black mt-1">
                  {nwpRollResult.abilityLabel} {nwpRollResult.abilityScore}
                  {nwpRollResult.checkMod !== 0 && (
                    <span> {nwpRollResult.checkMod >= 0 ? '+' : ''}{nwpRollResult.checkMod} (képzettség szint)</span>
                  )}
                  = {nwpRollResult.target}
                </div>
              </div>
              <span className="text-3xl">{nwpRollResult.success ? '✅' : '❌'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Thief Skills Section — csak tolvaj kasztoknak */}
      {(character.class_name === 'rogue' || character.class_name === 'bard') && thiefSkills.length > 0 && (
        <div className="card-ornate">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="section-title mb-0">🎭 Csavargó-képességek</h2>
            <div className="flex items-center gap-2">
              {/* Points counter when editing */}
              {editingThiefSkills && (() => {
                const className = character.class_name as 'rogue' | 'bard';
                const total = getThiefTotalPoints(className, character.level);
                const spent = Object.values(thiefSkillPoints).reduce((a, b) => a + b, 0);
                const remaining = total - spent;
                return (
                  <span className={`px-2 py-0.5 rounded text-xs font-cinzel font-bold ${
                    remaining === 0
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                      : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                  }`}>
                    {savingPoints ? '💾' : '📊'} {spent}/{total} pont ({remaining} maradt)
                  </span>
                );
              })()}
              <button
                onClick={() => setEditingThiefSkills(!editingThiefSkills)}
                className={`px-3 py-1 rounded text-xs font-cinzel transition-all border cursor-pointer ${
                  editingThiefSkills
                    ? 'bg-adnd-gold/20 border-adnd-gold text-adnd-red dark:text-adnd-gold font-bold'
                    : 'bg-parchment-100 dark:bg-gray-700 border-parchment-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-adnd-gold/50'
                }`}
              >
                {editingThiefSkills ? '✅ Kész' : '📝 Pontok elosztása'}
              </button>
            </div>
          </div>
          <p className="text-xs font-crimson text-black mb-3">
            Próbadobás: 1k100 dobása, az eredménynek kisebb vagy egyenlőnek kell lennie a százalékos értéknél a sikerhez.
            {editingThiefSkills && (
              <span> Pontelosztás: a szintenként kapott pontokat oszthatod el a képességek között.</span>
            )}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {thiefSkills.map((skill) => (
              <div key={skill.id} className={`relative p-3 rounded border bg-parchment-50 dark:bg-gray-700/50 transition-colors group ${
                editingThiefSkills
                  ? 'border-adnd-gold/40 hover:border-adnd-gold shadow-sm'
                  : 'border-parchment-300 dark:border-gray-600 hover:border-adnd-gold/50'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-cinzel font-bold text-sm text-adnd-red dark:text-adnd-gold">
                    {skill.name}
                  </span>
                  <span className={`font-cinzel font-bold text-lg ${
                    skill.total >= 50 ? 'text-green-600 dark:text-green-400' :
                    skill.total >= 25 ? 'text-yellow-600 dark:text-yellow-400' :
                    'text-red-600 dark:text-red-400'
                  }`}>
                    {skill.total}%
                  </span>
                </div>
                <div className="font-crimson text-xs text-gray-600 dark:text-gray-400 mb-1.5">
                  {skill.name}
                  {skill.allocatedPoints > 0 && !editingThiefSkills && (
                    <span className="ml-1 text-adnd-gold font-bold">(+{skill.allocatedPoints})</span>
                  )}
                </div>

                {/* Modifier breakdown */}
                <div className="flex flex-col gap-0.5 mb-2 text-[10px] font-crimson">
                  {skill.modifiers.map((m, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="text-black dark:text-gray-400">{m.label}</span>
                      <span className={`font-medium ${
                        m.value > 0 ? 'text-green-600 dark:text-green-400' :
                        m.value < 0 ? 'text-red-600 dark:text-red-400' :
                        'text-black'
                      }`}>
                        {m.value >= 0 ? '+' : ''}{m.value}%
                      </span>
                    </div>
                  ))}
                </div>

                {/* Point allocation controls when editing */}
                {editingThiefSkills ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => adjustThiefSkillPoint(skill.id, -1)}
                      disabled={(thiefSkillPoints[skill.id] || 0) <= 0}
                      className="flex-1 px-1 py-1 rounded text-xs font-bold border transition-all cursor-pointer
                        bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400
                        hover:bg-red-100 dark:hover:bg-red-900/40
                        disabled:opacity-30 disabled:cursor-not-allowed"
                    >−</button>
                    <span className="w-8 text-center font-cinzel font-bold text-xs text-adnd-red dark:text-adnd-gold tabular-nums">
                      {thiefSkillPoints[skill.id] || 0}
                    </span>
                    <button
                      onClick={() => adjustThiefSkillPoint(skill.id, 1)}
                      disabled={(() => {
                        const total = getThiefTotalPoints(character.class_name as 'rogue' | 'bard', character.level);
                        const spent = Object.values(thiefSkillPoints).reduce((a, b) => a + b, 0);
                        const remaining = total - spent;
                        return remaining <= 0;
                      })()}
                      className="flex-1 px-1 py-1 rounded text-xs font-bold border transition-all cursor-pointer
                        bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-600 dark:text-green-400
                        hover:bg-green-100 dark:hover:bg-green-900/40
                        disabled:opacity-30 disabled:cursor-not-allowed"
                    >+</button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleThiefSkillRoll(skill)}
                    disabled={rolling}
                    className="w-full px-2 py-1 rounded text-xs font-cinzel font-bold transition-all border
                      bg-adnd-gold/10 border-adnd-gold/30 text-gray-700 dark:text-gray-300
                      hover:bg-adnd-gold/20 hover:border-adnd-gold/50
                      disabled:opacity-50 disabled:cursor-not-allowed
                      cursor-pointer"
                    title={`1k100 próbadobás: ${skill.total}% esély`}
                  >
                    🎲 Próba
                  </button>
                )}

                {/* Description tooltip */}
                <div className="absolute z-40 bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg bg-gray-900 dark:bg-gray-800 text-white text-[10px] font-crimson shadow-xl border border-gray-700 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  {skill.description}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 dark:bg-gray-800 rotate-45 -mt-1 border-r border-b border-gray-700"></div>
                </div>
              </div>
            ))}
          </div>

          {/* Thief Skill Roll Result */}
          {thiefRollResult && (
            <div className={`mt-3 p-4 rounded border-2 ${
              thiefRollResult.success
                ? 'bg-green-50 dark:bg-green-900/20 border-green-400 dark:border-green-600'
                : 'bg-red-50 dark:bg-red-900/20 border-red-400 dark:border-red-600'
            }`}>
              <div className="flex items-center gap-4">
                <div className={`text-4xl font-cinzel font-bold ${
                  thiefRollResult.roll === 1 ? 'text-green-500' :
                  thiefRollResult.roll === 100 ? 'text-red-500' :
                  thiefRollResult.success ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                }`}>
                  {thiefRollResult.roll}%
                </div>
                <div className="flex-1">
                  <div className="font-cinzel font-bold text-lg">
                    {thiefRollResult.skillName} — {thiefRollResult.success ? 'SIKER!' : 'KUDARC!'}
                    {thiefRollResult.roll === 1 && <span className="ml-2 text-green-500 text-sm">💰 Automatikus siker!</span>}
                    {thiefRollResult.roll === 100 && <span className="ml-2 text-red-500 text-sm">💀 Automatikus bukás!</span>}
                  </div>
                  <div className="text-sm font-crimson text-gray-600 dark:text-gray-400">
                    Dobás: <strong>{thiefRollResult.roll}%</strong> | Célérték: <strong>{thiefRollResult.target}%</strong>
                  </div>
                  <div className="text-xs font-crimson text-black mt-1 flex flex-wrap gap-1">
                    {thiefRollResult.modifiers.map((m, i) => (
                      <span key={i} className={`px-1.5 py-0.5 rounded ${
                        m.value > 0 ? 'bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300' :
                        m.value < 0 ? 'bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300' :
                        'bg-gray-100 dark:bg-gray-700 text-black'
                      }`}>
                        {m.label}: {m.value >= 0 ? '+' : ''}{m.value}%
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-3xl">{thiefRollResult.success ? '✅' : '❌'}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Slot Picker Modal */}
      {showSlotPicker !== null && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 no-print"
          onClick={() => { setShowSlotPicker(null); setSlotPickerSearch(''); }}>
          <div className="bg-parchment-50 dark:bg-gray-800 rounded-lg border-2 border-adnd-gold/50 max-w-md w-full max-h-[80vh] overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}>
            <div className="p-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-cinzel font-bold text-adnd-red dark:text-adnd-gold">
                  ⭐ Fegyver kiválasztása — Slot {showSlotPicker! + 1}
                </h3>
                <button onClick={() => { setShowSlotPicker(null); setSlotPickerSearch(''); }}
                  className="text-black hover:text-red-500 text-xl font-bold">✕</button>
              </div>
              {/* Search input */}
              <div className="relative mb-3">
                <input
                  type="text"
                  value={slotPickerSearch}
                  onChange={(e) => setSlotPickerSearch(e.target.value)}
                  placeholder="🔍 Fegyver keresése..."
                  autoFocus
                  className="input-field text-sm w-full pl-8"
                />
              </div>
              <p className="text-xs font-crimson text-black dark:text-gray-400 mb-3">
                Válassz egy fegyvert a kedvenc slotba. A már másik slotban lévő fegyverek <span className="text-gray-400">áthúzva</span> jelennek meg.
              </p>
              <div className="max-h-64 overflow-y-auto space-y-1">
                {WEAPONS
                  .filter(w => slotPickerSearch === '' || w.name.toLowerCase().includes(slotPickerSearch.toLowerCase()))
                  .map(w => {
                  const wp = proficiencies.find((p: any) => p.type === 'weapon' && p.name === w.name);
                  const wApr = calculateAttacksPerRound(w, character.class_name as any, character.level, wp?.proficiency_level);
                  const isInOtherSlot = favoriteWeapons.includes(w.id) && favoriteWeapons[showSlotPicker!] !== w.id;
                  const isInThisSlot = favoriteWeapons[showSlotPicker!] === w.id;
                  return (
                    <button
                      key={w.id}
                      onClick={() => {
                        if (!isInOtherSlot) {
                          addToSlot(showSlotPicker!, w.id);
                        }
                      }}
                      disabled={isInOtherSlot}
                      className={`w-full text-left px-3 py-2 rounded text-xs font-crimson transition-colors flex items-center gap-3 border ${
                        isInThisSlot
                          ? 'bg-adnd-gold/20 border-adnd-gold text-adnd-red dark:text-adnd-gold font-bold'
                          : isInOtherSlot
                            ? 'bg-gray-100 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700 text-gray-400 dark:text-black cursor-not-allowed line-through'
                            : 'bg-white dark:bg-gray-700/30 border-transparent text-gray-700 dark:text-gray-300 hover:bg-adnd-gold/10 hover:border-adnd-gold/30'
                      }`}
                    >
                      <span className="flex-1 font-cinzel">{w.name}</span>
                      <span className="text-gray-400">{w.damageSM}</span>
                      <span className="text-gray-400">{w.type === 'melee' ? '🗡️' : '🏹'}</span>
                      <span className="text-gray-400">{wApr}/kör</span>
                      {isInThisSlot && <span className="text-adnd-gold">✓</span>}
                      {isInOtherSlot && <span className="text-gray-400">Slot {favoriteWeapons.indexOf(w.id) + 1}</span>}
                    </button>
                  );
                })}
                {WEAPONS.filter(w => slotPickerSearch === '' || w.name.toLowerCase().includes(slotPickerSearch.toLowerCase())).length === 0 && (
                  <p className="text-center py-8 font-crimson text-gray-400">Nincs ilyen fegyver.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Combat Log */}
      <div className="card-ornate">
        <div className="flex justify-between items-center mb-3">
          <h2 className="section-title mb-0">📜 Harci Napló</h2>
          {log.length > 0 && (
            <button onClick={clearLog} className="btn-danger text-xs">🗑️ Napló Törlése</button>
          )}
        </div>

        {log.length === 0 ? (
          <p className="text-center py-8 font-crimson text-black">Még nincsenek harci bejegyzések.</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {log.map((entry) => (
              <div key={entry.id} className="combat-log-entry">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-cinzel text-xs text-black">{entry.action_type === 'attack' ? '⚔️ Támadás' : entry.action_type === 'initiative' ? '⏱️ Kezdeményezés' : '💥 Sebzés'}</span>
                    {entry.weapon_name && <span className="ml-2 text-xs font-crimson text-black">({entry.weapon_name})</span>}
                  </div>
                  <span className="text-xs font-crimson text-gray-400">
                    {new Date(entry.created_at).toLocaleString('hu-HU')}
                  </span>
                </div>
                <div className="font-crimson text-sm mt-1">
                  {entry.result}
                  {entry.natural_roll !== null && entry.natural_roll !== undefined && (
                    <span className="text-black"> (nyers: {entry.natural_roll})</span>
                  )}
                  {entry.total !== null && entry.total !== undefined && (
                    <span className="font-bold"> = {entry.total}</span>
                  )}
                  {entry.damage !== null && entry.damage !== undefined && (
                    <span className="text-red-600 dark:text-red-400 ml-2">🩸 {entry.damage}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
