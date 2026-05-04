# HisaabAI - AI Chat Quick Reference

## Quick Start

### 1. Setup
```bash
# Install dependencies
npm install

# Update database schema
psql -U postgres -d hisaabai -f database/schema.sql

# Start server
npm run dev
```

### 2. Register & Get Token
```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "TestPass123",
    "firstName": "Test",
    "lastName": "User"
  }' | jq -r '.data.token')
```

### 3. Chat with AI
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Analyze MARI stock"
  }'
```

---

## API Endpoints Summary

### Chat
- `POST /api/ai/chat` - Send message
- `GET /api/ai/conversations` - List conversations
- `GET /api/ai/conversations/:id` - Get conversation
- `DELETE /api/ai/conversations/:id` - Delete conversation
- `GET /api/ai/rate-limit` - Check rate limit

### Analysis
- `POST /api/ai/analyze-stock/:symbol` - Analyze stock
- `POST /api/ai/check-compliance/:portfolioId` - Check compliance
- `POST /api/ai/calculate-purification/:portfolioId` - Calculate purification

---

## Context Types

| Type | Trigger | Example |
|------|---------|---------|
| `stock_analysis` | Stock mention | "Analyze MARI" |
| `portfolio_compliance` | Compliance mention | "Check compliance" |
| `purification_calculation` | Purification mention | "Calculate purification" |
| `market_insight` | Market mention | "Top movers today?" |
| `general_query` | Other | "How to invest?" |

---

## Rate Limiting

- **Limit**: 20 requests/minute
- **Window**: 60 seconds
- **Check**: `GET /api/ai/rate-limit`
- **Status Code**: 429 when exceeded

---

## Stock Symbols

Available PSX stocks:
- MARI, ENGRO, LUCK, OGDC, FFC
- HBL, MCB, PPL, DGKC, CHCC

---

## Response Format

```json
{
  "success": true,
  "data": {
    "conversationId": 1,
    "message": "AI response here",
    "contextType": "stock_analysis",
    "context": { /* context data */ },
    "source": "simulated",
    "rateLimit": {
      "remaining": 19,
      "resetTime": "2024-01-15T10:31:00Z"
    }
  }
}
```

---

## Error Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad request |
| 401 | Unauthorized |
| 404 | Not found |
| 429 | Rate limit exceeded |
| 500 | Server error |

---

## Common Queries

### Stock Analysis
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message": "Analyze MARI stock"}'
```

### Portfolio Compliance
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message": "Check my portfolio compliance", "portfolioId": 1}'
```

### Purification
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message": "Calculate purification needed", "portfolioId": 1}'
```

### Market Insights
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message": "What are the top movers today?"}'
```

---

## Database Tables

### ai_conversations
- id, user_id, title, context_type, context_data, created_at, updated_at

### ai_messages
- id, conversation_id, user_id, role, message, context, response_type, created_at

### rate_limits
- id, user_id, endpoint, request_count, window_start, window_end, created_at

---

## Configuration

### .env Variables
```env
OPENAI_API_KEY=sk-your-key-here  # Optional
REDIS_HOST=localhost
REDIS_PORT=6379
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hisaabai
DB_USER=postgres
DB_PASSWORD=your_password
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Rate limit exceeded | Wait 60 seconds or check status |
| Empty response | Verify stock symbol or portfolio ID |
| Unauthorized | Check JWT token validity |
| Not found | Verify resource ID and ownership |
| OpenAI errors | Check API key and quota |

---

## Files

- `utils/aiService.js` - AI logic
- `utils/rateLimiter.js` - Rate limiting
- `controllers/aiController.js` - Request handlers
- `routes/aiRoutes.js` - Route definitions
- `database/schema.sql` - Database schema
- `AI_ENDPOINTS.md` - Full API docs
- `AI_TESTING.md` - Testing guide
- `AI_IMPLEMENTATION_SUMMARY.md` - Implementation details

---

## Testing

```bash
# Quick test
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"message": "Analyze MARI stock"}' | jq '.'

# Check rate limit
curl -X GET http://localhost:5000/api/ai/rate-limit \
  -H "Authorization: Bearer $TOKEN" | jq '.'

# List conversations
curl -X GET http://localhost:5000/api/ai/conversations \
  -H "Authorization: Bearer $TOKEN" | jq '.'
```

---

## Features

✅ Context-aware AI responses
✅ Stock analysis with Shariah compliance
✅ Portfolio compliance checking
✅ Purification calculation
✅ Market insights
✅ Conversation history
✅ Rate limiting (20/min)
✅ OpenAI integration (optional)
✅ Multi-turn conversations
✅ User isolation

---

## Performance

- Response time: 100-300ms
- Rate limit: 20 requests/minute
- Conversation history: 10 messages
- Cache TTL: 5 minutes (stock data)

---

## Support

See documentation:
- `AI_ENDPOINTS.md` - API reference
- `AI_TESTING.md` - Testing guide
- `AI_IMPLEMENTATION_SUMMARY.md` - Full details
