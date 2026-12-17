import {
  generateExportToken,
  validateExportToken,
  generatePortfolioCSV,
  generatePortfolioPDF
} from '../utils/exportService.js';
import pool from '../config/database.js';

/**
 * GET /api/portfolio/:id/export/csv
 * Generate CSV export token
 */
export const generateCSVExportToken = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id: portfolioId } = req.params;

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Generate export token
    const token = await generateExportToken(userId, portfolioId, 'csv');
    if (!token) {
      return res.status(503).json({
        success: false,
        message: 'Export service temporarily unavailable'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        token,
        downloadUrl: `/api/export/download/${token}`,
        expiresIn: '15 minutes',
        message: 'Use the download URL to get the CSV file'
      }
    });
  } catch (error) {
    console.error('Generate CSV export token error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating export token'
    });
  }
};

/**
 * GET /api/portfolio/:id/export/pdf
 * Generate PDF export token
 */
export const generatePDFExportToken = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id: portfolioId } = req.params;

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Generate export token
    const token = await generateExportToken(userId, portfolioId, 'pdf');
    if (!token) {
      return res.status(503).json({
        success: false,
        message: 'Export service temporarily unavailable'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        token,
        downloadUrl: `/api/export/download/${token}`,
        expiresIn: '15 minutes',
        message: 'Use the download URL to get the PDF report'
      }
    });
  } catch (error) {
    console.error('Generate PDF export token error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating export token'
    });
  }
};

/**
 * GET /api/export/download/:token
 * Download exported file
 */
export const downloadExport = async (req, res) => {
  try {
    const { token } = req.params;

    // Validate token
    const tokenData = await validateExportToken(token, req.user.userId);
    if (!tokenData) {
      return res.status(404).json({
        success: false,
        message: 'Export token expired or invalid'
      });
    }

    const { userId, portfolioId, exportType } = tokenData;

    // Verify portfolio ownership (double-check)
    const portfolioResult = await pool.query(
      `SELECT id, name FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    let exportData;
    let contentType;
    let filename;

    if (exportType === 'csv') {
      // Generate CSV
      exportData = await generatePortfolioCSV(userId, portfolioId);
      contentType = 'text/csv; charset=utf-8';
      filename = exportData.filename;
      
      // Set headers for CSV download
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', exportData.content.length);
      
      // Send CSV content
      res.send(exportData.content);
    } else if (exportType === 'pdf') {
      // Generate PDF
      exportData = await generatePortfolioPDF(userId, portfolioId);
      contentType = 'application/pdf';
      filename = exportData.filename;
      
      // Set headers for PDF download
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', exportData.content.length);
      
      // Send PDF content
      res.send(exportData.content);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid export type'
      });
    }

    // Log successful download
    console.log(`✅ ${exportType.toUpperCase()} export downloaded for portfolio ${portfolioId} by user ${userId}`);
  } catch (error) {
    console.error('Download export error:', error);
    res.status(500).json({
      success: false,
      message: 'Error downloading export'
    });
  }
};

/**
 * GET /api/portfolio/:id/export/preview
 * Get export preview data
 */
export const getExportPreview = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id: portfolioId } = req.params;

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

    // Get holdings count
    const holdingsResult = await pool.query(
      `SELECT COUNT(*) as count FROM holdings WHERE portfolio_id = $1 AND is_deleted = false`,
      [portfolioId]
    );

    const holdingsCount = holdingsResult.rows[0].count;

    // Get sector count
    const sectorResult = await pool.query(
      `SELECT COUNT(DISTINCT sector) as count FROM holdings WHERE portfolio_id = $1 AND is_deleted = false`,
      [portfolioId]
    );

    const sectorCount = sectorResult.rows[0].count;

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
        exportOptions: {
          csv: {
            available: true,
            description: 'Download holdings data as CSV file',
            includes: ['All holdings data', 'Portfolio summary', 'Excel compatible']
          },
          pdf: {
            available: true,
            description: 'Generate comprehensive PDF report',
            includes: ['Portfolio summary', 'Holdings table', 'Sector allocation', 'Shariah compliance']
          }
        },
        statistics: {
          holdingsCount: parseInt(holdingsCount),
          sectorCount: parseInt(sectorCount),
          lastExport: null // Would come from export history table
        }
      }
    });
  } catch (error) {
    console.error('Get export preview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting export preview'
    });
  }
};

/**
 * GET /api/portfolio/:id/export/history
 * Get export history
 */
export const getExportHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id: portfolioId } = req.params;

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // In a real implementation, this would query an export_history table
    // For now, return empty array
    res.status(200).json({
      success: true,
      data: {
        portfolioId,
        exports: [],
        message: 'No export history found'
      }
    });
  } catch (error) {
    console.error('Get export history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting export history'
    });
  }
};

/**
 * POST /api/portfolio/:id/export/send-email
 * Send export via email
 */
export const sendExportByEmail = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id: portfolioId } = req.params;
    const { email, exportType } = req.body;

    // Verify portfolio ownership
    const portfolioResult = await pool.query(
      `SELECT id, name FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    const portfolio = portfolioResult.rows[0];

    // In a real implementation, this would:
    // 1. Generate the export
    // 2. Send email with attachment
    // 3. Log the email send

    res.status(200).json({
      success: true,
      data: {
        message: `Export will be sent to ${email}`,
        portfolioName: portfolio.name,
        exportType,
        estimatedDelivery: 'Within 5 minutes'
      }
    });
  } catch (error) {
    console.error('Send export by email error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending export by email'
    });
  }
};

/**
 * GET /api/export/stats
 * Get export statistics
 */
export const getExportStatistics = async (req, res) => {
  try {
    const userId = req.user.userId;

    // In a real implementation, this would query export statistics
    res.status(200).json({
      success: true,
      data: {
        userId,
        totalExports: 0,
        csvExports: 0,
        pdfExports: 0,
        lastExport: null,
        message: 'Export statistics will be available after first export'
      }
    });
  } catch (error) {
    console.error('Get export statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting export statistics'
    });
  }
};
