// 🚀 SEAPORT CACHE USAGE EXAMPLES
//
// This file demonstrates how to use the SeaportCache for optimal
// marketplace performance.

import React from 'react';
import { getSeaportCache, CacheType } from './seaport-cache';
import type { Address, Hash } from 'viem';

// ============================================================================
// EXAMPLE 1: Basic Cache Usage
// ============================================================================

async function exampleBasicUsage() {
  // Get the singleton cache instance
  const cache = getSeaportCache();

  // Cache an order
  const orderHash = '0x123...' as Hash;
  const order = {
    orderHash,
    offerer: '0xabc...' as Address,
    tokenId: '1',
    price: '100',
    creatorToken: '0xdef...' as Address,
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
    console.log('Order found in cache:', cachedOrder);
  } else {
    console.log('Order not in cache, fetch from blockchain');
  }
}

// ============================================================================
// EXAMPLE 2: Balance Caching
// ============================================================================

async function exampleBalanceCaching() {
  const cache = getSeaportCache();
  
  const userAddress = '0x123...' as Address;
  const tokenAddress = '0xabc...' as Address;

  // Check cache first
  let balance = cache.getBalance(userAddress, tokenAddress);
  
  if (!balance) {
    // Cache miss - fetch from blockchain
    console.log('Fetching balance from blockchain...');
    balance = '1000000000000000000'; // Example: 1 token
    
    // Cache the result
    cache.cacheBalance(userAddress, tokenAddress, balance);
  }

  console.log('User balance:', balance);
}

// ============================================================================
// EXAMPLE 3: Approval Caching
// ============================================================================

async function exampleApprovalCaching() {
  const cache = getSeaportCache();
  
  const owner = '0x123...' as Address;
  const spender = '0xabc...' as Address; // Seaport contract
  const tokenAddress = '0xdef...' as Address;

  // Check cache first
  let approval = cache.getApproval(owner, spender, tokenAddress);
  
  if (!approval) {
    // Cache miss - check on-chain
    console.log('Checking approval on-chain...');
    const isApproved = true; // Example result
    const allowance = '1000000000000000000';
    
    // Cache the result
    cache.cacheApproval(owner, spender, tokenAddress, isApproved, allowance);
    
    approval = { owner, spender, tokenAddress, isApproved, allowance };
  }

  if (approval.isApproved) {
    console.log('Token is approved for Seaport');
  } else {
    console.log('Approval required');
  }
}

// ============================================================================
// EXAMPLE 4: Event-Driven Cache Invalidation
// ============================================================================

async function exampleEventInvalidation() {
  const cache = getSeaportCache();
  
  // When an order is fulfilled, invalidate related caches
  const orderHash = '0x123...' as Hash;
  const tokenId = '1';
  const buyer = '0xabc...' as Address;
  const seller = '0xdef...' as Address;

  // This will invalidate:
  // - Order cache
  // - Order status cache
  // - Event history for the token
  // - User orders for both buyer and seller
  cache.onOrderFulfilled(orderHash, tokenId, buyer, seller);

  console.log('Caches invalidated after order fulfillment');
}

// ============================================================================
// EXAMPLE 5: Pattern-Based Invalidation
// ============================================================================

async function examplePatternInvalidation() {
  const cache = getSeaportCache();
  
  const userAddress = '0x123...' as Address;

  // Invalidate all balances for a user (e.g., after a trade)
  cache.invalidateAllBalances(userAddress);

  // Invalidate all approvals for a user (e.g., after revoking approvals)
  cache.invalidateAllApprovals(userAddress);

  // Invalidate all user orders (e.g., after creating a new order)
  cache.invalidateUserOrders(userAddress);

  // Invalidate by type (e.g., clear all order caches)
  cache.invalidateByType(CacheType.ORDER);

  console.log('Pattern-based invalidation complete');
}

// ============================================================================
// EXAMPLE 6: Cache Statistics and Monitoring
// ============================================================================

async function exampleCacheStatistics() {
  const cache = getSeaportCache();

  // Get basic statistics
  const stats = cache.getStats();
  console.log('Cache Statistics:', {
    hits: stats.hits,
    misses: stats.misses,
    hitRate: `${stats.hitRate.toFixed(2)}%`,
    size: stats.size,
    typeBreakdown: stats.typeBreakdown
  });

  // Get detailed statistics
  const detailedStats = cache.getDetailedStats();
  console.log('Detailed Statistics:', {
    ...detailedStats,
    utilizationRate: `${detailedStats.utilizationRate.toFixed(2)}%`
  });

  // Reset statistics (useful for testing)
  cache.resetStats();
}

// ============================================================================
// EXAMPLE 7: Integration with Seaport Service
// ============================================================================

class SeaportServiceWithCache {
  private cache = getSeaportCache();

  async getOrder(orderHash: Hash) {
    // Try cache first
    let order = this.cache.getOrder(orderHash);
    
    if (!order) {
      // Cache miss - fetch from blockchain
      console.log('Fetching order from blockchain...');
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
      console.log('Fetching balance from blockchain...');
      balance = await this.fetchBalanceFromBlockchain(userAddress, tokenAddress);
      
      // Cache the result
      this.cache.cacheBalance(userAddress, tokenAddress, balance);
    }
    
    return balance;
  }

  async checkApproval(owner: Address, spender: Address, tokenAddress: Address) {
    // Try cache first
    let approval = this.cache.getApproval(owner, spender, tokenAddress);
    
    if (!approval) {
      // Cache miss - check on-chain
      console.log('Checking approval on-chain...');
      const result = await this.checkApprovalOnChain(owner, spender, tokenAddress);
      
      // Cache the result
      this.cache.cacheApproval(
        owner,
        spender,
        tokenAddress,
        result.isApproved,
        result.allowance
      );
      
      approval = result;
    }
    
    return approval;
  }

  // Event handlers
  handleOrderFulfilled(orderHash: Hash, tokenId: string, buyer: Address, seller: Address) {
    // Invalidate caches
    this.cache.onOrderFulfilled(orderHash, tokenId, buyer, seller);
    
    // Also invalidate balances for both parties
    // (they'll be refetched on next access)
    console.log('Order fulfilled, caches invalidated');
  }

  handleOrderCancelled(orderHash: Hash, tokenId: string, offerer: Address) {
    // Invalidate caches
    this.cache.onOrderCancelled(orderHash, tokenId, offerer);
    
    console.log('Order cancelled, caches invalidated');
  }

  // Mock methods (replace with actual implementations)
  private async fetchOrderFromBlockchain(orderHash: Hash) {
    // Implementation here
    return null;
  }

  private async fetchBalanceFromBlockchain(userAddress: Address, tokenAddress: Address) {
    // Implementation here
    return '0';
  }

  private async checkApprovalOnChain(owner: Address, spender: Address, tokenAddress: Address) {
    // Implementation here
    return { owner, spender, tokenAddress, isApproved: false, allowance: '0' };
  }
}

// ============================================================================
// EXAMPLE 8: Custom Cache Configuration
// ============================================================================

async function exampleCustomConfiguration() {
  // Create cache with custom configuration
  const cache = getSeaportCache({
    orderTTL: 60000,        // 60 seconds for orders
    balanceTTL: 5000,       // 5 seconds for balances
    approvalTTL: 120000,    // 2 minutes for approvals
    eventHistoryTTL: 600000, // 10 minutes for event history
    maxCacheSize: 1000      // 1000 entries max
  });

  // Get current configuration
  const config = cache.getConfig();
  console.log('Cache configuration:', config);

  // Update configuration at runtime
  cache.updateConfig({
    orderTTL: 45000 // Change order TTL to 45 seconds
  });
}

// ============================================================================
// EXAMPLE 9: Manual Cache Cleanup
// ============================================================================

async function exampleManualCleanup() {
  const cache = getSeaportCache();

  // Clean up expired entries manually
  const cleanedCount = cache.cleanupExpired();
  console.log(`Cleaned up ${cleanedCount} expired entries`);

  // Clear all cache entries
  cache.clearAll();
  console.log('All cache entries cleared');
}

// ============================================================================
// EXAMPLE 10: React Hook Integration
// ============================================================================

// Example React hook that uses the cache
function useSeaportOrder(orderHash: Hash) {
  const cache = getSeaportCache();
  const [order, setOrder] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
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
        
        // Cache the result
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

// Mock function
async function fetchOrderFromBlockchain(orderHash: Hash) {
  // Implementation here
  return null;
}

export {
  exampleBasicUsage,
  exampleBalanceCaching,
  exampleApprovalCaching,
  exampleEventInvalidation,
  examplePatternInvalidation,
  exampleCacheStatistics,
  SeaportServiceWithCache,
  exampleCustomConfiguration,
  exampleManualCleanup,
  useSeaportOrder
};
