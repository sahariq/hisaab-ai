import { describe, it, expect } from '@jest/globals';
import { detectContextType, extractSymbol } from '../../utils/aiService.js';

describe('detectContextType', () => {
  it.each([
    ['Analyze my portfolio', 'portfolio_analysis'],
    ['Summarize my holdings', 'portfolio_analysis'],
    ['Is ENGRO halal?', 'stock_analysis'],
    ['What is the price of LUCK', 'stock_analysis'],
    ['Check portfolio compliance', 'portfolio_compliance'],
    ['Calculate purification', 'purification_calculation'],
    ['Market outlook', 'market_insight'],
  ])('%p -> %s', (message, expected) => {
    expect(detectContextType(message)).toBe(expected);
  });
});

describe('extractSymbol', () => {
  it('finds a ticker as a whole word', () => {
    expect(extractSymbol('should I buy mari?')).toBe('MARI');
  });

  it('ignores tickers embedded in other words', () => {
    expect(extractSymbol('summarize everything')).toBeNull();
  });
});
