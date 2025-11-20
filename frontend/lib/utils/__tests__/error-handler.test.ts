/**
 * ErrorHandler Utility Tests
 * Verify error handling, retry logic, and error classification
 */

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { ErrorHandler } from '../error-handler';
import * as fc from 'fast-check';
import * as errorLogger from '../../error-logger';

describe('ErrorHandler', () => {
  describe('isRetryable', () => {
    test('identifies network errors as retryable', () => {
      const handler = new ErrorHandler();
      
      expect(handler.isRetryable(new Error('Network timeout'))).toBe(true);
      expect(handler.isRetryable(new Error('Connection failed'))).toBe(true);
      expect(handler.isRetryable(new Error('fetch failed'))).toBe(true);
    });

    test('identifies RPC errors as retryable', () => {
      const handler = new ErrorHandler();
      
      expect(handler.isRetryable(new Error('RPC error'))).toBe(true);
      expect(handler.isRetryable(new Error('Provider error'))).toBe(true);
      expect(handler.isRetryable(new Error('Internal error'))).toBe(true);
    });

    test('identifies block range errors as retryable', () => {
      const handler = new ErrorHandler();
      
      expect(handler.isRetryable(new Error('too many blocks'))).toBe(true);
      expect(handler.isRetryable(new Error('block range exceeded'))).toBe(true);
      expect(handler.isRetryable(new Error('query returned more than 10000 results'))).toBe(true);
    });

    test('identifies filter errors as retryable', () => {
      const handler = new ErrorHandler();
      
      expect(handler.isRetryable(new Error('filter not found'))).toBe(true);
      expect(handler.isRetryable(new Error('filter expired'))).toBe(true);
    });

    test('identifies user rejection as non-retryable', () => {
      const handler = new ErrorHandler();
      
      expect(handler.isRetryable(new Error('user rejected transaction'))).toBe(false);
      expect(handler.isRetryable(new Error('user denied'))).toBe(false);
    });

    test('identifies invalid errors as non-retryable', () => {
      const handler = new ErrorHandler();
      
      expect(handler.isRetryable(new Error('invalid parameters'))).toBe(false);
      expect(handler.isRetryable(new Error('unauthorized'))).toBe(false);
      expect(handler.isRetryable(new Error('not found'))).toBe(false);
    });
  });

  describe('extractBlockRange', () => {
    test('extracts block range from bracket format', () => {
      const handler = new ErrorHandler();
      const error = new Error('query returned more than 10000 results for range [1000, 5000]');
      
      const range = handler.extractBlockRange(error);
      expect(range).toEqual({ from: 1000, to: 5000 });
    });

    test('extracts block range from "from-to" format', () => {
      const handler = new ErrorHandler();
      const error = new Error('too many blocks from block 2000 to block 8000');
      
      const range = handler.extractBlockRange(error);
      expect(range).toEqual({ from: 2000, to: 8000 });
    });

    test('extracts block range from hyphen format', () => {
      const handler = new ErrorHandler();
      const error = new Error('blocks 1000-3000 exceeded limit');
      
      const range = handler.extractBlockRange(error);
      expect(range).toEqual({ from: 1000, to: 3000 });
    });

    test('returns null for errors without block range', () => {
      const handler = new ErrorHandler();
      const error = new Error('generic error message');
      
      const range = handler.extractBlockRange(error);
      expect(range).toBeNull();
    });

    test('returns null for invalid block ranges', () => {
      const handler = new ErrorHandler();
      const error = new Error('range [5000, 1000]'); // from > to
      
      const range = handler.extractBlockRange(error);
      expect(range).toBeNull();
    });
  });

  describe('handleWithRetry', () => {
    test('succeeds on first attempt', async () => {
      const handler = new ErrorHandler();
      const mockOperation = vi.fn().mockResolvedValue('success');
      
      const result = await handler.handleWithRetry(
        mockOperation,
        'testOperation'
      );
      
      expect(result).toBe('success');
      expect(mockOperation).toHaveBeenCalledTimes(1);
    });

    test('retries on retryable error and eventually succeeds', async () => {
      const handler = new ErrorHandler({ maxRetries: 3, initialDelay: 10 });
      const mockOperation = vi.fn()
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce('success');
      
      const result = await handler.handleWithRetry(
        mockOperation,
        'testOperation'
      );
      
      expect(result).toBe('success');
      expect(mockOperation).toHaveBeenCalledTimes(2);
    });

    test('throws immediately on non-retryable error', async () => {
      const handler = new ErrorHandler();
      const mockOperation = vi.fn().mockRejectedValue(new Error('user rejected'));
      
      await expect(
        handler.handleWithRetry(mockOperation, 'testOperation')
      ).rejects.toThrow('user rejected');
      
      expect(mockOperation).toHaveBeenCalledTimes(1);
    });

    test('throws after max retries exhausted', async () => {
      const handler = new ErrorHandler({ maxRetries: 2, initialDelay: 10 });
      const mockOperation = vi.fn().mockRejectedValue(new Error('Network timeout'));
      
      await expect(
        handler.handleWithRetry(mockOperation, 'testOperation')
      ).rejects.toThrow('Network timeout');
      
      expect(mockOperation).toHaveBeenCalledTimes(2);
    });

    test('implements exponential backoff', async () => {
      const handler = new ErrorHandler({ 
        maxRetries: 3, 
        initialDelay: 100,
        backoffMultiplier: 2 
      });
      
      const mockOperation = vi.fn()
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce('success');
      
      const startTime = Date.now();
      await handler.handleWithRetry(mockOperation, 'testOperation');
      const duration = Date.now() - startTime;
      
      // Should wait at least 100ms (attempt 1) + 200ms (attempt 2) = 300ms
      expect(duration).toBeGreaterThanOrEqual(300);
      expect(mockOperation).toHaveBeenCalledTimes(3);
    });
  });

  describe('configuration', () => {
    test('uses default configuration', () => {
      const handler = new ErrorHandler();
      const config = handler.getConfig();
      
      expect(config.maxRetries).toBe(3);
      expect(config.initialDelay).toBe(1000);
      expect(config.maxDelay).toBe(30000);
      expect(config.backoffMultiplier).toBe(2);
    });

    test('accepts custom configuration', () => {
      const handler = new ErrorHandler({
        maxRetries: 5,
        initialDelay: 500,
      });
      const config = handler.getConfig();
      
      expect(config.maxRetries).toBe(5);
      expect(config.initialDelay).toBe(500);
      expect(config.maxDelay).toBe(30000); // default
      expect(config.backoffMultiplier).toBe(2); // default
    });
  });
});

/**
 * Property-Based Test: Error logging completeness
 * 
 * Feature: seaport-event-query-fix, Property 11: Error logging completeness
 * Validates: Requirements 4.1
 * 
 * Verifies that for any RPC error, the logged error contains:
 * - Operation name
 * - Block range (if applicable)
 * - Error details
 */
describe('Property 11: Error logging completeness', () => {
  let logErrorSpy: any;

  beforeEach(() => {
    // Spy on the logError function that ErrorHandler uses
    logErrorSpy = vi.spyOn(errorLogger, 'logError');
  });

  afterEach(() => {
    logErrorSpy.mockRestore();
  });

  test('property: all RPC errors are logged with operation, block range, and details', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random operation names (exclude whitespace-only strings)
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        // Generate random block ranges
        fc.record({
          from: fc.integer({ min: 0, max: 1000000 }),
          to: fc.integer({ min: 0, max: 1000000 }),
        }).filter(range => range.from <= range.to),
        // Generate various RPC error types
        fc.oneof(
          fc.constant('Network timeout'),
          fc.constant('RPC error: internal error'),
          fc.constant('too many blocks requested'),
          fc.constant('filter not found'),
          fc.constant('query returned more than 10000 results'),
          fc.constant('Connection failed'),
          fc.constant('Provider error: rate limit exceeded'),
        ),
        async (operationName, blockRange, errorMessage) => {
          // Clear previous spy calls
          logErrorSpy.mockClear();

          const handler = new ErrorHandler({ maxRetries: 1, initialDelay: 1 });
          const mockOperation = vi.fn().mockRejectedValue(new Error(errorMessage));

          // Execute operation and expect it to fail
          try {
            await handler.handleWithRetry(
              mockOperation,
              operationName,
              { blockRange }
            );
          } catch (error) {
            // Expected to fail
          }

          // Verify at least one error was logged
          expect(logErrorSpy).toHaveBeenCalled();

          // Get all logged errors
          const calls = logErrorSpy.mock.calls;

          // Check that at least one logged error contains all required information
          const hasCompleteLog = calls.some((call: any[]) => {
            const [error, component, context] = call;
            const hasOperation = context?.operation === operationName;
            const hasBlockRange = 
              context?.blockRange?.from === blockRange.from &&
              context?.blockRange?.to === blockRange.to;
            const hasErrorDetails = 
              (typeof error === 'string' && error.includes(errorMessage)) ||
              (error instanceof Error && error.message.includes(errorMessage));

            return hasOperation && hasBlockRange && hasErrorDetails;
          });

          expect(hasCompleteLog).toBe(true);
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design
    );
  });

  test('property: errors without block range still log operation and details', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random operation names (exclude whitespace-only strings)
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        // Generate various error types
        fc.oneof(
          fc.constant('Network timeout'),
          fc.constant('Connection refused'),
          fc.constant('Internal server error'),
        ),
        async (operationName, errorMessage) => {
          // Clear previous spy calls
          logErrorSpy.mockClear();

          const handler = new ErrorHandler({ maxRetries: 1, initialDelay: 1 });
          const mockOperation = vi.fn().mockRejectedValue(new Error(errorMessage));

          // Execute operation without block range context
          try {
            await handler.handleWithRetry(
              mockOperation,
              operationName
            );
          } catch (error) {
            // Expected to fail
          }

          // Verify at least one error was logged
          expect(logErrorSpy).toHaveBeenCalled();

          // Get all logged errors
          const calls = logErrorSpy.mock.calls;

          // Check that at least one logged error contains operation and error details
          const hasCompleteLog = calls.some((call: any[]) => {
            const [error, component, context] = call;
            const hasOperation = context?.operation === operationName;
            const hasErrorDetails = 
              (typeof error === 'string' && error.includes(errorMessage)) ||
              (error instanceof Error && error.message.includes(errorMessage));

            return hasOperation && hasErrorDetails;
          });

          expect(hasCompleteLog).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: multiple retry attempts all get logged with attempt number', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        fc.integer({ min: 2, max: 5 }),
        async (operationName, maxRetries) => {
          // Clear previous spy calls
          logErrorSpy.mockClear();

          const handler = new ErrorHandler({ maxRetries, initialDelay: 1 });
          const mockOperation = vi.fn().mockRejectedValue(new Error('Network timeout'));

          // Execute operation and expect it to fail
          try {
            await handler.handleWithRetry(
              mockOperation,
              operationName
            );
          } catch (error) {
            // Expected to fail
          }

          // Get all logged errors
          const calls = logErrorSpy.mock.calls;

          // Should have logged errors for each attempt
          expect(calls.length).toBeGreaterThanOrEqual(maxRetries);

          // Filter calls that have attempt context (these are the actual error logs from catch blocks)
          const errorCallsWithAttempt = calls.filter((call: any[]) => {
            const [, , context] = call;
            return typeof context?.attempt === 'number';
          });

          // Should have at least maxRetries error logs with attempt numbers
          expect(errorCallsWithAttempt.length).toBeGreaterThanOrEqual(maxRetries);

          // Verify each has a valid attempt number
          const allHaveValidAttemptNumber = errorCallsWithAttempt.every((call: any[]) => {
            const [, , context] = call;
            return context.attempt > 0 && context.attempt <= maxRetries;
          });

          expect(allHaveValidAttemptNumber).toBe(true);

          // Verify attempt numbers are sequential
          const attemptNumbers = errorCallsWithAttempt
            .map((call: any[]) => call[2]?.attempt)
            .sort((a, b) => a - b);

          for (let i = 0; i < attemptNumbers.length - 1; i++) {
            expect(attemptNumbers[i + 1]).toBeGreaterThanOrEqual(attemptNumbers[i]);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
