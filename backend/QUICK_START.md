# HisaabAI Backend - Quick Start Guide

## Installation

```bash
cd backend
npm install
```

## Database Setup

```bash
# Create database
createdb hisaabai

# Run schema
psql -U postgres -d hisaabai -f database/schema.sql
```

## Environment Setup

Create `.env` file:
```env
NODE_ENV=development
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=hisaabai
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRY=7d
CORS_ORIGIN=http://localhost:5173
REDIS_HOST=localhost
REDIS_PORT=6379
```

## Start Services

### Redis
```bash
redis-server
```

### Backend Server
```bash
npm run dev
```

Server runs on `http://localhost:5000`

## Test Server

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Quick API Test

### 1. Register User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "TestPass123",
    "firstName": "Test",
    "lastName": "User"
  }'
```

Save the token from response.

### 2. Create Portfolio
```bash
TOKEN="your_token_here"

curl -X POST http://localhost:5000/api/portfolio \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "My Portfolio",
    "description": "Test portfolio"
  }'
```

Save the portfolio ID.

### 3. Add Holding
```bash
PORTFOLIO_ID=1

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

### 4. Get Portfolio
```bash
curl -X GET http://localhost:5000/api/portfolio/$PORTFOLIO_ID \
  -H "Authorization: Bearer $TOKEN"
```

### 5. Get Visualization
```bash
curl -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation" \
  -H "Authorization: Bearer $TOKEN"
```

### 6. Chat with AI
```bash
curl -X POST http://localhost:5000/api/ai/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "message": "Analyze MARI stock"
  }'
```

---

## API Endpoints Quick Reference

### Authentication
- `POST /api/auth/register` - Register
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user

### Portfolio
- `GET /api/portfolio` - List
- `POST /api/portfolio` - Create
- `GET /api/portfolio/:id` - Get
- `PUT /api/portfolio/:id` - Update
- `DELETE /api/portfolio/:id` - Delete

### Holdings
- `POST /api/portfolio/:id/holdings` - Add
- `GET /api/portfolio/:id/holdings` - List
- `PUT /api/portfolio/:id/holdings/:holdingId` - Update
- `DELETE /api/portfolio/:id/holdings/:holdingId` - Delete

### Shariah
- `POST /api/shariah/check/:symbol` - Check stock
- `GET /api/shariah/portfolio/:id` - Check portfolio

### Purification
- `POST /api/purification/:id/calculate` - Calculate
- `POST /api/purification/:id/record` - Record

### Market
- `GET /api/market/live/:symbol` - Live price
- `GET /api/market/kse100` - KSE-100
- `GET /api/market/top-movers` - Top movers

### AI Chat
- `POST /api/ai/chat` - Send message
- `GET /api/ai/conversations` - List
- `GET /api/ai/rate-limit` - Rate limit

### Visualization
- `GET /api/visualization/:id/performance` - Performance
- `GET /api/visualization/:id/allocation` - Allocation
- `GET /api/visualization/:id/dashboard` - Dashboard

---

## WebSocket Connection

### Connect
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: {
    token: 'your_jwt_token'
  }
});

socket.on('connection:success', (data) => {
  console.log('Connected:', data);
});
```

### Subscribe to Portfolio
```javascript
socket.emit('portfolio:subscribe', { portfolioId: 1 });

socket.on('portfolio:update', (data) => {
  console.log('Portfolio updated:', data);
});
```

### Subscribe to Stock
```javascript
socket.emit('stock:subscribe', { symbol: 'MARI' });

socket.on('stock:update', (data) => {
  console.log('Stock updated:', data);
});
```

### Listen to Market Live
```javascript
socket.on('market:live', (data) => {
  console.log('Market data:', data);
});
```

---

## Common Tasks

### Add Multiple Holdings
```bash
for symbol in MARI ENGRO LUCK; do
  curl -X POST http://localhost:5000/api/portfolio/1/holdings \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '{
      "symbol": "'$symbol'",
      "companyName": "Company",
      "sector": "Energy",
      "shares": 100,
      "avgCost": 300,
      "currentPrice": 310
    }'
done
```

### Get All Analytics
```bash
curl -X GET "http://localhost:5000/api/visualization/1/dashboard?period=1m" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
```

### Check Rate Limit
```bash
curl -X GET http://localhost:5000/api/ai/rate-limit \
  -H "Authorization: Bearer $TOKEN" | jq '.data'
```

---

## Troubleshooting

### Port Already in Use
```bash
# Change PORT in .env or kill process
lsof -i :5000
kill -9 <PID>
```

### Database Connection Error
```bash
# Check PostgreSQL is running
psql -U postgres -d hisaabai -c "SELECT 1"
```

### Redis Connection Error
```bash
# Check Redis is running
redis-cli ping
```

### JWT Token Expired
```bash
# Get new token by logging in again
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "TestPass123"
  }'
```

---

## Development Commands

```bash
# Start development server
npm run dev

# Run tests
npm test

# Check dependencies
npm list

# Update dependencies
npm update

# Audit security
npm audit
```

---

## File Structure

```
backend/
├── config/              # Configuration files
│   ├── database.js
│   ├── redis.js
│   └── socket.js
├── controllers/         # Request handlers
├── routes/             # Route definitions
├── middleware/         # Express middleware
├── utils/              # Utility functions
├── validators/         # Input validators
├── jobs/               # Background jobs
├── database/           # Database schema
└── server.js           # Main entry point
```

---

## Key Files

- `server.js` - Main server file
- `database/schema.sql` - Database schema
- `.env.example` - Environment template
- `package.json` - Dependencies

---

## Documentation

- `IMPLEMENTATION_COMPLETE.md` - Full implementation details
- `API_ENDPOINTS.md` - API reference
- `TESTING.md` - Testing guide
- `VISUALIZATION_ENDPOINTS.md` - Visualization API

---

## Support

For detailed information, see:
- API documentation files
- Testing guides
- Implementation summaries

---

## Next Steps

1. ✅ Backend setup complete
2. ⏭️ Frontend setup (React + Vite)
3. ⏭️ Connect frontend to backend
4. ⏭️ Deploy to production

---

## Quick Links

- Health Check: `http://localhost:5000/health`
- API Docs: See `API_ENDPOINTS.md`
- Test Guide: See `TESTING.md`
- WebSocket: `ws://localhost:5000`

---

Happy coding! 🚀
