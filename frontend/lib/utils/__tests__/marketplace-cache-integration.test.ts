/**
 * Integration tests for marketplace cache with invalidation
 * 
 * Tests Requirements:
 * - 5.2: Cache trade history for 5 minutes
 * - 5.3: Return cached results on repeated queries
 * - 5.4: Invalidate cache on new events
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { 
  getMarketplaceCache, 
  MarketplaceCacheManager,
  resetMarketplaceCache,
  DEFAULT_TTL 
} from '../marketplace-cache';

describe('Marketplace Cache Integration', () => {
  let cache: ReturnType<typeof getMarketplaceCache>;

  beforeEach(() => {
    // Reset cache before each test
    resetMarketplaceCache();
    cache = getMarketplaceCache();
  });

  afterEach(() => {
    // Clean up
    resetMarketplaceCache();
  });

  describe('Trade History Cache TTL', () => {
    it('should cache trade history with 5 minute TTL (Requirement 5.2)', () => {
      const tokenId = 'test-token-123';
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

      // Set cache
      cache.set(cacheKey, tradeHistory);

      // Verify TTL is 5 minutes (300000ms)
      const stats = cache.getStats();
      const entry = stats.entries.find(e => e.key === cacheKey);
      
      expect(entry).toBeDefined();
      expect(entry?.ttl).toBe(DEFAULT_TTL.HISTORY);
      expect(entry?.ttl).toBe(300000); // 5 minutes in milliseconds
    });

    it('should return cached results on repeated queries (Requirement 5.3)', () => {
      const tokenId = 'test-token-456';
      const tradeHistory = [
        {
          tokenId,
          buyer: '0x789' as `0x${string}`,
          seller: '0xabc' as `0x${string}`,
          price: '200',
          timestamp: Date.now(),
          transactionHash: '0xdef' as `0x${string}`,
        },
      ];

      // Generate cache key
      const cacheKey = MarketplaceCacheManager.generateHistoryKey(tokenId);

      // Set cache
      cache.set(cacheKey, tradeHistory);

      // First query - should return cached data
      const firstResult = cache.get(cacheKey);
      expect(firstResult).toEqual(tradeHistory);

      // Second query - should return same cached data
      const secondResult = cache.get(cacheKey);
      expect(secondResult).toEqual(tradeHistory);
      expect(secondResult).toBe(firstResult); // Same reference
    });

    it('should expire cache after TTL', async () => {
      const tokenId = 'test-token-789';
      const tradeHistory = [
        {
          tokenId,
          buyer: '0xaaa' as `0x${string}`,
          seller: '0xbbb' as `0x${string}`,
          price: '300',
          timestamp: Date.now(),
          transactionHash: '0xccc' as `0x${string}`,
        },
      ];

      // Generate cache key with very short TTL for testing
      const cacheKey = MarketplaceCacheManager.generateHistoryKey(tokenId);
      cache.set(cacheKey, tradeHistory, 100); // 100ms TTL

      // Should be cached immediately
      expect(cache.get(cacheKey)).toEqual(tradeHistory);

      // Wait for TTL to expire
      await new Promise(resolve => setTimeout(resolve, 150));

      // Should be expired
      expect(cache.get(cacheKey)).toBeNull();
    });
  });

  describe('Cache Invalidation on Events', () => {
    it('should invalidate history cache on trade event (Requirement 5.4)', () => {
      const tokenId = 'test-token-trade';
      const cacheKey = MarketplaceCacheManager.generateHistoryKey(tokenId);
      
      // Set up cache
      cache.set(cacheKey, [{ tokenId, price: '100' }]);
      cache.set(`listing:${tokenId}` as any, { tokenId, price: '100' });
      cache.set(`offers:${tokenId}` as any, [{ tokenId, amount: '50' }]);

      // Verify cache is set
      expect(cache.has(cacheKey)).toBe(true);
      expect(cache.has(`listing:${tokenId}` as any)).toBe(true);
      expect(cache.has(`offers:${tokenId}` as any)).toBe(true);

      // Invalidate on trade event
      cache.invalidateOnEvent(tokenId, 'trade');

      // All caches for this token should be cleared
      expect(cache.has(cacheKey)).toBe(false);
      expect(cache.has(`listing:${tokenId}` as any)).toBe(false);
      expect(cache.has(`offers:${tokenId}` as any)).toBe(false);
    });

    it('should invalidate listing cache on listing event (Requirement 5.4)', () => {
      const tokenId = 'test-token-listing';
      const historyCacheKey = MarketplaceCacheManager.generateHistoryKey(tokenId);
      const listingCacheKey = `listing:${tokenId}` as any;
      const offersCacheKey = `offers:${tokenId}` as any;
      
      // Set up cache
      cache.set(historyCacheKey, [{ tokenId, price: '100' }]);
      cache.set(listingCacheKey, { tokenId, price: '100' });
      cache.set(offersCacheKey, [{ tokenId, amount: '50' }]);

      // Invalidate on listing event
      cache.invalidateOnEvent(tokenId, 'listing');

      // History and listing should be cleared, offers should remain
      expect(cache.has(historyCacheKey)).toBe(false);
      expect(cache.has(listingCacheKey)).toBe(false);
      expect(cache.has(offersCacheKey)).toBe(true); // Offers not affected by listing event
    });

    it('should invalidate offers cache on offer event (Requirement 5.4)', () => {
      const tokenId = 'test-token-offer';
      const historyCacheKey = MarketplaceCacheManager.generateHistoryKey(tokenId);
      const listingCacheKey = `listing:${tokenId}` as any;
      const offersCacheKey = `offers:${tokenId}` as any;
      
      // Set up cache
      cache.set(historyCacheKey, [{ tokenId, price: '100' }]);
      cache.set(listingCacheKey, { tokenId, price: '100' });
      cache.set(offersCacheKey, [{ tokenId, amount: '50' }]);

      // Invalidate on offer event
      cache.invalidateOnEvent(tokenId, 'offer');

      // History and offers should be cleared, listing should remain
      expect(cache.has(historyCacheKey)).toBe(false);
      expect(cache.has(listingCacheKey)).toBe(true); // Listing not affected by offer event
      expect(cache.has(offersCacheKey)).toBe(false);
    });

    it('should invalidate both listing and offers on cancel event (Requirement 5.4)', () => {
      const tokenId = 'test-token-cancel';
      const historyCacheKey = MarketplaceCacheManager.generateHistoryKey(tokenId);
      const listingCacheKey = `listing:${tokenId}` as any;
      const offersCacheKey = `offers:${tokenId}` as any;
      
      // Set up cache
      cache.set(historyCacheKey, [{ tokenId, price: '100' }]);
      cache.set(listingCacheKey, { tokenId, price: '100' });
      cache.set(offersCacheKey, [{ tokenId, amount: '50' }]);

      // Invalidate on cancel event
      cache.invalidateOnEvent(tokenId, 'cancel');

      // History, listing, and offers should all be cleared
      expect(cache.has(historyCacheKey)).toBe(false);
      expect(cache.has(listingCacheKey)).toBe(false);
      expect(cache.has(offersCacheKey)).toBe(false);
    });
  });

  describe('Cache Key Generation', () => {
    it('should generate simple cache key for basic queries (Requirement 5.3)', () => {
      const tokenId = 'test-token-simple';
      const key = MarketplaceCacheManager.generateHistoryKey(tokenId);
      
      expect(key).toBe(`history:${tokenId}`);
    });

    it('should generate cache key with query parameters (Requirement 5.3)', () => {
      const tokenId = 'test-token-params';
      const key = MarketplaceCacheManager.generateHistoryKey(tokenId, {
        fromBlock: 1000,
        toBlock: 2000,
        maxBlocks: 500,
      });
      
      expect(key).toContain(tokenId);
      expect(key).toContain('from:1000');
      expect(key).toContain('to:2000');
      expect(key).toContain('max:500');
    });

    it('should generate different keys for different query parameters', () => {
      const tokenId = 'test-token-diff';
      
      const key1 = MarketplaceCacheManager.generateHistoryKey(tokenId, {
        fromBlock: 1000,
        toBlock: 2000,
      });
      
      const key2 = MarketplaceCacheManager.generateHistoryKey(tokenId, {
        fromBlock: 2000,
        toBlock: 3000,
      });
      
      expect(key1).not.toBe(key2);
    });
  });
});
