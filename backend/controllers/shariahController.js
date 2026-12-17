import pool from '../config/database.js';
import {
  analyzeStockCompliance,
  storeComplianceCheck,
  getComplianceStatus
} from '../utils/shariahEngine.js';

export const checkStockCompliance = async (req, res) => {
  const client = await pool.connect();

  try {
    const { symbol } = req.params;

    if (!symbol || !/^[A-Za-z0-9]{2,10}$/.test(symbol)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid symbol. Symbol must be 2-10 letters or digits.'
      });
    }

    // Get stock data from database if available
    const stockData = await client.query(
      `SELECT symbol, company_name, sector, debt_ratio, interest_income_ratio, 
              cash_reserve_ratio, annual_dividend
       FROM shariah_checks
       WHERE symbol = $1`,
      [symbol.toUpperCase()]
    );

    const companyData = stockData.rows.length > 0 ? {
      companyName: stockData.rows[0].company_name,
      sector: stockData.rows[0].sector,
      debtRatio: stockData.rows[0].debt_ratio,
      interestIncomeRatio: stockData.rows[0].interest_income_ratio,
      cashReserveRatio: stockData.rows[0].cash_reserve_ratio,
      annualDividend: stockData.rows[0].annual_dividend
    } : {
      companyName: symbol,
      sector: 'Unknown'
    };

    // Analyze compliance
    const complianceResult = await analyzeStockCompliance(symbol, companyData);

    // Store result
    await storeComplianceCheck(symbol, complianceResult);

    res.status(200).json({
      success: true,
      message: 'Stock compliance analysis completed',
      data: {
        symbol: complianceResult.symbol,
        companyName: complianceResult.companyName,
        status: complianceResult.status,
        complianceScore: complianceResult.complianceScore,
        debtRatio: complianceResult.debtRatio,
        interestIncomeRatio: complianceResult.interestIncomeRatio,
        cashReserveRatio: complianceResult.cashReserveRatio,
        purificationAmount: complianceResult.purificationAmount,
        purificationPercentage: complianceResult.purificationPercentage,
        sector: complianceResult.sector,
        kmi30Eligible: complianceResult.kmi30Eligible,
        violations: complianceResult.violations || [],
        cached: complianceResult.cached || false
      }
    });
  } catch (error) {
    console.error('Check stock compliance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking stock compliance'
    });
  } finally {
    client.release();
  }
};

export const checkPortfolioCompliance = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;
    const { portfolioId } = req.params;

    // Verify portfolio ownership
    const portfolioCheck = await client.query(
      'SELECT id, total_value, total_invested FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );

    if (portfolioCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    const portfolio = portfolioCheck.rows[0];

    // Get all holdings
    const holdingsResult = await client.query(
      `SELECT id, symbol, company_name, shares, current_price, current_value, 
              shariah_status, compliance_score, dividend_yield
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false`,
      [portfolioId]
    );

    const holdings = holdingsResult.rows;

    if (holdings.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'Portfolio compliance analysis completed',
        data: {
          portfolioId,
          totalValue: portfolio.total_value,
          totalInvested: portfolio.total_invested,
          overallCompliancePercentage: 100,
          halalHoldings: 0,
          doubtfulHoldings: 0,
          haramHoldings: 0,
          totalPurificationNeeded: 0,
          holdings: [],
          nonCompliantHoldings: []
        }
      });
    }

    // Analyze each holding
    let halalValue = 0;
    let doubtfulValue = 0;
    let haramValue = 0;
    let totalPurificationNeeded = 0;
    const nonCompliantHoldings = [];
    const holdingDetails = [];

    for (const holding of holdings) {
      // Get or fetch compliance status
      let complianceStatus = await getComplianceStatus(holding.symbol);

      if (!complianceStatus) {
        // Analyze if not in database
        const complianceResult = await analyzeStockCompliance(holding.symbol, {
          companyName: holding.company_name,
          sector: 'Unknown'
        });
        await storeComplianceCheck(holding.symbol, complianceResult);
        complianceStatus = complianceResult;
      }

      // pg returns DECIMAL columns as strings; convert before doing arithmetic.
      const holdingValue = parseFloat(holding.current_value) || 0;
      const holdingPurification = parseFloat(complianceStatus.purificationAmount) || 0;

      // Categorize by status
      if (complianceStatus.status === 'HALAL') {
        halalValue += holdingValue;
      } else if (complianceStatus.status === 'DOUBTFUL') {
        doubtfulValue += holdingValue;
        nonCompliantHoldings.push({
          symbol: holding.symbol,
          companyName: holding.company_name,
          status: complianceStatus.status,
          complianceScore: complianceStatus.complianceScore,
          holdingValue,
          purificationAmount: holdingPurification,
          violations: complianceStatus.violations || []
        });
        totalPurificationNeeded += holdingPurification;
      } else if (complianceStatus.status === 'HARAM') {
        haramValue += holdingValue;
        nonCompliantHoldings.push({
          symbol: holding.symbol,
          companyName: holding.company_name,
          status: complianceStatus.status,
          complianceScore: 0,
          holdingValue,
          // The remedy for a haram holding is divestment, not donating the principal;
          // income already received from it is purified via /api/purification.
          purificationAmount: 0,
          action: 'divest',
          reason: complianceStatus.reason || 'Haram business'
        });
      }

      holdingDetails.push({
        id: holding.id,
        symbol: holding.symbol,
        companyName: holding.company_name,
        shares: holding.shares,
        currentPrice: holding.current_price,
        currentValue: holdingValue,
        shariahStatus: complianceStatus.status,
        complianceScore: complianceStatus.complianceScore,
        dividendYield: holding.dividend_yield,
        purificationAmount: holdingPurification
      });
    }

    const totalValue = parseFloat(portfolio.total_value) || 0;
    const overallCompliancePercentage = totalValue > 0 
      ? ((halalValue / totalValue) * 100).toFixed(2)
      : 100;

    res.status(200).json({
      success: true,
      message: 'Portfolio compliance analysis completed',
      data: {
        portfolioId,
        totalValue,
        totalInvested: portfolio.total_invested,
        overallCompliancePercentage: parseFloat(overallCompliancePercentage),
        halalValue,
        doubtfulValue,
        haramValue,
        halalHoldings: holdings.filter(h => holdingDetails.find(d => d.symbol === h.symbol && d.shariahStatus === 'HALAL')).length,
        doubtfulHoldings: holdings.filter(h => holdingDetails.find(d => d.symbol === h.symbol && d.shariahStatus === 'DOUBTFUL')).length,
        haramHoldings: holdings.filter(h => holdingDetails.find(d => d.symbol === h.symbol && d.shariahStatus === 'HARAM')).length,
        totalPurificationNeeded: Math.round(totalPurificationNeeded * 100) / 100,
        holdings: holdingDetails,
        nonCompliantHoldings,
        recommendations: generateRecommendations(nonCompliantHoldings, overallCompliancePercentage)
      }
    });
  } catch (error) {
    console.error('Check portfolio compliance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking portfolio compliance'
    });
  } finally {
    client.release();
  }
};

export const getComplianceHistory = async (req, res) => {
  const client = await pool.connect();

  try {
    const { symbol } = req.params;

    const result = await client.query(
      `SELECT symbol, company_name, status, compliance_score, debt_ratio, 
              interest_income_ratio, cash_reserve_ratio, purification_amount, 
              sector, kmi_30_eligible, last_checked, next_review_date
       FROM shariah_checks
       WHERE symbol = $1`,
      [symbol.toUpperCase()]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No compliance history found for this symbol'
      });
    }

    const check = result.rows[0];

    res.status(200).json({
      success: true,
      data: {
        symbol: check.symbol,
        companyName: check.company_name,
        status: check.status,
        complianceScore: check.compliance_score,
        debtRatio: check.debt_ratio,
        interestIncomeRatio: check.interest_income_ratio,
        cashReserveRatio: check.cash_reserve_ratio,
        purificationAmount: check.purification_amount,
        sector: check.sector,
        kmi30Eligible: check.kmi_30_eligible,
        lastChecked: check.last_checked,
        nextReviewDate: check.next_review_date
      }
    });
  } catch (error) {
    console.error('Get compliance history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching compliance history'
    });
  } finally {
    client.release();
  }
};

export const getAllCompliantStocks = async (req, res) => {
  const client = await pool.connect();

  try {
    const result = await client.query(
      `SELECT symbol, company_name, status, compliance_score, sector, 
              kmi_30_eligible, last_checked
       FROM shariah_checks
       WHERE status = 'Halal' AND kmi_30_eligible = true
       ORDER BY compliance_score DESC, symbol ASC`
    );

    res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows.map(row => ({
        symbol: row.symbol,
        companyName: row.company_name,
        status: row.status,
        complianceScore: row.compliance_score,
        sector: row.sector,
        kmi30Eligible: row.kmi_30_eligible,
        lastChecked: row.last_checked
      }))
    });
  } catch (error) {
    console.error('Get all compliant stocks error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching compliant stocks'
    });
  } finally {
    client.release();
  }
};

const generateRecommendations = (nonCompliantHoldings, compliancePercentage) => {
  const recommendations = [];

  if (parseFloat(compliancePercentage) < 90) {
    recommendations.push({
      priority: 'high',
      message: 'Portfolio compliance is below 90%. Consider rebalancing to increase Halal holdings.'
    });
  }

  if (nonCompliantHoldings.length > 0) {
    const haramHoldings = nonCompliantHoldings.filter(h => h.status === 'HARAM');
    if (haramHoldings.length > 0) {
      recommendations.push({
        priority: 'critical',
        message: `Remove ${haramHoldings.length} Haram holding(s): ${haramHoldings.map(h => h.symbol).join(', ')}`
      });
    }

    const doubtfulHoldings = nonCompliantHoldings.filter(h => h.status === 'DOUBTFUL');
    if (doubtfulHoldings.length > 0) {
      recommendations.push({
        priority: 'medium',
        message: `Review ${doubtfulHoldings.length} Doubtful holding(s) and consider purification or replacement.`
      });
    }
  }

  if (nonCompliantHoldings.some(h => h.purificationAmount > 0)) {
    const totalPurification = nonCompliantHoldings.reduce((sum, h) => sum + (h.purificationAmount || 0), 0);
    recommendations.push({
      priority: 'medium',
      message: `Purification amount needed: Rs ${totalPurification.toLocaleString()}. Donate to approved charities.`
    });
  }

  return recommendations;
};
