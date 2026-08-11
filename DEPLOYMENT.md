# AD&D 2E Karakterkezelő — Telepítési Útmutató

> **Web-only alkalmazás** — az Electron (asztali) verzió teljesen eltávolítva. Kizárólag webes telepítés (Docker vagy Node.js) támogatott.
> A **Kaland** funkció (élő dobáslog-megosztás) Socket.IO-t használ, ami a **3001-es porton** fut az Express szerverrel közös HTTP szerveren — reverse proxy mögött a WebSocket továbbítást engedélyezni kell (lásd [Biztonsági tanácsok](#-biztonsági-tanácsok)).

## 📋 Tartalomjegyzék

1. [Követelmények](#-követelmények)
2. [Gyors indítás Dockerrel](#-gyors-indítás-dockerrel)
3. [Környezeti változók](#-környezeti-változók)
4. [Production build (Docker nélkül)](#-production-build-docker-nélkül)
5. [Adatbázis kezelés](#-adatbázis-kezelés)
6. [Biztonsági tanácsok](#-biztonsági-tanácsok)

---

## ✅ Követelmények

- **Docker** & **Docker Compose** (ajánlott)
- VAGY **Node.js 20+** (Docker nélküli telepítéshez)

> A Socket.IO (Kaland-szobák) ugyanazon a porton fut, mint az Express szerver (**3001**) — külön portot nem kell megnyitni, de reverse proxy mögött a WebSocket upgrade-et továbbítani kell.

---

## 🐳 Gyors indítás Dockerrel

```bash
# 1. Másold a környezeti változók sablont
cp .env.example .env

# 2. Állítsd be a JWT titkos kulcsot (erősen ajánlott)
#    Szerkeszd a .env fájlt, és add meg a JWT_SECRET értékét:
#    JWT_SECRET=e8756d86c67c7adb5db77723e4bc85306f246e15aaef3d38d89f3be97eac921e

# 3. Build és indítás
docker-compose up --build

# 4. Az alkalmazás elérhető: http://localhost:3001
#    A Kaland-szobák Socket.IO kapcsolata a /socket.io útvonalon, ugyanezen a porton megy
```

### Háttérben futtatás

```bash
docker-compose up --build -d
```

### Naplók megtekintése

```bash
docker-compose logs -f
```

---

## 🔐 Környezeti változók

| Változó | Kötelező | Alapértelmezett | Leírás |
|---|---|---|---|
| `JWT_SECRET` | **Igen** | `e8756d...` (generált) | JWT tokenek aláírásához használt titkos kulcs. **Éles környezetben mindig állítsd be!** |
| `PORT` | Nem | `3001` | A szerver által használt port |
| `NODE_ENV` | Nem | `production` | Node.js környezet (`production` / `development`) |
| `DB_PATH` | Nem | `/app/data/adnd.db` | SQLite adatbázis fájl elérési útja |
| `APP_VERSION` | Nem | `package.json`-ből | Alkalmazás verziószáma (opcionális felülírás) |

### JWT titkos kulcs generálása

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Ezzel egy 64 karakter hosszú hexadecimális kulcsot kapsz. **Minden telepítéshez más-más kulcsot használj!**

### .env fájl példa

Nézd meg a `.env.example` fájlt a projekt gyökerében — ez tartalmazza az összes konfigurálható változót.

---

## 🏗️ Production build (Docker nélkül)

### 1. Szerver build

```bash
cd server
npm ci
npm run build
```

### 2. Kliens build

```bash
cd client
npm ci
npm run build
```

### 3. Indítás

```bash
cd server

# Környezeti változók beállítása
export JWT_SECRET="e8756d86c67c7adb5db77723e4bc85306f246e15aaef3d38d89f3be97eac921e"
export NODE_ENV=production
export PORT=3001
export DB_PATH="./data/adnd.db"

# Indítás
node dist/index.js
```

---

## 💾 Adatbázis kezelés

Az alkalmazás SQLite adatbázist használ, ami a `DB_PATH` által megadott helyen található.

### Dockerben

Az adatbázis egy Docker volume-ban tárolódik (`adnd-data`), így az adatok az újraindítások után is megmaradnak.

Adatok backupja Dockerből:
```bash
docker run --rm -v adnd-data:/data -v $(pwd):/backup alpine tar czf /backup/adnd-backup.tar.gz /data/adnd.db
```

### Adatbázis reset

```bash
# Állítsd le a szolgáltatást
docker-compose down

# Töröld a volume-ot (MINDEN ADAT ELVÉSZ!)
docker volume rm adnd2-characters_adnd-data

# Indítsd újra
docker-compose up -d
```

---

## 🛡️ Biztonsági tanácsok

### ÉLES KÖRNYEZETBEN KÖTELEZŐ:

1. **Módosítsd a JWT_SECRET-et!** Soha ne használd az alapértelmezett vagy a példában szereplő kulcsot.
2. **Használj HTTPS-t!** Javasolt reverse proxy (nginx, Caddy) mögé rakni az alkalmazást.
3. **Rendszeres backup!** Az SQLite adatbázis fájlt rendszeresen mentsd le.
4. **Frissítsd a függőségeket!** Rendszeresen futtasd a Docker build-et a biztonsági frissítésekért.

### Példa nginx reverse proxy konfigurációhoz (Kaland/Socket.IO-val):

A **Kaland** funkció Socket.IO-t használ — a WebSocket upgrade-et továbbítani kell (`Upgrade` / `Connection: upgrade` fejlécek). A Socket.IO a szerverrel azonos porton (`3001`) fut, a `/socket.io` útvonalon:

```nginx
server {
    listen 443 ssl;
    server_name karakterszerkeszto.example.com;

    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket támogatás a Kaland (Socket.IO) funkcióhoz
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }
}
```

**Fontos:** ha a Socket.IO kapcsolat nem jön létre (a Kaland fül „offline” marad), ellenőrizd, hogy a reverse proxy továbbítja-e a WebSocket upgrade-et (`Upgrade`/`Connection` fejlécek és `proxy_http_version 1.1`). Caddy esetén a WebSocket támogatás alapból be van kapcsolva, nincs extra konfiguráció.
