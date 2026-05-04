# Holdings Management Endpoints

## Overview
Complete holdings management with PSX symbol validation, Shariah compliance auto-assignment, and bulk CSV import.

---

## 1. POST /api/holdings/:portfolioId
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
  "currentPrice": 342,
  "dividendYield": 5.2
}
```

**Validation:**
- `symbol` (required) - String, exactly 4 characters, uppercase
- `companyName` (optional) - String, max 255 characters
- `sector` (optional) - String, max 100 characters
- `shares` (required) - Positive number with up to 4 decimal places
- `avgCost` (required) - Positive number with up to 2 decimal places
- `currentPrice` (optional) - Positive number with up to 2 decimal places (defaults to avgCost)
- `dividendYield` (optional) - Number between 0-100 with up to 2 decimal places

**Auto-calculated:**
- `investedAmount` = shares × avgCost
- `currentValue` = shares × currentPrice
- `gainLoss` = currentValue - investedAmount
- `gainLossPercentage` = (gainLoss / investedAmount) × 100

**Auto-fetched from shariah_checks table:**
- `shariahStatus` - Halal/Doubtful/Haram
- `complianceScore` - 0-100
- `companyName` - If not provided
- `sector` - If not provided
- `dividendYield` - If not provided

**Validations:**
- Symbol must exist in PSX database
- Symbol must not already exist in portfolio (no duplicates)
- Portfolio must belong to authenticated user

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

**Error Responses:**
- 400 - Validation error or symbol not found
- 404 - Portfolio not found
- 409 - Holding already exists for this symbol
- 500 - Server error

---

## 2. PUT /api/holdings/:portfolioId/:holdingId
Update holding shares, costs, or prices.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID
- `holdingId` (path) - Holding ID

**Request Body:**
```json
{
  "shares": 600,
  "avgCost": 340,
  "currentPrice": 350,
  "dividendYield": 5.5
}
```

**Validation:**
- At least one field must be provided
- `shares` (optional) - Positive number
- `avgCost` (optional) - Positive number
- `currentPrice` (optional) - Positive number
- `dividendYield` (optional) - Number between 0-100

**Auto-recalculated:**
- `investedAmount` = shares × avgCost
- `currentValue` = shares × currentPrice
- `gainLoss` = currentValue - investedAmount
- `gainLossPercentage` = (gainLoss / investedAmount) × 100
- Portfolio totals automatically updated via database trigger

**Response:**
```json
{
  "success": true,
  "message": "Holding updated successfully",
  "data": {
    "id": 1,
    "portfolioId": 1,
    "symbol": "MARI",
    "companyName": "Mari Petroleum",
    "sector": "Energy",
    "shares": 600,
    "avgCost": 340,
    "currentPrice": 350,
    "investedAmount": 204000,
    "currentValue": 210000,
    "gainLoss": 6000,
    "gainLossPercentage": 2.94,
    "shariahStatus": "Halal",
    "complianceScore": 100,
    "dividendYield": 5.5,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Error Responses:**
- 400 - Validation error (no fields provided)
- 404 - Portfolio or holding not found
- 500 - Server error

---

## 3. DELETE /api/holdings/:portfolioId/:holdingId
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
- Data can be recovered if needed

**Error Responses:**
- 404 - Portfolio or holding not found
- 500 - Server error

---

## 4. GET /api/holdings/:portfolioId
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

**Notes:**
- Holdings sorted by current value (descending)
- Only returns non-deleted holdings

---

## 5. POST /api/holdings/:portfolioId/import/csv
Bulk import multiple holdings from CSV file.

**Authentication:** Required (Bearer Token)

**Parameters:**
- `portfolioId` (path) - Portfolio ID

**Request:**
- Content-Type: multipart/form-data
- File field: `file` (CSV file)

**CSV Format:**

Required columns:
- `symbol` - 4-character stock symbol (uppercase)
- `shares` - Number of shares
- `avgCost` - Average cost per share

Optional columns:
- `companyName` - Company name
- `sector` - Sector name
- `currentPrice` - Current price per share
- `dividendYield` - Dividend yield percentage

**Example CSV:**
```csv
symbol,companyName,sector,shares,avgCost,currentPrice,dividendYield
MARI,Mari Petroleum,Energy,500,340,342,5.2
ENGRO,Engro Corporation,Fertilizer,300,420,425,4.5
LUCK,Lucky Cement,Cement,400,280,285,3.2
OGDC,Oil & Gas Dev Co,Energy,600,300,305,6.1
FFC,Fauji Fertilizer,Fertilizer,250,350,355,7.5
```

**cURL Example:**
```bash
curl -X POST http://localhost:5000/api/holdings/1/import/csv \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@holdings.csv"
```

**Response:**
```json
{
  "success": true,
  "message": "Bulk import completed: 5 successful, 0 failed",
  "data": {
    "totalRecords": 5,
    "successfulCount": 5,
    "failedCount": 0,
    "successful": [
      {
        "rowIndex": 2,
        "symbol": "MARI",
        "shares": 500,
        "investedAmount": 170000,
        "currentValue": 171000
      },
      {
        "rowIndex": 3,
        "symbol": "ENGRO",
        "shares": 300,
        "investedAmount": 126000,
        "currentValue": 127500
      }
    ],
    "failed": []
  }
}
```

**Partial Success Response (with errors):**
```json
{
  "success": true,
  "message": "Bulk import completed: 4 successful, 1 failed",
  "data": {
    "totalRecords": 5,
    "successfulCount": 4,
    "failedCount": 1,
    "successful": [
      {
        "rowIndex": 2,
        "symbol": "MARI",
        "shares": 500,
        "investedAmount": 170000,
        "currentValue": 171000
      }
    ],
    "failed": [
      {
        "rowIndex": 3,
        "symbol": "INVALID",
        "errors": ["Symbol INVALID not found in PSX database"]
      },
      {
        "rowIndex": 4,
        "symbol": "ENGRO",
        "errors": ["Holding for ENGRO already exists in this portfolio"]
      }
    ]
  }
}
```

**Validations:**
- File must be CSV format
- File size max 5MB
- Required columns must be present
- Symbol must exist in PSX database
- Symbol must not already exist in portfolio
- Numeric fields must be valid numbers
- Shares and costs must be positive

**Error Responses:**
- 400 - No file provided, invalid format, or CSV parsing error
- 404 - Portfolio not found
- 500 - Server error

**Notes:**
- Partial imports are allowed (successful records are saved)
- Failed records are reported with specific error messages
- Row index starts at 2 (accounting for header row)
- Duplicate symbols in CSV are allowed (each processed independently)
- Shariah status auto-fetched for each symbol
- Portfolio totals automatically updated after import

---

## PSX Symbol Validation

The system validates symbols against:
1. **shariah_checks table** - Primary source with compliance data
2. **PSX symbols list** - Fallback list of valid PSX symbols

Supported symbols include:
- Energy: MARI, OGDC, PPL, SNGP
- Fertilizer: ENGRO, FFC, FFPL
- Cement: LUCK, DGKC, CHCC
- Banking: HBL, MCB, ABL, UBL
- And many more...

---

## Shariah Status Auto-Assignment

When a holding is created or imported, the system automatically:
1. Looks up the symbol in `shariah_checks` table
2. Assigns `shariahStatus` (Halal/Doubtful/Haram)
3. Assigns `complianceScore` (0-100)
4. Fetches company name if not provided
5. Fetches sector if not provided
6. Fetches dividend yield if not provided

---

## Portfolio Totals Auto-Update

After any holding operation (create, update, delete), portfolio totals are automatically recalculated via database trigger:
- `total_value` = SUM(current_value)
- `total_invested` = SUM(invested_amount)
- `total_gain` = total_value - total_invested
- `gain_percentage` = (total_gain / total_invested) × 100
- `halal_ratio` = (SUM(current_value WHERE shariah_status='Halal') / total_value) × 100

---

## Testing Examples

### Add Single Holding
```bash
curl -X POST http://localhost:5000/api/holdings/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "symbol": "MARI",
    "companyName": "Mari Petroleum",
    "sector": "Energy",
    "shares": 500,
    "avgCost": 340,
    "currentPrice": 342,
    "dividendYield": 5.2
  }'
```

### Update Holding
```bash
curl -X PUT http://localhost:5000/api/holdings/1/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "shares": 600,
    "currentPrice": 350
  }'
```

### Delete Holding
```bash
curl -X DELETE http://localhost:5000/api/holdings/1/1 \
  -H "Authorization: Bearer $TOKEN"
```

### Get All Holdings
```bash
curl -X GET http://localhost:5000/api/holdings/1 \
  -H "Authorization: Bearer $TOKEN"
```

### Bulk Import CSV
```bash
curl -X POST http://localhost:5000/api/holdings/1/import/csv \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@holdings.csv"
```
