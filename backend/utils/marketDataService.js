import axios from 'axios';
import pool from '../config/database.js';
import { getFromCache, setInCache } from '../config/redis.js';
import dotenv from 'dotenv';

dotenv.config();

// PSX Market Data - Mock data for demonstration
// In production, integrate with real PSX API or Alpha Vantage
const PSX_MOCK_DATA = {
  'MARI': { price: 342.50, change: 2.50, changePercent: 0.74, volume: 5234500 },
  'ENGRO': { price: 392.45, change: -1.55, changePercent: -0.39, volume: 3421000 },
  'LUCK': { price: 245.80, change: 3.20, changePercent: 1.32, volume: 2156000 },
  'OGDC': { price: 168.90, change: 1.10, changePercent: 0.66, volume: 4567000 },
  'FFC': { price: 202.50, change: -0.50, changePercent: -0.25, volume: 1234000 },
  'HBL': { price: 142.35, change: 0.65, changePercent: 0.46, volume: 6789000 },
  'MCB': { price: 385.20, change: -2.80, changePercent: -0.72, volume: 2345000 },
  'PPL': { price: 156.75, change: 2.25, changePercent: 1.45, volume: 3456000 },
  'DGKC': { price: 178.50, change: 1.50, changePercent: 0.85, volume: 1567000 },
  'CHCC': { price: 89.50, change: -0.50, changePercent: -0.56, volume: 2234000 }
};

const KSE_100_DATA = {
  index: 78452.50,
  change: 125.50,
  changePercent: 0.16,
  high: 78650.00,
  low: 78200.00,
  volume: 125000000,
  timestamp: new Date()
};

export const fetchLivePrice = async (symbol) => {
  try {
    const cacheKey = `price:${symbol.toUpperCase()}`;

    // Check cache first
    const cachedPrice = await getFromCache(cacheKey);
    if (cachedPrice) {
      return { ...cachedPrice, cached: true };
    }

    // Fetch from mock data (replace with real API in production)
    const mockData = PSX_MOCK_DATA[symbol.toUpperCase()];

    if (!mockData) {
      throw new Error(`Symbol ${symbol} not found`);
    }

    const priceData = {
      symbol: symbol.toUpperCase(),
      currentPrice: mockData.price,
      change: mockData.change,
      changePercent: mockData.changePercent,
      volume: mockData.volume,
      timestamp: new Date(),
      cached: false
    };

    // Cache for 60 seconds
    await setInCache(cacheKey, priceData, 60);

    return priceData;
  } catch (error) {
    console.error('Error fetching live price:', error);
    throw new Error(`Error fetching price for ${symbol}: ${error.message}`);
  }
};

export const fetchAlphaVantagePrice = async (symbol) => {
  try {
    const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

    if (!apiKey) {
      console.warn('Alpha Vantage API key not configured, using mock data');
      return fetchLivePrice(symbol);
    }

    const url = `https://www.alphavantage.co/query`;
    const params = {
      function: 'GLOBAL_QUOTE',
      symbol: `${symbol}.PKR`,
      apikey: apiKey
    };

    const response = await axios.get(url, { params });

    if (!response.data['Global Quote'] || !response.data['Global Quote']['05. price']) {
      throw new Error('Invalid response from Alpha Vantage');
    }

    const quote = response.data['Global Quote'];

    return {
      symbol: symbol.toUpperCase(),
      currentPrice: parseFloat(quote['05. price']),
      change: parseFloat(quote['09. change']),
      changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
      volume: parseInt(quote['06. volume']),
      timestamp: new Date(),
      cached: false
    };
  } catch (error) {
    console.error('Error fetching from Alpha Vantage:', error);
    // Fallback to mock data
    return fetchLivePrice(symbol);
  }
};

export const fetchKSE100Index = async () => {
  try {
    const cacheKey = 'index:KSE100';

    // Check cache first
    const cachedIndex = await getFromCache(cacheKey);
    if (cachedIndex) {
      return { ...cachedIndex, cached: true };
    }

    // Use mock data (replace with real API in production)
    const indexData = {
      index: KSE_100_DATA.index,
      change: KSE_100_DATA.change,
      changePercent: KSE_100_DATA.changePercent,
      high: KSE_100_DATA.high,
      low: KSE_100_DATA.low,
      volume: KSE_100_DATA.volume,
      timestamp: new Date(),
      cached: false
    };

    // Cache for 60 seconds
    await setInCache(cacheKey, indexData, 60);

    return indexData;
  } catch (error) {
    console.error('Error fetching KSE-100 index:', error);
    throw new Error(`Error fetching KSE-100 index: ${error.message}`);
  }
};

export const fetchTopMovers = async () => {
  try {
    const cacheKey = 'market:topmovers';

    // Check cache first
    const cachedMovers = await getFromCache(cacheKey);
    if (cachedMovers) {
      return { ...cachedMovers, cached: true };
    }

    // Get all symbols and sort by change
    const symbols = Object.keys(PSX_MOCK_DATA);
    const pricesData = symbols.map(symbol => ({
      symbol,
      ...PSX_MOCK_DATA[symbol]
    }));

    // Sort by change percent
    const sorted = pricesData.sort((a, b) => b.changePercent - a.changePercent);

    const topGainers = sorted.slice(0, 10).map(item => ({
      symbol: item.symbol,
      currentPrice: item.price,
      change: item.change,
      changePercent: item.changePercent,
      volume: item.volume
    }));

    const topLosers = sorted.slice(-10).reverse().map(item => ({
      symbol: item.symbol,
      currentPrice: item.price,
      change: item.change,
      changePercent: item.changePercent,
      volume: item.volume
    }));

    const moversData = {
      topGainers,
      topLosers,
      timestamp: new Date(),
      cached: false
    };

    // Cache for 60 seconds
    await setInCache(cacheKey, moversData, 60);

    return moversData;
  } catch (error) {
    console.error('Error fetching top movers:', error);
    throw new Error(`Error fetching top movers: ${error.message}`);
  }
};

export const updateMarketData = async () => {
  try {
    console.log('🔄 Updating market data...');

    const symbols = Object.keys(PSX_MOCK_DATA);

    for (const symbol of symbols) {
      try {
        const priceData = await fetchLivePrice(symbol);

        // Store in database
        await pool.query(
          `INSERT INTO market_data (symbol, price, change_percentage, volume, last_updated)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
           ON CONFLICT (symbol, last_updated) DO UPDATE SET
            price = EXCLUDED.price,
            change_percentage = EXCLUDED.change_percentage,
            volume = EXCLUDED.volume,
            last_updated = CURRENT_TIMESTAMP`,
          [symbol, priceData.currentPrice, priceData.changePercent, priceData.volume]
        );
      } catch (error) {
        console.error(`Error updating ${symbol}:`, error);
      }
    }

    console.log('✅ Market data updated successfully');
    return true;
  } catch (error) {
    console.error('Error updating market data:', error);
    return false;
  }
};

export const getHistoricalData = async (symbol, days = 30) => {
  try {
    const result = await pool.query(
      `SELECT symbol, price, change_percentage, volume, last_updated
       FROM market_data
       WHERE symbol = $1 AND last_updated >= NOW() - INTERVAL '${days} days'
       ORDER BY last_updated DESC
       LIMIT 100`,
      [symbol.toUpperCase()]
    );

    return result.rows.map(row => ({
      symbol: row.symbol,
      price: row.price,
      changePercent: row.change_percentage,
      volume: row.volume,
      timestamp: row.last_updated
    }));
  } catch (error) {
    console.error('Error fetching historical data:', error);
    throw new Error(`Error fetching historical data: ${error.message}`);
  }
};

export const getMarketStats = async () => {
  try {
    const result = await pool.query(
      `SELECT 
        COUNT(DISTINCT symbol) as total_symbols,
        AVG(price) as avg_price,
        MAX(price) as highest_price,
        MIN(price) as lowest_price,
        SUM(volume) as total_volume,
        AVG(change_percentage) as avg_change
       FROM market_data
       WHERE last_updated >= NOW() - INTERVAL '1 day'`
    );

    const stats = result.rows[0];

    return {
      totalSymbols: parseInt(stats.total_symbols) || 0,
      averagePrice: Math.round(parseFloat(stats.avg_price) * 100) / 100 || 0,
      highestPrice: Math.round(parseFloat(stats.highest_price) * 100) / 100 || 0,
      lowestPrice: Math.round(parseFloat(stats.lowest_price) * 100) / 100 || 0,
      totalVolume: parseInt(stats.total_volume) || 0,
      averageChange: Math.round(parseFloat(stats.avg_change) * 100) / 100 || 0
    };
  } catch (error) {
    console.error('Error fetching market stats:', error);
    throw new Error(`Error fetching market stats: ${error.message}`);
  }
};
