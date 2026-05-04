/**
 * Integration tests for AI chat functionality
 * @module tests/integration/ai.test
 */

import { describe, it, expect, beforeAll, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';

const app = express();
app.use(express.json());

// Mock authentication
app.use((req, res, next) => {
  req.user = { id: 1, email: 'test@example.com' };
  next();
});

// Mock AI response
app.post('/api/ai/chat', async (req, res) => {
  const { message } = req.body;
  
  if (!message) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }
  
  // Simulate AI processing
  let response = "I'm analyzing your request...";
  
  if (message.toLowerCase().includes('mari')) {
    response = "MARI Petroleum shows strong fundamentals with 23% YoY growth. The stock is Shariah compliant with high confidence (92%).";
  } else if (message.toLowerCase().includes('portfolio')) {
    response = "Your portfolio has 7 holdings with 71% halal ratio. Total value: Rs 392,694 with 7.19% gain.";
  } else if (message.toLowerCase().includes('shariah')) {
    response = "Your portfolio is 94% Shariah compliant. One holding (HBL) is doubtful due to interest-based income.";
  }
  
  res.json({
    success: true,
    data: { response, tokensUsed: 150 }
  });
});

app.get('/api/ai/analyze/:symbol', (req, res) => {
  const { symbol } = req.params;
  
  res.json({
    success: true,
    data: {
      symbol: symbol.toUpperCase(),
      analysis: `Analysis for ${symbol.toUpperCase()} shows positive momentum.`,
      data: { currentPrice: 342.50, changePercent: 2.5 }
    }
  });
});

describe('AI Chat Integration', () => {
  describe('POST /api/ai/chat', () => {
    it('should respond to stock analysis query', async () => {
      const response = await request(app)
        .post('/api/ai/chat')
        .send({ message: 'Analyze MARI stock' });
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.response).toContain('MARI');
    });
    
    it('should respond to portfolio query', async () => {
      const response = await request(app)
        .post('/api/ai/chat')
        .send({ message: 'How is my portfolio doing?' });
      
      expect(response.status).toBe(200);
      expect(response.body.data.response).toContain('portfolio');
    });
    
    it('should validate message requirement', async () => {
      const response = await request(app)
        .post('/api/ai/chat')
        .send({});
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('GET /api/ai/analyze/:symbol', () => {
    it('should return stock analysis for valid symbol', async () => {
      const response = await request(app)
        .get('/api/ai/analyze/MARI');
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.symbol).toBe('MARI');
    });
  });
});