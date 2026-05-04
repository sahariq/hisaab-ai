import { io } from 'socket.io-client';
import { getToken } from './client.js';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

let socket = null;

export const connectSocket = () => {
  if (socket?.connected) return socket;

  socket = io(WS_URL, {
    auth: { token: getToken() },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  socket.on('connect', () => {
    console.log('[WS] connected', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.warn('[WS] disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    console.error('[WS] connection error:', err.message);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

// ── Subscriptions ─────────────────────────────────────────────────────────────

// Real-time price updates for a list of symbols
export const subscribePrices = (symbols, onUpdate) => {
  const s = connectSocket();
  s.emit('subscribe:prices', { symbols });
  s.on('price:update', onUpdate);
  return () => {
    s.emit('unsubscribe:prices', { symbols });
    s.off('price:update', onUpdate);
  };
};

// Portfolio-level notifications
export const subscribePortfolio = (portfolioId, onNotification) => {
  const s = connectSocket();
  s.emit('subscribe:portfolio', { portfolioId });
  s.on('portfolio:update', onNotification);
  return () => {
    s.emit('unsubscribe:portfolio', { portfolioId });
    s.off('portfolio:update', onNotification);
  };
};

// Compliance / Shariah alerts
export const subscribeAlerts = (onAlert) => {
  const s = connectSocket();
  s.on('alert:compliance', onAlert);
  return () => s.off('alert:compliance', onAlert);
};
