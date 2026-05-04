import pool from '../config/database.js';

export const getPortfolios = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;

    const result = await client.query(
      `SELECT id, user_id, name, description, total_value, total_invested, halal_ratio, 
              total_gain, gain_percentage, created_at, updated_at
       FROM portfolios
       WHERE user_id = $1 AND is_deleted = false
       ORDER BY created_at DESC`,
      [userId]
    );

    res.status(200).json({
      success: true,
      data: result.rows.map(p => ({
        id: p.id,
        userId: p.user_id,
        name: p.name,
        description: p.description,
        totalValue: p.total_value,
        totalInvested: p.total_invested,
        halalRatio: p.halal_ratio,
        totalGain: p.total_gain,
        gainPercentage: p.gain_percentage,
        createdAt: p.created_at,
        updatedAt: p.updated_at
      }))
    });
  } catch (error) {
    console.error('Get portfolios error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching portfolios',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const getPortfolioById = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const portfolioResult = await client.query(
      `SELECT id, user_id, name, description, total_value, total_invested, halal_ratio, 
              total_gain, gain_percentage, created_at, updated_at
       FROM portfolios
       WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [id, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    const portfolio = portfolioResult.rows[0];

    // Get holdings
    const holdingsResult = await client.query(
      `SELECT id, portfolio_id, symbol, company_name, sector, shares, avg_cost, current_price,
              invested_amount, current_value, gain_loss, gain_loss_percentage, shariah_status,
              compliance_score, dividend_yield, created_at, updated_at
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false
       ORDER BY current_value DESC`,
      [id]
    );

    res.status(200).json({
      success: true,
      data: {
        id: portfolio.id,
        userId: portfolio.user_id,
        name: portfolio.name,
        description: portfolio.description,
        totalValue: portfolio.total_value,
        totalInvested: portfolio.total_invested,
        halalRatio: portfolio.halal_ratio,
        totalGain: portfolio.total_gain,
        gainPercentage: portfolio.gain_percentage,
        holdings: holdingsResult.rows.map(h => ({
          id: h.id,
          portfolioId: h.portfolio_id,
          symbol: h.symbol,
          companyName: h.company_name,
          sector: h.sector,
          shares: h.shares,
          avgCost: h.avg_cost,
          currentPrice: h.current_price,
          investedAmount: h.invested_amount,
          currentValue: h.current_value,
          gainLoss: h.gain_loss,
          gainLossPercentage: h.gain_loss_percentage,
          shariahStatus: h.shariah_status,
          complianceScore: h.compliance_score,
          dividendYield: h.dividend_yield,
          createdAt: h.created_at,
          updatedAt: h.updated_at
        })),
        createdAt: portfolio.created_at,
        updatedAt: portfolio.updated_at
      }
    });
  } catch (error) {
    console.error('Get portfolio error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching portfolio',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const createPortfolio = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;
    const { name, description } = req.validatedData;

    const result = await client.query(
      `INSERT INTO portfolios (user_id, name, description, created_at, updated_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, user_id, name, description, total_value, total_invested, halal_ratio, 
                 total_gain, gain_percentage, created_at, updated_at`,
      [userId, name, description || null]
    );

    const portfolio = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Portfolio created successfully',
      data: {
        id: portfolio.id,
        userId: portfolio.user_id,
        name: portfolio.name,
        description: portfolio.description,
        totalValue: portfolio.total_value,
        totalInvested: portfolio.total_invested,
        halalRatio: portfolio.halal_ratio,
        totalGain: portfolio.total_gain,
        gainPercentage: portfolio.gain_percentage,
        createdAt: portfolio.created_at,
        updatedAt: portfolio.updated_at
      }
    });
  } catch (error) {
    console.error('Create portfolio error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating portfolio',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const updatePortfolio = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { name, description } = req.validatedData;

    // Check ownership
    const ownershipCheck = await client.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [id, userId]
    );

    if (ownershipCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    const result = await client.query(
      `UPDATE portfolios
       SET name = COALESCE($1, name), description = COALESCE($2, description), updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND user_id = $4
       RETURNING id, user_id, name, description, total_value, total_invested, halal_ratio, 
                 total_gain, gain_percentage, created_at, updated_at`,
      [name || null, description || null, id, userId]
    );

    const portfolio = result.rows[0];

    res.status(200).json({
      success: true,
      message: 'Portfolio updated successfully',
      data: {
        id: portfolio.id,
        userId: portfolio.user_id,
        name: portfolio.name,
        description: portfolio.description,
        totalValue: portfolio.total_value,
        totalInvested: portfolio.total_invested,
        halalRatio: portfolio.halal_ratio,
        totalGain: portfolio.total_gain,
        gainPercentage: portfolio.gain_percentage,
        createdAt: portfolio.created_at,
        updatedAt: portfolio.updated_at
      }
    });
  } catch (error) {
    console.error('Update portfolio error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating portfolio',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const deletePortfolio = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Check ownership
    const ownershipCheck = await client.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [id, userId]
    );

    if (ownershipCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Soft delete portfolio and holdings
    await client.query(
      'UPDATE portfolios SET is_deleted = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );

    await client.query(
      'UPDATE holdings SET is_deleted = true, updated_at = CURRENT_TIMESTAMP WHERE portfolio_id = $1',
      [id]
    );

    res.status(200).json({
      success: true,
      message: 'Portfolio deleted successfully'
    });
  } catch (error) {
    console.error('Delete portfolio error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting portfolio',
      error: error.message
    });
  } finally {
    client.release();
  }
};
