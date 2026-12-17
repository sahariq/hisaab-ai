/**
 * Price Update Background Job - Updates stock prices every 30 minutes
 * @module jobs/priceUpdateJob
 */

import cron from 'node-cron';
import { updateMarketData } from '../services/marketDataService.js';
import { pool } from '../config/database.js';
import logger from '../utils/logger.js';
import { broadcastStockUpdate as emitStockUpdate, broadcastMarketLive as broadcastMarketUpdate } from '../config/socket.js';

/**
 * Update all stock prices in market_data table
 */
const updateAllPrices = async () => {
  const startTime = Date.now();
  logger.info('Starting price update job...');
  
  try {
    // Fetch and update market data
    await updateMarketData();
    
    // Get updated prices to broadcast
    const { rows: updatedPrices } = await pool.query(`
      SELECT symbol, price, last_updated AS timestamp
      FROM market_data 
      WHERE last_updated >= NOW() - INTERVAL '5 minutes'
    `);
    
    // Emit real-time updates via WebSocket
    for (const stock of updatedPrices) {
      emitStockUpdate(stock.symbol, {
        price: stock.price,
        timestamp: stock.timestamp
      });
    }
    
    // Broadcast market summary update
    broadcastMarketUpdate({
      type: 'price_update',
      updatedStocks: updatedPrices.length,
      timestamp: new Date().toISOString()
    });
    
    const duration = Date.now() - startTime;
    logger.info(`Price update job completed in ${duration}ms. Updated ${updatedPrices.length} stocks.`);
    
    // Log job execution
    await logJobExecution('priceUpdate', 'success', duration, { stocksUpdated: updatedPrices.length });
  } catch (error) {
    logger.error('Price update job failed:', error);
    await logJobExecution('priceUpdate', 'failed', Date.now() - startTime, { error: error.message });
  }
};

/**
 * Log job execution to database
 */
const logJobExecution = async (jobName, status, duration, metadata = {}) => {
  try {
    await pool.query(`
      INSERT INTO job_history (job_name, status, duration_ms, metadata, executed_at)
      VALUES ($1, $2, $3, $4, NOW())
    `, [jobName, status, duration, JSON.stringify(metadata)]);
  } catch (err) {
    logger.error('Failed to log job execution:', err);
  }
};

/**
 * Initialize price update cron job (runs every 30 minutes)
 */
export const initPriceUpdateJob = () => {
  // Schedule job to run at minute 0 and 30 of every hour
  cron.schedule('0,30 * * * *', async () => {
    await updateAllPrices();
  });
  
  logger.info('Price update job scheduled: every 30 minutes');
  
  // Run immediately on startup
  setTimeout(async () => {
    await updateAllPrices();
  }, 5000); // Wait 5 seconds for server to fully initialize
};

export default { initPriceUpdateJob };