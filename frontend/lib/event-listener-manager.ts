/**
 * Event Listener Manager for WebSocket event subscriptions
 * Manages event subscriptions and ensures persistence across reconnections
 */

import { type Address, type PublicClient } from 'viem';
import { 
  WebSocketError, 
  WebSocketErrorCode, 
  createWebSocketError 
} from './websocket-errors';

/**
 * Event subscription interface with event details and handler
 */
export interface EventSubscription {
  eventName: string;
  tokenId?: string;
  handler: (data: any) => void;
  unsubscribe?: () => void;
}

/**
 * Subscription state interface for tracking subscription status
 */
export interface SubscriptionState {
  id: string;
  eventName: string;
  tokenId?: string;
  createdAt: number;
  lastEventAt: number | null;
  eventCount: number;
  isActive: boolean;
}

/**
 * EventListenerManager interface with subscription methods
 */
export interface EventListenerManager {
  /**
   * Register a new event listener
   * @param subscription - Event subscription configuration
   * @returns Subscription ID for later reference
   */
  register(subscription: EventSubscription): string;

  /**
   * Unregister an event listener
   * @param subscriptionId - ID of the subscription to remove
   */
  unregister(subscriptionId: string): void;

  /**
   * Re-subscribe all active listeners after reconnection
   * @param publicClient - Public client instance to use for subscriptions
   * @param marketplaceAddress - Address of the marketplace contract
   * @param abi - Contract ABI
   */
  resubscribeAll(
    publicClient: PublicClient,
    marketplaceAddress: Address,
    abi: readonly unknown[]
  ): Promise<void>;

  /**
   * Get all active subscriptions
   * @returns Array of active event subscriptions
   */
  getActiveSubscriptions(): EventSubscription[];

  /**
   * Get subscription state for monitoring
   * @returns Array of subscription states
   */
  getSubscriptionStates(): SubscriptionState[];

  /**
   * Clear all subscriptions
   */
  clearAll(): void;

  /**
   * Subscribe to a contract event (convenience method)
   * @param publicClient - Public client instance
   * @param contractAddress - Contract address
   * @param abi - Contract ABI
   * @param eventName - Name of the event to listen for
   * @param handler - Event handler function
   * @param options - Optional subscription options (e.g., tokenId filter)
   * @returns Subscription ID
   */
  subscribe(
    publicClient: PublicClient,
    contractAddress: Address,
    abi: readonly unknown[],
    eventName: string,
    handler: (data: any) => void,
    options?: { tokenId?: string }
  ): string;

  /**
   * Unsubscribe from an event (alias for unregister)
   * @param subscriptionId - ID of the subscription to remove
   */
  unsubscribe(subscriptionId: string): void;
}

/**
 * EventListenerManager implementation
 * Manages event subscriptions with persistence across reconnections
 * Requirements: 8.2, 8.5
 */
export class EventListenerManagerImpl implements EventListenerManager {
  private subscriptions = new Map<string, EventSubscription>();
  private subscriptionStates = new Map<string, SubscriptionState>();
  private subscriptionCounter = 0;
  
  // Performance optimization: limit concurrent listeners
  // Requirements: 8.2, 8.5
  private readonly maxConcurrentListeners = 50;
  
  // Performance optimization: track subscription keys to prevent duplicates
  // Requirements: 8.2
  private subscriptionKeys = new Map<string, string>(); // key -> subscriptionId

  /**
   * Register a new event listener
   * Requirements: 8.2, 8.5
   */
  register(subscription: EventSubscription): string {
    // Check concurrent listener limit
    // Requirements: 8.5
    if (this.subscriptions.size >= this.maxConcurrentListeners) {
      console.warn(`⚠️ Maximum concurrent listeners (${this.maxConcurrentListeners}) reached`);
      throw new Error(`Maximum concurrent listeners (${this.maxConcurrentListeners}) exceeded`);
    }
    
    // Generate subscription key to prevent duplicates
    // Requirements: 8.2
    const subscriptionKey = this.generateSubscriptionKey(
      subscription.eventName,
      subscription.tokenId
    );
    
    // Check for duplicate subscription
    // Requirements: 8.2
    const existingId = this.subscriptionKeys.get(subscriptionKey);
    if (existingId && this.subscriptions.has(existingId)) {
      console.log(`ℹ️ Duplicate subscription detected, returning existing: ${subscription.eventName}`, {
        tokenId: subscription.tokenId,
        existingId,
      });
      return existingId;
    }
    
    const id = `sub_${++this.subscriptionCounter}`;
    
    // Store subscription
    this.subscriptions.set(id, subscription);
    this.subscriptionKeys.set(subscriptionKey, id);
    
    // Create subscription state
    const state: SubscriptionState = {
      id,
      eventName: subscription.eventName,
      tokenId: subscription.tokenId,
      createdAt: Date.now(),
      lastEventAt: null,
      eventCount: 0,
      isActive: true,
    };
    this.subscriptionStates.set(id, state);
    
    console.log(`📝 Registered event listener: ${subscription.eventName} (${id})`, {
      tokenId: subscription.tokenId,
      totalSubscriptions: this.subscriptions.size,
      maxAllowed: this.maxConcurrentListeners,
    });
    
    return id;
  }
  
  /**
   * Generate unique key for subscription to detect duplicates
   * Requirements: 8.2
   */
  private generateSubscriptionKey(eventName: string, tokenId?: string): string {
    return tokenId ? `${eventName}:${tokenId}` : eventName;
  }

  /**
   * Unregister an event listener
   * Requirements: 8.2, 8.4
   */
  unregister(subscriptionId: string): void {
    const subscription = this.subscriptions.get(subscriptionId);
    
    if (!subscription) {
      console.warn(`⚠️ Subscription not found: ${subscriptionId}`);
      return;
    }
    
    // Call unsubscribe function if it exists
    if (subscription.unsubscribe) {
      try {
        subscription.unsubscribe();
        console.log(`🗑️ Unsubscribed: ${subscription.eventName} (${subscriptionId})`);
      } catch (error) {
        console.error(`❌ Error unsubscribing ${subscriptionId}:`, error);
      }
    }
    
    // Remove subscription key mapping
    // Requirements: 8.2
    const subscriptionKey = this.generateSubscriptionKey(
      subscription.eventName,
      subscription.tokenId
    );
    this.subscriptionKeys.delete(subscriptionKey);
    
    // Remove from maps
    this.subscriptions.delete(subscriptionId);
    this.subscriptionStates.delete(subscriptionId);
    
    console.log(`🗑️ Unregistered event listener: ${subscriptionId}`, {
      remainingSubscriptions: this.subscriptions.size,
    });
  }

  /**
   * Get all active subscriptions
   */
  getActiveSubscriptions(): EventSubscription[] {
    return Array.from(this.subscriptions.values());
  }

  /**
   * Get subscription states for monitoring
   */
  getSubscriptionStates(): SubscriptionState[] {
    return Array.from(this.subscriptionStates.values());
  }

  /**
   * Clear all subscriptions
   * Requirements: 8.4
   */
  clearAll(): void {
    console.log(`🗑️ Clearing all event listeners (${this.subscriptions.size} total)`);
    
    // Unsubscribe all - convert to array to avoid iterator issues
    const subscriptions = Array.from(this.subscriptions.values());
    for (const subscription of subscriptions) {
      if (subscription.unsubscribe) {
        try {
          subscription.unsubscribe();
        } catch (error) {
          console.error('❌ Error unsubscribing during clearAll:', error);
        }
      }
    }
    
    // Clear maps
    this.subscriptions.clear();
    this.subscriptionStates.clear();
    this.subscriptionKeys.clear();
    
    console.log('✅ All event listeners cleared');
  }
  
  /**
   * Get current subscription count
   * Requirements: 8.5
   */
  getSubscriptionCount(): number {
    return this.subscriptions.size;
  }
  
  /**
   * Get maximum allowed concurrent listeners
   * Requirements: 8.5
   */
  getMaxConcurrentListeners(): number {
    return this.maxConcurrentListeners;
  }
  
  /**
   * Check if at capacity
   * Requirements: 8.5
   */
  isAtCapacity(): boolean {
    return this.subscriptions.size >= this.maxConcurrentListeners;
  }

  /**
   * Re-subscribe all active listeners after reconnection
   */
  async resubscribeAll(
    publicClient: PublicClient,
    marketplaceAddress: Address,
    abi: readonly unknown[]
  ): Promise<void> {
    const subscriptionCount = this.subscriptions.size;
    
    if (subscriptionCount === 0) {
      console.log('ℹ️ No subscriptions to re-subscribe');
      return;
    }
    
    console.log(`🔄 Re-subscribing ${subscriptionCount} event listeners`);
    
    const resubscribePromises: Promise<void>[] = [];
    
    // Re-subscribe each listener - convert to array to avoid iterator issues
    const entries = Array.from(this.subscriptions.entries());
    for (const [id, subscription] of entries) {
      const promise = this.resubscribeSingle(
        id,
        subscription,
        publicClient,
        marketplaceAddress,
        abi
      );
      resubscribePromises.push(promise);
    }
    
    // Wait for all re-subscriptions to complete
    const results = await Promise.allSettled(resubscribePromises);
    
    // Count successes and failures
    const succeeded = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results.filter((r) => r.status === 'rejected').length;
    
    if (failed > 0) {
      console.warn(
        `⚠️ Re-subscription completed with errors: ${succeeded} succeeded, ${failed} failed`
      );
    } else {
      console.log(`✅ All ${succeeded} event listeners re-subscribed successfully`);
    }
  }

  /**
   * Re-subscribe a single event listener
   * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
   */
  private async resubscribeSingle(
    id: string,
    subscription: EventSubscription,
    publicClient: PublicClient,
    marketplaceAddress: Address,
    abi: readonly unknown[]
  ): Promise<void> {
    try {
      // Unsubscribe old listener if exists
      if (subscription.unsubscribe) {
        try {
          subscription.unsubscribe();
        } catch (error) {
          console.warn(`⚠️ Error unsubscribing old listener ${id}:`, error);
        }
      }
      
      // Create new subscription using viem's watchContractEvent
      // Wrap with error handling
      const unsubscribe = publicClient.watchContractEvent({
        address: marketplaceAddress,
        abi,
        eventName: subscription.eventName,
        args: subscription.tokenId ? { tokenId: BigInt(subscription.tokenId) } : undefined,
        onLogs: (logs) => {
          // Update subscription state
          const state = this.subscriptionStates.get(id);
          if (state) {
            state.lastEventAt = Date.now();
            state.eventCount++;
            this.subscriptionStates.set(id, state);
          }
          
          // Call the original handler for each log with error handling
          // Requirements: 6.1, 6.2, 6.3
          logs.forEach((log) => {
            try {
              subscription.handler(log);
            } catch (error) {
              // Wrap handler errors with context
              const wsError = createWebSocketError(error, WebSocketErrorCode.SUBSCRIPTION_FAILED);
              console.error(
                `❌ Error in event handler for ${subscription.eventName} (${id}):`,
                {
                  eventName: subscription.eventName,
                  tokenId: subscription.tokenId,
                  error: wsError.getDetailedInfo(),
                }
              );
              
              // Don't throw - we don't want one handler error to break others
              // But log it for monitoring
            }
          });
        },
        onError: (error) => {
          // Categorize and log error with context
          // Requirements: 6.1, 6.2, 6.3, 6.4
          const wsError = createWebSocketError(error, WebSocketErrorCode.SUBSCRIPTION_FAILED);
          console.error(
            `❌ Error in ${subscription.eventName} listener (${id}):`,
            {
              eventName: subscription.eventName,
              tokenId: subscription.tokenId,
              code: wsError.code,
              message: wsError.message,
              recoverable: wsError.recoverable,
              userMessage: wsError.getUserMessage(),
            }
          );
          
          // Mark subscription as inactive if error is non-recoverable
          // Requirements: 6.4
          if (!wsError.isRecoverable()) {
            const state = this.subscriptionStates.get(id);
            if (state) {
              state.isActive = false;
              this.subscriptionStates.set(id, state);
            }
          }
        },
      });
      
      // Update subscription with new unsubscribe function
      subscription.unsubscribe = unsubscribe;
      this.subscriptions.set(id, subscription);
      
      // Update subscription state
      const state = this.subscriptionStates.get(id);
      if (state) {
        state.isActive = true;
        this.subscriptionStates.set(id, state);
      }
      
      console.log(`✅ Re-subscribed: ${subscription.eventName} (${id})`, {
        tokenId: subscription.tokenId,
      });
    } catch (error) {
      // Categorize subscription error
      // Requirements: 6.1, 6.2, 6.3
      const wsError = createWebSocketError(error, WebSocketErrorCode.SUBSCRIPTION_FAILED);
      console.error(
        `❌ Failed to re-subscribe ${subscription.eventName} (${id}):`,
        {
          eventName: subscription.eventName,
          tokenId: subscription.tokenId,
          error: wsError.getDetailedInfo(),
        }
      );
      
      // Mark subscription as inactive
      const state = this.subscriptionStates.get(id);
      if (state) {
        state.isActive = false;
        this.subscriptionStates.set(id, state);
      }
      
      // Re-throw as WebSocketError for upstream handling
      throw wsError;
    }
  }

  /**
   * Subscribe to a contract event (convenience method)
   * This method combines registration with actual viem subscription
   */
  subscribe(
    publicClient: PublicClient,
    contractAddress: Address,
    abi: readonly unknown[],
    eventName: string,
    handler: (data: any) => void,
    options?: { tokenId?: string }
  ): string {
    console.log(`🎧 Subscribing to ${eventName}`, options);

    // Create the viem subscription
    const unsubscribe = publicClient.watchContractEvent({
      address: contractAddress,
      abi: abi as any,
      eventName: eventName as any,
      args: options?.tokenId ? { tokenId: BigInt(options.tokenId) } : undefined,
      onLogs: (logs: any[]) => {
        logs.forEach(log => {
          // Update subscription state
          const subscriptionKey = this.generateSubscriptionKey(eventName, options?.tokenId);
          const subscriptionId = this.subscriptionKeys.get(subscriptionKey);
          if (subscriptionId) {
            const state = this.subscriptionStates.get(subscriptionId);
            if (state) {
              state.lastEventAt = Date.now();
              state.eventCount++;
            }
          }
          
          // Call handler
          handler(log);
        });
      },
      onError: (error: Error) => {
        console.error(`❌ Error in ${eventName} listener:`, error);
      }
    });

    // Register the subscription
    const subscription: EventSubscription = {
      eventName,
      tokenId: options?.tokenId,
      handler,
      unsubscribe
    };

    const id = this.register(subscription);
    console.log(`✅ Subscribed to ${eventName} (${id})`);
    
    return id;
  }

  /**
   * Unsubscribe from an event (alias for unregister)
   */
  unsubscribe(subscriptionId: string): void {
    this.unregister(subscriptionId);
  }
}
