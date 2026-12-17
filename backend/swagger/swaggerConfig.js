/**
 * Swagger Configuration for HisaabAI API Documentation
 * @module swagger/swaggerConfig
 */

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import { readdirSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import YAML from 'yaml';

const here = path.dirname(fileURLToPath(import.meta.url));

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'HisaabAI API Documentation',
      version: '1.0.0',
      description: `
        Complete REST API documentation for HisaabAI - Islamic Investment Portfolio Management System.
        
        ## Features
        - 🔐 Authentication & Authorization (JWT)
        - 📊 Portfolio Management (CRUD operations)
        - 💼 Holdings Tracking & Performance
        - 🛡️ Shariah Compliance Checking
        - 🧮 Purification Calculator
        - 📈 Market Data Integration (PSX)
        - 🤖 AI-Powered Investment Insights
        - 📄 Export (CSV/PDF) & Reporting
        - 🔔 Real-time Notifications
        
        ## Base URL
        \`http://localhost:5000/api\`
        
        ## Authentication
        All protected endpoints require a valid JWT token in the Authorization header:
        \`Authorization: Bearer <your_token>\`
        
        ## Rate Limiting
        - 100 requests per 15 minutes for auth endpoints
        - 60 requests per minute for market data endpoints
        - 20 requests per minute for AI chat endpoint
      `,
      contact: {
        name: 'HisaabAI Support',
        email: 'support@hisaabai.com',
        url: 'https://hisaabai.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:5000/api',
        description: 'Development Server'
      },
      {
        url: 'https://api.hisaabai.com/api',
        description: 'Production Server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token'
        }
      },
      schemas: {
        // Common Response Schemas
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data: { type: 'object' }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error message here' },
            error: { type: 'string', example: 'Detailed error description' }
          }
        },
        
        // User Schemas
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            firstName: { type: 'string', example: 'Ahmed' },
            lastName: { type: 'string', example: 'Khan' },
            createdAt: { type: 'string', format: 'date-time' }
          }
        },
        
        // Portfolio Schemas
        Portfolio: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: 'Main Portfolio' },
            totalValue: { type: 'number', example: 392694.50 },
            totalInvested: { type: 'number', example: 366369.00 },
            totalGain: { type: 'number', example: 26325.50 },
            gainPercentage: { type: 'number', example: 7.19 },
            halalRatio: { type: 'number', example: 71.5 }
          }
        },
        
        // Holding Schemas
        Holding: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            symbol: { type: 'string', example: 'MARI' },
            shares: { type: 'integer', example: 132 },
            avgCost: { type: 'number', example: 275.00 },
            currentPrice: { type: 'number', example: 342.50 },
            currentValue: { type: 'number', example: 45210.00 },
            pnl: { type: 'number', example: 8910.00 },
            pnlPercentage: { type: 'number', example: 24.55 },
            shariahStatus: { type: 'string', enum: ['HALAL', 'DOUBTFUL', 'HARAM'], example: 'HALAL' }
          }
        },
        
        // Market Data Schemas
        MarketData: {
          type: 'object',
          properties: {
            symbol: { type: 'string', example: 'MARI' },
            price: { type: 'number', example: 342.50 },
            change: { type: 'number', example: 2.50 },
            changePercent: { type: 'number', example: 0.74 },
            volume: { type: 'integer', example: 5234500 },
            timestamp: { type: 'string', format: 'date-time' }
          }
        },
        
        // AI Chat Schemas
        ChatRequest: {
          type: 'object',
          required: ['message'],
          properties: {
            message: { type: 'string', example: "What is the outlook for MARI stock?" },
            conversationHistory: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['user', 'assistant'] },
                  content: { type: 'string' }
                }
              }
            }
          }
        },
        
        ChatResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                response: { type: 'string', example: 'MARI shows strong fundamentals...' },
                tokensUsed: { type: 'integer', example: 250 }
              }
            }
          }
        }
      }
    },
    tags: [
      { name: 'Authentication', description: 'User authentication endpoints' },
      { name: 'Portfolio', description: 'Portfolio management' },
      { name: 'Holdings', description: 'Stock holdings CRUD' },
      { name: 'Shariah', description: 'Shariah compliance checking' },
      { name: 'Market', description: 'PSX market data' },
      { name: 'AI', description: 'AI-powered insights & chat' },
      { name: 'Export', description: 'CSV/PDF export functionality' },
      { name: 'Notifications', description: 'Email & real-time notifications' }
    ]
  },
  apis: []
};

const specs = swaggerJsdoc(options);

// Path definitions live in swagger/paths/*.yaml; shared schemas in swagger/components/*.yaml.
// Resolved relative to this file so docs load regardless of the working directory.
for (const file of readdirSync(path.join(here, 'paths')).filter((f) => f.endsWith('.yaml'))) {
  Object.assign(specs.paths, YAML.parse(readFileSync(path.join(here, 'paths', file), 'utf8')));
}
for (const file of readdirSync(path.join(here, 'components')).filter((f) => f.endsWith('.yaml'))) {
  const { components = {} } = YAML.parse(readFileSync(path.join(here, 'components', file), 'utf8'));
  Object.assign(specs.components.schemas, components.schemas);
}

export { swaggerUi, specs };