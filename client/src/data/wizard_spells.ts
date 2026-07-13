import type { SpellEntry } from '../rules/adnd2e';

export const CLIENT_WIZARD_SPELLS: SpellEntry[] = [
  // Wizard Level 1
  { id: 'magic_missile', name: 'Varázslövedék', type: 'wizard', level: 1, school: 'Boszorkányság', components: 'V, S', castingTime: '1', range: '60 láb', duration: 'Azonnali', description: '1d4+1 sebzés célpontra. +1 varázslat szintenként (max 5).' },
  { id: 'shield', name: 'Pajzs', type: 'wizard', level: 1, school: 'Megidézés', components: 'V, S', castingTime: '1', range: '0', duration: '1 kör/szint', description: '+4 AC bónusz a varázslóra.' },
  { id: 'burning_hands', name: 'Égő kezek', type: 'wizard', level: 1, school: 'Boszorkányság', components: 'V, S', castingTime: '1', range: '0', duration: 'Azonnali', description: '1d4+1/tűz sebzés a kúp területén.' },
  { id: 'feather_fall', name: 'Tollas esés', type: 'wizard', level: 1, school: 'Átalakítás', components: 'V', castingTime: '1', range: '30 láb', duration: '1 kör/szint', description: 'Lassú esés, nincs esési sebzés.' },
  { id: 'detect_magic', name: 'Mágiaérzékelés', type: 'wizard', level: 1, school: 'Jóslás', components: 'V, S', castingTime: '1', range: '0', duration: '2 kör/szint', description: 'Érzékeli mágikus tárgyakat és lényeket.' },
  { id: 'charm_person', name: 'Személy bűvölése', type: 'wizard', level: 1, school: 'Bűbáj', components: 'V, S', castingTime: '1', range: '60 láb', duration: '1 óra/szint', description: 'Egy humanoid barátként tekint a varázslóra.' },
  { id: 'sleep', name: 'Álom', type: 'wizard', level: 1, school: 'Bűbáj', components: 'V, S, M', castingTime: '1', range: '30 láb', duration: '5 kör/szint', description: '1d4+1 ÉK-nyi lény elalszik.' },
  { id: 'light_wizard', name: 'Fény', type: 'wizard', level: 1, school: 'Átalakítás', components: 'V, S', castingTime: '4', range: '120 láb', duration: '1 turn/szint', description: '60 láb sugarú fényt bocsát ki.' },
  // Wizard Level 2
  { id: 'invisibility', name: 'Láthatatlanság', type: 'wizard', level: 2, school: 'Illúzió', components: 'V, S, M', castingTime: '2', range: 'Érintés', duration: 'Különleges', description: 'Az érintett lény láthatatlanná válik (támadáskor megszűnik).' },
  { id: 'knock', name: 'Zárnyitás', type: 'wizard', level: 2, school: 'Átalakítás', components: 'V', castingTime: '1', range: '60 láb', duration: 'Különleges', description: 'Kinyit egy zárt ajtót vagy ládát.' },
  { id: 'mirror_image', name: 'Tükörkép', type: 'wizard', level: 2, school: 'Illúzió', components: 'V, S', castingTime: '2', range: '0', duration: '2 kör/szint', description: '1d4+1 másolat jelenik meg a varázslóról.' },
  { id: 'web', name: 'Pókháló', type: 'wizard', level: 2, school: 'Boszorkányság', components: 'V, S, M', castingTime: '2', range: '5 láb/szint', duration: '1 turn/szint', description: 'Sűrű pókháló tölt ki egy területet.' },
  { id: 'flaming_sphere', name: 'Lángoló gömb', type: 'wizard', level: 2, school: 'Boszorkányság', components: 'V, S, M', castingTime: '2', range: '20 láb', duration: '1 kör/szint', description: 'Tűzgömb gurul, 1d4+1/tűz sebzés.' },
  { id: 'levitate', name: 'Levitáció', type: 'wizard', level: 2, school: 'Átalakítás', components: 'V, S, M', castingTime: '2', range: '20 láb/szint', duration: '1 kör/szint', description: 'Függőleges mozgás (max 20 láb/kör).' },
  // Wizard Level 3
  { id: 'fireball', name: 'Tűzgolyó', type: 'wizard', level: 3, school: 'Boszorkányság', components: 'V, S, M', castingTime: '3', range: '10 yard+10/szint', duration: 'Azonnali', description: '1d6/tűz sebzés. +1d6/2 szint (max 10d6).' },
  { id: 'lightning_bolt', name: 'Villámsugár', type: 'wizard', level: 3, school: 'Boszorkányság', components: 'V, S, M', castingTime: '3', range: '10 yard+10/szint', duration: 'Azonnali', description: '1d6/villám sebzés. +1d6/2 szint (max 10d6).' },
  { id: 'dispel_magic', name: 'Mágia eloszlatása', type: 'wizard', level: 3, school: 'Védelem', components: 'V, S', castingTime: '1', range: '60 láb', duration: 'Azonnali', description: '50%+1%/szint varázslatok eloszlatására.' },
  { id: 'haste', name: 'Gyorsítás', type: 'wizard', level: 3, school: 'Átalakítás', components: 'V, S, M', castingTime: '3', range: '30 láb', duration: '1 kör+1/szint', description: 'Dupla mozgás, +2 THAC0, 2× támadás.' },
  { id: 'slow', name: 'Lassítás', type: 'wizard', level: 3, school: 'Átalakítás', components: 'V, S, M', castingTime: '3', range: '30 láb', duration: '1 kör+1/szint', description: 'Fél mozgás, -2 THAC0, fél támadás.' },
  { id: 'fly', name: 'Repülés', type: 'wizard', level: 3, school: 'Átalakítás', components: 'V, S, M', castingTime: '3', range: 'Érintés', duration: '1 turn/szint', description: 'A céllény repülhet (mozgás 18).' },
  // Wizard Level 4
  { id: 'dimension_door', name: 'Dimenzióajtó', type: 'wizard', level: 4, school: 'Átalakítás', components: 'V', castingTime: '1', range: '0', duration: 'Azonnali', description: 'Teleportáció 30 yard/szint távolságra.' },
  { id: 'confusion', name: 'Zavar', type: 'wizard', level: 4, school: 'Bűbáj', components: 'V, S, M', castingTime: '4', range: '30 láb', duration: '2 kör+1/szint', description: 'Célpontok zavartan bolyonganak.' },
  { id: 'ice_storm', name: 'Jégvihar', type: 'wizard', level: 4, school: 'Boszorkányság', components: 'V, S, M', castingTime: '4', range: '10 yard/szint', duration: '1 kör', description: '3d10 sebzés jégesőből.' },
  { id: 'wall_of_fire_wizard', name: 'Tűzfal', type: 'wizard', level: 4, school: 'Boszorkányság', components: 'V, S, M', castingTime: '4', range: '30 láb', duration: '1 kör/szint', description: 'Lángoló fal: 2d4+1 sebzés/kör.' },
  // Wizard Level 5
  { id: 'cone_of_cold', name: 'Hideg kúp', type: 'wizard', level: 5, school: 'Boszorkányság', components: 'V, S, M', castingTime: '5', range: '0', duration: 'Azonnali', description: '1d4+1/hideg sebzés/szint (max 15d4+15).' },
  { id: 'teleport', name: 'Teleportáció', type: 'wizard', level: 5, school: 'Átalakítás', components: 'V', castingTime: '2', range: 'Érintés', duration: 'Azonnali', description: 'Teleport ismerős helyre (95% esély).' },
  { id: 'hold_monster', name: 'Szörny feltartóztatása', type: 'wizard', level: 5, school: 'Bűbáj', components: 'V, S, M', castingTime: '5', range: '60 láb', duration: '1 kör/szint', description: 'Mint Személy feltartóztatása, de bármilyen lénnyel.' },
  { id: 'cloudkill', name: 'Méregfelhő', type: 'wizard', level: 5, school: 'Boszorkányság', components: 'V, S', castingTime: '5', range: '10 láb', duration: '1 kör/szint', description: '4+1 ÉK alatt azonnali halál, felette 1d10/kör.' },
  // Wizard Level 6
  { id: 'disintegrate', name: 'Szétesés', type: 'wizard', level: 6, school: 'Átalakítás', components: 'V, S, M', castingTime: '6', range: '5 láb/szint', duration: 'Azonnali', description: 'Egy lény vagy tárgy porrá esik.' },
  { id: 'flesh_to_stone', name: 'Hús kővé', type: 'wizard', level: 6, school: 'Átalakítás', components: 'V, S, M', castingTime: '6', range: '30 láb', duration: 'Végleges', description: 'A célpont kőszoborrá változik.' },
  { id: 'globe_of_invulnerability', name: 'Sérthetetlenség gömbje', type: 'wizard', level: 6, school: 'Védelem', components: 'V, S, M', castingTime: '6', range: '0', duration: '1 kör/szint', description: '1-4. szintű varázslatok nem hatolnak át.' },
  // Wizard Level 7
  { id: 'teleport_without_error', name: 'Hibátlan teleportáció', type: 'wizard', level: 7, school: 'Átalakítás', components: 'V', castingTime: '5', range: 'Érintés', duration: 'Azonnali', description: 'Mint Teleport, de 100% pontos.' },
  { id: 'limited_wish', name: 'Korlátozott kívánság', type: 'wizard', level: 7, school: 'Boszorkányság', components: 'V, S, M', castingTime: '1 rd.', range: '0', duration: 'Különleges', description: 'Valóság kisebb módosítása.' },
  { id: 'power_word_stun', name: 'Hatalom igéje: bénítás', type: 'wizard', level: 7, school: 'Bűbáj', components: 'V', castingTime: '1', range: '5 láb/szint', duration: 'Különleges', description: '35 HP alatt: 2d4 kör bénítás.' },
  // Wizard Level 8
  { id: 'power_word_blind', name: 'Hatalom igéje: vakság', type: 'wizard', level: 8, school: 'Bűbáj', components: 'V', castingTime: '1', range: '5 láb/szint', duration: 'Különleges', description: '80 HP alatt: 2d6 kör vakság.' },
  { id: 'sunburst', name: 'Napkitörés', type: 'wizard', level: 8, school: 'Boszorkányság', components: 'V, S, M', castingTime: '8', range: '10 láb/szint', duration: 'Azonnali', description: '6d6 sebzés, élőholt: 8d6.' },
  { id: 'incendiary_cloud', name: 'Tűzfelhő', type: 'wizard', level: 8, school: 'Boszorkányság', components: 'V, S', castingTime: '8', range: '10 láb', duration: '1 kör/szint', description: '4d6 tűz sebzés/kör + 1d6/szint.' },
  // Wizard Level 9
  { id: 'power_word_kill', name: 'Hatalom igéje: halál', type: 'wizard', level: 9, school: 'Bűbáj', components: 'V', castingTime: '1', range: '5 láb/szint', duration: 'Azonnali', description: '60 HP alatt: azonnali halál.' },
  { id: 'time_stop', name: 'Idő megállítása', type: 'wizard', level: 9, school: 'Átalakítás', components: 'V', castingTime: '9', range: '0', duration: '1d4+1 kör', description: 'Az idő megáll a varázsló kivételével.' },
  { id: 'wish', name: 'Kívánság', type: 'wizard', level: 9, school: 'Boszorkányság', components: 'V', castingTime: '1 rd.', range: '0', duration: 'Különleges', description: 'A legerősebb varázslat. Bármilyen hatás.' },
  { id: 'meteor_swarm', name: 'Meteoreső', type: 'wizard', level: 9, school: 'Boszorkányság', components: 'V, S', castingTime: '9', range: '10 yard+10/szint', duration: 'Azonnali', description: '4 meteor: 4d6/tűz+4d6/esés sebzés/meteor.' },
];
