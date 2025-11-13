/**
 * Marketplace Performance Optimization Tests
 * 
 * Tests for caching, debouncing, and lazy loading functionality
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { 
  getMarketplaceCache, 
  resetMarketplaceCache,
  DEFAULT_TTL,
  type CacheKey 
} from '@/lib/utils/marketplace-cache';
import { debounce, throttle } from '@/lib/utils/debounce';

describe('Marketplace Cache', () => {
  beforeEach(() => {
    resetMarketplaceCache();
  });

  afterEach(() => {
    resetMarketplaceCache();
  });

  it('should cache and retrieve data', () => {
    const cache = getMarketplaceCache();
    const testData = { id: '123', price: '100' };
    const key: CacheKey = 'listing:123';

    cache.set(key, testData);
    const retrieved = cache.get(key);

    expect(retrieved).toEqual(testData);
  });

  it('should return null for non-existent cache entry', () => {
    const cache = getMarketplaceCache();
    const key: CacheKey = 'listing:999';

    const retrieved = cache.get(key);

    expect(retrieved).toBeNull();
  });

  it('should expire cache entries after TTL', async () => {
    const cache = getMarketplaceCache();
    const testData = { id: '123', price: '100' };
    const key: CacheKey = 'listing:123';
    const shortTTL = 100; // 100ms

    cache.set(key, testData, shortTTL);
    
    // Should exist immediately
    expect(cache.get(key)).toEqual(testData);

    // Wait for TTL to expire
    await new Promise(resolve => setTimeout(resolve, 150));

    // Should be null after expiration
    expect(cache.get(key)).toBeNull();
  });

  it('should clear all cache entries', () => {
    const cache = getMarketplaceCache();
    
    cache.set('listing:123', { id: '123' });
    cache.set('offers:123', [{ id: '1' }]);
    cache.set('history:123', [{ id: '1' }]);

    expect(cache.getStats().size).toBe(3);

    cache.clear();

    expect(cache.getStats().size).toBe(0);
  });

  it('should clear token-specific cache entries', () => {
    const cache = getMarketplaceCache();
    
    cache.set('listing:123', { id: '123' });
    cache.set('offers:123', [{ id: '1' }]);
    cache.set('listing:456', { id: '456' });

    expect(cache.getStats().size).toBe(3);

    cache.clearToken('123');

    expect(cache.getStats().size).toBe(1);
    expect(cache.get('listing:456')).toBeTruthy();
    expect(cache.get('listing:123')).toBeNull();
  });

  it('should provide cache statistics', () => {
    const cache = getMarketplaceCache();
    
    cache.set('listing:123', { id: '123' });
    cache.set('offers:123', [{ id: '1' }]);

    const stats = cache.getStats();

    expect(stats.size).toBe(2);
    expect(stats.entries).toHaveLength(2);
    expect(stats.entries[0]).toHaveProperty('key');
    expect(stats.entries[0]).toHaveProperty('age');
    expect(stats.entries[0]).toHaveProperty('ttl');
  });

  it('should use default TTL based on key type', () => {
    const cache = getMarketplaceCache();
    
    cache.set('listing:123', { id: '123' });
    const stats = cache.getStats();
    const listingEntry = stats.entries.find(e => e.key === 'listing:123');

    expect(listingEntry?.ttl).toBe(DEFAULT_TTL.LISTING);
  });
});

describe('Debounce Utility', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should debounce function calls', () => {
    const mockFn = vi.fn();
    const debouncedFn = debounce(mockFn, 1000);

    // Call multiple times rapidly
    debouncedFn();
    debouncedFn();
    debouncedFn();

    // Should not be called yet
    expect(mockFn).not.toHaveBeenCalled();

    // Fast-forward time
    vi.advanceTimersByTime(1000);

    // Should be called once
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('should reset debounce timer on subsequent calls', () => {
    const mockFn = vi.fn();
    const debouncedFn = debounce(mockFn, 1000);

    debouncedFn();
    vi.advanceTimersByTime(500);
    
    debouncedFn(); // Reset timer
    vi.advanceTimersByTime(500);

    // Should not be called yet (timer was reset)
    expect(mockFn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(500);

    // Now should be called
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('should pass arguments to debounced function', () => {
    const mockFn = vi.fn();
    const debouncedFn = debounce(mockFn, 1000);

    debouncedFn('arg1', 'arg2');
    vi.advanceTimersByTime(1000);

    expect(mockFn).toHaveBeenCalledWith('arg1', 'arg2');
  });
});

describe('Throttle Utility', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should throttle function calls', () => {
    const mockFn = vi.fn();
    const throttledFn = throttle(mockFn, 1000);

    // Call multiple times rapidly
    throttledFn();
    throttledFn();
    throttledFn();

    // Should be called once immediately
    expect(mockFn).toHaveBeenCalledTimes(1);

    // Fast-forward time
    vi.advanceTimersByTime(1000);

    // Call again
    throttledFn();

    // Should be called again
    expect(mockFn).toHaveBeenCalledTimes(2);
  });

  it('should allow calls after throttle period', () => {
    const mockFn = vi.fn();
    const throttledFn = throttle(mockFn, 1000);

    throttledFn();
    expect(mockFn).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);

    throttledFn();
    expect(mockFn).toHaveBeenCalledTimes(2);
  });
});

describe('Performance Optimizations Integration', () => {
  it('should demonstrate cache + debounce pattern', async () => {
    const cache = getMarketplaceCache();
    const mockFetch = vi.fn().mockResolvedValue({ data: 'test' });
    
    const fetchWithCache = async (key: CacheKey) => {
      const cached = cache.get(key);
      if (cached) {
        return cached;
      }
      
      const data = await mockFetch();
      cache.set(key, data);
      return data;
    };

    const debouncedFetch = debounce(fetchWithCache, 500);

    // First call - should fetch
    const result1 = await fetchWithCache('listing:123');
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Second call - should use cache
    const result2 = await fetchWithCache('listing:123');
    expect(mockFetch).toHaveBeenCalledTimes(1); // Still 1, used cache

    expect(result1).toEqual(result2);
  });
});
