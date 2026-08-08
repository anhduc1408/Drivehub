// d:\SE_GRA_ELE\drivehub\frontend\src\lib\socket.ts
import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL, ACCESS_TOKEN_KEY } from '@/constants';

// ============================================================
// SOCKET.IO CLIENT — with graceful degradation
// The backend may not have Socket.IO configured. All connection
// errors are suppressed silently; the app relies on 30s polling
// as a soft-realtime fallback (useGetSlots refetchInterval).
// ============================================================

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    socket = io(SOCKET_URL, {
      autoConnect: false,
      auth: { token },
      transports: ['websocket', 'polling'],
      // Reconnection settings — limit retries to avoid log spam
      reconnection: true,
      reconnectionAttempts: 3,
      reconnectionDelay: 5000,
      timeout: 5000,
    });

    // Suppress connection errors silently (backend may not have Socket.IO)
    socket.on('connect_error', () => {
      // Silent — 30s polling in TanStack Query acts as fallback
    });
  }
  return socket;
}

export function connectSocket(): void {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
}

export function disconnectSocket(): void {
  if (socket?.connected) {
    socket.disconnect();
  }
  socket = null;
}

export function updateSocketToken(token: string): void {
  if (socket) {
    socket.auth = { token };
  }
}
