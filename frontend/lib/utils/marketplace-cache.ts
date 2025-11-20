/**
 * Marketplace Data Cache
 * 
 * Implements a simple in-memory cache for marketplace data with TTL support.
 * Reduces redundant blockchain queries and improves performance.
 * 
 * Features:
 * - Time-to-live (TTL) based expiration
 * - Automatic cleanup of expired entries
 * - Type-safe cache keys
 * - Memory-efficient storage
 */

import type { Listing, Offer, TradeHistory, TradingWindow } from '@/lib/marketplace-service';

// Cache entry interface
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

// Cache key types
export type CacheKey = 
  | `listing:${string}` 
  | `offers:${string}` 
  | `history:${string}` 
  | `window:${string}` 
  | `balance:${string}:${string}`;

// Default TTL values (in milliseconds)
export const DEFAULT_TTL = {
  LISTING: 30000,      // 30 seconds
  OFFERS: 30000,       // 30 seconds
  HISTORY: 300000,     // 5 minutes (Requirement 5.2)
  WINDOW: 10000,       // 10 seconds
  BALANCE: 15000,      // 15 seconds
};

/**
 * Marketplace Cache Manager
 */
class MarketplaceCacheManager {
  private cache: Map<CacheKey, CacheEntry<any>>;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private readonly CLEANUP_INTERVAL = 60000; // Clean up every minute

  constructor() {
    this.cache = new Map();
    this.startCleanup();
  }

  /**
   * Get cached data if valid
   */
  get<T>(key: CacheKey): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Check if entry has expired
    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  /**
   * Set cache data with TTL
   */
  set<T>(key: CacheKey, data: T, ttl?: number): void {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.getDefaultTTL(key)
    };

    this.cache.set(key, entry);
  }

  /**
   * Check if cache has valid entry
   */
  has(key: CacheKey): boolean {
    return this.get(key) !== null;
  }

  /**
   * Delete cache entry
   */
  delete(key: CacheKey): void {
    this.cache.delete(key);
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Clear cache entries for a specific token
   */
  clearToken(tokenId: string): void {
    const keysToDelete: CacheKey[] = [];
    
    for (const key of this.cache.keys()) {
      if (key.includes(tokenId)) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.cache.delete(key));
  }

  /**
   * Invalidate cache on new events
   * Clears relevant cache entries when new marketplace events occur
   * Requirements: 5.4
   * 
   * @param tokenId - Token ID affected by the event
   * @param eventType - Type of event ('listing' | 'offer' | 'trade' | 'cancel')
   */
  invalidateOnEvent(tokenId: string, eventType: 'listing' | 'offer' | 'trade' | 'cancel'): void {
    console.log(`🔄 Invalidating cache for token ${tokenId} due to ${eventType} event`);
    
    // Always invalidate history on any event
    this.delete(`history:${tokenId}` as CacheKey);
    
    // Invalidate specific caches based on event type
    switch (eventType) {
      case 'listing':
        // New listing created - invalidate listing cache
        this.delete(`listing:${tokenId}` as CacheKey);
        break;
        
      case 'offer':
        // New offer created - invalidate offers cache
        this.delete(`offers:${tokenId}` as CacheKey);
        break;
        
      case 'trade':
        // Trade executed - invalidate all caches for this token
        this.clearToken(tokenId);
        break;
        
      case 'cancel':
        // Listing or offer cancelled - invalidate both
        this.delete(`listing:${tokenId}` as CacheKey);
        this.delete(`offers:${tokenId}` as CacheKey);
        break;
    }
    
    console.log(`✅ Cache invalidated for token ${tokenId}`);
  }

  /**
   * Generate cache key for trade history
   * Requirements: 5.3
   * 
   * @param tokenId - Token ID
   * @param options - Optional query parameters
   * @returns Cache key for trade history
   */
  static generateHistoryKey(tokenId: string, options?: {
    fromBlock?: number;
    toBlock?: number;
    maxBlocks?: number;
  }): CacheKey {
    // If no options provided, use simple key
    if (!options || (!options.fromBlock && !options.toBlock && !options.maxBlocks)) {
      return `history:${tokenId}`;
    }
    
    // Include query parameters in cache key for more granular caching
    const parts = [tokenId];
    if (options.fromBlock) parts.push(`from:${options.fromBlock}`);
    if (options.toBlock) parts.push(`to:${options.toBlock}`);
    if (options.maxBlocks) parts.push(`max:${options.maxBlocks}`);
    
    return `history:${parts.join(':')}` as CacheKey;
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    size: number;
    entries: Array<{ key: string; age: number; ttl: number }>;
  } {
    const now = Date.now();
    const entries = Array.from(this.cache.entries()).map(([key, entry]) => ({
      key,
      age: now - entry.timestamp,
      ttl: entry.ttl
    }));

    return {
      size: this.cache.size,
      entries
    };
  }

  /**
   * Get default TTL based on cache key type
   */
  private getDefaultTTL(key: CacheKey): number {
    if (key.startsWith('listing:')) return DEFAULT_TTL.LISTING;
    if (key.startsWith('offers:')) return DEFAULT_TTL.OFFERS;
    if (key.startsWith('history:')) return DEFAULT_TTL.HISTORY;
    if (key.startsWith('window:')) return DEFAULT_TTL.WINDOW;
    if (key.startsWith('balance:')) return DEFAULT_TTL.BALANCE;
    return 30000; // Default 30 seconds
  }

  /**
   * Start automatic cleanup of expired entries
   */
  private startCleanup(): void {
    if (this.cleanupInterval) {
      return;
    }

    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, this.CLEANUP_INTERVAL);
  }

  /**
   * Stop automatic cleanup
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Clean up expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    const keysToDelete: CacheKey[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.cache.delete(key));

    if (keysToDelete.length > 0) {
      console.log(`🧹 Cleaned up ${keysToDelete.length} expired cache entries`);
    }
  }
}

// Singleton instance
let cacheInstance: MarketplaceCacheManager | null = null;

/**
 * Get cache instance
 */
export function getMarketplaceCache(): MarketplaceCacheManager {
  if (!cacheInstance) {
    cacheInstance = new MarketplaceCacheManager();
  }
  return cacheInstance;
}

/**
 * Reset cache instance (for testing)
 */
export function resetMarketplaceCache(): void {
  if (cacheInstance) {
    cacheInstance.stopCleanup();
    cacheInstance.clear();
  }
  cacheInstance = null;
}

// Export cache manager class for advanced usage
export { MarketplaceCacheManager };
