import {
  emitPortfolioUpdate,
  broadcastMarketLive,
  broadcastStockUpdate,
  emitShariahAlert,
  emitShariahStatusChange,
  emitHoldingUpdate,
  emitTransactionNotification,
  emitPurificationNotification,
  broadcastSystemNotification
} from '../config/socket.js';
import pool from '../config/database.js';
import { fetchLivePrice, fetchTopMovers, fetchKSE100Index } from './marketDataService.js';

/**
 * Notify portfolio update
 */
export const notifyPortfolioUpdate = async (userId, portfolioId) => {
  try {
    // Fetch updated portfolio data
    const result = await pool.query(
      `SELECT id, name, total_value, total_invested, halal_ratio, total_gain, gain_percentage
       FROM portfolios
       WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (result.rows.length === 0) {
      return;
    }

    const portfolio = result.rows[0];

    // Get holdings count
    const holdingsResult = await pool.query(
      `SELECT COUNT(*) as count FROM holdings WHERE portfolio_id = $1 AND is_deleted = false`,
      [portfolioId]
    );

    const holdingsCount = holdingsResult.rows[0].count;

    emitPortfolioUpdate(userId, portfolioId, {
      name: portfolio.name,
      totalValue: parseFloat(portfolio.total_value),
      totalInvested: parseFloat(portfolio.total_invested),
      halalRatio: parseFloat(portfolio.halal_ratio),
      totalGain: parseFloat(portfolio.total_gain),
      gainPercentage: parseFloat(portfolio.gain_percentage),
      holdingsCount
    });
  } catch (error) {
    console.error('Error notifying portfolio update:', error);
  }
};

/**
 * Notify holding update
 */
export const notifyHoldingUpdate = async (userId, portfolioId, holdingId) => {
  try {
    // Fetch updated holding data
    const result = await pool.query(
      `SELECT id, symbol, shares, avg_cost, current_price, invested_amount, current_value, 
              gain_loss, gain_loss_percentage, shariah_status, compliance_score
       FROM holdings
       WHERE id = $1 AND portfolio_id = $2 AND is_deleted = false`,
      [holdingId, portfolioId]
    );

    if (result.rows.length === 0) {
      return;
    }

    const holding = result.rows[0];

    emitHoldingUpdate(userId, portfolioId, holdingId, {
      symbol: holding.symbol,
      shares: parseFloat(holding.shares),
      avgCost: parseFloat(holding.avg_cost),
      currentPrice: parseFloat(holding.current_price),
      investedAmount: parseFloat(holding.invested_amount),
      currentValue: parseFloat(holding.current_value),
      gainLoss: parseFloat(holding.gain_loss),
      gainLossPercentage: parseFloat(holding.gain_loss_percentage),
      shariahStatus: holding.shariah_status,
      complianceScore: parseFloat(holding.compliance_score)
    });

    // Also notify portfolio update
    await notifyPortfolioUpdate(userId, portfolioId);
  } catch (error) {
    console.error('Error notifying holding update:', error);
  }
};

/**
 * Notify transaction creation
 */
export const notifyTransactionCreated = async (userId, portfolioId, transactionId) => {
  try {
    // Fetch transaction data
    const result = await pool.query(
      `SELECT id, symbol, action, quantity, price, total_amount, transaction_date, notes
       FROM transactions
       WHERE id = $1 AND portfolio_id = $2`,
      [transactionId, portfolioId]
    );

    if (result.rows.length === 0) {
      return;
    }

    const transaction = result.rows[0];

    emitTransactionNotification(userId, portfolioId, {
      transactionId: transaction.id,
      symbol: transaction.symbol,
      action: transaction.action,
      quantity: parseFloat(transaction.quantity),
      price: parseFloat(transaction.price),
      totalAmount: parseFloat(transaction.total_amount),
      transactionDate: transaction.transaction_date,
      notes: transaction.notes
    });

    // Also notify portfolio update
    await notifyPortfolioUpdate(userId, portfolioId);
  } catch (error) {
    console.error('Error notifying transaction creation:', error);
  }
};

/**
 * Notify purification calculation
 */
export const notifyPurificationCalculated = async (userId, portfolioId, purificationData) => {
  try {
    emitPurificationNotification(userId, portfolioId, {
      totalPurificationNeeded: purificationData.totalPurificationNeeded,
      holdingsCount: purificationData.holdingsCount,
      nonCompliantCount: purificationData.nonCompliantCount,
      totalDividendIncome: purificationData.totalDividendIncome,
      breakdown: purificationData.breakdown,
      charities: purificationData.charities
    });
  } catch (error) {
    console.error('Error notifying purification calculation:', error);
  }
};

/**
 * Broadcast market live prices
 */
export const broadcastMarketPrices = async () => {
  try {
    // Get KSE-100 index
    const indexData = await fetchKSE100Index();

    // Get top movers
    const moversData = await fetchTopMovers();

    broadcastMarketLive({
      index: indexData.index,
      indexChange: indexData.change,
      indexChangePercent: indexData.changePercent,
      topGainers: moversData.topGainers,
      topLosers: moversData.topLosers,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error broadcasting market prices:', error);
  }
};

/**
 * Broadcast individual stock price update
 */
export const broadcastStockPrice = async (symbol) => {
  try {
    const priceData = await fetchLivePrice(symbol);

    broadcastStockUpdate(symbol, {
      currentPrice: priceData.currentPrice,
      change: priceData.change,
      changePercent: priceData.changePercent,
      volume: priceData.volume
    });
  } catch (error) {
    console.error(`Error broadcasting stock price for ${symbol}:`, error);
  }
};

/**
 * Notify Shariah status change
 */
export const notifyShariahStatusChange = async (symbol, oldStatus, newStatus) => {
  try {
    // Fetch stock details
    const result = await pool.query(
      `SELECT company_name, sector, compliance_score, debt_ratio, noncompliant_income_ratio
       FROM shariah_checks
       WHERE symbol = $1`,
      [symbol]
    );

    if (result.rows.length === 0) {
      return;
    }

    const stock = result.rows[0];

    emitShariahStatusChange(symbol, oldStatus, newStatus, {
      companyName: stock.company_name,
      sector: stock.sector,
      complianceScore: parseFloat(stock.compliance_score),
      debtRatio: parseFloat(stock.debt_ratio),
      nonCompliantIncomeRatio: parseFloat(stock.noncompliant_income_ratio)
    });

    // Find all users with this stock and notify them
    const usersResult = await pool.query(
      `SELECT DISTINCT u.id, u.email
       FROM users u
       JOIN portfolios p ON u.id = p.user_id
       JOIN holdings h ON p.id = h.portfolio_id
       WHERE h.symbol = $1 AND h.is_deleted = false AND p.is_deleted = false`,
      [symbol]
    );

    for (const user of usersResult.rows) {
      emitShariahAlert(user.id, {
        symbol,
        message: `Stock ${symbol} Shariah status changed from ${oldStatus} to ${newStatus}`,
        oldStatus,
        newStatus,
        severity: newStatus === 'Haram' ? 'high' : 'medium'
      });
    }
  } catch (error) {
    console.error('Error notifying Shariah status change:', error);
  }
};

/**
 * Notify Shariah compliance issue
 */
export const notifyShariahComplianceIssue = async (userId, portfolioId, holdingId, symbol, issue) => {
  try {
    emitShariahAlert(userId, {
      portfolioId,
      holdingId,
      symbol,
      message: `Shariah compliance issue detected: ${issue}`,
      issue,
      severity: 'medium'
    });
  } catch (error) {
    console.error('Error notifying Shariah compliance issue:', error);
  }
};

/**
 * Broadcast system-wide notification
 */
export const broadcastSystemMessage = (message, type = 'info') => {
  try {
    broadcastSystemNotification(message, type);
  } catch (error) {
    console.error('Error broadcasting system message:', error);
  }
};

/**
 * Notify portfolio compliance status
 */
export const notifyPortfolioComplianceStatus = async (userId, portfolioId) => {
  try {
    // Fetch portfolio compliance data
    const result = await pool.query(
      `SELECT 
        p.halal_ratio,
        COUNT(DISTINCT h.id) as total_holdings,
        COUNT(DISTINCT CASE WHEN h.shariah_status = 'Halal' THEN h.id END) as halal_count,
        COUNT(DISTINCT CASE WHEN h.shariah_status = 'Doubtful' THEN h.id END) as doubtful_count,
        COUNT(DISTINCT CASE WHEN h.shariah_status = 'Haram' THEN h.id END) as haram_count
       FROM portfolios p
       LEFT JOIN holdings h ON p.id = h.portfolio_id AND h.is_deleted = false
       WHERE p.id = $1 AND p.user_id = $2 AND p.is_deleted = false
       GROUP BY p.id, p.halal_ratio`,
      [portfolioId, userId]
    );

    if (result.rows.length === 0) {
      return;
    }

    const data = result.rows[0];

    emitShariahAlert(userId, {
      portfolioId,
      message: `Portfolio compliance status: ${data.halal_ratio}% Halal`,
      halalRatio: parseFloat(data.halal_ratio),
      totalHoldings: parseInt(data.total_holdings),
      halalCount: parseInt(data.halal_count),
      doubtfulCount: parseInt(data.doubtful_count),
      haramCount: parseInt(data.haram_count),
      severity: data.halal_ratio < 70 ? 'high' : 'low'
    });
  } catch (error) {
    console.error('Error notifying portfolio compliance status:', error);
  }
};

/**
 * Notify price alert
 */
export const notifyPriceAlert = async (userId, symbol, currentPrice, targetPrice, direction) => {
  try {
    emitShariahAlert(userId, {
      symbol,
      message: `Price alert: ${symbol} has ${direction === 'above' ? 'exceeded' : 'fallen below'} your target of PKR ${targetPrice}`,
      currentPrice,
      targetPrice,
      direction,
      severity: 'medium'
    });
  } catch (error) {
    console.error('Error notifying price alert:', error);
  }
};

export default {
  notifyPortfolioUpdate,
  notifyHoldingUpdate,
  notifyTransactionCreated,
  notifyPurificationCalculated,
  broadcastMarketPrices,
  broadcastStockPrice,
  notifyShariahStatusChange,
  notifyShariahComplianceIssue,
  broadcastSystemMessage,
  notifyPortfolioComplianceStatus,
  notifyPriceAlert
};
