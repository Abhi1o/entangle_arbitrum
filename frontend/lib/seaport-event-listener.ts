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
import { PollingEventListener } from './utils/polling-event-listener';
import { seaportQueryConfig } from './config/seaport-query-config';
import { logError, logInfo, logWarning, logRpcError } from './error-logger';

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
      { name: 'orderHash', type: 'bytes32', indexed: true },  // FIXED: orderHash should be indexed per Seaport spec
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
  private pollingEventListener: PollingEventListener | null = null;
  private eventCache: Map<string, EventCacheEntry> = new Map();
  private readonly cacheTTL = 30000; // 30 seconds cache TTL (Requirements: 20.1, 20.2)
  
  // Track polling subscription IDs for cleanup
  private pollingSubscriptions = new Map<string, string>(); // subscriptionId -> pollingId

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
   * Requirements: 3.1 - Use polling instead of filters
   * 
   * @param publicClient - Viem public client for blockchain interaction
   * @param network - Network to use (fuji, mainnet, or sepolia)
   */
  initialize(publicClient: PublicClient, network: 'fuji' | 'mainnet' | 'sepolia' = 'fuji'): void {
    this.publicClient = publicClient;
    
    // Get Seaport address from config
    // Map 'fuji' to 'sepolia' for Seaport config compatibility
    const seaportNetwork = network === 'fuji' ? 'sepolia' : network;
    const config = getSeaportConfig(seaportNetwork);
    this.seaportAddress = config.seaportAddress as Address;

    // Initialize polling event listener with configuration
    // Requirements: 3.1, 3.2
    const queryConfig = seaportQueryConfig.getConfig();
    this.pollingEventListener = new PollingEventListener(publicClient, {
      pollInterval: queryConfig.pollInterval,
      blocksPerPoll: queryConfig.blocksPerPoll,
      maxRetries: queryConfig.maxRetries,
      backoffMultiplier: queryConfig.backoffMultiplier,
    });

    logInfo(
      'SeaportEventListener initialized with polling strategy',
      'SeaportEventListener',
      {
        network,
        seaportAddress: this.seaportAddress,
        pollInterval: queryConfig.pollInterval,
        blocksPerPoll: queryConfig.blocksPerPoll,
      }
    );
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
   * Subscribe to OrderFulfilled events using polling strategy
   * Emitted when an order is successfully fulfilled (trade executed)
   * 
   * Requirements: 3.1, 3.2, 3.3, 3.4 - Use polling instead of filters
   * 
   * @param callback - Function to call when event is received
   * @param options - Optional filters (tokenId, userAddress, orderHash)
   * @returns Subscription ID for later unsubscribe
   */
  async subscribeToOrderFulfilled(
    callback: (event: OrderFulfilledEvent) => void,
    options?: SubscriptionOptions
  ): Promise<string> {
    this.ensureInitialized();

    logInfo(
      'Subscribing to OrderFulfilled events with polling',
      'SeaportEventListener',
      options
    );

    // Create event handler that processes logs
    // Requirements: 3.3 - Invoke callbacks on new events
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

        // Call user callback (Requirements: 3.3)
        callback(event);
      } catch (error: any) {
        // Requirements: 3.4 - Handle errors gracefully
        logError(
          error,
          'SeaportEventListener',
          {
            operation: 'OrderFulfilled callback',
            options,
          }
        );
      }
    };

    try {
      // Start polling for events (Requirements: 3.1, 3.2)
      const pollingId = await this.pollingEventListener!.startPolling(
        'OrderFulfilled',
        this.seaportAddress!,
        SEAPORT_EVENTS_ABI,
        handler,
        options?.tokenId ? { tokenId: BigInt(options.tokenId) } : undefined
      );

      // Generate subscription ID for backward compatibility
      const subscriptionId = `sub_orderfulfilled_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Track polling subscription for cleanup (Requirements: 3.5)
      this.pollingSubscriptions.set(subscriptionId, pollingId);

      logInfo(
        'Subscribed to OrderFulfilled events with polling',
        'SeaportEventListener',
        { subscriptionId, pollingId }
      );

      return subscriptionId;

    } catch (error: any) {
      // Requirements: 3.4 - Handle errors and provide recovery
      logError(
        error,
        'SeaportEventListener',
        {
          operation: 'subscribeToOrderFulfilled',
          options,
        }
      );
      throw error;
    }
  }

  /**
   * Subscribe to OrderCancelled events using polling strategy
   * Emitted when an order is cancelled
   * 
   * Requirements: 3.1, 3.2, 3.3, 3.4 - Use polling instead of filters
   * 
   * @param callback - Function to call when event is received
   * @param options - Optional filters (userAddress, orderHash)
   * @returns Subscription ID for later unsubscribe
   */
  async subscribeToOrderCancelled(
    callback: (event: OrderCancelledEvent) => void,
    options?: SubscriptionOptions
  ): Promise<string> {
    this.ensureInitialized();

    logInfo(
      'Subscribing to OrderCancelled events with polling',
      'SeaportEventListener',
      options
    );

    // Create event handler that processes logs
    // Requirements: 3.3 - Invoke callbacks on new events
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

        // Call user callback (Requirements: 3.3)
        callback(event);
      } catch (error: any) {
        // Requirements: 3.4 - Handle errors gracefully
        logError(
          error,
          'SeaportEventListener',
          {
            operation: 'OrderCancelled callback',
            options,
          }
        );
      }
    };

    try {
      // Start polling for events (Requirements: 3.1, 3.2)
      const pollingId = await this.pollingEventListener!.startPolling(
        'OrderCancelled',
        this.seaportAddress!,
        SEAPORT_EVENTS_ABI,
        handler,
        options?.tokenId ? { tokenId: BigInt(options.tokenId) } : undefined
      );

      // Generate subscription ID for backward compatibility
      const subscriptionId = `sub_ordercancelled_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Track polling subscription for cleanup (Requirements: 3.5)
      this.pollingSubscriptions.set(subscriptionId, pollingId);

      logInfo(
        'Subscribed to OrderCancelled events with polling',
        'SeaportEventListener',
        { subscriptionId, pollingId }
      );

      return subscriptionId;

    } catch (error: any) {
      // Requirements: 3.4 - Handle errors and provide recovery
      logError(
        error,
        'SeaportEventListener',
        {
          operation: 'subscribeToOrderCancelled',
          options,
        }
      );
      throw error;
    }
  }

  /**
   * Subscribe to OrderValidated events using polling strategy
   * Emitted when an order is validated on-chain
   * 
   * Requirements: 3.1, 3.2, 3.3, 3.4 - Use polling instead of filters
   * 
   * @param callback - Function to call when event is received
   * @param options - Optional filters (userAddress, orderHash)
   * @returns Subscription ID for later unsubscribe
   */
  async subscribeToOrderValidated(
    callback: (event: OrderValidatedEvent) => void,
    options?: SubscriptionOptions
  ): Promise<string> {
    this.ensureInitialized();

    logInfo(
      'Subscribing to OrderValidated events with polling',
      'SeaportEventListener',
      options
    );

    // Create event handler that processes logs
    // Requirements: 3.3 - Invoke callbacks on new events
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

        // Call user callback (Requirements: 3.3)
        callback(event);
      } catch (error: any) {
        // Requirements: 3.4 - Handle errors gracefully
        logError(
          error,
          'SeaportEventListener',
          {
            operation: 'OrderValidated callback',
            options,
          }
        );
      }
    };

    try {
      // Start polling for events (Requirements: 3.1, 3.2)
      const pollingId = await this.pollingEventListener!.startPolling(
        'OrderValidated',
        this.seaportAddress!,
        SEAPORT_EVENTS_ABI,
        handler,
        options?.tokenId ? { tokenId: BigInt(options.tokenId) } : undefined
      );

      // Generate subscription ID for backward compatibility
      const subscriptionId = `sub_ordervalidated_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Track polling subscription for cleanup (Requirements: 3.5)
      this.pollingSubscriptions.set(subscriptionId, pollingId);

      logInfo(
        'Subscribed to OrderValidated events with polling',
        'SeaportEventListener',
        { subscriptionId, pollingId }
      );

      return subscriptionId;

    } catch (error: any) {
      // Requirements: 3.4 - Handle errors and provide recovery
      logError(
        error,
        'SeaportEventListener',
        {
          operation: 'subscribeToOrderValidated',
          options,
        }
      );
      throw error;
    }
  }

  // ============================================================================
  // FILTERED SUBSCRIPTIONS
  // ============================================================================

  /**
   * Subscribe to all events for a specific token using polling strategy
   * Convenience method that subscribes to all event types filtered by tokenId
   * 
   * Requirements: 3.1, 3.2, 3.3, 3.4 - Use polling instead of filters
   * 
   * @param tokenId - NFT token ID to filter events
   * @param handlers - Event handlers for each event type
   * @returns Promise resolving to array of subscription IDs
   */
  async subscribeToTokenEvents(
    tokenId: string,
    handlers: SeaportEventHandlers
  ): Promise<string[]> {
    this.ensureInitialized();

    logInfo(
      'Subscribing to all events for token with polling',
      'SeaportEventListener',
      { tokenId }
    );

    const subscriptionIds: string[] = [];

    try {
      // Subscribe to OrderFulfilled if handler provided
      if (handlers.onOrderFulfilled) {
        const id = await this.subscribeToOrderFulfilled(
          handlers.onOrderFulfilled,
          { tokenId }
        );
        subscriptionIds.push(id);
      }

      // Subscribe to OrderCancelled if handler provided
      if (handlers.onOrderCancelled) {
        const id = await this.subscribeToOrderCancelled(
          handlers.onOrderCancelled,
          { tokenId }
        );
        subscriptionIds.push(id);
      }

      // Subscribe to OrderValidated if handler provided
      if (handlers.onOrderValidated) {
        const id = await this.subscribeToOrderValidated(
          handlers.onOrderValidated,
          { tokenId }
        );
        subscriptionIds.push(id);
      }

      logInfo(
        `Subscribed to ${subscriptionIds.length} event types for token`,
        'SeaportEventListener',
        { tokenId, subscriptionCount: subscriptionIds.length }
      );

      return subscriptionIds;

    } catch (error: any) {
      // Requirements: 3.4 - Handle errors and provide recovery
      logError(
        error,
        'SeaportEventListener',
        {
          operation: 'subscribeToTokenEvents',
          tokenId,
          subscriptionsCreated: subscriptionIds.length,
        }
      );
      
      // Clean up any subscriptions that were created before the error
      for (const id of subscriptionIds) {
        try {
          this.unsubscribe(id);
        } catch (cleanupError) {
          // Ignore cleanup errors
        }
      }
      
      throw error;
    }
  }

  /**
   * Subscribe to all events for a specific user using polling strategy
   * Convenience method that subscribes to all event types filtered by user address
   * 
   * Requirements: 3.1, 3.2, 3.3, 3.4 - Use polling instead of filters
   * 
   * @param userAddress - User address to filter events
   * @param handlers - Event handlers for each event type
   * @returns Promise resolving to array of subscription IDs
   */
  async subscribeToUserEvents(
    userAddress: Address,
    handlers: SeaportEventHandlers
  ): Promise<string[]> {
    this.ensureInitialized();

    logInfo(
      'Subscribing to all events for user with polling',
      'SeaportEventListener',
      { userAddress }
    );

    const subscriptionIds: string[] = [];

    try {
      // Subscribe to OrderFulfilled if handler provided
      if (handlers.onOrderFulfilled) {
        const id = await this.subscribeToOrderFulfilled(
          handlers.onOrderFulfilled,
          { userAddress }
        );
        subscriptionIds.push(id);
      }

      // Subscribe to OrderCancelled if handler provided
      if (handlers.onOrderCancelled) {
        const id = await this.subscribeToOrderCancelled(
          handlers.onOrderCancelled,
          { userAddress }
        );
        subscriptionIds.push(id);
      }

      // Subscribe to OrderValidated if handler provided
      if (handlers.onOrderValidated) {
        const id = await this.subscribeToOrderValidated(
          handlers.onOrderValidated,
          { userAddress }
        );
        subscriptionIds.push(id);
      }

      logInfo(
        `Subscribed to ${subscriptionIds.length} event types for user`,
        'SeaportEventListener',
        { userAddress, subscriptionCount: subscriptionIds.length }
      );

      return subscriptionIds;

    } catch (error: any) {
      // Requirements: 3.4 - Handle errors and provide recovery
      logError(
        error,
        'SeaportEventListener',
        {
          operation: 'subscribeToUserEvents',
          userAddress,
          subscriptionsCreated: subscriptionIds.length,
        }
      );
      
      // Clean up any subscriptions that were created before the error
      for (const id of subscriptionIds) {
        try {
          this.unsubscribe(id);
        } catch (cleanupError) {
          // Ignore cleanup errors
        }
      }
      
      throw error;
    }
  }

  // ============================================================================
  // UNSUBSCRIBE METHODS
  // ============================================================================

  /**
   * Unsubscribe from a specific event subscription
   * 
   * Requirements: 3.5 - Stop polling and clean up resources
   * 
   * @param subscriptionId - Subscription ID returned from subscribe method
   */
  unsubscribe(subscriptionId: string): void {
    logInfo(
      'Unsubscribing from event',
      'SeaportEventListener',
      { subscriptionId }
    );

    // Check if this is a polling subscription
    const pollingId = this.pollingSubscriptions.get(subscriptionId);
    
    if (pollingId && this.pollingEventListener) {
      // Stop polling (Requirements: 3.5)
      this.pollingEventListener.stopPolling(pollingId);
      this.pollingSubscriptions.delete(subscriptionId);
      
      logInfo(
        'Stopped polling subscription',
        'SeaportEventListener',
        { subscriptionId, pollingId }
      );
    } else {
      // Fallback to event listener manager for backward compatibility
      this.eventListenerManager.unsubscribe(subscriptionId);
    }
  }

  /**
   * Unsubscribe from all event subscriptions
   * Cleans up all active subscriptions and clears cache
   * 
   * Requirements: 3.5 - Stop all polling and clean up resources
   */
  unsubscribeAll(): void {
    logInfo(
      'Unsubscribing from all events',
      'SeaportEventListener',
      {
        pollingSubscriptions: this.pollingSubscriptions.size,
        legacySubscriptions: this.eventListenerManager.getSubscriptionCount(),
      }
    );

    // Stop all polling subscriptions (Requirements: 3.5)
    if (this.pollingEventListener) {
      this.pollingEventListener.stopAll();
      this.pollingSubscriptions.clear();
    }

    // Clear legacy subscriptions for backward compatibility
    this.eventListenerManager.clearAll();
    
    // Clear event cache
    this.eventCache.clear();
    
    logInfo(
      'All subscriptions cleared',
      'SeaportEventListener',
      {}
    );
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
   * Requirements: 3.5 - Clean up all polling resources
   */
  cleanup(): void {
    logInfo(
      'Cleaning up SeaportEventListener',
      'SeaportEventListener',
      {}
    );

    // Unsubscribe from all events (Requirements: 3.5)
    this.unsubscribeAll();
    
    // Clean up polling event listener
    if (this.pollingEventListener) {
      this.pollingEventListener.stopAll();
      this.pollingEventListener = null;
    }
    
    // Clear references
    this.publicClient = null;
    this.seaportAddress = null;
    
    logInfo(
      'SeaportEventListener cleanup complete',
      'SeaportEventListener',
      {}
    );
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default SeaportEventListener;
