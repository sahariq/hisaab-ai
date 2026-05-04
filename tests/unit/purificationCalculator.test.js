/**
 * Unit tests for Purification Calculator
 * @module tests/unit/purificationCalculator.test
 */

import { describe, it, expect } from '@jest/globals';

const calculatePortfolioPurification = (holdings) => {
  let totalPurification = 0;
  const breakdown = [];
  
  for (const holding of holdings) {
    if (holding.shariahStatus === 'DOUBTFUL') {
      const purification = holding.dividendsReceived * (holding.interestRatio || 0);
      totalPurification += purification;
      breakdown.push({
        symbol: holding.symbol,
        purification,
        dividendsReceived: holding.dividendsReceived,
        interestRatio: holding.interestRatio
      });
    } else if (holding.shariahStatus === 'HARAM') {
      const purification = holding.dividendsReceived * 1.0;
      totalPurification += purification;
      breakdown.push({
        symbol: holding.symbol,
        purification,
        dividendsReceived: holding.dividendsReceived,
        note: 'Full purification required for haram income'
      });
    }
  }
  
  const suggestedCharities = [
    'Edhi Foundation',
    'Saylani Welfare',
    'Islamic Relief Pakistan',
    'Local Mosque Fund'
  ];
  
  return {
    totalPurification: Math.round(totalPurification),
    breakdown,
    suggestedCharities,
    calculationDate: new Date().toISOString()
  };
};

describe('Purification Calculator', () => {
  describe('calculatePortfolioPurification', () => {
    it('should calculate purification for doubtful holdings', () => {
      const holdings = [
        { symbol: 'HBL', shariahStatus: 'DOUBTFUL', dividendsReceived: 1000, interestRatio: 0.72 }
      ];
      
      const result = calculatePortfolioPurification(holdings);
      
      expect(result.totalPurification).toBe(720);
      expect(result.breakdown.length).toBe(1);
      expect(result.breakdown[0].symbol).toBe('HBL');
    });
    
    it('should calculate full purification for haram holdings', () => {
      const holdings = [
        { symbol: 'HARAM_STOCK', shariahStatus: 'HARAM', dividendsReceived: 1000 }
      ];
      
      const result = calculatePortfolioPurification(holdings);
      
      expect(result.totalPurification).toBe(1000);
      expect(result.breakdown[0].note).toBe('Full purification required for haram income');
    });
    
    it('should handle multiple holdings', () => {
      const holdings = [
        { symbol: 'HBL', shariahStatus: 'DOUBTFUL', dividendsReceived: 1000, interestRatio: 0.72 },
        { symbol: 'MCB', shariahStatus: 'DOUBTFUL', dividendsReceived: 500, interestRatio: 0.68 },
        { symbol: 'MARI', shariahStatus: 'HALAL', dividendsReceived: 2000, interestRatio: 0 }
      ];
      
      const result = calculatePortfolioPurification(holdings);
      
      expect(result.totalPurification).toBe(720 + 340);
      expect(result.breakdown.length).toBe(2);
    });
    
    it('should return suggested charities', () => {
      const holdings = [
        { symbol: 'HBL', shariahStatus: 'DOUBTFUL', dividendsReceived: 1000, interestRatio: 0.72 }
      ];
      
      const result = calculatePortfolioPurification(holdings);
      
      expect(result.suggestedCharities).toBeInstanceOf(Array);
      expect(result.suggestedCharities.length).toBeGreaterThan(0);
    });
  });
});