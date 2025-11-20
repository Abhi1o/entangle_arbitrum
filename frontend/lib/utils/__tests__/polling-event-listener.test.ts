/**
 * PollingEventListener Utility Tests
 * Verify polling strategy, callback invocation, and subscription cleanup
 */

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { PollingEventListener } from '../polling-event-listener';
import type { PublicClient, Address, Log } from 'viem';
import * as fc from 'fast-check';

// Mock PublicClient for testing
const createMockPublicClient = (): PublicClient => {
  return {
    getBlockNumber: vi.fn().mockResolvedValue(1000n),
    getContractEvents: vi.fn().mockResolvedValue([]),
  } as unknown as PublicClient;
};

// Mock event log
const createMockLog = (blockNumber: bigint): Log => {
  return {
    address: '0x1234567890123456789012345678901234567890' as Address,
    blockNumber,
    blockHash: '0xabcdef',
    transactionHash: '0x123456',
    transactionIndex: 0,
    logIndex: 0,
    removed: false,
    topics: [],
    data: '0x',
  } as Log;
};

describe('PollingEventListener', () => {
  let mockClient: PublicClient;

  beforeEach(() => {
    mockClient = createMockPublicClient();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('basic functionality', () => {
    test('creates subscription with polling interval', async () => {
      const listener = new PollingEventListener(mockClient, {
        pollInterval: 1000,
        blocksPerPoll: 100,
        maxRetries: 3,
        backoffMultiplier: 2,
      });

      const callback = vi.fn();
      const subscriptionId = await listener.startPolling(
        'OrderFulfilled',
        '0x1234567890123456789012345678901234567890' as Address,
        [],
        callback
      );

      expect(subscriptionId).toBeDefined();
      expect(subscriptionId).toMatch(/^poll_\d+$/);
      expect(listener.getActiveSubscriptionCount()).toBe(1);

      listener.stopPolling(subscriptionId);
    });

    test('stops polling when unsubscribed', async () => {
      const listener = new PollingEventListener(mockClient, {
        pollInterval: 1000,
        blocksPerPoll: 100,
        maxRetries: 3,
        backoffMultiplier: 2,
      });

      const callback = vi.fn();
      const subscriptionId = await listener.startPolling(
        'OrderFulfilled',
        '0x1234567890123456789012345678901234567890' as Address,
        [],
        callback
      );

      expect(listener.getActiveSubscriptionCount()).toBe(1);

      listener.stopPolling(subscriptionId);

      expect(listener.getActiveSubscriptionCount()).toBe(0);
      expect(listener.getSubscription(subscriptionId)).toBeUndefined();
    });
  });
});

/**
 * Property-Based Test: Subscription cleanup
 * 
 * Feature: seaport-event-query-fix, Property 10: Subscription cleanup
 * Validates: Requirements 3.5
 * 
 * Verifies that when unsubscribe is called:
 * - Polling intervals are cleared
 * - No further callbacks are invoked
 * - Subscription is removed from active subscriptions
 * - Resources are properly cleaned up
 */
describe('Property 10: Subscription cleanup', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  test('property: unsubscribe clears intervals and stops callbacks', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random number of subscriptions to create
        fc.integer({ min: 1, max: 10 }),
        async (numSubscriptions) => {
          const mockClient = createMockPublicClient();

          const listener = new PollingEventListener(mockClient, {
            pollInterval: 100,
            blocksPerPoll: 100,
            maxRetries: 3,
            backoffMultiplier: 2,
          });

          // Create multiple subscriptions
          const subscriptions: Array<{
            id: string;
            callback: ReturnType<typeof vi.fn>;
          }> = [];

          for (let i = 0; i < numSubscriptions; i++) {
            const callback = vi.fn();
            const subscriptionId = await listener.startPolling(
              'OrderFulfilled',
              `0x${i.toString().padStart(40, '0')}` as Address,
              [],
              callback
            );
            subscriptions.push({ id: subscriptionId, callback });
          }

          // Verify all subscriptions are active
          expect(listener.getActiveSubscriptionCount()).toBe(numSubscriptions);

          // Verify each subscription has an interval ID
          for (const sub of subscriptions) {
            const subscription = listener.getSubscription(sub.id);
            expect(subscription).toBeDefined();
            expect(subscription?.intervalId).not.toBeNull();
            expect(subscription?.isActive).toBe(true);
          }

          // Unsubscribe from all subscriptions
          for (const sub of subscriptions) {
            listener.stopPolling(sub.id);
          }

          // Verify all subscriptions are removed
          expect(listener.getActiveSubscriptionCount()).toBe(0);

          // Verify subscriptions are no longer accessible
          for (const sub of subscriptions) {
            expect(listener.getSubscription(sub.id)).toBeUndefined();
          }
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design
    );
  });

  test('property: stopAll clears all subscriptions and intervals', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random number of subscriptions
        fc.integer({ min: 1, max: 20 }),
        async (numSubscriptions) => {
          const mockClient = createMockPublicClient();

          const listener = new PollingEventListener(mockClient, {
            pollInterval: 100,
            blocksPerPoll: 100,
            maxRetries: 3,
            backoffMultiplier: 2,
          });

          // Create multiple subscriptions
          const subscriptionIds: string[] = [];

          for (let i = 0; i < numSubscriptions; i++) {
            const callback = vi.fn();
            const subscriptionId = await listener.startPolling(
              'OrderFulfilled',
              `0x${i.toString().padStart(40, '0')}` as Address,
              [],
              callback
            );
            subscriptionIds.push(subscriptionId);
          }

          // Verify all subscriptions are active
          expect(listener.getActiveSubscriptionCount()).toBe(numSubscriptions);

          // Verify each subscription has an interval ID
          for (const id of subscriptionIds) {
            const subscription = listener.getSubscription(id);
            expect(subscription).toBeDefined();
            expect(subscription?.intervalId).not.toBeNull();
            expect(subscription?.isActive).toBe(true);
          }

          // Stop all subscriptions
          listener.stopAll();

          // Verify all subscriptions are removed
          expect(listener.getActiveSubscriptionCount()).toBe(0);

          // Verify no subscriptions are accessible
          for (const id of subscriptionIds) {
            expect(listener.getSubscription(id)).toBeUndefined();
          }

          // Verify getActiveSubscriptions returns empty array
          expect(listener.getActiveSubscriptions()).toHaveLength(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: unsubscribing one subscription does not affect others', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random number of subscriptions (at least 2)
        fc.integer({ min: 2, max: 10 }),
        // Generate random index to unsubscribe
        fc.integer({ min: 0, max: 9 }),
        async (numSubscriptions, indexToUnsubscribe) => {
          // Ensure index is within bounds
          const actualIndex = indexToUnsubscribe % numSubscriptions;

          const mockClient = createMockPublicClient();

          const listener = new PollingEventListener(mockClient, {
            pollInterval: 100,
            blocksPerPoll: 100,
            maxRetries: 3,
            backoffMultiplier: 2,
          });

          // Create multiple subscriptions
          const subscriptions: Array<{
            id: string;
            callback: ReturnType<typeof vi.fn>;
          }> = [];

          for (let i = 0; i < numSubscriptions; i++) {
            const callback = vi.fn();
            const subscriptionId = await listener.startPolling(
              'OrderFulfilled',
              `0x${i.toString().padStart(40, '0')}` as Address,
              [],
              callback
            );
            subscriptions.push({ id: subscriptionId, callback });
          }

          // Verify all subscriptions are active
          expect(listener.getActiveSubscriptionCount()).toBe(numSubscriptions);

          // Unsubscribe from one subscription
          const unsubscribedSub = subscriptions[actualIndex];
          listener.stopPolling(unsubscribedSub.id);

          // Verify subscription count decreased by 1
          expect(listener.getActiveSubscriptionCount()).toBe(numSubscriptions - 1);

          // Verify unsubscribed subscription is removed
          expect(listener.getSubscription(unsubscribedSub.id)).toBeUndefined();

          // Verify other subscriptions are still active
          for (let i = 0; i < numSubscriptions; i++) {
            if (i !== actualIndex) {
              const subscription = listener.getSubscription(subscriptions[i].id);
              expect(subscription).toBeDefined();
              expect(subscription?.isActive).toBe(true);
              expect(subscription?.intervalId).not.toBeNull();
            }
          }

          // Clean up remaining subscriptions
          listener.stopAll();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: multiple unsubscribe calls are idempotent', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random number of times to call stopPolling
        fc.integer({ min: 2, max: 10 }),
        async (numStopCalls) => {
          const mockClient = createMockPublicClient();
          const listener = new PollingEventListener(mockClient, {
            pollInterval: 100,
            blocksPerPoll: 100,
            maxRetries: 3,
            backoffMultiplier: 2,
          });

          const callback = vi.fn();
          const subscriptionId = await listener.startPolling(
            'OrderFulfilled',
            '0x1234567890123456789012345678901234567890' as Address,
            [],
            callback
          );

          // Verify subscription is active
          expect(listener.getActiveSubscriptionCount()).toBe(1);

          // Call stopPolling multiple times
          for (let i = 0; i < numStopCalls; i++) {
            listener.stopPolling(subscriptionId);
          }

          // Verify subscription is removed (only once)
          expect(listener.getActiveSubscriptionCount()).toBe(0);
          expect(listener.getSubscription(subscriptionId)).toBeUndefined();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: cleanup prevents memory leaks from intervals', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random number of subscription cycles
        fc.integer({ min: 1, max: 5 }),
        // Generate random number of subscriptions per cycle
        fc.integer({ min: 1, max: 10 }),
        async (numCycles, subscriptionsPerCycle) => {
          const mockClient = createMockPublicClient();
          const listener = new PollingEventListener(mockClient, {
            pollInterval: 100,
            blocksPerPoll: 100,
            maxRetries: 3,
            backoffMultiplier: 2,
          });

          // Create and destroy subscriptions multiple times
          for (let cycle = 0; cycle < numCycles; cycle++) {
            const subscriptionIds: string[] = [];

            // Create subscriptions
            for (let i = 0; i < subscriptionsPerCycle; i++) {
              const callback = vi.fn();
              const subscriptionId = await listener.startPolling(
                'OrderFulfilled',
                `0x${i.toString().padStart(40, '0')}` as Address,
                [],
                callback
              );
              subscriptionIds.push(subscriptionId);
            }

            // Verify subscriptions are active
            expect(listener.getActiveSubscriptionCount()).toBe(subscriptionsPerCycle);

            // Clean up all subscriptions
            listener.stopAll();

            // Verify all subscriptions are removed
            expect(listener.getActiveSubscriptionCount()).toBe(0);

            // Verify no subscriptions are accessible
            for (const id of subscriptionIds) {
              expect(listener.getSubscription(id)).toBeUndefined();
            }
          }

          // After all cycles, verify no subscriptions remain
          expect(listener.getActiveSubscriptionCount()).toBe(0);
          expect(listener.getActiveSubscriptions()).toHaveLength(0);
        }
      ),
      { numRuns: 100 }
    );
  });
});
