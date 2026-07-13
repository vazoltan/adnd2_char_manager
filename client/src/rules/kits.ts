/**
 * AD&D 2E Kaszt-kitek / Alkasztok
 * A PHB és kiegészítő könyvek alapján (Complete Handbook sorozat)
 */

export interface KitCombatBonuses {
  attackBonus?: number;     // THAC0 bonus (positive = better)
  damageBonus?: number;     // Extra damage
  acBonus?: number;         // AC adjustment (negative = better AC)
  initiativeBonus?: number; // Initiative modifier (negative = acts earlier)
  armorInitiativePenalty?: number; // Initiative penalty when wearing any armor (positive = slower)
  extraWeaponSlots?: number;
}

export interface KitSpecialAbility {
  id: string;
  name: string;
  description: string;
  attackBonus: number;
  damageBonus: number;
  acBonus: number;
  durationLabel: string;
}

export interface KitArmorRestriction {
  maxArmorAC: number;   // Minimum allowed baseAC (lower = heavier armor)
  label: string;         // Human-readable restriction label
}

export interface Kit {
  id: string;
  name: string;
  description: string;
  effects: string[];
  startingEquipment: string[];
  combatBonuses: KitCombatBonuses;
  specialAbility?: KitSpecialAbility;
  armorRestriction?: KitArmorRestriction;
}

export const CLASS_KITS: Record<string, Kit[]> = {
  fighter: [
    {
      id: 'swashbuckler',
      name: 'Vívómester',
      description: 'Könnyű vértezetű, elegáns harcos, aki az ügyességre és a villámgyors pengeforgatásra esküszik.',
      effects: ['+1 támadás közelharcban', 'Csak könnyű vértezet (max bőrpáncél)', '2 extra fegyverképzettség'],
      startingEquipment: ['Tőrkard (rapier)', 'Kivert bőr páncél', 'Tőr', 'Hétköznapi ruha', '1d4 arany'],
      combatBonuses: { attackBonus: 1, initiativeBonus: -1, extraWeaponSlots: 2 },
      armorRestriction: { maxArmorAC: 7, label: 'Csak könnyű vértezet (max bőrpáncél)' },
      specialAbility: {
        id: 'parry', name: 'Védőállás',
        description: 'Tőrpárba: +2 AC védelem, de -1 támadás. A következő támadásra koncentrál a védelemre.',
        attackBonus: -1, damageBonus: 0, acBonus: -2, durationLabel: '1 támadás',
      },
    },
    {
      id: 'mercenary',
      name: 'Zsoldos',
      description: 'Hivatásos katona, aki a fegyelemre és a harctéri sokoldalúságra épít.',
      effects: ['+1 THAC0 10. szintig', 'Kettős fegyverképzettség kezdetben', 'Gyakori munkaadók elérhetősége'],
      startingEquipment: ['Csatabárd', 'Láncing', 'Pajzs', 'Tőr', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { attackBonus: 1, extraWeaponSlots: 2 },
    },
    {
      id: 'gladiator',
      name: 'Gladiátor',
      description: 'Arena-harcos, aki a tömeg szórakoztatására és különleges mutatványokra specializálódott.',
      effects: ['+2 bemutatóra dobás', 'Egyedi harci manőverek', 'Ismerik és tisztelik az arenákban'],
      startingEquipment: ['Hosszú kard', 'Csontból készült pajzs', 'Hajnalcsillag', 'Tőr', 'Díszes ruha', '1d6 arany'],
      combatBonuses: { attackBonus: 1, damageBonus: 1, initiativeBonus: -1 },
    },
    {
      id: 'berserker',
      name: 'Berszerk',
      description: 'Dühöngő harcos, aki csata közben elveszti az irányítást és mindent elpusztít maga körül.',
      effects: ['Frenzy: +2 támadás, +2 sebzés, -4 AC', 'Nem használhat pajzsot frenzy közben', 'Frenzy után 1 körig nem cselekszik', 'Nehéz páncélban +1 kezdeményezés büntetés'],
      startingEquipment: ['Nagy fejsze', 'Rejtett páncél', 'Tőr', 'Hétköznapi ruha', '1d4 arany'],
      combatBonuses: { armorInitiativePenalty: 1 },
      specialAbility: {
        id: 'frenzy', name: 'Berszerk Düh',
        description: 'Dühroham: +2 támadás, +2 sebzés, de -4 AC. Pajzs nem használható. Dühroham után 1 körig nem cselekszik.',
        attackBonus: 2, damageBonus: 2, acBonus: -4, durationLabel: '1 harci kör',
      },
    },
    {
      id: 'peasant',
      name: 'Paraszt',
      description: 'Egyszerű földműves, aki kénytelen volt felvenni a fegyvert.',
      effects: ['+1 napidíj', 'Olcsóbb ellátmány', 'Természetes jártasság a vidéken'],
      startingEquipment: ['Bunkó', 'Bőrvért', 'Dárda', 'Parittya + kövek', 'Földműves ruha', '3d4 arany'],
      combatBonuses: {},
    },
  ],

  mage: [
    {
      id: 'elementalist',
      name: 'Elementalista',
      description: 'Az elemi erők specialistája — egyetlen elemet választ (tűz, víz, levegő, föld) és arra összpontosít.',
      effects: ['+1 elemi varázslat sebzés/hatás', 'Csak egy elem iskolájából tanulhat', 'Különleges elemi képességek magas szinten'],
      startingEquipment: ['Bot', 'Varázskönyv', 'Varázsló köpeny', 'Tőr', '2d4 arany'],
      combatBonuses: {},
    },
    {
      id: 'witch',
      name: 'Boszorkány',
      description: 'Falusi vagy vadon élő varázsló, aki a népi hagyományokat és az akadémiai mágiát ötvözi.',
      effects: ['Bűjölés +10%', 'Természetes környezetben +1 varázslatszint', 'Kisebb rontások és átkok'],
      startingEquipment: ['Bot', 'Varázskönyv', 'Bőr köpeny', 'Tőr', 'Füvészekészlet', '2d4 arany'],
      combatBonuses: {},
    },
    {
      id: 'abjurer',
      name: 'Védőmágus',
      description: 'A védelem iskolájának specialistája, aki pajzsokat és gátakat hoz létre.',
      effects: ['Védelem iskola: +2 varázslatszint bónusz', 'Egy másik iskola tiltott', '+2 mágikus védelem'],
      startingEquipment: ['Bot', 'Varázskönyv', 'Varázsló köpeny', 'Tőr', 'Védő amulett', '2d4 arany'],
      combatBonuses: { acBonus: -2 },
    },
    {
      id: 'conjurer',
      name: 'Idéző',
      description: 'Lényeket és tárgyakat idéz elő a semmiből.',
      effects: ['Megidézés iskola: +2 varázslatszint bónusz', 'Egy másik iskola tiltott', 'Állandó kis idézett lény'],
      startingEquipment: ['Bot', 'Varázskönyv', 'Varázsló köpeny', 'Tőr', 'Idéző kör', '2d4 arany'],
      combatBonuses: {},
    },
    {
      id: 'specialist_other',
      name: 'Egyéb specialista',
      description: 'Válassz iskolát: Jóslás, Illúzió, Boszorkányság, Nekromancia vagy Átalakítás.',
      effects: ['Választott iskola: +2 varázslatszint bónusz', 'Egy másik iskola tiltott', 'Speciális képességek'],
      startingEquipment: ['Bot', 'Varázskönyv', 'Varázsló köpeny', 'Tőr', '2d4 arany'],
      combatBonuses: {},
    },
  ],

  priest: [
    {
      id: 'war_priest',
      name: 'Harcos-pap',
      description: 'Istene harcos oldalának szolgálója, aki a harcot és a hitet ötvözi.',
      effects: ['+1 THAC0 every 3 levels', 'Közepes vértezet (max láncing)', 'Korábbi harci képességek'],
      startingEquipment: ['Gyalogos buzogány', 'Láncing', 'Pajzs', 'Tőr', 'Papi szimbólum', 'Hétköznapi ruha', '2d4 arany'],
      combatBonuses: { attackBonus: 1 },
      armorRestriction: { maxArmorAC: 4, label: 'Közepes vértezet (max láncing)' },
    },
    {
      id: 'scholar',
      name: 'Tudós-pap',
      description: 'A vallási tudományok és az ősi bölcsesség kutatója.',
      effects: ['+2 nem-fegyveres képzettség slot', 'Könyvtárakban +2 kutatás', 'Több varázslat memorizálható'],
      startingEquipment: ['Bunkó', 'Bőrvért', 'Pajzs', 'Tőr', 'Papi szimbólum', 'Könyvtekercs', '2d4 arany'],
      combatBonuses: {},
    },
    {
      id: 'healer',
      name: 'Gyógyító',
      description: 'Az élet és a gyógyítás szolgálója, aki sebeket és betegségeket orvosol.',
      effects: ['+2 gyógyítás sebzés', 'Gyógyító varázslatok +50% hatásfok', 'Betegség- és méreg-immunitás'],
      startingEquipment: ['Bot', 'Bőrvért', 'Pajzs', 'Gyógyító készlet', 'Papi szimbólum', 'Hétköznapi ruha', '2d4 arany'],
      combatBonuses: {},
    },
    {
      id: 'gadgeteer',
      name: 'Találmányos',
      description: 'Isteni hatalmának technikai eszközökön keresztüli kifejezője.',
      effects: ['Saját liturgikus tárgyak készítése', '+1 varázslat/nap', 'Vallási szimbólumok érzékelése'],
      startingEquipment: ['Gyalogos buzogány', 'Láncing', 'Pajzs', 'Tőr', 'Papi szimbólum', 'Szerszámkészlet', '2d4 arany'],
      combatBonuses: {},
    },
    {
      id: 'patriarch',
      name: 'Főpap',
      description: 'A vallási közösség vezetője, aki papjai élén áll.',
      effects: ['+1 hűséges követő/5 szint', 'Több ima/nap', 'Ritualizált varázslatok'],
      startingEquipment: ['Gyalogos buzogány', 'Lemezvértezet', 'Pajzs', 'Tőr', 'Papi szimbólum', 'Díszes ruha', '5d4 arany'],
      combatBonuses: { damageBonus: 1 },
    },
  ],

  rogue: [
    {
      id: 'assassin',
      name: 'Bérgyilkos',
      description: 'Professzionális orgyilkos, aki a rejtőzködésre és a pontos csapásokra specializálódott.',
      effects: ['Célzott támadás: x4 sebzés', 'Mérgezés ismerete', 'Alvilági kapcsolatok'],
      startingEquipment: ['Rövid kard', 'Kivert bőr', 'Tőr (2 db)', 'Méregkészlet', 'Fekete köpeny', '1d6 arany'],
      combatBonuses: { attackBonus: 2, damageBonus: 1, initiativeBonus: -1 },
      specialAbility: {
        id: 'backstab', name: 'Hátbatámadás',
        description: 'Rejtőzködésből: x2 sebzés. A meglepetés első fordulójában alkalmazható.',
        attackBonus: 0, damageBonus: 4, acBonus: 0, durationLabel: '1 támadás',
      },
    },
    {
      id: 'acrobat',
      name: 'Akrobata',
      description: 'Ügyességi specialista, aki az egyensúlyra és a tornára épít.',
      effects: ['+2 falmászás', 'Tűzönugrás', 'Könnyű vértezetben is mozoghat mint öltözetlen'],
      startingEquipment: ['Tőrkard (rapier)', 'Pikkelypáncél', 'Tőr (2 db)', 'Akrobata készlet', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { acBonus: -1, initiativeBonus: -1 },
    },
    {
      id: 'bounty_hunter',
      name: 'Fejvadász',
      description: 'Keresett személyek elfogására specializálódott.',
      effects: ['Nyomkövetés +20%', 'Csapda készítés', 'Kettős jutalom élve elfogásért'],
      startingEquipment: ['Hosszú kard', 'Bőrvért', 'Tőr', 'Csapdakészlet', 'Kötelek', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { attackBonus: 1, initiativeBonus: -1 },
    },
    {
      id: 'charlatan',
      name: 'Szélhámos',
      description: 'Mesteri álcázó és manipulátor, aki az emberek bizalmával játszik.',
      effects: ['Álcázás +20%', 'Meggyőzés +10%', 'Hamis iratok készítése'],
      startingEquipment: ['Tőrkard (rapier)', 'Pikkelypáncél', 'Tőr', 'Álcázó készlet', 'Díszes ruha', 'Hamis iratok', '2d6 arany'],
      combatBonuses: {},
    },
    {
      id: 'smuggler',
      name: 'Csempész',
      description: 'Tiltott áruk szállítója, aki a hatóságok elől rejtőzik.',
      effects: ['Rejtőzködés +10%', 'Csempészés +20%', 'Kikötői kapcsolatok'],
      startingEquipment: ['Rövid kard', 'Bőrvért', 'Tőr', 'Csempész zseb', 'Kötél', 'Hétköznapi ruha', '2d6 arany'],
      combatBonuses: {},
    },
  ],

  paladin: [
    {
      id: 'cavalier',
      name: 'Lovag',
      description: 'Lovagiasságra és lovagias harcra esküdött harcos.',
      effects: ['Lovaglás +2', 'Pajzsdobás +1', 'Harcos képzettségek korábban'],
      startingEquipment: ['Hosszú kard', 'Lemezvértezet', 'Pajzs', 'Tőr', 'Díszes köpeny', '1d6 arany'],
      combatBonuses: { attackBonus: 1, acBonus: -1 },
      specialAbility: {
        id: 'challenge', name: 'Lovagi Kihívás',
        description: 'Kihívás: +2 támadás a kihívott cél ellen, de más célokra nem kap bónuszt.',
        attackBonus: 2, damageBonus: 0, acBonus: 0, durationLabel: '1 harci kör',
      },
    },
    {
      id: 'inquisitor',
      name: 'Inkvizítor',
      description: 'Az eretnekség és a gonosz elleni harcos a saját egyházán belül.',
      effects: ['Gonosz érzékelés +30 láb', 'Hitetlenek ellen +2 támadás', 'Kihallgatás képesség'],
      startingEquipment: ['Hosszú kard', 'Lemezvértezet', 'Pajzs', 'Tőr', 'Inkvizítor jelvény', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { attackBonus: 2 },
    },
    {
      id: 'undeadhunter',
      name: 'Élőholt-vadász',
      description: 'Az élőholtak elpusztítására specializálódott paladin.',
      effects: ['Élőholtak ellen +2 támadás', 'Turn undead mint pap', '+1 naponta gyógyítás'],
      startingEquipment: ['Kétkezes kard', 'Lemezvértezet', 'Pajzs', 'Tőr', 'Szent víz', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { attackBonus: 2, damageBonus: 1 },
    },
    {
      id: 'chevalier',
      name: 'Szellemi Lovag',
      description: 'Egy adott ügynek szentelt paladin, aki a legnagyobb áldozatokra is hajlandó.',
      effects: ['Kettős harci képzettség', '+2 mentődobás', 'Állhatatosság: félelem- és bűbáj-ellenállás'],
      startingEquipment: ['Hosszú kard', 'Alabárd', 'Lemezvértezet', 'Pajzs', 'Tőr', 'Díszes köpeny', '2d6 arany'],
      combatBonuses: { attackBonus: 2, acBonus: -2 },
    },
  ],

  ranger: [
    {
      id: 'beastmaster',
      name: 'Állatidomár',
      description: 'A vadon állataival mély kapcsolatot ápoló vándor.',
      effects: ['Állat követő (kisebb vadállat)', '+2 vadállatokkal kommunikáció', 'Természetes jártasság az erdőben'],
      startingEquipment: ['Hosszú kard', 'Kivert bőr', 'Tőr', 'Hosszú íj + 20 nyíl', 'Kötelek', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { attackBonus: 1 },
    },
    {
      id: 'pathfinder',
      name: 'Nyomkereső',
      description: 'A vadonban való eligazodás és nyomkövetés mestere.',
      effects: ['Nyomkövetés +30%', 'Terep-észlelés +2', 'Élelem- és vízkeresés automatikus'],
      startingEquipment: ['Hosszú kard', 'Kivert bőr', 'Tőr', 'Hosszú íj + 20 nyíl', 'Túlélő készlet', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { attackBonus: 1 },
    },
    {
      id: 'guardian',
      name: 'Őrző',
      description: 'Egy adott terület — erdő, határ, szent hely — kitartó védelmezője.',
      effects: ['Terület-ismeret +50%', 'Csapdaépítés', 'Védelmi pozícióban +2 AC'],
      startingEquipment: ['Hosszú kard', 'Kivert bőr', 'Tőr', 'Csapdakészlet', 'Lándzsa', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { acBonus: -2 },
    },
    {
      id: 'farslayer',
      name: 'Távoli Vadász',
      description: 'Íjászspecialista, aki a nagy távolságból való vadászatot művészi szintre emeli.',
      effects: ['Íj +2 támadás', 'Több lőszer hordása', 'Célzás 1 körrel gyorsabb'],
      startingEquipment: ['Rövid kard', 'Kivert bőr', 'Tőr', 'Hosszú íj + 40 nyíl', 'Íjtok', 'Hétköznapi ruha', '1d6 arany'],
      combatBonuses: { attackBonus: 2 },
    },
  ],

  bard: [
    {
      id: 'jester',
      name: 'Udvari Bolond',
      description: 'A humor és a figyelemelterelés művésze, aki nevetéssel és tréfával éri el céljait.',
      effects: ['Elterelés +20%', 'Meggyőzés +10%', 'Fegyveres harcban -1 THAC0'],
      startingEquipment: ['Tőrkard (rapier)', 'Láncing', 'Tőr', 'Díszes jelmez', 'Hangszerek', '2d6 arany'],
      combatBonuses: { attackBonus: -1 },
    },
    {
      id: 'skald',
      name: 'Énekmondó',
      description: 'Hőseposzokat és csataénekeket éneklő harcos-bárd, aki szavakkal inspirálja szövetségeseit.',
      effects: ['Harcos képzettségek', 'Bárdikálás: +1 támadás szövetségeseknek', 'Ellenségek megfélemlítése'],
      startingEquipment: ['Csatabárd', 'Láncing', 'Pajzs', 'Tőr', 'Dob', 'Hétköznapi ruha', '2d6 arany'],
      combatBonuses: { attackBonus: 1, initiativeBonus: -1 },
    },
    {
      id: 'chanter',
      name: 'Énekes',
      description: 'Az ősi dalok és mondák őrzője, aki dallamokon keresztül varázsol.',
      effects: ['Minden iskolából +1 varázslatszint', 'Közös éneklés +2 varázslatszint', 'Történeti kutatás +20%'],
      startingEquipment: ['Tőrkard (rapier)', 'Láncing', 'Tőr', 'Hosszú íj + 10 nyíl', 'Lant', 'Hétköznapi ruha', '2d6 arany'],
      combatBonuses: {},
    },
    {
      id: 'gallant',
      name: 'Hősszerelmes',
      description: 'Lovagiasságra törekvő bárd, aki szép szavakkal és nemes cselekedetekkel hódít.',
      effects: ['Romantikus kapcsolatok +20%', 'Bárdikálás +1', 'Harci képességek korábban'],
      startingEquipment: ['Tőrkard (rapier)', 'Bőrvért', 'Tőr', 'Virágcsokor', 'Díszes ruha', '2d6 arany'],
      combatBonuses: { attackBonus: 1 },
    },
  ],

  druid: [
    {
      id: 'shapeshifter',
      name: 'Alakváltó',
      description: 'Az állatformába változás képességére specializálódott druida.',
      effects: ['Gyakoribb alakváltás (2x/nap)', 'További formák (nagyobb állatok)', 'Természetes AC az állat formában is'],
      startingEquipment: ['Sarló', 'Bőrvért', 'Fapajzs', 'Tőr', 'Természetes anyagok', 'Hétköznapi ruha', '2d4 arany'],
      combatBonuses: { acBonus: -2 },
      specialAbility: {
        id: 'defend', name: 'Védelmi Pozíció',
        description: 'Védekezés: +4 AC, de nem támadhat ebben a körben.',
        attackBonus: -4, damageBonus: 0, acBonus: -4, durationLabel: '1 kör',
      },
    },
    {
      id: 'guardian_druid',
      name: 'Őrző',
      description: 'Egy szent hely vagy ókori természetistenség kitartó védelmezője.',
      effects: ['Szenthelyen +2 AC', '+2 természetes lények ellen', 'Csapdaépítés a területen'],
      startingEquipment: ['Handzsár', 'Bőrvért', 'Fapajzs', 'Tőr', 'Szent növény', 'Hétköznapi ruha', '2d4 arany'],
      combatBonuses: { acBonus: -2, attackBonus: 2 },
    },
    {
      id: 'totemist',
      name: 'Totemista',
      description: 'Egy adott állat totem szellemével áll kapcsolatban.',
      effects: ['Totem állat képességei részben', '+1 természetes lény felismerés', 'Törzsi kapcsolatok'],
      startingEquipment: ['Bot', 'Bőrvért', 'Fapajzs', 'Tőr', 'Totem tárgy', 'Hétköznapi ruha', '2d4 arany'],
      combatBonuses: { attackBonus: 1 },
    },
    {
      id: 'alpha',
      name: 'Alfa',
      description: 'A druidák közösségének vezetőjelöltje, aki a természet törvényeit testesíti meg.',
      effects: ['Felsőbbrendű természetes lényekkel kommunikáció', '+1 druida rang', 'Rituális varázslatok'],
      startingEquipment: ['Handzsár', 'Láncing', 'Fapajzs', 'Tőr', 'Druida jelvény', 'Díszes köpeny', '3d4 arany'],
      combatBonuses: { damageBonus: 1 },
    },
  ],
};

/** Elérhető kit-ek egy adott kaszthoz */
export function getKitsForClass(classId: string): Kit[] {
  return CLASS_KITS[classId] || [];
}

/** Visszaadja a kit harci bónuszait */
export function getKitCombatBonuses(classId: string, kitId: string): KitCombatBonuses {
  if (!kitId) return {};
  const kits = CLASS_KITS[classId] || [];
  const kit = kits.find(k => k.id === kitId);
  return kit?.combatBonuses || {};
}
