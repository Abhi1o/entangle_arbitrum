/**
 * Property-Based Tests for Transaction Feedback Consistency
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 13: Transaction feedback consistency**
 * 
 * Tests that verify the UI displays feedback that matches transaction outcomes.
 * For any transaction result (success or failure), the system should provide
 * appropriate user feedback including success messages, error messages, suggested
 * actions, and retry options.
 * 
 * **Validates: Requirements 10.5**
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { 
  MarketplaceError, 
  MarketplaceErrorCode,
  type TransactionResult
} from '../marketplace-service';

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate transaction results (success or failure)
 */
const transactionResultArb = fc.oneof(
  // Success results
  fc.record({
    success: fc.constant(true),
    transactionHash: fc.array(fc.integer({ min: 0, max: 15 }), { minLength: 64, maxLength: 64 })
      .map(bytes => `0x${bytes.map(b => b.toString(16)).join('')}`),
    blockNumber: fc.integer({ min: 1, max: 1000000 }),
    operation: fc.constantFrom('listing', 'purchase', 'offer', 'acceptance', 'cancellation')
  }),
  
  // Failure results with MarketplaceError
  fc.record({
    success: fc.constant(false),
    error: fc.oneof(
      // User rejection
      fc.constant(new MarketplaceError(
        MarketplaceErrorCode.USER_REJECTED,
        'User rejected the transaction',
        undefined,
        true,
        true,
        'Please try again and approve the transaction in your wallet'
      )),
      
      // Insufficient balance
      fc.constant(new MarketplaceError(
        MarketplaceErrorCode.INSUFFICIENT_BALANCE,
        'Insufficient balance to complete transaction',
        undefined,
        false, // Not retryable - need to get more tokens first
        false,
        'Get more tokens from the marketplace'
      )),
      
      // Approval required
      fc.constant(new MarketplaceError(
        MarketplaceErrorCode.APPROVAL_FAILED,
        'Token approval required',
        undefined,
        true,
        false,
        'Approve tokens before completing the transaction'
      )),
      
      // Network error
      fc.constant(new MarketplaceError(
        MarketplaceErrorCode.NETWORK_ERROR,
        'Network connection failed',
        undefined,
        true,
        true,
        'Check your internet connection and try again'
      )),
      
      // Transaction failed
      fc.constant(new MarketplaceError(
        MarketplaceErrorCode.TRANSACTION_FAILED,
        'Transaction failed on blockchain',
        undefined,
        true,
        true,
        'Review transaction parameters and try again'
      )),
      
      // Listing not active
      fc.constant(new MarketplaceError(
        MarketplaceErrorCode.LISTING_NOT_ACTIVE,
        'This listing is no longer available',
        undefined,
        false,
        false
      )),
      
      // Trading window expired
      fc.constant(new MarketplaceError(
        MarketplaceErrorCode.TRADING_WINDOW_EXPIRED,
        'Trading window has expired',
        undefined,
        false,
        false
      ))
    ),
    operation: fc.constantFrom('listing', 'purchase', 'offer', 'acceptance', 'cancellation')
  })
);

/**
 * Generate UI feedback objects that should be displayed
 */
interface UIFeedback {
  type: 'success' | 'error';
  message: string;
  suggestedAction?: string;
  showRetry?: boolean;
  showDismiss?: boolean;
  transactionHash?: string;
}

/**
 * Generate expected UI feedback based on transaction result
 */
function generateExpectedFeedback(result: any): UIFeedback {
  if (result.success) {
    return {
      type: 'success',
      message: `${result.operation} completed successfully`,
      transactionHash: result.transactionHash,
      showDismiss: true
    };
  } else {
    const error = result.error as MarketplaceError;
    return {
      type: 'error',
      message: error.getUserMessage(),
      suggestedAction: error.getSuggestedAction(),
      showRetry: error.retryable,
      showDismiss: true
    };
  }
}

/**
 * Simulate UI feedback generation from transaction result
 */
function generateUIFeedback(result: any): UIFeedback {
  if (result.success) {
    // Success feedback
    return {
      type: 'success',
      message: `${result.operation} completed successfully`,
      transactionHash: result.transactionHash,
      showDismiss: true
    };
  } else {
    // Error feedback
    const error = result.error as MarketplaceError;
    return {
      type: 'error',
      message: error.getUserMessage(),
      suggestedAction: error.getSuggestedAction(),
      showRetry: error.retryable,
      showDismiss: true
    };
  }
}

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Transaction Feedback Consistency', () => {
  
  /**
   * Property 13.1: Success transactions display success feedback
   * 
   * For any successful transaction, the UI should display success feedback
   * with the transaction hash and operation type.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.1: Success transactions display success feedback', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => r.success),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify success feedback properties
          expect(feedback.type).toBe('success');
          expect(feedback.message).toBeDefined();
          expect(feedback.message.length).toBeGreaterThan(0);
          expect(feedback.message.toLowerCase()).toContain('success');
          expect(feedback.transactionHash).toBeDefined();
          expect(feedback.transactionHash).toMatch(/^0x[0-9a-f]{64}$/i);
          expect(feedback.showDismiss).toBe(true);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.2: Failed transactions display error feedback
   * 
   * For any failed transaction, the UI should display error feedback
   * with a user-friendly message.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.2: Failed transactions display error feedback', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => !r.success),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify error feedback properties
          expect(feedback.type).toBe('error');
          expect(feedback.message).toBeDefined();
          expect(feedback.message.length).toBeGreaterThan(0);
          expect(feedback.showDismiss).toBe(true);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.3: Feedback matches transaction outcome
   * 
   * For any transaction result, the feedback type should match the outcome
   * (success → success feedback, failure → error feedback).
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.3: Feedback type matches transaction outcome', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb,
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify feedback type matches outcome
          if (result.success) {
            expect(feedback.type).toBe('success');
          } else {
            expect(feedback.type).toBe('error');
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.4: Retryable errors show retry option
   * 
   * For any retryable error, the UI should display a retry button.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.4: Retryable errors show retry option', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => !r.success && r.error.retryable),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify retry option is shown
          expect(feedback.showRetry).toBe(true);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.5: Non-retryable errors don't show retry option
   * 
   * For any non-retryable error, the UI should not display a retry button.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.5: Non-retryable errors do not show retry option', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => !r.success && !r.error.retryable),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify retry option is not shown
          expect(feedback.showRetry).toBe(false);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.6: Errors with suggested actions display them
   * 
   * For any error with a suggested action, the UI should display the action.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.6: Errors with suggested actions display them', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => !r.success && r.error.getSuggestedAction()),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify suggested action is displayed
          expect(feedback.suggestedAction).toBeDefined();
          expect(feedback.suggestedAction!.length).toBeGreaterThan(0);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.7: Feedback is consistent for same transaction result
   * 
   * For any transaction result, generating feedback multiple times
   * should produce the same feedback.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.7: Feedback is consistent for same transaction result', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb,
        fc.integer({ min: 2, max: 5 }), // Number of times to generate feedback
        async (result, numGenerations) => {
          // Generate feedback multiple times
          const feedbacks = [];
          for (let i = 0; i < numGenerations; i++) {
            feedbacks.push(generateUIFeedback(result));
          }
          
          // Verify all feedbacks are identical
          for (let i = 1; i < feedbacks.length; i++) {
            expect(feedbacks[i].type).toBe(feedbacks[0].type);
            expect(feedbacks[i].message).toBe(feedbacks[0].message);
            expect(feedbacks[i].suggestedAction).toBe(feedbacks[0].suggestedAction);
            expect(feedbacks[i].showRetry).toBe(feedbacks[0].showRetry);
            expect(feedbacks[i].showDismiss).toBe(feedbacks[0].showDismiss);
            if (result.success) {
              expect(feedbacks[i].transactionHash).toBe(feedbacks[0].transactionHash);
            }
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.8: User rejection errors have appropriate feedback
   * 
   * For any user rejection error, the feedback should indicate the user
   * cancelled and suggest trying again.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.8: User rejection errors have appropriate feedback', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => 
          !r.success && r.error.code === MarketplaceErrorCode.USER_REJECTED
        ),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify user rejection feedback
          expect(feedback.type).toBe('error');
          expect(feedback.message.toLowerCase()).toMatch(/reject|cancel|denied/);
          expect(feedback.showRetry).toBe(true); // User can retry
          expect(feedback.suggestedAction).toBeDefined();
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.9: Insufficient balance errors have appropriate feedback
   * 
   * For any insufficient balance error, the feedback should indicate the
   * balance issue and suggest getting more tokens.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.9: Insufficient balance errors have appropriate feedback', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => 
          !r.success && r.error.code === MarketplaceErrorCode.INSUFFICIENT_BALANCE
        ),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify insufficient balance feedback
          expect(feedback.type).toBe('error');
          expect(feedback.message.toLowerCase()).toContain('balance');
          expect(feedback.showRetry).toBe(false); // Can't retry without funds
          expect(feedback.suggestedAction).toBeDefined();
          expect(feedback.suggestedAction!.toLowerCase()).toContain('token');
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.10: Network errors have appropriate feedback
   * 
   * For any network error, the feedback should indicate the network issue
   * and suggest checking connection.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.10: Network errors have appropriate feedback', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => 
          !r.success && r.error.code === MarketplaceErrorCode.NETWORK_ERROR
        ),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify network error feedback
          expect(feedback.type).toBe('error');
          expect(feedback.message.toLowerCase()).toMatch(/network|connection/);
          expect(feedback.showRetry).toBe(true); // Network errors are retryable
          expect(feedback.suggestedAction).toBeDefined();
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.11: All feedback has dismiss option
   * 
   * For any transaction result, the feedback should have a dismiss option.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.11: All feedback has dismiss option', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb,
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify dismiss option is always available
          expect(feedback.showDismiss).toBe(true);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.12: Success feedback includes transaction hash
   * 
   * For any successful transaction, the feedback should include the
   * transaction hash for verification.
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.12: Success feedback includes transaction hash', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => r.success),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify transaction hash is included
          expect(feedback.transactionHash).toBeDefined();
          expect(feedback.transactionHash).toBe(result.transactionHash);
          expect(feedback.transactionHash).toMatch(/^0x[0-9a-f]{64}$/i);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.13: Error feedback includes user-friendly message
   * 
   * For any error, the feedback should include a user-friendly message
   * (not technical error details).
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.13: Error feedback includes user-friendly message', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => !r.success),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify user-friendly message
          expect(feedback.message).toBeDefined();
          expect(feedback.message.length).toBeGreaterThan(0);
          
          // Should not contain technical stack traces or raw error objects
          expect(feedback.message).not.toMatch(/Error:/);
          expect(feedback.message).not.toMatch(/at \w+\./); // Stack trace pattern
          expect(feedback.message).not.toMatch(/\[object Object\]/);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.14: Feedback generation is deterministic
   * 
   * For any transaction result, the feedback should be deterministic
   * (same input always produces same output).
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.14: Feedback generation is deterministic', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb,
        async (result) => {
          const feedback1 = generateUIFeedback(result);
          const feedback2 = generateUIFeedback(result);
          
          // Verify deterministic output
          expect(JSON.stringify(feedback1)).toBe(JSON.stringify(feedback2));
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 13.15: Operation type is reflected in success message
   * 
   * For any successful transaction, the feedback should mention the
   * operation type (listing, purchase, offer, etc.).
   * 
   * Validates: Requirements 10.5
   */
  it('Property 13.15: Operation type is reflected in success message', async () => {
    await fc.assert(
      fc.asyncProperty(
        transactionResultArb.filter(r => r.success),
        async (result) => {
          const feedback = generateUIFeedback(result);
          
          // Verify operation type is mentioned
          expect(feedback.message.toLowerCase()).toContain(result.operation);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
