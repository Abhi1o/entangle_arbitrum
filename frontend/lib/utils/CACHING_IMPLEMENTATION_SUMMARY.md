# Marketplace Cache Implementation Summary

## Overview

This document summarizes the implementation of caching with invalidation for the Seaport event querying system, addressing Requirements 5.2, 5.3, and 5.4.

## Changes Made

### 1. Updated Cache TTL for Trade History (Requirement 5.2)

**File:** `frontend/lib/utils/marketplace-cache.ts`

- Changed trade history cache TTL from 1 minute (60000ms) to 5 minutes (300000ms)
- This reduces the number of RPC calls while still providing reasonably fresh data

```typescript
export const DEFAULT_TTL = {
  LISTING: 30000,      // 30 seconds
  OFFERS: 30000,       // 30 seconds
  HISTORY: 300000,     // 5 minutes (Requirement 5.2) ← CHANGED
  WINDOW: 10000,       // 10 seconds
  BALANCE: 15000,      // 15 seconds
};
```

### 2. Added Cache Invalidation on Events (Requirement 5.4)

**File:** `frontend/lib/utils/marketplace-cache.ts`

Added `invalidateOnEvent()` method to clear relevant cache entries when marketplace events occur:

```typescript
invalidateOnEvent(tokenId: string, eventType: 'listing' | 'offer' | 'trade' | 'cancel'): void
```

**Event-based invalidation logic:**
- **Trade event**: Clears all caches for the token (listing, offers, history)
- **Listing event**: Clears listing and history caches
- **Offer event**: Clears offers and history caches
- **Cancel event**: Clears listing, offers, and history caches

### 3. Added Cache Key Generation for Trade History (Requirement 5.3)

**File:** `frontend/lib/utils/marketplace-cache.ts`

Added static method `generateHistoryKey()` to create cache keys with optional query parameters:

```typescript
static generateHistoryKey(tokenId: string, options?: {
  fromBlock?: number;
  toBlock?: number;
  maxBlocks?: number;
}): CacheKey
```

**Features:**
- Simple key for basic queries: `history:${tokenId}`
- Parameterized key for specific queries: `history:${tokenId}:from:1000:to:2000:max:500`
- Enables more granular caching based on query parameters

### 4. Updated useMarketplaceData Hook

**File:** `frontend/hooks/use-marketplace-data.ts`

**Changes:**
1. Updated event handlers to use `invalidateOnEvent()` instead of `clearCache()`
2. Updated `fetchHistory()` to use `generateHistoryKey()` for cache key generation
3. Added logging for cache operations

**Event handler updates:**
```typescript
onOrderFulfilled: (event) => {
  cache.current.invalidateOnEvent(tokenId, 'trade');
  debouncedRefresh();
}

onOrderCancelled: (event) => {
  cache.current.invalidateOnEvent(tokenId, 'cancel');
  debouncedRefresh();
}

onOrderValidated: (event) => {
  cache.current.invalidateOnEvent(tokenId, 'listing');
  debouncedRefresh();
}
```

## Testing

### Integration Tests

**File:** `frontend/lib/utils/__tests__/marketplace-cache-integration.test.ts`

Created comprehensive integration tests covering:

1. **Trade History Cache TTL (Requirement 5.2)**
   - ✅ Verifies cache TTL is set to 5 minutes (300000ms)
   - ✅ Verifies cache expires after TTL

2. **Cache Hit on Repeated Queries (Requirement 5.3)**
   - ✅ Verifies repeated queries return cached results
   - ✅ Verifies cache key generation works correctly
   - ✅ Verifies different parameters generate different keys

3. **Cache Invalidation on Events (Requirement 5.4)**
   - ✅ Verifies trade events clear all caches
   - ✅ Verifies listing events clear listing and history caches
   - ✅ Verifies offer events clear offers and history caches
   - ✅ Verifies cancel events clear listing, offers, and history caches

**Test Results:**
```
✓ lib/utils/__tests__/marketplace-cache-integration.test.ts (10 tests) 177ms
  ✓ Marketplace Cache Integration (10)
    ✓ Trade History Cache TTL (3)
    ✓ Cache Invalidation on Events (4)
    ✓ Cache Key Generation (3)

Test Files  1 passed (1)
     Tests  10 passed (10)
```

## Requirements Coverage

### ✅ Requirement 5.2: Cache trade history for 5 minutes
- Trade history cache TTL set to 300000ms (5 minutes)
- Verified by test: "should cache trade history with 5 minute TTL"

### ✅ Requirement 5.3: Return cached results on repeated queries
- Cache key generation implemented with `generateHistoryKey()`
- Cache hit logic in `fetchHistory()` returns cached data
- Verified by test: "should return cached results on repeated queries"

### ✅ Requirement 5.4: Invalidate cache on new events
- `invalidateOnEvent()` method clears relevant caches based on event type
- Event handlers in `useMarketplaceData` hook call `invalidateOnEvent()`
- Verified by tests: "should invalidate history cache on trade event", etc.

## Benefits

1. **Reduced RPC Calls**: 5-minute cache TTL significantly reduces blockchain queries
2. **Improved Performance**: Cached results return instantly without network calls
3. **Real-time Updates**: Cache invalidation ensures users see fresh data after events
4. **Granular Caching**: Parameterized cache keys enable efficient caching of different queries
5. **Automatic Cleanup**: Cache entries expire automatically after TTL

## Usage Example

```typescript
// In a component using useMarketplaceData hook
const { tradeHistory, refresh } = useMarketplaceData({
  tokenId: '123',
  auctionEndTime: 1234567890,
  meetingStartTime: 1234567890,
  creatorToken: { hasToken: true, tokenAddress: '0x...' },
  userAddress: '0x...',
  isConnected: true,
  enableCache: true,  // Enable caching (default: true)
  enableRealtime: true, // Enable real-time event listening (default: true)
});

// First query: Fetches from blockchain and caches for 5 minutes
// Subsequent queries within 5 minutes: Returns cached data instantly
// When new event occurs: Cache is invalidated, next query fetches fresh data
```

## Future Enhancements

1. **Persistent Cache**: Consider using localStorage or IndexedDB for cache persistence across page reloads
2. **Cache Warming**: Pre-fetch and cache data for popular tokens
3. **Cache Statistics**: Add metrics to monitor cache hit/miss rates
4. **Configurable TTL**: Allow per-token or per-user cache TTL configuration
5. **Smart Invalidation**: Only invalidate specific cache entries based on event details (e.g., only invalidate if event affects the cached token)

## Related Files

- `frontend/lib/utils/marketplace-cache.ts` - Cache implementation
- `frontend/hooks/use-marketplace-data.ts` - Hook using cache
- `frontend/lib/marketplace-service.ts` - Service with getTradeHistory
- `frontend/lib/utils/__tests__/marketplace-cache-integration.test.ts` - Integration tests
- `frontend/lib/config/seaport-query-config.ts` - Configuration with cache settings

## Notes

- Cache is in-memory only and will be cleared on page refresh
- Cache cleanup runs automatically every 60 seconds to remove expired entries
- Cache invalidation is event-driven and happens immediately when events are detected
- The implementation is backward compatible with existing code
