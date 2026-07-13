import type { Spell } from '../rules/adnd2e';

export const WIZARD_SPELLS: Spell[] = [
  // ═══════════════════════════════════════════
  // Wizard Spells - Level 1 (12 spells)
  // ═══════════════════════════════════════════
  { id: 'magic_missile', name: 'Varázslövedék', type: 'wizard', level: 1, school: 'Boszorkányság', components: 'V, S', castingTime: '1', range: '60 ft.', duration: 'Instant', area: '1 creature', save: 'None', description: '1d4+1 sebzés egy célpontra. +1 varázslat szintenként (max 5).' },
  { id: 'shield', name: 'Pajzs', type: 'wizard', level: 1, school: 'Megidézés', components: 'V, S', castingTime: '1', range: '0 ft.', duration: '1 rd./level', area: '1 creature', save: 'None', description: '+4 AC bónusz a varázslóra.' },
  { id: 'burning_hands', name: 'Égő kezek', type: 'wizard', level: 1, school: 'Boszorkányság', components: 'V, S', castingTime: '1', range: '0 ft.', duration: 'Instant', area: '15 ft. cone', save: '1/2', description: '1d4+1/tűz sebzés a kúp területén.' },
  { id: 'feather_fall', name: 'Tollas esés', type: 'wizard', level: 1, school: 'Átalakítás', components: 'V', castingTime: '1', range: '30 ft.', duration: '1 rd./level', area: '1 creature/level', save: 'None', description: 'Az érintettek lassan esnek, nem szenvednek esési sebzést.' },
  { id: 'detect_magic', name: 'Mágia érzékelés', type: 'wizard', level: 1, school: 'Jóslás', components: 'V, S', castingTime: '1', range: '0 ft.', duration: '2 rd./level', area: '30 ft. cone', save: 'None', description: 'Érzékeli a varázstárgyakat és mágikus lényeket.' },
  { id: 'charm_person', name: 'Személy bűvölése', type: 'wizard', level: 1, school: 'Bűbáj', components: 'V, S', castingTime: '1', range: '60 ft.', duration: '1 hr./level', area: '1 humanoid', save: 'Neg.', description: 'Egy humanoid barátként tekint a varázslóra.' },
  { id: 'sleep', name: 'Álom', type: 'wizard', level: 1, school: 'Bűbáj', components: 'V, S, M', castingTime: '1', range: '30 ft.', duration: '5 rd./level', area: '15 ft. radius', save: 'None', description: '1d4+1 ÉK-nyi lény elalszik. Legyőzhetetlen álom.' },
  { id: 'light_wizard', name: 'Fény', type: 'wizard', level: 1, school: 'Átalakítás', components: 'V, S', castingTime: '4', range: '120 ft.', duration: '1 turn/level', area: '60 ft. radius', save: 'None', description: '60 láb sugarú fényt bocsát ki. Vakíthat.' },
  { id: 'enlarge', name: 'Nagyítás', type: 'wizard', level: 1, school: 'Átalakítás', components: 'V, S, M', castingTime: '1', range: '10 ft./level', duration: '1 rd./level', area: '1 creature/object', save: 'Neg.', description: 'Egy lény 100%-kal megnő. +1 sebzés, +2 erő.' },
  { id: 'friends', name: 'Barátok', type: 'wizard', level: 1, school: 'Bűbáj', components: 'V, S, M', castingTime: '1', range: '0 ft.', duration: '1 rd./level', area: '10 ft. radius', save: 'None', description: '+2 CHA bónusz, mindenki kedvelni kezdi a varázslót.' },
  { id: 'hold_portal', name: 'Ajtózár', type: 'wizard', level: 1, school: 'Átalakítás', components: 'V', castingTime: '1', range: '30 ft.', duration: '1 rd./level', area: '1 door/gate', save: 'None', description: 'Egy ajtót mágikusan bezár, mintha lakat lenne rajta.' },
  { id: 'unseen_servant', name: 'Láthatatlan szolga', type: 'wizard', level: 1, school: 'Megidézés', components: 'V, S, M', castingTime: '1 rd.', range: '30 ft.', duration: '1 hr.+1/level', area: '1 servant', save: 'None', description: 'Láthatatlan erő végez egyszerű feladatokat (15 lb erő).' },

  // ═══════════════════════════════════════════
  // Wizard Spells - Level 2 (12 spells)
  // ═══════════════════════════════════════════
  { id: 'invisibility', name: 'Láthatatlanság', type: 'wizard', level: 2, school: 'Illusion', components: 'V, S, M', castingTime: '2', range: 'Touch', duration: 'Special', area: '1 creature', save: 'None', description: 'Az érintett lény láthatatlanná válik (támadáskor megszűnik).' },
  { id: 'knock', name: 'Zárnyitás', type: 'wizard', level: 2, school: 'Átalakítás', components: 'V', castingTime: '1', range: '60 ft.', duration: 'Special', area: '1 door/lock', save: 'None', description: 'Kinyit egy zárt ajtót, ládát vagy mágikus zárat.' },
  { id: 'mirror_image', name: 'Tükörkép', type: 'wizard', level: 2, school: 'Illusion', components: 'V, S', castingTime: '2', range: '0 ft.', duration: '2 rd./level', area: 'Self', save: 'None', description: '1d4+1 másolat jelenik meg a varázslóról. Találatkor eltűnnek.' },
  { id: 'web', name: 'Pókháló', type: 'wizard', level: 2, school: 'Boszorkányság', components: 'V, S, M', castingTime: '2', range: '5 ft./level', duration: '1 turn/level', area: '5 ft./level cube', save: '1/2', description: 'Sűrű pókháló tölt ki egy területet. 2 kör vágás.' },
  { id: 'flaming_sphere', name: 'Lángoló gömb', type: 'wizard', level: 2, school: 'Boszorkányság', components: 'V, S, M', castingTime: '2', range: '20 ft.', duration: '1 rd./level', area: '5 ft. radius', save: 'Neg.', description: 'Tűzgömb gurul, 1d4+1/tűz sebzés. 1 kör/szint.' },
  { id: 'darkness_15ft', name: 'Sötétség 15 láb', type: 'wizard', level: 2, school: 'Átalakítás', components: 'V, S, M', castingTime: '2', range: '10 ft./level', duration: '1 turn+1/level', area: '15 ft. radius', save: 'None', description: 'Mágikus sötétség, infralátás sem hatol át rajta.' },
  { id: 'detect_evil_wizard', name: 'Gonosz érzékelés', type: 'wizard', level: 2, school: 'Jóslás', components: 'V, S', castingTime: '1 rd.', range: '0 ft.', duration: '5 rd./level', area: '10 ft./level cone', save: 'None', description: 'Érzékeli a gonosz aurát és szándékot.' },
  { id: 'strength', name: 'Erő', type: 'wizard', level: 2, school: 'Átalakítás', components: 'V, S, M', castingTime: '1 rd.', range: 'Touch', duration: '1 rd./level', area: '1 creature', save: 'None', description: 'A céllény +1d4 STR-t kap (max 18).' },
  { id: 'scare', name: 'Rémület', type: 'wizard', level: 2, school: 'Bűbáj', components: 'V, S', castingTime: '2', range: '30 ft.', duration: '1d4 rd.', area: '1-4 HD creatures', save: 'Neg.', description: 'Alacsony szintű lények (max 4+1 ÉK) megrettennek.' },
  { id: 'levitate', name: 'Levitáció', type: 'wizard', level: 2, school: 'Átalakítás', components: 'V, S, M', castingTime: '2', range: '20 ft./level', duration: '1 rd./level', area: '1 creature', save: 'None', description: 'Függőleges mozgás (max 20 ft/kör).' },
  { id: 'stinking_cloud', name: 'Bűzfelhő', type: 'wizard', level: 2, school: 'Boszorkányság', components: 'V, S, M', castingTime: '2', range: '30 ft.', duration: '1 rd./level', area: '20 ft. cube', save: 'Neg.', description: 'Bűzös felhő: a benne lévőknek mentő vagy hányinger.' },
  { id: 'wizard_lock', name: 'Varázszár', type: 'wizard', level: 2, school: 'Átalakítás', components: 'V, S, M', castingTime: '2', range: 'Touch', duration: 'Permanent', area: '1 door/chest', save: 'None', description: 'Permanensen bezár egy ajtót. Knock varázslat 1 kör alatt nyitja.' },

  // ═══════════════════════════════════════════
  // Wizard Spells - Level 3 (10 spells)
  // ═══════════════════════════════════════════
  { id: 'fireball', name: 'Tűzgolyó', type: 'wizard', level: 3, school: 'Boszorkányság', components: 'V, S, M', castingTime: '3', range: '10 yds.+10/level', duration: 'Instant', area: '20 ft. radius', save: '1/2', description: '1d6/tűz sebzés. +1d6/2 szint (max 10d6).' },
  { id: 'lightning_bolt', name: 'Villámsugár', type: 'wizard', level: 3, school: 'Boszorkányság', components: 'V, S, M', castingTime: '3', range: '10 yds.+10/level', duration: 'Instant', area: 'Line', save: '1/2', description: '1d6/villám sebzés. +1d6/2 szint (max 10d6).' },
  { id: 'dispel_magic', name: 'Mágia eloszlatása', type: 'wizard', level: 3, school: 'Védelem', components: 'V, S', castingTime: '1', range: '60 ft.', duration: 'Instant', area: '10 ft./level cube', save: 'None', description: '50%+1%/szint varázslatok eloszlatására.' },
  { id: 'haste', name: 'Gyorsítás', type: 'wizard', level: 3, school: 'Átalakítás', components: 'V, S, M', castingTime: '3', range: '30 ft.', duration: '1 rd.+1/level', area: '1 creature/level', save: 'None', description: 'Dupla mozgás, +2 THAC0, 2× támadás. Öregítés: 1 év.' },
  { id: 'slow', name: 'Lassítás', type: 'wizard', level: 3, school: 'Átalakítás', components: 'V, S, M', castingTime: '3', range: '30 ft.', duration: '1 rd.+1/level', area: '1 creature/level', save: 'Neg.', description: 'Fél mozgás, -2 THAC0, fél támadás.' },
  { id: 'protection_from_evil_10ft_wizard', name: 'Védelem gonosztól 10 láb', type: 'wizard', level: 3, school: 'Védelem', components: 'V, S, M', castingTime: '1 rd.', range: 'Touch', duration: '1 rd./level', area: '10 ft. radius', save: 'None', description: '+2 AC, +2 mentő gonosz ellen. Környező szövetségesekre is.' },
  { id: 'fly', name: 'Repülés', type: 'wizard', level: 3, school: 'Átalakítás', components: 'V, S, M', castingTime: '3', range: 'Touch', duration: '1 turn/level', area: '1 creature', save: 'None', description: 'A céllény repülhet (mozgás 18, manőverezés B).' },
  { id: 'invisibility_10ft', name: 'Láthatatlanság 10 láb', type: 'wizard', level: 3, school: 'Illusion', components: 'V, S, M', castingTime: '3', range: '0 ft.', duration: 'Special', area: '10 ft. radius', save: 'None', description: 'Mint Láthatatlanság, de 10 láb sugarú körben.' },
  { id: 'hold_person_wizard', name: 'Személy feltartóztatása', type: 'wizard', level: 3, school: 'Bűbáj', components: 'V, S, M', castingTime: '5', range: '60 ft.', duration: '1 rd./level', area: '1-4 humanoids', save: 'Neg.', description: 'Bénítja a humanoid célpontot(ka)t 1 kör/szintig.' },
  { id: 'lightning_bolt_var', name: 'Villámsugár (változat)', type: 'wizard', level: 3, school: 'Boszorkányság', components: 'V, S, M', castingTime: '3', range: '10 yds.+10/level', duration: 'Instant', area: 'Line', save: '1/2', description: '1d6/villám sebzés. +1d6/2 szint (max 10d6).' },

  // ═══════════════════════════════════════════
  // Wizard Spells - Level 4 (9 spells)
  // ═══════════════════════════════════════════
  { id: 'dimension_door', name: 'Dimenzióajtó', type: 'wizard', level: 4, school: 'Átalakítás', components: 'V', castingTime: '1', range: '0 ft.', duration: 'Instant', area: 'Self', save: 'None', description: 'Teleportáció 30 yard/szint távolságra. Pontos célzás.' },
  { id: 'confusion', name: 'Zavar', type: 'wizard', level: 4, school: 'Bűbáj', components: 'V, S, M', castingTime: '4', range: '30 ft.', duration: '2 rd.+1/level', area: '1-4 creatures', save: 'Neg.', description: 'A célpontok zavartan bolyonganak: 30% támad, 30% tétlen, 40% menekül.' },
  { id: 'polymorph_other', name: 'Alakváltoztatás másra', type: 'wizard', level: 4, school: 'Átalakítás', components: 'V, S, M', castingTime: '4', range: '30 ft.', duration: 'Permanent', area: '1 creature', save: 'Neg.', description: 'Egy lényt egy másik lénnyé változtat (azonos ÉK vagy alacsonyabb).' },
  { id: 'polymorph_self', name: 'Alakváltoztatás magára', type: 'wizard', level: 4, school: 'Átalakítás', components: 'V', castingTime: '4', range: '0 ft.', duration: '1 turn/level', area: 'Self', save: 'None', description: 'A varázsló bármilyen formát felvehet (max 3x méret).' },
  { id: 'ice_storm', name: 'Jégvihar', type: 'wizard', level: 4, school: 'Boszorkányság', components: 'V, S, M', castingTime: '4', range: '10 yds./level', duration: '1 rd.', area: '30 ft. radius', save: 'None', description: '3d10 sebzés jégesőből (1 kör). +3d6 kör/' },
  { id: 'wall_of_fire_wizard', name: 'Tűzfal', type: 'wizard', level: 4, school: 'Boszorkányság', components: 'V, S, M', castingTime: '4', range: '30 ft.', duration: '1 rd./level', area: '20 ft. wall', save: 'None', description: 'Lángoló fal: 2d4+1 sebzés/kör, élőholt 3d6, +1d4/szint.' },
  { id: 'wall_of_ice', name: 'Jégfal', type: 'wizard', level: 4, school: 'Boszorkányság', components: 'V, S, M', castingTime: '4', range: '30 ft.', duration: '1 turn/level', area: '60 ft. wall', save: '1/2', description: 'Jégfal: 1d4+1 sebzés/szint, HP = 3+1/szint.' },
  { id: 'fire_shield', name: 'Tűzpajzs', type: 'wizard', level: 4, school: 'Boszorkányság', components: 'V, S, M', castingTime: '4', range: '0 ft.', duration: '1 rd.+1/level', area: 'Self', save: 'None', description: 'Kék vagy vörös lángok veszik körül: támadók 1d4+1 sebzés.' },
  { id: 'remove_curse_wizard', name: 'Átok eltávolítása', type: 'wizard', level: 4, school: 'Védelem', components: 'V, S', castingTime: '1 rd.', range: 'Touch', duration: 'Instant', area: '1 creature/item', save: 'Special', description: 'Eltávolít egy átkot. Megtört varázslat ellen 50% esély.' },

  // ═══════════════════════════════════════════
  // Wizard Spells - Level 5 (8 spells)
  // ═══════════════════════════════════════════
  { id: 'cone_of_cold', name: 'Hideg kúp', type: 'wizard', level: 5, school: 'Boszorkányság', components: 'V, S, M', castingTime: '5', range: '0 ft.', duration: 'Instant', area: '30 ft. cone', save: '1/2', description: '1d4+1/hideg sebzés/szint (max 15d4+15).' },
  { id: 'teleport', name: 'Teleportáció', type: 'wizard', level: 5, school: 'Átalakítás', components: 'V', castingTime: '2', range: 'Touch', duration: 'Instant', area: '1 creature', save: 'None', description: 'Pontos teleport (ismerős hely): 95% esély maga, 5-20% más.' },
  { id: 'feeblemind', name: 'Gyengeelméjűség', type: 'wizard', level: 5, school: 'Bűbáj', components: 'V, S, M', castingTime: '4', range: '30 ft.', duration: 'Permanent', area: '1 wizard', save: 'Neg.', description: 'Varázsló INT-je 3-ra csökken (csak Heal/Help varázslat gyógyítja).' },
  { id: 'hold_monster', name: 'Szörny feltartóztatása', type: 'wizard', level: 5, school: 'Bűbáj', components: 'V, S, M', castingTime: '5', range: '60 ft.', duration: '1 rd./level', area: '1-4 creatures', save: 'Neg.', description: 'Mint Hold Person, de bármilyen lénnyel működik.' },
  { id: 'wall_of_stone', name: 'Kőfal', type: 'wizard', level: 5, school: 'Átalakítás', components: 'V, S, M', castingTime: '5', range: '30 ft.', duration: 'Permanent', area: '10 ft./level wall', save: 'None', description: 'Kőfal: 1 láb vastag/szint, 10 láb magas/szint.' },
  { id: 'anonymity', name: 'Névtelenség', type: 'wizard', level: 5, school: 'Illusion', components: 'V, S', castingTime: '5', range: '0 ft.', duration: '1 turn/level', area: 'Self', save: 'None', description: 'A varázsló kiléte rejtve marad mindenki előtt.' },
  { id: 'summon_shadow', name: 'Árnyék idézés', type: 'wizard', level: 5, school: 'Megidézés', components: 'V, S, M', castingTime: '5', range: '30 ft.', duration: '1 rd./level', area: '1d4+1 shadows', save: 'None', description: 'Árnyékokat idéz a varázsló szolgálatára.' },
  { id: 'cloudkill', name: 'Méregfelhő', type: 'wizard', level: 5, school: 'Boszorkányság', components: 'V, S', castingTime: '5', range: '10 ft.', duration: '1 rd./level', area: '30 ft. radius', save: 'None', description: 'Méregfelhő: 4+1 ÉK alatt azonnali halál, felette 1d10/kör.' },

  // ═══════════════════════════════════════════
  // Wizard Spells - Level 6 (6 spells)
  // ═══════════════════════════════════════════
  { id: 'disintegrate', name: 'Szétesés', type: 'wizard', level: 6, school: 'Átalakítás', components: 'V, S, M', castingTime: '6', range: '5 ft./level', duration: 'Instant', area: '1 creature/object', save: 'Neg.', description: 'Egy lény vagy tárgy porrá esik.' },
  { id: 'invisibility_true', name: 'Igazi láthatatlanság', type: 'wizard', level: 6, school: 'Illusion', components: 'V, S, M', castingTime: '6', range: 'Touch', duration: 'Permanent', area: '1 creature', save: 'None', description: 'Láthatatlanság (támadáskor sem szűnik meg).' },
  { id: 'flesh_to_stone', name: 'Hús kővé', type: 'wizard', level: 6, school: 'Átalakítás', components: 'V, S, M', castingTime: '6', range: '30 ft.', duration: 'Permanent', area: '1 creature', save: 'Neg.', description: 'A célpont kőszoborrá változik.' },
  { id: 'stone_to_flesh', name: 'Kő hússá', type: 'wizard', level: 6, school: 'Átalakítás', components: 'V, S, M', castingTime: '6', range: '30 ft.', duration: 'Instant', area: '1 creature', save: 'None', description: 'Visszafordítja a Hús kővé varázslatot.' },
  { id: 'globe_of_invulnerability', name: 'Sérthetetlenség gömbje', type: 'wizard', level: 6, school: 'Védelem', components: 'V, S, M', castingTime: '6', range: '0 ft.', duration: '1 rd./level', area: '5 ft. radius', save: 'None', description: '1-4. szintű varázslatok nem hatolnak át a gömbön.' },
  { id: 'legend_lore', name: 'Legendák ismerete', type: 'wizard', level: 6, school: 'Jóslás', components: 'V, S, M', castingTime: '1d10 rd.', range: '0 ft.', duration: 'Special', area: '1 item/person', save: 'None', description: 'A varázsló információkat szerez egy tárgyról vagy személyről.' },

  // ═══════════════════════════════════════════
  // Wizard Spells - Level 7 (6 spells)
  // ═══════════════════════════════════════════
  { id: 'teleport_without_error', name: 'Hibátlan teleportáció', type: 'wizard', level: 7, school: 'Átalakítás', components: 'V', castingTime: '5', range: 'Touch', duration: 'Instant', area: '1 creature', save: 'None', description: 'Mint Teleport, de 100% pontos.' },
  { id: 'limited_wish', name: 'Korlátozott kívánság', type: 'wizard', level: 7, school: 'Boszorkányság', components: 'V, S, M', castingTime: '1 rd.', range: '0 ft.', duration: 'Special', area: 'Special', save: 'None', description: 'Valóság kisebb módosítása. 1-4 STR vesztés.' },
  { id: 'prismatic_spray', name: 'Priazmaszóró', type: 'wizard', level: 7, school: 'Boszorkányság', components: 'V, S', castingTime: '7', range: '0 ft.', duration: 'Instant', area: '30 ft. cone', save: 'Special', description: 'Hét színű sugár: minden szín más hatás (erősségtől függő).' },
  { id: 'power_word_stun', name: 'Hatalom igéje: bénítás', type: 'wizard', level: 7, school: 'Bűbáj', components: 'V', castingTime: '1', range: '5 ft./level', duration: 'Special', area: '1 creature', save: 'None', description: '35 HP alatt: 2d4 kör, 36-70 HP: 1d4 kör, 71+ HP: nincs hatás.' },
  { id: 'reverse_gravity', name: 'Gravitáció megfordítása', type: 'wizard', level: 7, school: 'Átalakítás', components: 'V, S, M', castingTime: '7', range: '10 ft./level', duration: '1 rd./level', area: '30 ft./level cube', save: 'None', description: 'A gravitáció iránya felfelé változik.' },
  { id: 'finger_of_death', name: 'Halál ujja', type: 'wizard', level: 7, school: 'Boszorkányság', components: 'V, S', castingTime: '5', range: '60 ft.', duration: 'Instant', area: '1 creature', save: 'Neg.', description: 'Ha nem ment: azonnali halál. Ha ment: 2d8+1/szint sebzés.' },

  // ═══════════════════════════════════════════
  // Wizard Spells - Level 8 (5 spells)
  // ═══════════════════════════════════════════
  { id: 'power_word_blind', name: 'Hatalom igéje: vakság', type: 'wizard', level: 8, school: 'Bűbáj', components: 'V', castingTime: '1', range: '5 ft./level', duration: 'Special', area: '1 creature', save: 'None', description: '80 HP alatt: 2d6 kör, 81-150 HP: 1d4 kör, 151+ HP: 1 kör.' },
  { id: 'serten_spell_immunity', name: 'Varázslat immunitás', type: 'wizard', level: 8, school: 'Védelem', components: 'V, S, M', castingTime: '1 rd.', range: 'Touch', duration: '1 turn/level', area: '1 creature', save: 'None', description: '1-4. szintű varázslatok teljes immunitása.' },
  { id: 'incendiary_cloud', name: 'Tűzfelhő', type: 'wizard', level: 8, school: 'Boszorkányság', components: 'V, S', castingTime: '8', range: '10 ft.', duration: '1 rd./level', area: '20 ft. radius', save: '1/2', description: '4d6 tűz sebzés/kör + 1d6/szint.' },
  { id: 'sunburst', name: 'Napkitörés', type: 'wizard', level: 8, school: 'Boszorkányság', components: 'V, S, M', castingTime: '8', range: '10 ft./level', duration: 'Instant', area: '30 ft. radius', save: '1/2', description: '6d6 sebzés, élőholt: 8d6. Vakít: 1d6 kör.' },
  { id: 'maze', name: 'Labirintus', type: 'wizard', level: 8, school: 'Bűbáj', components: 'V, S', castingTime: '8', range: '30 ft.', duration: 'Special', area: '1 creature', save: 'None', description: 'A célpontot egy labirintusba küldi. INT és Mágiaellenállás alapú menekülés.' },

  // ═══════════════════════════════════════════
  // Wizard Spells - Level 9 (5 spells)
  // ═══════════════════════════════════════════
  { id: 'power_word_kill', name: 'Hatalom igéje: halál', type: 'wizard', level: 9, school: 'Bűbáj', components: 'V', castingTime: '1', range: '5 ft./level', duration: 'Instant', area: '1 creature', save: 'None', description: '60 HP alatt: azonnali halál. 61+ HP: nincs hatás.' },
  { id: 'time_stop', name: 'Idő megállítása', type: 'wizard', level: 9, school: 'Átalakítás', components: 'V', castingTime: '9', range: '0 ft.', duration: '1d4+1 rd.', area: 'Self', save: 'None', description: 'Az idő megáll a varázsló kivételével 1d4+1 körre.' },
  { id: 'wish', name: 'Kívánság', type: 'wizard', level: 9, school: 'Boszorkányság', components: 'V', castingTime: '1 rd.', range: '0 ft.', duration: 'Special', area: 'Special', save: 'None', description: 'A legerősebb varázslat. Bármilyen hatás. 3 STR vesztés.' },
  { id: 'meteor_swarm', name: 'Meteoreső', type: 'wizard', level: 9, school: 'Boszorkányság', components: 'V, S', castingTime: '9', range: '10 yds.+10/level', duration: 'Instant', area: '4x 20 ft. radius', save: '1/2', description: '4 meteor: 4d6/tűz+4d6/esés sebzés/meteor (összesen 32d6).' },
  { id: 'shapechange', name: 'Alakváltás', type: 'wizard', level: 9, school: 'Átalakítás', components: 'V, S, M', castingTime: '9', range: '0 ft.', duration: '1 turn/level', area: 'Self', save: 'None', description: 'A varázsló bármilyen élőlény formáját felveheti (max 2× kör).' },
];
