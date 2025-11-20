/**
 * Cache Demonstration Script
 * 
 * This script demonstrates the caching functionality with invalidation.
 * Run with: npx tsx frontend/lib/utils/__tests__/cache-demo.ts
 */

import { 
  getMarketplaceCache, 
  MarketplaceCacheManager,
  resetMarketplaceCache,
  DEFAULT_TTL 
} from '../marketplace-cache';

async function demonstrateCaching() {
  console.log('🎯 Marketplace Cache Demonstration\n');
  
  // Reset cache
  resetMarketplaceCache();
  const cache = getMarketplaceCache();
  
  // Example 1: Basic caching
  console.log('📝 Example 1: Basic Trade History Caching');
  console.log('─'.repeat(50));
  
  const tokenId = 'demo-token-123';
  const tradeHistory = [
    {
      tokenId,
      buyer: '0x123' as `0x${string}`,
      seller: '0x456' as `0x${string}`,
      price: '100',
      timestamp: Date.now(),
      transactionHash: '0xabc' as `0x${string}`,
    },
  ];
  
  // Generate cache key
  const cacheKey = MarketplaceCacheManager.generateHistoryKey(tokenId);
  console.log(`Cache Key: ${cacheKey}`);
  
  // Set cache
  cache.set(cacheKey, tradeHistory);
  console.log('✅ Trade history cached with 5 minute TTL');
  
  // Get from cache
  const cached = cache.get(cacheKey);
  console.log(`✅ Retrieved from cache: ${cached ? 'SUCCESS' : 'FAILED'}`);
  console.log(`   Data: ${JSON.stringify(cached?.[0], null, 2)}\n`);
  
  // Example 2: Cache with parameters
  console.log('📝 Example 2: Parameterized Cache Keys');
  console.log('─'.repeat(50));
  
  const key1 = MarketplaceCacheManager.generateHistoryKey(tokenId, {
    fromBlock: 1000,
    toBlock: 2000,
  });
  
  const key2 = MarketplaceCacheManager.generateHistoryKey(tokenId, {
    fromBlock: 2000,
    toBlock: 3000,
  });
  
  console.log(`Key 1: ${key1}`);
  console.log(`Key 2: ${key2}`);
  console.log(`Keys are different: ${key1 !== key2 ? 'YES ✅' : 'NO ❌'}\n`);
  
  // Example 3: Cache invalidation
  console.log('📝 Example 3: Cache Invalidation on Events');
  console.log('─'.repeat(50));
  
  // Set up multiple caches
  cache.set(`listing:${tokenId}` as any, { tokenId, price: '100' });
  cache.set(`offers:${tokenId}` as any, [{ tokenId, amount: '50' }]);
  cache.set(cacheKey, tradeHistory);
  
  console.log('✅ Set up caches for listing, offers, and history');
  console.log(`   Listing cached: ${cache.has(`listing:${tokenId}` as any)}`);
  console.log(`   Offers cached: ${cache.has(`offers:${tokenId}` as any)}`);
  console.log(`   History cached: ${cache.has(cacheKey)}`);
  
  // Simulate a trade event
  console.log('\n🔔 Simulating trade event...');
  cache.invalidateOnEvent(tokenId, 'trade');
  
  console.log('After trade event:');
  console.log(`   Listing cached: ${cache.has(`listing:${tokenId}` as any)} (should be false)`);
  console.log(`   Offers cached: ${cache.has(`offers:${tokenId}` as any)} (should be false)`);
  console.log(`   History cached: ${cache.has(cacheKey)} (should be false)\n`);
  
  // Example 4: Cache statistics
  console.log('📝 Example 4: Cache Statistics');
  console.log('─'.repeat(50));
  
  // Add some test data
  cache.set(`listing:token1` as any, { tokenId: 'token1' });
  cache.set(`offers:token2` as any, [{ tokenId: 'token2' }]);
  cache.set(`history:token3` as any, [{ tokenId: 'token3' }]);
  
  const stats = cache.getStats();
  console.log(`Total cache entries: ${stats.size}`);
  console.log('Cache entries:');
  stats.entries.forEach(entry => {
    console.log(`   - ${entry.key} (age: ${Math.round(entry.age)}ms, TTL: ${entry.ttl}ms)`);
  });
  
  console.log('\n✅ Cache demonstration complete!');
  
  // Cleanup
  resetMarketplaceCache();
}

// Run demonstration
demonstrateCaching().catch(console.error);
