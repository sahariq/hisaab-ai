# HisaabAI - Portfolio Visualization Testing Guide

## Setup

1. Ensure PostgreSQL is running with HisaabAI database
2. Ensure Redis is running for caching
3. Start the backend server:
```bash
npm run dev
```

---

## Quick Start Test

### 1. Register and Create Portfolio

```bash
# Register
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "viztest@example.com",
    "password": "TestPass123",
    "firstName": "Viz",
    "lastName": "Tester"
  }' | jq -r '.data.token')

# Create portfolio
PORTFOLIO=$(curl -s -X POST http://localhost:5000/api/portfolio \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Visualization Test Portfolio",
    "description": "For testing visualization endpoints"
  }')

PORTFOLIO_ID=$(echo $PORTFOLIO | jq -r '.data.id')
echo "Portfolio ID: $PORTFOLIO_ID"
```

### 2. Add Holdings

```bash
# Add Energy sector holding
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

# Add Fertilizer sector holding
curl -s -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "symbol": "ENGRO",
    "companyName": "Engro Corporation",
    "sector": "Fertilizer",
    "shares": 300,
    "avgCost": 390,
    "currentPrice": 392
  }' | jq '.success'

# Add Cement sector holding
curl -s -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "symbol": "LUCK",
    "companyName": "Lucky Cement",
    "sector": "Cement",
    "shares": 200,
    "avgCost": 245,
    "currentPrice": 246
  }' | jq '.success'
```

---

## Visualization Endpoint Tests

### Test 1: Portfolio Performance (1 Month)

**Request:**
```bash
curl -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/performance?period=1m" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
```

**Expected Response:**
- Status: 200
- Contains performance data array
- Each data point has: date, value, gain, changePercentage
- Summary includes: startDate, endDate, startValue, endValue, minValue, maxValue, avgValue

**Verify:**
- ✅ Data points are in chronological order
- ✅ Values are positive numbers
- ✅ Change percentages are calculated correctly
- ✅ Summary statistics are accurate

---

### Test 2: Portfolio Performance (3 Months)

**Request:**
```bash
curl -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/performance?period=3m" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.performance | length'
```

**Expected Response:**
- Status: 200
- More data points than 1m period
- Approximately 90 data points (3 months)

---

### Test 3: Portfolio Performance (All Time)

**Request:**
```bash
curl -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/performance?period=all" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.summary'
```

**Expected Response:**
- Status: 200
- Complete performance history
- Summary shows full range of portfolio values

---

### Test 4: Portfolio Allocation

**Request:**
```bash
curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation \
  -H "Authorization: Bearer $TOKEN" | jq '.'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "allocation": [
      {
        "sector": "Energy",
        "value": 171000,
        "percentage": 50.29,
        "holdingCount": 1,
        "avgCompliance": 100,
        "color": "#FF6370"
      },
      {
        "sector": "Fertilizer",
        "value": 117600,
        "percentage": 34.51,
        "holdingCount": 1,
        "avgCompliance": 98,
        "color": "#FEADF0"
      },
      {
        "sector": "Cement",
        "value": 49200,
        "percentage": 14.45,
        "holdingCount": 1,
        "avgCompliance": 100,
        "color": "#4ADE80"
      }
    ],
    "summary": {
      "totalValue": 337800,
      "totalHoldings": 3,
      "sectorCount": 3,
      "topSector": "Energy",
      "topSectorPercentage": 50.29
    }
  }
}
```

**Verify:**
- ✅ All sectors are represented
- ✅ Percentages sum to 100%
- ✅ Colors are assigned correctly
- ✅ Holding counts are accurate

---

### Test 5: Shariah Breakdown

**Request:**
```bash
curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/shariah-breakdown \
  -H "Authorization: Bearer $TOKEN" | jq '.data.breakdown'
```

**Expected Response:**
```json
[
  {
    "status": "Halal",
    "value": 337800,
    "percentage": 100,
    "holdingCount": 3,
    "avgCompliance": 99.33,
    "color": "#4ADE80"
  }
]
```

**Verify:**
- ✅ Status values are Halal, Doubtful, or Haram
- ✅ Percentages sum to 100%
- ✅ Compliance scores are between 0-100
- ✅ Colors match status

---

### Test 6: Top Holdings

**Request:**
```bash
curl -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/top-holdings?limit=5" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.topHoldings'
```

**Expected Response:**
```json
[
  {
    "id": 1,
    "symbol": "MARI",
    "companyName": "Mari Petroleum",
    "sector": "Energy",
    "shares": 500,
    "currentPrice": 342,
    "value": 171000,
    "percentage": 50.29,
    "gainLoss": 1000,
    "gainLossPercentage": 0.59,
    "shariahStatus": "Halal",
    "complianceScore": 100
  }
]
```

**Verify:**
- ✅ Holdings are sorted by value (descending)
- ✅ Percentages are calculated correctly
- ✅ Gain/loss calculations are accurate
- ✅ Limit parameter works (test with different values)

---

### Test 7: Portfolio Statistics

**Request:**
```bash
curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/statistics \
  -H "Authorization: Bearer $TOKEN" | jq '.data'
```

**Expected Response:**
```json
{
  "portfolioId": 1,
  "portfolioName": "Visualization Test Portfolio",
  "totalValue": 337800,
  "totalInvested": 335000,
  "totalGain": 2800,
  "gainPercentage": 0.84,
  "halalRatio": 100,
  "totalHoldings": 3,
  "sectorCount": 3,
  "halalCount": 3,
  "doubtfulCount": 0,
  "haramCount": 0,
  "bestPerformer": 0.82,
  "worstPerformer": 0.41,
  "avgCompliance": 99.33,
  "transactionCount": 0
}
```

**Verify:**
- ✅ All statistics are calculated correctly
- ✅ Totals match portfolio data
- ✅ Percentages are accurate
- ✅ Compliance scores are valid

---

### Test 8: Risk Metrics

**Request:**
```bash
curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/risk-metrics \
  -H "Authorization: Bearer $TOKEN" | jq '.data'
```

**Expected Response:**
```json
{
  "portfolioId": 1,
  "volatility": 0.18,
  "concentration": 25.29,
  "shariahRisk": 0,
  "riskScore": 7.59,
  "overallRisk": "Low",
  "holdingCount": 3
}
```

**Verify:**
- ✅ Volatility is non-negative
- ✅ Concentration is between 0-100
- ✅ Shariah risk is between 0-100
- ✅ Risk score is between 0-100
- ✅ Overall risk is one of: Low, Medium, High, Very High

---

### Test 9: Portfolio Dashboard

**Request:**
```bash
curl -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/dashboard?period=1m" \
  -H "Authorization: Bearer $TOKEN" | jq '.data | keys'
```

**Expected Response:**
```json
[
  "allocation",
  "performance",
  "portfolio",
  "riskMetrics",
  "shariahBreakdown",
  "statistics",
  "topHoldings"
]
```

**Verify:**
- ✅ All sections are included
- ✅ Performance data matches period parameter
- ✅ All data is consistent across sections

---

### Test 10: Portfolio Comparison

**Request:**
```bash
curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/comparison \
  -H "Authorization: Bearer $TOKEN" | jq '.data'
```

**Expected Response:**
```json
{
  "portfolio": {
    "gainPercentage": 0.84,
    "halalRatio": 100,
    "volatility": 0.18,
    "concentration": 25.29
  },
  "benchmarks": {
    "avgGainPercentage": 8.5,
    "avgHalalRatio": 75,
    "avgVolatility": 12.5,
    "avgConcentration": 15
  },
  "performance": {
    "gainVsBenchmark": -7.66,
    "halalVsBenchmark": 25,
    "volatilityVsBenchmark": -12.32,
    "concentrationVsBenchmark": 10.29
  }
}
```

**Verify:**
- ✅ Portfolio metrics are present
- ✅ Benchmarks are reasonable
- ✅ Performance differences are calculated correctly

---

## Caching Tests

### Test 11: Cache Hit

**Request (first call):**
```bash
time curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation \
  -H "Authorization: Bearer $TOKEN" > /dev/null
```

**Request (second call - should be faster):**
```bash
time curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation \
  -H "Authorization: Bearer $TOKEN" > /dev/null
```

**Verify:**
- ✅ Second call is significantly faster (cache hit)
- ✅ Response data is identical

---

### Test 12: Cache Expiration

**Request (after 1 hour):**
```bash
# Wait 1 hour or manually clear cache
sleep 3600

curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation \
  -H "Authorization: Bearer $TOKEN" | jq '.data.allocation[0].value'
```

**Verify:**
- ✅ Cache is refreshed after 1 hour
- ✅ New data is fetched from database

---

## Error Handling Tests

### Test 13: Invalid Period

**Request:**
```bash
curl -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/performance?period=invalid" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 400
- Error: "Invalid period. Valid values: 1m, 3m, 6m, 1y, all"

---

### Test 14: Invalid Portfolio ID

**Request:**
```bash
curl -X GET http://localhost:5000/api/visualization/99999/allocation \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
- Status: 404
- Error: "Portfolio not found"

---

### Test 15: Unauthorized Access

**Request (without token):**
```bash
curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation
```

**Expected Response:**
- Status: 401
- Error: "Unauthorized"

---

### Test 16: Invalid Token

**Request:**
```bash
curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation \
  -H "Authorization: Bearer invalid_token"
```

**Expected Response:**
- Status: 401
- Error: "Invalid token"

---

## Performance Tests

### Test 17: Large Portfolio

**Setup:**
```bash
# Add 50 holdings to portfolio
for i in {1..50}; do
  curl -s -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '{
      "symbol": "MARI",
      "companyName": "Mari Petroleum",
      "sector": "Energy",
      "shares": 100,
      "avgCost": 340,
      "currentPrice": 342
    }' > /dev/null
done
```

**Request:**
```bash
time curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/dashboard \
  -H "Authorization: Bearer $TOKEN" > /dev/null
```

**Verify:**
- ✅ Response time is under 1 second
- ✅ All data is returned correctly
- ✅ No timeout errors

---

### Test 18: Concurrent Requests

**Request (5 concurrent requests):**
```bash
for i in {1..5}; do
  curl -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation \
    -H "Authorization: Bearer $TOKEN" &
done
wait
```

**Verify:**
- ✅ All requests complete successfully
- ✅ No race conditions
- ✅ Cache is properly managed

---

## Database Tests

### Test 19: Verify Cache Keys

**Check Redis:**
```bash
redis-cli KEYS "portfolio_*"
```

**Expected Output:**
```
portfolio_allocation:1
portfolio_performance:1:1m
portfolio_shariah_breakdown:1
portfolio_stats:1
portfolio_risk_metrics:1
portfolio_top_holdings:1:5
```

---

### Test 20: Verify Data Consistency

**Check portfolio totals:**
```bash
psql -U postgres -d hisaabai -c "
  SELECT 
    p.id,
    p.total_value,
    SUM(h.current_value) as calculated_value
  FROM portfolios p
  LEFT JOIN holdings h ON p.id = h.portfolio_id AND h.is_deleted = false
  WHERE p.id = $PORTFOLIO_ID
  GROUP BY p.id, p.total_value;
"
```

**Verify:**
- ✅ Portfolio total_value matches sum of holdings
- ✅ All calculations are consistent

---

## Complete Test Workflow Script

```bash
#!/bin/bash

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

echo "🚀 Starting Portfolio Visualization Tests"

# 1. Register
echo -e "\n${GREEN}Test 1: Register User${NC}"
REGISTER=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "viztest'$(date +%s)'@example.com",
    "password": "TestPass123",
    "firstName": "Viz",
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
    "name": "Visualization Test Portfolio",
    "description": "Test"
  }')

PORTFOLIO_ID=$(echo $PORTFOLIO | jq -r '.data.id')
echo "Portfolio ID: $PORTFOLIO_ID"

# 3. Add Holdings
echo -e "\n${GREEN}Test 3: Add Holdings${NC}"
for symbol in MARI ENGRO LUCK; do
  curl -s -X POST http://localhost:5000/api/portfolio/$PORTFOLIO_ID/holdings \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '{
      "symbol": "'$symbol'",
      "companyName": "Test Company",
      "sector": "Energy",
      "shares": 100,
      "avgCost": 300,
      "currentPrice": 310
    }' > /dev/null
done
echo "✅ Holdings added"

# 4. Test Performance
echo -e "\n${GREEN}Test 4: Portfolio Performance${NC}"
curl -s -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/performance?period=1m" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.dataPoints'

# 5. Test Allocation
echo -e "\n${GREEN}Test 5: Portfolio Allocation${NC}"
curl -s -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/allocation \
  -H "Authorization: Bearer $TOKEN" | jq '.data.summary'

# 6. Test Shariah Breakdown
echo -e "\n${GREEN}Test 6: Shariah Breakdown${NC}"
curl -s -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/shariah-breakdown \
  -H "Authorization: Bearer $TOKEN" | jq '.data.summary'

# 7. Test Top Holdings
echo -e "\n${GREEN}Test 7: Top Holdings${NC}"
curl -s -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/top-holdings?limit=3" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.topHoldings | length'

# 8. Test Statistics
echo -e "\n${GREEN}Test 8: Portfolio Statistics${NC}"
curl -s -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/statistics \
  -H "Authorization: Bearer $TOKEN" | jq '.data.totalHoldings'

# 9. Test Risk Metrics
echo -e "\n${GREEN}Test 9: Risk Metrics${NC}"
curl -s -X GET http://localhost:5000/api/visualization/$PORTFOLIO_ID/risk-metrics \
  -H "Authorization: Bearer $TOKEN" | jq '.data.overallRisk'

# 10. Test Dashboard
echo -e "\n${GREEN}Test 10: Portfolio Dashboard${NC}"
curl -s -X GET "http://localhost:5000/api/visualization/$PORTFOLIO_ID/dashboard?period=1m" \
  -H "Authorization: Bearer $TOKEN" | jq '.data | keys'

echo -e "\n${GREEN}✅ All tests completed!${NC}"
```

---

## Troubleshooting

### Issue: Empty performance data
- **Cause**: No portfolio history records
- **Solution**: Portfolio history is created when holdings are updated

### Issue: Cache not working
- **Cause**: Redis not running
- **Solution**: Start Redis server and verify connection

### Issue: Incorrect calculations
- **Cause**: Holdings not properly updated
- **Solution**: Verify holdings data in database

### Issue: Slow response times
- **Cause**: Large portfolio or database query issues
- **Solution**: Check database indexes and query performance

---

## Performance Benchmarks

Expected response times:
- Performance: 100-300ms
- Allocation: 50-150ms
- Shariah Breakdown: 50-150ms
- Top Holdings: 50-150ms
- Statistics: 100-200ms
- Risk Metrics: 100-200ms
- Dashboard: 200-500ms
- Comparison: 150-300ms

---

## Notes

- All tests assume PostgreSQL and Redis are running
- Cache duration is 1 hour
- Performance data is calculated from portfolio history
- Risk metrics use standard deviation and Herfindahl index
- All timestamps are in UTC
