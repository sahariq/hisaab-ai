import { v4 as uuidv4 } from 'uuid';
import PDFDocument from 'pdfkit';
import pool from '../config/database.js';
import redisClient from '../config/redis.js';

/**
 * Generate export token with 15-minute expiration
 */
export const generateExportToken = (userId, portfolioId, exportType) => {
  const token = uuidv4();
  const expiresAt = Date.now() + (15 * 60 * 1000); // 15 minutes
  
  // Store token in Redis with 15-minute TTL
  const tokenData = {
    userId,
    portfolioId,
    exportType,
    expiresAt
  };
  
  // In a real implementation, we'd store this in Redis
  // For now, we'll simulate token storage
  console.log(`Generated export token: ${token}`, tokenData);
  
  return token;
};

/**
 * Validate export token
 */
export const validateExportToken = async (token) => {
  try {
    // In a real implementation, we'd check Redis
    // For now, simulate validation
    console.log(`Validating token: ${token}`);
    
    // Mock token data for demo
    // In production, this would come from Redis
    const mockTokenData = {
      userId: 1,
      portfolioId: 1,
      exportType: 'csv',
      expiresAt: Date.now() + (10 * 60 * 1000) // 10 minutes from now
    };
    
    // Check if token is expired
    if (mockTokenData.expiresAt < Date.now()) {
      return null;
    }
    
    return mockTokenData;
  } catch (error) {
    console.error('Token validation error:', error);
    return null;
  }
};

/**
 * Generate portfolio CSV data
 */
export const generatePortfolioCSV = async (userId, portfolioId) => {
  try {
    // Get portfolio data
    const portfolioResult = await pool.query(`
      SELECT 
        p.id, p.name, p.total_value, p.total_invested, p.total_gain, 
        p.gain_percentage, p.halal_ratio,
        u.email, u.full_name
      FROM portfolios p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = $1 AND p.user_id = $2 AND p.is_deleted = false
    `, [portfolioId, userId]);

    if (portfolioResult.rows.length === 0) {
      throw new Error('Portfolio not found');
    }

    const portfolio = portfolioResult.rows[0];

    // Get holdings data
    const holdingsResult = await pool.query(`
      SELECT 
        h.id, h.symbol, h.shares, h.avg_cost, h.current_price,
        h.total_cost, h.current_value, h.pnl, h.pnl_percentage,
        h.sector, h.shariah_status, h.compliance_score,
        md.last_price, md.change_percentage, md.volume,
        sc.business_status, sc.financial_status, sc.overall_status
      FROM holdings h
      LEFT JOIN market_data md ON h.symbol = md.symbol
      LEFT JOIN shariah_checks sc ON h.symbol = sc.symbol
      WHERE h.portfolio_id = $1 AND h.is_deleted = false
      ORDER BY h.current_value DESC
    `, [portfolioId]);

    const holdings = holdingsResult.rows;

    // Generate CSV content
    const csvRows = [];
    
    // Portfolio Summary Section
    csvRows.push('PORTFOLIO SUMMARY');
    csvRows.push(`"Portfolio Name","${portfolio.name}"`);
    csvRows.push(`"User","${portfolio.full_name} (${portfolio.email})"`);
    csvRows.push(`"Total Value","${parseFloat(portfolio.total_value).toFixed(2)}"`);
    csvRows.push(`"Total Invested","${parseFloat(portfolio.total_invested).toFixed(2)}"`);
    csvRows.push(`"Total Gain/Loss","${parseFloat(portfolio.total_gain).toFixed(2)}"`);
    csvRows.push(`"Gain Percentage","${parseFloat(portfolio.gain_percentage).toFixed(2)}%"`);
    csvRows.push(`"Halal Ratio","${parseFloat(portfolio.halal_ratio).toFixed(2)}%"`);
    csvRows.push('');
    
    // Holdings Section Header
    csvRows.push('HOLDINGS DETAILS');
    csvRows.push('"Symbol","Shares","Avg Cost","Current Price","Total Cost","Current Value","P&L","P&L %","Sector","Shariah Status","Compliance Score","Business Status","Financial Status","Overall Status"');
    
    // Holdings Data
    holdings.forEach(holding => {
      csvRows.push([
        `"${holding.symbol}"`,
        holding.shares,
        parseFloat(holding.avg_cost).toFixed(2),
        parseFloat(holding.current_price).toFixed(2),
        parseFloat(holding.total_cost).toFixed(2),
        parseFloat(holding.current_value).toFixed(2),
        parseFloat(holding.pnl).toFixed(2),
        parseFloat(holding.pnl_percentage).toFixed(2),
        `"${holding.sector || 'N/A'}"`,
        `"${holding.shariah_status || 'N/A'}"`,
        parseFloat(holding.compliance_score || 0).toFixed(2),
        `"${holding.business_status || 'N/A'}"`,
        `"${holding.financial_status || 'N/A'}"`,
        `"${holding.overall_status || 'N/A'}"`
      ].join(','));
    });
    
    // Sector Allocation Section
    csvRows.push('');
    csvRows.push('SECTOR ALLOCATION');
    
    const sectorResult = await pool.query(`
      SELECT 
        sector,
        COUNT(*) as holding_count,
        SUM(current_value) as total_value,
        AVG(pnl_percentage) as avg_pnl
      FROM holdings 
      WHERE portfolio_id = $1 AND is_deleted = false AND sector IS NOT NULL
      GROUP BY sector
      ORDER BY total_value DESC
    `, [portfolioId]);

    csvRows.push('"Sector","Holdings Count","Total Value","Average P&L %"');
    
    sectorResult.rows.forEach(sector => {
      csvRows.push([
        `"${sector.sector}"`,
        sector.holding_count,
        parseFloat(sector.total_value).toFixed(2),
        parseFloat(sector.avg_pnl || 0).toFixed(2)
      ].join(','));
    });

    // Generate CSV string
    const csvContent = csvRows.join('\n');
    const filename = `portfolio_${portfolio.name.replace(/\s+/g, '_')}_${Date.now()}.csv`;

    return {
      content: csvContent,
      filename,
      portfolioName: portfolio.name,
      holdingsCount: holdings.length,
      generatedAt: new Date().toISOString()
    };
  } catch (error) {
    console.error('Generate CSV error:', error);
    throw error;
  }
};

/**
 * Generate portfolio PDF report
 */
export const generatePortfolioPDF = async (userId, portfolioId) => {
  return new Promise(async (resolve, reject) => {
    try {
      // Get portfolio data
      const portfolioResult = await pool.query(`
        SELECT 
          p.id, p.name, p.total_value, p.total_invested, p.total_gain, 
          p.gain_percentage, p.halal_ratio, p.created_at,
          u.email, u.full_name
        FROM portfolios p
        JOIN users u ON p.user_id = u.id
        WHERE p.id = $1 AND p.user_id = $2 AND p.is_deleted = false
      `, [portfolioId, userId]);

      if (portfolioResult.rows.length === 0) {
        throw new Error('Portfolio not found');
      }

      const portfolio = portfolioResult.rows[0];

      // Get holdings data
      const holdingsResult = await pool.query(`
        SELECT 
          h.id, h.symbol, h.shares, h.avg_cost, h.current_price,
          h.total_cost, h.current_value, h.pnl, h.pnl_percentage,
          h.sector, h.shariah_status, h.compliance_score
        FROM holdings h
        WHERE h.portfolio_id = $1 AND h.is_deleted = false
        ORDER BY h.current_value DESC
        LIMIT 20
      `, [portfolioId]);

      const holdings = holdingsResult.rows;

      // Get sector allocation
      const sectorResult = await pool.query(`
        SELECT 
          sector,
          COUNT(*) as holding_count,
          SUM(current_value) as total_value,
          AVG(pnl_percentage) as avg_pnl
        FROM holdings 
        WHERE portfolio_id = $1 AND is_deleted = false AND sector IS NOT NULL
        GROUP BY sector
        ORDER BY total_value DESC
        LIMIT 10
      `, [portfolioId]);

      const sectors = sectorResult.rows;

      // Create PDF document
      const doc = new PDFDocument({
        margin: 50,
        size: 'A4',
        info: {
          Title: `Portfolio Report - ${portfolio.name}`,
          Author: 'HisaabAI',
          Subject: 'Portfolio Analysis Report',
          Keywords: 'portfolio,shariah,investment,report',
          CreationDate: new Date()
        }
      });

      const chunks = [];
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(chunks);
        const filename = `portfolio_report_${portfolio.name.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
        
        resolve({
          content: pdfBuffer,
          filename,
          portfolioName: portfolio.name,
          holdingsCount: holdings.length,
          generatedAt: new Date().toISOString()
        });
      });

      // Header
      doc.fontSize(20).text('HisaabAI Portfolio Report', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(14).text(portfolio.name, { align: 'center' });
      doc.moveDown(1);

      // Portfolio Summary Section
      doc.fontSize(16).text('Portfolio Summary', { underline: true });
      doc.moveDown(0.5);
      
      const summaryY = doc.y;
      doc.fontSize(12);
      
      // Left column
      doc.text(`Investor: ${portfolio.full_name}`, 50, summaryY);
      doc.text(`Email: ${portfolio.email}`, 50, doc.y + 5);
      doc.text(`Created: ${new Date(portfolio.created_at).toLocaleDateString()}`, 50, doc.y + 5);
      
      // Right column
      doc.text(`Total Value: Rs ${parseFloat(portfolio.total_value).toFixed(2)}`, 300, summaryY);
      doc.text(`Total Invested: Rs ${parseFloat(portfolio.total_invested).toFixed(2)}`, 300, doc.y + 5);
      doc.text(`Total Gain/Loss: Rs ${parseFloat(portfolio.total_gain).toFixed(2)}`, 300, doc.y + 5);
      doc.text(`Gain Percentage: ${parseFloat(portfolio.gain_percentage).toFixed(2)}%`, 300, doc.y + 5);
      doc.text(`Halal Ratio: ${parseFloat(portfolio.halal_ratio).toFixed(2)}%`, 300, doc.y + 5);
      
      doc.moveDown(2);

      // Holdings Table
      doc.fontSize(16).text('Top Holdings', { underline: true });
      doc.moveDown(0.5);
      
      // Table header
      const tableTop = doc.y;
      const col1 = 50;
      const col2 = 120;
      const col3 = 180;
      const col4 = 240;
      const col5 = 300;
      const col6 = 360;
      const col7 = 420;
      
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('Symbol', col1, tableTop);
      doc.text('Shares', col2, tableTop);
      doc.text('Avg Cost', col3, tableTop);
      doc.text('Current', col4, tableTop);
      doc.text('Value', col5, tableTop);
      doc.text('P&L', col6, tableTop);
      doc.text('Status', col7, tableTop);
      
      doc.moveDown(0.3);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(0.2);
      
      // Table rows
      doc.font('Helvetica');
      holdings.forEach((holding, index) => {
        const y = doc.y;
        
        // Color code based on P&L
        if (holding.pnl > 0) {
          doc.fillColor('green');
        } else if (holding.pnl < 0) {
          doc.fillColor('red');
        } else {
          doc.fillColor('black');
        }
        
        doc.text(holding.symbol, col1, y);
        doc.text(holding.shares.toString(), col2, y);
        doc.text(parseFloat(holding.avg_cost).toFixed(2), col3, y);
        doc.text(parseFloat(holding.current_price).toFixed(2), col4, y);
        doc.text(parseFloat(holding.current_value).toFixed(2), col5, y);
        doc.text(parseFloat(holding.pnl).toFixed(2), col6, y);
        
        // Color code based on Shariah status
        if (holding.shariah_status === 'HALAL') {
          doc.fillColor('green');
        } else if (holding.shariah_status === 'HARAM') {
          doc.fillColor('red');
        } else {
          doc.fillColor('orange');
        }
        
        doc.text(holding.shariah_status || 'N/A', col7, y);
        doc.fillColor('black');
        
        doc.moveDown(0.3);
        
        // Add separator line after every 5 rows
        if ((index + 1) % 5 === 0 && index < holdings.length - 1) {
          doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
          doc.moveDown(0.2);
        }
      });
      
      doc.moveDown(1);

      // Sector Allocation
      if (sectors.length > 0) {
        doc.fontSize(16).text('Sector Allocation', { underline: true });
        doc.moveDown(0.5);
        
        sectors.forEach(sector => {
          const percentage = (sector.total_value / portfolio.total_value) * 100;
          doc.fontSize(12);
          doc.text(`${sector.sector}: ${percentage.toFixed(1)}% (Rs ${parseFloat(sector.total_value).toFixed(2)})`);
          doc.moveDown(0.3);
        });
        
        doc.moveDown(1);
      }

      // Compliance Summary
      doc.fontSize(16).text('Shariah Compliance Summary', { underline: true });
      doc.moveDown(0.5);
      
      const halalCount = holdings.filter(h => h.shariah_status === 'HALAL').length;
      const doubtfulCount = holdings.filter(h => h.shariah_status === 'DOUBTFUL').length;
      const haramCount = holdings.filter(h => h.shariah_status === 'HARAM').length;
      
      doc.fontSize(12);
      doc.text(`Halal Holdings: ${halalCount} (${holdings.length > 0 ? ((halalCount / holdings.length) * 100).toFixed(1) : 0}%)`);
      doc.text(`Doubtful Holdings: ${doubtfulCount} (${holdings.length > 0 ? ((doubtfulCount / holdings.length) * 100).toFixed(1) : 0}%)`);
      doc.text(`Haram Holdings: ${haramCount} (${holdings.length > 0 ? ((haramCount / holdings.length) * 100).toFixed(1) : 0}%)`);
      doc.moveDown(1);

      // Footer
      doc.fontSize(10).fillColor('gray');
      doc.text(`Report generated on: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.text('HisaabAI - Islamic Investment Portfolio Management', { align: 'center' });
      doc.text('This report is for informational purposes only.', { align: 'center' });

      // Finalize PDF
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};