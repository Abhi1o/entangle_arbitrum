# Legacy Marketplace Integration Guide

This document explains how the legacy NFTMarketplace contract is maintained for historical data while integrating with the new Seaport marketplace.

## Overview

The application now supports both:
- **Legacy Marketplace**: The original custom NFTMarketplace contract (read-only for historical data)
- **Seaport Marketplace**: The new OpenSea Seaport protocol for active trading

## Requirements Implemented

- **11.1**: Keep existing marketplace-service.ts for read-only access ✅
- **11.2**: Add "Legacy Trade" badge in UI for old marketplace trades ✅
- **11.3**: Implement getHistoricalTrades() method combining both sources ✅
- **11.4**: Add filter to separate Seaport trades from legacy trades ✅
- **11.5**: Update trade history display to show source (Seaport vs Legacy) ✅

## Architecture

### Service Layer

#### MarketplaceService (Legacy)

The `MarketplaceService` class in `frontend/lib/marketplace-service.ts` now provides:

1. **Legacy Trade History** (read-only):
   ```typescript
   async getTradeHistory(tokenId: string): Promise<TradeHistory[]>
   ```
   Fetches historical trades from the legacy NFTMarketplace contract.

2. **Combined Historical Trades**:
   ```typescript
   async getHistoricalTrades(
     tokenId: string,
     seaportTrades?: Array<SeaportTrade>
   ): Promise<Array<TradeHistory & { source: 'legacy' | 'seaport' }>>
   ```
   Combines trades from both legacy marketplace and Seaport, marking each with its source.

### UI Components

#### TradeSourceBadge

Location: `frontend/components/marketplace/TradeSourceBadge.tsx`

Displays a visual badge indicating the trade source:
- 🏛️ **Legacy Trade**: Gray badge for legacy marketplace trades
- 🌊 **Seaport Trade**: Blue badge for Seaport trades

```tsx
import { TradeSourceBadge } from '@/components/marketplace/TradeSourceBadge';

<TradeSourceBadge source="legacy" />
<TradeSourceBadge source="seaport" />
```

#### TradeHistoryFilter

Location: `frontend/components/marketplace/TradeHistoryFilter.tsx`

Provides filtering controls to separate trades by source:

```tsx
import { TradeHistoryFilter } from '@/components/marketplace/TradeHistoryFilter';

<TradeHistoryFilter
  currentFilter={filter}
  onFilterChange={setFilter}
  tradeCounts={{ legacy: 5, seaport: 10, total: 15 }}
/>
```

#### EnhancedTradeHistory

Location: `frontend/components/marketplace/EnhancedTradeHistory.tsx`

Complete trade history component with filtering:

```tsx
import { EnhancedTradeHistory } from '@/components/marketplace/EnhancedTradeHistory';

<EnhancedTradeHistory
  trades={trades}
  creatorToken={creatorToken}
  showFilter={true}
  defaultFilter="all"
/>
```

#### TradeHistoryTable (Updated)

Location: `frontend/components/marketplace/TradeHistoryTable.tsx`

Now supports displaying source badges:

```tsx
import TradeHistoryTable from '@/components/marketplace/TradeHistoryTable';

<TradeHistoryTable
  trades={trades}
  creatorToken={creatorToken}
  showSourceBadge={true}
/>
```

### Utility Functions

Location: `frontend/lib/utils/marketplace-trade-filter.ts`

Provides utilities for filtering and analyzing trades:

```typescript
import {
  filterTradesBySource,
  getTradeCountBySource,
  getVolumeBySource,
  sortTradesByTimestamp
} from '@/lib/utils/marketplace-trade-filter';

// Filter trades
const legacyTrades = filterTradesBySource(allTrades, 'legacy');
const seaportTrades = filterTradesBySource(allTrades, 'seaport');

// Get counts
const counts = getTradeCountBySource(allTrades);
// { legacy: 5, seaport: 10, total: 15 }

// Get volume
const volume = getVolumeBySource(allTrades);
// { legacy: 100.5, seaport: 250.75, total: 351.25 }
```

### Hook Integration

Location: `frontend/hooks/use-marketplace-data.ts`

The `useMarketplaceData` hook now automatically combines trades from both sources:

```tsx
import { useMarketplaceData } from '@/hooks/use-marketplace-data';

const {
  tradeHistory, // Includes both legacy and Seaport trades with source field
  refresh,
  loadMoreHistory
} = useMarketplaceData({
  tokenId,
  auctionEndTime,
  meetingStartTime,
  creatorToken,
  userAddress,
  isConnected
});
```

## Usage Examples

### Basic Trade History Display

```tsx
import { EnhancedTradeHistory } from '@/components/marketplace/EnhancedTradeHistory';
import { useMarketplaceData } from '@/hooks/use-marketplace-data';

function MyComponent() {
  const { tradeHistory, loadMoreHistory, hasMoreHistory } = useMarketplaceData({
    tokenId: '1',
    // ... other options
  });

  return (
    <EnhancedTradeHistory
      trades={tradeHistory}
      creatorToken={creatorToken}
      onLoadMore={loadMoreHistory}
      hasMore={hasMoreHistory}
      showFilter={true}
    />
  );
}
```

### Custom Filtering

```tsx
import { useState } from 'react';
import { TradeHistoryFilter } from '@/components/marketplace/TradeHistoryFilter';
import TradeHistoryTable from '@/components/marketplace/TradeHistoryTable';
import { filterTradesBySource, getTradeCountBySource } from '@/lib/utils/marketplace-trade-filter';

function CustomTradeHistory({ trades, creatorToken }) {
  const [filter, setFilter] = useState('all');
  
  const filteredTrades = filterTradesBySource(trades, filter);
  const counts = getTradeCountBySource(trades);

  return (
    <div>
      <TradeHistoryFilter
        currentFilter={filter}
        onFilterChange={setFilter}
        tradeCounts={counts}
      />
      <TradeHistoryTable
        trades={filteredTrades}
        creatorToken={creatorToken}
        showSourceBadge={filter === 'all'}
      />
    </div>
  );
}
```

### Fetching Combined Trades Directly

```tsx
import { getMarketplaceService } from '@/lib/marketplace-service';

async function fetchCombinedTrades(tokenId: string) {
  const marketplaceService = getMarketplaceService();
  await marketplaceService.initialize();

  // Fetch Seaport trades (from SeaportService)
  const seaportTrades = []; // Get from SeaportService

  // Get combined historical trades
  const allTrades = await marketplaceService.getHistoricalTrades(
    tokenId,
    seaportTrades
  );

  console.log(`Total trades: ${allTrades.length}`);
  console.log(`Legacy: ${allTrades.filter(t => t.source === 'legacy').length}`);
  console.log(`Seaport: ${allTrades.filter(t => t.source === 'seaport').length}`);

  return allTrades;
}
```

## Data Structure

### Trade with Source

```typescript
interface TradeWithSource {
  tokenId: string;
  buyer: Address;
  seller: Address;
  price: string;
  timestamp: number;
  transactionHash: Hash;
  source: 'legacy' | 'seaport'; // Source indicator
}
```

## Migration Notes

### For Developers

1. **Existing Code**: All existing marketplace functionality continues to work
2. **New Features**: Use `EnhancedTradeHistory` for automatic source filtering
3. **Custom Implementations**: Use utility functions for custom filtering logic

### For Users

1. **Legacy Trades**: Historical trades from the old marketplace are preserved
2. **Visual Indicators**: Badges clearly show which marketplace was used
3. **Filtering**: Users can filter to see only legacy or only Seaport trades
4. **Seamless Experience**: Both types of trades appear in the same interface

## Performance Considerations

1. **Caching**: Trade history is cached with a 5-minute TTL
2. **Pagination**: Large trade histories are paginated (10 items per page)
3. **Lazy Loading**: Additional trades are loaded on demand
4. **Efficient Filtering**: Client-side filtering for instant response

## Future Enhancements

1. **Seaport Integration**: Connect to SeaportService for real Seaport trades
2. **Analytics**: Add volume and statistics by source
3. **Export**: Allow exporting trade history by source
4. **Advanced Filters**: Date ranges, price ranges, etc.

## Testing

To test the legacy marketplace integration:

1. Create test trades on the legacy marketplace (if available)
2. View trade history with the filter enabled
3. Toggle between "All", "Legacy", and "Seaport" filters
4. Verify badges appear correctly
5. Check that pagination works with filtered results

## Troubleshooting

### No Legacy Trades Showing

- Verify the NFTMarketplace contract address is configured
- Check that the contract has TradeExecuted events
- Ensure the blockchain node supports historical event queries

### Source Badge Not Appearing

- Verify `showSourceBadge={true}` is set on TradeHistoryTable
- Check that trades have the `source` field populated
- Ensure TradeSourceBadge component is imported correctly

### Filter Not Working

- Verify trades have the `source` field
- Check that `filterTradesBySource` is being called
- Ensure the filter state is being updated correctly

## Support

For issues or questions about the legacy marketplace integration:
1. Check this documentation
2. Review the component source code
3. Check the console for error messages
4. Verify contract addresses and network configuration
