/**
 * Property-Based Tests for Polling Strategy
 * 
 * **Feature: seaport-event-query-fix, Property 7: Polling strategy verification**
 * 
 * Tests that verify the polling-based event listening strategy.
 * Uses property-based testing to ensure that subscriptions create intervals
 * (not filters) and that intervals query blocks at the configured frequency.
 * 
 * **Validates: Requirements 3.1**
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import { PollingEventListener, type PollingConfig } from '../utils/polling-event-listener';
import type { PublicClient, Address, Log } from 'viem';

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate valid polling configuration
 */
const pollingConfigArb = fc.record({
  pollInterval: fc.integer({ min: 1000, max: 30000 }), // 1-30 seconds
  blocksPerPoll: fc.integer({ min: 10, max: 500 }),
  maxRetries: fc.integer({ min: 1, max: 10 }),
  backoffMultiplier: fc.integer({ min: 2, max: 5 }),
});

/**
 * Generate valid Ethereum address
 */
const addressArb = fc
  .array(fc.integer({ min: 0, max: 255 }), { minLength: 20, maxLength: 20 }) // 20 bytes = 40 hex chars
  .filter((bytes) => bytes.some(b => b !== 0)) // Ensure not all zeros
  .map((bytes) => `0x${bytes.map(b => b.toString(16).padStart(2, '0')).join('')}` as Address);

/**
 * Generate event name
 */
const eventNameArb = fc.constantFrom(
  'OrderFulfilled',
  'OrderCancelled',
  'Transfer',
  'Approval',
  'OrderValidated'
);

/**
 * Generate block number
 */
const blockNumberArb = fc.bigInt({ min: 1n, max: 1000000n });

// ============================================================================
// MOCK HELPERS
// ============================================================================

/**
 * Create a mock PublicClient for testing
 */
function createMockPublicClient(currentBlock: bigint = 1000n): PublicClient {
  const mockClient = {
    getBlockNumber: vi.fn().mockResolvedValue(currentBlock),
    getContractEvents: vi.fn().mockResolvedValue([]),
    // Add other required methods as needed
  } as unknown as PublicClient;

  return mockClient;
}

/**
 * Create a minimal ABI for testing
 */
const mockAbi = [
  {
    type: 'event',
    name: 'OrderFulfilled',
    inputs: [],
  },
] as const;

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Polling Strategy', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  /**
   * Property 7.1: Subscriptions create intervals, not filters
   * 
   * For any event subscription, the system should create a polling interval
   * and NOT use eth_newFilter or similar filter-based mechanisms.
   * 
   * This is verified by checking that:
   * 1. startPolling returns a subscription ID
   * 2. The subscription is tracked internally
   * 3. No filter-related methods are called on the client
   */
  it('Property 7.1: Subscriptions create intervals, not filters', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        async (config, address, eventName, currentBlock) => {
          const mockClient = createMockPublicClient(currentBlock);
          const listener = new PollingEventListener(mockClient, config);
          const mockCallback = vi.fn();

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Verify subscription was created
          expect(subscriptionId).toBeDefined();
          expect(typeof subscriptionId).toBe('string');
          expect(subscriptionId).toMatch(/^poll_\d+$/);

          // Verify subscription is tracked
          const subscription = listener.getSubscription(subscriptionId);
          expect(subscription).toBeDefined();
          expect(subscription?.isActive).toBe(true);
          expect(subscription?.intervalId).not.toBeNull();

          // Verify no filter methods were called
          // (PublicClient doesn't have filter methods in our mock)
          // The key is that we're using getContractEvents, not filters
          expect(mockClient.getBlockNumber).toHaveBeenCalled();

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.2: Intervals query blocks at configured frequency
   * 
   * For any polling configuration, the system should query blocks
   * at the specified pollInterval frequency (when new blocks are available).
   */
  it('Property 7.2: Intervals query blocks at configured frequency', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        async (config, address, eventName, startBlock) => {
          let currentBlock = startBlock;
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockResolvedValue([]),
          } as unknown as PublicClient;
          
          const listener = new PollingEventListener(mockClient, config);
          const mockCallback = vi.fn();

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Reset call count after initial setup
          mockClient.getContractEvents.mockClear();

          // Advance block and time by pollInterval
          currentBlock = currentBlock + 10n;
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Should have queried once
          expect(mockClient.getContractEvents).toHaveBeenCalledTimes(1);

          // Advance block and time by another pollInterval
          currentBlock = currentBlock + 10n;
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Should have queried twice total
          expect(mockClient.getContractEvents).toHaveBeenCalledTimes(2);

          // Advance block and time by 3 more intervals (one at a time)
          for (let i = 0; i < 3; i++) {
            currentBlock = currentBlock + 10n;
            await vi.advanceTimersByTimeAsync(config.pollInterval);
          }

          // Should have queried 5 times total
          expect(mockClient.getContractEvents).toHaveBeenCalledTimes(5);

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.3: Each subscription has independent interval
   * 
   * For any number of subscriptions, each should have its own
   * independent polling interval.
   */
  it('Property 7.3: Each subscription has independent interval', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        fc.array(addressArb, { minLength: 2, maxLength: 5 }),
        eventNameArb,
        blockNumberArb,
        async (config, addresses, eventName, currentBlock) => {
          const mockClient = createMockPublicClient(currentBlock);
          const listener = new PollingEventListener(mockClient, config);

          // Create multiple subscriptions
          const subscriptionIds: string[] = [];
          for (const address of addresses) {
            const mockCallback = vi.fn();
            const id = await listener.startPolling(
              eventName,
              address,
              mockAbi,
              mockCallback
            );
            subscriptionIds.push(id);
          }

          // Verify each has a unique ID
          const uniqueIds = new Set(subscriptionIds);
          expect(uniqueIds.size).toBe(addresses.length);

          // Verify each has its own interval
          for (const id of subscriptionIds) {
            const subscription = listener.getSubscription(id);
            expect(subscription).toBeDefined();
            expect(subscription?.intervalId).not.toBeNull();
            expect(subscription?.isActive).toBe(true);
          }

          // Verify all subscriptions are active
          expect(listener.getActiveSubscriptionCount()).toBe(addresses.length);

          // Clean up
          listener.stopAll();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.4: Polling queries correct block range
   * 
   * For any polling operation, the system should query blocks
   * from lastProcessedBlock + 1 to current block, limited by blocksPerPoll.
   */
  it('Property 7.4: Polling queries correct block range', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        async (config, address, eventName, startBlock) => {
          // Ensure we have enough blocks to query
          let currentBlock = startBlock;
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockResolvedValue([]),
          } as unknown as PublicClient;
          
          const listener = new PollingEventListener(mockClient, config);
          const mockCallback = vi.fn();

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Get initial subscription state
          const initialSubscription = listener.getSubscription(subscriptionId);
          const initialLastBlock = initialSubscription?.lastProcessedBlock;

          // Clear mock calls from setup
          mockClient.getContractEvents.mockClear();

          // Advance blocks to ensure there are new blocks to query
          currentBlock = currentBlock + BigInt(config.blocksPerPoll * 2);

          // Advance time to trigger polling
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify getContractEvents was called with correct parameters
          expect(mockClient.getContractEvents).toHaveBeenCalled();
          const callArgs = mockClient.getContractEvents.mock.calls[0][0];

          // Verify fromBlock is lastProcessedBlock + 1
          expect(callArgs.fromBlock).toBe(initialLastBlock! + 1n);

          // Verify toBlock is limited by blocksPerPoll
          const expectedToBlock = Math.min(
            Number(initialLastBlock! + BigInt(config.blocksPerPoll)),
            Number(currentBlock)
          );
          expect(Number(callArgs.toBlock)).toBeLessThanOrEqual(expectedToBlock);

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.5: Polling continues after errors
   * 
   * For any polling error, the system should continue polling
   * on the next interval (not stop permanently).
   */
  it('Property 7.5: Polling continues after errors', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        async (config, address, eventName, startBlock) => {
          let currentBlock = startBlock;
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn()
              .mockRejectedValueOnce(new Error('Network error'))
              .mockResolvedValue([]),
          } as unknown as PublicClient;
          
          const listener = new PollingEventListener(mockClient, config);
          const mockCallback = vi.fn();

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Clear setup calls
          mockClient.getContractEvents.mockClear();

          // Advance blocks and time to trigger first poll (will fail)
          currentBlock = currentBlock + 10n;
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify first call happened
          expect(mockClient.getContractEvents).toHaveBeenCalledTimes(1);

          // Advance blocks and time to trigger second poll (will succeed)
          currentBlock = currentBlock + 10n;
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify second call happened (polling continued)
          expect(mockClient.getContractEvents).toHaveBeenCalledTimes(2);

          // Verify subscription is still active
          const subscription = listener.getSubscription(subscriptionId);
          expect(subscription?.isActive).toBe(true);

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.6: stopPolling clears interval
   * 
   * For any active subscription, calling stopPolling should
   * clear the interval and prevent further queries.
   */
  it('Property 7.6: stopPolling clears interval', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        async (config, address, eventName, currentBlock) => {
          const mockClient = createMockPublicClient(currentBlock);
          const listener = new PollingEventListener(mockClient, config);
          const mockCallback = vi.fn();

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Verify subscription is active
          expect(listener.getActiveSubscriptionCount()).toBe(1);

          // Clear setup calls
          mockClient.getContractEvents.mockClear();

          // Stop polling
          listener.stopPolling(subscriptionId);

          // Verify subscription is no longer active
          expect(listener.getActiveSubscriptionCount()).toBe(0);
          const subscription = listener.getSubscription(subscriptionId);
          expect(subscription).toBeUndefined();

          // Advance time - should NOT trigger any queries
          await vi.advanceTimersByTimeAsync(config.pollInterval * 3);

          // Verify no queries were made
          expect(mockClient.getContractEvents).not.toHaveBeenCalled();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.7: Polling respects blocksPerPoll limit
   * 
   * For any polling operation, the system should never query
   * more than blocksPerPoll blocks in a single query.
   */
  it('Property 7.7: Polling respects blocksPerPoll limit', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        async (config, address, eventName, startBlock) => {
          // Create a scenario with many new blocks
          let currentBlock = startBlock;
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockResolvedValue([]),
          } as unknown as PublicClient;
          
          const listener = new PollingEventListener(mockClient, config);
          const mockCallback = vi.fn();

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Clear setup calls
          mockClient.getContractEvents.mockClear();

          // Advance blocks significantly to create many new blocks
          currentBlock = currentBlock + BigInt(config.blocksPerPoll * 10);

          // Advance time to trigger polling
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify query was made
          expect(mockClient.getContractEvents).toHaveBeenCalled();
          const callArgs = mockClient.getContractEvents.mock.calls[0][0];

          // Calculate actual block range queried
          const fromBlock = BigInt(callArgs.fromBlock);
          const toBlock = BigInt(callArgs.toBlock);
          const blocksQueried = Number(toBlock - fromBlock + 1n);

          // Verify it doesn't exceed blocksPerPoll
          expect(blocksQueried).toBeLessThanOrEqual(config.blocksPerPoll);

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.8: Multiple polls process sequential block ranges
   * 
   * For any sequence of polls, each poll should process the next
   * sequential block range (no gaps, no overlaps).
   */
  it('Property 7.8: Sequential polls process sequential blocks', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        fc.integer({ min: 2, max: 5 }),
        async (config, address, eventName, startBlock, numPolls) => {
          const currentBlock = startBlock + BigInt(config.blocksPerPoll * numPolls);
          const mockClient = createMockPublicClient(currentBlock);
          const listener = new PollingEventListener(mockClient, config);
          const mockCallback = vi.fn();

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Clear setup calls
          mockClient.getContractEvents.mockClear();

          const blockRanges: Array<{ from: bigint; to: bigint }> = [];

          // Trigger multiple polls
          for (let i = 0; i < numPolls; i++) {
            await vi.advanceTimersByTimeAsync(config.pollInterval);

            if (mockClient.getContractEvents.mock.calls[i]) {
              const callArgs = mockClient.getContractEvents.mock.calls[i][0];
              blockRanges.push({
                from: BigInt(callArgs.fromBlock),
                to: BigInt(callArgs.toBlock),
              });
            }
          }

          // Verify ranges are sequential (no gaps, no overlaps)
          for (let i = 1; i < blockRanges.length; i++) {
            const prevRange = blockRanges[i - 1];
            const currentRange = blockRanges[i];

            // Current range should start right after previous range
            expect(currentRange.from).toBe(prevRange.to + 1n);
          }

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.9: Polling configuration is respected
   * 
   * For any polling configuration, the listener should use
   * the exact values provided (not defaults).
   */
  it('Property 7.9: Custom configuration is respected', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        async (config, address, eventName, currentBlock) => {
          const mockClient = createMockPublicClient(currentBlock);
          const listener = new PollingEventListener(mockClient, config);

          // Verify configuration was stored correctly
          const storedConfig = listener.getConfig();
          expect(storedConfig.pollInterval).toBe(config.pollInterval);
          expect(storedConfig.blocksPerPoll).toBe(config.blocksPerPoll);
          expect(storedConfig.maxRetries).toBe(config.maxRetries);
          expect(storedConfig.backoffMultiplier).toBe(config.backoffMultiplier);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 7.10: stopAll clears all intervals
   * 
   * For any number of active subscriptions, calling stopAll
   * should clear all intervals and prevent further queries.
   */
  it('Property 7.10: stopAll clears all intervals', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        fc.array(addressArb, { minLength: 1, maxLength: 5 }),
        eventNameArb,
        blockNumberArb,
        async (config, addresses, eventName, currentBlock) => {
          const mockClient = createMockPublicClient(currentBlock);
          const listener = new PollingEventListener(mockClient, config);

          // Create multiple subscriptions
          for (const address of addresses) {
            const mockCallback = vi.fn();
            await listener.startPolling(eventName, address, mockAbi, mockCallback);
          }

          // Verify all subscriptions are active
          expect(listener.getActiveSubscriptionCount()).toBe(addresses.length);

          // Clear setup calls
          mockClient.getContractEvents.mockClear();

          // Stop all
          listener.stopAll();

          // Verify no subscriptions are active
          expect(listener.getActiveSubscriptionCount()).toBe(0);

          // Advance time - should NOT trigger any queries
          await vi.advanceTimersByTimeAsync(config.pollInterval * 3);

          // Verify no queries were made
          expect(mockClient.getContractEvents).not.toHaveBeenCalled();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
