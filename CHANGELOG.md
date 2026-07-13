# Changelog

Az AD&D 2E Karakterkezelő változásnaplója.

## [0.9.6] - 2026-06-28

### Hozzáadva
- 70 papi varázslat (1-7. szint) az AD&D 2E PHB alapján — külön fájlba szervezve
- 40 druida specifikus varázslat (1-5. szint, természet mágia) — saját `'druid'` típussal
- 79 varázslói varázslat (1-9. szint) az AD&D 2E PHB alapján
- Druida varázslatok teljes frontend támogatása: szűrés, slot kijelző, memorizálás
- Druida típus a Spell típus unióban, adatbázis CHECK constraint-ben, validációkban

### Megváltoztatva
- Verziószám: 0.9.6
- Wizard varázslatok: 9 → 79 (1-9. szint lefedés)
- Priest varázslatok: 4 → 70 (1-7. szint lefedés)
- Druida varázslatok: 0 → 40 (1-5. szint)
- Duplikált varázslat ID-k javítva (`_wizard` szuffixummal: `light_wizard`, `detect_evil_wizard`, `protection_from_evil_10ft_wizard`, `hold_person_wizard`, `remove_curse_wizard`, `wall_of_fire_wizard`)
- `VALID_SPELL_TYPES` kiegészítve `'druid'`-dal a karakter validációban

### Javítva
- Druida memorizálás slot limit ellenőrzés: `slotType` helyesen `'druid'`-ként kezeli a druida varázslatokat
- Kliens oldali varázslat adatbázis frissítve a teljes wizard, priest és druid listával

## [0.9.0] - 2026-06-24

### Hozzáadva
- Karakter létrehozás, szerkesztés és törlés (puha törlés)
- 7 faj támogatása: ember, tünde, féltünde, törp, gnóm, félork, hobbit
- 8 kaszt: harcos, varázsló, pap, csavargó, lovag, vándor, bárd, druida
- Többkasztos és duplakasztos karakterek támogatása
- Kasztkövetelmények automatikus ellenőrzése
- Teljes AD&D 2E tulajdonság-módosító számítás (STR, DEX, CON, INT, WIS, CHA)
- Kivételes erő (18/xx) teljes támogatása
- THAC0, AC és mentődobás automatikus számítás
- Harci napló (támadás, sebzés, kezdeményezés)
- 26+ fegyver és 11 páncéltípus a PHB alapján
- Varázslatok kezelése (varázsló és pap, 1-3. szint)
- 26 nem fegyver képzettség
- Felszerelés kezelés (tárgyak, súly, érték)
- Karakterek JSON importálása és exportálása
- Dashboard a karakterek áttekintéséhez
- Magyar nyelvű felület
- Splash képernyő induláskor
- Automatikus frissítés (electron-updater)
- NSIS telepítő Windows-hoz

### Megváltoztatva
- Express keretrendszer eltávolítva, 230 soros mini HTTP keretrendszerrel helyettesítve
- `Module._resolveFilename` interception a `require('express')` átirányításához
- `Router` exportálás factory function-né alakítva (Express kompatibilitás)
- `uuid` áthelyezve a root `dependencies`-be (csomagolási kompatibilitás)
- `better-sqlite3` frissítve a legújabb verzióra
- Build scriptek optimalizálása (prune + locale takarítás)
- `express` és `cors` áthelyezve a `server/package.json` devDependencies-be

### Eltávolítva
- Express keretrendszer (~1.5MB futásidejű függőség)
- `cors` middleware (a mini keretrendszer kezeli)
- `create-express-shim.js` build script (Module interception helyettesíti)
- `@types/express` és `@types/cors` a root devDependencies-ből

### Javítva
- Shim-prune sorrend hiba (prune most a shim létrehozás előtt fut)
- `http-framework.js` kiterjesztés hozzáadása a `_resolveFilename` interception-hez
- Router factory function hiba ("Class constructor MiniRouter cannot be invoked without 'new'")
- Server node_modules nem került be az asar-ba (root dependencies megoldás)

### Optimalizálva
- Telepítő méret: 70MB (NSIS, maximum tömörítés)
- Locale fájlok takarítása: 54 → 2 (hu, en-us), -35.6MB
- Server node_modules pruning: 66.8MB → 12.2MB, -54.6MB
- asar méret csökkentése (Express eltávolítás)
- afterPack hook a locale fájlok törléséhez

## [0.1.0] - 2026-01-01

### Hozzáadva
- Kezdeti verzió
- Alap karakterkezelő funkciók
