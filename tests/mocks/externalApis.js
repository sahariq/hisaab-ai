/**
 * Mock external APIs for testing
 * @module tests/mocks/externalApis
 */

import jest from '@jest/globals';

// Mock Alpha Vantage API responses
export const mockAlphaVantageResponse = {
  'Global Quote': {
    '01. symbol': 'MARI',
    '02. open': '340.00',
    '03. high': '345.00',
    '04. low': '338.00',
    '05. price': '342.50',
    '06. volume': '5234500',
    '07. latest trading day': '2024-05-03',
    '08. previous close': '340.00',
    '09. change': '2.50',
    '10. change percent': '0.7353%'
  }
};

// Mock OpenAI responses
export const mockOpenAIResponse = {
  choices: [{
    message: {
      content: "Based on current market data, MARI shows strong fundamentals with 23% YoY profit growth. The stock maintains Shariah compliance with debt ratio below 33%. Target price: Rs 340-360 range."
    }
  }],
  usage: {
    total_tokens: 250
  }
};

// Mock database responses
export const mockPortfolioData = {
  id: 1,
  name: 'Test Portfolio',
  total_value: 392694,
  total_invested: 366369,
  total_gain: 26325,
  gain_percentage: 7.19,
  halal_ratio: 71,
  user_id: 1
};

export const mockHoldingsData = [
  { id: 1, symbol: 'MARI', shares: 132, avg_cost: 275, current_price: 342.50, shariah_status: 'HALAL' },
  { id: 2, symbol: 'ENGRO', shares: 250, avg_cost: 380, current_price: 392.45, shariah_status: 'HALAL' },
  { id: 3, symbol: 'HBL', shares: 300, avg_cost: 138, current_price: 142.35, shariah_status: 'DOUBTFUL' }
];

// Mock Redis client
export const createMockRedis = () => ({
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue('OK'),
  setEx: jest.fn().mockResolvedValue('OK'),
  del: jest.fn().mockResolvedValue(1),
  lpush: jest.fn().mockResolvedValue(1),
  lrange: jest.fn().mockResolvedValue([]),
  ltrim: jest.fn().mockResolvedValue('OK'),
  expire: jest.fn().mockResolvedValue(true)
});

// Mock axios for HTTP requests
export const mockAxios = {
  get: jest.fn().mockResolvedValue({ data: mockAlphaVantageResponse }),
  post: jest.fn().mockResolvedValue({ data: {} })
};

// Mock pool queries
export const createMockPool = () => ({
  query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 })
});

// Mock JWT
export const mockJWT = {
  sign: jest.fn().mockReturnValue('mock-token'),
  verify: jest.fn().mockReturnValue({ userId: 1, email: 'test@example.com' })
};