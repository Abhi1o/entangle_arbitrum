/**
 * WebSocket Error Notifier
 * Displays user-friendly error messages via toast notifications
 * Requirements: 6.5
 */

import { toast } from '@/components/ui/use-toast';
import { WebSocketError, WebSocketErrorCode } from './websocket-errors';

/**
 * Display WebSocket error to user via toast notification
 * Requirements: 6.5
 */
export function notifyWebSocketError(error: WebSocketError): void {
  const userMessage = error.getUserMessage();
  const suggestedAction = error.getSuggestedAction();

  // Determine toast variant based on error severity
  const variant = getToastVariant(error.code);

  // Show toast notification
  toast({
    title: getErrorTitle(error.code),
    description: suggestedAction 
      ? `${userMessage} ${suggestedAction}`
      : userMessage,
    variant,
    duration: getToastDuration(error.code),
  });

  // Log detailed error for debugging
  console.error('WebSocket error notified to user:', {
    code: error.code,
    message: error.message,
    userMessage,
    suggestedAction,
  });
}

/**
 * Get toast variant based on error code
 */
function getToastVariant(code: WebSocketErrorCode): 'default' | 'destructive' {
  // Non-recoverable errors are destructive
  const destructiveErrors = [
    WebSocketErrorCode.INVALID_URL,
    WebSocketErrorCode.AUTHENTICATION_FAILED,
    WebSocketErrorCode.MAX_RETRIES_EXCEEDED,
  ];

  return destructiveErrors.includes(code) ? 'destructive' : 'default';
}

/**
 * Get error title based on error code
 * Requirements: 6.5
 */
function getErrorTitle(code: WebSocketErrorCode): string {
  switch (code) {
    case WebSocketErrorCode.CONNECTION_FAILED:
      return 'Connection Failed';
    
    case WebSocketErrorCode.CONNECTION_TIMEOUT:
      return 'Connection Timeout';
    
    case WebSocketErrorCode.CONNECTION_CLOSED:
      return 'Connection Closed';
    
    case WebSocketErrorCode.INVALID_URL:
      return 'Configuration Error';
    
    case WebSocketErrorCode.AUTHENTICATION_FAILED:
      return 'Authentication Failed';
    
    case WebSocketErrorCode.MAX_RETRIES_EXCEEDED:
      return 'Connection Unavailable';
    
    case WebSocketErrorCode.SUBSCRIPTION_FAILED:
      return 'Subscription Error';
    
    case WebSocketErrorCode.NETWORK_ERROR:
      return 'Network Error';
    
    case WebSocketErrorCode.UNKNOWN_ERROR:
    default:
      return 'Connection Error';
  }
}

/**
 * Get toast duration based on error severity
 */
function getToastDuration(code: WebSocketErrorCode): number {
  // Critical errors stay longer
  const criticalErrors = [
    WebSocketErrorCode.INVALID_URL,
    WebSocketErrorCode.AUTHENTICATION_FAILED,
    WebSocketErrorCode.MAX_RETRIES_EXCEEDED,
  ];

  // Transient errors can be dismissed quickly
  const transientErrors = [
    WebSocketErrorCode.CONNECTION_TIMEOUT,
    WebSocketErrorCode.CONNECTION_CLOSED,
  ];

  if (criticalErrors.includes(code)) {
    return 10000; // 10 seconds
  } else if (transientErrors.includes(code)) {
    return 3000; // 3 seconds
  } else {
    return 5000; // 5 seconds (default)
  }
}

/**
 * Notify user about HTTP fallback activation
 * Requirements: 6.5
 */
export function notifyHTTPFallbackActivated(): void {
  toast({
    title: 'Using HTTP Polling',
    description: 'Real-time updates are temporarily using HTTP polling. Updates may be slightly delayed.',
    variant: 'default',
    duration: 5000,
  });
}

/**
 * Notify user about WebSocket restoration
 * Requirements: 6.5
 */
export function notifyWebSocketRestored(): void {
  toast({
    title: 'Connection Restored',
    description: 'Real-time updates have been restored.',
    variant: 'default',
    duration: 3000,
  });
}

/**
 * Notify user about reconnection attempt
 * Requirements: 6.5
 */
export function notifyReconnecting(attempt: number, maxAttempts: number): void {
  // Only show notification for first few attempts to avoid spam
  if (attempt <= 3) {
    toast({
      title: 'Reconnecting...',
      description: `Attempting to restore connection (${attempt}/${maxAttempts})`,
      variant: 'default',
      duration: 2000,
    });
  }
}

/**
 * Batch notify multiple errors (avoid spam)
 */
const errorNotificationQueue = new Map<WebSocketErrorCode, number>();
const NOTIFICATION_THROTTLE_MS = 5000; // Don't show same error more than once per 5 seconds

export function notifyWebSocketErrorThrottled(error: WebSocketError): void {
  const now = Date.now();
  const lastNotified = errorNotificationQueue.get(error.code) || 0;

  // Check if we've recently notified about this error type
  if (now - lastNotified < NOTIFICATION_THROTTLE_MS) {
    console.log('Throttling notification for error:', error.code);
    return;
  }

  // Update last notification time
  errorNotificationQueue.set(error.code, now);

  // Show notification
  notifyWebSocketError(error);
}
