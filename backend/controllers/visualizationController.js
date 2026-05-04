import {
  calculatePortfolioPerformance,
  calculateSectorAllocation,
  calculateShariahBreakdown,
  calculateTopHoldings,
  calculatePortfolioStats,
  calculateRiskMetrics
} from '../utils/portfolioAnalytics.js';
import pool from '../config/database.js';

/**
 * GET /api/portfolio/:id/performance
 * Get portfolio performance time-series data
 */
export const getPortfolioPerformance = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id: portfolioId } = req.params;
    const { period = '1m' } = req.query;

    // Validate period
    const validPeriods = ['1m', '3m', '6m', '1y', 'all'];
    if (!validPeriods.includes(period)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid period. Valid values: 1m, 3m, 6m, 1y, all'
      });
    }

    // Get performance data
    const performanceData = await calculatePortfolioPerformance(userId, portfolioId, period);

    if (!performanceData) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        portfolioId,
        period,
        dataPoints: performanceData.length,
        performance: performanceData,
        summary: {
          startDate: performanceData.length > 0 ? performanceData[0].date : null,
          endDate: performanceData.length > 0 ? performanceData[performanceData.length - 1].date : null,
          startValue: performanceData.length > 0 ? performanceData[0].value : 0,
          endValue: performanceData.length > 0 ? performanceData[performanceData.length - 1].value : 0,
          minValue: performanceData.length > 0 ? Math.min(...performanceData.map(d => d.value)) : 0,
          maxValue: performanceData.length > 0 ? Math.max(...performanceData.map(d => d.value)) : 0,
          avgValue: performanceData.length > 0 ? performanceData.reduce((sum, d) => sum + d.value, 0) / performanceData.length : 0
        }
      }
    });
  } catch (error) {
    console.error('Get portfolio performance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching portfolio performance',
      error: error.message
    });
  }
};

/**
 * GET /api/portfolio/:id/allocation
 * Get portfolio sector allocation breakdown
 */
export const getPortfolioAllocation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id: portfolioId } = req.params;

    // Get allocation data
    const allocation = await calculateSectorAllocation(userId, portfolioId);

    if (!allocation) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Calculate totals
    const totalValue = allocation.reduce((sum, a) => sum + a.value, 0);
    const totalHoldings = allocation.reduce((sum, a) => sum + a.holdingCount, 0);

    res.status(200).json({
      success: true,
      data: {
        portfolioId,
        allocation,
        summary: {
          totalValue,
          totalHoldings,
          sectorCount: allocation.length,
          topSector: allocation.length > 0 ? allocation[0].sector : null,
          topSectorPercentage: allocation.length > 0 ? allocation[0].percentage : 0
        }
      }
    });
  } catch (error) {
    console.error('Get portfolio allocation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching portfolio allocation',
      error: error.message
    });
  }
};

/**
 * GET /api/portfolio/:id/shariah-breakdown
 * Get portfolio Shariah status breakdown
 */
export const getShariahBreakdown = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id: portfolioId } = req.params;

    // Get Shariah breakdown
    const breakdown = await calculateShariahBreakdown(userId, portfolioId);

    if (!breakdown) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Calculate totals
    const totalValue = breakdown.reduce((sum, b) => sum + b.value, 0);
    const halalValue = breakdown.find(b => b.status === 'Halal')?.value || 0;
    const halalPercentage = totalValue > 0 ? (halalValue / totalValue) * 100 : 0;

    res.status(200).json({
      success: true,
      data: {
        portfolioId,
        breakdown,
        summary: {
          totalValue,
          halalPercentage: Math.round(halalPercentage * 100) / 100,
          complianceStatus: halalPercentage >= 90 ? 'Excellent' : halalPercentage >= 70 ? 'Good' : 'Needs Review'
        }
      }
    });
  } catch (error) {
    console.error('Get Shariah breakdown error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching Shariah breakdown',
      error: error.message
    });
  }
};

/**
 * GET /api/portfolio/:id/top-holdings
 * Get top holdings in portfolio
 */
export const getTopHoldings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id: portfolioId } = req.params;
    const { limit = 5 } = req.query;

    // Validate limit
    const parsedLimit = Math.min(Math.max(parseInt(limit) || 5, 1), 20);

    // Get top holdings
    const topHoldings = await calculateTopHoldings(userId, portfolioId, parsedLimit);

    if (!topHoldings) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Calculate totals
    const totalValue = topHoldings.reduce((sum, h) => sum + h.value, 0);

    res.status(200).json({
      success: true,
      data: {
        portfolioId,
        topHoldings,
        summary: {
          totalValue,
          holdingCount: topHoldings.length,
          avgGainPercentage: topHoldings.length > 0 
            ? Math.round((topHoldings.reduce((sum, h) => sum + h.gainLossPercentage, 0) / topHoldings.length) * 100) / 100
            : 0
        }
      }
    });
  } catch (error) {
    console.error('Get top holdings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching top holdings',
      error: error.message
    });
  }
};

/**
 * GET /api/portfolio/:id/statistics
 * Get comprehensive portfolio statistics
 */
export const getPortfolioStatistics = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id: portfolioId } = req.params;

    // Get statistics
    const stats = await calculatePortfolioStats(userId, portfolioId);

    if (!stats) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get portfolio statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching portfolio statistics',
      error: error.message
    });
  }
};

/**
 * GET /api/portfolio/:id/risk-metrics
 * Get portfolio risk metrics
 */
export const getRiskMetrics = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id: portfolioId } = req.params;

    // Get risk metrics
    const metrics = await calculateRiskMetrics(userId, portfolioId);

    if (!metrics) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    res.status(200).json({
      success: true,
      data: metrics
    });
  } catch (error) {
    console.error('Get risk metrics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching risk metrics',
      error: error.message
    });
  }
};

/**
 * GET /api/portfolio/:id/dashboard
 * Get complete dashboard data
 */
export const getPortfolioDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id: portfolioId } = req.params;
    const { period = '1m' } = req.query;

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id, name, total_value, total_invested, total_gain, gain_percentage, halal_ratio
       FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    const portfolio = portfolioResult.rows[0];

    // Get all analytics data in parallel
    const [performance, allocation, shariahBreakdown, topHoldings, stats, riskMetrics] = await Promise.all([
      calculatePortfolioPerformance(userId, portfolioId, period),
      calculateSectorAllocation(userId, portfolioId),
      calculateShariahBreakdown(userId, portfolioId),
      calculateTopHoldings(userId, portfolioId, 5),
      calculatePortfolioStats(userId, portfolioId),
      calculateRiskMetrics(userId, portfolioId)
    ]);

    res.status(200).json({
      success: true,
      data: {
        portfolio: {
          id: portfolio.id,
          name: portfolio.name,
          totalValue: parseFloat(portfolio.total_value),
          totalInvested: parseFloat(portfolio.total_invested),
          totalGain: parseFloat(portfolio.total_gain),
          gainPercentage: parseFloat(portfolio.gain_percentage),
          halalRatio: parseFloat(portfolio.halal_ratio)
        },
        performance: {
          period,
          dataPoints: performance.length,
          data: performance,
          summary: {
            startValue: performance.length > 0 ? performance[0].value : 0,
            endValue: performance.length > 0 ? performance[performance.length - 1].value : 0,
            minValue: performance.length > 0 ? Math.min(...performance.map(d => d.value)) : 0,
            maxValue: performance.length > 0 ? Math.max(...performance.map(d => d.value)) : 0
          }
        },
        allocation,
        shariahBreakdown,
        topHoldings,
        statistics: stats,
        riskMetrics
      }
    });
  } catch (error) {
    console.error('Get portfolio dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching portfolio dashboard',
      error: error.message
    });
  }
};

/**
 * GET /api/portfolio/:id/comparison
 * Compare portfolio with market benchmarks
 */
export const getPortfolioComparison = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id: portfolioId } = req.params;

    // Get portfolio stats
    const stats = await calculatePortfolioStats(userId, portfolioId);

    if (!stats) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Market benchmarks (simulated)
    const benchmarks = {
      avgGainPercentage: 8.5,
      avgHalalRatio: 75,
      avgVolatility: 12.5,
      avgConcentration: 15
    };

    // Get risk metrics for comparison
    const riskMetrics = await calculateRiskMetrics(userId, portfolioId);

    const comparison = {
      portfolio: {
        gainPercentage: stats.gainPercentage,
        halalRatio: stats.halalRatio,
        volatility: riskMetrics.volatility,
        concentration: riskMetrics.concentration
      },
      benchmarks,
      performance: {
        gainVsBenchmark: stats.gainPercentage - benchmarks.avgGainPercentage,
        halalVsBenchmark: stats.halalRatio - benchmarks.avgHalalRatio,
        volatilityVsBenchmark: riskMetrics.volatility - benchmarks.avgVolatility,
        concentrationVsBenchmark: riskMetrics.concentration - benchmarks.avgConcentration
      }
    };

    res.status(200).json({
      success: true,
      data: comparison
    });
  } catch (error) {
    console.error('Get portfolio comparison error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching portfolio comparison',
      error: error.message
    });
  }
};
