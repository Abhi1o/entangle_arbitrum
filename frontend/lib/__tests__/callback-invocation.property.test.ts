/**
 * Property-Based Tests for Callback Invocation
 * 
 * **Feature: seaport-event-query-fix, Property 8: Callback invocation on events**
 * 
 * Tests that verify callbacks are properly invoked when new events are detected
 * during polling. Uses property-based testing to ensure that all registered
 * callbacks are invoked for each detected event.
 * 
 * **Validates: Requirements 3.3**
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
  .array(fc.integer({ min: 0, max: 255 }), { minLength: 20, maxLength: 20 })
  .filter((bytes) => bytes.some(b => b !== 0))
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

/**
 * Generate a hex string of specific length
 */
const hexStringArb = (length: number) =>
  fc
    .array(fc.integer({ min: 0, max: 15 }), { minLength: length, maxLength: length })
    .map((arr) => `0x${arr.map(n => n.toString(16)).join('')}` as `0x${string}`);

/**
 * Generate a mock Log event
 */
const logEventArb = fc.record({
  address: addressArb,
  blockNumber: blockNumberArb,
  blockHash: hexStringArb(64),
  transactionHash: hexStringArb(64),
  transactionIndex: fc.integer({ min: 0, max: 100 }),
  logIndex: fc.integer({ min: 0, max: 100 }),
  data: hexStringArb(64),
  topics: fc.array(hexStringArb(64), { minLength: 1, maxLength: 4 }),
});

/**
 * Generate an array of log events
 */
const logEventsArb = fc.array(logEventArb, { minLength: 1, maxLength: 20 });

// ============================================================================
// MOCK HELPERS
// ============================================================================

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

describe('Property-Based Tests: Callback Invocation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  /**
   * Property 8.1: All callbacks are invoked for each event
   * 
   * For any set of events detected during polling, the registered callback
   * should be invoked exactly once for each event.
   */
  it('Property 8.1: All callbacks are invoked for each event', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        logEventsArb,
        async (config, address, eventName, startBlock, mockEvents) => {
          let currentBlock = startBlock;
          
          // Create mock client that returns events on first poll
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockResolvedValue(mockEvents),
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
          mockCallback.mockClear();

          // Advance blocks to ensure new blocks are available
          currentBlock = currentBlock + BigInt(config.blocksPerPoll);

          // Advance time to trigger polling
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify callback was invoked exactly once for each event
          expect(mockCallback).toHaveBeenCalledTimes(mockEvents.length);

          // Verify each event was passed to the callback
          for (let i = 0; i < mockEvents.length; i++) {
            expect(mockCallback).toHaveBeenNthCalledWith(i + 1, mockEvents[i]);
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
   * Property 8.2: Callbacks are invoked in order
   * 
   * For any sequence of events, callbacks should be invoked in the same
   * order as the events were returned from the blockchain query.
   */
  it('Property 8.2: Callbacks are invoked in order', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        logEventsArb,
        async (config, address, eventName, startBlock, mockEvents) => {
          let currentBlock = startBlock;
          
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockResolvedValue(mockEvents),
          } as unknown as PublicClient;
          
          const listener = new PollingEventListener(mockClient, config);
          const callOrder: Log[] = [];
          const mockCallback = vi.fn((event: Log) => {
            callOrder.push(event);
          });

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Clear setup
          callOrder.length = 0;

          // Advance blocks and time
          currentBlock = currentBlock + BigInt(config.blocksPerPoll);
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify callbacks were invoked in the same order as events
          expect(callOrder.length).toBe(mockEvents.length);
          for (let i = 0; i < mockEvents.length; i++) {
            expect(callOrder[i]).toEqual(mockEvents[i]);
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
   * Property 8.3: Multiple subscriptions invoke their own callbacks
   * 
   * For any number of subscriptions, each should invoke only its own
   * callback when events are detected for that subscription.
   */
  it('Property 8.3: Multiple subscriptions invoke their own callbacks', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        fc.array(addressArb, { minLength: 2, maxLength: 5 }),
        eventNameArb,
        blockNumberArb,
        fc.array(logEventsArb, { minLength: 2, maxLength: 5 }),
        async (config, addresses, eventName, startBlock, eventsPerAddress) => {
          // Ensure we have matching arrays
          const minLength = Math.min(addresses.length, eventsPerAddress.length);
          const testAddresses = addresses.slice(0, minLength);
          const testEvents = eventsPerAddress.slice(0, minLength);

          let currentBlock = startBlock;
          
          // Create callbacks for each subscription
          const callbacks = testAddresses.map(() => vi.fn());
          
          // Create mock client that returns different events based on address
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockImplementation((params: any) => {
              const addressIndex = testAddresses.indexOf(params.address);
              return Promise.resolve(addressIndex >= 0 ? testEvents[addressIndex] : []);
            }),
          } as unknown as PublicClient;
          
          const listener = new PollingEventListener(mockClient, config);

          // Create subscriptions
          const subscriptionIds: string[] = [];
          for (let i = 0; i < testAddresses.length; i++) {
            const id = await listener.startPolling(
              eventName,
              testAddresses[i],
              mockAbi,
              callbacks[i]
            );
            subscriptionIds.push(id);
          }

          // Clear setup calls
          callbacks.forEach(cb => cb.mockClear());

          // Advance blocks and time
          currentBlock = currentBlock + BigInt(config.blocksPerPoll);
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify each callback was invoked with its own events
          for (let i = 0; i < testAddresses.length; i++) {
            expect(callbacks[i]).toHaveBeenCalledTimes(testEvents[i].length);
            
            // Verify the correct events were passed
            for (let j = 0; j < testEvents[i].length; j++) {
              expect(callbacks[i]).toHaveBeenNthCalledWith(j + 1, testEvents[i][j]);
            }
          }

          // Clean up
          listener.stopAll();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.4: Callbacks are invoked on every poll with new events
   * 
   * For any sequence of polls where events are detected, callbacks
   * should be invoked on each poll (not just the first one).
   */
  it('Property 8.4: Callbacks are invoked on every poll with new events', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        fc.array(logEventsArb, { minLength: 2, maxLength: 5 }),
        async (config, address, eventName, startBlock, eventBatches) => {
          let currentBlock = startBlock;
          let batchIndex = 0;
          
          // Create mock client that returns different events on each poll
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockImplementation(() => {
              const events = batchIndex < eventBatches.length ? eventBatches[batchIndex] : [];
              batchIndex++;
              return Promise.resolve(events);
            }),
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

          // Clear setup
          mockCallback.mockClear();
          batchIndex = 0;

          // Trigger multiple polls
          let totalExpectedCalls = 0;
          for (let i = 0; i < eventBatches.length; i++) {
            currentBlock = currentBlock + BigInt(config.blocksPerPoll);
            await vi.advanceTimersByTimeAsync(config.pollInterval);
            
            totalExpectedCalls += eventBatches[i].length;
          }

          // Verify callback was invoked for all events across all polls
          expect(mockCallback).toHaveBeenCalledTimes(totalExpectedCalls);

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.5: No callbacks are invoked when no events are detected
   * 
   * For any poll that returns no events, the callback should not be invoked.
   */
  it('Property 8.5: No callbacks when no events detected', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        fc.integer({ min: 1, max: 5 }),
        async (config, address, eventName, startBlock, numPolls) => {
          let currentBlock = startBlock;
          
          // Create mock client that returns no events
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

          // Clear setup
          mockCallback.mockClear();

          // Trigger multiple polls with no events
          for (let i = 0; i < numPolls; i++) {
            currentBlock = currentBlock + BigInt(config.blocksPerPoll);
            await vi.advanceTimersByTimeAsync(config.pollInterval);
          }

          // Verify callback was never invoked
          expect(mockCallback).not.toHaveBeenCalled();

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.6: Callback errors don't stop polling
   * 
   * For any callback that throws an error, polling should continue
   * and subsequent events should still invoke the callback.
   */
  it('Property 8.6: Callback errors do not stop polling', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        fc.array(logEventsArb, { minLength: 2, maxLength: 3 }),
        async (config, address, eventName, startBlock, eventBatches) => {
          let currentBlock = startBlock;
          let batchIndex = 0;
          
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockImplementation(() => {
              const events = batchIndex < eventBatches.length ? eventBatches[batchIndex] : [];
              batchIndex++;
              return Promise.resolve(events);
            }),
          } as unknown as PublicClient;
          
          const listener = new PollingEventListener(mockClient, config);
          
          // Create callback that throws on first batch, succeeds on subsequent
          let callCount = 0;
          const mockCallback = vi.fn((event: Log) => {
            callCount++;
            if (batchIndex === 1 && callCount <= eventBatches[0].length) {
              throw new Error('Callback error');
            }
          });

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Clear setup
          mockCallback.mockClear();
          batchIndex = 0;
          callCount = 0;

          // First poll - callback will throw
          currentBlock = currentBlock + BigInt(config.blocksPerPoll);
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          const firstBatchCalls = mockCallback.mock.calls.length;
          expect(firstBatchCalls).toBe(eventBatches[0].length);

          // Second poll - callback should still be invoked
          currentBlock = currentBlock + BigInt(config.blocksPerPoll);
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify callback was invoked for second batch
          const totalCalls = mockCallback.mock.calls.length;
          expect(totalCalls).toBe(eventBatches[0].length + eventBatches[1].length);

          // Clean up
          listener.stopPolling(subscriptionId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.7: Callbacks receive complete event data
   * 
   * For any event detected, the callback should receive the complete
   * Log object with all required fields.
   */
  it('Property 8.7: Callbacks receive complete event data', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        logEventsArb,
        async (config, address, eventName, startBlock, mockEvents) => {
          let currentBlock = startBlock;
          
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockResolvedValue(mockEvents),
          } as unknown as PublicClient;
          
          const listener = new PollingEventListener(mockClient, config);
          const receivedEvents: Log[] = [];
          const mockCallback = vi.fn((event: Log) => {
            receivedEvents.push(event);
          });

          // Start polling
          const subscriptionId = await listener.startPolling(
            eventName,
            address,
            mockAbi,
            mockCallback
          );

          // Clear setup
          receivedEvents.length = 0;

          // Advance blocks and time
          currentBlock = currentBlock + BigInt(config.blocksPerPoll);
          await vi.advanceTimersByTimeAsync(config.pollInterval);

          // Verify each received event has all required fields
          expect(receivedEvents.length).toBe(mockEvents.length);
          for (let i = 0; i < receivedEvents.length; i++) {
            const received = receivedEvents[i];
            const expected = mockEvents[i];

            // Verify all required Log fields are present
            expect(received.address).toBeDefined();
            expect(received.blockNumber).toBeDefined();
            expect(received.blockHash).toBeDefined();
            expect(received.transactionHash).toBeDefined();
            expect(received.transactionIndex).toBeDefined();
            expect(received.logIndex).toBeDefined();
            expect(received.data).toBeDefined();
            expect(received.topics).toBeDefined();

            // Verify values match
            expect(received).toEqual(expected);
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
   * Property 8.8: Stopped subscriptions don't invoke callbacks
   * 
   * For any subscription that has been stopped, callbacks should
   * not be invoked even if events are detected.
   */
  it('Property 8.8: Stopped subscriptions do not invoke callbacks', async () => {
    await fc.assert(
      fc.asyncProperty(
        pollingConfigArb,
        addressArb,
        eventNameArb,
        blockNumberArb,
        logEventsArb,
        async (config, address, eventName, startBlock, mockEvents) => {
          let currentBlock = startBlock;
          
          const mockClient = {
            getBlockNumber: vi.fn().mockImplementation(() => Promise.resolve(currentBlock)),
            getContractEvents: vi.fn().mockResolvedValue(mockEvents),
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

          // Clear setup
          mockCallback.mockClear();

          // Stop the subscription
          listener.stopPolling(subscriptionId);

          // Advance blocks and time
          currentBlock = currentBlock + BigInt(config.blocksPerPoll);
          await vi.advanceTimersByTimeAsync(config.pollInterval * 3);

          // Verify callback was never invoked
          expect(mockCallback).not.toHaveBeenCalled();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
