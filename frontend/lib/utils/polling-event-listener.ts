/**
 * PollingEventListener Utility Class
 * 
 * Provides a polling-based event listening strategy as an alternative to
 * filter-based subscriptions, which can expire and cause "filter not found" errors.
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
 */

import { type PublicClient, type Address, type Log } from 'viem';
import { logError, logWarning, logInfo, logRpcError } from '../error-logger';

/**
 * Configuration interface for polling behavior
 */
export interface PollingConfig {
  /** Interval between polls in milliseconds */
  pollInterval: number;
  /** Number of blocks to query per poll */
  blocksPerPoll: number;
  /** Maximum number of retry attempts on error */
  maxRetries: number;
  /** Multiplier for exponential backoff on errors */
  backoffMultiplier: number;
}

/**
 * Default polling configuration values
 */
const DEFAULT_POLLING_CONFIG: PollingConfig = {
  pollInterval: 1500, // 1.5 seconds (5 blocks on Arbitrum Sepolia with 10s block time)
  blocksPerPoll: 100,
  maxRetries: 3,
  backoffMultiplier: 2,
};

/**
 * Subscription information for a polling event listener
 */
export interface PollingSubscription {
  id: string;
  eventName: string;
  address: Address;
  abi: readonly unknown[];
  args?: Record<string, any>;
  callback: (event: Log) => void;
  intervalId: NodeJS.Timeout | null;
  lastProcessedBlock: bigint;
  isActive: boolean;
  errorCount: number;
}

/**
 * Utility class for polling-based event listening.
 * Uses regular interval-based queries instead of filters to avoid expiration issues.
 * 
 * Requirement 3.1: Use polling instead of filters
 * Requirement 3.2: Query blocks at regular intervals
 * Requirement 3.3: Invoke callbacks on new events
 * Requirement 3.4: Handle errors gracefully and retry
 * Requirement 3.5: Clean up resources on unsubscribe
 */
export class PollingEventListener {
  private config: PollingConfig;
  private publicClient: PublicClient;
  private subscriptions = new Map<string, PollingSubscription>();
  private subscriptionCounter = 0;

  /**
   * Creates a new PollingEventListener instance
   * @param publicClient - Viem public client for blockchain queries
   * @param config - Polling configuration options (uses defaults if not provided)
   */
  constructor(publicClient: PublicClient, config?: Partial<PollingConfig>) {
    this.publicClient = publicClient;
    this.config = {
      ...DEFAULT_POLLING_CONFIG,
      ...config,
    };
  }

  /**
   * Start polling for events
   * 
   * Requirement 3.1: Use polling instead of filters
   * Requirement 3.2: Query the last N blocks every X seconds
   * Requirement 3.3: Invoke registered callbacks when events are detected
   * 
   * @param eventName - Name of the event to listen for
   * @param address - Contract address to monitor
   * @param abi - Contract ABI
   * @param callback - Function to call when events are detected
   * @param args - Optional event arguments for filtering
   * @returns Subscription ID for later reference
   * 
   * @example
   * const listener = new PollingEventListener(publicClient);
   * const subId = listener.startPolling(
   *   'OrderFulfilled',
   *   '0x123...',
   *   contractAbi,
   *   (event) => console.log('New event:', event),
   *   { tokenId: 123n }
   * );
   */
  async startPolling(
    eventName: string,
    address: Address,
    abi: readonly unknown[],
    callback: (event: Log) => void,
    args?: Record<string, any>
  ): Promise<string> {
    const id = `poll_${++this.subscriptionCounter}`;

    try {
      // Get current block to start polling from
      const currentBlock = await this.publicClient.getBlockNumber();
      
      logInfo(
        `Starting polling for ${eventName}`,
        'PollingEventListener',
        {
          subscriptionId: id,
          address,
          currentBlock: currentBlock.toString(),
          pollInterval: this.config.pollInterval,
          blocksPerPoll: this.config.blocksPerPoll,
        }
      );

      // Create subscription record
      const subscription: PollingSubscription = {
        id,
        eventName,
        address,
        abi,
        args,
        callback,
        intervalId: null,
        lastProcessedBlock: currentBlock,
        isActive: true,
        errorCount: 0,
      };

      // Store subscription
      this.subscriptions.set(id, subscription);

      // Start the polling interval (Requirement 3.2)
      const intervalId = setInterval(
        () => this.pollForEvents(id),
        this.config.pollInterval
      );

      subscription.intervalId = intervalId;
      this.subscriptions.set(id, subscription);

      logInfo(
        `Polling started for ${eventName}`,
        'PollingEventListener',
        { subscriptionId: id }
      );

      return id;

    } catch (error: any) {
      logError(
        error,
        'PollingEventListener',
        {
          operation: 'startPolling',
          eventName,
          address,
        }
      );
      throw error;
    }
  }

  /**
   * Poll for new events
   * 
   * Requirement 3.2: Query blocks at regular intervals
   * Requirement 3.3: Invoke callbacks on new events
   * Requirement 3.4: Handle errors and retry on next interval
   * 
   * @param subscriptionId - ID of the subscription to poll
   */
  private async pollForEvents(subscriptionId: string): Promise<void> {
    const subscription = this.subscriptions.get(subscriptionId);

    if (!subscription || !subscription.isActive) {
      return;
    }

    // Declare variables outside try block so they're accessible in catch
    let fromBlock: bigint | undefined;
    let actualToBlock: bigint | undefined;

    try {
      // Get current block
      const currentBlock = await this.publicClient.getBlockNumber();

      // Calculate block range to query (Requirement 3.2)
      fromBlock = subscription.lastProcessedBlock + 1n;
      const toBlock = currentBlock;

      // Skip if no new blocks
      if (fromBlock > toBlock) {
        return;
      }

      // Limit the range to blocksPerPoll to avoid querying too many blocks
      actualToBlock = fromBlock + BigInt(this.config.blocksPerPoll) - 1n > toBlock
        ? toBlock
        : fromBlock + BigInt(this.config.blocksPerPoll) - 1n;

      // Query events in the block range
      const logs = await this.publicClient.getContractEvents({
        address: subscription.address,
        abi: subscription.abi,
        eventName: subscription.eventName,
        args: subscription.args,
        fromBlock,
        toBlock: actualToBlock,
      });

      // Invoke callback for each event (Requirement 3.3)
      if (logs.length > 0) {
        logInfo(
          `Found ${logs.length} events for ${subscription.eventName}`,
          'PollingEventListener',
          {
            subscriptionId,
            fromBlock: fromBlock.toString(),
            toBlock: actualToBlock.toString(),
            eventCount: logs.length,
          }
        );

        for (const log of logs) {
          try {
            subscription.callback(log);
          } catch (callbackError: any) {
            // Log callback errors but don't stop polling (Requirement 3.4)
            logError(
              callbackError,
              'PollingEventListener',
              {
                operation: 'callback',
                subscriptionId,
                eventName: subscription.eventName,
              }
            );
          }
        }
      }

      // Update last processed block to avoid duplicates
      subscription.lastProcessedBlock = actualToBlock;
      subscription.errorCount = 0; // Reset error count on success
      this.subscriptions.set(subscriptionId, subscription);

    } catch (error: any) {
      // Handle errors gracefully and continue on next interval (Requirement 3.4)
      subscription.errorCount++;

      // Log RPC error with structured context including block range (Requirement 4.1)
      // Use safe values if fromBlock/actualToBlock are undefined
      const blockRange = fromBlock !== undefined && actualToBlock !== undefined
        ? { from: Number(fromBlock), to: Number(actualToBlock) }
        : { from: 0, to: 0 };

      logRpcError(
        error,
        'pollForEvents',
        blockRange,
        {
          subscriptionId,
          eventName: subscription.eventName,
          address: subscription.address,
          errorCount: subscription.errorCount,
          willRetry: true,
        }
      );

      // If too many consecutive errors, log a warning but keep trying
      if (subscription.errorCount >= this.config.maxRetries) {
        const blockRange = fromBlock !== undefined && actualToBlock !== undefined
          ? { from: Number(fromBlock), to: Number(actualToBlock) }
          : { from: 0, to: 0 };

        logWarning(
          `Polling for ${subscription.eventName} has failed ${subscription.errorCount} times consecutively`,
          'PollingEventListener',
          {
            operation: 'pollForEvents',
            subscriptionId,
            eventName: subscription.eventName,
            errorCount: subscription.errorCount,
            blockRange,
          }
        );
      }

      // Update subscription with error count
      this.subscriptions.set(subscriptionId, subscription);
    }
  }

  /**
   * Stop polling for a specific subscription
   * 
   * Requirement 3.5: Stop polling and clean up resources
   * 
   * @param subscriptionId - ID of the subscription to stop
   * 
   * @example
   * listener.stopPolling(subId);
   */
  stopPolling(subscriptionId: string): void {
    const subscription = this.subscriptions.get(subscriptionId);

    if (!subscription) {
      logWarning(
        `Subscription not found: ${subscriptionId}`,
        'PollingEventListener',
        { subscriptionId }
      );
      return;
    }

    // Clear the interval (Requirement 3.5)
    if (subscription.intervalId) {
      clearInterval(subscription.intervalId);
      subscription.intervalId = null;
    }

    // Mark as inactive
    subscription.isActive = false;
    this.subscriptions.set(subscriptionId, subscription);

    // Remove from subscriptions map
    this.subscriptions.delete(subscriptionId);

    logInfo(
      `Stopped polling for ${subscription.eventName}`,
      'PollingEventListener',
      {
        subscriptionId,
        remainingSubscriptions: this.subscriptions.size,
      }
    );
  }

  /**
   * Stop all polling subscriptions
   * 
   * Requirement 3.5: Clean up all resources
   * 
   * @example
   * listener.stopAll();
   */
  stopAll(): void {
    logInfo(
      `Stopping all polling subscriptions (${this.subscriptions.size} total)`,
      'PollingEventListener',
      { subscriptionCount: this.subscriptions.size }
    );

    // Stop each subscription
    const subscriptionIds = Array.from(this.subscriptions.keys());
    for (const id of subscriptionIds) {
      this.stopPolling(id);
    }

    logInfo(
      'All polling subscriptions stopped',
      'PollingEventListener',
      { subscriptionCount: 0 }
    );
  }

  /**
   * Get active subscription count
   * @returns Number of active subscriptions
   */
  getActiveSubscriptionCount(): number {
    return Array.from(this.subscriptions.values()).filter(
      (sub) => sub.isActive
    ).length;
  }

  /**
   * Get subscription details
   * @param subscriptionId - ID of the subscription
   * @returns Subscription details or undefined if not found
   */
  getSubscription(subscriptionId: string): PollingSubscription | undefined {
    return this.subscriptions.get(subscriptionId);
  }

  /**
   * Get all active subscriptions
   * @returns Array of active subscription IDs
   */
  getActiveSubscriptions(): string[] {
    return Array.from(this.subscriptions.entries())
      .filter(([_, sub]) => sub.isActive)
      .map(([id, _]) => id);
  }

  /**
   * Get the current polling configuration
   */
  getConfig(): Readonly<PollingConfig> {
    return { ...this.config };
  }
}
