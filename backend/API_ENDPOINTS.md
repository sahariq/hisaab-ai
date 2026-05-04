# HisaabAI REST API Endpoints

## Portfolio Management Endpoints

### 1. GET /api/portfolio/:id
Returns portfolio with all holdings and calculated metrics.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `id` (path) - Portfolio ID

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "userId": 1,
    "name": "My Portfolio",
    "description": "Primary investment portfolio",
    "totalValue": 720500,
    "totalInvested": 650000,
    "halalRatio": 94.2,
    "totalGain": 70500,
    "gainPercentage": 10.85,
    "holdings": [
      {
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
    ],
    "createdAt": "2024-01-10T08:00:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Calculations:**
- `totalValue` = SUM(shares × current_price) for all holdings
- `totalGain` = totalValue - totalInvested
- `gainPercentage` = (totalGain / totalInvested) × 100
- `halalRatio` = (SUM(current_value WHERE shariah_status='Halal') / totalValue) × 100

---

### 2. POST /api/portfolio
Create new portfolio for authenticated user.

**Authentication:** Required (Bearer Token)

**Request Body:**
```json
{
  "name": "My Portfolio",
  "description": "Primary investment portfolio"
}
```

**Validation:**
- `name` (required) - String, 2-255 characters
- `description` (optional) - String, max 1000 characters

**Response:**
```json
{
  "success": true,
  "message": "Portfolio created successfully",
  "data": {
    "id": 1,
    "userId": 1,
    "name": "My Portfolio",
    "description": "Primary investment portfolio",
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

**Error Responses:**
- 400 - Validation error
- 500 - Server error

---

### 3. PUT /api/portfolio/:id
Update portfolio name or settings.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `id` (path) - Portfolio ID

**Request Body:**
```json
{
  "name": "Updated Portfolio Name",
  "description": "Updated description"
}
```

**Validation:**
- `name` (optional) - String, 2-255 characters
- `description` (optional) - String, max 1000 characters

**Response:**
```json
{
  "success": true,
  "message": "Portfolio updated successfully",
  "data": {
    "id": 1,
    "userId": 1,
    "name": "Updated Portfolio Name",
    "description": "Updated description",
    "totalValue": 720500,
    "totalInvested": 650000,
    "halalRatio": 94.2,
    "totalGain": 70500,
    "gainPercentage": 10.85,
    "createdAt": "2024-01-10T08:00:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
- 400 - Validation error
- 404 - Portfolio not found
- 500 - Server error

---

### 4. DELETE /api/portfolio/:id
Soft delete portfolio and all holdings.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `id` (path) - Portfolio ID

**Response:**
```json
{
  "success": true,
  "message": "Portfolio deleted successfully"
}
```

**Notes:**
- Soft delete: `is_deleted` flag set to true
- Holdings are also soft deleted
- Data can be recovered if needed
- Audit trail is maintained

**Error Responses:**
- 404 - Portfolio not found
- 500 - Server error

---

## Holdings Management Endpoints

### 5. GET /api/portfolio/:portfolioId/holdings
Get all holdings for a portfolio.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID

**Response:**
```json
{
  "success": true,
  "data": [
    {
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
  ]
}
```

---

### 6. POST /api/portfolio/:portfolioId/holdings
Add new holding to portfolio.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID

**Request Body:**
```json
{
  "symbol": "MARI",
  "companyName": "Mari Petroleum",
  "sector": "Energy",
  "shares": 500,
  "avgCost": 340,
  "currentPrice": 342
}
```

**Validation:**
- `symbol` (required) - String, exactly 4 characters, uppercase
- `companyName` (optional) - String, max 255 characters
- `sector` (optional) - String, max 100 characters
- `shares` (required) - Positive number
- `avgCost` (required) - Positive number
- `currentPrice` (required) - Positive number

**Auto-calculated:**
- `investedAmount` = shares × avgCost
- `currentValue` = shares × currentPrice
- `gainLoss` = currentValue - investedAmount
- `gainLossPercentage` = (gainLoss / investedAmount) × 100
- `shariahStatus` - Auto-fetched from shariah_checks table
- `complianceScore` - Auto-fetched from shariah_checks table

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

---

### 7. PUT /api/portfolio/:portfolioId/holdings/:holdingId
Update holding shares or prices.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID
- `holdingId` (path) - Holding ID

**Request Body:**
```json
{
  "shares": 600,
  "avgCost": 340,
  "currentPrice": 350
}
```

**Validation:**
- `shares` (optional) - Positive number
- `avgCost` (optional) - Positive number
- `currentPrice` (optional) - Positive number

**Auto-recalculated:**
- `investedAmount` = shares × avgCost
- `currentValue` = shares × currentPrice
- `gainLoss` = currentValue - investedAmount
- `gainLossPercentage` = (gainLoss / investedAmount) × 100

**Response:**
```json
{
  "success": true,
  "message": "Holding updated successfully",
  "data": {
    "id": 1,
    "portfolioId": 1,
    "symbol": "MARI",
    "shares": 600,
    "avgCost": 340,
    "currentPrice": 350,
    "investedAmount": 204000,
    "currentValue": 210000,
    "gainLoss": 6000,
    "gainLossPercentage": 2.94,
    "shariahStatus": "Halal",
    "complianceScore": 100,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

### 8. DELETE /api/portfolio/:portfolioId/holdings/:holdingId
Remove holding from portfolio.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID
- `holdingId` (path) - Holding ID

**Response:**
```json
{
  "success": true,
  "message": "Holding deleted successfully"
}
```

**Notes:**
- Soft delete: `is_deleted` flag set to true
- Portfolio totals automatically recalculated via trigger

---

## Transactions Endpoints

### 9. GET /api/portfolio/:portfolioId/transactions
Get all transactions for a portfolio.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID

**Response:**
```json
{
  "success": true,
  "data": [
    {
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
  ]
}
```

---

### 10. POST /api/portfolio/:portfolioId/transactions
Create new transaction.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID

**Request Body:**
```json
{
  "holdingId": 1,
  "symbol": "MARI",
  "action": "BUY",
  "quantity": 500,
  "price": 340,
  "transactionDate": "2024-01-15",
  "notes": "Initial purchase"
}
```

**Validation:**
- `holdingId` (optional) - Number
- `symbol` (required) - String, 4 characters, uppercase
- `action` (required) - String, either "BUY" or "SELL"
- `quantity` (required) - Positive number
- `price` (required) - Positive number
- `transactionDate` (required) - Date
- `notes` (optional) - String, max 500 characters

**Auto-calculated:**
- `totalAmount` = quantity × price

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

---

### 11. DELETE /api/portfolio/:portfolioId/transactions/:transactionId
Delete transaction.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID
- `transactionId` (path) - Transaction ID

**Response:**
```json
{
  "success": true,
  "message": "Transaction deleted successfully"
}
```

---

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "fieldName",
      "message": "Validation error message"
    }
  ]
}
```

**Common Status Codes:**
- 200 - Success
- 201 - Created
- 400 - Bad Request (Validation Error)
- 401 - Unauthorized (Missing/Invalid Token)
- 404 - Not Found
- 409 - Conflict (Email already exists)
- 500 - Internal Server Error

---

## Authentication

All protected endpoints require Bearer token in Authorization header:

```
Authorization: Bearer <jwt_token>
```

Token obtained from:
- `POST /api/auth/register` - Returns token on registration
- `POST /api/auth/login` - Returns token on login

Token expires in 7 days by default (configurable via JWT_EXPIRY env var).
