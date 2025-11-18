# Seaport Cache Layer

## Overview

The Seaport Cache Layer provides intelligent caching for marketplace data to optimize performance and reduce blockchain queries. It implements a multi-tier caching strategy with different TTLs for different data types, LRU eviction, event-driven invalidation, and comprehensive monitoring.

## Features

✅ **Multi-tier Caching** - Different TTLs for different data types
✅ **LRU Eviction** - Automatic eviction of oldest entries when cache is full
✅ **Event-driven Invalidation** - Automatic cache invalidation on blockchain events
✅ **Pattern-based Invalidation** - Invalidate multiple entries by pattern
✅ **Type-safe Operations** - Full TypeScript support
✅ **Statistics & Monitoring** - Comprehensive cache metrics
✅ **Singleton Pattern** - Single cache instance across the application
✅ **Configurable** - Customizable TTLs and cache size

## Cache Types and TTLs

| Cache Type | TTL | Purpose |
|------------|-----|---------|
| Orders | 30 seconds | Seaport order data |
| Balances | 10 seconds | Token balances |
| Approvals | 60 seconds | Token approval status |
| Event History | 5 minutes | Historical events |
| Order Status | 30 seconds | Order validation status |
| User Orders | 30 seconds | User's active orders |

## Installation

The cache is already integrated into the project. Simply import and use:

```typescript
import { getSeaportCache } from '@/lib/seaport-cache';

const cache = getSeaportCache();
```

## Basic Usage

### Caching Orders

```typescript
import { getSeaportCache } from '@/lib/seaport-cache';
import type { Hash } from 'viem';

const cache = getSeaportCache();

// Cache an order
const orderHash = '0x123...' as Hash;
const order = {
  orderHash,
  offerer: '0xabc...',
  tokenId: '1',
  price: '100',
  creatorToken: '0xdef...',
  startTime: Date.now(),
  endTime: Date.now() + 86400000,
  isActive: true,
  isFulfilled: false,
  isCancelled: false
};

cache.cacheOrder(orderHash, order);

// Retrieve cached order
const cachedOrder = cache.getOrder(orderHash);
if (cachedOrder) {
  console.log('Cache hit!', cachedOrder);
} else {
  console.log('Cache miss - fetch from blockchain');
}
```

### Caching Balances

```typescript
const userAddress = '0x123...';
const tokenAddress = '0xabc...';

// Cache balance
cache.cacheBalance(userAddress, tokenAddress, '1000000000000000000');

// Retrieve cached balance
const balance = cache.getBalance(userAddress, tokenAddress);
```

### Caching Approvals

```typescript
const owner = '0x123...';
const spender = '0xabc...'; // Seaport contract
const tokenAddress = '0xdef...';

// Cache approval
cache.cacheApproval(owner, spender, tokenAddress, true, '1000000000000000000');

// Retrieve cached approval
const approval = cache.getApproval(owner, spender, tokenAddress);
if (approval?.isApproved) {
  console.log('Token is approved');
}
```

## Event-Driven Invalidation

The cache automatically invalidates relevant entries when blockchain events occur:

### Order Fulfilled Event

```typescript
// When an order is fulfilled
cache.onOrderFulfilled(orderHash, tokenId, buyer, seller);

// This invalidates:
// - Order cache
// - Order status cache
// - Event history for the token
// - User orders for both buyer and seller
```

### Order Cancelled Event

```typescript
// When an order is cancelled
cache.onOrderCancelled(orderHash, tokenId, offerer);

// This invalidates:
// - Order cache
// - Order status cache
// - Event history for the token
// - User orders for the offerer
```

### Balance Change Event

```typescript
// When a balance changes
cache.onBalanceChange(userAddress, tokenAddress);

// This invalidates:
// - Balance cache for the specific token
```

### Approval Change Event

```typescript
// When an approval changes
cache.onApprovalChange(owner, spender, tokenAddress);

// This invalidates:
// - Approval cache for the specific approval
```

## Pattern-Based Invalidation

Invalidate multiple cache entries at once:

```typescript
// Invalidate all balances for a user
cache.invalidateAllBalances(userAddress);

// Invalidate all approvals for a user
cache.invalidateAllApprovals(userAddress);

// Invalidate all user orders
cache.invalidateUserOrders(userAddress);

// Invalidate by cache type
cache.invalidateByType(CacheType.ORDER);

// Invalidate by custom pattern
cache.invalidateByPattern('order::0x123');
```

## Cache Statistics

Monitor cache performance:

```typescript
// Get basic statistics
const stats = cache.getStats();
console.log({
  hits: stats.hits,
  misses: stats.misses,
  hitRate: `${stats.hitRate.toFixed(2)}%`,
  size: stats.size,
  typeBreakdown: stats.typeBreakdown
});

// Get detailed statistics
const detailedStats = cache.getDetailedStats();
console.log({
  ...detailedStats,
  evictions: detailedStats.evictions,
  invalidations: detailedStats.invalidations,
  utilizationRate: `${detailedStats.utilizationRate.toFixed(2)}%`
});

// Reset statistics
cache.resetStats();
```

## Custom Configuration

Customize cache behavior:

```typescript
import { getSeaportCache } from '@/lib/seaport-cache';

// Create cache with custom configuration
const cache = getSeaportCache({
  orderTTL: 60000,        // 60 seconds
  balanceTTL: 5000,       // 5 seconds
  approvalTTL: 120000,    // 2 minutes
  eventHistoryTTL: 600000, // 10 minutes
  maxCacheSize: 1000      // 1000 entries
});

// Update configuration at runtime
cache.updateConfig({
  orderTTL: 45000 // Change to 45 seconds
});

// Get current configuration
const config = cache.getConfig();
```

## Integration with Seaport Service

Example integration with a Seaport service:

```typescript
class SeaportService {
  private cache = getSeaportCache();

  async getOrder(orderHash: Hash) {
    // Try cache first
    let order = this.cache.getOrder(orderHash);
    
    if (!order) {
      // Cache miss - fetch from blockchain
      order = await this.fetchOrderFromBlockchain(orderHash);
      
      // Cache the result
      if (order) {
        this.cache.cacheOrder(orderHash, order);
      }
    }
    
    return order;
  }

  async getUserBalance(userAddress: Address, tokenAddress: Address) {
    // Try cache first
    let balance = this.cache.getBalance(userAddress, tokenAddress);
    
    if (!balance) {
      // Cache miss - fetch from blockchain
      balance = await this.fetchBalanceFromBlockchain(userAddress, tokenAddress);
      
      // Cache the result
      this.cache.cacheBalance(userAddress, tokenAddress, balance);
    }
    
    return balance;
  }

  // Event handlers
  handleOrderFulfilled(orderHash: Hash, tokenId: string, buyer: Address, seller: Address) {
    this.cache.onOrderFulfilled(orderHash, tokenId, buyer, seller);
  }

  handleOrderCancelled(orderHash: Hash, tokenId: string, offerer: Address) {
    this.cache.onOrderCancelled(orderHash, tokenId, offerer);
  }
}
```

## React Hook Integration

Example React hook using the cache:

```typescript
import { getSeaportCache } from '@/lib/seaport-cache';
import { useState, useEffect } from 'react';
import type { Hash } from 'viem';

function useSeaportOrder(orderHash: Hash) {
  const cache = getSeaportCache();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrder() {
      // Try cache first
      let cachedOrder = cache.getOrder(orderHash);
      
      if (cachedOrder) {
        setOrder(cachedOrder);
        setLoading(false);
        return;
      }

      // Cache miss - fetch from blockchain
      setLoading(true);
      try {
        const fetchedOrder = await fetchOrderFromBlockchain(orderHash);
        
        if (fetchedOrder) {
          cache.cacheOrder(orderHash, fetchedOrder);
          setOrder(fetchedOrder);
        }
      } catch (error) {
        console.error('Failed to fetch order:', error);
      } finally {
        setLoading(false);
      }
    }

    loadOrder();
  }, [orderHash]);

  return { order, loading };
}
```

## Manual Cache Management

### Cleanup Expired Entries

```typescript
// Manually clean up expired entries
const cleanedCount = cache.cleanupExpired();
console.log(`Cleaned up ${cleanedCount} expired entries`);
```

### Clear All Cache

```typescript
// Clear all cache entries
cache.clearAll();
```

### Reset Cache Instance

```typescript
import { resetSeaportCache } from '@/lib/seaport-cache';

// Reset the singleton instance (useful for testing)
resetSeaportCache();
```

## Performance Considerations

### Cache Hit Rate

Monitor your cache hit rate to ensure optimal performance:

```typescript
const stats = cache.getStats();
if (stats.hitRate < 50) {
  console.warn('Low cache hit rate - consider increasing TTLs');
}
```

### Cache Size

Monitor cache utilization:

```typescript
const detailedStats = cache.getDetailedStats();
if (detailedStats.utilizationRate > 90) {
  console.warn('Cache nearly full - consider increasing maxCacheSize');
}
```

### TTL Tuning

Adjust TTLs based on your use case:

- **High-frequency data** (balances): Short TTL (5-10 seconds)
- **Medium-frequency data** (orders): Medium TTL (30-60 seconds)
- **Low-frequency data** (approvals): Long TTL (60-120 seconds)
- **Historical data** (event history): Very long TTL (5-10 minutes)

## Best Practices

1. **Always check cache first** before making blockchain queries
2. **Invalidate on events** to keep cache fresh
3. **Monitor statistics** to optimize TTLs and cache size
4. **Use pattern invalidation** for bulk updates
5. **Handle cache misses gracefully** with proper error handling
6. **Clean up periodically** in long-running applications
7. **Test cache behavior** in development mode (logs are enabled)

## Debugging

Enable development mode logging by setting `NODE_ENV=development`:

```bash
NODE_ENV=development npm run dev
```

This will log:
- Cache hits and misses
- Cache invalidations
- LRU evictions
- Configuration changes

## Requirements Satisfied

This implementation satisfies the following requirements:

- **Requirement 20.1**: Caching layer with configurable TTLs
- **Requirement 20.2**: Performance optimization through reduced blockchain queries

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Seaport Cache Layer                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Orders     │  │   Balances   │  │  Approvals   │     │
│  │  (30s TTL)   │  │  (10s TTL)   │  │  (60s TTL)   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │Event History │  │Order Status  │  │ User Orders  │     │
│  │  (5m TTL)    │  │  (30s TTL)   │  │  (30s TTL)   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│                    LRU Eviction Engine                       │
├─────────────────────────────────────────────────────────────┤
│                  Event-Driven Invalidation                   │
├─────────────────────────────────────────────────────────────┤
│                   Statistics & Monitoring                    │
└─────────────────────────────────────────────────────────────┘
```

## Testing

See `seaport-cache.example.ts` for comprehensive usage examples.

## Support

For issues or questions, please refer to the main project documentation or contact the development team.
