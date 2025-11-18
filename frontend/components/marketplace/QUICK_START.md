# Quick Start: Legacy Marketplace Integration

## 5-Minute Integration Guide

### 1. Basic Usage (Recommended)

Replace your existing trade history component with the enhanced version:

```tsx
// Before
import TradeHistoryTable from '@/components/marketplace/TradeHistoryTable';

<TradeHistoryTable
  trades={tradeHistory}
  creatorToken={creatorToken}
/>

// After
import { EnhancedTradeHistory } from '@/components/marketplace';

<EnhancedTradeHistory
  trades={tradeHistory}
  creatorToken={creatorToken}
  showFilter={true}
/>
```

That's it! You now have:
- ✅ Combined legacy + Seaport trades
- ✅ Source badges (🏛️ Legacy / 🌊 Seaport)
- ✅ Filtering by source
- ✅ Trade statistics

### 2. Using the Hook

The `useMarketplaceData` hook automatically combines trades:

```tsx
import { useMarketplaceData } from '@/hooks/use-marketplace-data';

const { tradeHistory } = useMarketplaceData({
  tokenId,
  auctionEndTime,
  meetingStartTime,
  creatorToken,
  userAddress,
  isConnected
});

// tradeHistory now includes both legacy and Seaport trades
// Each trade has a 'source' field: 'legacy' | 'seaport'
```

### 3. Custom Filtering

Need custom filtering logic?

```tsx
import { filterTradesBySource } from '@/lib/utils/marketplace-trade-filter';

// Get only legacy trades
const legacyTrades = filterTradesBySource(allTrades, 'legacy');

// Get only Seaport trades
const seaportTrades = filterTradesBySource(allTrades, 'seaport');

// Get all trades
const allTrades = filterTradesBySource(trades, 'all');
```

### 4. Display Source Badge

Want to show a badge somewhere else?

```tsx
import { TradeSourceBadge } from '@/components/marketplace';

<TradeSourceBadge source="legacy" />  // 🏛️ Legacy Trade
<TradeSourceBadge source="seaport" /> // 🌊 Seaport Trade
```

### 5. Get Statistics

```tsx
import { getTradeCountBySource, getVolumeBySource } from '@/lib/utils/marketplace-trade-filter';

const counts = getTradeCountBySource(trades);
// { legacy: 5, seaport: 10, total: 15 }

const volume = getVolumeBySource(trades);
// { legacy: 100.5, seaport: 250.75, total: 351.25 }
```

## Component Props

### EnhancedTradeHistory

```tsx
<EnhancedTradeHistory
  trades={trades}              // Required: Array of trades with source field
  creatorToken={creatorToken}  // Required: Token info
  itemsPerPage={5}             // Optional: Items per page (default: 5)
  onLoadMore={loadMore}        // Optional: Load more function
  hasMore={hasMore}            // Optional: Has more trades
  isLoadingMore={loading}      // Optional: Loading state
  showFilter={true}            // Optional: Show filter (default: true)
  defaultFilter="all"          // Optional: Default filter (default: 'all')
/>
```

### TradeHistoryFilter

```tsx
<TradeHistoryFilter
  currentFilter={filter}       // Required: Current filter state
  onFilterChange={setFilter}   // Required: Filter change handler
  tradeCounts={counts}         // Optional: Trade counts by source
/>
```

### TradeSourceBadge

```tsx
<TradeSourceBadge
  source="legacy"              // Required: 'legacy' | 'seaport'
  className="custom-class"     // Optional: Additional CSS classes
/>
```

## Common Patterns

### Pattern 1: Event Page Integration

```tsx
function EventPage({ tokenId, auctionEndTime, meetingStartTime, creatorToken }) {
  const { tradeHistory, loadMoreHistory, hasMoreHistory } = useMarketplaceData({
    tokenId,
    auctionEndTime,
    meetingStartTime,
    creatorToken,
    userAddress,
    isConnected
  });

  return (
    <div>
      <h2>Trade History</h2>
      <EnhancedTradeHistory
        trades={tradeHistory}
        creatorToken={creatorToken}
        onLoadMore={loadMoreHistory}
        hasMore={hasMoreHistory}
      />
    </div>
  );
}
```

### Pattern 2: Custom Filter UI

```tsx
function CustomTradeHistory({ trades, creatorToken }) {
  const [filter, setFilter] = useState('all');
  const filteredTrades = filterTradesBySource(trades, filter);
  const counts = getTradeCountBySource(trades);

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2>Trade History</h2>
        <TradeHistoryFilter
          currentFilter={filter}
          onFilterChange={setFilter}
          tradeCounts={counts}
        />
      </div>
      <TradeHistoryTable
        trades={filteredTrades}
        creatorToken={creatorToken}
        showSourceBadge={filter === 'all'}
      />
    </div>
  );
}
```

### Pattern 3: Statistics Dashboard

```tsx
function TradeStatistics({ trades }) {
  const counts = getTradeCountBySource(trades);
  const volume = getVolumeBySource(trades);

  return (
    <div className="grid grid-cols-3 gap-4">
      <StatCard
        title="Total Trades"
        value={counts.total}
        icon="📊"
      />
      <StatCard
        title="Legacy Trades"
        value={counts.legacy}
        volume={volume.legacy}
        icon="🏛️"
      />
      <StatCard
        title="Seaport Trades"
        value={counts.seaport}
        volume={volume.seaport}
        icon="🌊"
      />
    </div>
  );
}
```

## TypeScript Types

```typescript
import type { TradeWithSource, TradeSource } from '@/lib/utils/marketplace-trade-filter';

// Trade with source information
interface TradeWithSource {
  tokenId: string;
  buyer: Address;
  seller: Address;
  price: string;
  timestamp: number;
  transactionHash: Hash;
  source?: 'legacy' | 'seaport';
}

// Filter options
type TradeSource = 'legacy' | 'seaport' | 'all';
```

## Troubleshooting

### Issue: Source badges not showing
**Solution**: Ensure `showSourceBadge={true}` is set on TradeHistoryTable

### Issue: Filter not working
**Solution**: Verify trades have the `source` field populated

### Issue: No legacy trades appearing
**Solution**: Check NFTMarketplace contract address is configured correctly

## Next Steps

1. ✅ Replace existing trade history components
2. ✅ Test filtering functionality
3. ✅ Verify badges appear correctly
4. ✅ Check mobile responsiveness
5. ✅ Test with real data

## Need Help?

- 📖 Full documentation: `frontend/lib/LEGACY_MARKETPLACE_INTEGRATION.md`
- 💡 Example component: `frontend/components/marketplace/LegacyMarketplaceExample.tsx`
- 🔧 Utility functions: `frontend/lib/utils/marketplace-trade-filter.ts`
