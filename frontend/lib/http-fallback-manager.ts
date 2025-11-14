/**
 * HTTP Fallback Manager for WebSocket event listening
 * Handles HTTP polling with filter recreation when WebSocket is unavailable
 */

import { type PublicClient } from 'viem';

// ============================================================================
// Types and Interfaces
// ============================================================================

/**
 * Filter state interface to track filter status
 */
export interface FilterState {
  filterId: string | null;
  lastRecreated: number;
  recreationCount: number;
}

/**
 * Callback type for WebSocket restoration
 */
export type WebSocketRestoreCallback = () => Promise<boolean>;

/**
 * HTTPFallbackManager interface with filter management methods
 */
export interface HTTPFallbackManager {
  /**
   * Initialize HTTP fallback mode
   * @param publicClient - Public client instance to use for HTTP polling
   */
  initialize(publicClient: PublicClient): void;

  /**
   * Handle filter expiration
   * Detects and handles expired filters by recreating them
   * @param eventName - Name of the event whose filter expired
   */
  handleFilterExpiration(eventName: string): Promise<void>;

  /**
   * Recreate expired filter
   * Creates a new filter after expiration
   * @param eventName - Name of the event to recreate filter for
   * @returns New filter ID
   */
  recreateFilter(eventName: string): Promise<string>;

  /**
   * Start periodic WebSocket restoration attempts
   * @param restoreCallback - Callback to attempt WebSocket restoration
   * @param intervalMs - Interval in milliseconds (default: 60000 = 60 seconds)
   */
  startRestorationAttempts(
    restoreCallback: WebSocketRestoreCallback,
    intervalMs?: number
  ): void;

  /**
   * Stop periodic WebSocket restoration attempts
   */
  stopRestorationAttempts(): void;

  /**
   * Attempt to restore WebSocket connection
   * @param restoreCallback - Callback to attempt WebSocket restoration
   * @returns True if restoration was successful
   */
  attemptWebSocketRestore(
    restoreCallback: WebSocketRestoreCallback
  ): Promise<boolean>;

  /**
   * Clean up filters
   * Removes all filters and clears state
   */
  cleanup(): void;
}

// ============================================================================
// HTTP Fallback Manager Implementation
// ============================================================================

/**
 * HTTPFallbackManager implementation
 * Manages HTTP polling with filter recreation for expired filters
 */
export class HTTPFallbackManagerImpl implements HTTPFallbackManager {
  private filters = new Map<string, FilterState>();
  private publicClient: PublicClient | null = null;
  private restorationTimer: NodeJS.Timeout | null = null;
  private restorationAttempts: number = 0;
  private lastRestorationAttempt: number = 0;

  /**
   * Initialize HTTP fallback mode
   */
  initialize(publicClient: PublicClient): void {
    this.publicClient = publicClient;
    console.log('🔄 HTTP fallback mode activated');
  }

  /**
   * Handle filter expiration
   * Detects and handles expired filters by recreating them
   */
  async handleFilterExpiration(eventName: string): Promise<void> {
    console.log(`⚠️ Filter expired for ${eventName}, recreating...`);

    try {
      const newFilterId = await this.recreateFilter(eventName);

      // Get existing state or create new one
      const state = this.filters.get(eventName) || {
        filterId: null,
        lastRecreated: 0,
        recreationCount: 0,
      };

      // Update state with new filter information
      state.filterId = newFilterId;
      state.lastRecreated = Date.now();
      state.recreationCount++;

      this.filters.set(eventName, state);

      console.log(`✅ Filter recreated for ${eventName}: ${newFilterId}`, {
        recreationCount: state.recreationCount,
        lastRecreated: new Date(state.lastRecreated).toISOString(),
      });
    } catch (error) {
      console.error(`❌ Failed to recreate filter for ${eventName}:`, error);
      throw error;
    }
  }

  /**
   * Recreate expired filter
   * Creates a new filter after expiration
   */
  async recreateFilter(eventName: string): Promise<string> {
    if (!this.publicClient) {
      throw new Error('Public client not initialized');
    }

    // Generate a unique filter ID
    // In a real implementation, this would use viem's filter creation methods
    // For now, we create a timestamp-based ID
    const filterId = `filter_${eventName}_${Date.now()}`;

    console.log(`🔧 Creating new filter for ${eventName}: ${filterId}`);

    // Note: In actual implementation, this would call viem's createContractEventFilter
    // or similar method to create a real filter on the RPC node
    // Example:
    // const filter = await this.publicClient.createContractEventFilter({
    //   address: contractAddress,
    //   abi: contractAbi,
    //   eventName: eventName,
    // });
    // return filter.id;

    return filterId;
  }

  /**
   * Start periodic WebSocket restoration attempts
   * Checks every 60 seconds (by default) if WebSocket can be restored
   */
  startRestorationAttempts(
    restoreCallback: WebSocketRestoreCallback,
    intervalMs: number = 60000
  ): void {
    // Stop any existing restoration timer
    this.stopRestorationAttempts();

    console.log(`🔄 Starting periodic WebSocket restoration attempts (every ${intervalMs / 1000}s)`);

    // Set up periodic restoration attempts
    this.restorationTimer = setInterval(async () => {
      await this.attemptWebSocketRestore(restoreCallback);
    }, intervalMs);
  }

  /**
   * Stop periodic WebSocket restoration attempts
   */
  stopRestorationAttempts(): void {
    if (this.restorationTimer) {
      console.log('🛑 Stopping WebSocket restoration attempts');
      clearInterval(this.restorationTimer);
      this.restorationTimer = null;
    }
  }

  /**
   * Attempt to restore WebSocket connection
   * Tries to switch back to WebSocket when available
   */
  async attemptWebSocketRestore(
    restoreCallback: WebSocketRestoreCallback
  ): Promise<boolean> {
    this.restorationAttempts++;
    this.lastRestorationAttempt = Date.now();

    console.log(
      `🔄 Attempting WebSocket restoration (attempt #${this.restorationAttempts})...`
    );

    try {
      // Call the restoration callback (provided by TransportManager)
      const restored = await restoreCallback();

      if (restored) {
        console.log('✅ WebSocket connection restored successfully!');
        console.log(`   Total restoration attempts: ${this.restorationAttempts}`);

        // Stop restoration attempts since we're back on WebSocket
        this.stopRestorationAttempts();

        // Reset restoration metrics
        this.restorationAttempts = 0;
        this.lastRestorationAttempt = 0;

        return true;
      } else {
        console.log('⚠️ WebSocket restoration failed, will retry later');
        return false;
      }
    } catch (error) {
      console.error('❌ Error during WebSocket restoration attempt:', error);
      return false;
    }
  }

  /**
   * Clean up filters
   * Removes all filters and clears state
   */
  cleanup(): void {
    console.log(`🗑️ Cleaning up HTTP fallback filters (${this.filters.size} total)`);

    // Stop restoration attempts
    this.stopRestorationAttempts();

    // Clear filters
    this.filters.clear();
    this.publicClient = null;

    // Reset restoration metrics
    this.restorationAttempts = 0;
    this.lastRestorationAttempt = 0;

    console.log('✅ HTTP fallback filters cleaned up');
  }

  /**
   * Get filter state for monitoring
   * @param eventName - Name of the event
   * @returns Filter state or null if not found
   */
  getFilterState(eventName: string): FilterState | null {
    return this.filters.get(eventName) || null;
  }

  /**
   * Get all filter states
   * @returns Array of all filter states with event names
   */
  getAllFilterStates(): Array<{ eventName: string; state: FilterState }> {
    return Array.from(this.filters.entries()).map(([eventName, state]) => ({
      eventName,
      state,
    }));
  }

  /**
   * Check if filter needs recreation
   * Filters typically expire after ~5 minutes of inactivity
   * @param eventName - Name of the event
   * @returns True if filter should be recreated
   */
  shouldRecreateFilter(eventName: string): boolean {
    const state = this.filters.get(eventName);
    if (!state) {
      return false;
    }

    // Check if filter was created more than 4 minutes ago
    // (recreate proactively before the 5-minute expiration)
    const fourMinutesInMs = 4 * 60 * 1000;
    const timeSinceCreation = Date.now() - state.lastRecreated;

    return timeSinceCreation > fourMinutesInMs;
  }

  /**
   * Get restoration metrics
   * @returns Object with restoration attempt count and last attempt timestamp
   */
  getRestorationMetrics(): {
    attempts: number;
    lastAttempt: number;
    isActive: boolean;
  } {
    return {
      attempts: this.restorationAttempts,
      lastAttempt: this.lastRestorationAttempt,
      isActive: this.restorationTimer !== null,
    };
  }
}

// ============================================================================
// Factory Function
// ============================================================================

/**
 * Create a new HTTP Fallback Manager instance
 */
export function createHTTPFallbackManager(): HTTPFallbackManager {
  return new HTTPFallbackManagerImpl();
}
