# HisaabAI API Testing Guide

## Setup

1. Start the backend server:
```bash
npm run dev
```

2. Server runs on `http://localhost:5000`

---

## Authentication Tests

### 1. Register User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123",
    "firstName": "Ahmed",
    "lastName": "Khan",
    "phone": "+92-300-1234567",
    "country": "Pakistan"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "firstName": "Ahmed",
      "lastName": "Khan",
      "phone": "+92-300-1234567",
      "country": "Pakistan",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### 2. Login User

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "firstName": "Ahmed",
      "lastName": "Khan"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Save the token for subsequent requests:**
```bash
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

### 3. Get Current User

```bash
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"
```

---

## Portfolio Tests

### 4. Create Portfolio

```bash
curl -X POST http://localhost:5000/api/portfolio \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "My Investment Portfolio",
    "description": "Primary Shariah-compliant portfolio"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Portfolio created successfully",
  "data": {
    "id": 1,
    "userId": 1,
    "name": "My Investment Portfolio",
    "description": "Primary Shariah-compliant portfolio",
    "totalValue": 0,
    "totalInvested": 0,
    "halalRatio": 0,
    "totalGain": 0,
    "gainPercentage": 0,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Save portfolio ID:**
```bash
PORTFOLIO_ID=1
```

---

### 5. Get All Portfolios

```bash
curl -X GET http://localhost:5000/api/portfolio \
  -H "Authorization: Bearer $TOKEN"
```

---

### 6. Get Portfolio by ID

```bash
curl -X GET http://localhost:5000/api/portfolio/$PORTFOLIO_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Response includes:**
- Portfolio details
- All holdings with calculations
- Total value, gain, halal ratio

---

### 7. Update Portfolio

```bash
curl -X PUT http://localhost:5000/api/portfolio/$PORTFOLIO_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Updated Portfolio Name",
    "description": "Updated description"
  }'
```

---

### 8. Delete Portfolio

```bash
curl -X DELETE http://localhost:5000/api/portfolio/$PORTFOLIO_ID \
  -H "Authorization: Bearer $TOKEN"
```

---

## Holdings Tests

### 9. Add Holding to Portfolio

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

**Response:**
```json
{
  "success": true,
  "message": "Holding created successfully",
  "data": {
    "id": 1,
    "portfolioId": 1,
    "symbol": "MARI",
    "companyName": "Mari Petroleum",
    "sector": "Energy",
    "shares": 500,
    "avgCost": 340,
    "currentPrice": 342,
    "investedAmount": 170000,
    "currentValue": 171000,
    "gainLoss": 1000,
    "gainLossPercentage": 0.59,
    "shariahStatus": "Halal",
    "complianceScore": 100,
    "dividendYield": 5.2,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Save holding ID:**
```bash
HOLDING_ID=1
```

---

### 10. Get All Holdings

```bash
curl -X GET http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings \
  -H "Authorization: Bearer $TOKEN"
```

---

### 11. Update Holding

```bash
curl -X PUT http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings/$HOLDING_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "shares": 600,
    "avgCost": 340,
    "currentPrice": 350
  }'
```

---

### 12. Delete Holding

```bash
curl -X DELETE http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings/$HOLDING_ID \
  -H "Authorization: Bearer $TOKEN"
```

---

## Transactions Tests

### 13. Create Transaction

```bash
curl -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "holdingId": 1,
    "symbol": "MARI",
    "action": "BUY",
    "quantity": 500,
    "price": 340,
    "transactionDate": "2024-01-15",
    "notes": "Initial purchase"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Transaction created successfully",
  "data": {
    "id": 1,
    "portfolioId": 1,
    "holdingId": 1,
    "symbol": "MARI",
    "action": "BUY",
    "quantity": 500,
    "price": 340,
    "totalAmount": 170000,
    "transactionDate": "2024-01-15",
    "notes": "Initial purchase",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Save transaction ID:**
```bash
TRANSACTION_ID=1
```

---

### 14. Get All Transactions

```bash
curl -X GET http://localhost:5000/api/portfolio/$PORTFOLIO_ID/transactions \
  -H "Authorization: Bearer $TOKEN"
```

---

### 15. Delete Transaction

```bash
curl -X DELETE http://localhost:5000/api/portfolio/$PORTFOLIO_ID/transactions/$TRANSACTION_ID \
  -H "Authorization: Bearer $TOKEN"
```

---

## Complete Test Workflow

Run these commands in sequence to test the full workflow:

```bash
# 1. Register
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123",
    "firstName": "Test",
    "lastName": "User"
  }' | jq -r '.data.token')

echo "Token: $TOKEN"

# 2. Create Portfolio
PORTFOLIO=$(curl -s -X POST http://localhost:5000/api/portfolio \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Test Portfolio",
    "description": "Test portfolio"
  }')

PORTFOLIO_ID=$(echo $PORTFOLIO | jq -r '.data.id')
echo "Portfolio ID: $PORTFOLIO_ID"

# 3. Add Holdings
HOLDING=$(curl -s -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "symbol": "MARI",
    "companyName": "Mari Petroleum",
    "sector": "Energy",
    "shares": 500,
    "avgCost": 340,
    "currentPrice": 342
  }')

HOLDING_ID=$(echo $HOLDING | jq -r '.data.id')
echo "Holding ID: $HOLDING_ID"

# 4. Get Portfolio with Holdings
curl -s -X GET http://localhost:5000/api/portfolio/$PORTFOLIO_ID \
  -H "Authorization: Bearer $TOKEN" | jq '.'

# 5. Create Transaction
curl -s -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "symbol": "MARI",
    "action": "BUY",
    "quantity": 500,
    "price": 340,
    "transactionDate": "2024-01-15"
  }' | jq '.'
```

---

## Validation Examples

### Invalid Email
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "invalid-email",
    "password": "SecurePass123",
    "firstName": "Ahmed",
    "lastName": "Khan"
  }'
```

**Response:**
```json
{
  "success": false,
  "message": "Validation error",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email address"
    }
  ]
}
```

### Weak Password
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "weak",
    "firstName": "Ahmed",
    "lastName": "Khan"
  }'
```

**Response:**
```json
{
  "success": false,
  "message": "Validation error",
  "errors": [
    {
      "field": "password",
      "message": "Password must be at least 8 characters long"
    },
    {
      "field": "password",
      "message": "Password must contain uppercase, lowercase, and numbers"
    }
  ]
}
```

---

## Using Postman

1. Import the collection from `backend/postman_collection.json`
2. Set environment variables:
   - `BASE_URL`: http://localhost:5000
   - `TOKEN`: (auto-populated after login)
   - `PORTFOLIO_ID`: (auto-populated after portfolio creation)
   - `HOLDING_ID`: (auto-populated after holding creation)

3. Run requests in order
