import pool from '../config/database.js';
import { validateSymbolExists, getSymbolInfo } from '../utils/psx.js';
import { parseCSV, validateCSVHeaders, formatCSVError } from '../utils/csvParser.js';
import { notifyHoldingUpdate, notifyPortfolioUpdate } from '../utils/realtimeService.js';

export const createHolding = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;
    const { portfolioId } = req.params;
    const { symbol, companyName, sector, shares, avgCost, currentPrice, dividendYield } = req.validatedData;

    // Verify portfolio ownership
    const portfolioCheck = await client.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );

    if (portfolioCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Validate symbol exists in PSX
    const symbolExists = await validateSymbolExists(symbol);
    if (!symbolExists) {
      return res.status(400).json({
        success: false,
        message: `Symbol ${symbol} not found in PSX database`
      });
    }

    // Get symbol info from shariah_checks table
    const symbolInfo = await getSymbolInfo(symbol);
    const shariahStatus = symbolInfo?.shariahStatus || 'Unknown';
    const complianceScore = symbolInfo?.complianceScore || 0;
    const finalCompanyName = companyName || symbolInfo?.companyName || symbol;
    const finalSector = sector || symbolInfo?.sector || null;
    const finalDividendYield = dividendYield || symbolInfo?.dividendYield || 0;

    // Calculate values
    const investedAmount = shares * avgCost;
    const finalCurrentPrice = currentPrice || avgCost; // Default to avg_cost if not provided
    const currentValue = shares * finalCurrentPrice;
    const gainLoss = currentValue - investedAmount;
    const gainLossPercentage = investedAmount > 0 ? (gainLoss / investedAmount) * 100 : 0;

    // Check for duplicate holding
    const duplicateCheck = await client.query(
      'SELECT id FROM holdings WHERE portfolio_id = $1 AND symbol = $2 AND is_deleted = false',
      [portfolioId, symbol]
    );

    if (duplicateCheck.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Holding for ${symbol} already exists in this portfolio`
      });
    }

    const result = await client.query(
      `INSERT INTO holdings (
        portfolio_id, symbol, company_name, sector, shares, avg_cost, current_price,
        invested_amount, current_value, gain_loss, gain_loss_percentage, shariah_status,
        compliance_score, dividend_yield, created_at, updated_at
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, portfolio_id, symbol, company_name, sector, shares, avg_cost, current_price,
                 invested_amount, current_value, gain_loss, gain_loss_percentage, shariah_status,
                 compliance_score, dividend_yield, created_at, updated_at`,
      [portfolioId, symbol, finalCompanyName, finalSector, shares, avgCost, finalCurrentPrice,
       investedAmount, currentValue, gainLoss, gainLossPercentage, shariahStatus,
       complianceScore, finalDividendYield]
    );

    const holding = result.rows[0];

    // Emit real-time notification
    await notifyHoldingUpdate(userId, portfolioId, holding.id);

    res.status(201).json({
      success: true,
      message: 'Holding created successfully',
      data: {
        id: holding.id,
        portfolioId: holding.portfolio_id,
        symbol: holding.symbol,
        companyName: holding.company_name,
        sector: holding.sector,
        shares: holding.shares,
        avgCost: holding.avg_cost,
        currentPrice: holding.current_price,
        investedAmount: holding.invested_amount,
        currentValue: holding.current_value,
        gainLoss: holding.gain_loss,
        gainLossPercentage: holding.gain_loss_percentage,
        shariahStatus: holding.shariah_status,
        complianceScore: holding.compliance_score,
        dividendYield: holding.dividend_yield,
        createdAt: holding.created_at,
        updatedAt: holding.updated_at
      }
    });
  } catch (error) {
    console.error('Create holding error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating holding',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const updateHolding = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;
    const { portfolioId, holdingId } = req.params;
    const { shares, avgCost, currentPrice, dividendYield } = req.validatedData;

    // Verify portfolio ownership
    const portfolioCheck = await client.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );

    if (portfolioCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Get current holding
    const holdingCheck = await client.query(
      'SELECT * FROM holdings WHERE id = $1 AND portfolio_id = $2 AND is_deleted = false',
      [holdingId, portfolioId]
    );

    if (holdingCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Holding not found'
      });
    }

    const holding = holdingCheck.rows[0];
    const newShares = shares !== undefined ? shares : holding.shares;
    const newAvgCost = avgCost !== undefined ? avgCost : holding.avg_cost;
    const newCurrentPrice = currentPrice !== undefined ? currentPrice : holding.current_price;
    const newDividendYield = dividendYield !== undefined ? dividendYield : holding.dividend_yield;

    // Recalculate values
    const investedAmount = newShares * newAvgCost;
    const currentValue = newShares * newCurrentPrice;
    const gainLoss = currentValue - investedAmount;
    const gainLossPercentage = investedAmount > 0 ? (gainLoss / investedAmount) * 100 : 0;

    const result = await client.query(
      `UPDATE holdings
       SET shares = $1, avg_cost = $2, current_price = $3, invested_amount = $4,
           current_value = $5, gain_loss = $6, gain_loss_percentage = $7, 
           dividend_yield = $8, updated_at = CURRENT_TIMESTAMP
       WHERE id = $9 AND portfolio_id = $10
       RETURNING id, portfolio_id, symbol, company_name, sector, shares, avg_cost, current_price,
                 invested_amount, current_value, gain_loss, gain_loss_percentage, shariah_status,
                 compliance_score, dividend_yield, created_at, updated_at`,
      [newShares, newAvgCost, newCurrentPrice, investedAmount, currentValue, gainLoss,
       gainLossPercentage, newDividendYield, holdingId, portfolioId]
    );

    const updatedHolding = result.rows[0];

    res.status(200).json({
      success: true,
      message: 'Holding updated successfully',
      data: {
        id: updatedHolding.id,
        portfolioId: updatedHolding.portfolio_id,
        symbol: updatedHolding.symbol,
        companyName: updatedHolding.company_name,
        sector: updatedHolding.sector,
        shares: updatedHolding.shares,
        avgCost: updatedHolding.avg_cost,
        currentPrice: updatedHolding.current_price,
        investedAmount: updatedHolding.invested_amount,
        currentValue: updatedHolding.current_value,
        gainLoss: updatedHolding.gain_loss,
        gainLossPercentage: updatedHolding.gain_loss_percentage,
        shariahStatus: updatedHolding.shariah_status,
        complianceScore: updatedHolding.compliance_score,
        dividendYield: updatedHolding.dividend_yield,
        createdAt: updatedHolding.created_at,
        updatedAt: updatedHolding.updated_at
      }
    });
  } catch (error) {
    console.error('Update holding error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating holding',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const deleteHolding = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;
    const { portfolioId, holdingId } = req.params;

    // Verify portfolio ownership
    const portfolioCheck = await client.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );

    if (portfolioCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Check holding exists
    const holdingCheck = await client.query(
      'SELECT id FROM holdings WHERE id = $1 AND portfolio_id = $2 AND is_deleted = false',
      [holdingId, portfolioId]
    );

    if (holdingCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Holding not found'
      });
    }

    // Soft delete holding
    await client.query(
      'UPDATE holdings SET is_deleted = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [holdingId]
    );

    res.status(200).json({
      success: true,
      message: 'Holding deleted successfully'
    });
  } catch (error) {
    console.error('Delete holding error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting holding',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const bulkImportHoldings = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;
    const { portfolioId } = req.params;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No CSV file provided'
      });
    }

    // Verify portfolio ownership
    const portfolioCheck = await client.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );

    if (portfolioCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Parse CSV
    const fileContent = req.file.buffer.toString('utf-8');
    const records = parseCSV(fileContent);

    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'CSV file is empty'
      });
    }

    // Validate headers
    const headers = Object.keys(records[0]);
    validateCSVHeaders(headers);

    // Validate and process records
    const validationErrors = [];
    const successfulHoldings = [];
    const failedHoldings = [];

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const errors = [];

      try {
        // Validate required fields
        if (!record.symbol) errors.push('Symbol is required');
        if (!record.shares) errors.push('Shares is required');
        if (!record.avgCost) errors.push('Average cost is required');

        if (errors.length > 0) {
          failedHoldings.push({
            rowIndex: i + 2,
            symbol: record.symbol || 'N/A',
            errors
          });
          continue;
        }

        // Validate symbol exists
        const symbolExists = await validateSymbolExists(record.symbol);
        if (!symbolExists) {
          failedHoldings.push({
            rowIndex: i + 2,
            symbol: record.symbol,
            errors: [`Symbol ${record.symbol} not found in PSX database`]
          });
          continue;
        }

        // Check for duplicate
        const duplicateCheck = await client.query(
          'SELECT id FROM holdings WHERE portfolio_id = $1 AND symbol = $2 AND is_deleted = false',
          [portfolioId, record.symbol]
        );

        if (duplicateCheck.rows.length > 0) {
          failedHoldings.push({
            rowIndex: i + 2,
            symbol: record.symbol,
            errors: [`Holding for ${record.symbol} already exists in this portfolio`]
          });
          continue;
        }

        // Get symbol info
        const symbolInfo = await getSymbolInfo(record.symbol);
        const shariahStatus = symbolInfo?.shariahStatus || 'Unknown';
        const complianceScore = symbolInfo?.complianceScore || 0;
        const companyName = record.companyName || symbolInfo?.companyName || record.symbol;
        const sector = record.sector || symbolInfo?.sector || null;
        const dividendYield = record.dividendYield || symbolInfo?.dividendYield || 0;

        // Calculate values
        const investedAmount = record.shares * record.avgCost;
        const currentPrice = record.currentPrice || record.avgCost;
        const currentValue = record.shares * currentPrice;
        const gainLoss = currentValue - investedAmount;
        const gainLossPercentage = (gainLoss / investedAmount) * 100;

        // Insert holding
        const result = await client.query(
          `INSERT INTO holdings (
            portfolio_id, symbol, company_name, sector, shares, avg_cost, current_price,
            invested_amount, current_value, gain_loss, gain_loss_percentage, shariah_status,
            compliance_score, dividend_yield, created_at, updated_at
          )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           RETURNING id, symbol, shares, avg_cost, current_price, invested_amount, current_value`,
          [portfolioId, record.symbol, companyName, sector, record.shares, record.avgCost,
           currentPrice, investedAmount, currentValue, gainLoss, gainLossPercentage,
           shariahStatus, complianceScore, dividendYield]
        );

        successfulHoldings.push({
          rowIndex: i + 2,
          symbol: result.rows[0].symbol,
          shares: result.rows[0].shares,
          investedAmount: result.rows[0].invested_amount,
          currentValue: result.rows[0].current_value
        });
      } catch (error) {
        failedHoldings.push({
          rowIndex: i + 2,
          symbol: record.symbol || 'N/A',
          errors: [error.message]
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Bulk import completed: ${successfulHoldings.length} successful, ${failedHoldings.length} failed`,
      data: {
        totalRecords: records.length,
        successfulCount: successfulHoldings.length,
        failedCount: failedHoldings.length,
        successful: successfulHoldings,
        failed: failedHoldings
      }
    });
  } catch (error) {
    console.error('Bulk import error:', error);
    res.status(500).json({
      success: false,
      message: 'Error importing holdings',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const getHoldingsByPortfolio = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.userId;
    const { portfolioId } = req.params;

    // Verify portfolio ownership
    const portfolioCheck = await client.query(
      'SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );

    if (portfolioCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    const result = await client.query(
      `SELECT id, portfolio_id, symbol, company_name, sector, shares, avg_cost, current_price,
              invested_amount, current_value, gain_loss, gain_loss_percentage, shariah_status,
              compliance_score, dividend_yield, created_at, updated_at
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false
       ORDER BY current_value DESC`,
      [portfolioId]
    );

    res.status(200).json({
      success: true,
      data: result.rows.map(h => ({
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
      }))
    });
  } catch (error) {
    console.error('Get holdings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching holdings',
      error: error.message
    });
  } finally {
    client.release();
  }
};

// Alias for routes that import with the shorter name
export const getHoldings = getHoldingsByPortfolio;
