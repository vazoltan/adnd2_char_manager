import type { SpellEntry } from '../rules/adnd2e';

export const CLIENT_DRUID_SPELLS: SpellEntry[] = [
  // Druid Level 1
  { id: 'animal_friendship', name: 'Állatbarátság', type: 'druid', level: 1, school: 'Bűbáj', components: 'V, S, M', castingTime: '1 rd.', range: '10 ft.', duration: 'Végleges', description: 'Egy állat (max 2 ÉK) baráttá válik és követi a druidát.' },
  { id: 'entangle', name: 'Indák', type: 'druid', level: 1, school: 'Átalakítás', components: 'V, S', castingTime: '4', range: '80 ft.', duration: '1 kör/szint', description: 'A növények megkötözik a célpontokat a területen.' },
  { id: 'faerie_fire', name: 'Tündértűz', type: 'druid', level: 1, school: 'Átalakítás', components: 'V, S', castingTime: '4', range: '40 ft.', duration: '1 kör/szint', description: 'Lény(ek) halványan világítanak. +2 THAC0, láthatatlanság megszűnik.' },
  { id: 'shillelagh', name: 'Harci bot', type: 'druid', level: 1, school: 'Átalakítás', components: 'V, S', castingTime: '2', range: 'Érintés', duration: '1 kör/szint', description: 'Egy bot +1 fegyverré változik, 2d4 sebzéssel.' },
  // Druid Level 2
  { id: 'barkskin', name: 'Fakéreg', type: 'druid', level: 2, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: 'Érintés', duration: '1 kör/szint', description: 'A céllény AC-ja 4-gyel javul (min 0), de mozgása csökken.' },
  { id: 'charm_person_mammal', name: 'Személy/emlős bűvölése', type: 'druid', level: 2, school: 'Bűbáj', components: 'V, S', castingTime: '5', range: '60 ft.', duration: '1 óra/szint', description: 'Egy humanoid vagy emlős barátságos lesz a druidához.' },
  { id: 'obscurement', name: 'Elhomályosítás', type: 'druid', level: 2, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: '0', duration: '1 kör/szint', description: 'Sűrű köd tölti be a területet, korlátozva a látást.' },
  // Druid Level 3
  { id: 'call_lightning', name: 'Villámhívás', type: 'druid', level: 3, school: 'Átalakítás', components: 'V, S', castingTime: '1 rd.', range: '40 ft.', duration: '1 kör/szint', description: 'Villám csap le az égből: 1d6/szint sebzés (max 10d6).' },
  { id: 'hold_animal', name: 'Állat feltartóztatása', type: 'druid', level: 3, school: 'Bűbáj', components: 'V, S', castingTime: '5', range: '60 ft.', duration: '1 kör/szint', description: 'Állatok (max 4 ÉK) lebénulnak a varázslat idejére.' },
  { id: 'plant_growth', name: 'Növénynövekedés', type: 'druid', level: 3, school: 'Átalakítás', components: 'V, S', castingTime: '1 rd.', range: '80 ft.', duration: 'Végleges', description: 'A növényzet sűrűn benövi a területet, lassítva az áthaladást.' },
  // Druid Level 4
  { id: 'animal_summoning_i_druid', name: 'Állatidézés I', type: 'druid', level: 4, school: 'Megidézés', components: 'V, S', castingTime: '1 rd.', range: '60 ft.', duration: '1 kör/szint', description: '1-4 állat (összesen max 4 ÉK) jön a druida segítségére.' },
  { id: 'speak_with_plants', name: 'Beszéd növényekkel', type: 'druid', level: 4, school: 'Átalakítás', components: 'V, S', castingTime: '5', range: '0', duration: '1 kör/szint', description: 'A druida kommunikálhat a növényekkel.' },
  { id: 'sticks_to_snakes', name: 'Botok kígyóvá', type: 'druid', level: 4, school: 'Átalakítás', components: 'V, S, M', castingTime: '4', range: '30 ft.', duration: '1 kör/szint', description: 'Botok vagy gallyak kígyókká változnak a druida irányítása alatt.' },
  // Druid Level 5
  { id: 'insect_plague', name: 'Rovarcsapás', type: 'druid', level: 5, school: 'Megidézés', components: 'V, S, M', castingTime: '1 rd.', range: '0', duration: '1 kör/szint', description: 'Hatalmas rovarraj borít be egy területet, 1 pont/kör sebzés.' },
  { id: 'moonbeam', name: 'Holdfény', type: 'druid', level: 5, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: '50 ft.', duration: '1 kör/szint', description: 'Holdfényoszlop: alakváltók 4d4, élőholt 2d4 sebzést szenved.' },
  { id: 'wall_of_fire', name: 'Tűzfal', type: 'druid', level: 5, school: 'Boszorkányság', components: 'V, S, M', castingTime: '5', range: '30 ft.', duration: '1 kör/szint', description: 'Lángoló fal: 2d4+1 sebzés/kör, élőholt 3d6.' },
];
