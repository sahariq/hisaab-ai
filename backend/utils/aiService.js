import axios from 'axios';
import pool from '../config/database.js';
import { calculatePortfolioPurification, getCharityRecommendations } from './purificationCalculator.js';
import { getFromCache, setInCache } from '../config/redis.js';
import dotenv from 'dotenv';

dotenv.config();

// Context types for AI responses
const CONTEXT_TYPES = {
  STOCK_ANALYSIS: 'stock_analysis',
  PORTFOLIO_COMPLIANCE: 'portfolio_compliance',
  PURIFICATION_CALCULATION: 'purification_calculation',
  MARKET_INSIGHT: 'market_insight',
  GENERAL_QUERY: 'general_query',
  PORTFOLIO_ANALYSIS: 'portfolio_analysis',
  INVESTMENT_ADVICE: 'investment_advice',
  RISK_ASSESSMENT: 'risk_assessment'
};

// PSX Stock Database for context
const PSX_STOCKS = {
  'MARI': { name: 'Mari Petroleum', sector: 'Energy', status: 'Halal' },
  'ENGRO': { name: 'Engro Corporation', sector: 'Fertilizer', status: 'Halal' },
  'LUCK': { name: 'Lucky Cement', sector: 'Cement', status: 'Halal' },
  'OGDC': { name: 'Oil & Gas Dev Co', sector: 'Energy', status: 'Halal' },
  'FFC': { name: 'Fauji Fertilizer', sector: 'Fertilizer', status: 'Halal' },
  'HBL': { name: 'Habib Bank', sector: 'Banking', status: 'Doubtful' },
  'MCB': { name: 'MCB Bank', sector: 'Banking', status: 'Doubtful' },
  'PPL': { name: 'Pakistan Petroleum', sector: 'Energy', status: 'Halal' },
  'DGKC': { name: 'Dewan Ghazi Khan', sector: 'Cement', status: 'Halal' },
  'CHCC': { name: 'Cherat Cement', sector: 'Cement', status: 'Halal' },
  'BAHL': { name: 'Bank Al Habib', sector: 'Banking', status: 'Doubtful' },
  'UBL': { name: 'United Bank', sector: 'Banking', status: 'Doubtful' },
  'HUMNL': { name: 'Hum Network', sector: 'Media', status: 'Halal' },
  'NESTLE': { name: 'Nestle Pakistan', sector: 'Food', status: 'Halal' },
  'KOHAT': { name: 'Kohat Cement', sector: 'Cement', status: 'Halal' },
  'ATRL': { name: 'Attock Refinery', sector: 'Energy', status: 'Halal' },
  'PSO': { name: 'Pakistan State Oil', sector: 'Energy', status: 'Halal' },
  'NBP': { name: 'National Bank', sector: 'Banking', status: 'Doubtful' },
  'EFERT': { name: 'Engro Fertilizer', sector: 'Fertilizer', status: 'Halal' },
  'FATIMA': { name: 'Fatima Fertilizer', sector: 'Fertilizer', status: 'Halal' }
};

/**
 * Detect context type from user message
 */
export const detectContextType = (message) => {
  const lowerMessage = message.toLowerCase();

  // A named ticker ("Is ENGRO halal?") always means stock analysis.
  if (extractSymbol(message)) {
    return CONTEXT_TYPES.STOCK_ANALYSIS;
  }

  // Portfolio compliance detection
  const complianceKeywords = ['compliance', 'shariah', 'halal', 'haram', 'islamic', 'religious', 'permissible'];
  if (complianceKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return CONTEXT_TYPES.PORTFOLIO_COMPLIANCE;
  }

  // Purification detection
  const purificationKeywords = ['purification', 'donation', 'zakat', 'charity', 'donate', 'impure', 'cleanse'];
  if (purificationKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return CONTEXT_TYPES.PURIFICATION_CALCULATION;
  }

  // Market insight detection
  const marketKeywords = ['market', 'trend', 'kse', 'index', 'sector', 'industry', 'outlook', 'forecast'];
  if (marketKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return CONTEXT_TYPES.MARKET_INSIGHT;
  }

  // Portfolio analysis detection
  const portfolioKeywords = ['portfolio', 'holdings', 'diversification', 'allocation', 'balance', 'rebalance'];
  if (portfolioKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return CONTEXT_TYPES.PORTFOLIO_ANALYSIS;
  }

  // Investment advice detection
  const adviceKeywords = ['advice', 'recommend', 'suggest', 'should i', 'what to buy', 'investment'];
  if (adviceKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return CONTEXT_TYPES.INVESTMENT_ADVICE;
  }

  // Generic stock words only after portfolio intents, so "analyze my portfolio" isn't a stock lookup.
  const stockKeywords = ['analyze', 'stock', 'price', 'share', 'equity', 'symbol', 'ticker'];
  if (stockKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return CONTEXT_TYPES.STOCK_ANALYSIS;
  }

  // Risk assessment detection
  const riskKeywords = ['risk', 'volatility', 'safe', 'dangerous', 'stability', 'uncertainty'];
  if (riskKeywords.some(keyword => lowerMessage.includes(keyword))) {
    return CONTEXT_TYPES.RISK_ASSESSMENT;
  }

  return CONTEXT_TYPES.GENERAL_QUERY;
};

/**
 * Extract stock symbol from message
 */
export const extractSymbol = (message) => {
  const symbols = Object.keys(PSX_STOCKS);
  // Whole words only: "MARI" must not match inside "SUMMARIZE".
  const words = new Set(message.toUpperCase().match(/[A-Z0-9]+/g) || []);
  return symbols.find((symbol) => words.has(symbol)) || null;
};

/**
 * Get comprehensive stock analysis context
 */
export const getStockAnalysisContext = async (symbol) => {
  try {
    // Check cache first
    const cacheKey = `stock_analysis:${symbol}`;
    const cached = await getFromCache(cacheKey);
    if (cached) return cached;

    // Get stock info
    const stockInfo = PSX_STOCKS[symbol.toUpperCase()];
    if (!stockInfo) {
      return null;
    }

    // Get latest price from market_data
    const priceResult = await pool.query(
      `SELECT price, change_percentage, volume, market_cap, pe_ratio, dividend_yield
       FROM market_data 
       WHERE symbol = $1 
       ORDER BY last_updated DESC 
       LIMIT 1`,
      [symbol.toUpperCase()]
    );

    const priceData = priceResult.rows[0] || {
      price: 'N/A',
      change_percentage: 0,
      volume: 0,
      market_cap: 0,
      pe_ratio: 0,
      dividend_yield: 0
    };

    // Get shariah check info
    const shariahResult = await pool.query(
      `SELECT status, compliance_score, debt_ratio, noncompliant_income_ratio,
              noncompliant_investments_ratio, illiquid_assets_ratio, purification_amount, purification_percentage,
              kmi_30_eligible, last_checked, next_review_date
       FROM shariah_checks 
       WHERE symbol = $1`,
      [symbol.toUpperCase()]
    );

    const shariahData = shariahResult.rows[0] || {
      status: 'Unknown',
      compliance_score: 0,
      debt_ratio: 0,
      noncompliant_income_ratio: 0,
      noncompliant_investments_ratio: 0,
      illiquid_assets_ratio: 0,
      purification_amount: 0,
      purification_percentage: 0,
      kmi_30_eligible: false,
      last_checked: new Date(),
      next_review_date: null
    };

    // Get historical performance (last 30 days)
    const historyResult = await pool.query(
      `SELECT price, change_percentage, last_updated
       FROM market_data 
       WHERE symbol = $1 
       ORDER BY last_updated DESC 
       LIMIT 30`,
      [symbol.toUpperCase()]
    );

    const historicalData = historyResult.rows.map(row => ({
      price: row.price,
      change: row.change_percentage,
      date: row.last_updated
    }));

    // Calculate performance metrics
    const priceChange30d = historicalData.length > 0 
      ? ((historicalData[0].price - historicalData[historicalData.length - 1].price) / historicalData[historicalData.length - 1].price) * 100
      : 0;

    // Get sector peers
    const sectorPeersResult = await pool.query(
      `SELECT symbol, company_name, status, compliance_score
       FROM shariah_checks 
       WHERE sector = $1 AND symbol != $2
       ORDER BY compliance_score DESC
       LIMIT 5`,
      [stockInfo.sector, symbol.toUpperCase()]
    );

    const sectorPeers = sectorPeersResult.rows;

    const context = {
      symbol: symbol.toUpperCase(),
      company: stockInfo.name,
      sector: stockInfo.sector,
      currentPrice: priceData.price,
      priceChange: priceData.change_percentage,
      volume: priceData.volume,
      marketCap: priceData.market_cap,
      peRatio: priceData.pe_ratio,
      dividendYield: priceData.dividend_yield,
      shariahStatus: shariahData.status,
      complianceScore: shariahData.compliance_score,
      debtRatio: shariahData.debt_ratio,
      nonCompliantIncomeRatio: shariahData.noncompliant_income_ratio,
      nonCompliantInvestmentsRatio: shariahData.noncompliant_investments_ratio,
      illiquidAssetsRatio: shariahData.illiquid_assets_ratio,
      purificationAmount: shariahData.purification_amount,
      purificationPercentage: shariahData.purification_percentage,
      kmi30Eligible: shariahData.kmi_30_eligible,
      lastChecked: shariahData.last_checked,
      nextReviewDate: shariahData.next_review_date,
      performance: {
        currentChange: priceData.change_percentage,
        change30d: priceChange30d,
        volatility: calculateVolatility(historicalData),
        historicalData: historicalData.slice(0, 10) // Last 10 days
      },
      sectorAnalysis: {
        sector: stockInfo.sector,
        peerCount: sectorPeers.length,
        topPeers: sectorPeers.slice(0, 3),
        avgComplianceScore: sectorPeers.length > 0 
          ? sectorPeers.reduce((sum, p) => sum + p.compliance_score, 0) / sectorPeers.length
          : 0
      },
      recommendations: {
        suitability: shariahData.status === 'Halal' ? 'Recommended' : 'Not Recommended',
        riskLevel: calculateRiskLevel(priceData.pe_ratio, shariahData.debt_ratio),
        action: shariahData.status === 'Halal' ? 'Consider for investment' : 'Avoid or review carefully'
      }
    };

    // Cache for 10 minutes
    await setInCache(cacheKey, context, 600);

    return context;
  } catch (error) {
    console.error('Error getting stock analysis context:', error);
    return null;
  }
};

/**
 * Calculate stock volatility from historical data
 */
const calculateVolatility = (historicalData) => {
  if (historicalData.length < 2) return 0;
  
  const changes = historicalData.map(d => d.change || 0);
  const mean = changes.reduce((sum, change) => sum + change, 0) / changes.length;
  const variance = changes.reduce((sum, change) => sum + Math.pow(change - mean, 2), 0) / changes.length;
  
  return Math.sqrt(variance);
};

/**
 * Calculate risk level based on P/E ratio and debt ratio
 */
const calculateRiskLevel = (peRatio, debtRatio) => {
  if (peRatio > 25 || debtRatio > 0.3) return 'High';
  if (peRatio > 15 || debtRatio > 0.2) return 'Medium';
  return 'Low';
};

/**
 * Get portfolio analysis context
 */
export const getPortfolioAnalysisContext = async (userId, portfolioId) => {
  try {
    // Get portfolio with holdings
    const portfolioResult = await pool.query(
      `SELECT p.id, p.name, p.total_value, p.halal_ratio, p.total_invested, p.total_gain, p.gain_percentage
       FROM portfolios p
       WHERE p.id = $1 AND p.user_id = $2 AND p.is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return null;
    }

    const portfolio = portfolioResult.rows[0];

    // Get holdings with detailed info
    const holdingsResult = await pool.query(
      `SELECT h.symbol, h.company_name, h.sector, h.shares, h.avg_cost, h.current_price,
              h.current_value, h.gain_loss AS pnl, h.gain_loss_percentage AS pnl_percentage, h.shariah_status, h.compliance_score,
              sc.debt_ratio, sc.noncompliant_income_ratio, sc.purification_amount
       FROM holdings h
       LEFT JOIN shariah_checks sc ON h.symbol = sc.symbol
       WHERE h.portfolio_id = $1 AND h.is_deleted = false
       ORDER BY h.current_value DESC`,
      [portfolioId]
    );

    const holdings = holdingsResult.rows;

    // Calculate sector allocation
    const sectorAllocation = {};
    holdings.forEach(holding => {
      const sector = holding.sector || 'Unknown';
      if (!sectorAllocation[sector]) {
        sectorAllocation[sector] = {
          value: 0,
          holdings: 0,
          complianceScore: 0
        };
      }
      sectorAllocation[sector].value += parseFloat(holding.current_value || 0);
      sectorAllocation[sector].holdings += 1;
      sectorAllocation[sector].complianceScore += parseFloat(holding.compliance_score || 0);
    });

    // Calculate risk metrics
    const totalValue = parseFloat(portfolio.total_value || 0);
    const topHoldingValue = holdings.length > 0 ? parseFloat(holdings[0].current_value || 0) : 0;
    const concentrationRisk = totalValue > 0 ? (topHoldingValue / totalValue) * 100 : 0;

    // Calculate purification requirements
    const totalPurification = holdings.reduce((sum, h) => 
      sum + parseFloat(h.purification_amount || 0), 0);

    const context = {
      portfolioId: portfolio.id,
      portfolioName: portfolio.name,
      totalValue: portfolio.total_value,
      totalInvested: portfolio.total_invested,
      totalGain: portfolio.total_gain,
      gainPercentage: portfolio.gain_percentage,
      halalRatio: portfolio.halal_ratio,
      holdingsCount: holdings.length,
      sectorAllocation: Object.entries(sectorAllocation).map(([sector, data]) => ({
        sector,
        percentage: totalValue > 0 ? (data.value / totalValue) * 100 : 0,
        value: data.value,
        holdings: data.holdings,
        avgComplianceScore: data.holdings > 0 ? data.complianceScore / data.holdings : 0
      })),
      riskMetrics: {
        concentrationRisk: concentrationRisk,
        diversificationScore: calculateDiversificationScore(sectorAllocation),
        shariahComplianceScore: portfolio.halal_ratio,
        purificationRequired: totalPurification
      },
      topHoldings: holdings.slice(0, 5).map(h => ({
        symbol: h.symbol,
        name: h.company_name,
        value: h.current_value,
        percentage: totalValue > 0 ? (parseFloat(h.current_value) / totalValue) * 100 : 0,
        pnl: h.pnl,
        pnlPercentage: h.pnl_percentage,
        shariahStatus: h.shariah_status,
        complianceScore: h.compliance_score
      })),
      complianceBreakdown: {
        halalCount: holdings.filter(h => h.shariah_status === 'Halal').length,
        doubtfulCount: holdings.filter(h => h.shariah_status === 'Doubtful').length,
        haramCount: holdings.filter(h => h.shariah_status === 'Haram').length,
        unknownCount: holdings.filter(h => !h.shariah_status || h.shariah_status === 'Unknown').length
      },
      recommendations: {
        needsRebalancing: concentrationRisk > 30,
        needsPurification: totalPurification > 1000,
        complianceImprovement: portfolio.halal_ratio < 90,
        suggestedActions: generatePortfolioActions(portfolio, holdings, sectorAllocation)
      }
    };

    return context;
  } catch (error) {
    console.error('Error getting portfolio analysis context:', error);
    return null;
  }
};

/**
 * Calculate diversification score
 */
const calculateDiversificationScore = (sectorAllocation) => {
  const sectors = Object.keys(sectorAllocation);
  if (sectors.length === 0) return 0;
  
  const totalValue = Object.values(sectorAllocation).reduce((sum, data) => sum + data.value, 0);
  if (totalValue === 0) return 0;
  
  // Calculate Herfindahl-Hirschman Index (HHI)
  let hhi = 0;
  sectors.forEach(sector => {
    const share = sectorAllocation[sector].value / totalValue;
    hhi += share * share;
  });
  
  // Convert HHI to diversification score (0-100)
  const diversificationScore = Math.max(0, 100 - (hhi * 100));
  return diversificationScore;
};

/**
 * Generate portfolio action recommendations
 */
const generatePortfolioActions = (portfolio, holdings, sectorAllocation) => {
  const actions = [];
  const totalValue = parseFloat(portfolio.total_value || 0);
  
  // Check concentration risk
  const topHolding = holdings[0];
  if (topHolding && totalValue > 0) {
    const topHoldingPercentage = (parseFloat(topHolding.current_value) / totalValue) * 100;
    if (topHoldingPercentage > 30) {
      actions.push(`Reduce concentration in ${topHolding.symbol} (currently ${topHoldingPercentage.toFixed(1)}% of portfolio)`);
    }
  }
  
  // Check sector diversification
  const sectors = Object.keys(sectorAllocation);
  if (sectors.length < 3) {
    actions.push('Increase sector diversification (currently invested in only ' + sectors.length + ' sectors)');
  }
  
  // Check Shariah compliance
  if (portfolio.halal_ratio < 90) {
    actions.push(`Improve Shariah compliance (currently ${portfolio.halal_ratio.toFixed(1)}% Halal)`);
  }
  
  // Check purification needs
  const totalPurification = holdings.reduce((sum, h) => sum + parseFloat(h.purification_amount || 0), 0);
  if (totalPurification > 1000) {
    actions.push(`Address purification requirements (Rs ${totalPurification.toFixed(2)} needed)`);
  }
  
  return actions.length > 0 ? actions : ['Portfolio is well-balanced. Consider regular monitoring.'];
};

/**
 * Get portfolio compliance context
 */
export const getPortfolioComplianceContext = async (userId, portfolioId) => {
  try {
    // Get portfolio with holdings
    const portfolioResult = await pool.query(
      `SELECT p.id, p.name, p.total_value, p.halal_ratio, p.total_invested
       FROM portfolios p
       WHERE p.id = $1 AND p.user_id = $2 AND p.is_deleted = false`,
      [portfolioId, userId]
    );

    if (portfolioResult.rows.length === 0) {
      return null;
    }

    const portfolio = portfolioResult.rows[0];

    // Get holdings breakdown
    const holdingsResult = await pool.query(
      `SELECT symbol, shariah_status, current_value, compliance_score
       FROM holdings
       WHERE portfolio_id = $1 AND is_deleted = false`,
      [portfolioId]
    );

    const holdings = holdingsResult.rows;
    const halalCount = holdings.filter(h => h.shariah_status === 'Halal').length;
    const doubtfulCount = holdings.filter(h => h.shariah_status === 'Doubtful').length;
    const haramCount = holdings.filter(h => h.shariah_status === 'Haram').length;

    return {
      portfolioId: portfolio.id,
      portfolioName: portfolio.name,
      totalValue: portfolio.total_value,
      totalInvested: portfolio.total_invested,
      halalRatio: portfolio.halal_ratio,
      holdingsCount: holdings.length,
      halalCount,
      doubtfulCount,
      haramCount,
      holdings: holdings.map(h => ({
        symbol: h.symbol,
        status: h.shariah_status,
        value: h.current_value,
        complianceScore: h.compliance_score
      }))
    };
  } catch (error) {
    console.error('Error getting portfolio compliance context:', error);
    return null;
  }
};

/**
 * Get purification calculation context
 */
export const getPurificationContext = async (userId, portfolioId) => {
  try {
    // Only the owner may see a portfolio's purification figures.
    const owned = await pool.query(
      'SELECT id, name FROM portfolios WHERE id = $1 AND user_id = $2 AND is_deleted = false',
      [portfolioId, userId]
    );
    if (owned.rows.length === 0) return null;

    // Same calculation the Shariah page uses, so chat and UI always agree.
    const purification = await calculatePortfolioPurification(portfolioId);
    const charities = await getCharityRecommendations();

    return {
      portfolioId,
      portfolioName: owned.rows[0].name,
      year: purification.year,
      totalPurificationNeeded: purification.totalPurification,
      breakdown: purification.breakdown.filter((b) => b.purificationAmount > 0),
      isPurified: purification.isPurified,
      charities: charities.map((c) => c.name)
    };
  } catch (error) {
    console.error('Error getting purification context:', error);
    return null;
  }
};

/**
 * Generate AI response based on context
 */
export const generateAIResponse = async (message, contextType, context, conversationHistory = []) => {
  try {
    // Use OpenAI API if configured, otherwise use simulated responses
    const apiKey = process.env.OPENAI_API_KEY;

    if (apiKey) {
      return await generateOpenAIResponse(message, contextType, context, conversationHistory);
    } else {
      return generateSimulatedResponse(message, contextType, context, conversationHistory);
    }
  } catch (error) {
    console.error('Error generating AI response:', error);
    return {
      success: false,
      message: 'Error generating response',
      error: error.message
    };
  }
};

/**
 * Get market insight context
 */
export const getMarketInsightContext = async () => {
  try {
    // Check cache first
    const cacheKey = 'market_insight:latest';
    const cached = await getFromCache(cacheKey);
    if (cached) return cached;

    // Get market data for top stocks
    // market_data keeps one row per update; use each symbol's latest quote.
    const marketResult = await pool.query(`
      SELECT * FROM (
        SELECT DISTINCT ON (md.symbol) md.symbol, md.price, md.change_percentage, md.volume, sc.sector, sc.status
        FROM market_data md
        JOIN shariah_checks sc ON md.symbol = sc.symbol
        WHERE md.last_updated >= NOW() - INTERVAL '1 hour'
        ORDER BY md.symbol, md.last_updated DESC
      ) latest
      ORDER BY volume DESC
      LIMIT 20
    `);

    const stocks = marketResult.rows;

    // Group by sector
    const sectorPerformance = {};
    stocks.forEach(stock => {
      const sector = stock.sector || 'Unknown';
      if (!sectorPerformance[sector]) {
        sectorPerformance[sector] = {
          stocks: 0,
          totalChange: 0,
          halalCount: 0,
          totalVolume: 0
        };
      }
      sectorPerformance[sector].stocks += 1;
      sectorPerformance[sector].totalChange += parseFloat(stock.change_percentage || 0);
      sectorPerformance[sector].totalVolume += parseFloat(stock.volume || 0);
      if (stock.status === 'Halal') {
        sectorPerformance[sector].halalCount += 1;
      }
    });

    // Calculate sector averages
    const sectorAnalysis = Object.entries(sectorPerformance).map(([sector, data]) => ({
      sector,
      avgChange: data.stocks > 0 ? data.totalChange / data.stocks : 0,
      stockCount: data.stocks,
      halalRatio: data.stocks > 0 ? (data.halalCount / data.stocks) * 100 : 0,
      volume: data.totalVolume
    })).sort((a, b) => b.avgChange - a.avgChange);

    // Get top gainers and losers
    const topGainers = stocks
      .filter(s => s.change_percentage > 0)
      .sort((a, b) => b.change_percentage - a.change_percentage)
      .slice(0, 5)
      .map(s => ({
        symbol: s.symbol,
        change: s.change_percentage,
        price: s.price,
        status: s.status
      }));

    const topLosers = stocks
      .filter(s => s.change_percentage < 0)
      .sort((a, b) => a.change_percentage - b.change_percentage)
      .slice(0, 5)
      .map(s => ({
        symbol: s.symbol,
        change: s.change_percentage,
        price: s.price,
        status: s.status
      }));

    const context = {
      timestamp: new Date().toISOString(),
      totalStocksAnalyzed: stocks.length,
      marketSentiment: calculateMarketSentiment(stocks),
      sectorAnalysis,
      topGainers,
      topLosers,
      shariahOpportunities: stocks
        .filter(s => s.status === 'Halal' && s.change_percentage > 0)
        .slice(0, 5)
        .map(s => ({
          symbol: s.symbol,
          change: s.change_percentage,
          sector: s.sector
        })),
      recommendations: {
        bullishSectors: sectorAnalysis.filter(s => s.avgChange > 1).slice(0, 3),
        cautiousSectors: sectorAnalysis.filter(s => s.avgChange < -1).slice(0, 3),
        bestShariahOpportunities: stocks
          .filter(s => s.status === 'Halal' && s.change_percentage > 0.5)
          .slice(0, 3)
          .map(s => s.symbol)
      }
    };

    // Cache for 15 minutes
    await setInCache(cacheKey, context, 900);

    return context;
  } catch (error) {
    console.error('Error getting market insight context:', error);
    return null;
  }
};

/**
 * Calculate market sentiment
 */
const calculateMarketSentiment = (stocks) => {
  if (stocks.length === 0) return 'Neutral';
  
  const gainers = stocks.filter(s => s.change_percentage > 0).length;
  const losers = stocks.filter(s => s.change_percentage < 0).length;
  
  const gainerRatio = gainers / stocks.length;
  const loserRatio = losers / stocks.length;
  
  if (gainerRatio > 0.6) return 'Very Bullish';
  if (gainerRatio > 0.4) return 'Bullish';
  if (loserRatio > 0.6) return 'Very Bearish';
  if (loserRatio > 0.4) return 'Bearish';
  return 'Neutral';
};

/**
 * Generate response using OpenAI API
 */
export const generateOpenAIResponse = async (message, contextType, context, conversationHistory) => {
  try {
    const systemPrompt = buildSystemPrompt(contextType, context);

    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.message
      })),
      { role: 'user', content: message }
    ];

    // Any OpenAI-compatible provider works (OpenAI, Groq, Gemini, OpenRouter...): set OPENAI_BASE_URL.
    // Only widely supported parameters are sent so every provider accepts the request.
    const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const response = await axios.post(
      `${baseUrl}/chat/completions`,
      {
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages,
        temperature: 0.7,
        max_tokens: 800
      },
      {
        timeout: 30_000,
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const aiMessage = response.data.choices[0].message.content;
    const usage = response.data.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };

    // Track token usage
    await trackTokenUsage(usage);

    return {
      success: true,
      message: aiMessage,
      contextType,
      context,
      source: 'llm',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      usage: {
        promptTokens: usage.prompt_tokens,
        completionTokens: usage.completion_tokens,
        totalTokens: usage.total_tokens,
        estimatedCost: calculateCost(usage)
      }
    };
  } catch (error) {
    // Log the provider's reason (status + message) without dumping the request, which carries the key.
    console.error('LLM request failed, using rule-based answer:', error.response?.status, error.response?.data?.error?.message || error.message);
    return generateSimulatedResponse(message, contextType, context, conversationHistory);
  }
};

/**
 * Track token usage in database
 */
export const trackTokenUsage = async (usage) => {
  try {
    await pool.query(`
      INSERT INTO ai_token_usage (
        prompt_tokens, completion_tokens, total_tokens, estimated_cost, created_at
      ) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
    `, [
      usage.prompt_tokens,
      usage.completion_tokens,
      usage.total_tokens,
      calculateCost(usage)
    ]);
  } catch (error) {
    console.error('Error tracking token usage:', error);
  }
};

/**
 * Calculate estimated cost based on token usage
 */
export const calculateCost = (usage) => {
  // GPT-3.5 Turbo pricing: $0.50 per 1M tokens input, $1.50 per 1M tokens output
  const inputCostPerToken = 0.50 / 1000000;
  const outputCostPerToken = 1.50 / 1000000;
  
  const inputCost = usage.prompt_tokens * inputCostPerToken;
  const outputCost = usage.completion_tokens * outputCostPerToken;
  
  return inputCost + outputCost;
};

/**
 * Get token usage statistics
 */
export const getTokenUsageStats = async (period = 'day') => {
  try {
    let interval = '1 day';
    switch (period) {
      case 'hour': interval = '1 hour'; break;
      case 'day': interval = '1 day'; break;
      case 'week': interval = '7 days'; break;
      case 'month': interval = '30 days'; break;
    }

    const result = await pool.query(`
      SELECT 
        COUNT(*) as request_count,
        SUM(prompt_tokens) as total_prompt_tokens,
        SUM(completion_tokens) as total_completion_tokens,
        SUM(total_tokens) as total_tokens,
        SUM(estimated_cost) as total_cost,
        AVG(prompt_tokens) as avg_prompt_tokens,
        AVG(completion_tokens) as avg_completion_tokens,
        AVG(total_tokens) as avg_total_tokens,
        MIN(created_at) as period_start,
        MAX(created_at) as period_end
      FROM ai_token_usage
      WHERE created_at >= NOW() - INTERVAL '${interval}'
    `);

    return result.rows[0];
  } catch (error) {
    console.error('Error getting token usage stats:', error);
    throw error;
  }
};

/**
 * Generate simulated AI response (for demo/testing)
 */
export const generateSimulatedResponse = (message, contextType, context, conversationHistory = []) => {
  let response;

  switch (contextType) {
    case CONTEXT_TYPES.STOCK_ANALYSIS:
      response = generateStockAnalysisResponse(message, context);
      break;

    case CONTEXT_TYPES.PORTFOLIO_COMPLIANCE:
      response = generateComplianceResponse(message, context);
      break;

    case CONTEXT_TYPES.PURIFICATION_CALCULATION:
      response = generatePurificationResponse(message, context);
      break;

    case CONTEXT_TYPES.MARKET_INSIGHT:
      response = generateMarketInsightResponse(message, context);
      break;

    case CONTEXT_TYPES.PORTFOLIO_ANALYSIS:
      response = generatePortfolioAnalysisResponse(message, context);
      break;

    case CONTEXT_TYPES.INVESTMENT_ADVICE:
      response = generateInvestmentAdviceResponse(message, context);
      break;

    case CONTEXT_TYPES.RISK_ASSESSMENT:
      response = generateRiskAssessmentResponse(message, context);
      break;

    default:
      response = generateGeneralResponse(message);
  }

  return {
    success: true,
    message: response,
    contextType,
    context,
    source: 'simulated'
  };
};

/**
 * Generate stock analysis response
 */
const generateStockAnalysisResponse = (message, context) => {
  if (!context) {
    return "I couldn't find information about that stock. Please check the symbol and try again.";
  }

  const { symbol, company, sector, currentPrice, priceChange, shariahStatus, complianceScore } = context;

  return `📊 **Stock Analysis: ${symbol}**

**Company:** ${company}
**Sector:** ${sector}
**Current Price:** PKR ${currentPrice}
**Price Change:** ${priceChange > 0 ? '📈' : '📉'} ${priceChange}%

**Shariah Compliance:**
- Status: ${shariahStatus}
- Compliance Score: ${complianceScore}/100

${shariahStatus === 'Halal' ? '✅ This stock is Shariah-compliant and suitable for Islamic portfolios.' : '⚠️ This stock may have compliance concerns. Consider reviewing before investing.'}

**Recommendation:** ${complianceScore >= 90 ? 'Highly recommended for Islamic investors' : 'Review compliance details before investing'}`;
};

/**
 * Generate portfolio compliance response
 */
const generateComplianceResponse = (message, context) => {
  if (!context) {
    return "I couldn't find your portfolio. Please check the portfolio ID and try again.";
  }

  const { portfolioName, halalRatio, holdingsCount, halalCount, doubtfulCount, haramCount } = context;

  return `📋 **Portfolio Compliance Report: ${portfolioName}**

**Overall Compliance:** ${halalRatio.toFixed(2)}% Halal

**Holdings Breakdown:**
- ✅ Halal: ${halalCount} holdings
- ⚠️ Doubtful: ${doubtfulCount} holdings
- ❌ Haram: ${haramCount} holdings
- **Total:** ${holdingsCount} holdings

**Compliance Status:**
${halalRatio >= 90 ? '✅ Excellent - Your portfolio is highly Shariah-compliant' : halalRatio >= 70 ? '⚠️ Good - Consider reviewing doubtful holdings' : '❌ Needs Review - Significant non-compliant holdings detected'}

**Next Steps:**
1. Review non-compliant holdings
2. Consider rebalancing to increase Halal ratio
3. Calculate purification for any impure income`;
};

/**
 * Generate purification response
 */
const generatePurificationResponse = (message, context) => {
  if (!context) {
    return "I couldn't calculate purification for your portfolio. Please try again.";
  }

  const { year, totalPurificationNeeded, breakdown, isPurified, charities } = context;
  const rs = (n) => `Rs ${Math.round(n).toLocaleString('en-PK')}`;

  if (totalPurificationNeeded <= 0) {
    return `💰 **Purification ${year}**

No impure dividend income recorded this year, so nothing needs to be purified.`;
  }

  const lines = breakdown.map((b) =>
    b.calculationMethod === 'full_purification'
      ? `- **${b.symbol}** (Haram): 100% of ${rs(b.dividendsReceived)} dividends = **${rs(b.purificationAmount)}**`
      : `- **${b.symbol}** (Doubtful): ${(b.nonCompliantIncomeRatio * 100).toFixed(1)}% of ${rs(b.dividendsReceived)} dividends = **${rs(b.purificationAmount)}**`
  );

  return `💰 **Purification ${year}**

**Total to purify:** ${rs(totalPurificationNeeded)}${isPurified ? ' (a purification is already recorded this year)' : ''}

**Breakdown:**
${lines.join('\n')}

**How it's calculated:** dividends from haram companies are purified in full; for doubtful companies, only the share matching their non-compliant income.

**Suggested charities:** ${charities.join(', ')}

Record the donation with its receipt on the Shariah Check page to keep a purification history.`;
};

/**
 * Generate market insight response
 */
const generateMarketInsightResponse = (message, context) => {
  if (!context || context.totalStocksAnalyzed === 0) {
    return "I don't have recent market data right now. Please try again in a few minutes.";
  }

  const fmt = (s) => `${s.symbol} (${s.change > 0 ? '+' : ''}${Number(s.change).toFixed(2)}%)${s.status ? ` · ${s.status}` : ''}`;
  const list = (items) => (items.length ? items.map((s, i) => `${i + 1}. ${fmt(s)}`).join('\n') : '- none');
  const sectors = context.sectorAnalysis
    .map((s) => `- ${s.sector}: ${s.avgChange > 0 ? '+' : ''}${s.avgChange.toFixed(2)}% avg, ${s.halalRatio.toFixed(0)}% of listed names halal`)
    .join('\n');
  const opportunities = context.shariahOpportunities.map(fmt).join(', ') || 'none rising today';

  return `📈 **Market Insights** (${context.totalStocksAnalyzed} stocks, sentiment: ${context.marketSentiment})

**Top Gainers:**
${list(context.topGainers.slice(0, 3))}

**Top Losers:**
${list(context.topLosers.slice(0, 3))}

**Sectors:**
${sectors}

**Halal stocks rising today:** ${opportunities}

This is market data, not investment advice.`;
};

/**
 * Generate portfolio analysis response
 */
const generatePortfolioAnalysisResponse = (message, context) => {
  if (!context) {
    return "I couldn't analyze your portfolio. Please check the portfolio ID and try again.";
  }

  const { portfolioName, totalValue, gainPercentage, halalRatio, holdingsCount, sectorAllocation, riskMetrics, recommendations } = context;

  return `📊 **Portfolio Analysis: ${portfolioName}**

**Portfolio Summary:**
- Total Value: Rs ${parseFloat(totalValue).toFixed(2)}
- Total Gain/Loss: ${parseFloat(gainPercentage).toFixed(2)}%
- Halal Ratio: ${parseFloat(halalRatio).toFixed(2)}%
- Holdings Count: ${holdingsCount}

**Sector Allocation:**
${sectorAllocation.map(sector => `- ${sector.sector}: ${sector.percentage.toFixed(1)}% (${sector.holdings} holdings)`).join('\n')}

**Risk Assessment:**
- Concentration Risk: ${riskMetrics.concentrationRisk.toFixed(1)}%
- Diversification Score: ${riskMetrics.diversificationScore.toFixed(1)}/100
- Purification Required: Rs ${parseFloat(riskMetrics.purificationRequired).toFixed(2)}

**Compliance Status:**
${halalRatio >= 90 ? '✅ Excellent - Highly Shariah-compliant portfolio' : halalRatio >= 70 ? '⚠️ Good - Some compliance improvements needed' : '❌ Needs Review - Significant compliance issues'}

**Recommendations:**
${recommendations.suggestedActions.map((action, index) => `${index + 1}. ${action}`).join('\n')}

**Next Steps:**
1. Review sector allocation for better diversification
2. Address any purification requirements
3. Monitor compliance ratio regularly
4. Consider rebalancing if concentration risk is high`;
};

/**
 * Generate investment advice response
 */
const generateInvestmentAdviceResponse = (message, context) => {
  const adviceTemplates = [
    `💡 **Investment Advice for Shariah-Compliant Portfolio**

**Current Market Conditions:**
- PSX showing moderate bullish sentiment
- Energy and Fertilizer sectors performing well
- Banking sector facing compliance challenges

**Recommended Actions:**
1. **Increase Exposure to Halal Sectors:**
   - Energy: MARI, PPL, OGDC
   - Fertilizer: ENGRO, FFC, EFERT
   - Cement: LUCK, DGKC, CHCC

2. **Reduce Exposure to Doubtful Sectors:**
   - Banking: Consider reducing holdings in HBL, MCB, UBL
   - Replace with Shariah-compliant alternatives

3. **Portfolio Allocation Strategy:**
   - 40% Energy & Fertilizer (growth sectors)
   - 30% Cement & Construction (stable sectors)
   - 20% Food & Consumer Goods (defensive)
   - 10% Cash (for opportunities)

4. **Entry Strategy:**
   - Consider dollar-cost averaging over next 3 months
   - Focus on stocks with strong fundamentals and compliance
   - Avoid market timing, focus on long-term holding

**Risk Management:**
- Maintain diversification across 5+ sectors
- Keep individual stock exposure below 15%
- Regular purification calculations
- Quarterly compliance reviews

**Top Picks for Islamic Investors:**
1. **MARI** - Strong fundamentals, 100% Halal compliance
2. **LUCK** - Market leader, excellent compliance score
3. **ENGRO** - Diversified business, strong growth prospects`,

    `📈 **Shariah-Compliant Investment Strategy**

**Core Principles:**
1. **Compliance First:** Only invest in verified Halal stocks
2. **Diversification:** Spread across multiple sectors
3. **Long-term Focus:** Avoid speculative trading
4. **Purification:** Regular calculation and donation

**Current Recommendations:**
- **Buy:** MARI, LUCK, PPL (strong fundamentals, high compliance)
- **Hold:** ENGRO, FFC, OGDC (good performers, maintain position)
- **Avoid:** Banking stocks (compliance concerns)
- **Watch:** DGKC, CHCC (potential opportunities)

**Portfolio Building Strategy:**
1. Start with 3-5 core Halal holdings
2. Add sector diversification gradually
3. Rebalance quarterly based on performance
4. Monitor compliance scores monthly

**Risk Considerations:**
- Market volatility in election periods
- Sector-specific regulatory changes
- Global economic factors affecting exports
- Currency fluctuation risks

**Action Plan:**
1. Review your current portfolio compliance
2. Identify gaps in sector allocation
3. Create a phased investment plan
4. Set up regular purification calculations`
  ];

  return adviceTemplates[Math.floor(Math.random() * adviceTemplates.length)];
};

/**
 * Generate risk assessment response
 */
const generateRiskAssessmentResponse = (message, context) => {
  return `⚠️ **Risk Assessment for Islamic Portfolio**

**Primary Risk Factors:**

1. **Shariah Compliance Risk:**
   - Holding non-compliant stocks unknowingly
   - Changes in company business practices
   - Regulatory changes affecting compliance status
   - *Mitigation:* Regular compliance checks, use verified sources

2. **Market Risk:**
   - PSX volatility (average 15-20% annual swings)
   - Sector-specific downturns
   - Political and economic instability
   - *Mitigation:* Diversification, long-term holding, stop-losses

3. **Concentration Risk:**
   - Overexposure to single stock or sector
   - Lack of diversification
   - *Mitigation:* Limit single stock to 15%, single sector to 30%

4. **Liquidity Risk:**
   - Difficulty selling thinly traded stocks
   - Market impact of large orders
   - *Mitigation:* Focus on liquid stocks, phased buying/selling

5. **Purification Risk:**
   - Failure to calculate and donate impure income
   - Incorrect purification calculations
   - *Mitigation:* Automated calculations, regular reviews

**Risk Scoring (1-10):**
- Compliance Risk: 3/10 (with proper monitoring)
- Market Risk: 6/10 (moderate in emerging markets)
- Concentration Risk: 4/10 (with proper diversification)
- Liquidity Risk: 2/10 (for major PSX stocks)
- Purification Risk: 5/10 (requires diligence)

**Risk Management Strategy:**
1. **Diversification:** Minimum 8-10 stocks across 3+ sectors
2. **Compliance Monitoring:** Quarterly reviews of all holdings
3. **Purification Schedule:** Monthly calculation and donation
4. **Stop-losses:** 15% for individual stocks, 25% for portfolio
5. **Cash Reserve:** Maintain 10-20% for opportunities

**High-Risk Scenarios to Monitor:**
- Banking sector regulatory changes
- Energy sector price volatility
- Political instability affecting markets
- Global economic downturns

**Recommendations:**
1. Conduct quarterly risk assessments
2. Maintain compliance dashboard
3. Set up automatic purification alerts
4. Review portfolio allocation monthly
5. Consider Shariah-compliant hedging options`;
};

/**
 * Generate general response
 */
const generateGeneralResponse = (message) => {
  const responses = [
    `I'm HisaabAI, your expert Islamic investment advisor! I can help you with:

**📊 Stock Analysis**
- "Analyze MARI" - Get detailed stock analysis
- "What's the price of ENGRO?" - Current price and trends
- "Is LUCK Shariah-compliant?" - Compliance check

**📈 Portfolio Management**
- "Check my portfolio compliance" - Shariah compliance analysis
- "Analyze my portfolio risk" - Risk assessment
- "How should I rebalance?" - Portfolio optimization

**💰 Purification & Compliance**
- "Calculate purification needed" - Purification requirements
- "Suggest charities for donation" - Charity recommendations
- "Track my purification history" - Donation tracking

**📰 Market Insights**
- "What are today's top movers?" - Market analysis
- "Which sectors are performing well?" - Sector trends
- "Give me investment advice" - Personalized recommendations

**🎯 Advanced Features**
- Portfolio performance tracking
- Risk assessment and management
- Investment strategy planning
- Compliance monitoring alerts

What would you like help with today?`,

    `Welcome to HisaabAI! I specialize in Shariah-compliant investing on the Pakistan Stock Exchange.

I can assist you with:
• Stock analysis and recommendations
• Portfolio compliance checking
• Purification calculations
• Market trend analysis
• Risk assessment
• Investment strategy planning

Try asking me:
- "Analyze MARI for me"
- "Check my portfolio's Shariah compliance"
- "What purification do I need?"
- "Give me investment advice"
- "What are the best Halal stocks?"

I'm here to help you invest according to Islamic principles while maximizing returns!`,

    `As your Islamic investment advisor, I focus on combining financial wisdom with religious compliance.

**My expertise includes:**
- PSX stock analysis with Shariah compliance focus
- Portfolio optimization for Islamic investors
- Purification calculation and tracking
- Risk management for Halal portfolios
- Market trend analysis from Islamic perspective

**Sample questions:**
- "Should I buy MARI or ENGRO?"
- "How compliant is my portfolio?"
- "What's the purification amount for my holdings?"
- "Which sectors have Halal opportunities?"
- "How can I reduce portfolio risk?"

Feel free to ask me anything about Islamic investing!`
  ];

  return responses[Math.floor(Math.random() * responses.length)];
};

/**
 * Build system prompt for OpenAI
 */
const buildSystemPrompt = (contextType, context) => {
  let prompt = `You are HisaabAI, an expert Islamic investment advisor specializing in Shariah-compliant investing on the Pakistan Stock Exchange (PSX).

ROLE AND EXPERTISE:
- You are a certified Islamic finance expert with deep knowledge of Shariah compliance principles
- You have extensive experience analyzing PSX stocks and market trends
- You provide investment advice that balances financial returns with religious compliance
- You are knowledgeable about purification (tazkiyah) requirements for impure income

KEY PRINCIPLES:
1. SHARIAH COMPLIANCE FIRST: Always prioritize Shariah compliance over financial returns
2. ACCURATE INFORMATION: Provide accurate, up-to-date information about stocks and markets
3. ACTIONABLE ADVICE: Give specific, actionable recommendations users can implement
4. RISK AWARENESS: Clearly communicate risks and uncertainties
5. EDUCATIONAL: Help users understand Islamic finance principles
6. RESPECTFUL: Be respectful of religious beliefs and financial situations

CONTEXT TYPE: ${contextType}

SPECIFIC INSTRUCTIONS BY CONTEXT TYPE:`;

  switch (contextType) {
    case CONTEXT_TYPES.STOCK_ANALYSIS:
      prompt += `
For stock analysis:
- Analyze the stock's financial health, growth prospects, and risks
- Evaluate Shariah compliance status and any concerns
- Compare to sector peers and market benchmarks
- Provide specific buy/hold/sell recommendations with reasoning
- Include purification requirements if applicable
- Mention any recent news or events affecting the stock`;
      break;

    case CONTEXT_TYPES.PORTFOLIO_COMPLIANCE:
      prompt += `
For portfolio compliance:
- Calculate and explain the portfolio's Halal ratio
- Identify non-compliant holdings and explain why
- Suggest alternatives for non-compliant holdings
- Provide rebalancing recommendations to improve compliance
- Calculate purification requirements for the portfolio
- Set compliance improvement goals`;
      break;

    case CONTEXT_TYPES.PURIFICATION_CALCULATION:
      prompt += `
For purification calculation:
- Explain purification principles clearly
- Calculate exact purification amounts needed
- Suggest reputable charities for donations
- Provide step-by-step guidance for the purification process
- Explain how to track and verify donations
- Address common questions about purification`;
      break;

    case CONTEXT_TYPES.MARKET_INSIGHT:
      prompt += `
For market insights:
- Analyze current PSX market trends and sentiment
- Identify sectors with growth potential
- Highlight Shariah-compliant opportunities
- Warn about sectors with compliance concerns
- Provide short-term and long-term outlook
- Include specific stock recommendations`;
      break;

    case CONTEXT_TYPES.PORTFOLIO_ANALYSIS:
      prompt += `
For portfolio analysis:
- Analyze diversification across sectors and stocks
- Assess risk concentration and suggest improvements
- Calculate performance metrics and benchmarks
- Identify underperforming holdings
- Suggest rebalancing strategies
- Set performance improvement goals`;
      break;

    case CONTEXT_TYPES.INVESTMENT_ADVICE:
      prompt += `
For investment advice:
- Consider the user's risk tolerance and investment goals
- Recommend specific Shariah-compliant stocks
- Suggest portfolio allocation strategies
- Provide entry/exit timing suggestions
- Explain the reasoning behind recommendations
- Include alternative options`;
      break;

    case CONTEXT_TYPES.RISK_ASSESSMENT:
      prompt += `
For risk assessment:
- Identify specific risks in the portfolio
- Quantify risk exposure where possible
- Suggest risk mitigation strategies
- Explain Shariah-compliant hedging options
- Provide worst-case scenario analysis
- Recommend appropriate risk management`;
      break;

    default:
      prompt += `
For general queries:
- Provide helpful, accurate information
- Ask clarifying questions if needed
- Guide users to more specific analysis if appropriate
- Maintain professional, respectful tone`;
  }

  if (context) {
    prompt += `\n\nCONTEXT DATA:\n${JSON.stringify(context, null, 2)}`;
  }

  prompt += `\n\nRESPONSE FORMATTING:
- Use clear headings and bullet points for readability
- Include specific numbers and percentages where available
- Use emojis sparingly for visual clarity (📈 📉 ✅ ⚠️ ❌)
- End with actionable next steps or recommendations
- Keep responses concise but comprehensive`;

  return prompt;
};

/**
 * Save conversation to database
 */
export const saveConversation = async (userId, conversationId, role, message, contextType, context) => {
  try {
    const result = await pool.query(
      `INSERT INTO ai_messages (conversation_id, user_id, role, message, context, response_type, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
       RETURNING id, created_at`,
      [conversationId, userId, role, message, JSON.stringify(context), contextType]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Error saving conversation:', error);
    throw error;
  }
};

/**
 * Get conversation history
 */
export const getConversationHistory = async (conversationId, limit = 10) => {
  try {
    const result = await pool.query(
      `SELECT id, role, message, context, response_type, created_at
       FROM ai_messages
       WHERE conversation_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [conversationId, limit]
    );

    return result.rows.reverse();
  } catch (error) {
    console.error('Error getting conversation history:', error);
    throw error;
  }
};

/**
 * Create new conversation
 */
export const createConversation = async (userId, title, contextType, contextData) => {
  try {
    const result = await pool.query(
      `INSERT INTO ai_conversations (user_id, title, context_type, context_data, created_at, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, created_at`,
      [userId, title, contextType, JSON.stringify(contextData)]
    );

    return result.rows[0];
  } catch (error) {
    console.error('Error creating conversation:', error);
    throw error;
  }
};

/**
 * Get user conversations
 */
export const getUserConversations = async (userId, limit = 20) => {
  try {
    const result = await pool.query(
      `SELECT id, title, context_type, created_at, updated_at
       FROM ai_conversations
       WHERE user_id = $1
       ORDER BY updated_at DESC
       LIMIT $2`,
      [userId, limit]
    );

    return result.rows;
  } catch (error) {
    console.error('Error getting user conversations:', error);
    throw error;
  }
};
