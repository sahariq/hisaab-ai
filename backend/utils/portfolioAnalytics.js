import pool from '../config/database.js';
import { getFromCache, setInCache } from '../config/redis.js';

// Sector colors for visualization
const SECTOR_COLORS = {
  'Energy': '#FF6370',
  'Fertilizer': '#FEADF0',
  'Cement': '#4ADE80',
  'Banking': '#FACC15',
  'Textile': '#3B82F6',
  'Pharmaceutical': '#8B5CF6',
  'Technology': '#EC4899',
  'Retail': '#F59E0B',
  'Utilities': '#10B981',
  'Construction': '#6366F1',
  'Automotive': '#14B8A6',
  'Food & Beverage': '#F97316',
  'Insurance': '#EF4444',
  'Real Estate': '#06B6D4',
  'Telecommunications': '#84CC16',
  'Other': '#6B7280'
};

/**
 * Calculate portfolio performance over time
 */
export const calculatePortfolioPerformance = async (userId, portfolioId, period = '1m') => {
  try {
    // Check cache first
    const cacheKey = `portfolio_performance:${portfolioId}:${period}`;
    const cached = await getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id, total_invested FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return null;
    }

    const portfolio = portfolioResult.rows[0];

    // Calculate date range based on period
    const endDate = new Date();
    const startDate = new Date();

    switch (period) {
      case '1m':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case '3m':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case '6m':
        startDate.setMonth(startDate.getMonth() - 6);
        break;
      case '1y':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      case 'all':
        startDate.setFullYear(2000); // Far back date
        break;
      default:
        startDate.setMonth(startDate.getMonth() - 1);
    }

    // Get portfolio history data
    const historyResult = await pool.query(
      `SELECT 
        recorded_at::date as date,
        total_value,
        total_invested,
        total_gain,
        gain_percentage
       FROM portfolio_history
       WHERE portfolio_id = $1 AND recorded_at >= $2 AND recorded_at <= $3
       ORDER BY recorded_at ASC`,
      [portfolioId, startDate, endDate]
    );

    let performanceData = historyResult.rows.map(row => ({
      date: row.date.toISOString().split('T')[0],
      value: parseFloat(row.total_value),
      gain: parseFloat(row.total_gain),
      changePercentage: parseFloat(row.gain_percentage)
    }));

    // If no history data, calculate from current holdings
    if (performanceData.length === 0) {
      const holdingsResult = await pool.query(
        `SELECT 
          SUM(current_value) as total_value,
          SUM(invested_amount) as total_invested,
          SUM(gain_loss) as total_gain
         FROM holdings
         WHERE portfolio_id = $1 AND is_deleted = false`,
        [portfolioId]
      );

      if (holdingsResult.rows.length > 0) {
        const holdings = holdingsResult.rows[0];
        const totalValue = parseFloat(holdings.total_value) || 0;
        const totalInvested = parseFloat(holdings.total_invested) || 0;
        const totalGain = parseFloat(holdings.total_gain) || 0;
        const changePercentage = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;

        performanceData = [
          {
            date: new Date().toISOString().split('T')[0],
            value: totalValue,
            gain: totalGain,
            changePercentage
          }
        ];
      }
    }

    // Fill gaps in data with interpolation
    performanceData = fillDataGaps(performanceData, startDate, endDate);

    // Cache for 1 hour
    await setInCache(cacheKey, performanceData, 3600);

    return performanceData;
  } catch (error) {
    console.error('Error calculating portfolio performance:', error);
    throw error;
  }
};

/**
 * Fill gaps in performance data
 */
const fillDataGaps = (data, startDate, endDate) => {
  if (data.length === 0) {
    return [];
  }

  const filledData = [];
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split('T')[0];
    const existingData = data.find(d => d.date === dateStr);

    if (existingData) {
      filledData.push(existingData);
    } else if (filledData.length > 0) {
      // Use last known value for missing dates
      const lastData = filledData[filledData.length - 1];
      filledData.push({
        date: dateStr,
        value: lastData.value,
        gain: lastData.gain,
        changePercentage: lastData.changePercentage
      });
    }

    currentDate.setDate(currentDate.getDate() + 1);
  }

  return filledData;
};

/**
 * Calculate portfolio sector allocation
 */
export const calculateSectorAllocation = async (userId, portfolioId) => {
  try {
    // Check cache first
    const cacheKey = `portfolio_allocation:${portfolioId}`;
    const cached = await getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id, total_value FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return null;
    }

    const portfolio = portfolioResult.rows[0];
    const totalValue = parseFloat(portfolio.total_value) || 0;

    // Get sector breakdown
    const sectorResult = await pool.query(
      `SELECT 
        COALESCE(sector, 'Other') as sector,
        SUM(current_value) as value,
        COUNT(*) as holding_count,
        AVG(compliance_score) as avg_compliance
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false
       GROUP BY sector
       ORDER BY value DESC`,
      [portfolioId]
    );

    const allocation = sectorResult.rows.map(row => {
      const value = parseFloat(row.value) || 0;
      const percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;

      return {
        sector: row.sector || 'Other',
        value: value,
        percentage: Math.round(percentage * 100) / 100,
        holdingCount: parseInt(row.holding_count),
        avgCompliance: Math.round(parseFloat(row.avg_compliance) * 100) / 100,
        color: SECTOR_COLORS[row.sector] || SECTOR_COLORS['Other']
      };
    });

    // Cache for 1 hour
    await setInCache(cacheKey, allocation, 3600);

    return allocation;
  } catch (error) {
    console.error('Error calculating sector allocation:', error);
    throw error;
  }
};

/**
 * Calculate Shariah status breakdown
 */
export const calculateShariahBreakdown = async (userId, portfolioId) => {
  try {
    // Check cache first
    const cacheKey = `portfolio_shariah_breakdown:${portfolioId}`;
    const cached = await getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id, total_value FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return null;
    }

    const portfolio = portfolioResult.rows[0];
    const totalValue = parseFloat(portfolio.total_value) || 0;

    // Get Shariah status breakdown
    const shariahResult = await pool.query(
      `SELECT 
        shariah_status,
        SUM(current_value) as value,
        COUNT(*) as holding_count,
        AVG(compliance_score) as avg_compliance
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false
       GROUP BY shariah_status
       ORDER BY value DESC`,
      [portfolioId]
    );

    const breakdown = shariahResult.rows.map(row => {
      const value = parseFloat(row.value) || 0;
      const percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;

      const statusColors = {
        'Halal': '#4ADE80',
        'Doubtful': '#FACC15',
        'Haram': '#EF4444'
      };

      return {
        status: row.shariah_status,
        value: value,
        percentage: Math.round(percentage * 100) / 100,
        holdingCount: parseInt(row.holding_count),
        avgCompliance: Math.round(parseFloat(row.avg_compliance) * 100) / 100,
        color: statusColors[row.shariah_status] || '#6B7280'
      };
    });

    // Cache for 1 hour
    await setInCache(cacheKey, breakdown, 3600);

    return breakdown;
  } catch (error) {
    console.error('Error calculating Shariah breakdown:', error);
    throw error;
  }
};

/**
 * Calculate top holdings
 */
export const calculateTopHoldings = async (userId, portfolioId, limit = 5) => {
  try {
    // Check cache first
    const cacheKey = `portfolio_top_holdings:${portfolioId}:${limit}`;
    const cached = await getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id, total_value FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return null;
    }

    const portfolio = portfolioResult.rows[0];
    const totalValue = parseFloat(portfolio.total_value) || 0;

    // Get top holdings
    const holdingsResult = await pool.query(
      `SELECT 
        id,
        symbol,
        company_name,
        sector,
        shares,
        current_price,
        current_value,
        gain_loss,
        gain_loss_percentage,
        shariah_status,
        compliance_score
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false
       ORDER BY current_value DESC
       LIMIT $2`,
      [portfolioId, limit]
    );

    const topHoldings = holdingsResult.rows.map(row => {
      const value = parseFloat(row.current_value) || 0;
      const percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;

      return {
        id: row.id,
        symbol: row.symbol,
        companyName: row.company_name,
        sector: row.sector,
        shares: parseFloat(row.shares),
        currentPrice: parseFloat(row.current_price),
        value: value,
        percentage: Math.round(percentage * 100) / 100,
        gainLoss: parseFloat(row.gain_loss),
        gainLossPercentage: parseFloat(row.gain_loss_percentage),
        shariahStatus: row.shariah_status,
        complianceScore: parseFloat(row.compliance_score)
      };
    });

    // Cache for 1 hour
    await setInCache(cacheKey, topHoldings, 3600);

    return topHoldings;
  } catch (error) {
    console.error('Error calculating top holdings:', error);
    throw error;
  }
};

/**
 * Calculate portfolio statistics
 */
export const calculatePortfolioStats = async (userId, portfolioId) => {
  try {
    // Check cache first
    const cacheKey = `portfolio_stats:${portfolioId}`;
    const cached = await getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT 
        id, name, total_value, total_invested, total_gain, gain_percentage, halal_ratio
       FROM portfolios
       WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return null;
    }

    const portfolio = portfolioResult.rows[0];

    // Get holdings statistics
    const holdingsResult = await pool.query(
      `SELECT 
        COUNT(*) as total_holdings,
        COUNT(DISTINCT sector) as sector_count,
        COUNT(DISTINCT CASE WHEN shariah_status = 'Halal' THEN id END) as halal_count,
        COUNT(DISTINCT CASE WHEN shariah_status = 'Doubtful' THEN id END) as doubtful_count,
        COUNT(DISTINCT CASE WHEN shariah_status = 'Haram' THEN id END) as haram_count,
        MAX(gain_loss_percentage) as best_performer,
        MIN(gain_loss_percentage) as worst_performer,
        AVG(compliance_score) as avg_compliance
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false`,
      [portfolioId]
    );

    const holdings = holdingsResult.rows[0];

    // Get transaction count
    const transactionsResult = await pool.query(
      `SELECT COUNT(*) as count FROM transactions WHERE portfolio_id = $1`,
      [portfolioId]
    );

    const stats = {
      portfolioId,
      portfolioName: portfolio.name,
      totalValue: parseFloat(portfolio.total_value),
      totalInvested: parseFloat(portfolio.total_invested),
      totalGain: parseFloat(portfolio.total_gain),
      gainPercentage: parseFloat(portfolio.gain_percentage),
      halalRatio: parseFloat(portfolio.halal_ratio),
      totalHoldings: parseInt(holdings.total_holdings),
      sectorCount: parseInt(holdings.sector_count),
      halalCount: parseInt(holdings.halal_count),
      doubtfulCount: parseInt(holdings.doubtful_count),
      haramCount: parseInt(holdings.haram_count),
      bestPerformer: parseFloat(holdings.best_performer) || 0,
      worstPerformer: parseFloat(holdings.worst_performer) || 0,
      avgCompliance: Math.round(parseFloat(holdings.avg_compliance) * 100) / 100,
      transactionCount: parseInt(transactionsResult.rows[0].count)
    };

    // Cache for 1 hour
    await setInCache(cacheKey, stats, 3600);

    return stats;
  } catch (error) {
    console.error('Error calculating portfolio stats:', error);
    throw error;
  }
};

/**
 * Calculate portfolio risk metrics
 */
export const calculateRiskMetrics = async (userId, portfolioId) => {
  try {
    // Check cache first
    const cacheKey = `portfolio_risk_metrics:${portfolioId}`;
    const cached = await getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id, total_value FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return null;
    }

    const portfolio = portfolioResult.rows[0];
    const totalValue = parseFloat(portfolio.total_value) || 0;

    // Get holdings for risk calculation
    const holdingsResult = await pool.query(
      `SELECT 
        current_value,
        gain_loss_percentage,
        shariah_status,
        compliance_score
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false`,
      [portfolioId]
    );

    const holdings = holdingsResult.rows;

    if (holdings.length === 0) {
      return {
        portfolioId,
        volatility: 0,
        concentration: 0,
        shariahRisk: 0,
        overallRisk: 'Low'
      };
    }

    // Calculate concentration risk (Herfindahl index)
    let concentrationIndex = 0;
    holdings.forEach(h => {
      const weight = totalValue > 0 ? (parseFloat(h.current_value) / totalValue) : 0;
      concentrationIndex += weight * weight;
    });
    const concentrationRisk = Math.round(concentrationIndex * 10000) / 100; // Convert to percentage

    // Calculate volatility (standard deviation of returns)
    const returns = holdings.map(h => parseFloat(h.gain_loss_percentage) || 0);
    const meanReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - meanReturn, 2), 0) / returns.length;
    const volatility = Math.round(Math.sqrt(variance) * 100) / 100;

    // Calculate Shariah risk
    const haramValue = holdings
      .filter(h => h.shariah_status === 'Haram')
      .reduce((sum, h) => sum + parseFloat(h.current_value), 0);
    const doubtfulValue = holdings
      .filter(h => h.shariah_status === 'Doubtful')
      .reduce((sum, h) => sum + parseFloat(h.current_value), 0);
    const shariahRisk = totalValue > 0 ? ((haramValue + doubtfulValue * 0.5) / totalValue) * 100 : 0;

    // Calculate overall risk score (0-100)
    const riskScore = Math.min(100, (concentrationRisk * 0.3 + volatility * 0.4 + shariahRisk * 0.3));

    let overallRisk = 'Low';
    if (riskScore > 70) {
      overallRisk = 'Very High';
    } else if (riskScore > 50) {
      overallRisk = 'High';
    } else if (riskScore > 30) {
      overallRisk = 'Medium';
    }

    const metrics = {
      portfolioId,
      volatility: Math.round(volatility * 100) / 100,
      concentration: Math.round(concentrationRisk * 100) / 100,
      shariahRisk: Math.round(shariahRisk * 100) / 100,
      riskScore: Math.round(riskScore * 100) / 100,
      overallRisk,
      holdingCount: holdings.length
    };

    // Cache for 1 hour
    await setInCache(cacheKey, metrics, 3600);

    return metrics;
  } catch (error) {
    console.error('Error calculating risk metrics:', error);
    throw error;
  }
};

/**
 * Clear portfolio cache
 */
export const clearPortfolioCache = async (portfolioId) => {
  try {
    const periods = ['1m', '3m', '6m', '1y', 'all'];
    const cacheKeys = [
      `portfolio_allocation:${portfolioId}`,
      `portfolio_shariah_breakdown:${portfolioId}`,
      `portfolio_top_holdings:${portfolioId}:5`,
      `portfolio_stats:${portfolioId}`,
      `portfolio_risk_metrics:${portfolioId}`,
      ...periods.map(p => `portfolio_performance:${portfolioId}:${p}`)
    ];

    for (const key of cacheKeys) {
      // Note: Redis doesn't have a direct delete method in our wrapper, so we'll just let them expire
      console.log(`Cache key ${key} will expire naturally`);
    }
  } catch (error) {
    console.error('Error clearing portfolio cache:', error);
  }
};

export default {
  calculatePortfolioPerformance,
  calculateSectorAllocation,
  calculateShariahBreakdown,
  calculateTopHoldings,
  calculatePortfolioStats,
  calculateRiskMetrics,
  clearPortfolioCache
};
