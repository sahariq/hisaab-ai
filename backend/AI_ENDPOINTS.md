# HisaabAI - AI Chat Endpoints Documentation

## Overview

The AI Chat API provides intelligent, context-aware investment advice with Shariah compliance checking, stock analysis, and portfolio management assistance. All endpoints require authentication and are subject to rate limiting (20 requests per minute per user).

---

## Authentication

All AI endpoints require a valid JWT token in the Authorization header:

```bash
Authorization: Bearer <JWT_TOKEN>
```

---

## Rate Limiting

- **Limit:** 20 requests per minute per user
- **Window:** 60 seconds
- **Response Headers:**
  - `X-RateLimit-Remaining`: Requests remaining in current window
  - `X-RateLimit-Reset`: Unix timestamp when limit resets

**Rate Limit Exceeded Response (429):**
```json
{
  "success": false,
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 45,
  "resetTime": "2024-01-15T10:35:00Z"
}
```

---

## Endpoints

### 1. Chat with AI

**POST** `/api/ai/chat`

Send a message to the AI and receive context-aware responses.

**Request Body:**
```json
{
  "message": "Analyze MARI stock",
  "conversationId": 1,
  "portfolioId": 1
}
```

**Parameters:**
- `message` (required): User's message/query
- `conversationId` (optional): Existing conversation ID. If not provided, a new conversation is created
- `portfolioId` (optional): Portfolio ID for context (used for compliance/purification queries)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "conversationId": 1,
    "message": "📊 **Stock Analysis: MARI**\n\n**Company:** Mari Petroleum\n**Sector:** Energy\n**Current Price:** PKR 342.50\n**Price Change:** 📈 0.74%\n\n**Shariah Compliance:**\n- Status: Halal\n- Compliance Score: 100/100\n\n✅ This stock is Shariah-compliant and suitable for Islamic portfolios.",
    "contextType": "stock_analysis",
    "context": {
      "symbol": "MARI",
      "company": "Mari Petroleum",
      "sector": "Energy",
      "currentPrice": 342.50,
      "priceChange": 0.74,
      "shariahStatus": "Halal",
      "complianceScore": 100
    },
    "source": "simulated",
    "rateLimit": {
      "remaining": 19,
      "resetTime": "2024-01-15T10:31:00Z"
    }
  }
}
```

**Context Types Detected:**
- `stock_analysis`: Stock price, compliance, and performance analysis
- `portfolio_compliance`: Portfolio Shariah compliance status
- `purification_calculation`: Purification amount and recommendations
- `market_insight`: Market trends and top movers
- `general_query`: General investment advice

**Examples:**

Stock Analysis:
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Analyze MARI stock"
  }'
```

Portfolio Compliance:
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Check my portfolio compliance",
    "portfolioId": 1
  }'
```

Purification Calculation:
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Calculate purification needed",
    "portfolioId": 1
  }'
```

---

### 2. Get Conversations

**GET** `/api/ai/conversations`

Retrieve user's conversation history.

**Query Parameters:**
- `limit` (optional, default: 20): Maximum number of conversations to return

**Response (200):**
```json
{
  "success": true,
  "data": {
    "conversations": [
      {
        "id": 1,
        "title": "Chat - 1/15/2024, 10:30:00 AM",
        "context_type": "stock_analysis",
        "created_at": "2024-01-15T10:30:00Z",
        "updated_at": "2024-01-15T10:35:00Z"
      },
      {
        "id": 2,
        "title": "Chat - 1/15/2024, 10:20:00 AM",
        "context_type": "portfolio_compliance",
        "created_at": "2024-01-15T10:20:00Z",
        "updated_at": "2024-01-15T10:25:00Z"
      }
    ],
    "count": 2
  }
}
```

**Example:**
```bash
curl -X GET "http://localhost:5000/api/ai/conversations?limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 3. Get Conversation Detail

**GET** `/api/ai/conversations/:conversationId`

Retrieve a specific conversation with all messages.

**Path Parameters:**
- `conversationId` (required): Conversation ID

**Response (200):**
```json
{
  "success": true,
  "data": {
    "conversation": {
      "id": 1,
      "title": "Chat - 1/15/2024, 10:30:00 AM",
      "contextType": "stock_analysis",
      "contextData": {
        "symbol": "MARI",
        "company": "Mari Petroleum"
      },
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:35:00Z"
    },
    "messages": [
      {
        "id": 1,
        "role": "user",
        "message": "Analyze MARI stock",
        "context": null,
        "responseType": "stock_analysis",
        "createdAt": "2024-01-15T10:30:00Z"
      },
      {
        "id": 2,
        "role": "assistant",
        "message": "📊 **Stock Analysis: MARI**...",
        "context": {
          "symbol": "MARI",
          "company": "Mari Petroleum"
        },
        "responseType": "stock_analysis",
        "createdAt": "2024-01-15T10:30:05Z"
      }
    ],
    "messageCount": 2
  }
}
```

**Example:**
```bash
curl -X GET http://localhost:5000/api/ai/conversations/1 \
  -H "Authorization: Bearer $TOKEN"
```

---

### 4. Delete Conversation

**DELETE** `/api/ai/conversations/:conversationId`

Delete a conversation and all its messages.

**Path Parameters:**
- `conversationId` (required): Conversation ID

**Response (200):**
```json
{
  "success": true,
  "message": "Conversation deleted successfully"
}
```

**Example:**
```bash
curl -X DELETE http://localhost:5000/api/ai/conversations/1 \
  -H "Authorization: Bearer $TOKEN"
```

---

### 5. Get Rate Limit Status

**GET** `/api/ai/rate-limit`

Check current rate limit status for the user.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "endpoint": "ai_chat",
    "used": 5,
    "limit": 20,
    "remaining": 15,
    "resetTime": "2024-01-15T10:31:00Z",
    "resetIn": 45
  }
}
```

**Example:**
```bash
curl -X GET http://localhost:5000/api/ai/rate-limit \
  -H "Authorization: Bearer $TOKEN"
```

---

### 6. Analyze Stock

**POST** `/api/ai/analyze-stock/:symbol`

Get detailed analysis for a specific stock.

**Path Parameters:**
- `symbol` (required): Stock symbol (e.g., MARI, ENGRO, LUCK)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "symbol": "MARI",
    "analysis": "📊 **Stock Analysis: MARI**\n\n**Company:** Mari Petroleum\n**Sector:** Energy\n**Current Price:** PKR 342.50\n**Price Change:** 📈 0.74%\n\n**Shariah Compliance:**\n- Status: Halal\n- Compliance Score: 100/100\n\n✅ This stock is Shariah-compliant and suitable for Islamic portfolios.",
    "context": {
      "symbol": "MARI",
      "company": "Mari Petroleum",
      "sector": "Energy",
      "currentPrice": 342.50,
      "priceChange": 0.74,
      "shariahStatus": "Halal",
      "complianceScore": 100
    },
    "rateLimit": {
      "remaining": 19,
      "resetTime": "2024-01-15T10:31:00Z"
    }
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:5000/api/ai/analyze-stock/MARI \
  -H "Authorization: Bearer $TOKEN"
```

---

### 7. Check Portfolio Compliance

**POST** `/api/ai/check-compliance/:portfolioId`

Get comprehensive compliance report for a portfolio.

**Path Parameters:**
- `portfolioId` (required): Portfolio ID

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "complianceReport": "📋 **Portfolio Compliance Report: My Investment Portfolio**\n\n**Overall Compliance:** 95.50% Halal\n\n**Holdings Breakdown:**\n- ✅ Halal: 8 holdings\n- ⚠️ Doubtful: 1 holding\n- ❌ Haram: 0 holdings\n- **Total:** 9 holdings\n\n**Compliance Status:**\n✅ Excellent - Your portfolio is highly Shariah-compliant",
    "context": {
      "portfolioId": 1,
      "portfolioName": "My Investment Portfolio",
      "totalValue": 500000,
      "halalRatio": 95.50,
      "holdingsCount": 9,
      "halalCount": 8,
      "doubtfulCount": 1,
      "haramCount": 0
    },
    "rateLimit": {
      "remaining": 18,
      "resetTime": "2024-01-15T10:31:00Z"
    }
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:5000/api/ai/check-compliance/1 \
  -H "Authorization: Bearer $TOKEN"
```

---

### 8. Calculate Purification

**POST** `/api/ai/calculate-purification/:portfolioId`

Calculate purification needed and get charity recommendations.

**Path Parameters:**
- `portfolioId` (required): Portfolio ID

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "purificationCalculation": "💰 **Purification Calculation**\n\n**Total Purification Needed:** PKR 2,500.00\n\n**Status:**\n- ✅ Completed: 2 donations\n- ⏳ Pending: 1 donation\n- 📊 Total Records: 3\n\n**Recommended Charities:**\n1. **Edhi Foundation** - Emergency Relief & Healthcare\n2. **Shaukat Khanum Memorial Cancer Hospital** - Medical Care\n3. **Akhuwat** - Microfinance & Education\n4. **Transparent Hands** - Healthcare & Education\n5. **Daraz Foundation** - Community Development",
    "context": {
      "portfolioId": 1,
      "totalPurificationNeeded": 2500,
      "recordsCount": 3,
      "completedCount": 2,
      "pendingCount": 1
    },
    "rateLimit": {
      "remaining": 17,
      "resetTime": "2024-01-15T10:31:00Z"
    }
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:5000/api/ai/calculate-purification/1 \
  -H "Authorization: Bearer $TOKEN"
```

---

## Error Responses

### 400 - Bad Request
```json
{
  "success": false,
  "message": "Message cannot be empty"
}
```

### 404 - Not Found
```json
{
  "success": false,
  "message": "Stock INVALID not found"
}
```

### 429 - Rate Limit Exceeded
```json
{
  "success": false,
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 45,
  "resetTime": "2024-01-15T10:35:00Z"
}
```

### 500 - Server Error
```json
{
  "success": false,
  "message": "Error processing chat request",
  "error": "Database connection failed"
}
```

---

## Context Detection Examples

The AI automatically detects the context of your message:

### Stock Analysis
- "Analyze MARI"
- "What's the price of ENGRO?"
- "Is LUCK a good investment?"
- "Check OGDC stock"

### Portfolio Compliance
- "Check my portfolio compliance"
- "Is my portfolio Shariah-compliant?"
- "What's my halal ratio?"
- "Show me non-compliant holdings"

### Purification Calculation
- "Calculate purification needed"
- "How much zakat do I owe?"
- "What's my purification amount?"
- "Show me purification recommendations"

### Market Insights
- "What are the top movers today?"
- "How's the KSE-100 performing?"
- "Show me market trends"
- "What's happening in the energy sector?"

### General Queries
- "How do I start investing?"
- "What's Shariah compliance?"
- "Tell me about Islamic investing"
- "How does purification work?"

---

## Conversation History

The AI maintains conversation history for context-aware responses. Each conversation:
- Stores up to 10 previous messages for context
- Includes context data (stock info, portfolio data, etc.)
- Can be retrieved and deleted by the user
- Automatically timestamps all messages

---

## OpenAI Integration

To enable real OpenAI responses instead of simulated ones:

1. Set `OPENAI_API_KEY` in `.env`:
```
OPENAI_API_KEY=sk-your-openai-api-key
```

2. The system will automatically use OpenAI's GPT-3.5-turbo model
3. Responses will be more sophisticated and context-aware
4. Falls back to simulated responses if API fails

---

## Rate Limiting Strategy

The rate limiter uses:
- **Redis Cache** for fast in-memory tracking
- **Database** for persistent records
- **Sliding Window** approach (60-second windows)
- **Automatic Cleanup** of expired records

To check rate limit status:
```bash
curl -X GET http://localhost:5000/api/ai/rate-limit \
  -H "Authorization: Bearer $TOKEN"
```

---

## Best Practices

1. **Reuse Conversations**: Pass `conversationId` to maintain context
2. **Specify Portfolio**: Include `portfolioId` for portfolio-specific queries
3. **Check Rate Limit**: Monitor remaining requests before hitting limit
4. **Handle Errors**: Implement retry logic with exponential backoff
5. **Cache Responses**: Store frequently asked questions locally

---

## Testing Workflow

```bash
# 1. Register and login
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123",
    "firstName": "Test",
    "lastName": "User"
  }' | jq -r '.data.token')

# 2. Create a portfolio
PORTFOLIO=$(curl -s -X POST http://localhost:5000/api/portfolio \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Test Portfolio",
    "description": "Test"
  }')

PORTFOLIO_ID=$(echo $PORTFOLIO | jq -r '.data.id')

# 3. Chat with AI
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Analyze MARI stock"
  }' | jq '.'

# 4. Check compliance
curl -X POST http://localhost:5000/api/ai/check-compliance/$PORTFOLIO_ID \
  -H "Authorization: Bearer $TOKEN" | jq '.'

# 5. Check rate limit
curl -X GET http://localhost:5000/api/ai/rate-limit \
  -H "Authorization: Bearer $TOKEN" | jq '.'
```

---

## Support

For issues or questions about the AI Chat API, please refer to:
- API_ENDPOINTS.md - Full endpoint documentation
- TESTING.md - Testing guide
- README.md - General project information
