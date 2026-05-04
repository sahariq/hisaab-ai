# HisaabAI - Portfolio Visualization Endpoints Documentation

## Overview

Comprehensive portfolio visualization endpoints providing time-series performance data, sector allocation analysis, and risk metrics. All data is cached for 1 hour using Redis for optimal performance.

---

## Authentication

All visualization endpoints require a valid JWT token:

```bash
Authorization: Bearer <JWT_TOKEN>
```

---

## Caching Strategy

- **Cache Duration**: 1 hour (3600 seconds)
- **Storage**: Redis
- **Cache Keys**:
  - `portfolio_performance:{portfolioId}:{period}`
  - `portfolio_allocation:{portfolioId}`
  - `portfolio_shariah_breakdown:{portfolioId}`
  - `portfolio_top_holdings:{portfolioId}:{limit}`
  - `portfolio_stats:{portfolioId}`
  - `portfolio_risk_metrics:{portfolioId}`

---

## Endpoints

### 1. Portfolio Performance

**GET** `/api/visualization/:id/performance`

Get time-series portfolio performance data.

**Query Parameters:**
- `period` (optional, default: '1m'): Time period
  - `1m` - Last 1 month
  - `3m` - Last 3 months
  - `6m` - Last 6 months
  - `1y` - Last 1 year
  - `all` - All time

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "period": "1m",
    "dataPoints": 30,
    "performance": [
      {
        "date": "2024-01-15",
        "value": 500000,
        "gain": 5000,
        "changePercentage": 1.01
      },
      {
        "date": "2024-01-16",
        "value": 502500,
        "gain": 7500,
        "changePercentage": 1.52
      }
    ],
    "summary": {
      "startDate": "2024-01-15",
      "endDate": "2024-02-15",
      "startValue": 500000,
      "endValue": 525000,
      "minValue": 495000,
      "maxValue": 530000,
      "avgValue": 512500
    }
  }
}
```

**Example:**
```bash
curl -X GET "http://localhost:5000/api/visualization/1/performance?period=3m" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 2. Portfolio Allocation

**GET** `/api/visualization/:id/allocation`

Get sector-wise portfolio allocation breakdown.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "allocation": [
      {
        "sector": "Energy",
        "value": 250000,
        "percentage": 50.0,
        "holdingCount": 3,
        "avgCompliance": 99.67,
        "color": "#FF6370"
      },
      {
        "sector": "Fertilizer",
        "value": 150000,
        "percentage": 30.0,
        "holdingCount": 2,
        "avgCompliance": 97.5,
        "color": "#FEADF0"
      },
      {
        "sector": "Cement",
        "value": 100000,
        "percentage": 20.0,
        "holdingCount": 1,
        "avgCompliance": 100.0,
        "color": "#4ADE80"
      }
    ],
    "summary": {
      "totalValue": 500000,
      "totalHoldings": 6,
      "sectorCount": 3,
      "topSector": "Energy",
      "topSectorPercentage": 50.0
    }
  }
}
```

**Example:**
```bash
curl -X GET http://localhost:5000/api/visualization/1/allocation \
  -H "Authorization: Bearer $TOKEN"
```

---

### 3. Shariah Breakdown

**GET** `/api/visualization/:id/shariah-breakdown`

Get Shariah compliance status breakdown.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "breakdown": [
      {
        "status": "Halal",
        "value": 450000,
        "percentage": 90.0,
        "holdingCount": 5,
        "avgCompliance": 99.8,
        "color": "#4ADE80"
      },
      {
        "status": "Doubtful",
        "value": 50000,
        "percentage": 10.0,
        "holdingCount": 1,
        "avgCompliance": 25.0,
        "color": "#FACC15"
      }
    ],
    "summary": {
      "totalValue": 500000,
      "halalPercentage": 90.0,
      "complianceStatus": "Excellent"
    }
  }
}
```

**Compliance Status Levels:**
- `Excellent`: >= 90% Halal
- `Good`: >= 70% Halal
- `Needs Review`: < 70% Halal

**Example:**
```bash
curl -X GET http://localhost:5000/api/visualization/1/shariah-breakdown \
  -H "Authorization: Bearer $TOKEN"
```

---

### 4. Top Holdings

**GET** `/api/visualization/:id/top-holdings`

Get top holdings by value.

**Query Parameters:**
- `limit` (optional, default: 5, max: 20): Number of top holdings to return

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "topHoldings": [
      {
        "id": 1,
        "symbol": "MARI",
        "companyName": "Mari Petroleum",
        "sector": "Energy",
        "shares": 500,
        "currentPrice": 342.50,
        "value": 171250,
        "percentage": 34.25,
        "gainLoss": 1250,
        "gainLossPercentage": 0.74,
        "shariahStatus": "Halal",
        "complianceScore": 100
      },
      {
        "id": 2,
        "symbol": "ENGRO",
        "companyName": "Engro Corporation",
        "sector": "Fertilizer",
        "shares": 300,
        "currentPrice": 392.45,
        "value": 117735,
        "percentage": 23.55,
        "gainLoss": -465,
        "gainLossPercentage": -0.39,
        "shariahStatus": "Halal",
        "complianceScore": 98
      }
    ],
    "summary": {
      "totalValue": 500000,
      "holdingCount": 2,
      "avgGainPercentage": 0.18
    }
  }
}
```

**Example:**
```bash
curl -X GET "http://localhost:5000/api/visualization/1/top-holdings?limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 5. Portfolio Statistics

**GET** `/api/visualization/:id/statistics`

Get comprehensive portfolio statistics.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "portfolioName": "My Investment Portfolio",
    "totalValue": 500000,
    "totalInvested": 495000,
    "totalGain": 5000,
    "gainPercentage": 1.01,
    "halalRatio": 90.0,
    "totalHoldings": 6,
    "sectorCount": 3,
    "halalCount": 5,
    "doubtfulCount": 1,
    "haramCount": 0,
    "bestPerformer": 2.5,
    "worstPerformer": -1.2,
    "avgCompliance": 98.33,
    "transactionCount": 12
  }
}
```

**Example:**
```bash
curl -X GET http://localhost:5000/api/visualization/1/statistics \
  -H "Authorization: Bearer $TOKEN"
```

---

### 6. Risk Metrics

**GET** `/api/visualization/:id/risk-metrics`

Get portfolio risk analysis metrics.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolioId": 1,
    "volatility": 12.45,
    "concentration": 18.5,
    "shariahRisk": 5.0,
    "riskScore": 11.85,
    "overallRisk": "Low",
    "holdingCount": 6
  }
}
```

**Risk Metrics Explanation:**
- **Volatility**: Standard deviation of returns (%)
- **Concentration**: Herfindahl index measuring portfolio concentration (%)
- **Shariah Risk**: Percentage of non-compliant holdings (%)
- **Risk Score**: Overall risk score (0-100)
- **Overall Risk**: Risk level classification
  - `Low`: Risk Score < 30
  - `Medium`: Risk Score 30-50
  - `High`: Risk Score 50-70
  - `Very High`: Risk Score > 70

**Example:**
```bash
curl -X GET http://localhost:5000/api/visualization/1/risk-metrics \
  -H "Authorization: Bearer $TOKEN"
```

---

### 7. Portfolio Dashboard

**GET** `/api/visualization/:id/dashboard`

Get complete dashboard data with all analytics.

**Query Parameters:**
- `period` (optional, default: '1m'): Performance period

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolio": {
      "id": 1,
      "name": "My Investment Portfolio",
      "totalValue": 500000,
      "totalInvested": 495000,
      "totalGain": 5000,
      "gainPercentage": 1.01,
      "halalRatio": 90.0
    },
    "performance": {
      "period": "1m",
      "dataPoints": 30,
      "data": [...],
      "summary": {
        "startValue": 500000,
        "endValue": 525000,
        "minValue": 495000,
        "maxValue": 530000
      }
    },
    "allocation": [...],
    "shariahBreakdown": [...],
    "topHoldings": [...],
    "statistics": {...},
    "riskMetrics": {...}
  }
}
```

**Example:**
```bash
curl -X GET "http://localhost:5000/api/visualization/1/dashboard?period=6m" \
  -H "Authorization: Bearer $TOKEN"
```

---

### 8. Portfolio Comparison

**GET** `/api/visualization/:id/comparison`

Compare portfolio with market benchmarks.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "portfolio": {
      "gainPercentage": 1.01,
      "halalRatio": 90.0,
      "volatility": 12.45,
      "concentration": 18.5
    },
    "benchmarks": {
      "avgGainPercentage": 8.5,
      "avgHalalRatio": 75,
      "avgVolatility": 12.5,
      "avgConcentration": 15
    },
    "performance": {
      "gainVsBenchmark": -7.49,
      "halalVsBenchmark": 15.0,
      "volatilityVsBenchmark": -0.05,
      "concentrationVsBenchmark": 3.5
    }
  }
}
```

**Example:**
```bash
curl -X GET http://localhost:5000/api/visualization/1/comparison \
  -H "Authorization: Bearer $TOKEN"
```

---

## Error Responses

### 400 - Bad Request
```json
{
  "success": false,
  "message": "Invalid period. Valid values: 1m, 3m, 6m, 1y, all"
}
```

### 404 - Not Found
```json
{
  "success": false,
  "message": "Portfolio not found"
}
```

### 500 - Server Error
```json
{
  "success": false,
  "message": "Error fetching portfolio performance",
  "error": "Database connection failed"
}
```

---

## Data Visualization Examples

### Performance Chart
```
Portfolio Value Over Time (1m)

600,000 |                    ╱╲
        |                  ╱    ╲
550,000 |                ╱        ╲
        |              ╱            ╲
500,000 |────────────╱              ╲────
        |
450,000 |
        └─────────────────────────────────
          Jan 15    Jan 22    Jan 29    Feb 15
```

### Sector Allocation (Pie Chart)
```
Energy (50%)      ████████████████████
Fertilizer (30%)  ████████████
Cement (20%)      ████████
```

### Shariah Breakdown (Donut Chart)
```
Halal (90%)       ████████████████████████████████████
Doubtful (10%)    ████
```

---

## Performance Optimization

### Caching Strategy
- All endpoints cache results for 1 hour
- Cache is automatically invalidated when portfolio is updated
- Redis stores serialized JSON data

### Query Optimization
- Indexes on `portfolio_id`, `user_id`, `sector`, `shariah_status`
- Aggregation queries use GROUP BY for efficiency
- Portfolio history table for fast time-series queries

### Response Size
- Performance data limited to 365 data points maximum
- Top holdings limited to 20 maximum
- Pagination available for large datasets

---

## Testing Workflow

```bash
# 1. Get portfolio performance
curl -X GET "http://localhost:5000/api/visualization/1/performance?period=1m" \
  -H "Authorization: Bearer $TOKEN" | jq '.'

# 2. Get sector allocation
curl -X GET http://localhost:5000/api/visualization/1/allocation \
  -H "Authorization: Bearer $TOKEN" | jq '.data.allocation'

# 3. Get Shariah breakdown
curl -X GET http://localhost:5000/api/visualization/1/shariah-breakdown \
  -H "Authorization: Bearer $TOKEN" | jq '.data.breakdown'

# 4. Get top holdings
curl -X GET "http://localhost:5000/api/visualization/1/top-holdings?limit=5" \
  -H "Authorization: Bearer $TOKEN" | jq '.data.topHoldings'

# 5. Get statistics
curl -X GET http://localhost:5000/api/visualization/1/statistics \
  -H "Authorization: Bearer $TOKEN" | jq '.data'

# 6. Get risk metrics
curl -X GET http://localhost:5000/api/visualization/1/risk-metrics \
  -H "Authorization: Bearer $TOKEN" | jq '.data'

# 7. Get complete dashboard
curl -X GET "http://localhost:5000/api/visualization/1/dashboard?period=3m" \
  -H "Authorization: Bearer $TOKEN" | jq '.'

# 8. Compare with benchmarks
curl -X GET http://localhost:5000/api/visualization/1/comparison \
  -H "Authorization: Bearer $TOKEN" | jq '.data.performance'
```

---

## Frontend Integration

### React Example
```javascript
// Fetch performance data
const fetchPerformance = async (portfolioId, period = '1m') => {
  const response = await fetch(
    `/api/visualization/${portfolioId}/performance?period=${period}`,
    {
      headers: { 'Authorization': `Bearer ${token}` }
    }
  );
  return response.json();
};

// Fetch allocation data
const fetchAllocation = async (portfolioId) => {
  const response = await fetch(
    `/api/visualization/${portfolioId}/allocation`,
    {
      headers: { 'Authorization': `Bearer ${token}` }
    }
  );
  return response.json();
};

// Fetch dashboard
const fetchDashboard = async (portfolioId, period = '1m') => {
  const response = await fetch(
    `/api/visualization/${portfolioId}/dashboard?period=${period}`,
    {
      headers: { 'Authorization': `Bearer ${token}` }
    }
  );
  return response.json();
};
```

---

## Color Scheme

### Sectors
- Energy: `#FF6370` (Pink)
- Fertilizer: `#FEADF0` (Light Pink)
- Cement: `#4ADE80` (Green)
- Banking: `#FACC15` (Yellow)
- Textile: `#3B82F6` (Blue)
- Pharmaceutical: `#8B5CF6` (Purple)
- Technology: `#EC4899` (Magenta)
- Retail: `#F59E0B` (Amber)
- Utilities: `#10B981` (Teal)
- Construction: `#6366F1` (Indigo)
- Automotive: `#14B8A6` (Cyan)
- Food & Beverage: `#F97316` (Orange)
- Insurance: `#EF4444` (Red)
- Real Estate: `#06B6D4` (Sky)
- Telecommunications: `#84CC16` (Lime)
- Other: `#6B7280` (Gray)

### Shariah Status
- Halal: `#4ADE80` (Green)
- Doubtful: `#FACC15` (Yellow)
- Haram: `#EF4444` (Red)

---

## Best Practices

1. **Cache Management**: Always check cache before making database queries
2. **Error Handling**: Implement retry logic for failed requests
3. **Data Validation**: Validate period and limit parameters
4. **Performance**: Use dashboard endpoint for multiple data points
5. **Real-time Updates**: Subscribe to WebSocket events for live updates

---

## Support

For issues or questions:
- Check the API documentation
- Review test examples
- Check database records
- Enable debug logging
