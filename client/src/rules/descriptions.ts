/**
 * AD&D 2E Faj, Kaszt és Jellem leírások (magyar PHB alapján)
 */

export const RACE_DESCRIPTIONS: Record<string, { name: string; description: string; modifiers: string; abilities: string[] }> = {
  ember: {
    name: 'Ember',
    description: 'Az emberek a legelterjedtebb faj a világon. Ambiciózusak, alkalmazkodók, és rövid életük miatt gyorsabban fejlődnek, mint a többi faj. Egyedül ők fejlődhetnek korlátlan szintig.',
    modifiers: 'Nincsenek faji módosítók.',
    abilities: ['Korlátlan szintfejlődés', 'Legtöbb kaszthoz hozzáférés'],
  },
  elf: {
    name: 'Tünde',
    description: 'A tündék 1200 évig élnek, de már fiatalon nyugatra hajóznak. Soványak, nem túl magasak, de erősek és gyorsak. Fülük hegyes, cimpák nélküli. Szeretik a természetet, a szépséget, a táncot, az éneklést és a játékot.',
    modifiers: '+1 Ügyesség, -1 Egészség. Max Ügyesség: 18, Max Egészség: 17.',
    abilities: ['90% ellenállás altató és bűjölő varázslatok ellen', '+1 támadás íjjal és karddal', '60 láb infralátás', 'Rejtett bejárók észlelése', 'Meglepetés: 1-5 (d6) 10 lábon belül'],
  },
  felelf: {
    name: 'Féltünde',
    description: 'A féltündék a legelterjedtebb kevert faj. Átlagosan 5 láb 6 hüvelyk magasak, 150 fontot nyomnak, és 250 évig élnek. Szeretik a természetet, művészi hajlamaik is vannak, ambícióval és tudásvággyal teltek.',
    modifiers: 'Nincsenek jelentős módosítók. Max Tulajdonság: 18.',
    abilities: ['30% ellenállás altató és bűjölő varázslatok ellen', '60 láb infralátás', 'Rejtett bejárók észlelése (mint tündék)', 'Legtöbb kaszt választható'],
  },
  torpe: {
    name: 'Törp',
    description: 'A törpék alacsonyak, zömékek (4-4½ láb), sötét bőrűek, 350-450 évig élnek. Morcosak és hallgatagok. Keményen dolgoznak, erősek és bátrak, babonásak, szívósak. Szeretik a söröket és a nemesfémeket.',
    modifiers: '+1 Egészség, -1 Karizma. Max Erő: 18, Max Ügyesség: 17.',
    abilities: ['60 láb infralátás', 'Korai észlelés: lejtő, barlangi struktúra, csapda, fal', 'Ellenállás mágia és mérgek ellen', '+1 támadás orkok ellen', '20% rontás nem fegyveres képzettségeknél'],
  },
  gnom: {
    name: 'Gnóm',
    description: 'A törpék rokonai, de alacsonyabbak. Sötét bőrűek és fehér hajúak. Kb. 600 évig élnek. Jó humoruk van, szeretik a drágaköveket. Hegyes, sziklás, erdős helyeken szeretnek élni.',
    modifiers: '+1 Intelligencia, -1 Bölcsesség. Max Erő: 18, Max Ügyesség: 17.',
    abilities: ['60 láb infralátás', 'Érzékelés: bizonytalan falak, mélység, lejtő, irány', 'Ellenállás illúziókkal szemben', '+1 támadás koboldok és goblinok ellen', '20% rontás varázstárgyaknál'],
  },
  felork: {
    name: 'Félork',
    description: 'Robosztus testalkatúak, de nem túl magasak. Orruk tömpe, arcuk rút, agyaraik sárgák. Széles lapátkezűk van, karmaik nagyok. Rövid ideig élnek. Szeretik a sötétet, az erős szeszt és a jó bulikat.',
    modifiers: '+1 Erő, -1 Egészség, -1 Intelligencia. Max Erő: 18, Max Ügyesség: 17.',
    abilities: ['90 láb infralátás', '+4 mérgezés elleni mentődobás', '+1 támadás korbáccsal, buzogánnyal, dárdával', 'Természetes AC: 9', 'Erős szaglás és hallás'],
  },
  halfling: {
    name: 'Félszerzet',
    description: 'Általában alacsonyak, 150 évig jó egészségben élnek. Kerek arcúak, göndör hajúak, szőrös talpúak. Békések, szeretik a jó ételeket, a csattanós történeteket és a komfortot.',
    modifiers: '+1 Ügyesség, -1 Erő. Max Ügyesség: 18, Max Erő: 17.',
    abilities: ['+1 parittyához és dobófegyverekhez', '15% zajérzékelés', 'Meglepetés: 1-4 (d6) 10 lábon belül', '75% talajszint-emelkedés észlelése', 'Infralátás: tiszta sztáróknak 60 láb'],
  },
};

export const SPELL_SCHOOL_DESCRIPTIONS: Record<string, { name: string; englishName: string; description: string; abilities: string[] }> = {
  'Védelem': {
    name: 'Védelem',
    englishName: 'Abjuration',
    description: 'A védelem iskolája magában foglalja a varázslatokat, amelyek megvédik a varázslót és szövetségeseit a mágikus és fizikai támadásoktól. Ezek a varázslatok általában pajzsot, gátat vagy védő erőt hoznak létre.',
    abilities: ['Mágikus lények távol tartása', 'Pajzs és gát létrehozása', 'Varázslatok semlegesítése', 'Terület védelme'],
  },
  'Átalakítás': {
    name: 'Átalakítás',
    englishName: 'Alteration',
    description: 'Az átalakítás iskolája a varázslatokat foglalja magába, amelyek megváltoztatják a létező dolgok tulajdonságait, alakját vagy állapotát. Ide tartoznak a testi átalakulások, az anyagi változások és a környezet módosítása.',
    abilities: ['Testi átalakulások', 'Anyagi változások', 'Környezet módosítása', 'Mozgás és sebesség változtatása'],
  },
  'Megidézés': {
    name: 'Megidézés',
    englishName: 'Conjuration/Summoning',
    description: 'A megidézés iskolája a varázslatokat foglalja magába, amelyek lényeket, tárgyakat vagy anyagot hívnak elő a semmiből, vagy áthelyezik őket egyik helyről a másikra. Ide tartoznak az idéző varázslatok és a tárgyak előhívása.',
    abilities: ['Lények megidézése', 'Tárgyak előhívása', 'Anyagok megjelenítése', 'Teleportálás'],
  },
  'Bűjölés': {
    name: 'Bűjölés',
    englishName: 'Enchantment/Charm',
    description: 'A bűjölés iskolája a varázslatokat foglalja magába, amelyek befolyásolják más lények elméjét, érzelmeit vagy akaratát. Ide tartoznak a bűbáj, ahipnotizálás és a gondolatbefolyásolás.',
    abilities: ['Elme befolyásolása', 'Érzelmek irányítása', 'Akarat megtörése', 'Gondolatolvasás'],
  },
  'Jóslás': {
    name: 'Jóslás',
    englishName: 'Divination',
    description: 'A jóslás iskolája a varázslatokat foglalja magába, amelyek információt szolgáltatnak a múltról, jelenről vagy jövőről. Ide tartoznak az érzékelő, előrejelző és tudásszerző varázslatok.',
    abilities: ['Rejtett dolgok érzékelése', 'Múlt eseményeinek felidézése', 'Jövőbeli események előrejelzése', 'Lények azonosítása'],
  },
  'Illúzió': {
    name: 'Illúzió',
    englishName: 'Illusion',
    description: 'Az illúzió iskolája a varázslatokat foglalja magába, amelyek hamis érzékleteket hoznak létre. Ide tartoznak a képzelt lények, hangok, szagok és a valóság torzítása.',
    abilities: ['Hamis képek létrehozása', 'Hangok és szagok generálása', 'Rejtőzködés illúzióval', 'Valóság torzítása'],
  },
  'Boszorkányság': {
    name: 'Boszorkányság',
    englishName: 'Invocation/Evocation',
    description: 'A boszorkányság iskolája a varázslatokat foglalja magába, amelyek energiát vagy erőt hívnak elő a semmiből. Ide tartoznak a tűz, jég, villám és más elemi erők előidézése.',
    abilities: ['Elemi erők előidézése', 'Energia kisugárzása', 'Tűz, jég, villám varázslatok', 'Pusztító erejű támadások'],
  },
  'Nekromancia': {
    name: 'Nekromancia',
    englishName: 'Necromancy',
    description: 'A nekromancia iskolája a varázslatokat foglalja magába, amelyek az élet és halál erejével dolgoznak. Ide tartoznak a gyógyítás, az élőholtak irányítása és a halál energia felhasználása.',
    abilities: ['Sebek gyógyítása', 'Élőholtak idézése', 'Halál energia felhasználása', 'Betegségek és méreg elleni védelem'],
  },
};

export const SPELL_SCHOOL_COLORS: Record<string, { bg: string; text: string; border: string; darkBg: string; darkText: string; darkBorder: string }> = {
  'Védelem': { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-300', darkBg: 'dark:bg-blue-900/40', darkText: 'dark:text-blue-300', darkBorder: 'dark:border-blue-700' },
  'Átalakítás': { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-300', darkBg: 'dark:bg-amber-900/40', darkText: 'dark:text-amber-300', darkBorder: 'dark:border-amber-700' },
  'Megidézés': { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-300', darkBg: 'dark:bg-purple-900/40', darkText: 'dark:text-purple-300', darkBorder: 'dark:border-purple-700' },
  'Bűjölés': { bg: 'bg-pink-100', text: 'text-pink-800', border: 'border-pink-300', darkBg: 'dark:bg-pink-900/40', darkText: 'dark:text-pink-300', darkBorder: 'dark:border-pink-700' },
  'Jóslás': { bg: 'bg-teal-100', text: 'text-teal-800', border: 'border-teal-300', darkBg: 'dark:bg-teal-900/40', darkText: 'dark:text-teal-300', darkBorder: 'dark:border-teal-700' },
  'Illúzió': { bg: 'bg-indigo-100', text: 'text-indigo-800', border: 'border-indigo-300', darkBg: 'dark:bg-indigo-900/40', darkText: 'dark:text-indigo-300', darkBorder: 'dark:border-indigo-700' },
  'Boszorkányság': { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-300', darkBg: 'dark:bg-red-900/40', darkText: 'dark:text-red-300', darkBorder: 'dark:border-red-700' },
  'Nekromancia': { bg: 'bg-gray-200', text: 'text-gray-800', border: 'border-gray-400', darkBg: 'dark:bg-gray-700/60', darkText: 'dark:text-gray-300', darkBorder: 'dark:border-gray-500' },
};

export const SPELL_CASTING_TIME_ICONS: Record<string, { icon: string; name: string; description: string }> = {
  '1': { icon: '⚡', name: 'Azonnali (1 másodperc)', description: 'A varázslat gyakorlatilag azonnal hat. A varázsló egyetlen szabad akciójában leadhatja.' },
  '2': { icon: '⚡', name: 'Gyors (2 másodperc)', description: 'A varázslat gyorsan végrehajtható, de nem azonnali.' },
  '3': { icon: '⚡', name: 'Közepes (3 másodperc)', description: 'A varázslat közepes időt vesz igénybe a végrehajtásához.' },
  '4': { icon: '⏳', name: 'Lassú (4 másodperc)', description: 'A varázslat lassabb, több időt igényel a végrehajtás.' },
  '5': { icon: '⏳', name: 'Nagyon lassú (5 másodperc)', description: 'A varázslat nagyon sok időt vesz igénybe, a varázsló sebezhető közben.' },
  '1 rd.': { icon: '🔄', name: '1 kör', description: 'A varázslat végrehajtása egy teljes körig tart (6 másodperc).' },
  '1 turn': { icon: '⏳', name: '1 forduló (10 kör)', description: 'A varázslat végrehajtása egy teljes fordulóig tart (10 kör = 1 perc).' },
  '10': { icon: '⏳', name: '10 kör', description: 'A varázslat 10 körig tart a végrehajtása (1 perc).' },
  '1 min.': { icon: '⏱️', name: '1 perc', description: 'A varázslat végrehajtása egy teljes percig tart.' },
  '10 min.': { icon: '⏱️', name: '10 perc', description: 'A varázslat végrehajtása 10 percig tart.' },
  '1 hr': { icon: '🕐', name: '1 óra', description: 'A varázslat végrehajtása egy teljes órát vesz igénybe.' },
  '12+ hrs': { icon: '🌙', name: '12+ óra', description: 'A varázslat egész napos rituálé, több órát vesz igénybe.' },
  'Special': { icon: '✨', name: 'Különleges', description: 'A varázslatnak egyedi végrehajtási ideje van, amely a szövegben van leírva.' },
};

export const SPELL_DURATION_ICONS: Record<string, { icon: string; name: string; description: string }> = {
  'Azonnali': { icon: '💥', name: 'Azonnali', description: 'A varázslat hatása azonnal jelentkezik és azonnal megszűnik. Nincs időtartama.' },
  'Instant': { icon: '💥', name: 'Azonnali', description: 'A varázslat hatása azonnal jelentkezik és azonnal megszűnik. Nincs időtartama.' },
  '1 rd.': { icon: '⏱️', name: '1 kör', description: 'A varázslat hatása egy körig tart (6 másodperc).' },
  '1 kör': { icon: '⏱️', name: '1 kör', description: 'A varázslat hatása egy körig tart (6 másodperc).' },
  '2 rd.': { icon: '⏱️', name: '2 kör', description: 'A varázslat hatása 2 körig tart (12 másodperc).' },
  '1 turn': { icon: '⏳', name: '1 forduló (10 kör)', description: 'A varázslat hatása egy fordulóig tart (10 kör = 1 perc).' },
  '1 min.': { icon: '⏰', name: '1 perc', description: 'A varázslat hatása 1 percig tart.' },
  '2 min.': { icon: '⏰', name: '2 perc', description: 'A varázslat hatása 2 percig tart.' },
  '10 min.': { icon: '⏰', name: '10 perc', description: 'A varázslat hatása 10 percig tart.' },
  '1 hr': { icon: '🕐', name: '1 óra', description: 'A varázslat hatása 1 óráig tart.' },
  '2 hr': { icon: '🕐', name: '2 óra', description: 'A varázslat hatása 2 óráig tart.' },
  '6 hr': { icon: '🕕', name: '6 óra', description: 'A varázslat hatása 6 óráig tart.' },
  '8 hr': { icon: '🕗', name: '8 óra', description: 'A varázslat hatása 8 óráig tart.' },
  '12 hr': { icon: '🕛', name: '12 óra', description: 'A varázslat hatása 12 óráig tart.' },
  '24 hr': { icon: '🌙', name: '24 óra', description: 'A varázslat hatása egy teljes napig tart.' },
  '1 nap': { icon: '🌙', name: '1 nap', description: 'A varázslat hatása egy teljes napig tart.' },
  '1 hét': { icon: '📅', name: '1 hét', description: 'A varázslat hatása egy teljes hétig tart.' },
  '10 nap': { icon: '📅', name: '10 nap', description: 'A varázslat hatása 10 napig tart.' },
  '1 szint': { icon: '📈', name: '1 szint/perc', description: 'A varázslat hatása 1 perc/szint ideig tart.' },
  '1/szint': { icon: '📈', name: '1 perc/szint', description: 'A varázslat hatása 1 perc per varázslatszint ideig tart.' },
  '2/szint': { icon: '📈', name: '2 kör/szint', description: 'A varázslat hatása 2 kör per varázslatszint ideig tart.' },
  '1 kör/szint': { icon: '📈', name: '1 kör/szint', description: 'A varázslat hatása 1 kör per varázslatszint ideig tart.' },
  '1 perc/szint': { icon: '📈', name: '1 perc/szint', description: 'A varázslat hatása 1 perc per varázslatszint ideig tart.' },
  '1 óra/szint': { icon: '📈', name: '1 óra/szint', description: 'A varázslat hatása 1 óra per varázslatszint ideig tart.' },
  'Különleges': { icon: '✨', name: 'Különleges', description: 'A varázslatnak egyedi időtartama van, amely a szövegben van leírva.' },
  'Special': { icon: '✨', name: 'Különleges', description: 'A varázslatnak egyedi időtartama van, amely a szövegben van leírva.' },
};

export const SPELL_RANGE_ICONS: Record<string, { icon: string; name: string; description: string }> = {
  '0': { icon: '🏠', name: 'Saját hely (Self)', description: 'A varázslat a varázslóra hat, vagy a varázsló helyzetéből indul ki.' },
  '0 ft.': { icon: '🏠', name: 'Saját hely (Self)', description: 'A varázslat a varázslóra hat, vagy a varázsló helyzetéből indul ki.' },
  'Érintés': { icon: '✋', name: 'Érintés (Touch)', description: 'A varázslónak meg kell érintenie a célpontot a varázslat hatásához.' },
  'Touch': { icon: '✋', name: 'Érintés (Touch)', description: 'A varázslónak meg kell érintenie a célpontot a varázslat hatásához.' },
  '0 láb': { icon: '🏠', name: 'Saját hely', description: 'A varázslat a varázsló helyzetéből indul ki.' },
  '10 láb': { icon: '📏', name: '10 láb', description: 'A varázslat 10 láb távolságra hat a varázslótól.' },
  '10 yard+10/szint': { icon: '📏', name: '10 yard + 10/szint', description: 'A varázslat hatótávolsága 10 yard plusz 10 yard varázslatszintenként.' },
  '30 láb': { icon: '📏', name: '30 láb', description: 'A varázslat 30 láb távolságra hat a varázslótól.' },
  '60 láb': { icon: '📏', name: '60 láb', description: 'A varázslat 60 láb távolságra hat a varázslótól.' },
  '90 láb': { icon: '📏', name: '90 láb', description: 'A varázslat 90 láb távolságra hat a varázslótól.' },
  '120 láb': { icon: '📏', name: '120 láb', description: 'A varázslat 120 láb távolságra hat a varázslótól.' },
  '150 láb': { icon: '📏', name: '150 láb', description: 'A varázslat 150 láb távolságra hat a varázslótól.' },
  '180 láb': { icon: '📏', name: '180 láb', description: 'A varázslat 180 láb távolságra hat a varázslótól.' },
  '240 láb': { icon: '📏', name: '240 láb', description: 'A varázslat 240 láb távolságra hat a varázslótól.' },
  'Special': { icon: '✨', name: 'Különleges', description: 'A varázslatnak egyedi hatótávolsága van, amely a szövegben van leírva.' },
};

export const SPELL_COMPONENT_ICONS: Record<string, { icon: string; name: string; description: string }> = {
  'V': { icon: '🗣️', name: 'Hang (Verbal)', description: 'A varázsló hangosan kimondja a varázsige szavait. A varázslónak képesnek kell lennie beszélnie.' },
  'S': { icon: '✋', name: 'Gesztus (Somatic)', description: 'A varázsló speciális kézmozdulatokat végez. A varázslónak szabad keze kell legyen a mozdulatok végrehajtásához.' },
  'M': { icon: '🔮', name: 'Anyag (Material)', description: 'A varázsló speciális anyagot használ a varázslat elvégzéséhez. Az anyag a varázslat leadásakor elfogy, hacsak nincs másképp jelezve.' },
  'F': { icon: '💎', name: 'Fókusz', description: 'A varázsló egy speciális fókusz tárgyat használ a varázslat elvégzéséhez. A fókusz nem fogy el a varázslat használatakor.' },
  'G': { icon: '📐', name: 'Geometria', description: 'A varázsló speciális rajzot vagy jelet készít a talajra. A rajz nem fogy el a varázslat leadásakor.' },
  'XP': { icon: '⭐', name: 'Tapasztalat', description: 'A varázsló tapasztalati pontokat áldoz a varázslat elvégzéséhez. Az XP a varázslat leadásakor elvész.' },
};

export const ALIGNMENT_DESCRIPTIONS: Record<string, { name: string; abbreviation: string; description: string; examples: string[] }> = {
  lawful_good: { name: 'Törvényes Jó', abbreviation: 'TJ', description: 'A törvényes jó jelleműek hisznek a jó cselekedetekben és a rend betartásában. Ők a hősök, akik a jog és az igazság nevében harcolnak. Szabálykövetők és erkölcsösek, de nem vakon engedelmeskednek.', examples: ['Paladinok', 'Lovagok', 'Igazságos bírák'] },
  neutral_good: { name: 'Semleges Jó', abbreviation: 'SJ', description: 'A semleges jó jelleműek a jót cselekszik, de nem ragaszkodnak vakon a szabályokhoz vagy a káoszhoz. Szabadságszeretők és segítőkészek, akik a jó ügyért harcolnak bármilyen eszközzel.', examples: ['Gyógyítók', 'Természetvédők', 'Kalandorok'] },
  chaotic_good: { name: 'Kaotikus Jó', abbreviation: 'KJ', description: 'A kaotikus jó jelleműek a jót cselekszik, de nem törődnek a szabályokkal vagy a társadalmi normákkal. Szabadságszeretők és lázadók, akik az egyéni szabadságért harcolnak.', examples: ['Banditák', 'Lázadók', 'Szabad szellemek'] },
  lawful_neutral: { name: 'Törvényes Semleges', abbreviation: 'TS', description: 'A törvényes semleges jelleműek a szabályokat és a rendet követik, de nem feltétlenül a jó ügyért. Ők a katonák, akik parancsot teljesítenek, és a bírák, akik az igazságot szolgálják.', examples: ['Katonák', 'Bírák', 'Szerzetesek'] },
  true_neutral: { name: 'Valódi Semleges', abbreviation: 'VS', description: 'A valódi semleges jelleműek az egyensúlyt keresik a jó és a gonosz, a rend és a káosz között. Nem állnak egyik oldalra sem, és az egyensúly fenntartására törekszenek.', examples: ['Druidák', 'Természet lényei', 'Mérlegelők'] },
  chaotic_neutral: { name: 'Kaotikus Semleges', abbreviation: 'KS', description: 'A kaotikus semleges jelleműek a szabadságot és a változatosságot kedvelik. Nem követnek semmilyen szabályt, és nem törődnek a következményekkel. Ők a szabad szellemek.', examples: ['Kalózok', 'Kalandorok', 'Vándorok'] },
  lawful_evil: { name: 'Törvényes Gonosz', abbreviation: 'TG', description: 'A törvényes gonosz jelleműek a szabályokat és a rendet használják a gonosz céljaik elérésére. Ők a despoták, akik az erőszakot és a hatalmat használják.', examples: ['Despoták', 'Gonosz papok', 'Hadseregek'] },
  neutral_evil: { name: 'Semleges Gonosz', abbreviation: 'SG', description: 'A semleges gonosz jelleműek a gonosz cselekedeteket követnek el, de nem ragaszkodnak semmilyen szabályhoz vagy káoszhoz. Ők a zsoldosok, akik a pénzért bármit megtesznek.', examples: ['Zsoldosok', 'Orgyilkosok', 'Tolvajok'] },
  chaotic_evil: { name: 'Kaotikus Gonosz', abbreviation: 'KG', description: 'A kaotikus gonosz jelleműek a pusztítást és a káoszt kedvelik. Nem követnek semmilyen szabályt, és élvezik a szenvedést. Ők a démonok és a szörnyetegek.', examples: ['Démonok', 'Szörnyetegek', 'Őrültek'] },
};

export const WEAPON_DESCRIPTIONS: Record<string, { name: string; description: string; damageSM: string; damageL: string; speedFactor: number; type: string; size: string; profPoints: number; specialAbilities: string[] }> = {
  // === KÖZELHARCI FEGYVEREK ===
  battle_axe: { name: 'Csatabárd', description: 'Egyenes élű, egykezes bárd. Kiváló közeli fegyver harcosoknak. Mindkét kézben használható.', damageSM: '1d8', damageL: '1d8', speedFactor: 7, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: [] },
  hand_axe: { name: 'Kézi balta', description: 'Kisebb, egykezes balta. Könnyű és sokoldalú fegyver, dobható is.', damageSM: '1d6', damageL: '1d4', speedFactor: 4, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Dobható (30 láb)'] },
  club: { name: 'Bunkó', description: 'Egyszerű, egyenes fabunkó. A legegyszerűbb fegyver, szinte bárhol megtalálható.', damageSM: '1d6', damageL: '1d3', speedFactor: 4, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: [] },
  dagger: { name: 'Tőr', description: 'Rövid, hegyes pengéjű fegyver. Kézifegyver és dobófegyver is egyben. Gyakori tartalékfegyver.', damageSM: '1d4', damageL: '1d3', speedFactor: 2, type: 'Közeli', size: 'Kis', profPoints: 1, specialAbilities: ['Dobható (10 láb)'] },
  flail: { name: 'Gyalogos cséphadaró', description: 'Hosszú nyelű, láncra erősített vasgolyó. Pajzsot kerülő és páncéltörő fegyver.', damageSM: '1d6+1', damageL: '2d4', speedFactor: 7, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Pajzs bónusz semlegesítése'] },
  footman_pick: { name: 'Gyalogos csákány', description: 'Hosszú nyelű, hegyes csákányfejjel ellátott fegyver. Páncélok áttörésére tervezték.', damageSM: '1d6+1', damageL: '2d4', speedFactor: 7, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Páncéltörő'] },
  horseman_flail: { name: 'Lovas cséphadaró', description: 'Rövidebb nyelű cséphadaró, lóháton való használatra optimalizálva.', damageSM: '1d4+1', damageL: '1d4+1', speedFactor: 6, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Lóháton használható'] },
  horseman_mace: { name: 'Lovas buzogány', description: 'Rövidebb nyelű buzogány, lóháton való használatra tervezve.', damageSM: '1d6', damageL: '1d4', speedFactor: 6, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Lóháton használható'] },
  horseman_pick: { name: 'Lovas csákány', description: 'Rövidebb nyelű csákány, lovas harchoz kialakítva.', damageSM: '1d4+1', damageL: '1d4', speedFactor: 5, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Lóháton használható', 'Páncéltörő'] },
  knife: { name: 'Kés', description: 'Kisméretű vágó- és szúrófegyver. Könnyen rejthető, általános célú eszköz.', damageSM: '1d3', damageL: '1d2', speedFactor: 2, type: 'Közeli', size: 'Kis', profPoints: 1, specialAbilities: ['Dobható (10 láb)', 'Könnyen rejthető'] },
  mace: { name: 'Gyalogos buzogány', description: 'Nehéz fejű, egykezes fegyver. Kiváló páncéltörő, papok kedvelt fegyvere.', damageSM: '1d6+1', damageL: '1d6', speedFactor: 7, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Páncéltörő'] },
  morning_star: { name: 'Hajnalcsillag', description: 'Láncra erősített, tüskés vasgolyó. Szörnyű erejű áttörő fegyver.', damageSM: '2d4', damageL: '1d6+1', speedFactor: 7, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Pajzs bónusz semlegesítése'] },
  quarterstaff: { name: 'Bot', description: 'Hosszú, erős fából készült bot. Kétkezes használatra tervezett egyszerű fegyver. Utazók és varázslók kedvelt fegyvere.', damageSM: '1d6', damageL: '1d6', speedFactor: 4, type: 'Közeli', size: 'Nagy', profPoints: 1, specialAbilities: ['Kétkezes', 'Gyakori fegyver'] },
  sickle: { name: 'Sarló', description: 'Íves pengéjű mezőgazdasági eszköz, szükség esetén hatékony fegyver.', damageSM: '1d4+1', damageL: '1d4', speedFactor: 4, type: 'Közeli', size: 'Kis', profPoints: 1, specialAbilities: [] },
  spear: { name: 'Lándzsa', description: 'Hosszú nyelű, hegyes fegyver. Sokoldalú, dobható is. A leggyakoribb fegyver a világon.', damageSM: '1d6', damageL: '1d8', speedFactor: 6, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Dobható (20 láb)', 'Kétkezes', 'Felállított lándzsa'] },
  whip: { name: 'Korbács', description: 'Hosszú, bőrből font ostor. Távoli támadásokra és fegyvertelen ellenfelek leverésére használható.', damageSM: '1d2', damageL: '1', speedFactor: 8, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Fegyvertelen ellenfél leverése', 'Távolsági támadás'] },
  // === KARDOK ===
  bastard_sword: { name: 'Fattyúkard', description: 'Hosszabb markolatú kard, amelyet egy vagy két kézzel is lehet használni. Kétkezes használat esetén nagyobb sebzést okoz.', damageSM: '2d4', damageL: '2d8', speedFactor: 8, type: 'Közeli', size: 'Közepes', profPoints: 2, specialAbilities: ['Kétkezes (2d4/2d8)', 'Egykezes (1d8/1d12)'] },
  broad_sword: { name: 'Széles kard', description: 'Széles, egyenes pengéjű kard. Vágásra és szúrásra egyaránt alkalmas.', damageSM: '2d4', damageL: '1d6+1', speedFactor: 5, type: 'Közeli', size: 'Közepes', profPoints: 2, specialAbilities: [] },
  long_sword: { name: 'Hosszú kard', description: 'Egyenes, hosszú pengéjű kard. A leggyakoribb kardfajta, a lovagok és harcosok elsődleges fegyvere.', damageSM: '1d8', damageL: '1d12', speedFactor: 5, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: [] },
  short_sword: { name: 'Rövid kard', description: 'Rövidebb, könnyű kard. Gyors és sokoldalú, szúrásra optimalizálva.', damageSM: '1d6', damageL: '1d8', speedFactor: 3, type: 'Közeli', size: 'Kis', profPoints: 1, specialAbilities: [] },
  great_sword: { name: 'Kétkezes kard', description: 'Nagy, kétkezes kard. A legpusztítóbb kardfajta, hatalmas erőt kíván.', damageSM: '1d10', damageL: '3d6', speedFactor: 10, type: 'Közeli', size: 'Nagy', profPoints: 2, specialAbilities: ['Kétkezes', 'Lassú'] },
  scimitar: { name: 'Handzsár', description: 'Hajlított pengéjű, egykezes kard. Gyors és hatékony vágófegyver, keleten elterjedt.', damageSM: '1d8', damageL: '1d8', speedFactor: 5, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: [] },
  rapier: { name: 'Tőrkard', description: 'Vékony, hajlékony, hegyes pengéjű kard. Szúrásra specializálódott, párbajok kedvelt fegyvere.', damageSM: '1d6', damageL: '1d8', speedFactor: 2, type: 'Közeli', size: 'Kis', profPoints: 1, specialAbilities: ['Gyors'] },
  // === BALTÁK ===
  greataxe: { name: 'Nagy fejsze', description: 'Hatalmas, kétkezes fejsze. Pusztító erejű fegyver, de lassú és nehézkes.', damageSM: '1d8+1', damageL: '1d8+2', speedFactor: 7, type: 'Közeli', size: 'Nagy', profPoints: 2, specialAbilities: ['Kétkezes'] },
  // === ÜTŐFEGYVEREK ===
  war_hammer: { name: 'Háborús kalapács', description: 'Nehéz fejű, egykezes harci kalapács. Kiváló páncélok ellen, a törpök kedvelt fegyvere.', damageSM: '1d4+1', damageL: '1d4', speedFactor: 4, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Páncéltörő'] },
  // === SZÚRÓFEGYVEREK ===
  trident: { name: 'Háromágú szigony', description: 'Három hegyes ággal ellátott lándzsa. Halászatban és harcban egyaránt használatos.', damageSM: '1d6+1', damageL: '3d4', speedFactor: 7, type: 'Közeli', size: 'Nagy', profPoints: 1, specialAbilities: ['Dobható (10 láb)'] },
  // === LÁNDZSÁK ===
  javelin: { name: 'Dárda', description: 'Rövid, könnyű lándzsa. Dobásra tervezték, de közelharcban is használható.', damageSM: '1d6', damageL: '1d6', speedFactor: 4, type: 'Lőfegyver', size: 'Közepes', profPoints: 1, specialAbilities: ['Dobható (30 láb)', 'Közelharcban is használható'] },
  javelin_melee: { name: 'Dárda (közelharc)', description: 'A dárda közelharci változata: rövid, könnyű lándzsaként forgatják, kifejezetten kézitusára. Ugyanaz a fegyver, mint a dobó dárda, csak közelharcra kihegyezve.', damageSM: '1d6', damageL: '1d6', speedFactor: 4, type: 'Közeli', size: 'Közepes', profPoints: 1, specialAbilities: ['Közelharcban használható', 'Dobható (30 láb)'] },
  // === NYELES FEGYVEREK (Polearmok) ===
  glaive: { name: 'Glaive', description: 'Hosszú nyelű, széles pengéjű nyeles fegyver. Kétkezes használatra tervezték.', damageSM: '1d6+1', damageL: '2d4', speedFactor: 8, type: 'Közeli', size: 'Nagy', profPoints: 2, specialAbilities: ['Kétkezes', 'Hosszú elérés'] },
  glaive_guisarme: { name: 'Glaive-guisarme', description: 'A glaive és guisarme kombinációja, pengével és horoggal is ellátva. Lábakat és pajzsokat horoghat ki.', damageSM: '2d4', damageL: '2d6', speedFactor: 9, type: 'Közeli', size: 'Nagy', profPoints: 2, specialAbilities: ['Kétkezes', 'Pajzs kihorgolása', 'Lábak horogása'] },
  halberd: { name: 'Alabárd', description: 'Hosszú nyelű, fejsze és lándzsahegy kombinációja. A legnépszerűbb nyeles fegyver.', damageSM: '1d10', damageL: '2d6', speedFactor: 9, type: 'Közeli', size: 'Nagy', profPoints: 2, specialAbilities: ['Kétkezes', 'Hosszú elérés', 'Vágás és szúrás'] },
  // === LŐFEGYVEREK ===
  dart: { name: 'Dobótüske', description: 'Kis, könnyű dobófegyver. Nagyon gyorsan lehet többet is eldobni belőle.', damageSM: '1d3', damageL: '1d2', speedFactor: 2, type: 'Lőfegyver', size: 'Kis', profPoints: 1, specialAbilities: ['ROF: 3', 'Hatótáv: 20 láb'] },
  short_bow: { name: 'Rövid íj', description: 'Könnyű, rövid íj. Könnyen kezelhető, lóháton is használható.', damageSM: '1d6', damageL: '1d6', speedFactor: 7, type: 'Lőfegyver', size: 'Közepes', profPoints: 1, specialAbilities: ['Hatótáv: 50 láb', 'Lóháton használható'] },
  long_bow: { name: 'Hosszú íj', description: 'Nagy, erős íj. Hatalmas hatótávolságú és áthatoló erejű.', damageSM: '1d8', damageL: '1d8', speedFactor: 8, type: 'Lőfegyver', size: 'Nagy', profPoints: 1, specialAbilities: ['Hatótáv: 150 láb', 'Páncéltörő'] },
  light_crossbow: { name: 'Könnyű nyílpuska', description: 'Könnyű, egykezes nyílpuska. Pontos és erős, de lassú újratöltésű.', damageSM: '1d4', damageL: '1d4', speedFactor: 7, type: 'Lőfegyver', size: 'Közepes', profPoints: 1, specialAbilities: ['Hatótáv: 120 láb'] },
  heavy_crossbow: { name: 'Nehéz nyílpuska', description: 'Nehéz, erős nyílpuska. Pusztító erejű, de nagyon lassú újratöltésű.', damageSM: '1d4+1', damageL: '1d6+1', speedFactor: 10, type: 'Lőfegyver', size: 'Közepes', profPoints: 1, specialAbilities: ['Hatótáv: 180 láb', 'Erős'] },
  sling: { name: 'Parittya', description: 'Egyszerű, hajlékony szíjdarab, mellyel köveket lehet nagy erővel dobni. Olcsó és könnyen beszerezhető.', damageSM: '1d4', damageL: '1d4', speedFactor: 6, type: 'Lőfegyver', size: 'Kis', profPoints: 1, specialAbilities: ['Hatótáv: 50 láb', 'Lőszer: kövek/ólomgolyók'] },
};

export const ARMOR_DESCRIPTIONS: Record<string, { name: string; description: string; baseAC: number; weight: number; cost: number; maxDexBonus: number; spellFailure: number; movementPenalty: number; specialAbilities: string[] }> = {
  padded: { name: 'Pikkelypáncél', description: 'Tömött pamut vagy gyapjú rétegekből álló páncél. Könnyű és olcsó.', baseAC: 8, weight: 10, cost: 50, maxDexBonus: 8, spellFailure: 0, movementPenalty: 0, specialAbilities: ['Könnyű', 'Olcsó'] },
  leather: { name: 'Bőrvért', description: 'Keményített bőrből készült páncél. Könnyű és rugalmas.', baseAC: 7, weight: 15, cost: 200, maxDexBonus: 6, spellFailure: 5, movementPenalty: 0, specialAbilities: ['Könnyű', 'Rugalmas'] },
  studded_leather: { name: 'Kivert bőr', description: 'Szegecsekkel megerősített bőrpáncél. Erősebb a sima bőrnél.', baseAC: 6, weight: 25, cost: 350, maxDexBonus: 5, spellFailure: 10, movementPenalty: 0, specialAbilities: ['Mérsékelt védelem'] },
  hide: { name: 'Rejtett páncél', description: 'Vastag, nyers állatbőrből készült páncél. Nehéz és kényelmetlen.', baseAC: 5, weight: 30, cost: 175, maxDexBonus: 4, spellFailure: 15, movementPenalty: 0, specialAbilities: ['Nehéz'] },
  ring_mail: { name: 'Gyűrűspostapáncél', description: 'Kis vasgyűrűkből összekapcsolt postapáncél. Közepes védelem.', baseAC: 5, weight: 35, cost: 300, maxDexBonus: 4, spellFailure: 15, movementPenalty: 0, specialAbilities: ['Közepes védelem'] },
  chain_mail: { name: 'Láncing', description: 'Összekapcsolt láncszemekből álló páncél. Jó védelem, de korlátozza a mozgást.', baseAC: 4, weight: 40, cost: 750, maxDexBonus: 2, spellFailure: 30, movementPenalty: 0, specialAbilities: ['Jó védelem'] },
  splint_mail: { name: 'Merev páncél', description: 'Vaslemezekből és láncszemekből álló páncél. Nehéz, de erős.', baseAC: 3, weight: 45, cost: 800, maxDexBonus: 1, spellFailure: 35, movementPenalty: 1, specialAbilities: ['Nehéz', 'Erős'] },
  banded_mail: { name: 'Sávospáncél', description: 'Vaslemezekből és láncszemekből álló páncél. Erős és masszív.', baseAC: 3, weight: 45, cost: 900, maxDexBonus: 1, spellFailure: 35, movementPenalty: 1, specialAbilities: ['Nehéz', 'Erős'] },
  plate_mail: { name: 'Lemezvértezet', description: 'Nagy vaslemezekből és láncszemekből álló páncél. A legjobb védelem, de nagyon nehéz.', baseAC: 2, weight: 50, cost: 1500, maxDexBonus: 0, spellFailure: 40, movementPenalty: 1, specialAbilities: ['Kiváló védelem', 'Nagyon nehéz'] },
  full_plate: { name: 'Teljes lemezvértezet', description: 'Teljesen testre szabott lemezpáncél. A legjobb páncél, de rendkívül nehéz.', baseAC: 1, weight: 65, cost: 4500, maxDexBonus: 0, spellFailure: 50, movementPenalty: 2, specialAbilities: ['Legjobb védelem', 'Rendkívül nehéz'] },
  shield: { name: 'Pajzs', description: 'Védeszköz, amelyet a kézben tartanak. Növeli a védelmet.', baseAC: -1, weight: 10, cost: 300, maxDexBonus: 0, spellFailure: 5, movementPenalty: 0, specialAbilities: ['+1 AC bónusz', 'Kiegészítő védelem'] },
};

export const CLASS_DESCRIPTIONS: Record<string, { name: string; description: string; requirements: string; hitDie: string; weapons: string; abilities: string[] }> = {
  fighter: {
    name: 'Harcos',
    description: 'A leginkább fegyveres harcra specializálódott kaszt. Minden fajta, elsődleges képesség az Erő. Minden pajzsot, vértezetet, fegyvert és ezek mágikus változatait szabadon használhatja.',
    requirements: 'Min. 9 Erő.',
    hitDie: 'd10 (9. szint után +3/szint)',
    weapons: 'Bármilyen fegyver és vértezet',
    abilities: ['9. szinten \"úr\" lesz belőle, emberek szegődnek hozzá', 'Elit testőrség 10. szinttől', 'Különleges specializáció fegyverekre'],
  },
  mage: {
    name: 'Varázsló',
    description: 'Egész életüket a varázslásnak szentelik, így a fegyveres harcban igen gyengék. A varázskönyvükből memorizálják a varázslatokat. 9. szinttől létrehozhatnak új varázstárgyakat.',
    requirements: 'Min. 9 Intelligencia.',
    hitDie: 'd4 (10. szint után +1/szint)',
    weapons: 'Tőr, Tőke, Kés, Bot, Parittya. Nem viselhet vértezetet.',
    abilities: ['Varázslatok memorizálása', 'Varázskönyv kezelése', 'Ellenséges varázsló könyvéből másolás', '9. szinttől varázstárgy készítés'],
  },
  priest: {
    name: 'Pap',
    description: 'Varázstudók, de tűrhetően tudnak harcolni is. Varázslataikat isteneiktől kapják, imával memorizálhatják. Vallásukhoz feltétlen hűségesek, különben elvesztik képességeiket.',
    requirements: 'Min. 9 Bölcsesség.',
    hitDie: 'd8 (9. szint után +2/szint)',
    weapons: 'Csak tompa fegyverek. Bármilyen vértezet.',
    abilities: ['Imával varázslatok memorizálása', '2d6 élőholt turn-álása/nap', 'Speciális vallási képességek', 'Bölcsesség bónusz varázslatok'],
  },
  rogue: {
    name: 'Tolvaj',
    description: 'Az utakat járják, ritkán módosak. Gyengén harcolnak, inkább a trükközésben lelik örömüket. A legtöbb kasztal kombinálható.',
    requirements: 'Min. 9 Ügyesség.',
    hitDie: 'd6 (10. szint után +2/szint)',
    weapons: 'Bunkó, Tőke, Dobónyíl, Nyílpuska, Kés, Lasszó, Rövid kard, Hosszú kard, Parittya, Bot',
    abilities: ['Zsebmetszés, Zárnyitás, Csapdakeresés', 'Lopakodás, Árnyékba rejtőzés', 'Hallgatázás, Falmászás', 'Nyelvek értése', '10. szinttől tekercsek olvasása'],
  },
  paladin: {
    name: 'Lovag',
    description: 'Min. 12 Erő, 9 Egészség, 13 Bölcsesség, 17 Karizma. Csak Törvényes Jó ember lehet. Elsődleges képességek: Erő és Karizma. Különleges képességei: gonosz érzékelés, betegség-immunitás, gyógyítás.',
    requirements: 'Min. 12 Erő, 9 Egészség, 13 Bölcsesség, 17 Karizma. Csak Törvényes Jó.',
    hitDie: 'd10 (mint harcos)',
    weapons: 'Bármilyen fegyver és vértezet',
    abilities: ['60 yardon belül gonosz érzékelés', '+2 minden mentődobáshoz', 'Immunis betegségekkel szemben', '2HP/szint/nap gyógyítás kézrátétellel', '9. szinttől papi varázslatok'],
  },
  ranger: {
    name: 'Vándor',
    description: 'Min. 13 Erő, 13 Ügyesség, 14 Egészség, 14 Bölcsesség. Csak Ember, Tünde vagy Féltünde lehet. A természet őrzői, akik az erdőkben és vadonokban élnek.',
    requirements: 'Min. 13 Erő, 13 Ügyesség, 14 Egészség, 14 Bölcsesség.',
    hitDie: 'd10 (mint harcos)',
    weapons: 'Bármilyen fegyver. Kivert bőr vagy könnyebb vértezet.',
    abilities: ['Árnyékba rejtőzés, Lopakodás', '8. szinttől papi varázslatok (Növény, Állat)', 'Nyom olvasás', '10. szinttől 2d6 követő'],
  },
  bard: {
    name: 'Bárd',
    description: 'Min. 15 Erő, 12 Ügyesség, 13 Intelligencia, 15 Karizma. Csak Ember és Féltünde lehet. Zenészek, mesélők, akik varázslataikat dallamokból merítik.',
    requirements: 'Min. 15 Erő, 12 Ügyesség, 13 Intelligencia, 15 Karizma.',
    hitDie: 'd6 (mint tolvaj)',
    weapons: 'Bármilyen fegyver. Láncingig minden vértezet.',
    abilities: ['Minden iskolából tanulhat varázslatokat', 'Tolvajképességek (átlagos)', 'Történetek és zene', '10. szinttől minden írott varázstárgy'],
  },
  druid: {
    name: 'Druida',
    description: 'Min. 12 Bölcsesség, 15 Karizma. Csak Ember és Féltünde lehet. Teljesen semleges jelleműek. A természet őrzői és védelmezői.',
    requirements: 'Min. 12 Bölcsesség, 15 Karizma. Csak Valódi Semleges.',
    hitDie: 'd8 (mint pap)',
    weapons: 'Bunkó, Sarló, Dobónyíl, Dárda, Tőke, Bot, Handzsár, Parittya. Bőrvért és fapajzs.',
    abilities: ['+2 tűz és villám elleni mentődobás', '3. szinttől természetes lények felismerése', '7. szinttől állatformába változás', 'Saját nyelv', '12. szinttől régió-vezetés'],
  },
};
