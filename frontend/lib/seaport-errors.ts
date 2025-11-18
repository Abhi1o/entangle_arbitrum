/**
 * Seaport Error Handling
 * 
 * Custom error classes and error handling utilities for Seaport marketplace operations.
 * Provides consistent error handling, user-friendly messages, and error parsing.
 * 
 * Requirements: 13.1, 13.2, 13.3, 13.4, 13.5
 */

import { logError, logWarning } from './error-logger';
import type { Address } from './seaport-para-adapter';

// ============================================================================
// TYPES
// ============================================================================

export type OrderHash = string;

export interface ErrorContext {
  operation?: string;
  orderHash?: OrderHash;
  tokenId?: string;
  address?: Address;
  txHash?: string;
  [key: string]: any;
}

export interface ParsedError {
  type: 'wallet' | 'balance' | 'trading_window' | 'order' | 'transaction' | 'approval' | 'network' | 'unknown';
  message: string;
  userMessage: string;
  recoverable: boolean;
  retryable: boolean;
  context?: ErrorContext;
}

// ============================================================================
// CUSTOM ERROR CLASSES
// ============================================================================

/**
 * Base class for all Seaport-related errors
 */
export abstract class SeaportError extends Error {
  public readonly code: string;
  public readonly recoverable: boolean;
  public readonly retryable: boolean;
  public readonly context?: ErrorContext;

  constructor(
    message: string,
    code: string,
    recoverable: boolean = false,
    retryable: boolean = false,
    context?: ErrorContext
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.recoverable = recoverable;
    this.retryable = retryable;
    this.context = context;
    
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Get user-friendly error message
   */
  abstract getUserMessage(): string;
}

/**
 * Wallet connection errors
 * Requirement: 13.1 - Clear error messages for wallet connection issues
 */
export class WalletNotConnectedError extends SeaportError {
  constructor(context?: ErrorContext) {
    super(
      'Para wallet not connected. Please connect your wallet to continue.',
      'WALLET_NOT_CONNECTED',
      true, // recoverable
      false, // not retryable
      context
    );
  }

  getUserMessage(): string {
    return 'Please connect your wallet to continue with this operation.';
  }
}

/**
 * Insufficient balance errors
 * Requirement: 13.2 - Show balance requirements when insufficient funds
 */
export class InsufficientBalanceError extends SeaportError {
  public readonly required: string;
  public readonly available: string;
  public readonly token: string;

  constructor(required: string, available: string, token: string, context?: ErrorContext) {
    super(
      `Insufficient ${token} balance. Required: ${required}, Available: ${available}`,
      'INSUFFICIENT_BALANCE',
      true, // recoverable
      false, // not retryable
      context
    );
    this.required = required;
    this.available = available;
    this.token = token;
  }

  getUserMessage(): string {
    return `You need ${this.required} ${this.token} but only have ${this.available}. Please acquire more tokens to continue.`;
  }
}

/**
 * Trading window expiration errors
 * Requirement: 13.3 - Explain trading window restrictions
 */
export class TradingWindowExpiredError extends SeaportError {
  public readonly tokenId: string;
  public readonly expiredAt: Date;

  constructor(tokenId: string, expiredAt: Date, context?: ErrorContext) {
    super(
      `Trading window for NFT #${tokenId} expired at ${expiredAt.toLocaleString()}`,
      'TRADING_WINDOW_EXPIRED',
      false, // not recoverable
      false, // not retryable
      context
    );
    this.tokenId = tokenId;
    this.expiredAt = expiredAt;
  }

  getUserMessage(): string {
    return `The trading window for this NFT expired on ${this.expiredAt.toLocaleString()}. This NFT can no longer be traded on the marketplace.`;
  }
}

/**
 * Invalid order parameter errors
 * Requirement: 13.4 - Clear validation error messages
 */
export class InvalidOrderParametersError extends SeaportError {
  public readonly reason: string;

  constructor(reason: string, context?: ErrorContext) {
    super(
      `Invalid order parameters: ${reason}`,
      'INVALID_ORDER_PARAMETERS',
      true, // recoverable
      false, // not retryable
      context
    );
    this.reason = reason;
  }

  getUserMessage(): string {
    return `Unable to create order: ${this.reason}. Please check your input and try again.`;
  }
}

/**
 * Transaction failure errors
 * Requirement: 13.5 - Transaction error handling with retry
 */
export class TransactionFailedError extends SeaportError {
  public readonly operation: string;
  public readonly reason: string;
  public readonly txHash?: string;

  constructor(operation: string, reason: string, txHash?: string, context?: ErrorContext) {
    super(
      `${operation} failed: ${reason}${txHash ? ` (tx: ${txHash})` : ''}`,
      'TRANSACTION_FAILED',
      true, // recoverable
      true, // retryable
      context
    );
    this.operation = operation;
    this.reason = reason;
    this.txHash = txHash;
  }

  getUserMessage(): string {
    const baseMessage = `Transaction failed: ${this.reason}.`;
    const txLink = this.txHash 
      ? ` View transaction: https://testnet.snowtrace.io/tx/${this.txHash}`
      : '';
    return `${baseMessage}${txLink}`;
  }
}

/**
 * Approval required errors
 * Requirement: 13.1 - Clear approval requirement messages
 */
export class ApprovalRequiredError extends SeaportError {
  public readonly tokenType: 'NFT' | 'Token';
  public readonly address: Address;

  constructor(tokenType: 'NFT' | 'Token', address: string, context?: ErrorContext) {
    super(
      `${tokenType} approval required for ${address}`,
      'APPROVAL_REQUIRED',
      true, // recoverable
      false, // not retryable
      context
    );
    this.tokenType = tokenType;
    this.address = address as Address;
  }

  getUserMessage(): string {
    return `You need to approve the marketplace to transfer your ${this.tokenType}. Please approve the transaction to continue.`;
  }
}

/**
 * Order not found errors
 */
export class OrderNotFoundError extends SeaportError {
  public readonly orderHash: OrderHash;

  constructor(orderHash: OrderHash, context?: ErrorContext) {
    super(
      `Order not found: ${orderHash}`,
      'ORDER_NOT_FOUND',
      false, // not recoverable
      false, // not retryable
      context
    );
    this.orderHash = orderHash;
  }

  getUserMessage(): string {
    return 'The order you are looking for could not be found. It may have been cancelled or fulfilled.';
  }
}

/**
 * Order expired errors
 */
export class OrderExpiredError extends SeaportError {
  public readonly orderHash: OrderHash;

  constructor(orderHash: OrderHash, context?: ErrorContext) {
    super(
      `Order has expired: ${orderHash}`,
      'ORDER_EXPIRED',
      false, // not recoverable
      false, // not retryable
      context
    );
    this.orderHash = orderHash;
  }

  getUserMessage(): string {
    return 'This order has expired and can no longer be fulfilled.';
  }
}

/**
 * NFT ownership errors
 */
export class NotNFTOwnerError extends SeaportError {
  public readonly tokenId: string;
  public readonly address: Address;

  constructor(tokenId: string, address: Address, context?: ErrorContext) {
    super(
      `Address ${address} does not own NFT #${tokenId}`,
      'NOT_NFT_OWNER',
      false, // not recoverable
      false, // not retryable
      context
    );
    this.tokenId = tokenId;
    this.address = address;
  }

  getUserMessage(): string {
    return 'You do not own this NFT and cannot perform this action.';
  }
}

/**
 * Authorization errors
 */
export class UnauthorizedError extends SeaportError {
  public readonly action: string;

  constructor(action: string, context?: ErrorContext) {
    super(
      `Unauthorized to perform action: ${action}`,
      'UNAUTHORIZED',
      false, // not recoverable
      false, // not retryable
      context
    );
    this.action = action;
  }

  getUserMessage(): string {
    return `You are not authorized to ${this.action}.`;
  }
}

/**
 * Initialization errors
 */
export class InitializationError extends SeaportError {
  public readonly reason: string;

  constructor(reason: string, context?: ErrorContext) {
    super(
      `Seaport service initialization failed: ${reason}`,
      'INITIALIZATION_FAILED',
      true, // recoverable
      true, // retryable
      context
    );
    this.reason = reason;
  }

  getUserMessage(): string {
    return 'Failed to initialize marketplace service. Please refresh the page and try again.';
  }
}

/**
 * Network errors
 * Requirement: 13.4 - Retry mechanisms for network errors
 */
export class NetworkError extends SeaportError {
  public readonly reason: string;

  constructor(reason: string, context?: ErrorContext) {
    super(
      `Network error: ${reason}`,
      'NETWORK_ERROR',
      true, // recoverable
      true, // retryable
      context
    );
    this.reason = reason;
  }

  getUserMessage(): string {
    return 'Network connection issue. Please check your connection and try again.';
  }
}

// ============================================================================
// ERROR PARSING
// ============================================================================

/**
 * Parse Seaport-specific error messages
 * Requirement: 13.1, 13.2, 13.3, 13.4 - Parse and categorize errors
 */
export function parseSeaportError(error: any, context?: ErrorContext): ParsedError {
  // If it's already a SeaportError, extract info
  if (error instanceof SeaportError) {
    return {
      type: getErrorType(error),
      message: error.message,
      userMessage: error.getUserMessage(),
      recoverable: error.recoverable,
      retryable: error.retryable,
      context: error.context || context,
    };
  }

  const errorMessage = error?.message || error?.toString() || 'Unknown error';
  const errorString = errorMessage.toLowerCase();

  // User rejected transaction
  if (errorString.includes('user rejected') || 
      errorString.includes('user denied') ||
      errorString.includes('user cancelled')) {
    return {
      type: 'wallet',
      message: errorMessage,
      userMessage: 'Transaction was cancelled. Please try again when ready.',
      recoverable: true,
      retryable: true,
      context,
    };
  }

  // Insufficient funds
  if (errorString.includes('insufficient funds') || 
      errorString.includes('insufficient balance')) {
    return {
      type: 'balance',
      message: errorMessage,
      userMessage: 'Insufficient balance to complete this transaction. Please add more funds.',
      recoverable: true,
      retryable: false,
      context,
    };
  }

  // Gas estimation failed
  if (errorString.includes('gas') && 
      (errorString.includes('estimation') || errorString.includes('required'))) {
    return {
      type: 'transaction',
      message: errorMessage,
      userMessage: 'Unable to estimate gas for this transaction. The transaction may fail.',
      recoverable: true,
      retryable: true,
      context,
    };
  }

  // Order expired
  if (errorString.includes('order expired') || 
      errorString.includes('expired order')) {
    return {
      type: 'order',
      message: errorMessage,
      userMessage: 'This order has expired and can no longer be fulfilled.',
      recoverable: false,
      retryable: false,
      context,
    };
  }

  // Order already fulfilled
  if (errorString.includes('already fulfilled') || 
      errorString.includes('order filled')) {
    return {
      type: 'order',
      message: errorMessage,
      userMessage: 'This order has already been fulfilled by another user.',
      recoverable: false,
      retryable: false,
      context,
    };
  }

  // Invalid signature
  if (errorString.includes('invalid signature') || 
      errorString.includes('signature verification')) {
    return {
      type: 'order',
      message: errorMessage,
      userMessage: 'Invalid order signature. Please create a new order.',
      recoverable: false,
      retryable: false,
      context,
    };
  }

  // Approval needed
  if (errorString.includes('not approved') || 
      errorString.includes('approval') ||
      errorString.includes('allowance')) {
    return {
      type: 'approval',
      message: errorMessage,
      userMessage: 'Token approval required. Please approve the marketplace to continue.',
      recoverable: true,
      retryable: false,
      context,
    };
  }

  // Network errors
  if (errorString.includes('network') || 
      errorString.includes('timeout') ||
      errorString.includes('connection') ||
      errorString.includes('fetch failed')) {
    return {
      type: 'network',
      message: errorMessage,
      userMessage: 'Network connection issue. Please check your connection and try again.',
      recoverable: true,
      retryable: true,
      context,
    };
  }

  // RPC errors
  if (errorString.includes('rpc') || 
      errorString.includes('provider')) {
    return {
      type: 'network',
      message: errorMessage,
      userMessage: 'Blockchain connection issue. Please try again in a moment.',
      recoverable: true,
      retryable: true,
      context,
    };
  }

  // Nonce errors
  if (errorString.includes('nonce')) {
    return {
      type: 'transaction',
      message: errorMessage,
      userMessage: 'Transaction nonce issue. Please refresh the page and try again.',
      recoverable: true,
      retryable: true,
      context,
    };
  }

  // Trading window errors
  if (errorString.includes('trading window') || 
      errorString.includes('window expired')) {
    return {
      type: 'trading_window',
      message: errorMessage,
      userMessage: 'The trading window for this NFT has expired.',
      recoverable: false,
      retryable: false,
      context,
    };
  }

  // Generic transaction failure
  if (errorString.includes('transaction failed') || 
      errorString.includes('reverted')) {
    return {
      type: 'transaction',
      message: errorMessage,
      userMessage: 'Transaction failed. Please try again or contact support if the issue persists.',
      recoverable: true,
      retryable: true,
      context,
    };
  }

  // Unknown error
  return {
    type: 'unknown',
    message: errorMessage,
    userMessage: 'An unexpected error occurred. Please try again or contact support.',
    recoverable: true,
    retryable: true,
    context,
  };
}

/**
 * Get error type from SeaportError instance
 */
function getErrorType(error: SeaportError): ParsedError['type'] {
  if (error instanceof WalletNotConnectedError) return 'wallet';
  if (error instanceof InsufficientBalanceError) return 'balance';
  if (error instanceof TradingWindowExpiredError) return 'trading_window';
  if (error instanceof InvalidOrderParametersError) return 'order';
  if (error instanceof TransactionFailedError) return 'transaction';
  if (error instanceof ApprovalRequiredError) return 'approval';
  if (error instanceof NetworkError) return 'network';
  if (error instanceof OrderNotFoundError) return 'order';
  if (error instanceof OrderExpiredError) return 'order';
  return 'unknown';
}

// ============================================================================
// ERROR HANDLING WRAPPER
// ============================================================================

/**
 * Wrapper for consistent error handling across Seaport operations
 * Requirement: 13.4 - Retry mechanisms for network errors (max 3 attempts)
 * Requirement: 13.5 - Consistent error handling and logging
 */
export async function handleSeaportOperation<T>(
  operation: () => Promise<T>,
  operationName: string,
  context?: ErrorContext,
  maxRetries: number = 3,
  notifyUser: boolean = true
): Promise<T> {
  let lastError: any;
  let attempt = 0;

  while (attempt < maxRetries) {
    attempt++;

    try {
      // Log operation start
      if (attempt > 1) {
        logWarning(
          `Retrying ${operationName} (attempt ${attempt}/${maxRetries})`,
          'SeaportService',
          context
        );

        // Notify user about retry attempt (only if enabled)
        if (notifyUser && typeof window !== 'undefined') {
          // Dynamically import to avoid circular dependency
          import('./seaport-notification-service').then(({ notifyRetryAttempt }) => {
            notifyRetryAttempt(operationName, attempt, maxRetries);
          });
        }
      }

      // Execute operation
      const result = await operation();
      
      // Log success if it was a retry
      if (attempt > 1) {
        logWarning(
          `${operationName} succeeded on attempt ${attempt}`,
          'SeaportService',
          context
        );
      }

      return result;

    } catch (error: any) {
      lastError = error;

      // Parse the error
      const parsedError = parseSeaportError(error, context);

      // Log the error
      logError(
        error,
        'SeaportService',
        {
          ...context,
          operation: operationName,
          attempt,
          maxRetries,
          errorType: parsedError.type,
          retryable: parsedError.retryable,
        }
      );

      // If error is not retryable, throw immediately
      if (!parsedError.retryable) {
        const enhancedError = enhanceError(error, operationName, context);
        
        // Notify user about non-retryable error (only if enabled and last attempt)
        if (notifyUser && typeof window !== 'undefined') {
          import('./seaport-notification-service').then(({ notifySeaportError }) => {
            notifySeaportError(enhancedError, context);
          });
        }
        
        throw enhancedError;
      }

      // If this was the last attempt, throw
      if (attempt >= maxRetries) {
        const enhancedError = enhanceError(error, operationName, context);
        
        // Notify user about max retries exceeded (only if enabled)
        if (notifyUser && typeof window !== 'undefined') {
          import('./seaport-notification-service').then(({ notifyMaxRetriesExceeded }) => {
            notifyMaxRetriesExceeded(operationName);
          });
        }
        
        throw enhancedError;
      }

      // Wait before retrying (exponential backoff)
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  // Should never reach here, but TypeScript needs it
  throw enhanceError(lastError, operationName, context);
}

/**
 * Enhance error with additional context
 */
function enhanceError(error: any, operationName: string, context?: ErrorContext): Error {
  // If it's already a SeaportError, return as-is
  if (error instanceof SeaportError) {
    return error;
  }

  // Parse the error to get user-friendly message
  const parsedError = parseSeaportError(error, context);

  // Create appropriate error type based on parsed error
  switch (parsedError.type) {
    case 'wallet':
      return new WalletNotConnectedError(context);
    
    case 'balance':
      return new InsufficientBalanceError('Unknown', 'Unknown', 'tokens', context);
    
    case 'trading_window':
      return new TradingWindowExpiredError('Unknown', new Date(), context);
    
    case 'order':
      return new InvalidOrderParametersError(parsedError.message, context);
    
    case 'approval':
      return new ApprovalRequiredError('Token', 'Unknown', context);
    
    case 'network':
      return new NetworkError(parsedError.message, context);
    
    case 'transaction':
      return new TransactionFailedError(operationName, parsedError.message, undefined, context);
    
    default:
      return new TransactionFailedError(operationName, error.message || 'Unknown error', undefined, context);
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: any): boolean {
  if (error instanceof SeaportError) {
    return error.retryable;
  }
  
  const parsed = parseSeaportError(error);
  return parsed.retryable;
}

/**
 * Check if an error is recoverable
 */
export function isRecoverableError(error: any): boolean {
  if (error instanceof SeaportError) {
    return error.recoverable;
  }
  
  const parsed = parseSeaportError(error);
  return parsed.recoverable;
}

/**
 * Get user-friendly error message
 */
export function getUserErrorMessage(error: any): string {
  if (error instanceof SeaportError) {
    return error.getUserMessage();
  }
  
  const parsed = parseSeaportError(error);
  return parsed.userMessage;
}

/**
 * Format error for display
 */
export function formatErrorForDisplay(error: any, includeDetails: boolean = false): string {
  const userMessage = getUserErrorMessage(error);
  
  if (!includeDetails) {
    return userMessage;
  }

  const parsed = parseSeaportError(error);
  const details = [
    userMessage,
    '',
    'Technical details:',
    `Type: ${parsed.type}`,
    `Message: ${parsed.message}`,
  ];

  if (parsed.context?.txHash) {
    details.push(`Transaction: https://testnet.snowtrace.io/tx/${parsed.context.txHash}`);
  }

  return details.join('\n');
}
