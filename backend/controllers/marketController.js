/**
 * Market Data Controller - Handles PSX stock market endpoints
 * Provides real-time prices, indices, top movers, and historical data
 * @module controllers/marketController
 */

import {
  getLivePrice,
  getKSE100Index,
  getKMI30Index,
  getTopMovers,
  getSectorPerformance,
  getHistoricalPrices,
  updateMarketData
} from '../services/marketDataService.js';
import { pool } from '../config/database.js';
import logger from '../utils/logger.js';

/**
 * GET /api/market/live/:symbol
 * Get current live price for a specific stock
 */
export const getLiveStockPrice = async (req, res) => {
  try {
    const { symbol } = req.params;
    
    if (!symbol) {
      return res.status(400).json({
        success: false,
        message: 'Stock symbol is required'
      });
    }
    
    const priceData = await getLivePrice(symbol.toUpperCase());
    
    res.status(200).json({
      success: true,
      data: {
        symbol: priceData.symbol,
        price: priceData.price,
        timestamp: priceData.timestamp,
        currency: 'PKR'
      }
    });
  } catch (error) {
    logger.error(`Get live price error for ${req.params.symbol}:`, error);
    res.status(500).json({
      success: false,
      message: 'Error fetching live price',
      error: error.message
    });
  }
};

/**
 * GET /api/market/kse100
 * Get KSE-100 index value and movement
 */
export const getKSE100 = async (req, res) => {
  try {
    const indexData = await getKSE100Index();
    
    // Get previous day close for comparison
    const previousResult = await pool.query(`
      SELECT value FROM index_history 
      WHERE index_name = 'KSE-100' 
      AND date < CURRENT_DATE 
      ORDER BY date DESC 
      LIMIT 1
    `);
    
    const previousClose = previousResult.rows[0]?.value || indexData.value;
    const change = indexData.value - previousClose;
    const changePercent = (change / previousClose) * 100;
    
    res.status(200).json({
      success: true,
      data: {
        name: indexData.index,
        value: indexData.value,
        change: +change.toFixed(2),
        changePercent: +changePercent.toFixed(2),
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Get KSE-100 error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching KSE-100 index',
      error: error.message
    });
  }
};

/**
 * GET /api/market/kmi30
 * Get KMI-30 Shariah index value and movement
 */
export const getKMI30 = async (req, res) => {
  try {
    const indexData = await getKMI30Index();
    
    const previousResult = await pool.query(`
      SELECT value FROM index_history 
      WHERE index_name = 'KMI-30' 
      AND date < CURRENT_DATE 
      ORDER BY date DESC 
      LIMIT 1
    `);
    
    const previousClose = previousResult.rows[0]?.value || indexData.value;
    const change = indexData.value - previousClose;
    const changePercent = (change / previousClose) * 100;
    
    res.status(200).json({
      success: true,
      data: {
        name: indexData.index,
        value: indexData.value,
        change: +change.toFixed(2),
        changePercent: +changePercent.toFixed(2),
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Get KMI-30 error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching KMI-30 index',
      error: error.message
    });
  }
};

/**
 * GET /api/market/top-movers
 * Get top gainers and losers for the day
 */
export const getTopMoversList = async (req, res) => {
  try {
    const movers = await getTopMovers();
    
    res.status(200).json({
      success: true,
      data: {
        gainers: movers.gainers.map(g => ({
          symbol: g.symbol,
          price: +g.price,
          change: +g.change,
          changePercent: +(g.change / (g.price - g.change) * 100).toFixed(2)
        })),
        losers: movers.losers.map(l => ({
          symbol: l.symbol,
          price: +l.price,
          change: +l.change,
          changePercent: +(l.change / (l.price - l.change) * 100).toFixed(2)
        })),
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Get top movers error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching top movers',
      error: error.message
    });
  }
};

/**
 * GET /api/market/sectors
 * Get sector-wise performance summary
 */
export const getSectorSummary = async (req, res) => {
  try {
    const sectors = await getSectorPerformance();
    
    // Get market volume and value data
    const volumeResult = await pool.query(`
      SELECT sector, SUM(volume) as total_volume
      FROM market_data md
      JOIN companies c ON md.symbol = c.symbol
      WHERE md.timestamp > NOW() - INTERVAL '1 day'
      GROUP BY sector
    `);
    
    const sectorData = sectors.map(sector => {
      const volume = volumeResult.rows.find(v => v.sector === sector.sector)?.total_volume || 0;
      return {
        sector: sector.sector,
        avgChange: +sector.avg_change,
        totalVolume: +volume,
        performance: sector.avg_change > 0 ? 'positive' : sector.avg_change < 0 ? 'negative' : 'neutral'
      };
    });
    
    res.status(200).json({
      success: true,
      data: {
        sectors: sectorData,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Get sector summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching sector performance',
      error: error.message
    });
  }
};

/**
 * GET /api/market/historical/:symbol
 * Get 30-day historical prices for a symbol
 */
export const getHistoricalStockData = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { days = 30, interval = 'daily' } = req.query;
    
    if (!symbol) {
      return res.status(400).json({
        success: false,
        message: 'Stock symbol is required'
      });
    }
    
    let historicalData;
    
    if (interval === 'daily') {
      historicalData = await getHistoricalPrices(symbol.toUpperCase(), parseInt(days));
    } else {
      // Hourly data for shorter periods
      const result = await pool.query(`
        SELECT timestamp, price
        FROM price_history
        WHERE symbol = $1 
        AND timestamp > NOW() - INTERVAL '${days} days'
        ORDER BY timestamp ASC
      `, [symbol.toUpperCase()]);
      historicalData = result.rows;
    }
    
    res.status(200).json({
      success: true,
      data: {
        symbol: symbol.toUpperCase(),
        interval,
        dataPoints: historicalData.map(d => ({
          date: d.timestamp || d.date,
          price: +d.price
        })),
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Get historical data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching historical data',
      error: error.message
    });
  }
};

/**
 * POST /api/market/refresh
 * Manually trigger market data refresh (admin only)
 */
export const refreshMarketData = async (req, res) => {
  try {
    // Check admin role (implement based on your auth system)
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }
    
    await updateMarketData();
    
    res.status(200).json({
      success: true,
      message: 'Market data refreshed successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Refresh market data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error refreshing market data',
      error: error.message
    });
  }
};

/**
 * GET /api/market/all
 * Get all available market data at once
 */
export const getAllMarketData = async (req, res) => {
  try {
    const [kse100, kmi30, movers, sectors] = await Promise.all([
      getKSE100Index(),
      getKMI30Index(),
      getTopMovers(),
      getSectorPerformance()
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        indices: {
          kse100: {
            value: kse100.value,
            change: kse100.change
          },
          kmi30: {
            value: kmi30.value,
            change: kmi30.change
          }
        },
        topMovers: movers,
        sectorPerformance: sectors,
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Get all market data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching market data',
      error: error.message
    });
  }
};