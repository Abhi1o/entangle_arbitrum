# Seaport Batch Operations Guide

This guide explains how to use the batch operations and pagination features for optimized marketplace data fetching.

## Overview

The batch operations feature provides efficient data fetching by:
- **Parallel Queries**: Fetch multiple orders simultaneously
- **Batch Approval Checks**: Check multiple NFT/token approvals at once
- **Pagination**: Load large offer lists in manageable chunks
- **Lazy Loading**: Load trade history on demand

**Requirements**: 20.1, 20.2, 20.5

## Batch Operations API

### 1. Batch Get Orders

Fetch multiple orders in parallel instead of sequentially.

```typescript
import { SeaportService } from '@/lib/seaport-service';

const seaportService = new SeaportService();
await seaportService.initialize(paraClient, accountData);

// Fetch multiple orders at once
const orderHashes = [
  '0x123...',
  '0x456...',
  '0x789...'
];

const orders = await seaportService.batchGetOrders(orderHashes);
// Returns: Array<SeaportOrder | null>

// Process results
orders.forEach((order, index) => {
  if (order) {
    console.log(`Order ${orderHashes[index]}: ${order.price}`);
  } else {
    console.log(`Order ${orderHashes[index]}: Not found`);
  }
});
```

**Performance**: Fetches N orders in parallel vs N sequential requests.

### 2. Batch Check NFT Approvals

Check approval status for multiple NFTs simultaneously.

```typescript
// Check if multiple NFTs are approved for Seaport
const nftContract = '0xNFT_CONTRACT_ADDRESS';
const tokenIds = ['1', '2', '3', '4', '5'];

const approvals = await seaportService.batchCheckNFTApprovals(
  nftContract,
  tokenIds
);
// Returns: Map<string, boolean>

// Check results
tokenIds.forEach(tokenId => {
  const isApproved = approvals.get(tokenId);
  console.log(`Token ${tokenId}: ${isApproved ? 'Approved' : 'Not approved'}`);
});
```

**Use Case**: Checking user's NFT portfolio before listing multiple items.

### 3. Batch Check Token Approvals

Check approval status for multiple ERC-20 tokens.

```typescript
// Check if multiple tokens are approved
const tokenAddresses = [
  '0xTOKEN1_ADDRESS',
  '0xTOKEN2_ADDRESS',
  '0xTOKEN3_ADDRESS'
];

const amounts = [
  ethers.parseUnits('100', 18),
  ethers.parseUnits('50', 18),
  ethers.parseUnits('75', 18)
];

const approvals = await seaportService.batchCheckTokenApprovals(
  tokenAddresses,
  amounts
);
// Returns: Map<Address, boolean>

// Check results
tokenAddresses.forEach(address => {
  const isApproved = approvals.get(address);
  console.log(`Token ${address}: ${isApproved ? 'Approved' : 'Not approved'}`);
});
```

**Use Case**: Multi-token trading interfaces.

### 4. Batch Get Order Statuses

Check status of multiple orders efficiently.

```typescript
// Check status of multiple orders
const orderHashes = ['0x123...', '0x456...', '0x789...'];

const statuses = await seaportService.batchGetOrderStatuses(orderHashes);
// Returns: Map<OrderHash, OrderStatus>

// Process statuses
orderHashes.forEach(hash => {
  const status = statuses.get(hash);
  console.log(`Order ${hash}: ${status}`);
  // Possible values: 'active', 'fulfilled', 'cancelled', 'expired', 'invalid'
});
```

**Use Case**: Updating UI with current order states.

## Pagination API

### 1. Paginated Offers

Load offers in pages for better performance with large offer lists.

```typescript
// Get first page of offers (10 per page)
const result = await seaportService.getPaginatedOffers(
  tokenId,
  1,  // page number
  10  // page size
);

console.log(`Page ${result.page} of ${result.totalPages}`);
console.log(`Showing ${result.offers.length} of ${result.totalCount} offers`);
console.log(`Has next page: ${result.hasNextPage}`);
console.log(`Has previous page: ${result.hasPreviousPage}`);

// Navigate to next page
if (result.hasNextPage) {
  const nextPage = await seaportService.getPaginatedOffers(
    tokenId,
    result.page + 1,
    10
  );
}
```

**Response Structure**:
```typescript
{
  offers: SeaportOrder[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
```

### 2. Paginated Trade History

Load trade history with lazy loading support.

```typescript
// Get first page of trade history
const result = await seaportService.getPaginatedTradeHistory(
  tokenId,
  1,  // page number
  10  // page size
);

console.log(`Loaded ${result.trades.length} trades`);
console.log(`Total: ${result.totalCount} trades`);

// Load more trades
if (result.hasNextPage) {
  const moreTrades = await seaportService.getPaginatedTradeHistory(
    tokenId,
    result.page + 1,
    10
  );
}
```

**Response Structure**:
```typescript
{
  trades: Array<{
    orderHash: OrderHash;
    buyer: Address;
    seller: Address;
    price: string;
    timestamp: number;
    transactionHash: string;
  }>;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
```

## React Hooks

### 1. useBatchMarketplaceData

Hook for batch fetching marketplace data.

```typescript
import { useBatchMarketplaceData } from '@/hooks/use-batch-marketplace-data';

function MyComponent() {
  const {
    orders,
    nftApprovals,
    orderStatuses,
    isLoading,
    error,
    refetch,
    fetchOrders,
    checkNFTApprovals,
    checkOrderStatuses
  } = useBatchMarketplaceData({
    orderHashes: ['0x123...', '0x456...'],
    tokenIds: ['1', '2', '3'],
    nftContract: '0xNFT_CONTRACT',
    enabled: true
  });

  // Access batch-fetched data
  const order1 = orders.get('0x123...');
  const token1Approved = nftApprovals.get('1');
  const order1Status = orderStatuses.get('0x123...');

  return (
    <div>
      {isLoading && <p>Loading...</p>}
      {error && <p>Error: {error.message}</p>}
      {/* Render data */}
    </div>
  );
}
```

### 2. usePaginatedOffers

Hook for paginated offer display.

```typescript
import { usePaginatedOffers } from '@/hooks/use-batch-marketplace-data';

function OffersList({ tokenId }: { tokenId: string }) {
  const {
    offers,
    page,
    totalPages,
    hasNextPage,
    hasPreviousPage,
    isLoading,
    nextPage,
    previousPage,
    goToPage,
    refresh
  } = usePaginatedOffers({
    tokenId,
    pageSize: 10,
    enabled: true
  });

  return (
    <div>
      {offers.map(offer => (
        <OfferCard key={offer.orderHash} offer={offer} />
      ))}
      
      <div className="pagination">
        <button onClick={previousPage} disabled={!hasPreviousPage}>
          Previous
        </button>
        <span>Page {page} of {totalPages}</span>
        <button onClick={nextPage} disabled={!hasNextPage}>
          Next
        </button>
      </div>
    </div>
  );
}
```

### 3. useLazyTradeHistory

Hook for lazy-loaded trade history.

```typescript
import { useLazyTradeHistory } from '@/hooks/use-batch-marketplace-data';

function TradeHistory({ tokenId }: { tokenId: string }) {
  const {
    trades,
    hasMore,
    isLoading,
    isLoadingMore,
    loadMore,
    refresh
  } = useLazyTradeHistory({
    tokenId,
    pageSize: 10,
    enabled: true
  });

  return (
    <div>
      {trades.map((trade, index) => (
        <TradeCard key={`${trade.orderHash}-${index}`} trade={trade} />
      ))}
      
      {hasMore && (
        <button onClick={loadMore} disabled={isLoadingMore}>
          {isLoadingMore ? 'Loading...' : 'Load More'}
        </button>
      )}
    </div>
  );
}
```

## UI Components

### 1. PaginatedOfferList

Pre-built component for paginated offer display.

```typescript
import PaginatedOfferList from '@/components/marketplace/PaginatedOfferList';

function MarketplacePage() {
  return (
    <PaginatedOfferList
      tokenId="123"
      creatorTokenSymbol="CREATOR"
      isOwner={true}
      userAddress="0x..."
      onAcceptOffer={(orderHash) => console.log('Accept', orderHash)}
      onCancelOffer={(orderHash) => console.log('Cancel', orderHash)}
      pageSize={10}
    />
  );
}
```

**Features**:
- Automatic pagination controls
- Previous/Next navigation
- Page number display
- Refresh button
- Loading states
- Empty state handling

### 2. LazyTradeHistory

Pre-built component for lazy-loaded trade history.

```typescript
import LazyTradeHistory from '@/components/marketplace/LazyTradeHistory';

function MarketplacePage() {
  return (
    <LazyTradeHistory
      tokenId="123"
      creatorTokenSymbol="CREATOR"
      explorerUrl="https://testnet.snowtrace.io"
      pageSize={10}
    />
  );
}
```

**Features**:
- Lazy loading on demand
- Load more button
- Transaction links
- Refresh functionality
- Loading states
- Empty state handling

## Performance Benefits

### Before (Sequential)
```typescript
// Fetch 10 orders sequentially
const orders = [];
for (const hash of orderHashes) {
  const order = await getOrder(hash); // 10 separate requests
  orders.push(order);
}
// Total time: ~10 seconds (1s per request)
```

### After (Batch)
```typescript
// Fetch 10 orders in parallel
const orders = await batchGetOrders(orderHashes); // 1 batch request
// Total time: ~1 second (all parallel)
```

**Performance Improvement**: 10x faster for 10 orders!

## Best Practices

### 1. Use Batch Operations for Multiple Items
```typescript
// ❌ Bad: Sequential fetching
for (const hash of orderHashes) {
  const order = await seaportService.getListing(hash);
}

// ✅ Good: Batch fetching
const orders = await seaportService.batchGetOrders(orderHashes);
```

### 2. Implement Pagination for Large Lists
```typescript
// ❌ Bad: Load all offers at once
const allOffers = await seaportService.getOffers(tokenId); // Could be 100+ offers

// ✅ Good: Use pagination
const { offers } = await seaportService.getPaginatedOffers(tokenId, 1, 10);
```

### 3. Use Lazy Loading for Trade History
```typescript
// ❌ Bad: Load entire history upfront
const allTrades = await fetchAllTradeHistory(tokenId);

// ✅ Good: Load on demand
const { trades, loadMore } = useLazyTradeHistory({ tokenId });
```

### 4. Combine with Caching
```typescript
import { getSeaportCache } from '@/lib/seaport-cache';

const cache = getSeaportCache();

// Check cache first
const cachedOrders = orderHashes
  .map(hash => cache.getOrder(hash))
  .filter(order => order !== null);

// Fetch only missing orders
const missingHashes = orderHashes.filter(
  hash => !cache.getOrder(hash)
);

if (missingHashes.length > 0) {
  const newOrders = await seaportService.batchGetOrders(missingHashes);
  newOrders.forEach((order, i) => {
    if (order) {
      cache.cacheOrder(missingHashes[i], order);
    }
  });
}
```

## Error Handling

All batch operations handle errors gracefully:

```typescript
// Individual failures don't break the entire batch
const orders = await seaportService.batchGetOrders([
  '0x123...', // Valid
  '0x456...', // Invalid
  '0x789...'  // Valid
]);

// Result: [Order, null, Order]
// Invalid orders return null instead of throwing
```

## Monitoring Performance

Track batch operation performance:

```typescript
console.time('Batch Fetch');
const orders = await seaportService.batchGetOrders(orderHashes);
console.timeEnd('Batch Fetch');
// Output: Batch Fetch: 1.2s

console.log(`Fetched ${orders.filter(o => o !== null).length}/${orderHashes.length} orders`);
```

## Integration with Existing Code

The batch operations are fully compatible with existing code:

```typescript
// Old way still works
const order = await seaportService.getListing(tokenId);

// New way for multiple orders
const orders = await seaportService.batchGetOrders([tokenId1, tokenId2]);

// Mix and match as needed
```

## Summary

- **Batch Operations**: Fetch multiple items in parallel for 10x+ performance improvement
- **Pagination**: Handle large offer lists efficiently (10 per page default)
- **Lazy Loading**: Load trade history on demand to reduce initial load time
- **React Hooks**: Pre-built hooks for easy integration
- **UI Components**: Ready-to-use components with pagination and lazy loading
- **Backward Compatible**: Works alongside existing code

**Requirements Satisfied**: 20.1, 20.2, 20.5
