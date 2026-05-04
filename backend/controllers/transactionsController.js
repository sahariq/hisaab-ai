import pool from '../config/database.js';

export const getTransactions = async (req, res) => {
  const client = await pool.connect();

  try {
    const { portfolioId } = req.params;
    const userId = req.user.userId;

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
      `SELECT id, portfolio_id, holding_id, symbol, action, quantity, price, total_amount,
              transaction_date, notes, created_at, updated_at
       FROM transactions
       WHERE portfolio_id = $1
       ORDER BY transaction_date DESC`,
      [portfolioId]
    );

    res.status(200).json({
      success: true,
      data: result.rows.map(t => ({
        id: t.id,
        portfolioId: t.portfolio_id,
        holdingId: t.holding_id,
        symbol: t.symbol,
        action: t.action,
        quantity: t.quantity,
        price: t.price,
        totalAmount: t.total_amount,
        transactionDate: t.transaction_date,
        notes: t.notes,
        createdAt: t.created_at,
        updatedAt: t.updated_at
      }))
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching transactions',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const createTransaction = async (req, res) => {
  const client = await pool.connect();

  try {
    const { portfolioId } = req.params;
    const userId = req.user.userId;
    const { holdingId, symbol, action, quantity, price, transactionDate, notes } = req.validatedData;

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

    // Verify holding if provided
    if (holdingId) {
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
    }

    const totalAmount = quantity * price;

    const result = await client.query(
      `INSERT INTO transactions (
        portfolio_id, holding_id, symbol, action, quantity, price, total_amount,
        transaction_date, notes, created_at, updated_at
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, portfolio_id, holding_id, symbol, action, quantity, price, total_amount,
                 transaction_date, notes, created_at, updated_at`,
      [portfolioId, holdingId || null, symbol, action, quantity, price, totalAmount,
       transactionDate, notes || null]
    );

    const transaction = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      data: {
        id: transaction.id,
        portfolioId: transaction.portfolio_id,
        holdingId: transaction.holding_id,
        symbol: transaction.symbol,
        action: transaction.action,
        quantity: transaction.quantity,
        price: transaction.price,
        totalAmount: transaction.total_amount,
        transactionDate: transaction.transaction_date,
        notes: transaction.notes,
        createdAt: transaction.created_at,
        updatedAt: transaction.updated_at
      }
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating transaction',
      error: error.message
    });
  } finally {
    client.release();
  }
};

export const deleteTransaction = async (req, res) => {
  const client = await pool.connect();

  try {
    const { portfolioId, transactionId } = req.params;
    const userId = req.user.userId;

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

    // Check transaction exists
    const transactionCheck = await client.query(
      'SELECT id FROM transactions WHERE id = $1 AND portfolio_id = $2',
      [transactionId, portfolioId]
    );

    if (transactionCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    // Delete transaction
    await client.query(
      'DELETE FROM transactions WHERE id = $1',
      [transactionId]
    );

    res.status(200).json({
      success: true,
      message: 'Transaction deleted successfully'
    });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting transaction',
      error: error.message
    });
  } finally {
    client.release();
  }
};
