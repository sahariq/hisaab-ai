# HisaabAI Backend

Islamic Investment Portfolio Management API

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

3. Configure database connection in `.env`

4. Run database schema:
```bash
psql -U postgres -d hisaabai -f ../database/schema.sql
```

5. Start server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `POST /api/auth/logout` - Logout (protected)

### Portfolio
- `GET /api/portfolio` - Get all portfolios (protected)
- `POST /api/portfolio` - Create portfolio (protected)
- `GET /api/portfolio/:id` - Get portfolio details (protected)
- `PUT /api/portfolio/:id` - Update portfolio (protected)
- `DELETE /api/portfolio/:id` - Delete portfolio (protected)

### Holdings
- `GET /api/portfolio/:portfolioId/holdings` - Get holdings (protected)
- `POST /api/portfolio/:portfolioId/holdings` - Add holding (protected)
- `PUT /api/portfolio/:portfolioId/holdings/:holdingId` - Update holding (protected)
- `DELETE /api/portfolio/:portfolioId/holdings/:holdingId` - Delete holding (protected)

### Transactions
- `GET /api/portfolio/:portfolioId/transactions` - Get transactions (protected)
- `POST /api/portfolio/:portfolioId/transactions` - Create transaction (protected)
- `DELETE /api/portfolio/:portfolioId/transactions/:transactionId` - Delete transaction (protected)
