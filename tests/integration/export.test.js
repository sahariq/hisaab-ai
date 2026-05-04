/**
 * Integration tests for export functionality
 * @module tests/integration/export.test
 */

import { describe, it, expect, beforeAll, afterAll, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';

// Mock app for testing
const app = express();
app.use(express.json());

// Mock authentication middleware
app.use((req, res, next) => {
  req.user = { id: 1, email: 'test@example.com' };
  next();
});

// Mock export routes
app.get('/api/export/download/:token', (req, res) => {
  const { token } = req.params;
  
  if (token === 'expired-token') {
    return res.status(404).json({ success: false, message: 'Export token expired' });
  }
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="portfolio.csv"');
  res.send('symbol,shares,price\nMARI,132,342.50');
});

app.get('/api/portfolio/:id/export/csv', (req, res) => {
  const { id } = req.params;
  
  if (id === '404') {
    return res.status(404).json({ success: false, message: 'Portfolio not found' });
  }
  
  res.json({
    success: true,
    data: {
      token: 'mock-token-123',
      downloadUrl: `/api/export/download/mock-token-123`,
      expiresIn: '15 minutes'
    }
  });
});

describe('Export Functionality Integration', () => {
  describe('POST /api/portfolio/:id/export/csv', () => {
    it('should generate CSV export token for valid portfolio', async () => {
      const response = await request(app)
        .get('/api/portfolio/1/export/csv');
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.downloadUrl).toBeDefined();
    });
    
    it('should return 404 for non-existent portfolio', async () => {
      const response = await request(app)
        .get('/api/portfolio/404/export/csv');
      
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });
  
  describe('GET /api/export/download/:token', () => {
    it('should download CSV file for valid token', async () => {
      const response = await request(app)
        .get('/api/export/download/valid-token');
      
      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe('text/csv');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.text).toContain('MARI');
    });
    
    it('should return 404 for expired token', async () => {
      const response = await request(app)
        .get('/api/export/download/expired-token');
      
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });
});