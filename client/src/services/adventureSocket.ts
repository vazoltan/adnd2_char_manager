import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;
let socketToken: string | null = null;

/** Létrehozza (és újra is csatlakoztatja) a kaland-socketet a jelenlegi tokennel. */
export function getAdventureSocket(): Socket {
  const token = localStorage.getItem('adnd-auth-token');
  // Ha már van socketünk ugyanazzal a tokennel, használjuk tovább — akkor is,
  // ha épp csatlakozásban van. Különben minden hívás új socketet csinál, a
  // régiről lekerülnek a listener-ek, és a státusz örökre 'connecting'-ben ragad.
  if (socket && socketToken === token) return socket;

  if (socket) {
    socket.disconnect();
    socket = null;
  }
  socketToken = token;
  socket = io({
    auth: { token },
    // Polling-első: a kézfogás stabil HTTP-pollingon megy, utána upgrade ws-re.
    // Dev módban (Vite proxy mögött) ez elkerüli a Firefox 'connection interrupted'
    // hibáját, ami a websocket-első próbálkozásnál fordult elő.
    transports: ['polling', 'websocket'],
  });
  return socket;
}

/** Bontja a socket kapcsolatot (logout / teljes leállás). */
export function disconnectAdventureSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  socketToken = null;
}

export function isAdventureSocketConnected(): boolean {
  return !!socket?.connected;
}
