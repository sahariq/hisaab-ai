import pool from '../config/database.js';

// Recommended charities for purification
const RECOMMENDED_CHARITIES = [
  {
    id: 1,
    name: 'Edhi Foundation',
    description: 'Largest welfare organization in Pakistan',
    website: 'www.edhi.org',
    accountNumber: 'EDHI-001',
    category: 'General Welfare'
  },
  {
    id: 2,
    name: 'Saylani Welfare Trust',
    description: 'Provides food, education, and healthcare',
    website: 'www.saylani.net',
    accountNumber: 'SAYLANI-001',
    category: 'Food & Education'
  },
  {
    id: 3,
    name: 'Shaukat Khanum Memorial Cancer Hospital',
    description: 'Cancer treatment and research',
    website: 'www.skh.org.pk',
    accountNumber: 'SKMC-001',
    category: 'Healthcare'
  },
  {
    id: 4,
    name: 'Akhuwat Foundation',
    description: 'Microfinance for poverty alleviation',
    website: 'www.akhuwat.org.pk',
    accountNumber: 'AKHUWAT-001',
    category: 'Microfinance'
  },
  {
    id: 5,
    name: 'Al-Khidmat Foundation',
    description: 'Islamic welfare and education',
    website: 'www.alkhidmat.org',
    accountNumber: 'ALKHIDMAT-001',
    category: 'Islamic Welfare'
  },
  {
    id: 6,
    name: 'Transparent Hands',
    description: 'Free surgery and medical treatment',
    website: 'www.transparenthands.org',
    accountNumber: 'TH-001',
    category: 'Healthcare'
  },
  {
    id: 7,
    name: 'Local Masjid Fund',
    description: 'Support local mosque and community',
    website: 'N/A',
    accountNumber: 'LOCAL-MASJID',
    category: 'Religious'
  },
  {
    id: 8,
    name: 'Islamic Relief',
    description: 'International humanitarian aid',
    website: 'www.islamic-relief.org',
    accountNumber: 'IR-001',
    category: 'Humanitarian'
  }
];

export const calculatePurification = async (portfolioId, userId) => {
  try {
    // Get portfolio holdings
    const holdingsResult = await pool.query(
      `SELECT h.id, h.symbol, h.company_name, h.shares, h.current_price, 
              h.current_value, h.dividend_yield, h.shariah_status, sc.interest_income_ratio,
              sc.purification_percentage
       FROM holdings h
       LEFT JOIN shariah_checks sc ON h.symbol = sc.symbol
       WHERE h.portfolio_id = $1 AND h.is_deleted = false`,
      [portfolioId]
    );

    const holdings = holdingsResult.rows;

    if (holdings.length === 0) {
      return {
        totalPurificationAmount: 0,
        breakdownByHolding: [],
        recommendedCharities: RECOMMENDED_CHARITIES,
        summary: {
          totalHoldings: 0,
          nonCompliantHoldings: 0,
          totalDividendIncome: 0
        }
      };
    }

    // Calculate purification for each non-compliant holding
    const breakdownByHolding = [];
    let totalPurificationAmount = 0;
    let totalDividendIncome = 0;
    let nonCompliantCount = 0;

    for (const holding of holdings) {
      if (holding.shariah_status === 'HALAL') {
        continue; // Skip Halal holdings
      }

      nonCompliantCount++;

      // Calculate annual dividend income
      const annualDividendIncome = (holding.current_value * (holding.dividend_yield || 0)) / 100;
      totalDividendIncome += annualDividendIncome;

      // Calculate purification amount
      // Formula: purification = dividend_income × (interest_income_ratio / 100)
      const interestRatio = holding.interest_income_ratio || 0;
      const purificationAmount = (annualDividendIncome * interestRatio) / 100;

      totalPurificationAmount += purificationAmount;

      breakdownByHolding.push({
        holdingId: holding.id,
        symbol: holding.symbol,
        companyName: holding.company_name,
        shariahStatus: holding.shariah_status,
        currentValue: holding.current_value,
        dividendYield: holding.dividend_yield || 0,
        annualDividendIncome: Math.round(annualDividendIncome * 100) / 100,
        interestIncomeRatio: interestRatio,
        purificationAmount: Math.round(purificationAmount * 100) / 100,
        reason: holding.shariah_status === 'HARAM' 
          ? 'Haram business - full value requires purification'
          : 'Doubtful status - interest income requires purification'
      });
    }

    return {
      totalPurificationAmount: Math.round(totalPurificationAmount * 100) / 100,
      breakdownByHolding,
      recommendedCharities: RECOMMENDED_CHARITIES,
      summary: {
        totalHoldings: holdings.length,
        nonCompliantHoldings: nonCompliantCount,
        totalDividendIncome: Math.round(totalDividendIncome * 100) / 100,
        averagePurificationPercentage: nonCompliantCount > 0 
          ? Math.round((totalPurificationAmount / totalDividendIncome) * 100 * 100) / 100
          : 0
      }
    };
  } catch (error) {
    console.error('Error calculating purification:', error);
    throw new Error(`Error calculating purification: ${error.message}`);
  }
};

export const recordPurification = async (userId, portfolioId, purificationData) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Create purification record
    const result = await client.query(
      `INSERT INTO purification_records (
        portfolio_id, symbol, impure_income, purification_amount, reason, 
        charity_name, donation_date, status, created_at, updated_at
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, portfolio_id, symbol, impure_income, purification_amount, 
                 charity_name, donation_date, status, created_at`,
      [
        portfolioId,
        purificationData.symbol,
        purificationData.impureIncome,
        purificationData.purificationAmount,
        purificationData.reason,
        purificationData.charityName || null,
        purificationData.donationDate || null,
        'Pending'
      ]
    );

    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error recording purification:', error);
    throw new Error(`Error recording purification: ${error.message}`);
  } finally {
    client.release();
  }
};

export const getPurificationHistory = async (userId, portfolioId = null) => {
  try {
    let query = `
      SELECT pr.id, pr.portfolio_id, pr.symbol, pr.impure_income, pr.purification_amount,
             pr.reason, pr.charity_name, pr.donation_date, pr.status, pr.receipt_url,
             pr.created_at, pr.updated_at, p.name as portfolio_name
      FROM purification_records pr
      JOIN portfolios p ON pr.portfolio_id = p.id
      WHERE p.user_id = $1
    `;

    const params = [userId];

    if (portfolioId) {
      query += ` AND pr.portfolio_id = $2`;
      params.push(portfolioId);
    }

    query += ` ORDER BY pr.created_at DESC`;

    const result = await pool.query(query, params);

    return result.rows.map(row => ({
      id: row.id,
      portfolioId: row.portfolio_id,
      portfolioName: row.portfolio_name,
      symbol: row.symbol,
      impureIncome: row.impure_income,
      purificationAmount: row.purification_amount,
      reason: row.reason,
      charityName: row.charity_name,
      donationDate: row.donation_date,
      status: row.status,
      receiptUrl: row.receipt_url,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  } catch (error) {
    console.error('Error getting purification history:', error);
    throw new Error(`Error getting purification history: ${error.message}`);
  }
};

export const updatePurificationStatus = async (purificationId, status, receiptUrl = null) => {
  try {
    const result = await pool.query(
      `UPDATE purification_records
       SET status = $1, receipt_url = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, portfolio_id, symbol, purification_amount, status, 
                 charity_name, donation_date, updated_at`,
      [status, receiptUrl || null, purificationId]
    );

    if (result.rows.length === 0) {
      throw new Error('Purification record not found');
    }

    return result.rows[0];
  } catch (error) {
    console.error('Error updating purification status:', error);
    throw new Error(`Error updating purification status: ${error.message}`);
  }
};

export const getPurificationStats = async (userId) => {
  try {
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total_records,
        SUM(CASE WHEN status = 'Completed' THEN purification_amount ELSE 0 END) as total_purified,
        SUM(CASE WHEN status = 'Pending' THEN purification_amount ELSE 0 END) as pending_amount,
        COUNT(DISTINCT charity_name) as charities_used,
        COUNT(DISTINCT portfolio_id) as portfolios_purified
       FROM purification_records
       WHERE portfolio_id IN (
         SELECT id FROM portfolios WHERE user_id = $1 AND is_deleted = false
       )`,
      [userId]
    );

    const stats = result.rows[0];

    return {
      totalRecords: parseInt(stats.total_records) || 0,
      totalPurified: Math.round((parseFloat(stats.total_purified) || 0) * 100) / 100,
      pendingAmount: Math.round((parseFloat(stats.pending_amount) || 0) * 100) / 100,
      charitiesUsed: parseInt(stats.charities_used) || 0,
      portfoliosPurified: parseInt(stats.portfolios_purified) || 0
    };
  } catch (error) {
    console.error('Error getting purification stats:', error);
    throw new Error(`Error getting purification stats: ${error.message}`);
  }
};

export const getCharityRecommendations = (purificationAmount) => {
  // Return charities sorted by relevance and category
  const recommendations = RECOMMENDED_CHARITIES.map(charity => ({
    ...charity,
    suggestedAmount: Math.round((purificationAmount / RECOMMENDED_CHARITIES.length) * 100) / 100
  }));

  return recommendations;
};

export const generatePurificationReport = async (userId, portfolioId) => {
  try {
    // Get purification calculation
    const purificationData = await calculatePurification(portfolioId, userId);

    // Get purification history
    const history = await getPurificationHistory(userId, portfolioId);

    // Get stats
    const stats = await getPurificationStats(userId);

    // Calculate completed vs pending
    const completedAmount = history
      .filter(h => h.status === 'Completed')
      .reduce((sum, h) => sum + h.purificationAmount, 0);

    const pendingAmount = history
      .filter(h => h.status === 'Pending')
      .reduce((sum, h) => sum + h.purificationAmount, 0);

    return {
      currentCalculation: purificationData,
      history: history.slice(0, 10), // Last 10 records
      statistics: {
        ...stats,
        completedAmount: Math.round(completedAmount * 100) / 100,
        pendingAmount: Math.round(pendingAmount * 100) / 100,
        totalDue: Math.round((purificationData.totalPurificationAmount + pendingAmount) * 100) / 100
      },
      recommendations: getCharityRecommendations(purificationData.totalPurificationAmount)
    };
  } catch (error) {
    console.error('Error generating purification report:', error);
    throw new Error(`Error generating purification report: ${error.message}`);
  }
};
