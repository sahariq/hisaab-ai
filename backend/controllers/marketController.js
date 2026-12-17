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
import { toAppStatus } from '../utils/shariahStatus.js';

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
        price: priceData.currentPrice,
        change: priceData.change,
        changePercent: priceData.changePercent,
        timestamp: priceData.timestamp,
        currency: 'PKR'
      }
    });
  } catch (error) {
    if (/not found/i.test(error.message)) {
      return res.status(404).json({
        success: false,
        message: `No price data for ${req.params.symbol.toUpperCase()}`
      });
    }
    logger.error(`Get live price error for ${req.params.symbol}:`, error);
    res.status(500).json({
      success: false,
      message: 'Error fetching live price'
    });
  }
};

/**
 * GET /api/market/kse100
 * Get KSE-100 index value and movement
 */
const indexHandler = (indexName, fetchIndex) => async (req, res) => {
  try {
    const indexData = await fetchIndex();
    const value = +indexData.index;

    // Previous close from stored history; fall back to the feed's own change.
    const previousResult = await pool.query(
      `SELECT value FROM index_history
       WHERE index_name = $1 AND date < CURRENT_DATE
       ORDER BY date DESC LIMIT 1`,
      [indexName]
    );
    const previousClose = previousResult.rows[0] ? +previousResult.rows[0].value : value - indexData.change;
    const change = value - previousClose;

    res.status(200).json({
      success: true,
      data: {
        name: indexName,
        value,
        change: +change.toFixed(2),
        changePercent: +((change / previousClose) * 100).toFixed(2),
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error(`Get ${indexName} error:`, error);
    res.status(500).json({
      success: false,
      message: `Error fetching ${indexName} index`
    });
  }
};

export const getKSE100 = indexHandler('KSE-100', getKSE100Index);

/**
 * GET /api/market/kmi30
 * Get KMI-30 Shariah index value and movement
 */
export const getKMI30 = indexHandler('KMI-30', getKMI30Index);

/**
 * GET /api/market/top-movers
 * Get top gainers and losers for the day
 */
const toMover = (m) => ({
  symbol: m.symbol,
  price: +m.currentPrice,
  change: +m.change,
  changePercent: +m.changePercent,
});

export const getTopMoversList = async (req, res) => {
  try {
    const movers = await getTopMovers();
    
    res.status(200).json({
      success: true,
      data: {
        gainers: (movers.topGainers || []).map(toMover),
        losers: (movers.topLosers || []).map(toMover),
        lastUpdated: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Get top movers error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching top movers'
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
      WHERE md.last_updated > NOW() - INTERVAL '1 day'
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
      message: 'Error fetching sector performance'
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
        AND timestamp > NOW() - make_interval(days => $2)
        ORDER BY timestamp ASC
      `, [symbol.toUpperCase(), Math.min(Math.max(parseInt(days, 10) || 30, 1), 365)]);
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
      message: 'Error fetching historical data'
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
      message: 'Error refreshing market data'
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
            value: kse100.index,
            change: kse100.change
          },
          kmi30: {
            value: kmi30.index,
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
      message: 'Error fetching market data'
    });
  }
};

const INDEX_SOURCES = {
  kse100: { name: 'KSE-100', live: getKSE100Index },
  kmi30: { name: 'KMI-30', live: getKMI30Index },
};

/**
 * GET /api/market/index-history/:index?days=180
 * Daily closes for KSE-100 or KMI-30, oldest first, ending with today's live value.
 */
export const getIndexHistory = async (req, res) => {
  const source = INDEX_SOURCES[String(req.params.index).toLowerCase()];
  if (!source) {
    return res.status(404).json({ success: false, message: 'Unknown index. Use kse100 or kmi30.' });
  }
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 180, 7), 365);

  try {
    const [{ rows }, live] = await Promise.all([
      pool.query(
        `SELECT date, value FROM index_history
         WHERE index_name = $1 AND date >= CURRENT_DATE - $2::int AND date < CURRENT_DATE
         ORDER BY date ASC`,
        [source.name, days]
      ),
      source.live(),
    ]);
    const dataPoints = rows.map((r) => ({ date: r.date, value: +r.value }));
    dataPoints.push({ date: new Date(), value: +live.index });

    res.status(200).json({ success: true, data: { name: source.name, days, dataPoints } });
  } catch (error) {
    logger.error('Get index history error:', error);
    res.status(500).json({ success: false, message: 'Error fetching index history' });
  }
};

/**
 * GET /api/market/quotes
 * Every listed stock with its live quote, KMI screening status and a 30-day closing-price sparkline.
 */
export const getMarketQuotes = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT c.symbol, c.name, c.sector, sc.status AS shariah_status,
             COALESCE(
               (SELECT array_agg(d.price ORDER BY d.day)
                FROM (
                  SELECT DISTINCT ON (md.last_updated::date) md.last_updated::date AS day, md.price
                  FROM market_data md
                  WHERE md.symbol = c.symbol AND md.last_updated >= CURRENT_DATE - 30
                  ORDER BY md.last_updated::date, md.last_updated DESC
                ) d),
               '{}'
             ) AS sparkline
      FROM companies c
      LEFT JOIN shariah_checks sc ON sc.symbol = c.symbol
      ORDER BY c.symbol
    `);

    const quotes = await Promise.all(rows.map(async (r) => {
      const live = await getLivePrice(r.symbol).catch(() => null);
      return {
        symbol: r.symbol,
        name: r.name,
        sector: r.sector,
        shariahStatus: r.shariah_status ? toAppStatus(r.shariah_status) : null,
        price: live ? +live.currentPrice : null,
        change: live ? +live.change : null,
        changePercent: live ? +live.changePercent : null,
        volume: live ? +live.volume : null,
        sparkline: r.sparkline.map(Number),
      };
    }));

    res.status(200).json({ success: true, data: quotes.filter((q) => q.price !== null) });
  } catch (error) {
    logger.error('Get market quotes error:', error);
    res.status(500).json({ success: false, message: 'Error fetching market quotes' });
  }
};
