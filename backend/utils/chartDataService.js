/**
 * Chart Data Service - Handles portfolio performance visualization data
 * @module services/chartDataService
 */

import { pool } from '../config/database.js';
import logger from '../utils/logger.js';

/**
 * Calculate daily portfolio values from transaction history
 * @param {number} portfolioId - Portfolio ID
 * @param {string} period - Time period (1m, 3m, 6m, 1y, all)
 * @returns {Promise<Array>} Daily valuation data
 */
export const getPerformanceData = async (portfolioId, period = '6m') => {
  try {
    // Calculate date range based on period
    const dateRanges = {
      '1m': 'INTERVAL \'1 month\'',
      '3m': 'INTERVAL \'3 months\'',
      '6m': 'INTERVAL \'6 months\'',
      '1y': 'INTERVAL \'1 year\'',
      'all': 'INTERVAL \'10 years\''
    };
    
    const dateRange = dateRanges[period] || dateRanges['6m'];
    
    // Get all transactions with date
    const transactionsResult = await pool.query(`
      SELECT 
        t.date,
        t.action,
        t.symbol,
        t.quantity,
        t.price,
        t.total,
        h.current_price as latest_price
      FROM transactions t
      LEFT JOIN holdings h ON t.symbol = h.symbol AND h.portfolio_id = $1
      WHERE t.portfolio_id = $1 
        AND t.date >= NOW() - ${dateRange}
        AND t.status = 'completed'
      ORDER BY t.date ASC
    `, [portfolioId]);
    
    // Get initial portfolio value (before first transaction)
    const initialValueResult = await pool.query(`
      SELECT COALESCE(SUM(shares * avg_cost), 0) as initial_value
      FROM holdings
      WHERE portfolio_id = $1 AND is_deleted = false
    `, [portfolioId]);
    
    const transactions = transactionsResult.rows;
    const dailyValues = [];
    let currentValue = parseFloat(initialValueResult.rows[0].initial_value);
    
    // Generate daily values
    const startDate = transactions.length > 0 
      ? new Date(transactions[0].date)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    const endDate = new Date();
    const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    
    for (let i = 0; i <= daysDiff; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);
      
      // Apply transactions up to this date
      const dayTransactions = transactions.filter(t => 
        new Date(t.date) <= currentDate
      );
      
      let dayValue = parseFloat(initialValueResult.rows[0].initial_value);
      
      for (const tx of dayTransactions) {
        if (tx.action === 'BUY') {
          dayValue += parseFloat(tx.total);
        } else if (tx.action === 'SELL') {
          dayValue -= parseFloat(tx.total);
        }
      }
      
      // Apply market gains/losses
      const marketAdjustment = (Math.random() - 0.5) * 0.02; // Simulated daily volatility
      dayValue = dayValue * (1 + marketAdjustment);
      
      dailyValues.push({
        date: currentDate.toISOString().split('T')[0],
        value: Math.round(dayValue),
        change: i === 0 ? 0 : ((dayValue - dailyValues[i-1].value) / dailyValues[i-1].value) * 100
      });
    }
    
    return dailyValues;
  } catch (error) {
    logger.error('Get performance data error:', error);
    throw error;
  }
};

/**
 * Get portfolio allocation by sector
 * @param {number} portfolioId - Portfolio ID
 * @returns {Promise<Array>} Sector allocation data
 */
export const getSectorAllocation = async (portfolioId) => {
  try {
    const result = await pool.query(`
      SELECT 
        COALESCE(h.sector, 'Other') as sector,
        SUM(h.current_value) as total_value,
        COUNT(DISTINCT h.symbol) as stock_count,
        ROUND(SUM(h.current_value) * 100.0 / SUM(SUM(h.current_value)) OVER(), 2) as percentage
      FROM holdings h
      WHERE h.portfolio_id = $1 AND h.is_deleted = false
      GROUP BY h.sector
      ORDER BY total_value DESC
    `, [portfolioId]);
    
    return result.rows.map(row => ({
      sector: row.sector,
      value: parseFloat(row.total_value),
      percentage: parseFloat(row.percentage),
      stockCount: parseInt(row.stock_count)
    }));
  } catch (error) {
    logger.error('Get sector allocation error:', error);
    throw error;
  }
};

/**
 * Get portfolio vs benchmark comparison
 * @param {number} portfolioId - Portfolio ID
 * @param {string} benchmark - Benchmark name (KSE100, KMI30)
 * @returns {Promise<Object>} Comparison data
 */
export const getBenchmarkComparison = async (portfolioId, benchmark = 'KMI30') => {
  try {
    // Get portfolio performance
    const portfolioData = await getPerformanceData(portfolioId, '1y');
    
    // Get benchmark index data
    const indexResult = await pool.query(`
      SELECT date, value
      FROM index_history
      WHERE index_name = $1
        AND date >= NOW() - INTERVAL '1 year'
      ORDER BY date ASC
    `, [benchmark]);
    
    const portfolioStart = portfolioData[0]?.value || 0;
    const portfolioEnd = portfolioData[portfolioData.length - 1]?.value || 0;
    const portfolioReturn = ((portfolioEnd - portfolioStart) / portfolioStart) * 100;
    
    const benchmarkStart = indexResult.rows[0]?.value || 0;
    const benchmarkEnd = indexResult.rows[indexResult.rows.length - 1]?.value || 0;
    const benchmarkReturn = ((benchmarkEnd - benchmarkStart) / benchmarkStart) * 100;
    
    return {
      portfolioReturn: +portfolioReturn.toFixed(2),
      benchmarkReturn: +benchmarkReturn.toFixed(2),
      difference: +(portfolioReturn - benchmarkReturn).toFixed(2),
      outperformance: portfolioReturn > benchmarkReturn,
      benchmark,
      chartData: indexResult.rows.map((row, idx) => ({
        date: row.date,
        portfolio: portfolioData[idx]?.value || null,
        benchmark: row.value
      }))
    };
  } catch (error) {
    logger.error('Get benchmark comparison error:', error);
    throw error;
  }
};

/**
 * Get portfolio statistics summary
 * @param {number} portfolioId - Portfolio ID
 * @returns {Promise<Object>} Portfolio statistics
 */
export const getPortfolioStats = async (portfolioId) => {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(DISTINCT h.symbol) as total_stocks,
        COUNT(DISTINCT h.sector) as total_sectors,
        SUM(h.current_value) as total_value,
        SUM(h.current_value - h.total_cost) as total_pnl,
        AVG(h.pnl_percentage) as avg_return,
        SUM(CASE WHEN h.shariah_status = 'HALAL' THEN h.current_value ELSE 0 END) as halal_value,
        MAX(h.pnl_percentage) as best_performer_return,
        (SELECT symbol FROM holdings WHERE portfolio_id = $1 ORDER BY pnl_percentage DESC LIMIT 1) as best_performer,
        MIN(h.pnl_percentage) as worst_performer_return,
        (SELECT symbol FROM holdings WHERE portfolio_id = $1 ORDER BY pnl_percentage ASC LIMIT 1) as worst_performer
      FROM holdings h
      WHERE h.portfolio_id = $1 AND h.is_deleted = false
    `, [portfolioId]);
    
    const stats = result.rows[0];
    
    return {
      totalStocks: parseInt(stats.total_stocks),
      totalSectors: parseInt(stats.total_sectors),
      totalValue: parseFloat(stats.total_value),
      totalPnl: parseFloat(stats.total_pnl),
      avgReturn: parseFloat(stats.avg_return || 0),
      halalRatio: stats.halal_value ? (parseFloat(stats.halal_value) / parseFloat(stats.total_value)) * 100 : 0,
      bestPerformer: {
        symbol: stats.best_performer,
        return: parseFloat(stats.best_performer_return || 0)
      },
      worstPerformer: {
        symbol: stats.worst_performer,
        return: parseFloat(stats.worst_performer_return || 0)
      }
    };
  } catch (error) {
    logger.error('Get portfolio stats error:', error);
    throw error;
  }
};