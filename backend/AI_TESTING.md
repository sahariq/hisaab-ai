# HisaabAI - AI Chat Testing Guide

## Setup

1. Ensure PostgreSQL is running with the HisaabAI database
2. Run database migrations to create AI tables:
```bash
psql -U postgres -d hisaabai -f database/schema.sql
```

3. Start the backend server:
```bash
npm run dev
```

4. Server runs on `http://localhost:5000`

---

## Quick Start Test

### 1. Register User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "aitest@example.com",
    "password": "TestPass123",
    "firstName": "AI",
    "lastName": "Tester"
  }'
```

**Save the token:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### 2. Create Portfolio

```bash
curl -X POST http://localhost:5000/api/portfolio \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "AI Test Portfolio",
    "description": "Portfolio for testing AI features"
  }'
```

**Save portfolio ID:**
```bash
PORTFOLIO_ID=1
```

---

### 3. Add Holdings

```bash
curl -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "symbol": "MARI",
    "companyName": "Mari Petroleum",
    "sector": "Energy",
    "shares": 500,
    "avgCost": 340,
    "currentPrice": 342
  }'
```

---

## AI Chat Tests

### Test 1: Stock Analysis

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Analyze MARI stock"
  }'
```

**Expected Response:**
- Status: 200
- Contains stock analysis with price, compliance score, and recommendation
- `contextType`: "stock_analysis"
- `source`: "simulated" (or "openai" if API key configured)

**Verify:**
- ✅ Message is returned
- ✅ Context includes MARI stock data
- ✅ Shariah status is shown
- ✅ Rate limit remaining is decremented

---

### Test 2: Portfolio Compliance Check

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Check my portfolio compliance",
    "portfolioId": '$PORTFOLIO_ID'
  }'
```

**Expected Response:**
- Status: 200
- Contains portfolio compliance report
- `contextType`: "portfolio_compliance"
- Shows halal ratio and holdings breakdown

**Verify:**
- ✅ Portfolio data is retrieved
- ✅ Compliance percentage is shown
- ✅ Holdings breakdown is accurate
- ✅ Recommendations are provided

---

### Test 3: Purification Calculation

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Calculate purification needed",
    "portfolioId": '$PORTFOLIO_ID'
  }'
```

**Expected Response:**
- Status: 200
- Contains purification calculation
- `contextType`: "purification_calculation"
- Shows recommended charities

**Verify:**
- ✅ Purification amount is calculated
- ✅ Charity recommendations are provided
- ✅ Status breakdown is shown

---

### Test 4: Market Insights

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "What are the top movers today?"
  }'
```

**Expected Response:**
- Status: 200
- Contains market insights
- `contextType`: "market_insight"
- Shows top gainers and losers

**Verify:**
- ✅ Market data is provided
- ✅ Top movers are listed
- ✅ Shariah-compliant opportunities highlighted

---

### Test 5: General Query

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "How do I start investing?"
  }'
```

**Expected Response:**
- Status: 200
- Contains general investment advice
- `contextType`: "general_query"

**Verify:**
- ✅ Response is helpful and relevant
- ✅ No specific context required

---

## Conversation Management Tests

### Test 6: Get Conversations

**Request:**
```bash
curl -X GET http://localhost:5000/api/ai/conversations \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 200
- Array of conversations
- Each conversation has id, title, context_type, created_at, updated_at

**Verify:**
- ✅ All previous conversations are listed
- ✅ Conversations are ordered by most recent first
- ✅ Limit parameter works (test with ?limit=5)

---

### Test 7: Get Conversation Detail

**Request:**
```bash
curl -X GET http://localhost:5000/api/ai/conversations/1 \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 200
- Conversation details with all messages
- Messages array with role, message, context, createdAt

**Verify:**
- ✅ All messages in conversation are retrieved
- ✅ Messages are in chronological order
- ✅ Context data is preserved

---

### Test 8: Delete Conversation

**Request:**
```bash
curl -X DELETE http://localhost:5000/api/ai/conversations/1 \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 200
- Success message

**Verify:**
- ✅ Conversation is deleted
- ✅ Subsequent GET returns 404

---

## Rate Limiting Tests

### Test 9: Check Rate Limit Status

**Request:**
```bash
curl -X GET http://localhost:5000/api/ai/rate-limit \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 200
- Shows used, limit, remaining, resetTime, resetIn

**Verify:**
- ✅ Remaining count decreases with each request
- ✅ Reset time is accurate
- ✅ Limit is 20 requests per minute

---

### Test 10: Rate Limit Enforcement

**Request (send 21 requests rapidly):**
```bash
for i in {1..21}; do
  curl -X POST http://localhost:5000/api/ai/chat \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '{
      "message": "Test message '$i'"
    }'
  echo "Request $i sent"
done
```

**Expected Response:**
- First 20 requests: Status 200
- 21st request: Status 429 (Too Many Requests)
- Error message: "Rate limit exceeded"
- `retryAfter`: Time in seconds to wait

**Verify:**
- ✅ Rate limit is enforced at 20 requests
- ✅ 429 status code is returned
- ✅ Retry-After header is provided
- ✅ Limit resets after 60 seconds

---

## Specific Analysis Endpoints Tests

### Test 11: Analyze Stock Endpoint

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/analyze-stock/ENGRO \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 200
- Detailed stock analysis
- Context includes ENGRO data

**Verify:**
- ✅ Stock symbol is validated
- ✅ Analysis is provided
- ✅ Rate limit is applied

---

### Test 12: Check Compliance Endpoint

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/check-compliance/$PORTFOLIO_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 200
- Compliance report
- Context includes portfolio data

**Verify:**
- ✅ Portfolio ownership is verified
- ✅ Compliance data is accurate
- ✅ Rate limit is applied

---

### Test 13: Calculate Purification Endpoint

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/calculate-purification/$PORTFOLIO_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 200
- Purification calculation
- Context includes purification data

**Verify:**
- ✅ Portfolio ownership is verified
- ✅ Purification amount is calculated
- ✅ Charity recommendations provided

---

## Error Handling Tests

### Test 14: Empty Message

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": ""
  }'
```

**Expected Response:**
- Status: 400
- Error: "Message cannot be empty"

---

### Test 15: Invalid Stock Symbol

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/analyze-stock/INVALID \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 404
- Error: "Stock INVALID not found"

---

### Test 16: Invalid Portfolio ID

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/check-compliance/99999 \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 404
- Error: "Portfolio not found"

---

### Test 17: Unauthorized Access

**Request (without token):**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Test"
  }'
```

**Expected Response:**
- Status: 401
- Error: "Unauthorized"

---

### Test 18: Invalid Token

**Request:**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer invalid_token" \
  -d '{
    "message": "Test"
  }'
```

**Expected Response:**
- Status: 401
- Error: "Invalid token"

---

## Conversation History Tests

### Test 19: Multi-turn Conversation

**Request 1:**
```bash
RESPONSE1=$(curl -s -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Analyze MARI stock"
  }')

CONV_ID=$(echo $RESPONSE1 | jq -r '.data.conversationId')
```

**Request 2 (same conversation):**
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "What about ENGRO?",
    "conversationId": '$CONV_ID'
  }'
```

**Verify:**
- ✅ Same conversationId is used
- ✅ Conversation history is maintained
- ✅ Context is preserved across messages

---

## Performance Tests

### Test 20: Concurrent Requests

**Request (5 concurrent requests):**
```bash
for i in {1..5}; do
  curl -X POST http://localhost:5000/api/ai/chat \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '{
      "message": "Test message '$i'"
    }' &
done
wait
```

**Verify:**
- ✅ All requests complete successfully
- ✅ Rate limit is correctly applied
- ✅ No race conditions

---

## Database Tests

### Test 21: Verify Database Records

**Check conversations table:**
```bash
psql -U postgres -d hisaabai -c "SELECT * FROM ai_conversations LIMIT 5;"
```

**Check messages table:**
```bash
psql -U postgres -d hisaabai -c "SELECT * FROM ai_messages LIMIT 10;"
```

**Check rate limits table:**
```bash
psql -U postgres -d hisaabai -c "SELECT * FROM rate_limits WHERE user_id = 1;"
```

**Verify:**
- ✅ Conversations are stored correctly
- ✅ Messages are linked to conversations
- ✅ Rate limit records are created
- ✅ Timestamps are accurate

---

## OpenAI Integration Test

### Test 22: Enable OpenAI (Optional)

1. Set `OPENAI_API_KEY` in `.env`:
```
OPENAI_API_KEY=sk-your-key-here
```

2. Restart server:
```bash
npm run dev
```

3. Send a chat request:
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Analyze MARI stock"
  }'
```

**Verify:**
- ✅ Response source is "openai"
- ✅ Response is more sophisticated
- ✅ Falls back to simulated if API fails

---

## Complete Test Workflow Script

```bash
#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "🚀 Starting HisaabAI AI Chat Tests"

# 1. Register
echo -e "\n${GREEN}Test 1: Register User${NC}"
REGISTER=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "aitest'$(date +%s)'@example.com",
    "password": "TestPass123",
    "firstName": "AI",
    "lastName": "Tester"
  }')

TOKEN=$(echo $REGISTER | jq -r '.data.token')
echo "Token: $TOKEN"

# 2. Create Portfolio
echo -e "\n${GREEN}Test 2: Create Portfolio${NC}"
PORTFOLIO=$(curl -s -X POST http://localhost:5000/api/portfolio \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "AI Test Portfolio",
    "description": "Test"
  }')

PORTFOLIO_ID=$(echo $PORTFOLIO | jq -r '.data.id')
echo "Portfolio ID: $PORTFOLIO_ID"

# 3. Add Holdings
echo -e "\n${GREEN}Test 3: Add Holdings${NC}"
curl -s -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "symbol": "MARI",
    "companyName": "Mari Petroleum",
    "sector": "Energy",
    "shares": 500,
    "avgCost": 340,
    "currentPrice": 342
  }' | jq '.success'

# 4. Stock Analysis
echo -e "\n${GREEN}Test 4: Stock Analysis${NC}"
curl -s -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Analyze MARI stock"
  }' | jq '.data.contextType'

# 5. Portfolio Compliance
echo -e "\n${GREEN}Test 5: Portfolio Compliance${NC}"
curl -s -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Check my portfolio compliance",
    "portfolioId": '$PORTFOLIO_ID'
  }' | jq '.data.contextType'

# 6. Rate Limit Status
echo -e "\n${GREEN}Test 6: Rate Limit Status${NC}"
curl -s -X GET http://localhost:5000/api/ai/rate-limit \
  -H "Authorization: Bearer $TOKEN" | jq '.data.remaining'

# 7. Get Conversations
echo -e "\n${GREEN}Test 7: Get Conversations${NC}"
curl -s -X GET http://localhost:5000/api/ai/conversations \
  -H "Authorization: Bearer $TOKEN" | jq '.data.count'

echo -e "\n${GREEN}✅ All tests completed!${NC}"
```

---

## Troubleshooting

### Issue: "Rate limit exceeded" on first request
- **Cause**: Previous rate limit records not cleaned up
- **Solution**: Run cleanup: `DELETE FROM rate_limits WHERE window_end < CURRENT_TIMESTAMP;`

### Issue: "Conversation not found"
- **Cause**: Conversation belongs to different user
- **Solution**: Verify conversationId and user ownership

### Issue: Empty AI response
- **Cause**: Context not detected properly
- **Solution**: Check message format and ensure stock symbols are valid

### Issue: OpenAI API errors
- **Cause**: Invalid API key or rate limit
- **Solution**: Check OPENAI_API_KEY and verify API quota

---

## Performance Benchmarks

Expected response times:
- Stock Analysis: 100-200ms
- Portfolio Compliance: 150-300ms
- Purification Calculation: 100-200ms
- Rate Limit Check: 10-50ms

---

## Notes

- All tests assume PostgreSQL is running and schema is initialized
- Rate limit window is 60 seconds
- Conversation history is limited to 10 previous messages for context
- Simulated responses are used by default (no OpenAI API key required)
- All timestamps are in UTC
