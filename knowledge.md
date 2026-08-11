# AD&D 2E Karakterkezelő (adnd2_char_manager)

Webalkalmazás **AD&D 2. Edition** karakterek kezelésére. Teljes funkcionalitás: karakter létrehozás, karakterlap, felszerelés, harc, varázslatok (wizard/priest/druid), próbák, dashboard, kaland-szobák (élő dobáslog megosztás).

## 📂 Kulcsfontosságú könyvtárak

| Könyvtár | Leírás |
|----------|--------|
| `client/src/` | React frontend komponensek, hook-ok, oldalak |
| `client/src/pages/` | Oldalak: CharacterSheet, CharacterCreate, Combat, Spells, Adventure, stb. |
| `client/src/hooks/` | Egyedi hook-ok (pl. `useCharacter.ts`) |
| `client/src/store/` | Zustand állapotkezelés (köztük `adventureStore.ts`) |
| `client/src/types/` | TypeScript típusdefiníciók |
| `server/src/` | Express backend route-ok és adatbázis |
| `server/src/routes/` | API végpontok (auth, characters, combat, spells, stb.) |
| `server/src/rules/` | AD&D 2E szabályok (THAC0, combat, kit bónuszok) |
| `server/src/data/` | Spell adatok (wizard, priest, druid) |
| `server/src/adventure.ts` | Socket.IO kaland-szobák (JWT auth, dobás-broadcast) |

## 🚀 Parancsok

```bash
# Fejlesztés (szerver + kliens párhuzamosan)
npm run dev

# Szerver külön
npm run dev:server

# Kliens külön
npm run dev:client

# Production build
npm run build

# Tesztek
npm test              # client tesztek (Vitest)
cd server && npm test # server tesztek (Jest)

# Függőségek telepítése
npm run install:all
```

## 🧱 Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Zustand + React Router
- **Backend:** Node.js + Express + SQLite (better-sqlite3) + Socket.IO (kaland-szobák)
- **Auth:** JWT + bcryptjs
- **UI:** react-hot-toast, react-router-dom, zustand

## ⚠️ Fontos megjegyzések

- A projekt magyar nyelvű felülettel rendelkezik
- A kaland-szobák Socket.IO-t használnak: a szerver `initAdventureServer`-re csatlakozik az HTTP szerverre, a combat route-ok `broadcastCharacterRoll`-lal küldik a dobásokat a szobába
- A karakter adatbázis puha törlést használ (`deleted_at` mező)
- Többkasztos és duplakasztos karakterek támogatottak
- Kivételes erő (18/xx) teljes támogatással
