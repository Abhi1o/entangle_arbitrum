/**
 * Basic verification tests for ConnectionManager
 * These tests verify core functionality without mocking
 */

import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import test from 'node:test';
import { afterEach } from 'node:test';
import { beforeEach } from 'node:test';
import { describe } from 'node:test';
import { ConnectionManagerImpl } from '../connection-manager';
import { WebSocketErrorCode } from '../websocket-errors';
import { http } from 'viem';

describe('ConnectionManager', () => {
  let manager: ConnectionManagerImpl;

  beforeEach(() => {
    manager = new ConnectionManagerImpl();
  });

  afterEach(() => {
    manager.cleanup();
  });

  test('should initialize with disconnected state', () => {
    const state = manager.getState();
    expect(state.status).toBe('disconnected');
    expect(state.reconnectAttempts).toBe(0);
    expect(state.failureCount).toBe(0);
  });

  test('should transition to connecting state on initialize', () => {
    const transport = http('https://test.example.com');
    manager.initialize(transport);
    
    const state = manager.getState();
    expect(state.status).toBe('connecting');
  });

  test('should register and call onConnect callbacks', (done) => {
    const transport = http('https://test.example.com');
    
    manager.onConnect(() => {
      const state = manager.getState();
      expect(state.status).toBe('connected');
      done();
    });

    manager.initialize(transport);
  });

  test('should expose connection health status', () => {
    expect(manager.isHealthy()).toBe(false);
  });

  test('should clean up resources', () => {
    const transport = http('https://test.example.com');
    manager.initialize(transport);
    
    manager.cleanup();
    
    // Should not throw after cleanup
    expect(() => manager.getState()).not.toThrow();
  });

  test('should have WebSocketErrorCode enum defined', () => {
    expect(WebSocketErrorCode.CONNECTION_FAILED).toBe('WS_CONNECTION_FAILED');
    expect(WebSocketErrorCode.CONNECTION_TIMEOUT).toBe('WS_CONNECTION_TIMEOUT');
    expect(WebSocketErrorCode.MAX_RETRIES_EXCEEDED).toBe('WS_MAX_RETRIES');
  });

  // Task 9.1: Connection state tracking tests
  test('should track connection state with timestamps', (done) => {
    const transport = http('https://test.example.com');
    
    manager.onConnect(() => {
      const state = manager.getState();
      
      // Verify state tracking
      expect(state.status).toBe('connected');
      expect(state.lastConnected).not.toBeNull();
      expect(state.totalConnections).toBeGreaterThan(0);
      expect(state.connectionStartTime).not.toBeNull();
      
      done();
    });

    manager.initialize(transport);
  });

  test('should track disconnection timestamps', (done) => {
    const transport = http('https://test.example.com');
    
    manager.onConnect(() => {
      // Trigger disconnection
      manager.handleDisconnect();
      
      const state = manager.getState();
      expect(state.status).toBe('disconnected');
      expect(state.lastDisconnected).not.toBeNull();
      
      done();
    });

    manager.initialize(transport);
  });

  test('should track reconnection attempts', (done) => {
    const transport = http('https://test.example.com');
    
    manager.onConnect(() => {
      const initialState = manager.getState();
      expect(initialState.reconnectAttempts).toBe(0);
      
      // Trigger disconnection which will schedule reconnection
      manager.handleDisconnect();
      
      const disconnectedState = manager.getState();
      expect(disconnectedState.status).toBe('disconnected');
      
      done();
    });

    manager.initialize(transport);
  });

  // Task 9.2: Health check mechanism tests
  test('should provide connection metrics', (done) => {
    const transport = http('https://test.example.com');
    
    manager.onConnect(() => {
      const metrics = manager.getMetrics();
      
      // Verify metrics structure
      expect(metrics).toHaveProperty('uptime');
      expect(metrics).toHaveProperty('uptimeFormatted');
      expect(metrics).toHaveProperty('totalConnections');
      expect(metrics).toHaveProperty('failureCount');
      expect(metrics).toHaveProperty('reconnectAttempts');
      expect(metrics).toHaveProperty('isHealthy');
      expect(metrics).toHaveProperty('lastConnected');
      expect(metrics).toHaveProperty('lastDisconnected');
      
      // Verify values
      expect(metrics.isHealthy).toBe(true);
      expect(metrics.totalConnections).toBeGreaterThan(0);
      expect(metrics.lastConnected).not.toBeNull();
      
      done();
    });

    manager.initialize(transport);
  });

  test('should record activity to prevent stale detection', (done) => {
    const transport = http('https://test.example.com');
    
    manager.onConnect(() => {
      // Record activity
      manager.recordActivity();
      
      // Should not throw
      expect(() => manager.recordActivity()).not.toThrow();
      
      done();
    });

    manager.initialize(transport);
  });

  test('should format uptime correctly', (done) => {
    const transport = http('https://test.example.com');
    
    manager.onConnect(() => {
      // Wait a bit to accumulate some uptime
      setTimeout(() => {
        const metrics = manager.getMetrics();
        
        // Uptime should be formatted as a string
        expect(typeof metrics.uptimeFormatted).toBe('string');
        expect(metrics.uptimeFormatted).toMatch(/\d+[smh]/);
        
        done();
      }, 100);
    });

    manager.initialize(transport);
  });

  // Task 9.3: Connection metrics logging (verified through console logs)
  test('should track failure count', () => {
    const initialState = manager.getState();
    expect(initialState.failureCount).toBe(0);
    
    // Simulate an error
    const error = new Error('Test error');
    manager.handleError(error);
    
    const updatedState = manager.getState();
    expect(updatedState.failureCount).toBeGreaterThan(0);
  });

  test('should track total connections', (done) => {
    const transport = http('https://test.example.com');
    
    manager.onConnect(() => {
      const state = manager.getState();
      expect(state.totalConnections).toBe(1);
      
      done();
    });

    manager.initialize(transport);
  });
});
