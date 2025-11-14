/**
 * WebSocket Error Tests
 * Tests for WebSocket error classes and categorization
 */

import { describe, it, expect } from 'vitest';
import {
  WebSocketError,
  WebSocketErrorCode,
  createWebSocketError,
  ERROR_MESSAGES,
} from '../websocket-errors';

describe('WebSocketError', () => {
  it('should create error with correct properties', () => {
    const error = new WebSocketError(
      WebSocketErrorCode.CONNECTION_FAILED,
      'Connection failed',
      true,
      { detail: 'test' }
    );

    expect(error.code).toBe(WebSocketErrorCode.CONNECTION_FAILED);
    expect(error.message).toBe('Connection failed');
    expect(error.recoverable).toBe(true);
    expect(error.details).toEqual({ detail: 'test' });
    expect(error.name).toBe('WebSocketError');
  });

  it('should provide user-friendly message', () => {
    const error = new WebSocketError(
      WebSocketErrorCode.CONNECTION_TIMEOUT,
      'Timeout',
      true
    );

    const userMessage = error.getUserMessage();
    expect(userMessage).toBeTruthy();
    expect(userMessage.length).toBeGreaterThan(0);
  });

  it('should provide suggested action', () => {
    const error = new WebSocketError(
      WebSocketErrorCode.NETWORK_ERROR,
      'Network error',
      true
    );

    const action = error.getSuggestedAction();
    expect(action).toBeTruthy();
    expect(action?.length).toBeGreaterThan(0);
  });

  it('should correctly identify recoverable errors', () => {
    const recoverableError = new WebSocketError(
      WebSocketErrorCode.CONNECTION_TIMEOUT,
      'Timeout',
      true
    );
    expect(recoverableError.isRecoverable()).toBe(true);

    const nonRecoverableError = new WebSocketError(
      WebSocketErrorCode.INVALID_URL,
      'Invalid URL',
      false
    );
    expect(nonRecoverableError.isRecoverable()).toBe(false);
  });

  it('should provide detailed info', () => {
    const error = new WebSocketError(
      WebSocketErrorCode.SUBSCRIPTION_FAILED,
      'Subscription failed',
      true,
      { eventName: 'test' }
    );

    const info = error.getDetailedInfo();
    expect(info.code).toBe(WebSocketErrorCode.SUBSCRIPTION_FAILED);
    expect(info.message).toBe('Subscription failed');
    expect(info.recoverable).toBe(true);
    expect(info.userMessage).toBeTruthy();
    expect(info.suggestedAction).toBeTruthy();
    expect(info.details).toEqual({ eventName: 'test' });
  });
});

describe('createWebSocketError', () => {
  it('should return WebSocketError as-is', () => {
    const originalError = new WebSocketError(
      WebSocketErrorCode.CONNECTION_FAILED,
      'Test',
      true
    );

    const result = createWebSocketError(originalError);
    expect(result).toBe(originalError);
  });

  it('should categorize connection reset errors', () => {
    const error = new Error('ECONNRESET: connection reset by peer');
    const wsError = createWebSocketError(error);

    expect(wsError.code).toBe(WebSocketErrorCode.CONNECTION_CLOSED);
    expect(wsError.recoverable).toBe(true);
  });

  it('should categorize timeout errors', () => {
    const error = new Error('ETIMEDOUT: connection timed out');
    const wsError = createWebSocketError(error);

    expect(wsError.code).toBe(WebSocketErrorCode.CONNECTION_TIMEOUT);
    expect(wsError.recoverable).toBe(true);
  });

  it('should categorize connection refused errors', () => {
    const error = new Error('ECONNREFUSED: connection refused');
    const wsError = createWebSocketError(error);

    expect(wsError.code).toBe(WebSocketErrorCode.CONNECTION_FAILED);
    expect(wsError.recoverable).toBe(true);
  });

  it('should categorize invalid URL errors', () => {
    const error = new Error('Invalid WebSocket URL');
    const wsError = createWebSocketError(error);

    expect(wsError.code).toBe(WebSocketErrorCode.INVALID_URL);
    expect(wsError.recoverable).toBe(false);
  });

  it('should categorize authentication errors', () => {
    const error = new Error('Unauthorized: authentication failed');
    const wsError = createWebSocketError(error);

    expect(wsError.code).toBe(WebSocketErrorCode.AUTHENTICATION_FAILED);
    expect(wsError.recoverable).toBe(false);
  });

  it('should categorize network errors', () => {
    const error = new Error('Network error: DNS lookup failed');
    const wsError = createWebSocketError(error);

    expect(wsError.code).toBe(WebSocketErrorCode.NETWORK_ERROR);
    expect(wsError.recoverable).toBe(true);
  });

  it('should categorize subscription errors', () => {
    const error = new Error('Failed to subscribe to event');
    const wsError = createWebSocketError(error);

    expect(wsError.code).toBe(WebSocketErrorCode.SUBSCRIPTION_FAILED);
    expect(wsError.recoverable).toBe(true);
  });

  it('should default to unknown error', () => {
    const error = new Error('Some random error');
    const wsError = createWebSocketError(error);

    expect(wsError.code).toBe(WebSocketErrorCode.UNKNOWN_ERROR);
    expect(wsError.recoverable).toBe(true);
  });

  it('should use custom default code', () => {
    const error = new Error('Some error');
    const wsError = createWebSocketError(error, WebSocketErrorCode.NETWORK_ERROR);

    expect(wsError.code).toBe(WebSocketErrorCode.NETWORK_ERROR);
  });
});

describe('ERROR_MESSAGES', () => {
  it('should have messages for all error codes', () => {
    const errorCodes = Object.values(WebSocketErrorCode);
    
    errorCodes.forEach(code => {
      expect(ERROR_MESSAGES[code]).toBeTruthy();
      expect(ERROR_MESSAGES[code].length).toBeGreaterThan(0);
    });
  });
});
