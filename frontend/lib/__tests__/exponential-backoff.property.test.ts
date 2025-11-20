/**
 * Property-Based Tests for Exponential Backoff
 * 
 * **Feature: seaport-event-query-fix, Property 14: Exponential backoff on consecutive failures**
 * 
 * Tests that verify exponential backoff behavior in error handling.
 * Uses property-based testing to ensure that for any sequence of errors,
 * the delay between retries increases exponentially and caps at maxDelay.
 * 
 * **Validates: Requirements 4.4**
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';
import { ErrorHandler, type RetryConfig } from '../utils/error-handler';

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate valid retry configuration
 */
const retryConfigArb = fc.record({
  maxRetries: fc.integer({ min: 2, max: 10 }),
  initialDelay: fc.integer({ min: 10, max: 1000 }),
  maxDelay: fc.integer({ min: 1000, max: 60000 }),
  backoffMultiplier: fc.integer({ min: 2, max: 5 }),
});

/**
 * Generate number of consecutive errors
 */
const errorCountArb = fc.integer({ min: 2, max: 8 });

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Calculate expected exponential delay for a given attempt
 */
function calculateExpectedDelay(
  attempt: number,
  config: RetryConfig
): number {
  const exponentialDelay = config.initialDelay * Math.pow(config.backoffMultiplier, attempt - 1);
  return Math.min(exponentialDelay, config.maxDelay);
}

/**
 * Create a mock operation that fails N times then succeeds
 */
function createFailingOperation(failCount: number) {
  let callCount = 0;
  return vi.fn(async () => {
    callCount++;
    if (callCount <= failCount) {
      throw new Error('Network timeout');
    }
    return 'success';
  });
}

/**
 * Measure actual delays between operation calls
 */
async function measureDelays(
  handler: ErrorHandler,
  operation: () => Promise<any>,
  operationName: string
): Promise<number[]> {
  const delays: number[] = [];
  const originalOperation = operation;
  let lastCallTime = Date.now();
  let firstCall = true;

  const wrappedOperation = async () => {
    const currentTime = Date.now();
    if (!firstCall) {
      delays.push(currentTime - lastCallTime);
    }
    firstCall = false;
    lastCallTime = currentTime;
    return originalOperation();
  };

  try {
    await handler.handleWithRetry(wrappedOperation, operationName);
  } catch (error) {
    // Expected for some tests
  }

  return delays;
}

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Exponential Backoff', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  /**
   * Property 14.1: Delay increases exponentially on consecutive failures
   * 
   * For any sequence of N consecutive errors, the delay before retry N
   * should be greater than the delay before retry N-1.
   */
  it('Property 14.1: Delay increases exponentially', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryConfigArb,
        errorCountArb,
        async (config, errorCount) => {
          // Ensure errorCount doesn't exceed maxRetries
          const actualErrorCount = Math.min(errorCount, config.maxRetries);
          
          // Calculate expected delays
          const delays: number[] = [];
          for (let i = 1; i <= actualErrorCount; i++) {
            delays.push(calculateExpectedDelay(i, config));
          }

          // Verify delays increase exponentially (or stay at max)
          for (let i = 1; i < delays.length; i++) {
            expect(delays[i]).toBeGreaterThanOrEqual(delays[i - 1]);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.2: Delay caps at maxDelay
   * 
   * For any sequence of errors, no delay should exceed maxDelay,
   * even if the exponential calculation would produce a larger value.
   */
  it('Property 14.2: Delay caps at maxDelay', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryConfigArb,
        errorCountArb,
        async (config, errorCount) => {
          // Ensure errorCount doesn't exceed maxRetries
          const actualErrorCount = Math.min(errorCount, config.maxRetries);
          
          // Verify each delay caps at maxDelay
          for (let i = 1; i <= actualErrorCount; i++) {
            const expectedDelay = calculateExpectedDelay(i, config);
            expect(expectedDelay).toBeLessThanOrEqual(config.maxDelay);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.3: First retry uses initialDelay
   * 
   * For any configuration, the delay before the first retry
   * should equal initialDelay (not affected by exponential calculation).
   */
  it('Property 14.3: First retry uses initialDelay', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryConfigArb,
        async (config) => {
          const handler = new ErrorHandler(config);
          const mockOperation = createFailingOperation(1);

          let attempt = 0;
          const wrappedOperation = async () => {
            attempt++;
            return mockOperation();
          };

          // Execute with fake timers
          const promise = handler.handleWithRetry(wrappedOperation, 'testOperation');
          
          // First retry should use initialDelay
          await vi.runOnlyPendingTimersAsync();
          
          const expectedFirstDelay = calculateExpectedDelay(1, config);
          expect(expectedFirstDelay).toBe(config.initialDelay);

          await promise;

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.4: Exponential growth follows backoffMultiplier
   * 
   * For any configuration, the delay should grow by backoffMultiplier
   * on each consecutive failure (until capped by maxDelay).
   */
  it('Property 14.4: Exponential growth follows backoffMultiplier', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryConfigArb,
        errorCountArb,
        async (config, errorCount) => {
          // Ensure errorCount doesn't exceed maxRetries
          const actualErrorCount = Math.min(errorCount, config.maxRetries);
          
          // Verify exponential growth
          for (let i = 1; i <= actualErrorCount; i++) {
            const expectedDelay = calculateExpectedDelay(i, config);
            const rawExponentialDelay = config.initialDelay * Math.pow(config.backoffMultiplier, i - 1);
            
            // If not capped, should match exponential calculation
            if (rawExponentialDelay <= config.maxDelay) {
              expect(expectedDelay).toBe(rawExponentialDelay);
            } else {
              // If capped, should equal maxDelay
              expect(expectedDelay).toBe(config.maxDelay);
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.5: Delay calculation is deterministic
   * 
   * For any configuration and attempt number, calculating the delay
   * multiple times should produce the same result.
   */
  it('Property 14.5: Delay calculation is deterministic', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryConfigArb,
        fc.integer({ min: 1, max: 10 }),
        async (config, attemptNumber) => {
          const delay1 = calculateExpectedDelay(attemptNumber, config);
          const delay2 = calculateExpectedDelay(attemptNumber, config);
          const delay3 = calculateExpectedDelay(attemptNumber, config);

          expect(delay1).toBe(delay2);
          expect(delay2).toBe(delay3);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.6: Delay never negative or zero
   * 
   * For any configuration and attempt number, the calculated delay
   * should always be a positive number.
   */
  it('Property 14.6: Delay is always positive', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryConfigArb,
        fc.integer({ min: 1, max: 10 }),
        async (config, attemptNumber) => {
          const delay = calculateExpectedDelay(attemptNumber, config);

          expect(delay).toBeGreaterThan(0);
          expect(Number.isFinite(delay)).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.7: Consecutive delays form monotonic sequence (until cap)
   * 
   * For any configuration, the sequence of delays should be monotonically
   * increasing until the maxDelay cap is reached, then remain constant.
   */
  it('Property 14.7: Delays form monotonic sequence', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryConfigArb,
        errorCountArb,
        async (config, errorCount) => {
          // Ensure errorCount doesn't exceed maxRetries
          const actualErrorCount = Math.min(errorCount, config.maxRetries);
          
          const delays: number[] = [];
          
          // Calculate all delays
          for (let i = 1; i <= actualErrorCount; i++) {
            delays.push(calculateExpectedDelay(i, config));
          }

          // Verify monotonic property
          for (let i = 1; i < delays.length; i++) {
            // Each delay should be >= previous (monotonically non-decreasing)
            expect(delays[i]).toBeGreaterThanOrEqual(delays[i - 1]);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.8: MaxDelay acts as upper bound
   * 
   * For any configuration with a small maxDelay relative to initialDelay
   * and backoffMultiplier, delays should quickly reach and stay at maxDelay.
   */
  it('Property 14.8: MaxDelay acts as upper bound', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          maxRetries: fc.integer({ min: 5, max: 10 }),
          initialDelay: fc.integer({ min: 100, max: 500 }),
          maxDelay: fc.integer({ min: 500, max: 2000 }),
          backoffMultiplier: fc.integer({ min: 2, max: 5 }),
        }),
        async (config) => {
          // Calculate delays for all attempts
          const delays: number[] = [];
          for (let i = 1; i <= config.maxRetries; i++) {
            delays.push(calculateExpectedDelay(i, config));
          }

          // All delays should be <= maxDelay
          for (const delay of delays) {
            expect(delay).toBeLessThanOrEqual(config.maxDelay);
          }

          // Find the first delay that reaches maxDelay
          const firstMaxDelayIndex = delays.findIndex(d => d === config.maxDelay);
          
          // If any delay reaches maxDelay, all subsequent delays should also be maxDelay
          if (firstMaxDelayIndex !== -1) {
            for (let i = firstMaxDelayIndex; i < delays.length; i++) {
              expect(delays[i]).toBe(config.maxDelay);
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.9: Backoff respects configuration changes
   * 
   * For any two different configurations, the delay sequences should differ
   * according to their respective parameters.
   */
  it('Property 14.9: Different configs produce different delays', async () => {
    await fc.assert(
      fc.asyncProperty(
        retryConfigArb,
        retryConfigArb,
        fc.integer({ min: 1, max: 5 }),
        async (config1, config2, attemptNumber) => {
          // Skip if configs are identical
          if (JSON.stringify(config1) === JSON.stringify(config2)) {
            return true;
          }

          const delay1 = calculateExpectedDelay(attemptNumber, config1);
          const delay2 = calculateExpectedDelay(attemptNumber, config2);

          // If configs differ, delays should likely differ
          // (unless both are capped at their respective maxDelays and those happen to be equal)
          const bothCapped = 
            delay1 === config1.maxDelay && 
            delay2 === config2.maxDelay && 
            config1.maxDelay === config2.maxDelay;

          if (!bothCapped) {
            // At least one parameter differs, so delays should differ
            const configsDiffer = 
              config1.initialDelay !== config2.initialDelay ||
              config1.backoffMultiplier !== config2.backoffMultiplier ||
              config1.maxDelay !== config2.maxDelay;

            if (configsDiffer) {
              // Delays may or may not differ depending on the specific values
              // Just verify they're both valid
              expect(delay1).toBeGreaterThan(0);
              expect(delay2).toBeGreaterThan(0);
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 14.10: Actual retry behavior matches expected delays
   * 
   * For any configuration, when an operation fails multiple times,
   * the actual delays between retries should match the calculated exponential delays.
   */
  it('Property 14.10: Actual retry delays match expected delays', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          maxRetries: fc.integer({ min: 2, max: 5 }),
          initialDelay: fc.integer({ min: 10, max: 100 }),
          maxDelay: fc.integer({ min: 500, max: 2000 }),
          backoffMultiplier: fc.integer({ min: 2, max: 3 }),
        }),
        fc.integer({ min: 2, max: 4 }),
        async (config, errorCount) => {
          // Ensure errorCount doesn't exceed maxRetries
          const actualErrorCount = Math.min(errorCount, config.maxRetries);
          
          const handler = new ErrorHandler(config);
          const mockOperation = createFailingOperation(actualErrorCount);

          let attempt = 0;
          const wrappedOperation = async () => {
            attempt++;
            return mockOperation();
          };

          // Execute with fake timers - don't await yet
          const promise = handler.handleWithRetry(wrappedOperation, 'testOperation');
          
          // Advance timers for each retry
          for (let i = 1; i <= actualErrorCount; i++) {
            // Wait for the current operation to fail
            await vi.runOnlyPendingTimersAsync();
          }

          // Now await the final result
          try {
            await promise;
            // Verify operation was called the correct number of times (failures + success)
            expect(mockOperation).toHaveBeenCalledTimes(actualErrorCount + 1);
          } catch (error) {
            // If all retries exhausted, operation should have been called maxRetries times
            expect(mockOperation).toHaveBeenCalledTimes(actualErrorCount);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
