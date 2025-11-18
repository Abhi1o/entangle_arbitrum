/**
 * Seaport Event Listener
 * 
 * Manages event subscriptions for Seaport protocol events.
 * Integrates with existing WebSocket infrastructure for real-time updates.
 * 
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5
 */

import { type PublicClient, type Address, type Log } from 'viem';
import { EventListenerManagerImpl, type EventSubscription } from './event-listener-manager';
import { getSeaportConfig } from './seaport-config';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

/**
 * Seaport event types
 */
export type SeaportEventType = 'OrderFulfilled' | 'OrderCancelled' | 'OrderValidated';

/**
 * Order fulfilled event data
 * Emitted when an order is successfully fulfilled
 */
export interface OrderFulfilledEvent {
  orderHash: string;
  offerer: Address;
  zone: Address;
  recipient: Address;
  offer: SpentItem[];
  consideration: ReceivedItem[];
  timestamp: number;
  blockNumber: bigint;
  transactionHash: string;
}

/**
 * Order cancelled event data
 * Emitted when an order is cancelled
 */
export interface OrderCancelledEvent {
  orderHash: string;
  offerer: Address;
  zone: Address;
  timestamp: number;
  blockNumber: bigint;
  transactionHash: string;
}

/**
 * Order validated event data
 * Emitted when an order is validated on-chain
 */
export interface OrderValidatedEvent {
  orderHash: string;
  offerer: Address;
  zone: Address;
  timestamp: number;
  blockNumber: bigint;
  transactionHash: string;
}

/**
 * Spent item (from offer array)
 */
export interface SpentItem {
  itemType: number;
  token: Address;
  identifier: string;
  amount: string;
}

/**
 * Received item (from consideration array)
 */
export interface ReceivedItem {
  itemType: number;
  token: Address;
  identifier: string;
  amount: string;
  recipient: Address;
}

/**
 * Event handlers for Seaport events
 */
export interface SeaportEventHandlers {
  onOrderFulfilled?: (event: OrderFulfilledEvent) => void;
  onOrderCancelled?: (event: OrderCancelledEvent) => void;
  onOrderValidated?: (event: OrderValidatedEvent) => void;
}

/**
 * Subscription options for filtering events
 */
export interface SubscriptionOptions {
  tokenId?: string;
  userAddress?: Address;
  orderHash?: string;
}

/**
 * Event cache entry for performance optimization
 * Requirements: 20.1, 20.2
 */
interface EventCacheEntry {
  event: OrderFulfilledEvent | OrderCancelledEvent | OrderValidatedEvent;
  timestamp: number;
}

// ============================================================================
// SEAPORT ABI (Event definitions only)
// ============================================================================

const SEAPORT_EVENTS_ABI = [
  {
    type: 'event',
    name: 'OrderFulfilled',
    inputs: [
      { name: 'orderHash', type: 'bytes32', indexed: false },
      { name: 'offerer', type: 'address', indexed: true },
      { name: 'zone', type: 'address', indexed: true },
      { name: 'recipient', type: 'address', indexed: false },
      {
        name: 'offer',
        type: 'tuple[]',
        components: [
          { name: 'itemType', type: 'uint8' },
          { name: 'token', type: 'address' },
          { name: 'identifier', type: 'uint256' },
          { name: 'amount', type: 'uint256' }
        ]
      },
      {
        name: 'consideration',
        type: 'tuple[]',
        components: [
          { name: 'itemType', type: 'uint8' },
          { name: 'token', type: 'address' },
          { name: 'identifier', type: 'uint256' },
          { name: 'amount', type: 'uint256' },
          { name: 'recipient', type: 'address' }
        ]
      }
    ]
  },
  {
    type: 'event',
    name: 'OrderCancelled',
    inputs: [
      { name: 'orderHash', type: 'bytes32', indexed: false },
      { name: 'offerer', type: 'address', indexed: true },
      { name: 'zone', type: 'address', indexed: true }
    ]
  },
  {
    type: 'event',
    name: 'OrderValidated',
    inputs: [
      { name: 'orderHash', type: 'bytes32', indexed: false },
      { name: 'offerer', type: 'address', indexed: true },
      { name: 'zone', type: 'address', indexed: true }
    ]
  }
] as const;

// ============================================================================
// SEAPORT EVENT LISTENER
// ============================================================================

/**
 * SeaportEventListener class
 * Manages subscriptions to Seaport protocol events
 * 
 * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5
 */
export class SeaportEventListener {
  private publicClient: PublicClient | null = null;
  private seaportAddress: Address | null = null;
  private eventListenerManager: EventListenerManagerImpl;
  private eventCache: Map<string, EventCacheEntry> = new Map();
  private readonly cacheTTL = 30000; // 30 seconds cache TTL (Requirements: 20.1, 20.2)

  constructor() {
    this.eventListenerManager = new EventListenerManagerImpl();
    console.log('🎧 SeaportEventListener initialized');
  }

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  /**
   * Initialize event listener with public client
   * 
   * @param publicClient - Viem public client for blockchain interaction
   * @param network - Network to use (fuji or mainnet)
   */
  initialize(publicClient: PublicClient, network: 'fuji' | 'mainnet' = 'fuji'): void {
    this.publicClient = publicClient;
    
    // Get Seaport address from config
    const config = getSeaportConfig(network);
    this.seaportAddress = config.seaportAddress as Address;

    console.log('✅ SeaportEventListener initialized', {
      network,
      seaportAddress: this.seaportAddress
    });
  }

  /**
   * Ensure listener is initialized
   * 
   * @throws Error if not initialized
   */
  private ensureInitialized(): void {
    if (!this.publicClient || !this.seaportAddress) {
      throw new Error('SeaportEventListener not initialized. Call initialize() first.');
    }
  }

  // ============================================================================
  // EVENT SUBSCRIPTIONS
  // ============================================================================

  /**
   * Subscribe to OrderFulfilled events
   * Emitted when an order is successfully fulfilled (trade executed)
   * 
   * Requirements: 12.1, 12.2, 12.3
   * 
   * @param callback - Function to call when event is received
   * @param options - Optional filters (tokenId, userAddress, orderHash)
   * @returns Subscription ID for later unsubscribe
   */
  subscribeToOrderFulfilled(
    callback: (event: OrderFulfilledEvent) => void,
    options?: SubscriptionOptions
  ): string {
    this.ensureInitialized();

    console.log('📝 Subscribing to OrderFulfilled events', options);

    // Create event handler that processes logs
    const handler = (log: any) => {
      try {
        const event = this.parseOrderFulfilledEvent(log);
        
        // Apply filters if provided
        if (options) {
          if (options.orderHash && event.orderHash !== options.orderHash) {
            return; // Skip if orderHash doesn't match
          }
          
          if (options.userAddress) {
            const userAddr = options.userAddress.toLowerCase();
            const isOfferer = event.offerer.toLowerCase() === userAddr;
            const isRecipient = event.recipient.toLowerCase() === userAddr;
            
            if (!isOfferer && !isRecipient) {
              return; // Skip if user is not involved
            }
          }
          
          if (options.tokenId) {
            // Check if any offer or consideration item matches the tokenId
            const hasMatchingToken = [
              ...event.offer,
              ...event.consideration
            ].some(item => item.identifier === options.tokenId);
            
            if (!hasMatchingToken) {
              return; // Skip if tokenId doesn't match
            }
          }
        }

        // Cache event (Requirements: 20.1, 20.2)
        this.cacheEvent(event.orderHash, event);

        // Call user callback
        callback(event);
      } catch (error) {
        console.error('❌ Error processing OrderFulfilled event:', error);
      }
    };

    // Register subscription using event listener manager
    const subscription: EventSubscription = {
      eventName: 'OrderFulfilled',
      tokenId: options?.tokenId,
      handler
    };

    // Subscribe using the public client
    const subscriptionId = this.eventListenerManager.subscribe(
      this.publicClient!,
      this.seaportAddress!,
      SEAPORT_EVENTS_ABI,
      'OrderFulfilled',
      handler,
      { tokenId: options?.tokenId }
    );

    console.log('✅ Subscribed to OrderFulfilled events:', subscriptionId);

    return subscriptionId;
  }

  /**
   * Subscribe to OrderCancelled events
   * Emitted when an order is cancelled
   * 
   * Requirements: 12.1, 12.2, 12.3
   * 
   * @param callback - Function to call when event is received
   * @param options - Optional filters (userAddress, orderHash)
   * @returns Subscription ID for later unsubscribe
   */
  subscribeToOrderCancelled(
    callback: (event: OrderCancelledEvent) => void,
    options?: SubscriptionOptions
  ): string {
    this.ensureInitialized();

    console.log('📝 Subscribing to OrderCancelled events', options);

    // Create event handler that processes logs
    const handler = (log: any) => {
      try {
        const event = this.parseOrderCancelledEvent(log);
        
        // Apply filters if provided
        if (options) {
          if (options.orderHash && event.orderHash !== options.orderHash) {
            return; // Skip if orderHash doesn't match
          }
          
          if (options.userAddress) {
            const userAddr = options.userAddress.toLowerCase();
            const isOfferer = event.offerer.toLowerCase() === userAddr;
            
            if (!isOfferer) {
              return; // Skip if user is not the offerer
            }
          }
        }

        // Cache event (Requirements: 20.1, 20.2)
        this.cacheEvent(event.orderHash, event);

        // Call user callback
        callback(event);
      } catch (error) {
        console.error('❌ Error processing OrderCancelled event:', error);
      }
    };

    // Subscribe using the public client
    const subscriptionId = this.eventListenerManager.subscribe(
      this.publicClient!,
      this.seaportAddress!,
      SEAPORT_EVENTS_ABI,
      'OrderCancelled',
      handler
    );

    console.log('✅ Subscribed to OrderCancelled events:', subscriptionId);

    return subscriptionId;
  }

  /**
   * Subscribe to OrderValidated events
   * Emitted when an order is validated on-chain
   * 
   * Requirements: 12.1, 12.2, 12.3
   * 
   * @param callback - Function to call when event is received
   * @param options - Optional filters (userAddress, orderHash)
   * @returns Subscription ID for later unsubscribe
   */
  subscribeToOrderValidated(
    callback: (event: OrderValidatedEvent) => void,
    options?: SubscriptionOptions
  ): string {
    this.ensureInitialized();

    console.log('📝 Subscribing to OrderValidated events', options);

    // Create event handler that processes logs
    const handler = (log: any) => {
      try {
        const event = this.parseOrderValidatedEvent(log);
        
        // Apply filters if provided
        if (options) {
          if (options.orderHash && event.orderHash !== options.orderHash) {
            return; // Skip if orderHash doesn't match
          }
          
          if (options.userAddress) {
            const userAddr = options.userAddress.toLowerCase();
            const isOfferer = event.offerer.toLowerCase() === userAddr;
            
            if (!isOfferer) {
              return; // Skip if user is not the offerer
            }
          }
        }

        // Cache event (Requirements: 20.1, 20.2)
        this.cacheEvent(event.orderHash, event);

        // Call user callback
        callback(event);
      } catch (error) {
        console.error('❌ Error processing OrderValidated event:', error);
      }
    };

    // Subscribe using the public client
    const subscriptionId = this.eventListenerManager.subscribe(
      this.publicClient!,
      this.seaportAddress!,
      SEAPORT_EVENTS_ABI,
      'OrderValidated',
      handler
    );

    console.log('✅ Subscribed to OrderValidated events:', subscriptionId);

    return subscriptionId;
  }

  // ============================================================================
  // FILTERED SUBSCRIPTIONS
  // ============================================================================

  /**
   * Subscribe to all events for a specific token
   * Convenience method that subscribes to all event types filtered by tokenId
   * 
   * Requirements: 12.1, 12.2, 12.3, 12.4
   * 
   * @param tokenId - NFT token ID to filter events
   * @param handlers - Event handlers for each event type
   * @returns Array of subscription IDs
   */
  subscribeToTokenEvents(
    tokenId: string,
    handlers: SeaportEventHandlers
  ): string[] {
    this.ensureInitialized();

    console.log('📝 Subscribing to all events for token:', tokenId);

    const subscriptionIds: string[] = [];

    // Subscribe to OrderFulfilled if handler provided
    if (handlers.onOrderFulfilled) {
      const id = this.subscribeToOrderFulfilled(
        handlers.onOrderFulfilled,
        { tokenId }
      );
      subscriptionIds.push(id);
    }

    // Subscribe to OrderCancelled if handler provided
    if (handlers.onOrderCancelled) {
      const id = this.subscribeToOrderCancelled(
        handlers.onOrderCancelled,
        { tokenId }
      );
      subscriptionIds.push(id);
    }

    // Subscribe to OrderValidated if handler provided
    if (handlers.onOrderValidated) {
      const id = this.subscribeToOrderValidated(
        handlers.onOrderValidated,
        { tokenId }
      );
      subscriptionIds.push(id);
    }

    console.log(`✅ Subscribed to ${subscriptionIds.length} event types for token ${tokenId}`);

    return subscriptionIds;
  }

  /**
   * Subscribe to all events for a specific user
   * Convenience method that subscribes to all event types filtered by user address
   * 
   * Requirements: 12.1, 12.2, 12.3, 12.4
   * 
   * @param userAddress - User address to filter events
   * @param handlers - Event handlers for each event type
   * @returns Array of subscription IDs
   */
  subscribeToUserEvents(
    userAddress: Address,
    handlers: SeaportEventHandlers
  ): string[] {
    this.ensureInitialized();

    console.log('📝 Subscribing to all events for user:', userAddress);

    const subscriptionIds: string[] = [];

    // Subscribe to OrderFulfilled if handler provided
    if (handlers.onOrderFulfilled) {
      const id = this.subscribeToOrderFulfilled(
        handlers.onOrderFulfilled,
        { userAddress }
      );
      subscriptionIds.push(id);
    }

    // Subscribe to OrderCancelled if handler provided
    if (handlers.onOrderCancelled) {
      const id = this.subscribeToOrderCancelled(
        handlers.onOrderCancelled,
        { userAddress }
      );
      subscriptionIds.push(id);
    }

    // Subscribe to OrderValidated if handler provided
    if (handlers.onOrderValidated) {
      const id = this.subscribeToOrderValidated(
        handlers.onOrderValidated,
        { userAddress }
      );
      subscriptionIds.push(id);
    }

    console.log(`✅ Subscribed to ${subscriptionIds.length} event types for user ${userAddress}`);

    return subscriptionIds;
  }

  // ============================================================================
  // UNSUBSCRIBE METHODS
  // ============================================================================

  /**
   * Unsubscribe from a specific event subscription
   * 
   * Requirements: 12.4, 12.5
   * 
   * @param subscriptionId - Subscription ID returned from subscribe method
   */
  unsubscribe(subscriptionId: string): void {
    console.log('🗑️ Unsubscribing from event:', subscriptionId);
    this.eventListenerManager.unsubscribe(subscriptionId);
  }

  /**
   * Unsubscribe from all event subscriptions
   * Cleans up all active subscriptions and clears cache
   * 
   * Requirements: 12.4, 12.5
   */
  unsubscribeAll(): void {
    console.log('🗑️ Unsubscribing from all events');
    this.eventListenerManager.clearAll();
    this.eventCache.clear();
    console.log('✅ All subscriptions cleared');
  }

  // ============================================================================
  // EVENT PARSING
  // ============================================================================

  /**
   * Parse OrderFulfilled event from log
   * 
   * @param log - Raw event log from blockchain
   * @returns Parsed OrderFulfilledEvent
   */
  private parseOrderFulfilledEvent(log: any): OrderFulfilledEvent {
    const args = log.args || {};

    return {
      orderHash: args.orderHash || '0x',
      offerer: args.offerer || '0x',
      zone: args.zone || '0x',
      recipient: args.recipient || '0x',
      offer: (args.offer || []).map((item: any) => ({
        itemType: Number(item.itemType || 0),
        token: item.token || '0x',
        identifier: item.identifier?.toString() || '0',
        amount: item.amount?.toString() || '0'
      })),
      consideration: (args.consideration || []).map((item: any) => ({
        itemType: Number(item.itemType || 0),
        token: item.token || '0x',
        identifier: item.identifier?.toString() || '0',
        amount: item.amount?.toString() || '0',
        recipient: item.recipient || '0x'
      })),
      timestamp: Date.now(),
      blockNumber: log.blockNumber || BigInt(0),
      transactionHash: log.transactionHash || '0x'
    };
  }

  /**
   * Parse OrderCancelled event from log
   * 
   * @param log - Raw event log from blockchain
   * @returns Parsed OrderCancelledEvent
   */
  private parseOrderCancelledEvent(log: any): OrderCancelledEvent {
    const args = log.args || {};

    return {
      orderHash: args.orderHash || '0x',
      offerer: args.offerer || '0x',
      zone: args.zone || '0x',
      timestamp: Date.now(),
      blockNumber: log.blockNumber || BigInt(0),
      transactionHash: log.transactionHash || '0x'
    };
  }

  /**
   * Parse OrderValidated event from log
   * 
   * @param log - Raw event log from blockchain
   * @returns Parsed OrderValidatedEvent
   */
  private parseOrderValidatedEvent(log: any): OrderValidatedEvent {
    const args = log.args || {};

    return {
      orderHash: args.orderHash || '0x',
      offerer: args.offerer || '0x',
      zone: args.zone || '0x',
      timestamp: Date.now(),
      blockNumber: log.blockNumber || BigInt(0),
      transactionHash: log.transactionHash || '0x'
    };
  }

  // ============================================================================
  // EVENT CACHING
  // ============================================================================

  /**
   * Cache event for performance optimization
   * Requirements: 20.1, 20.2
   * 
   * @param key - Cache key (typically orderHash)
   * @param event - Event data to cache
   */
  private cacheEvent(
    key: string,
    event: OrderFulfilledEvent | OrderCancelledEvent | OrderValidatedEvent
  ): void {
    this.eventCache.set(key, {
      event,
      timestamp: Date.now()
    });

    // Clean up expired cache entries
    this.cleanExpiredCache();
  }

  /**
   * Get cached event
   * Requirements: 20.1, 20.2
   * 
   * @param key - Cache key (typically orderHash)
   * @returns Cached event or null if not found or expired
   */
  getCachedEvent(
    key: string
  ): OrderFulfilledEvent | OrderCancelledEvent | OrderValidatedEvent | null {
    const entry = this.eventCache.get(key);

    if (!entry) {
      return null;
    }

    // Check if cache entry has expired
    const now = Date.now();
    if (now - entry.timestamp > this.cacheTTL) {
      this.eventCache.delete(key);
      return null;
    }

    return entry.event;
  }

  /**
   * Clean up expired cache entries
   * Requirements: 20.1, 20.2
   */
  private cleanExpiredCache(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    // Find expired entries
    for (const [key, entry] of this.eventCache.entries()) {
      if (now - entry.timestamp > this.cacheTTL) {
        keysToDelete.push(key);
      }
    }

    // Delete expired entries
    for (const key of keysToDelete) {
      this.eventCache.delete(key);
    }

    if (keysToDelete.length > 0) {
      console.log(`🧹 Cleaned ${keysToDelete.length} expired cache entries`);
    }
  }

  /**
   * Clear all cached events
   * Requirements: 20.1, 20.2
   */
  clearCache(): void {
    this.eventCache.clear();
    console.log('🧹 Event cache cleared');
  }

  /**
   * Get cache statistics
   * Requirements: 20.1, 20.2
   * 
   * @returns Cache statistics
   */
  getCacheStats(): {
    size: number;
    ttl: number;
    oldestEntry: number | null;
    newestEntry: number | null;
  } {
    let oldestTimestamp: number | null = null;
    let newestTimestamp: number | null = null;

    for (const entry of this.eventCache.values()) {
      if (oldestTimestamp === null || entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
      }
      if (newestTimestamp === null || entry.timestamp > newestTimestamp) {
        newestTimestamp = entry.timestamp;
      }
    }

    return {
      size: this.eventCache.size,
      ttl: this.cacheTTL,
      oldestEntry: oldestTimestamp,
      newestEntry: newestTimestamp
    };
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Get active subscription count
   * 
   * @returns Number of active subscriptions
   */
  getActiveSubscriptionCount(): number {
    return this.eventListenerManager.getSubscriptionCount();
  }

  /**
   * Get subscription states for monitoring
   * 
   * @returns Array of subscription states
   */
  getSubscriptionStates() {
    return this.eventListenerManager.getSubscriptionStates();
  }

  /**
   * Check if listener is at capacity
   * 
   * @returns true if at maximum concurrent listeners
   */
  isAtCapacity(): boolean {
    return this.eventListenerManager.isAtCapacity();
  }

  /**
   * Clean up all resources
   * Should be called when component unmounts or service is destroyed
   * 
   * Requirements: 12.4, 12.5
   */
  cleanup(): void {
    console.log('🧹 Cleaning up SeaportEventListener');
    this.unsubscribeAll();
    this.publicClient = null;
    this.seaportAddress = null;
    console.log('✅ SeaportEventListener cleanup complete');
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default SeaportEventListener;
