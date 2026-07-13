import type { Spell } from '../rules/adnd2e';

export const DRUID_SPELLS: Spell[] = [
  // ═══════════════════════════════════════════
  // Druid Spells - Level 1 (8 spells)
  // ═══════════════════════════════════════════
  { id: 'animal_friendship', name: 'Állatbarátság', type: 'druid', level: 1, school: 'Bűbáj', components: 'V, S, M', castingTime: '1 rd.', range: '10 ft.', duration: 'Permanent', area: '1 animal', save: 'None', description: 'Egy állat (max 2 ÉK) baráttá válik és követi a druidát.' },
  { id: 'detect_snares_pits', name: 'Csapda és verem érzékelése', type: 'druid', level: 1, school: 'Jóslás', components: 'V, S', castingTime: '1 rd.', range: '20 ft./level', duration: '2 rd./level', area: '10 ft./level path', save: 'None', description: 'Érzékeli a természetes csapdákat, vermeket és csapdahálókat.' },
  { id: 'entangle', name: 'Indák', type: 'druid', level: 1, school: 'Átalakítás', components: 'V, S', castingTime: '4', range: '80 ft.', duration: '1 rd./level', area: '40 ft. radius', save: '1/2', description: 'A növények megkötözik a célpontokat a területen (fél mentővel menekülhetnek).' },
  { id: 'faerie_fire', name: 'Tündértűz', type: 'druid', level: 1, school: 'Átalakítás', components: 'V, S', castingTime: '4', range: '40 ft.', duration: '1 rd./level', area: '10 ft. cube/level', save: 'None', description: 'Lény(ek) halványan világítanak. +2 THAC0 ellenük, láthatatlanság megszűnik.' },
  { id: 'invisibility_to_animals', name: 'Láthatatlanság állatok előtt', type: 'druid', level: 1, school: 'Átalakítás', components: 'V, S, M', castingTime: '4', range: 'Touch', duration: '1 turn/level', area: '1 creature', save: 'None', description: 'A céllény láthatatlan állatok és hülyébb lények számára.' },
  { id: 'locate_animals_plants', name: 'Állatok/növények keresése', type: 'druid', level: 1, school: 'Jóslás', components: 'V, S, M', castingTime: '1 rd.', range: '0 ft.', duration: '1 rd./level', area: '2 mi./level', save: 'None', description: 'A druida meghatározza egy ismert állatfajta vagy növény irányát.' },
  { id: 'pass_without_trace', name: 'Nyom nélkül', type: 'druid', level: 1, school: 'Átalakítás', components: 'V, S, M', castingTime: '1 rd.', range: 'Touch', duration: '1 turn/level', area: '1 creature', save: 'None', description: 'A célpont nem hagy nyomot a természetben.' },
  { id: 'shillelagh', name: 'Harci bot', type: 'druid', level: 1, school: 'Átalakítás', components: 'V, S', castingTime: '2', range: 'Touch', duration: '1 rd./level', area: '1 club/quarterstaff', save: 'None', description: 'Egy bot +1 fegyverré változik, 2d4 sebzéssel.' },

  // ═══════════════════════════════════════════
  // Druid Spells - Level 2 (8 spells)
  // ═══════════════════════════════════════════
  { id: 'animal_messenger', name: 'Állat hírvivő', type: 'druid', level: 2, school: 'Bűbáj', components: 'V, S, M', castingTime: '1 rd.', range: '10 ft.', duration: '1 day/level', area: '1 small animal', save: 'None', description: 'Egy kis állat (pl. madár) elvisz egy rövid üzenetet a megadott helyre.' },
  { id: 'barkskin', name: 'Fakéreg', type: 'druid', level: 2, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: 'Touch', duration: '1 rd./level', area: '1 creature', save: 'None', description: 'A céllény AC-ja 4-gyel javul (min 0), de mozgása 1/3-dal csökken.' },
  { id: 'charm_person_mammal', name: 'Személy/emlős bűvölése', type: 'druid', level: 2, school: 'Bűbáj', components: 'V, S', castingTime: '5', range: '60 ft.', duration: '1 hr./level', area: '1 humanoid/mammal', save: 'Neg.', description: 'Egy humanoid vagy emlős barátságos lesz a druidához.' },
  { id: 'dust_devil', name: 'Porördög', type: 'druid', level: 2, school: 'Megidézés', components: 'V, S', castingTime: '3', range: '30 ft.', duration: '1 rd./level', area: 'Special', save: 'None', description: 'Apró forgószél kelt porfelhőt, -2 THAC0 büntetés az ellenségeknek.' },
  { id: 'fire_trap', name: 'Tűzcsapda', type: 'druid', level: 2, school: 'Átalakítás', components: 'V, S, M', castingTime: '1 turn', range: 'Touch', duration: 'Permanent', area: '1 object', save: '1/2', description: 'Egy tárgy felrobban kinyitáskor: 1d4+1/tűz sebzés/szint (max 5d4).' },
  { id: 'obscurement', name: 'Elhomályosítás', type: 'druid', level: 2, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: '0 ft.', duration: '1 rd./level', area: '10 ft. cube/level', save: 'None', description: 'Sűrű köd tölti be a területet, korlátozva a látást.' },
  { id: 'snake_charm', name: 'Kígyóbűvölés', type: 'druid', level: 2, school: 'Bűbáj', components: 'V, S', castingTime: '5', range: '30 ft.', duration: '1d4+1 rd.', area: '1-8 snakes', save: 'Special', description: 'Kígyók hipnotizálása: 1d4+1 körig nem támadnak.' },
  { id: 'warp_wood', name: 'Fa vetemedése', type: 'druid', level: 2, school: 'Átalakítás', components: 'V, S', castingTime: '4', range: '10 ft.', duration: 'Permanent', area: '1 object', save: 'None', description: 'Egy fa tárgy (nyílpuska, lándzsa, bot) elgörbül és használhatatlanná válik.' },

  // ═══════════════════════════════════════════
  // Druid Spells - Level 3 (8 spells)
  // ═══════════════════════════════════════════
  { id: 'call_lightning', name: 'Villámhívás', type: 'druid', level: 3, school: 'Átalakítás', components: 'V, S', castingTime: '1 rd.', range: '40 ft.', duration: '1 rd./level', area: '10 ft. radius', save: '1/2', description: 'Villám csap le az égből: 1d6/szint sebzés (max 10d6), 1 villám/kör.' },
  { id: 'hold_animal', name: 'Állat feltartóztatása', type: 'druid', level: 3, school: 'Bűbáj', components: 'V, S', castingTime: '5', range: '60 ft.', duration: '1 rd./level', area: '1-4 animals', save: 'Neg.', description: 'Állatok (max 4 ÉK) lebénulnak a varázslat idejére.' },
  { id: 'meld_into_stone', name: 'Kőbe olvadás', type: 'druid', level: 3, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: 'Touch', duration: '1 rd./level', area: 'Self', save: 'None', description: 'A druida beleolvad egy kősziklába, láthatatlan és sebezhetetlen.' },
  { id: 'plant_growth', name: 'Növénynövekedés', type: 'druid', level: 3, school: 'Átalakítás', components: 'V, S', castingTime: '1 rd.', range: '80 ft.', duration: 'Permanent', area: '20 ft. cube/level', save: 'None', description: 'A növényzet sűrűn benövi a területet, lassítva az áthaladást.' },
  { id: 'spike_growth', name: 'Tüskés növekedés', type: 'druid', level: 3, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: '60 ft.', duration: '1 turn/level', area: '10 ft. radius/level', save: 'None', description: 'A talaj tüskévé válik: 1d4 sebzés/kör + mozgás fele.' },
  { id: 'summon_insects', name: 'Rovaridézés', type: 'druid', level: 3, school: 'Megidézés', components: 'V, S, M', castingTime: '1 rd.', range: '30 ft.', duration: '1 rd./level', area: '5 ft. radius/level', save: 'None', description: 'Rovarraj támadja a területen lévőket: 1 pont sebzés/kör, varázslás 50% eséllyel meghiúsul.' },
  { id: 'tree_shape', name: 'Fa alak', type: 'druid', level: 3, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: 'Touch', duration: '1 hr./level', area: 'Self', save: 'None', description: 'A druida kis/közepes fává változik, teljesen felismerhetetlen.' },
  { id: 'water_breathing', name: 'Vízi légzés', type: 'druid', level: 3, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: 'Touch', duration: '1 rd./level', area: '1 creature', save: 'None', description: 'A célpont víz alatt is lélegezhet a varázslat idejéig.' },

  // ═══════════════════════════════════════════
  // Druid Spells - Level 4 (8 spells)
  // ═══════════════════════════════════════════
  { id: 'animal_summoning_i_druid', name: 'Állatidézés I', type: 'druid', level: 4, school: 'Megidézés', components: 'V, S', castingTime: '1 rd.', range: '60 ft.', duration: '1 rd./level', area: '1-4 animals', save: 'None', description: '1-4 állat (összesen max 4 ÉK) jön a druida segítségére.' },
  { id: 'control_temperature', name: 'Hőmérséklet szabályozása', type: 'druid', level: 4, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: '0 ft.', duration: '1 turn/level', area: '10 ft. radius', save: 'None', description: 'A hőmérséklet 30°F-kal (17°C) nő vagy csökken a körzetben.' },
  { id: 'giant_insect', name: 'Óriás rovar', type: 'druid', level: 4, school: 'Átalakítás', components: 'V, S, M', castingTime: '1 rd.', range: '30 ft.', duration: '1 rd./level', area: '1-4 insects', save: 'None', description: 'Kis rovarok óriás méretűvé nőnek és engedelmeskednek a druidának.' },
  { id: 'plant_door', name: 'Növényajtó', type: 'druid', level: 4, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: 'Touch', duration: '1 turn/level', area: '1 tree', save: 'None', description: 'Egy fa törzsében átjáró nyílik, amelyen keresztül lehet közlekedni.' },
  { id: 'produce_fire', name: 'Tűzteremtés', type: 'druid', level: 4, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: '0 ft.', duration: '1 rd./level', area: '5 ft. radius', save: 'None', description: 'Tűz keletkezik a levegőből: 1d4+1 sebzés a körzetben.' },
  { id: 'speak_with_plants', name: 'Beszéd növényekkel', type: 'druid', level: 4, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: '0 ft.', duration: '1 rd./level', area: '30 ft. radius', save: 'None', description: 'A druida kommunikálhat a növényekkel, információkat kérhet tőlük.' },
  { id: 'sticks_to_snakes', name: 'Botok kígyóvá', type: 'druid', level: 4, school: 'Átalakítás', components: 'V, S, M', castingTime: '4', range: '30 ft.', duration: '1 rd./level', area: '1d4+1 sticks', save: 'None', description: 'Botok vagy gallyak kígyókká változnak a druida irányítása alatt.' },
  { id: 'repel_insects', name: 'Rovarűzés', type: 'druid', level: 4, school: 'Bűbáj', components: 'V, S, M', castingTime: '5', range: '0 ft.', duration: '1 turn/level', area: '10 ft. radius', save: 'None', description: 'A rovarok és hasonló lények nem közelíthetik meg a druidát.' },

  // ═══════════════════════════════════════════
  // Druid Spells - Level 5 (8 spells)
  // ═══════════════════════════════════════════
  { id: 'animal_summoning_ii_druid', name: 'Állatidézés II', type: 'druid', level: 5, school: 'Megidézés', components: 'V, S', castingTime: '1 rd.', range: '60 ft.', duration: '1 rd./level', area: '1-4 animals', save: 'None', description: '1-4 állat (összesen max 8 ÉK) jön a druida segítségére.' },
  { id: 'insect_plague', name: 'Rovarcsapás', type: 'druid', level: 5, school: 'Megidézés', components: 'V, S, M', castingTime: '1 rd.', range: '0 ft.', duration: '1 rd./level', area: '60 ft. radius', save: 'None', description: 'Hatalmas rovarraj (szöcske, sáska) borít be egy területet, 1 pont/kör sebzés, varázslás 80% eséllyel meghiúsul.' },
  { id: 'moonbeam', name: 'Holdfény', type: 'druid', level: 5, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: '50 ft.', duration: '1 rd./level', area: '5 ft. radius', save: 'Special', description: 'Holdfényoszlop: alakváltók 4d4 sebzést szenvednek, élőholt 2d4.' },
  { id: 'pass_plant', name: 'Növényen áthaladás', type: 'druid', level: 5, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: 'Touch', duration: '1 rd./level', area: '1-4 creatures', save: 'None', description: 'Lények áthaladhatnak fákon, bokrokon, indákon akadálytalanul.' },
  { id: 'wall_of_fire', name: 'Tűzfal', type: 'druid', level: 5, school: 'Boszorkányság', components: 'V, S, M', castingTime: '5', range: '30 ft.', duration: '1 rd./level', area: '20 ft. wall', save: 'None', description: 'Lángoló fal: 2d4+1 sebzés/kör, élőholt 3d6, +1d4/szint (max +4d4).' },
  { id: 'cloudburst', name: 'Felhőszakadás', type: 'druid', level: 5, school: 'Átalakítás', components: 'V, S', castingTime: '1 rd.', range: '40 ft./level', duration: '1 turn/level', area: '20 ft. radius/level', save: 'None', description: 'Hirtelen felhőszakadás: tüzeket elolt, látást csökkenti, mozgást lassítja.' },
  { id: 'animal_growth', name: 'Állatnövesztés', type: 'druid', level: 5, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: '40 ft.', duration: '1 rd./level', area: '1-4 animals', save: 'None', description: 'Állatok mérete és ÉK-je megduplázódik, sebzésük +1d4-gyel nő.' },
  { id: 'commune_with_nature', name: 'Egyesülés a természettel', type: 'druid', level: 5, school: 'Jóslás', components: 'V, S', castingTime: '1 turn', range: '0 ft.', duration: 'Instant', area: 'Self', save: 'None', description: 'A druida 3 kérdést tehet fel a természet erőiről szintenként.' },
];
