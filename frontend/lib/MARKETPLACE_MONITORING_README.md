# Marketplace Monitoring System

## Overview

The Marketplace Monitoring System provides comprehensive post-deployment monitoring for the NFT marketplace, tracking performance metrics, transaction success rates, gas costs, user feedback, and marketplace activity.

**Task 22: Post-deployment monitoring**

## Features

### 1. Transaction Monitoring
- Track all marketplace transactions (listings, offers, trades, cancellations)
- Monitor transaction success rates
- Calculate gas costs per transaction type
- Identify failed transactions with error codes
- Performance timing for each operation

### 2. Event Tracking
- Monitor blockchain events in real-time
- Track ListingCreated, OfferCreated, TradeExecuted events
- Count event occurrences by type
- Store event metadata for analysis

### 3. Gas Cost Analysis
- Calculate average gas costs per operation type
- Identify high-cost operations
- Generate optimization suggestions
- Track gas cost trends over time

### 4. User Feedback Collection
- Collect user ratings (1-5 stars)
- Categorize feedback (UI, performance, gas, features, bugs)
- Track average ratings by category
- Store feedback with context

### 5. Marketplace Metrics
- Total trading volume
- Number of trades
- Platform fees collected
- Active listings and offers
- Unique traders
- Average trade price
- 24h and 7-day activity metrics

### 6. Performance Monitoring
- Transaction duration tracking
- Success rate calculation
- Trading window utilization
- Time-to-trade metrics

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  Marketplace Service                        │
│  - createListing()                                          │
│  - makeOffer()                                              │
│  - buyNow()                                                 │
│  - acceptOffer()                                            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ↓
┌─────────────────────────────────────────────────────────────┐
│            MarketplaceMonitoringService                     │
│  - trackTransaction()                                       │
│  - trackEvent()                                             │
│  - submitFeedback()                                         │
│  - getMetrics()                                             │
│  - generateReport()                                         │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ↓
┌─────────────────────────────────────────────────────────────┐
│                  Data Storage                               │
│  - Transaction Metrics Buffer                               │
│  - Event Metrics Buffer                                     │
│  - User Feedback Buffer                                     │
│  - Aggregated Metrics Cache                                 │
└─────────────────────────────────────────────────────────────┘
```

## Usage

### Basic Usage

```typescript
import { getMonitoringService } from '@/lib/marketplace-monitoring';

// Get monitoring service instance
const monitoring = getMonitoringService();

// Track a transaction
const receipt = await monitoring.trackTransaction('listing', async () => {
  return await marketplaceService.createListing(tokenId, price, token, expiresAt);
}, { tokenId, price });

// Track an event
monitoring.trackEvent('ListingCreated', tokenId, blockNumber, {
  price,
  seller: address,
});

// Submit user feedback
monitoring.submitFeedback({
  rating: 5,
  category: 'ui',
  message: 'Great experience!',
  walletAddress: userAddress,
});

// Get metrics
const metrics = monitoring.getMetrics();
console.log('Total volume:', metrics.totalVolume);
console.log('Success rate:', metrics.transactionSuccessRate);
```

### Using the React Hook

```typescript
import { useMarketplaceMonitoring } from '@/hooks/use-marketplace-monitoring';

function MyComponent() {
  const {
    metrics,
    loading,
    error,
    refresh,
    getGasOptimizations,
    submitFeedback,
  } = useMarketplaceMonitoring();

  if (loading) return <div>Loading metrics...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <h2>Total Volume: {metrics.totalVolume}</h2>
      <h2>Success Rate: {metrics.transactionSuccessRate}%</h2>
      <button onClick={refresh}>Refresh</button>
    </div>
  );
}
```

### Monitoring Dashboard

```typescript
import { MarketplaceMonitoringDashboard } from '@/components/marketplace/MarketplaceMonitoringDashboard';

function AdminPage() {
  return <MarketplaceMonitoringDashboard />;
}
```

### Feedback Modal

```typescript
import { MarketplaceFeedbackModal } from '@/components/marketplace/MarketplaceFeedbackModal';

function MarketplacePage() {
  const [showFeedback, setShowFeedback] = useState(false);

  return (
    <>
      <button onClick={() => setShowFeedback(true)}>
        Give Feedback
      </button>
      
      <MarketplaceFeedbackModal
        isOpen={showFeedback}
        onClose={() => setShowFeedback(false)}
        walletAddress={userAddress}
      />
    </>
  );
}
```

## API Reference

### MarketplaceMonitoringService

#### Methods

##### `trackTransaction(type, operation, context?)`
Track a marketplace transaction with performance monitoring.

**Parameters:**
- `type`: Transaction type ('listing' | 'offer' | 'trade' | 'cancel')
- `operation`: Async function that executes the transaction
- `context`: Optional context data

**Returns:** Transaction receipt

**Example:**
```typescript
const receipt = await monitoring.trackTransaction('listing', async () => {
  return await createListing(tokenId, price);
}, { tokenId, price });
```

##### `trackEvent(eventName, tokenId, blockNumber, data)`
Track a blockchain event.

**Parameters:**
- `eventName`: Name of the event
- `tokenId`: NFT token ID
- `blockNumber`: Block number where event occurred
- `data`: Event data

##### `submitFeedback(feedback)`
Submit user feedback.

**Parameters:**
- `feedback`: Feedback object with rating, category, message

##### `getMetrics(forceRefresh?)`
Get aggregated marketplace metrics.

**Parameters:**
- `forceRefresh`: Force cache refresh (default: false)

**Returns:** MarketplaceMetrics object

##### `getTransactionSuccessRate(timeWindowMs?)`
Get transaction success rate.

**Parameters:**
- `timeWindowMs`: Optional time window in milliseconds

**Returns:** Success rate percentage

##### `getAverageGasCost(type?)`
Get average gas cost.

**Parameters:**
- `type`: Optional transaction type filter

**Returns:** Average gas cost in AVAX

##### `getGasOptimizationSuggestions()`
Get gas optimization suggestions.

**Returns:** Array of optimization suggestions

##### `generateReport()`
Generate a markdown monitoring report.

**Returns:** Markdown string

##### `exportMetrics()`
Export all metrics as JSON.

**Returns:** Object with all metrics data

## Data Types

### MarketplaceMetrics
```typescript
interface MarketplaceMetrics {
  totalVolume: string;
  totalTrades: number;
  totalFees: string;
  activeListings: number;
  activeOffers: number;
  uniqueTraders: number;
  avgTradePrice: string;
  avgTimeToTrade: number;
  tradingWindowUtilization: number;
  transactionSuccessRate: number;
  avgGasCost: string;
  last24hVolume: string;
  last24hTrades: number;
  last7dVolume: string;
  last7dTrades: number;
}
```

### TransactionMetric
```typescript
interface TransactionMetric {
  txHash: string;
  type: 'listing' | 'offer' | 'trade' | 'cancel';
  success: boolean;
  gasUsed: string;
  gasCost: string;
  timestamp: number;
  duration: number;
  errorCode?: string;
  errorMessage?: string;
}
```

### UserFeedback
```typescript
interface UserFeedback {
  userId?: string;
  walletAddress?: string;
  rating: number; // 1-5
  category: 'ui' | 'performance' | 'gas' | 'feature' | 'bug' | 'other';
  message: string;
  timestamp: number;
  context?: any;
}
```

### GasOptimizationSuggestion
```typescript
interface GasOptimizationSuggestion {
  operation: string;
  currentAvgGas: string;
  suggestedOptimization: string;
  potentialSavings: string;
  priority: 'high' | 'medium' | 'low';
}
```

## Configuration

### Environment Variables

```env
# Analytics endpoint for sending monitoring data
NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://analytics.example.com/api/events

# Sentry DSN for error tracking
NEXT_PUBLIC_SENTRY_DSN=https://...

# LogRocket App ID
NEXT_PUBLIC_LOGROCKET_APP_ID=your-app-id
```

### Monitoring Configuration

```typescript
const monitoring = getMonitoringService();

// Enable/disable real-time monitoring
monitoring.setRealTimeMonitoring(true);

// Clear all metrics (for testing)
monitoring.clearAllMetrics();
```

## Integration with Analytics Services

### Sentry Integration

The monitoring system automatically sends errors to Sentry if configured:

```typescript
// In error-logger.ts
if (window.Sentry) {
  window.Sentry.captureException(error, {
    level: 'error',
    tags: { component: 'MarketplaceMonitoring' },
    extra: context,
  });
}
```

### Custom Analytics Endpoint

Send monitoring data to your custom analytics service:

```typescript
// Automatically sends to NEXT_PUBLIC_ANALYTICS_ENDPOINT
await fetch(analyticsEndpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'marketplace_transaction',
    timestamp: Date.now(),
    data: transactionMetric,
  }),
});
```

## Monitoring Dashboard

The monitoring dashboard provides a visual interface for viewing all metrics:

### Features
- Real-time metrics display
- Transaction success rate visualization
- Gas cost analysis
- Event activity tracking
- Gas optimization suggestions
- User feedback summary
- Export functionality (Markdown report, JSON data)

### Access
```typescript
// Add to your admin routes
import { MarketplaceMonitoringDashboard } from '@/components/marketplace/MarketplaceMonitoringDashboard';

// In your admin page
<MarketplaceMonitoringDashboard />
```

## Performance Considerations

### Buffer Management
- Transaction metrics: Max 1000 entries
- Event metrics: Max 1000 entries
- User feedback: Max 500 entries
- Automatic cleanup of data older than 7 days

### Caching
- Metrics cache validity: 1 minute
- Automatic cache invalidation on new data
- Force refresh option available

### Memory Usage
- Buffers are trimmed automatically
- Old data is cleaned up periodically
- Efficient data structures for fast queries

## Best Practices

### 1. Transaction Tracking
Always wrap marketplace operations with monitoring:

```typescript
// ✅ Good
const receipt = await monitoring.trackTransaction('listing', async () => {
  return await createListing(...);
});

// ❌ Bad
const receipt = await createListing(...);
```

### 2. Event Tracking
Track significant events immediately:

```typescript
// After successful transaction
monitoring.trackEvent('TradeExecuted', tokenId, blockNumber, {
  price,
  buyer,
  seller,
});
```

### 3. User Feedback
Collect feedback at key moments:

```typescript
// After trade completion
<MarketplaceFeedbackModal
  isOpen={showFeedback}
  onClose={() => setShowFeedback(false)}
/>
```

### 4. Regular Monitoring
Check metrics regularly:

```typescript
// In admin dashboard
useEffect(() => {
  const interval = setInterval(() => {
    const metrics = monitoring.getMetrics(true);
    checkForIssues(metrics);
  }, 60000); // Every minute
  
  return () => clearInterval(interval);
}, []);
```

## Troubleshooting

### High Gas Costs
Check gas optimization suggestions:

```typescript
const suggestions = monitoring.getGasOptimizationSuggestions();
suggestions.forEach(opt => {
  console.log(`${opt.operation}: ${opt.suggestedOptimization}`);
});
```

### Low Success Rate
Analyze failed transactions:

```typescript
const metrics = monitoring.exportMetrics();
const failedTxs = metrics.transactions.filter(tx => !tx.success);
console.log('Failed transactions:', failedTxs);
```

### Missing Events
Ensure event tracking is called after transactions:

```typescript
const receipt = await createListing(...);
// Don't forget to track the event!
monitoring.trackEvent('ListingCreated', tokenId, receipt.blockNumber, data);
```

## Future Enhancements

1. **Real-time Alerts**: Notify admins of critical issues
2. **Advanced Analytics**: ML-based anomaly detection
3. **User Segmentation**: Track metrics by user cohorts
4. **A/B Testing**: Compare different marketplace features
5. **Predictive Analytics**: Forecast trading volumes
6. **Custom Dashboards**: User-configurable metric views

## Support

For issues or questions about the monitoring system:
1. Check the console for error messages
2. Review the generated reports
3. Export metrics for detailed analysis
4. Contact the development team with specific metrics data

## License

Part of the NFT Marketplace project.
