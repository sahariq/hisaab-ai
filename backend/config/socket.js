import { Server } from 'socket.io';
import { verifyToken } from '../utils/jwt.js';
import pool from './database.js';

let io = null;

/**
 * Initialize Socket.io server
 */
export const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
      methods: ['GET', 'POST']
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25000,
    pingTimeout: 60000
  });

  // Middleware for authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      const decoded = verifyToken(token);
      socket.userId = decoded.id;
      socket.userEmail = decoded.email;
      next();
    } catch (error) {
      console.error('Socket authentication error:', error.message);
      next(new Error('Authentication error: Invalid token'));
    }
  });

  // Connection handler
  io.on('connection', (socket) => {
    console.log(`✅ User ${socket.userId} connected: ${socket.id}`);

    // Join user-specific room
    const userRoom = `portfolio:${socket.userId}`;
    socket.join(userRoom);
    console.log(`📍 User ${socket.userId} joined room: ${userRoom}`);

    // Join market updates room
    socket.join('market:live');
    console.log(`📍 User ${socket.userId} joined room: market:live`);

    // Join shariah alerts room
    socket.join('shariah:alerts');
    console.log(`📍 User ${socket.userId} joined room: shariah:alerts`);

    // Send connection confirmation
    socket.emit('connection:success', {
      message: 'Connected to HisaabAI WebSocket server',
      userId: socket.userId,
      timestamp: new Date().toISOString()
    });

    // Handle portfolio subscription
    socket.on('portfolio:subscribe', (data) => {
      const { portfolioId } = data;
      const portfolioRoom = `portfolio:${socket.userId}:${portfolioId}`;
      socket.join(portfolioRoom);
      console.log(`📍 User ${socket.userId} subscribed to portfolio ${portfolioId}`);

      socket.emit('portfolio:subscribed', {
        portfolioId,
        message: `Subscribed to portfolio ${portfolioId}`,
        timestamp: new Date().toISOString()
      });
    });

    // Handle portfolio unsubscription
    socket.on('portfolio:unsubscribe', (data) => {
      const { portfolioId } = data;
      const portfolioRoom = `portfolio:${socket.userId}:${portfolioId}`;
      socket.leave(portfolioRoom);
      console.log(`📍 User ${socket.userId} unsubscribed from portfolio ${portfolioId}`);

      socket.emit('portfolio:unsubscribed', {
        portfolioId,
        message: `Unsubscribed from portfolio ${portfolioId}`,
        timestamp: new Date().toISOString()
      });
    });

    // Handle stock subscription
    socket.on('stock:subscribe', (data) => {
      const { symbol } = data;
      const stockRoom = `stock:${symbol}`;
      socket.join(stockRoom);
      console.log(`📍 User ${socket.userId} subscribed to stock ${symbol}`);

      socket.emit('stock:subscribed', {
        symbol,
        message: `Subscribed to ${symbol} updates`,
        timestamp: new Date().toISOString()
      });
    });

    // Handle stock unsubscription
    socket.on('stock:unsubscribe', (data) => {
      const { symbol } = data;
      const stockRoom = `stock:${symbol}`;
      socket.leave(stockRoom);
      console.log(`📍 User ${socket.userId} unsubscribed from stock ${symbol}`);

      socket.emit('stock:unsubscribed', {
        symbol,
        message: `Unsubscribed from ${symbol} updates`,
        timestamp: new Date().toISOString()
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`❌ User ${socket.userId} disconnected: ${socket.id}`);
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`Socket error for user ${socket.userId}:`, error);
    });
  });

  console.log('🔌 Socket.io server initialized');
  return io;
};

/**
 * Get Socket.io instance
 */
export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

/**
 * Emit portfolio update to user
 */
export const emitPortfolioUpdate = (userId, portfolioId, data) => {
  if (!io) return;

  const userRoom = `portfolio:${userId}`;
  const portfolioRoom = `portfolio:${userId}:${portfolioId}`;

  io.to(userRoom).emit('portfolio:update', {
    portfolioId,
    ...data,
    timestamp: new Date().toISOString()
  });

  io.to(portfolioRoom).emit('portfolio:update', {
    portfolioId,
    ...data,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 Portfolio update emitted for user ${userId}, portfolio ${portfolioId}`);
};

/**
 * Broadcast market live prices
 */
export const broadcastMarketLive = (marketData) => {
  if (!io) return;

  io.to('market:live').emit('market:live', {
    ...marketData,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 Market live data broadcasted to ${io.engine.clientsCount} clients`);
};

/**
 * Broadcast stock price update
 */
export const broadcastStockUpdate = (symbol, priceData) => {
  if (!io) return;

  const stockRoom = `stock:${symbol}`;

  io.to(stockRoom).emit('stock:update', {
    symbol,
    ...priceData,
    timestamp: new Date().toISOString()
  });

  io.to('market:live').emit('stock:update', {
    symbol,
    ...priceData,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 Stock update emitted for ${symbol}`);
};

/**
 * Emit Shariah alert
 */
export const emitShariahAlert = (userId, alertData) => {
  if (!io) return;

  const userRoom = `portfolio:${userId}`;

  io.to(userRoom).emit('shariah:alert', {
    ...alertData,
    timestamp: new Date().toISOString()
  });

  io.to('shariah:alerts').emit('shariah:alert', {
    ...alertData,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 Shariah alert emitted for user ${userId}`);
};

/**
 * Emit Shariah status change
 */
export const emitShariahStatusChange = (symbol, oldStatus, newStatus, details) => {
  if (!io) return;

  io.to('shariah:alerts').emit('shariah:status-change', {
    symbol,
    oldStatus,
    newStatus,
    details,
    timestamp: new Date().toISOString()
  });

  io.to(`stock:${symbol}`).emit('shariah:status-change', {
    symbol,
    oldStatus,
    newStatus,
    details,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 Shariah status change emitted for ${symbol}: ${oldStatus} → ${newStatus}`);
};

/**
 * Emit holding update
 */
export const emitHoldingUpdate = (userId, portfolioId, holdingId, holdingData) => {
  if (!io) return;

  const portfolioRoom = `portfolio:${userId}:${portfolioId}`;

  io.to(portfolioRoom).emit('holding:update', {
    portfolioId,
    holdingId,
    ...holdingData,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 Holding update emitted for user ${userId}, portfolio ${portfolioId}, holding ${holdingId}`);
};

/**
 * Emit transaction notification
 */
export const emitTransactionNotification = (userId, portfolioId, transactionData) => {
  if (!io) return;

  const portfolioRoom = `portfolio:${userId}:${portfolioId}`;

  io.to(portfolioRoom).emit('transaction:created', {
    portfolioId,
    ...transactionData,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 Transaction notification emitted for user ${userId}, portfolio ${portfolioId}`);
};

/**
 * Emit purification notification
 */
export const emitPurificationNotification = (userId, portfolioId, purificationData) => {
  if (!io) return;

  const portfolioRoom = `portfolio:${userId}:${portfolioId}`;

  io.to(portfolioRoom).emit('purification:calculated', {
    portfolioId,
    ...purificationData,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 Purification notification emitted for user ${userId}, portfolio ${portfolioId}`);
};

/**
 * Get connected users count
 */
export const getConnectedUsersCount = () => {
  if (!io) return 0;
  return io.engine.clientsCount;
};

/**
 * Get room members count
 */
export const getRoomMembersCount = (room) => {
  if (!io) return 0;
  const sockets = io.sockets.adapter.rooms.get(room);
  return sockets ? sockets.size : 0;
};

/**
 * Broadcast system notification
 */
export const broadcastSystemNotification = (message, type = 'info') => {
  if (!io) return;

  io.emit('system:notification', {
    message,
    type,
    timestamp: new Date().toISOString()
  });

  console.log(`📤 System notification broadcasted: ${message}`);
};

export default io;
