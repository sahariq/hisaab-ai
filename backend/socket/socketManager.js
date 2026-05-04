/**
 * WebSocket Manager - Complete Socket.io implementation
 * Handles real-time portfolio updates, market data, and notifications
 * @module socket/socketManager
 */

import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database.js';
import redisClient from '../config/redis.js';
import logger from '../utils/logger.js';

let io;
let connectedUsers = new Map(); // userId -> socketId
let userRooms = new Map(); // userId -> Set of rooms

/**
 * Initialize Socket.IO server
 * @param {http.Server} server - HTTP server instance
 */
export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
      methods: ['GET', 'POST']
    },
    path: '/socket.io',
    pingTimeout: 60000,
    pingInterval: 25000,
    transports: ['websocket', 'polling']
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        logger.warn('WebSocket connection attempt without token');
        return next(new Error('Authentication required'));
      }
      
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userId = decoded.userId || decoded.id;
      
      // Verify user exists
      const result = await pool.query(
        'SELECT id, email, first_name, last_name FROM users WHERE id = $1 AND is_active = true',
        [userId]
      );
      
      if (result.rows.length === 0) {
        return next(new Error('User not found'));
      }
      
      socket.userId = userId;
      socket.userData = result.rows[0];
      next();
    } catch (error) {
      logger.error('Socket auth error:', error);
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;
    
    // Track connected user
    connectedUsers.set(userId, socket.id);
    userRooms.set(userId, new Set());
    
    logger.info(`🔌 User ${userId} (${socket.userData?.email}) connected. Total connections: ${connectedUsers.size}`);
    
    // Send initial connection confirmation
    socket.emit('connected', {
      message: 'Connected to HisaabAI real-time server',
      userId,
      timestamp: new Date().toISOString()
    });
    
    // ============ PORTFOLIO HANDLERS ============
    
    /**
     * Subscribe to portfolio updates
     */
    socket.on('subscribe:portfolio', async (data) => {
      const { portfolioId } = data;
      
      try {
        // Verify ownership
        const result = await pool.query(
          'SELECT id, name FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
          [portfolioId, userId]
        );
        
        if (result.rows.length === 0) {
          socket.emit('error', { message: 'Portfolio not found or access denied' });
          return;
        }
        
        const roomName = `portfolio:${portfolioId}`;
        socket.join(roomName);
        userRooms.get(userId).add(roomName);
        
        // Send current portfolio data immediately
        const portfolioData = await getPortfolioSnapshot(portfolioId);
        socket.emit('portfolio:snapshot', {
          portfolioId,
          data: portfolioData,
          timestamp: new Date().toISOString()
        });
        
        logger.info(`User ${userId} subscribed to portfolio ${portfolioId}`);
        socket.emit('subscribed', { type: 'portfolio', id: portfolioId, status: 'success' });
      } catch (error) {
        logger.error('Subscribe portfolio error:', error);
        socket.emit('error', { message: 'Failed to subscribe to portfolio' });
      }
    });
    
    /**
     * Unsubscribe from portfolio updates
     */
    socket.on('unsubscribe:portfolio', (data) => {
      const { portfolioId } = data;
      const roomName = `portfolio:${portfolioId}`;
      socket.leave(roomName);
      userRooms.get(userId)?.delete(roomName);
      logger.info(`User ${userId} unsubscribed from portfolio ${portfolioId}`);
      socket.emit('unsubscribed', { type: 'portfolio', id: portfolioId });
    });
    
    // ============ MARKET DATA HANDLERS ============
    
    /**
     * Subscribe to stock price updates
     */
    socket.on('subscribe:stocks', (data) => {
      const { symbols } = data;
      const stockSymbols = Array.isArray(symbols) ? symbols : [symbols];
      
      stockSymbols.forEach(symbol => {
        const roomName = `stock:${symbol.toUpperCase()}`;
        socket.join(roomName);
        userRooms.get(userId).add(roomName);
      });
      
      logger.info(`User ${userId} subscribed to stocks: ${stockSymbols.join(', ')}`);
      socket.emit('subscribed', { type: 'stocks', symbols: stockSymbols, status: 'success' });
      
      // Send initial prices
      sendInitialStockPrices(socket, stockSymbols);
    });
    
    /**
     * Subscribe to market index updates
     */
    socket.on('subscribe:indices', (data) => {
      const { indices = ['KSE100', 'KMI30'] } = data;
      
      indices.forEach(index => {
        const roomName = `index:${index}`;
        socket.join(roomName);
        userRooms.get(userId).add(roomName);
      });
      
      logger.info(`User ${userId} subscribed to indices: ${indices.join(', ')}`);
      socket.emit('subscribed', { type: 'indices', indices, status: 'success' });
      
      // Send initial index values
      sendInitialIndexValues(socket, indices);
    });
    
    /**
     * Unsubscribe from stock updates
     */
    socket.on('unsubscribe:stocks', (data) => {
      const { symbols } = data;
      const stockSymbols = Array.isArray(symbols) ? symbols : [symbols];
      
      stockSymbols.forEach(symbol => {
        const roomName = `stock:${symbol.toUpperCase()}`;
        socket.leave(roomName);
        userRooms.get(userId)?.delete(roomName);
      });
      
      socket.emit('unsubscribed', { type: 'stocks', symbols: stockSymbols });
    });
    
    // ============ NOTIFICATION HANDLERS ============
    
    /**
     * Mark notification as read
     */
    socket.on('notification:read', async (data) => {
      const { notificationId } = data;
      
      try {
        await pool.query(
          'UPDATE notifications SET read_at = NOW() WHERE id = $1 AND user_id = $2',
          [notificationId, userId]
        );
        
        socket.emit('notification:updated', { notificationId, read: true });
      } catch (error) {
        logger.error('Mark notification read error:', error);
      }
    });
    
    /**
     * Get unread notification count
     */
    socket.on('notifications:count', async () => {
      try {
        const result = await pool.query(
          'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND read_at IS NULL',
          [userId]
        );
        
        socket.emit('notifications:count', { count: parseInt(result.rows[0].count) });
      } catch (error) {
        logger.error('Get notification count error:', error);
      }
    });
    
    // ============ AI INSIGHTS HANDLERS ============
    
    /**
     * Request AI insight for a stock
     */
    socket.on('ai:insight:request', async (data) => {
      const { symbol } = data;
      
      try {
        // Trigger AI analysis (async)
        socket.emit('ai:insight:processing', { symbol, status: 'analyzing' });
        
        // Simulate AI processing (in production, call actual AI service)
        setTimeout(() => {
          const insight = generateMockAIInsight(symbol);
          socket.emit('ai:insight', {
            symbol,
            insight,
            timestamp: new Date().toISOString()
          });
        }, 2000);
      } catch (error) {
        logger.error('AI insight request error:', error);
        socket.emit('error', { message: 'Failed to generate AI insight' });
      }
    });
    
    // ============ PORTFOLIO ACTIONS ============
    
    /**
     * Request portfolio refresh (recalculate values)
     */
    socket.on('portfolio:refresh', async (data) => {
      const { portfolioId } = data;
      
      try {
        const updatedData = await recalculatePortfolio(portfolioId);
        
        // Emit update to all subscribers of this portfolio
        io.to(`portfolio:${portfolioId}`).emit('portfolio:update', {
          portfolioId,
          data: updatedData,
          timestamp: new Date().toISOString()
        });
        
        socket.emit('portfolio:refreshed', { portfolioId, status: 'success' });
      } catch (error) {
        logger.error('Portfolio refresh error:', error);
        socket.emit('error', { message: 'Failed to refresh portfolio' });
      }
    });
    
    // ============ HEARTBEAT & DISCONNECT ============
    
    /**
     * Heartbeat ping/pong for connection health
     */
    socket.on('ping', () => {
      socket.emit('pong');
    });
    
    /**
     * Handle disconnection
     */
    socket.on('disconnect', () => {
      connectedUsers.delete(userId);
      userRooms.delete(userId);
      logger.info(`🔌 User ${userId} disconnected. Remaining connections: ${connectedUsers.size}`);
    });
  });
  
  return io;
};

/**
 * Get portfolio snapshot for initial subscription
 */
async function getPortfolioSnapshot(portfolioId) {
  try {
    const result = await pool.query(`
      SELECT 
        p.id, p.name, p.total_value, p.total_invested, 
        p.total_gain, p.gain_percentage, p.halal_ratio,
        COUNT(h.id) as holdings_count
      FROM portfolios p
      LEFT JOIN holdings h ON p.id = h.portfolio_id AND h.is_deleted = false
      WHERE p.id = $1
      GROUP BY p.id
    `, [portfolioId]);
    
    return result.rows[0] || null;
  } catch (error) {
    logger.error('Get portfolio snapshot error:', error);
    return null;
  }
}

/**
 * Send initial stock prices to client
 */
async function sendInitialStockPrices(socket, symbols) {
  try {
    const placeholders = symbols.map((_, i) => `$${i + 1}`).join(',');
    const result = await pool.query(`
      SELECT symbol, price, change_percentage, volume, last_updated
      FROM market_data
      WHERE symbol IN (${placeholders})
      ORDER BY last_updated DESC
    `, symbols);
    
    socket.emit('stocks:initial', {
      stocks: result.rows,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Send initial stock prices error:', error);
  }
}

/**
 * Send initial index values to client
 */
async function sendInitialIndexValues(socket, indices) {
  const indexData = {};
  
  for (const index of indices) {
    if (index === 'KSE100') {
      indexData.KSE100 = { value: 78452.50, change: 125.50 };
    } else if (index === 'KMI30') {
      indexData.KMI30 = { value: 58921.00, change: 892.00 };
    }
  }
  
  socket.emit('indices:initial', {
    indices: indexData,
    timestamp: new Date().toISOString()
  });
}

/**
 * Recalculate portfolio values
 */
async function recalculatePortfolio(portfolioId) {
  try {
    // Update portfolio totals based on current holdings
    await pool.query(`
      UPDATE portfolios SET
        total_value = (
          SELECT COALESCE(SUM(current_value), 0)
          FROM holdings
          WHERE portfolio_id = $1 AND is_deleted = false
        ),
        total_gain = (
          SELECT COALESCE(SUM(current_value - total_cost), 0)
          FROM holdings
          WHERE portfolio_id = $1 AND is_deleted = false
        ),
        updated_at = NOW()
      WHERE id = $1
    `, [portfolioId]);
    
    return await getPortfolioSnapshot(portfolioId);
  } catch (error) {
    logger.error('Recalculate portfolio error:', error);
    throw error;
  }
}

/**
 * Generate mock AI insight (in production, use real AI)
 */
function generateMockAIInsight(symbol) {
  const insights = [
    `${symbol} shows strong momentum with increasing volume. Technical indicators suggest bullish trend.`,
    `${symbol} is currently oversold. Consider accumulating at current levels for Shariah-compliant portfolio.`,
    `${symbol}'s fundamentals remain solid. P/E ratio below sector average.`,
    `Analysts are positive on ${symbol} with 85% buy ratings. Target price suggests 15% upside.`
  ];
  
  return insights[Math.floor(Math.random() * insights.length)];
}

// ============ EMITTER FUNCTIONS FOR OTHER SERVICES ============

/**
 * Emit portfolio update to all subscribers
 * @param {number} portfolioId - Portfolio ID
 * @param {Object} data - Update data
 */
export const emitPortfolioUpdate = async (portfolioId, data) => {
  if (!io) return;
  
  io.to(`portfolio:${portfolioId}`).emit('portfolio:update', {
    portfolioId,
    data,
    timestamp: new Date().toISOString()
  });
};

/**
 * Emit stock price update to subscribers
 * @param {string} symbol - Stock symbol
 * @param {Object} data - Price data
 */
export const emitStockUpdate = (symbol, data) => {
  if (!io) return;
  
  io.to(`stock:${symbol.toUpperCase()}`).emit('stock:update', {
    symbol,
    data,
    timestamp: new Date().toISOString()
  });
};

/**
 * Emit index update to subscribers
 * @param {string} indexName - Index name (KSE100, KMI30)
 * @param {Object} data - Index data
 */
export const emitIndexUpdate = (indexName, data) => {
  if (!io) return;
  
  io.to(`index:${indexName}`).emit('index:update', {
    index: indexName,
    data,
    timestamp: new Date().toISOString()
  });
};

/**
 * Emit Shariah alert to user
 * @param {number} userId - User ID
 * @param {Object} alert - Alert data
 */
export const emitShariahAlert = (userId, alert) => {
  if (!io) return;
  
  const socketId = connectedUsers.get(userId);
  if (socketId) {
    io.to(socketId).emit('shariah:alert', {
      ...alert,
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * Emit AI insight to user
 * @param {number} userId - User ID
 * @param {Object} insight - Insight data
 */
export const emitAIInsight = (userId, insight) => {
  if (!io) return;
  
  const socketId = connectedUsers.get(userId);
  if (socketId) {
    io.to(socketId).emit('ai:insight', {
      ...insight,
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * Broadcast market update to all connected users
 * @param {Object} data - Market data
 */
export const broadcastMarketUpdate = (data) => {
  if (!io) return;
  
  io.emit('market:update', {
    data,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send notification to specific user
 * @param {number} userId - User ID
 * @param {Object} notification - Notification data
 */
export const sendUserNotification = async (userId, notification) => {
  if (!io) return;
  
  // Store in database
  await pool.query(`
    INSERT INTO notifications (user_id, type, title, message, data, created_at)
    VALUES ($1, $2, $3, $4, $5, NOW())
  `, [userId, notification.type, notification.title, notification.message, JSON.stringify(notification.data || {})]);
  
  // Send real-time if user is connected
  const socketId = connectedUsers.get(userId);
  if (socketId) {
    io.to(socketId).emit('notification', {
      ...notification,
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * Get connected users count
 * @returns {number} Number of connected users
 */
export const getConnectedUsersCount = () => {
  return connectedUsers.size;
};

/**
 * Get IO instance for external use
 * @returns {Server} Socket.IO server instance
 */
export const getIO = () => io;