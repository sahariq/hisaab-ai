/**
 * Market data WebSocket event handlers
 * @module socket/marketHandler
 */

import { pool } from '../config/database.js';
import redisClient from '../config/redis.js';
import logger from '../utils/logger.js';

// Mock market data for PSX (in production, fetch from real API)
const MOCK_STOCK_PRICES = {
  'MARI': { price: 342.50, change: 2.50, changePercent: 0.74 },
  'ENGRO': { price: 392.45, change: -1.55, changePercent: -0.39 },
  'LUCK': { price: 245.80, change: 3.20, changePercent: 1.32 },
  'OGDC': { price: 168.90, change: 1.10, changePercent: 0.66 },
  'HBL': { price: 142.35, change: 0.65, changePercent: 0.46 },
  'FFC': { price: 202.50, change: -0.50, changePercent: -0.25 },
  'SYS': { price: 890.00, change: 15.00, changePercent: 1.71 },
  'TRG': { price: 95.50, change: -2.00, changePercent: -2.05 }
};

/**
 * Start broadcasting live market data
 * @param {Object} io - Socket.IO instance
 */
export const startMarketDataBroadcast = (io) => {
  // Broadcast stock price updates every 10 seconds
  const stockInterval = setInterval(async () => {
    const updatedStocks = [];
    
    for (const [symbol, data] of Object.entries(MOCK_STOCK_PRICES)) {
      // Simulate price movement (±2%)
      const priceChange = (Math.random() - 0.5) * 4;
      const newPrice = data.price + (data.price * priceChange / 100);
      const newChange = newPrice - (data.price - data.change);
      const newChangePercent = (newChange / (data.price - data.change)) * 100;
      
      const stockData = {
        symbol,
        price: Math.round(newPrice * 100) / 100,
        change: Math.round(newChange * 100) / 100,
        changePercent: Math.round(newChangePercent * 100) / 100,
        volume: Math.floor(Math.random() * 10000000) + 1000000
      };
      
      MOCK_STOCK_PRICES[symbol] = {
        price: stockData.price,
        change: stockData.change,
        changePercent: stockData.changePercent
      };
      
      updatedStocks.push(stockData);
      
      // Emit to subscribers
      io.to(`stock:${symbol}`).emit('stock:update', {
        symbol,
        data: stockData,
        timestamp: new Date().toISOString()
      });
    }
    
    // Broadcast market summary
    io.emit('market:batch', {
      stocks: updatedStocks,
      timestamp: new Date().toISOString()
    });
  }, 10000);
  
  // Broadcast index updates every 30 seconds
  const indexInterval = setInterval(async () => {
    // Simulate index movements
    const kse100Change = (Math.random() - 0.5) * 200;
    const kmi30Change = (Math.random() - 0.5) * 150;
    
    const indexData = {
      KSE100: {
        value: Math.round(78452.50 + kse100Change),
        change: Math.round(kse100Change * 100) / 100,
        changePercent: Math.round((kse100Change / 78452.50) * 10000) / 100
      },
      KMI30: {
        value: Math.round(58921.00 + kmi30Change),
        change: Math.round(kmi30Change * 100) / 100,
        changePercent: Math.round((kmi30Change / 58921.00) * 10000) / 100
      }
    };
    
    io.emit('indices:update', {
      indices: indexData,
      timestamp: new Date().toISOString()
    });
  }, 30000);
  
  logger.info('Market data broadcast started (stocks: 10s, indices: 30s)');
  
  // Return intervals for cleanup
  return { stockInterval, indexInterval };
};

/**
 * Get current market snapshot
 * @returns {Promise<Object>} Market snapshot
 */
export const getMarketSnapshot = async () => {
  try {
    const stocks = Object.entries(MOCK_STOCK_PRICES).map(([symbol, data]) => ({
      symbol,
      ...data
    }));
    
    // Sort by change percentage
    const topGainers = [...stocks]
      .sort((a, b) => b.changePercent - a.changePercent)
      .slice(0, 5);
    
    const topLosers = [...stocks]
      .sort((a, b) => a.changePercent - b.changePercent)
      .slice(0, 5);
    
    return {
      stocks,
      topGainers,
      topLosers,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    logger.error('Get market snapshot error:', error);
    return null;
  }
};

/**
 * Subscribe client to market data
 * @param {Object} socket - Socket instance
 * @param {Array} symbols - Stock symbols to subscribe
 */
export const subscribeToMarketData = (socket, symbols) => {
  symbols.forEach(symbol => {
    socket.join(`stock:${symbol.toUpperCase()}`);
  });
  
  // Send initial data
  const initialData = {};
  symbols.forEach(symbol => {
    if (MOCK_STOCK_PRICES[symbol.toUpperCase()]) {
      initialData[symbol] = MOCK_STOCK_PRICES[symbol.toUpperCase()];
    }
  });
  
  socket.emit('market:initial', {
    stocks: initialData,
    timestamp: new Date().toISOString()
  });
};