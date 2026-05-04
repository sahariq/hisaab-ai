# Enhanced OpenAI/GPT Integration for Intelligent Stock Analysis

## Overview
Enhanced AI service with comprehensive OpenAI/GPT integration for intelligent stock analysis, portfolio management, and Shariah compliance checking.

## Key Features Implemented

### 1. **Enhanced Context Awareness**
- **7 Context Types**: Stock analysis, portfolio compliance, purification calculation, market insight, portfolio analysis, investment advice, risk assessment
- **Intelligent Context Detection**: Advanced keyword matching for accurate context identification
- **Comprehensive Data Gathering**: Rich context data from multiple database tables

### 2. **OpenAI/GPT Integration**
- **Direct API Integration**: Seamless integration with OpenAI Chat Completions API
- **Model Configuration**: Support for GPT-3.5 Turbo and GPT-4 (configurable via environment variables)
- **Advanced Prompt Engineering**: Comprehensive system prompts tailored to each context type
- **Response Optimization**: Temperature, top_p, frequency_penalty, and presence_penalty tuning

### 3. **Token Usage Tracking**
- **Usage Monitoring**: Track prompt, completion, and total tokens per request
- **Cost Calculation**: Real-time cost estimation based on OpenAI pricing
- **Database Storage**: Store token usage data in `ai_token_usage` table
- **Statistics API**: Endpoint to view token usage statistics by period

### 4. **Enhanced Stock Analysis**
- **Comprehensive Data**: Price, volume, market cap, P/E ratio, dividend yield
- **Historical Performance**: 30-day price history and volatility calculation
- **Sector Comparison**: Peer analysis within the same sector
- **Risk Assessment**: Calculated risk levels based on financial metrics
- **Shariah Compliance**: Detailed compliance scores and purification requirements

### 5. **Portfolio Analysis**
- **Sector Allocation**: Detailed breakdown by sector with percentages
- **Risk Metrics**: Concentration risk, diversification score, compliance score
- **Performance Tracking**: Gain/loss calculations and performance metrics
- **Actionable Recommendations**: Specific portfolio improvement suggestions

### 6. **Market Insights**
- **Real-time Analysis**: Current market sentiment calculation
- **Sector Performance**: Sector-wise performance analysis
- **Top Gainers/Losers**: Identification of best and worst performers
- **Shariah Opportunities**: Highlighting Halal-compliant opportunities

### 7. **Rate Limiting & Security**
- **Request Limiting**: 20 requests per minute per user
- **Token Budgeting**: Configurable daily/monthly token limits
- **User Isolation**: Each user has separate rate limits and token tracking
- **Fallback System**: Simulated responses when OpenAI API is unavailable

## API Endpoints

### Core Chat Endpoint
```
POST /api/ai/chat
```
- **Description**: Main endpoint for natural language queries
- **Parameters**: `message`, `conversationId` (optional), `portfolioId` (optional)
- **Response**: AI-generated response with context and usage data

### Specialized Analysis Endpoints
```
POST /api/ai/analyze-stock/:symbol
POST /api/ai/check-compliance/:portfolioId
POST /api/ai/calculate-purification/:portfolioId
```

### Management Endpoints
```
GET    /api/ai/conversations
GET    /api/ai/conversations/:conversationId
DELETE /api/ai/conversations/:conversationId
GET    /api/ai/rate-limit
GET    /api/ai/token-usage
```

## Database Schema Updates

### New Table: `ai_token_usage`
```sql
CREATE TABLE ai_token_usage (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  conversation_id INTEGER REFERENCES ai_conversations(id) ON DELETE SET NULL,
  prompt_tokens INTEGER NOT NULL,
  completion_tokens INTEGER NOT NULL,
  total_tokens INTEGER NOT NULL,
  estimated_cost DECIMAL(10, 6) NOT NULL,
  model VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Environment Variables
```env
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-3.5-turbo  # or gpt-4, gpt-4-turbo

# Rate Limiting
AI_RATE_LIMIT_PER_MINUTE=20
AI_MAX_TOKENS_PER_DAY=100000

# Caching
AI_CACHE_TTL_SECONDS=600  # 10 minutes
```

## Context Detection Examples

### Stock Analysis
- "Analyze MARI for me"
- "What's the current price of ENGRO?"
- "Is LUCK Shariah-compliant?"
- "Give me technical analysis of PPL"

### Portfolio Management
- "Check my portfolio compliance"
- "Analyze my portfolio risk"
- "How should I rebalance my portfolio?"
- "What's my sector allocation?"

### Purification & Compliance
- "Calculate purification needed"
- "Suggest charities for donation"
- "Track my purification history"
- "How much purification for my ENGRO holdings?"

### Market Insights
- "What are today's top movers?"
- "Which sectors are performing well?"
- "Give me market analysis"
- "What's the KSE-100 outlook?"

### Investment Advice
- "What should I invest in?"
- "Give me investment recommendations"
- "Best Halal stocks to buy now"
- "Portfolio building strategy"

### Risk Assessment
- "Assess my portfolio risk"
- "What are my risk exposures?"
- "How can I reduce risk?"
- "Risk management strategies"

## Response Format
All responses include:
- **Message**: AI-generated response text
- **Context Type**: Detected context category
- **Context**: Relevant data used for analysis
- **Source**: 'openai' or 'simulated'
- **Usage Data**: Token counts and estimated cost (OpenAI only)
- **Rate Limit**: Remaining requests and reset time

## Error Handling
- **API Unavailable**: Falls back to simulated responses
- **Rate Limit Exceeded**: 429 status with retry information
- **Invalid Input**: 400 status with validation errors
- **Server Errors**: 500 status with error details

## Performance Optimizations
- **Redis Caching**: Stock analysis cached for 10 minutes
- **Database Indexing**: Optimized queries with proper indexes
- **Batch Processing**: Efficient data gathering from multiple tables
- **Connection Pooling**: Database connection reuse

## Security Considerations
- **API Key Protection**: OpenAI API key stored in environment variables
- **Input Validation**: All user input validated and sanitized
- **Rate Limiting**: Prevents abuse and manages costs
- **User Isolation**: Data separation between users

## Testing
The system includes simulated responses for testing when OpenAI API is not configured. This allows for:
- Development without API costs
- Demonstration of functionality
- Testing of context detection and response generation

## Future Enhancements
1. **Multi-language Support**: Support for Urdu and other languages
2. **Voice Integration**: Voice-based queries and responses
3. **Advanced Analytics**: Predictive analytics and forecasting
4. **Integration with External APIs**: Real-time market data feeds
5. **Personalized Learning**: User preference and history-based responses
6. **Advanced Visualization**: Chart and graph generation in responses

## Usage Examples

### Example 1: Stock Analysis
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Authorization: Bearer <jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Analyze MARI stock for me",
    "portfolioId": 1
  }'
```

### Example 2: Portfolio Compliance
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Authorization: Bearer <jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Check my portfolio Shariah compliance",
    "portfolioId": 1
  }'
```

### Example 3: Token Usage Statistics
```bash
curl -X GET http://localhost:5000/api/ai/token-usage?period=week \
  -H "Authorization: Bearer <jwt_token>"
```

## Conclusion
The enhanced AI service provides comprehensive, intelligent stock analysis and portfolio management with full OpenAI/GPT integration. It combines financial analysis with Shariah compliance checking, providing Islamic investors with powerful tools for making informed investment decisions while maintaining religious compliance.