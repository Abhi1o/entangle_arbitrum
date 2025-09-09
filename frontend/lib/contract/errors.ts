import type { ErrorContext } from './types';

/**
 * Base error class for all contract-related errors
 */
export abstract class ContractError extends Error {
  public readonly code: string;
  public readonly context: ErrorContext;
  public readonly timestamp: Date;

  constructor(
    message: string,
    code: string,
    context: ErrorContext,
    cause?: Error
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.context = context;
    this.timestamp = new Date();
    
    if (cause) {
      this.cause = cause;
    }

    // Maintain proper stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Convert error to JSON for logging
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      context: this.context,
      timestamp: this.timestamp.toISOString(),
      stack: this.stack,
      cause: this.cause
    };
  }
}

/**
 * Para wallet specific errors
 */
export class ParaWalletError extends ContractError {
  constructor(message: string, context: ErrorContext, cause?: Error) {
    super(message, 'PARA_WALLET_ERROR', context, cause);
  }
}

/**
 * Transaction specific errors
 */
export class TransactionError extends ContractError {
  public readonly transactionHash?: string;

  constructor(
    message: string,
    context: ErrorContext,
    transactionHash?: string,
    cause?: Error
  ) {
    super(message, 'TRANSACTION_ERROR', context, cause);
    this.transactionHash = transactionHash;
  }
}

/**
 * Network specific errors
 */
export class NetworkError extends ContractError {
  constructor(message: string, context: ErrorContext, cause?: Error) {
    super(message, 'NETWORK_ERROR', context, cause);
  }
}

/**
 * Validation specific errors
 */
export class ValidationError extends ContractError {
  constructor(message: string, context: ErrorContext, cause?: Error) {
    super(message, 'VALIDATION_ERROR', context, cause);
  }
}

/**
 * Configuration specific errors
 */
export class ConfigurationError extends ContractError {
  constructor(message: string, context: ErrorContext, cause?: Error) {
    super(message, 'CONFIGURATION_ERROR', context, cause);
  }
}

/**
 * Error factory for creating appropriate error types
 */
export class ErrorFactory {
  /**
   * Create error based on error type and context
   */
  static create(
    type: 'PARA_WALLET' | 'TRANSACTION' | 'NETWORK' | 'VALIDATION' | 'CONFIGURATION',
    message: string,
    context: ErrorContext,
    cause?: Error,
    transactionHash?: string
  ): ContractError {
    switch (type) {
      case 'PARA_WALLET':
        return new ParaWalletError(message, context, cause);
      case 'TRANSACTION':
        return new TransactionError(message, context, transactionHash, cause);
      case 'NETWORK':
        return new NetworkError(message, context, cause);
      case 'VALIDATION':
        return new ValidationError(message, context, cause);
      case 'CONFIGURATION':
        return new ConfigurationError(message, context, cause);
      default:
        return new ParaWalletError(message, context, cause);
    }
  }

  /**
   * Create user-friendly error message
   */
  static getUserFriendlyMessage(error: Error): string {
    if (error.message?.includes('timeout')) {
      return 'Transaction timed out. Please try again.';
    }
    if (error.message?.includes('rejected')) {
      return 'Transaction was rejected. Please try again.';
    }
    if (error.message?.includes('insufficient funds')) {
      return 'Insufficient funds for transaction.';
    }
    if (error.message?.includes('gas')) {
      return 'Transaction failed due to gas estimation issues.';
    }
    if (error.message?.includes('network')) {
      return 'Network connection error. Please check your internet connection.';
    }
    if (error.message?.includes('wallet')) {
      return 'Wallet connection error. Please reconnect your wallet.';
    }
    return error.message || 'An unexpected error occurred. Please try again.';
  }
}

/**
 * Error logger for debugging and monitoring
 */
export class ErrorLogger {
  private static instance: ErrorLogger;
  private errors: ContractError[] = [];

  static getInstance(): ErrorLogger {
    if (!ErrorLogger.instance) {
      ErrorLogger.instance = new ErrorLogger();
    }
    return ErrorLogger.instance;
  }

  /**
   * Log an error
   */
  log(error: ContractError): void {
    this.errors.push(error);
    console.error('Contract Error:', error.toJSON());
  }

  /**
   * Get recent errors
   */
  getRecentErrors(count: number = 10): ContractError[] {
    return this.errors.slice(-count);
  }

  /**
   * Clear error history
   */
  clear(): void {
    this.errors = [];
  }
}
