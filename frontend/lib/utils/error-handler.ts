/**
 * ErrorHandler Utility Class
 * 
 * Provides robust error handling with retry logic, exponential backoff,
 * and error classification for RPC operations.
 * 
 * Requirements: 4.1, 4.2, 4.4, 4.5
 */

import { logError, logWarning, logInfo, logRpcError } from '../error-logger';

/**
 * Configuration interface for retry behavior
 */
export interface RetryConfig {
  /** Maximum number of retry attempts */
  maxRetries: number;
  /** Initial delay in milliseconds before first retry */
  initialDelay: number;
  /** Maximum delay in milliseconds between retries */
  maxDelay: number;
  /** Multiplier for exponential backoff (delay *= backoffMultiplier) */
  backoffMultiplier: number;
}

/**
 * Default retry configuration values
 */
const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 30000, // 30 seconds
  backoffMultiplier: 2,
};

/**
 * Context information for error handling
 */
export interface ErrorContext {
  operation?: string;
  blockRange?: { from: number; to: number };
  attempt?: number;
  [key: string]: any;
}

/**
 * Parsed block range from error message
 */
export interface BlockRange {
  from: number;
  to: number;
}

/**
 * Utility class for handling RPC errors with automatic retry logic,
 * exponential backoff, and error classification.
 */
export class ErrorHandler {
  private config: RetryConfig;

  /**
   * Creates a new ErrorHandler instance
   * @param config - Retry configuration options (uses defaults if not provided)
   */
  constructor(config?: Partial<RetryConfig>) {
    this.config = {
      ...DEFAULT_RETRY_CONFIG,
      ...config,
    };
  }

  /**
   * Execute an operation with automatic retry logic and exponential backoff
   * 
   * Requirement 4.1: Log detailed error information including block range and operation
   * Requirement 4.4: Implement exponential backoff for multiple consecutive errors
   * Requirement 4.5: Resume normal operation without requiring page refresh
   * 
   * @param operation - Async function to execute
   * @param context - Context information for logging (operation name, block range, etc.)
   * @param config - Optional retry configuration override
   * @returns Promise resolving to the operation result
   * @throws The last error if all retries are exhausted
   * 
   * @example
   * const handler = new ErrorHandler();
   * const result = await handler.handleWithRetry(
   *   async () => await fetchEvents(1000, 3000),
   *   'fetchEvents',
   *   { blockRange: { from: 1000, to: 3000 } }
   * );
   */
  async handleWithRetry<T>(
    operation: () => Promise<T>,
    operationName: string,
    context?: ErrorContext,
    config?: Partial<RetryConfig>
  ): Promise<T> {
    const retryConfig = { ...this.config, ...config };
    let lastError: any;
    let attempt = 0;

    while (attempt < retryConfig.maxRetries) {
      attempt++;

      try {
        // Log retry attempts (skip logging for first attempt)
        if (attempt > 1) {
          logWarning(
            `Retrying ${operationName} (attempt ${attempt}/${retryConfig.maxRetries})`,
            'ErrorHandler',
            { ...context, attempt }
          );
        }

        // Execute the operation
        const result = await operation();

        // Log success if it was a retry
        if (attempt > 1) {
          logInfo(
            `${operationName} succeeded on attempt ${attempt}`,
            'ErrorHandler',
            { ...context, attempt }
          );
        }

        return result;

      } catch (error: any) {
        lastError = error;

        // Log the error with full structured context (Requirement 4.1)
        // Use RPC error logging if block range is provided
        if (context?.blockRange) {
          logRpcError(
            error,
            operationName,
            context.blockRange,
            {
              ...context,
              attempt,
              maxRetries: retryConfig.maxRetries,
              retryable: this.isRetryable(error),
            }
          );
        } else {
          logError(
            error,
            'ErrorHandler',
            {
              ...context,
              operation: operationName,
              attempt,
              maxRetries: retryConfig.maxRetries,
              retryable: this.isRetryable(error),
            }
          );
        }

        // Check if error is retryable
        if (!this.isRetryable(error)) {
          logWarning(
            `${operationName} failed with non-retryable error`,
            'ErrorHandler',
            { ...context, operation: operationName, errorMessage: error.message }
          );
          throw error;
        }

        // If this was the last attempt, throw the error
        if (attempt >= retryConfig.maxRetries) {
          if (context?.blockRange) {
            logRpcError(
              `${operationName} failed after ${attempt} attempts`,
              operationName,
              context.blockRange,
              { ...context, finalAttempt: true }
            );
          } else {
            logError(
              `${operationName} failed after ${attempt} attempts`,
              'ErrorHandler',
              { ...context, operation: operationName, errorMessage: error.message }
            );
          }
          throw error;
        }

        // Calculate delay with exponential backoff (Requirement 4.4)
        const delay = this.calculateBackoffDelay(attempt, retryConfig);
        
        logInfo(
          `Waiting ${delay}ms before retry ${attempt + 1}`,
          'ErrorHandler',
          { ...context, operation: operationName, delay, nextAttempt: attempt + 1 }
        );

        // Wait before retrying
        await this.sleep(delay);
      }
    }

    // Should never reach here, but TypeScript needs it
    throw lastError;
  }

  /**
   * Check if an error is retryable based on error type and message
   * 
   * Requirement 4.2: Classify errors to determine retry strategy
   * 
   * @param error - The error to classify
   * @returns true if the error should be retried, false otherwise
   * 
   * @example
   * const handler = new ErrorHandler();
   * const isRetryable = handler.isRetryable(new Error('Network timeout'));
   * // Returns: true
   */
  isRetryable(error: any): boolean {
    if (!error) return false;

    const errorMessage = error?.message?.toLowerCase() || error?.toString()?.toLowerCase() || '';

    // Network errors - retryable
    if (
      errorMessage.includes('network') ||
      errorMessage.includes('timeout') ||
      errorMessage.includes('connection') ||
      errorMessage.includes('fetch failed') ||
      errorMessage.includes('econnrefused') ||
      errorMessage.includes('enotfound')
    ) {
      return true;
    }

    // RPC provider errors - retryable
    if (
      errorMessage.includes('rpc') ||
      errorMessage.includes('provider error') ||
      errorMessage.includes('internal error') ||
      errorMessage.includes('server error')
    ) {
      return true;
    }

    // Rate limiting - retryable
    if (
      errorMessage.includes('rate limit') ||
      errorMessage.includes('too many requests') ||
      errorMessage.includes('429')
    ) {
      return true;
    }

    // Block range errors - retryable (Requirement 4.2)
    if (
      errorMessage.includes('too many blocks') ||
      errorMessage.includes('block range') ||
      errorMessage.includes('query returned more than')
    ) {
      return true;
    }

    // Filter errors - retryable
    if (
      errorMessage.includes('filter not found') ||
      errorMessage.includes('filter expired')
    ) {
      return true;
    }

    // Temporary blockchain state errors - retryable
    if (
      errorMessage.includes('nonce too low') ||
      errorMessage.includes('replacement transaction underpriced')
    ) {
      return true;
    }

    // Non-retryable errors
    if (
      errorMessage.includes('invalid') ||
      errorMessage.includes('unauthorized') ||
      errorMessage.includes('forbidden') ||
      errorMessage.includes('not found') ||
      errorMessage.includes('user rejected') ||
      errorMessage.includes('user denied')
    ) {
      return false;
    }

    // Default to retryable for unknown errors
    return true;
  }

  /**
   * Extract block range from error message
   * 
   * Requirement 4.2: Parse error messages to extract block range information
   * 
   * @param error - The error to parse
   * @returns Parsed block range or null if not found
   * 
   * @example
   * const handler = new ErrorHandler();
   * const range = handler.extractBlockRange(
   *   new Error('query returned more than 10000 results for range [1000, 5000]')
   * );
   * // Returns: { from: 1000, to: 5000 }
   */
  extractBlockRange(error: any): BlockRange | null {
    if (!error) return null;

    const errorMessage = error?.message || error?.toString() || '';

    // Try to match various block range formats
    const patterns = [
      // Format: [from, to]
      /\[(\d+),\s*(\d+)\]/,
      // Format: from block to block
      /from\s+(?:block\s+)?(\d+)\s+to\s+(?:block\s+)?(\d+)/i,
      // Format: blocks from-to
      /blocks?\s+(\d+)\s*-\s*(\d+)/i,
      // Format: range: from-to
      /range:?\s*(\d+)\s*-\s*(\d+)/i,
    ];

    for (const pattern of patterns) {
      const match = errorMessage.match(pattern);
      if (match && match[1] && match[2]) {
        const from = parseInt(match[1], 10);
        const to = parseInt(match[2], 10);
        
        if (!isNaN(from) && !isNaN(to) && from <= to) {
          return { from, to };
        }
      }
    }

    return null;
  }

  /**
   * Calculate exponential backoff delay
   * 
   * Requirement 4.4: Exponential backoff on consecutive failures
   * 
   * @param attempt - Current attempt number (1-indexed)
   * @param config - Retry configuration
   * @returns Delay in milliseconds
   * 
   * @example
   * const handler = new ErrorHandler();
   * const delay1 = handler.calculateBackoffDelay(1, DEFAULT_RETRY_CONFIG); // 1000ms
   * const delay2 = handler.calculateBackoffDelay(2, DEFAULT_RETRY_CONFIG); // 2000ms
   * const delay3 = handler.calculateBackoffDelay(3, DEFAULT_RETRY_CONFIG); // 4000ms
   */
  private calculateBackoffDelay(attempt: number, config: RetryConfig): number {
    // Calculate exponential delay: initialDelay * (backoffMultiplier ^ (attempt - 1))
    const exponentialDelay = config.initialDelay * Math.pow(config.backoffMultiplier, attempt - 1);
    
    // Cap at maxDelay
    return Math.min(exponentialDelay, config.maxDelay);
  }

  /**
   * Sleep for specified milliseconds
   * @param ms - Milliseconds to sleep
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get the current retry configuration
   */
  getConfig(): Readonly<RetryConfig> {
    return { ...this.config };
  }
}
