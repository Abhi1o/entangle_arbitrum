// 🚀 SEAPORT MARKETPLACE CACHE LAYER
//
// This service provides intelligent caching for Seaport marketplace data
// to optimize performance and reduce blockchain queries.
//
// FEATURES:
// ✓ Multi-tier caching with different TTLs for different data types
// ✓ LRU eviction strategy to prevent memory bloat
// ✓ Event-driven cache invalidation
// ✓ Cache statistics for monitoring and optimization
// ✓ Pattern-based cache clearing
// ✓ Type-safe cache operations
//
// Requirements: 20.1, 20.2

import type { Address, Hash } from 'viem';

// Cache configuration
export interface CacheConfig {
  orderTTL: number;        // 30 seconds for orders
  balanceTTL: number;      // 10 seconds for balances
  approvalTTL: number;     // 60 seconds for approvals
  eventHistoryTTL: number; // 5 minutes for event history
  maxCacheSize: number;    // Maximum number of cache entries
}

// Default cache configuration
const DEFAULT_CACHE_CONFIG: CacheConfig = {
  orderTTL: 30000,        // 30 seconds
  balanceTTL: 10000,      // 10 seconds
  approvalTTL: 60000,     // 60 seconds
  eventHistoryTTL: 300000, // 5 minutes
  maxCacheSize: 500       // 500 entries
};

// Cache entry interface
interface CacheEntry<T = any> {
  data: T;
  timestamp: number;
  ttl: number;
  key: string;
  type: CacheType;
}

// Cache types for categorization
export enum CacheType {
  ORDER = 'order',
  BALANCE = 'balance',
  APPROVAL = 'approval',
  EVENT_HISTORY = 'event_history',
  ORDER_STATUS = 'order_status',
  USER_ORDERS = 'user_orders'
}

// Cache statistics interface
export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  hitRate: number;
  typeBreakdown: Record<CacheType, number>;
  oldestEntry: number | null;
  newestEntry: number | null;
}

// Seaport order data structure (simplified for caching)
export interface CachedOrder {
  orderHash: Hash;
  offerer: Address;
  tokenId: string;
  price: string;
  creatorToken: Address;
  startTime: number;
  endTime: number;
  isActive: boolean;
  isFulfilled: boolean;
  isCancelled: boolean;
}

// Balance data structure
export interface CachedBalance {
  address: Address;
  tokenAddress: Address;
  balance: string;
}

// Approval data structure
export interface CachedApproval {
  owner: Address;
  spender: Address;
  tokenAddress: Address;
  isApproved: boolean;
  allowance?: string;
}

/**
 * SeaportCache - Intelligent caching layer for Seaport marketplace data
 * 
 * Provides multi-tier caching with different TTLs for different data types,
 * LRU eviction, event-driven invalidation, and comprehensive statistics.
 */
export class SeaportCache {
  private cache: Map<string, CacheEntry> = new Map();
  private config: CacheConfig;
  
  // Cache statistics
  private stats = {
    hits: 0,
    misses: 0,
    evictions: 0,
    invalidations: 0
  };

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = { ...DEFAULT_CACHE_CONFIG, ...config };
  }

  /**
   * Generate a cache key for orders
   */
  private generateOrderKey(orderHash: Hash): string {
    return `${CacheType.ORDER}::${orderHash}`;
  }

  /**
   * Generate a cache key for balances
   */
  private generateBalanceKey(address: Address, tokenAddress: Address): string {
    return `${CacheType.BALANCE}::${address}::${tokenAddress}`;
  }

  /**
   * Generate a cache key for approvals
   */
  private generateApprovalKey(owner: Address, spender: Address, tokenAddress: Address): string {
    return `${CacheType.APPROVAL}::${owner}::${spender}::${tokenAddress}`;
  }

  /**
   * Generate a cache key for event history
   */
  private generateEventHistoryKey(tokenId: string): string {
    return `${CacheType.EVENT_HISTORY}::${tokenId}`;
  }

  /**
   * Generate a cache key for order status
   */
  private generateOrderStatusKey(orderHash: Hash): string {
    return `${CacheType.ORDER_STATUS}::${orderHash}`;
  }

  /**
   * Generate a cache key for user orders
   */
  private generateUserOrdersKey(userAddress: Address, filter?: string): string {
    return `${CacheType.USER_ORDERS}::${userAddress}${filter ? `::${filter}` : ''}`;
  }

  /**
   * Get cached data if available and not expired
   */
  private get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if entry has expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`⏰ Cache expired for ${key}`);
      }
      
      return null;
    }

    this.stats.hits++;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`✅ Cache hit for ${key}`);
    }

    return entry.data as T;
  }

  /**
   * Set cache data with LRU eviction
   */
  private set<T>(key: string, data: T, ttl: number, type: CacheType): void {
    // Implement LRU cache eviction if cache is full
    if (this.cache.size >= this.config.maxCacheSize) {
      this.evictOldestEntry();
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
      key,
      type
    });

    if (process.env.NODE_ENV === 'development') {
      console.log(`💾 Cached ${key} with TTL ${ttl}ms`);
    }
  }

  /**
   * Evict the oldest cache entry (LRU)
   */
  private evictOldestEntry(): void {
    let oldestKey: string | null = null;
    let oldestTimestamp = Date.now();

    this.cache.forEach((entry, key) => {
      if (entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
        oldestKey = key;
      }
    });

    if (oldestKey) {
      this.cache.delete(oldestKey);
      this.stats.evictions++;
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`🗑️ Evicted oldest cache entry: ${oldestKey}`);
      }
    }
  }

  // ============================================================================
  // PUBLIC API - Order Caching
  // ============================================================================

  /**
   * Cache an order
   */
  cacheOrder(orderHash: Hash, order: CachedOrder): void {
    const key = this.generateOrderKey(orderHash);
    this.set(key, order, this.config.orderTTL, CacheType.ORDER);
  }

  /**
   * Get cached order
   */
  getOrder(orderHash: Hash): CachedOrder | null {
    const key = this.generateOrderKey(orderHash);
    return this.get<CachedOrder>(key);
  }

  /**
   * Invalidate order cache
   */
  invalidateOrder(orderHash: Hash): void {
    const key = this.generateOrderKey(orderHash);
    this.cache.delete(key);
    this.stats.invalidations++;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated order cache: ${orderHash}`);
    }
  }

  // ============================================================================
  // PUBLIC API - Balance Caching
  // ============================================================================

  /**
   * Cache a balance
   */
  cacheBalance(address: Address, tokenAddress: Address, balance: string): void {
    const key = this.generateBalanceKey(address, tokenAddress);
    const data: CachedBalance = { address, tokenAddress, balance };
    this.set(key, data, this.config.balanceTTL, CacheType.BALANCE);
  }

  /**
   * Get cached balance
   */
  getBalance(address: Address, tokenAddress: Address): string | null {
    const key = this.generateBalanceKey(address, tokenAddress);
    const cached = this.get<CachedBalance>(key);
    return cached?.balance ?? null;
  }

  /**
   * Invalidate balance cache for a specific address and token
   */
  invalidateBalance(address: Address, tokenAddress: Address): void {
    const key = this.generateBalanceKey(address, tokenAddress);
    this.cache.delete(key);
    this.stats.invalidations++;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated balance cache: ${address} - ${tokenAddress}`);
    }
  }

  /**
   * Invalidate all balances for an address
   */
  invalidateAllBalances(address: Address): void {
    const pattern = `${CacheType.BALANCE}::${address}`;
    this.invalidateByPattern(pattern);
  }

  // ============================================================================
  // PUBLIC API - Approval Caching
  // ============================================================================

  /**
   * Cache an approval status
   */
  cacheApproval(
    owner: Address,
    spender: Address,
    tokenAddress: Address,
    isApproved: boolean,
    allowance?: string
  ): void {
    const key = this.generateApprovalKey(owner, spender, tokenAddress);
    const data: CachedApproval = { owner, spender, tokenAddress, isApproved, allowance };
    this.set(key, data, this.config.approvalTTL, CacheType.APPROVAL);
  }

  /**
   * Get cached approval status
   */
  getApproval(owner: Address, spender: Address, tokenAddress: Address): CachedApproval | null {
    const key = this.generateApprovalKey(owner, spender, tokenAddress);
    return this.get<CachedApproval>(key);
  }

  /**
   * Invalidate approval cache
   */
  invalidateApproval(owner: Address, spender: Address, tokenAddress: Address): void {
    const key = this.generateApprovalKey(owner, spender, tokenAddress);
    this.cache.delete(key);
    this.stats.invalidations++;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated approval cache: ${owner} - ${spender} - ${tokenAddress}`);
    }
  }

  /**
   * Invalidate all approvals for an owner
   */
  invalidateAllApprovals(owner: Address): void {
    const pattern = `${CacheType.APPROVAL}::${owner}`;
    this.invalidateByPattern(pattern);
  }

  // ============================================================================
  // PUBLIC API - Event History Caching
  // ============================================================================

  /**
   * Cache event history for a token
   */
  cacheEventHistory(tokenId: string, events: any[]): void {
    const key = this.generateEventHistoryKey(tokenId);
    this.set(key, events, this.config.eventHistoryTTL, CacheType.EVENT_HISTORY);
  }

  /**
   * Get cached event history
   */
  getEventHistory(tokenId: string): any[] | null {
    const key = this.generateEventHistoryKey(tokenId);
    return this.get<any[]>(key);
  }

  /**
   * Invalidate event history cache
   */
  invalidateEventHistory(tokenId: string): void {
    const key = this.generateEventHistoryKey(tokenId);
    this.cache.delete(key);
    this.stats.invalidations++;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated event history cache: ${tokenId}`);
    }
  }

  // ============================================================================
  // PUBLIC API - Order Status Caching
  // ============================================================================

  /**
   * Cache order status
   */
  cacheOrderStatus(orderHash: Hash, status: any): void {
    const key = this.generateOrderStatusKey(orderHash);
    this.set(key, status, this.config.orderTTL, CacheType.ORDER_STATUS);
  }

  /**
   * Get cached order status
   */
  getOrderStatus(orderHash: Hash): any | null {
    const key = this.generateOrderStatusKey(orderHash);
    return this.get<any>(key);
  }

  /**
   * Invalidate order status cache
   */
  invalidateOrderStatus(orderHash: Hash): void {
    const key = this.generateOrderStatusKey(orderHash);
    this.cache.delete(key);
    this.stats.invalidations++;
  }

  // ============================================================================
  // PUBLIC API - User Orders Caching
  // ============================================================================

  /**
   * Cache user orders
   */
  cacheUserOrders(userAddress: Address, orders: CachedOrder[], filter?: string): void {
    const key = this.generateUserOrdersKey(userAddress, filter);
    this.set(key, orders, this.config.orderTTL, CacheType.USER_ORDERS);
  }

  /**
   * Get cached user orders
   */
  getUserOrders(userAddress: Address, filter?: string): CachedOrder[] | null {
    const key = this.generateUserOrdersKey(userAddress, filter);
    return this.get<CachedOrder[]>(key);
  }

  /**
   * Invalidate user orders cache
   */
  invalidateUserOrders(userAddress: Address, filter?: string): void {
    if (filter) {
      const key = this.generateUserOrdersKey(userAddress, filter);
      this.cache.delete(key);
      this.stats.invalidations++;
    } else {
      // Invalidate all user orders
      const pattern = `${CacheType.USER_ORDERS}::${userAddress}`;
      this.invalidateByPattern(pattern);
    }
  }

  // ============================================================================
  // PUBLIC API - Pattern-based Invalidation
  // ============================================================================

  /**
   * Invalidate cache entries matching a pattern
   */
  invalidateByPattern(pattern: string): void {
    const keysToDelete: string[] = [];
    
    this.cache.forEach((_, key) => {
      if (key.includes(pattern)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.cache.delete(key));
    this.stats.invalidations += keysToDelete.length;

    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated ${keysToDelete.length} cache entries matching "${pattern}"`);
    }
  }

  /**
   * Invalidate cache entries by type
   */
  invalidateByType(type: CacheType): void {
    const keysToDelete: string[] = [];
    
    this.cache.forEach((entry, key) => {
      if (entry.type === type) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.cache.delete(key));
    this.stats.invalidations += keysToDelete.length;

    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated ${keysToDelete.length} cache entries of type "${type}"`);
    }
  }

  /**
   * Clear all cache entries
   */
  clearAll(): void {
    const size = this.cache.size;
    this.cache.clear();
    this.stats.invalidations += size;

    if (process.env.NODE_ENV === 'development') {
      console.log(`🗑️ Cleared entire cache (${size} entries)`);
    }
  }

  // ============================================================================
  // PUBLIC API - Event-driven Invalidation
  // ============================================================================

  /**
   * Handle OrderFulfilled event - invalidate relevant caches
   */
  onOrderFulfilled(orderHash: Hash, tokenId: string, buyer: Address, seller: Address): void {
    // Invalidate order cache
    this.invalidateOrder(orderHash);
    this.invalidateOrderStatus(orderHash);
    
    // Invalidate event history for the token
    this.invalidateEventHistory(tokenId);
    
    // Invalidate user orders for both parties
    this.invalidateUserOrders(buyer);
    this.invalidateUserOrders(seller);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated caches for OrderFulfilled: ${orderHash}`);
    }
  }

  /**
   * Handle OrderCancelled event - invalidate relevant caches
   */
  onOrderCancelled(orderHash: Hash, tokenId: string, offerer: Address): void {
    // Invalidate order cache
    this.invalidateOrder(orderHash);
    this.invalidateOrderStatus(orderHash);
    
    // Invalidate event history for the token
    this.invalidateEventHistory(tokenId);
    
    // Invalidate user orders
    this.invalidateUserOrders(offerer);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated caches for OrderCancelled: ${orderHash}`);
    }
  }

  /**
   * Handle OrderValidated event - invalidate relevant caches
   */
  onOrderValidated(orderHash: Hash, tokenId: string): void {
    // Invalidate order cache to fetch fresh data
    this.invalidateOrder(orderHash);
    this.invalidateOrderStatus(orderHash);
    
    // Invalidate event history for the token
    this.invalidateEventHistory(tokenId);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated caches for OrderValidated: ${orderHash}`);
    }
  }

  /**
   * Handle balance change - invalidate balance caches
   */
  onBalanceChange(address: Address, tokenAddress: Address): void {
    this.invalidateBalance(address, tokenAddress);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated balance cache for ${address} - ${tokenAddress}`);
    }
  }

  /**
   * Handle approval change - invalidate approval caches
   */
  onApprovalChange(owner: Address, spender: Address, tokenAddress: Address): void {
    this.invalidateApproval(owner, spender, tokenAddress);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔄 Invalidated approval cache for ${owner} - ${spender} - ${tokenAddress}`);
    }
  }

  // ============================================================================
  // PUBLIC API - Statistics and Monitoring
  // ============================================================================

  /**
   * Get comprehensive cache statistics
   */
  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    const typeBreakdown: Record<CacheType, number> = {
      [CacheType.ORDER]: 0,
      [CacheType.BALANCE]: 0,
      [CacheType.APPROVAL]: 0,
      [CacheType.EVENT_HISTORY]: 0,
      [CacheType.ORDER_STATUS]: 0,
      [CacheType.USER_ORDERS]: 0
    };

    let oldestTimestamp: number | null = null;
    let newestTimestamp: number | null = null;

    this.cache.forEach(entry => {
      typeBreakdown[entry.type]++;
      
      if (oldestTimestamp === null || entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
      }
      
      if (newestTimestamp === null || entry.timestamp > newestTimestamp) {
        newestTimestamp = entry.timestamp;
      }
    });

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      size: this.cache.size,
      hitRate: total > 0 ? (this.stats.hits / total) * 100 : 0,
      typeBreakdown,
      oldestEntry: oldestTimestamp,
      newestEntry: newestTimestamp
    };
  }

  /**
   * Reset cache statistics
   */
  resetStats(): void {
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.stats.evictions = 0;
    this.stats.invalidations = 0;

    if (process.env.NODE_ENV === 'development') {
      console.log('📊 Reset cache statistics');
    }
  }

  /**
   * Get detailed statistics including evictions and invalidations
   */
  getDetailedStats() {
    const basicStats = this.getStats();
    return {
      ...basicStats,
      evictions: this.stats.evictions,
      invalidations: this.stats.invalidations,
      maxSize: this.config.maxCacheSize,
      utilizationRate: (this.cache.size / this.config.maxCacheSize) * 100
    };
  }

  /**
   * Clean up expired entries (manual cleanup)
   */
  cleanupExpired(): number {
    const now = Date.now();
    const keysToDelete: string[] = [];

    this.cache.forEach((entry, key) => {
      if (now - entry.timestamp > entry.ttl) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.cache.delete(key));

    if (process.env.NODE_ENV === 'development' && keysToDelete.length > 0) {
      console.log(`🧹 Cleaned up ${keysToDelete.length} expired cache entries`);
    }

    return keysToDelete.length;
  }

  /**
   * Get cache configuration
   */
  getConfig(): CacheConfig {
    return { ...this.config };
  }

  /**
   * Update cache configuration
   */
  updateConfig(config: Partial<CacheConfig>): void {
    this.config = { ...this.config, ...config };
    
    if (process.env.NODE_ENV === 'development') {
      console.log('⚙️ Updated cache configuration:', this.config);
    }
  }
}

// Export singleton instance
let cacheInstance: SeaportCache | null = null;

/**
 * Get the singleton SeaportCache instance
 */
export function getSeaportCache(config?: Partial<CacheConfig>): SeaportCache {
  if (!cacheInstance) {
    cacheInstance = new SeaportCache(config);
  }
  return cacheInstance;
}

/**
 * Reset the singleton instance (useful for testing)
 */
export function resetSeaportCache(): void {
  cacheInstance = null;
}

export default SeaportCache;
