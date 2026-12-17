import axios from 'axios';
import pool from '../config/database.js';
import { getFromCache, setInCache } from '../config/redis.js';
import dotenv from 'dotenv';
import { PSX_DEMO_STOCKS } from '../data/psxDemoData.js';

dotenv.config();

// PSX Market Data - Mock data for demonstration
// In production, integrate with real PSX API or Alpha Vantage
// Demo price feed keyed by symbol; see data/psxDemoData.js.
const PSX_MOCK_DATA = Object.fromEntries(
  PSX_DEMO_STOCKS.map(({ symbol, price, change, changePercent, volume }) => [symbol, { price, change, changePercent, volume }])
);

const KSE_100_DATA = {
  index: 78452.50,
  change: 125.50,
  changePercent: 0.16,
  high: 78650.00,
  low: 78200.00,
  volume: 125000000,
};

const KMI_30_DATA = {
  index: 121340.75,
  change: 210.25,
  changePercent: 0.17,
  high: 121600.00,
  low: 120950.00,
  volume: 48000000,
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
    throw new Error(`Error fetching price for ${symbol}: ${error.message}`, { cause: error });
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

// Demo index feeds (no free real-time PSX index API). Replace with a market data vendor in production.
const fetchIndex = async (cacheKey, data, label) => {
  try {
    const cachedIndex = await getFromCache(cacheKey);
    if (cachedIndex) {
      return { ...cachedIndex, cached: true };
    }

    const indexData = { ...data, timestamp: new Date(), cached: false };
    await setInCache(cacheKey, indexData, 60);
    return indexData;
  } catch (error) {
    throw new Error(`Error fetching ${label} index: ${error.message}`, { cause: error });
  }
};

export const fetchKSE100Index = () => fetchIndex('index:KSE100', KSE_100_DATA, 'KSE-100');
export const fetchKMI30Index = () => fetchIndex('index:KMI30', KMI_30_DATA, 'KMI-30');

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
    throw new Error(`Error fetching top movers: ${error.message}`, { cause: error });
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
    // One point per day: the last price recorded that day (the feed refreshes many times a day).
    const result = await pool.query(
      `SELECT * FROM (
         SELECT DISTINCT ON (last_updated::date) symbol, price, change_percentage, volume, last_updated
         FROM market_data
         WHERE symbol = $1 AND last_updated >= CURRENT_DATE - $2::int
         ORDER BY last_updated::date, last_updated DESC
       ) daily
       ORDER BY last_updated ASC`,
      [symbol.toUpperCase(), Math.min(Math.max(parseInt(days, 10) || 30, 1), 365)]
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
    throw new Error(`Error fetching historical data: ${error.message}`, { cause: error });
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
    throw new Error(`Error fetching market stats: ${error.message}`, { cause: error });
  }
};
