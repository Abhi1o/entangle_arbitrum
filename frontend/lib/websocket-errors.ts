/**
 * WebSocket Error Classes
 * Provides error categorization and user-friendly messages for WebSocket errors
 * Requirements: 6.1, 6.2, 6.3, 6.5
 */

/**
 * WebSocket error codes for categorization
 */
export enum WebSocketErrorCode {
  CONNECTION_FAILED = 'WS_CONNECTION_FAILED',
  CONNECTION_TIMEOUT = 'WS_CONNECTION_TIMEOUT',
  CONNECTION_CLOSED = 'WS_CONNECTION_CLOSED',
  INVALID_URL = 'WS_INVALID_URL',
  AUTHENTICATION_FAILED = 'WS_AUTH_FAILED',
  MAX_RETRIES_EXCEEDED = 'WS_MAX_RETRIES',
  SUBSCRIPTION_FAILED = 'WS_SUBSCRIPTION_FAILED',
  NETWORK_ERROR = 'WS_NETWORK_ERROR',
  UNKNOWN_ERROR = 'WS_UNKNOWN_ERROR',
}

/**
 * WebSocket error class with categorization and user-friendly messages
 */
export class WebSocketError extends Error {
  code: WebSocketErrorCode;
  recoverable: boolean;
  details?: any;

  constructor(
    code: WebSocketErrorCode,
    message: string,
    recoverable: boolean = true,
    details?: any
  ) {
    super(message);
    this.name = 'WebSocketError';
    this.code = code;
    this.recoverable = recoverable;
    this.details = details;

    // Maintain proper stack trace for where error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, WebSocketError);
    }
  }

  /**
   * Get user-friendly error message
   * Requirements: 6.5
   */
  getUserMessage(): string {
    switch (this.code) {
      case WebSocketErrorCode.CONNECTION_FAILED:
        return 'Unable to establish WebSocket connection. The application will use HTTP polling instead.';
      
      case WebSocketErrorCode.CONNECTION_TIMEOUT:
        return 'WebSocket connection timed out. Attempting to reconnect...';
      
      case WebSocketErrorCode.CONNECTION_CLOSED:
        return 'WebSocket connection was closed. Reconnecting...';
      
      case WebSocketErrorCode.INVALID_URL:
        return 'Invalid WebSocket URL configuration. Please check your settings.';
      
      case WebSocketErrorCode.AUTHENTICATION_FAILED:
        return 'WebSocket authentication failed. Please check your credentials.';
      
      case WebSocketErrorCode.MAX_RETRIES_EXCEEDED:
        return 'Maximum reconnection attempts reached. Switching to HTTP polling.';
      
      case WebSocketErrorCode.SUBSCRIPTION_FAILED:
        return 'Failed to subscribe to events. Retrying...';
      
      case WebSocketErrorCode.NETWORK_ERROR:
        return 'Network error occurred. Please check your internet connection.';
      
      case WebSocketErrorCode.UNKNOWN_ERROR:
      default:
        return 'An unexpected error occurred with the WebSocket connection.';
    }
  }

  /**
   * Get suggested action for user
   * Requirements: 6.5
   */
  getSuggestedAction(): string | null {
    switch (this.code) {
      case WebSocketErrorCode.CONNECTION_FAILED:
      case WebSocketErrorCode.MAX_RETRIES_EXCEEDED:
        return 'The application will continue to work using HTTP polling. Real-time updates may be slightly delayed.';
      
      case WebSocketErrorCode.CONNECTION_TIMEOUT:
      case WebSocketErrorCode.CONNECTION_CLOSED:
        return 'The connection will be automatically restored. No action needed.';
      
      case WebSocketErrorCode.INVALID_URL:
        return 'Please contact support or check your environment configuration.';
      
      case WebSocketErrorCode.AUTHENTICATION_FAILED:
        return 'Please verify your API credentials and try again.';
      
      case WebSocketErrorCode.SUBSCRIPTION_FAILED:
        return 'Event subscriptions will be retried automatically.';
      
      case WebSocketErrorCode.NETWORK_ERROR:
        return 'Please check your internet connection and refresh the page if the issue persists.';
      
      case WebSocketErrorCode.UNKNOWN_ERROR:
      default:
        return 'If the problem persists, please refresh the page or contact support.';
    }
  }

  /**
   * Check if error is recoverable
   * Requirements: 6.2, 6.3
   */
  isRecoverable(): boolean {
    return this.recoverable;
  }

  /**
   * Get detailed error information for logging
   */
  getDetailedInfo(): {
    code: WebSocketErrorCode;
    message: string;
    recoverable: boolean;
    userMessage: string;
    suggestedAction: string | null;
    details?: any;
  } {
    return {
      code: this.code,
      message: this.message,
      recoverable: this.recoverable,
      userMessage: this.getUserMessage(),
      suggestedAction: this.getSuggestedAction(),
      details: this.details,
    };
  }
}

/**
 * Error message mapping for common error scenarios
 * Requirements: 6.5
 */
export const ERROR_MESSAGES: Record<WebSocketErrorCode, string> = {
  [WebSocketErrorCode.CONNECTION_FAILED]: 'Failed to establish WebSocket connection',
  [WebSocketErrorCode.CONNECTION_TIMEOUT]: 'WebSocket connection timed out',
  [WebSocketErrorCode.CONNECTION_CLOSED]: 'WebSocket connection was closed',
  [WebSocketErrorCode.INVALID_URL]: 'Invalid WebSocket URL',
  [WebSocketErrorCode.AUTHENTICATION_FAILED]: 'WebSocket authentication failed',
  [WebSocketErrorCode.MAX_RETRIES_EXCEEDED]: 'Maximum reconnection attempts exceeded',
  [WebSocketErrorCode.SUBSCRIPTION_FAILED]: 'Failed to subscribe to event',
  [WebSocketErrorCode.NETWORK_ERROR]: 'Network error occurred',
  [WebSocketErrorCode.UNKNOWN_ERROR]: 'Unknown WebSocket error',
};

/**
 * Create a WebSocket error from a generic error
 * Requirements: 6.1, 6.2, 6.3
 */
export function createWebSocketError(
  error: any,
  defaultCode: WebSocketErrorCode = WebSocketErrorCode.UNKNOWN_ERROR
): WebSocketError {
  // If already a WebSocketError, return it
  if (error instanceof WebSocketError) {
    return error;
  }

  const errorMessage = error?.message?.toLowerCase() || '';
  const errorString = JSON.stringify(error).toLowerCase();

  // Categorize based on error message
  if (
    errorMessage.includes('econnreset') ||
    errorMessage.includes('connection reset') ||
    errorMessage.includes('socket hang up')
  ) {
    return new WebSocketError(
      WebSocketErrorCode.CONNECTION_CLOSED,
      'Connection was reset',
      true,
      error
    );
  }

  if (
    errorMessage.includes('etimedout') ||
    errorMessage.includes('timeout') ||
    errorMessage.includes('timed out')
  ) {
    return new WebSocketError(
      WebSocketErrorCode.CONNECTION_TIMEOUT,
      'Connection timed out',
      true,
      error
    );
  }

  if (
    errorMessage.includes('econnrefused') ||
    errorMessage.includes('connection refused')
  ) {
    return new WebSocketError(
      WebSocketErrorCode.CONNECTION_FAILED,
      'Connection refused',
      true,
      error
    );
  }

  if (
    errorMessage.includes('invalid') &&
    (errorMessage.includes('url') || errorMessage.includes('uri'))
  ) {
    return new WebSocketError(
      WebSocketErrorCode.INVALID_URL,
      'Invalid WebSocket URL',
      false,
      error
    );
  }

  if (
    errorMessage.includes('auth') ||
    errorMessage.includes('unauthorized') ||
    errorMessage.includes('forbidden')
  ) {
    return new WebSocketError(
      WebSocketErrorCode.AUTHENTICATION_FAILED,
      'Authentication failed',
      false,
      error
    );
  }

  if (
    errorMessage.includes('network') ||
    errorMessage.includes('dns') ||
    errorMessage.includes('enotfound')
  ) {
    return new WebSocketError(
      WebSocketErrorCode.NETWORK_ERROR,
      'Network error',
      true,
      error
    );
  }

  if (
    errorMessage.includes('subscription') ||
    errorMessage.includes('subscribe')
  ) {
    return new WebSocketError(
      WebSocketErrorCode.SUBSCRIPTION_FAILED,
      'Subscription failed',
      true,
      error
    );
  }

  // Default to unknown error
  return new WebSocketError(
    defaultCode,
    error?.message || 'Unknown error',
    true,
    error
  );
}
