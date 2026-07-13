# AD&D 2E Karakterkezelő (adnd2_char_manager)

Asztali Electron alkalmazás **AD&D 2. Edition** karakterek kezelésére. Teljes funkcionalitás: karakter létrehozás, karakterlap, felszerelés, harc, varázslatok (wizard/priest/druid), próbák, dashboard.

## 📂 Kulcsfontosságú könyvtárak

| Könyvtár | Leírás |
|----------|--------|
| `client/src/` | React frontend komponensek, hook-ok, oldalak |
| `client/src/pages/` | Oldalak: CharacterSheet, CharacterCreate, Combat, Spells, stb. |
| `client/src/hooks/` | Egyedi hook-ok (pl. `useCharacter.ts`) |
| `client/src/store/` | Zustand állapotkezelés |
| `client/src/types/` | TypeScript típusdefiníciók |
| `server/src/` | Express backend route-ok és adatbázis |
| `server/src/routes/` | API végpontok (auth, characters, combat, spells, stb.) |
| `server/src/rules/` | AD&D 2E szabályok (THAC0, combat, kit bónuszok) |
| `server/src/data/` | Spell adatok (wizard, priest, druid) |
| `electron/` | Electron asztali app konfiguráció |
| `scripts/` | Build/prune helper scriptek |

## 🚀 Parancsok

```bash
# Fejlesztés (szerver + kliens párhuzamosan)
npm run dev

# Szerver külön
npm run dev:server

# Kliens külön
npm run dev:client

# Build mindenhez
npm run build:all

# Electron asztali build (Windows)
npm run electron:build

# Tesztek
npm test              # client tesztek (Vitest)
cd server && npm test # server tesztek (Jest)

# Függőségek telepítése
npm run install:all
```

## 🧱 Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Zustand + React Router
- **Backend:** Node.js + Express + SQLite (better-sqlite3), saját mini HTTP keretrendszer
- **Asztali:** Electron + electron-builder (NSIS telepítő)
- **Auth:** JWT + bcryptjs
- **UI:** react-hot-toast, react-router-dom, zustand

## ⚠️ Fontos megjegyzések

- A projekt magyar nyelvű felülettel rendelkezik
- A szerver egyedi, mini HTTP keretrendszert használ az Express helyett (production-ben)
- A karakter adatbázis puha törlést használ (`deleted_at` mező)
- Többkasztos és duplakasztos karakterek támogatottak
- Kivételes erő (18/xx) teljes támogatással
- A server `dist/` mappában a tsc build után, de production-ben a mini http framework fut
- Fontos: a `server/package.json`-ben `devDependencies` között van az express, mert a production a mini framework-öt használja
