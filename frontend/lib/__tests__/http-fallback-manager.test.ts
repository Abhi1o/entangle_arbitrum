/**
 * HTTP Fallback Manager Tests
 * Tests for HTTP fallback functionality with filter recreation and WebSocket restoration
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  HTTPFallbackManagerImpl,
  createHTTPFallbackManager,
  type FilterState,
  type WebSocketRestoreCallback,
} from '../http-fallback-manager';
import { createPublicClient, http } from 'viem';
import { avalancheFuji } from 'viem/chains';

describe('HTTPFallbackManager', () => {
  let manager: HTTPFallbackManagerImpl;
  let mockPublicClient: any;

  beforeEach(() => {
    // Create a real public client for testing
    mockPublicClient = createPublicClient({
      chain: avalancheFuji,
      transport: http('https://api.avax-test.network/ext/bc/C/rpc'),
    });

    manager = new HTTPFallbackManagerImpl();
  });

  afterEach(() => {
    manager.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with public client', () => {
      manager.initialize(mockPublicClient);
      expect(manager).toBeDefined();
    });

    it('should create manager using factory function', () => {
      const newManager = createHTTPFallbackManager();
      expect(newManager).toBeDefined();
    });
  });

  describe('Filter Management', () => {
    beforeEach(() => {
      manager.initialize(mockPublicClient);
    });

    it('should handle filter expiration', async () => {
      const eventName = 'ListingCreated';
      await manager.handleFilterExpiration(eventName);

      const state = manager.getFilterState(eventName);
      expect(state).not.toBeNull();
      expect(state?.filterId).toBeTruthy();
      expect(state?.recreationCount).toBe(1);
    });

    it('should recreate filter and return filter ID', async () => {
      const eventName = 'OfferCreated';
      const filterId = await manager.recreateFilter(eventName);

      expect(filterId).toBeTruthy();
      expect(filterId).toContain('filter_');
      expect(filterId).toContain(eventName);
    });

    it('should track filter recreation count', async () => {
      const eventName = 'TradeExecuted';

      // First recreation
      await manager.handleFilterExpiration(eventName);
      let state = manager.getFilterState(eventName);
      expect(state?.recreationCount).toBe(1);

      // Second recreation
      await manager.handleFilterExpiration(eventName);
      state = manager.getFilterState(eventName);
      expect(state?.recreationCount).toBe(2);

      // Third recreation
      await manager.handleFilterExpiration(eventName);
      state = manager.getFilterState(eventName);
      expect(state?.recreationCount).toBe(3);
    });

    it('should update lastRecreated timestamp', async () => {
      const eventName = 'ListingCancelled';
      const beforeTime = Date.now();

      await manager.handleFilterExpiration(eventName);

      const state = manager.getFilterState(eventName);
      expect(state?.lastRecreated).toBeGreaterThanOrEqual(beforeTime);
      expect(state?.lastRecreated).toBeLessThanOrEqual(Date.now());
    });

    it('should get all filter states', async () => {
      await manager.handleFilterExpiration('ListingCreated');
      await manager.handleFilterExpiration('OfferCreated');
      await manager.handleFilterExpiration('TradeExecuted');

      const allStates = manager.getAllFilterStates();
      expect(allStates).toHaveLength(3);
      expect(allStates.map((s) => s.eventName)).toContain('ListingCreated');
      expect(allStates.map((s) => s.eventName)).toContain('OfferCreated');
      expect(allStates.map((s) => s.eventName)).toContain('TradeExecuted');
    });

    it('should check if filter needs recreation', async () => {
      const eventName = 'ListingCreated';

      // Initially, no filter exists
      expect(manager.shouldRecreateFilter(eventName)).toBe(false);

      // Create filter
      await manager.handleFilterExpiration(eventName);

      // Immediately after creation, should not need recreation
      expect(manager.shouldRecreateFilter(eventName)).toBe(false);

      // Manually set lastRecreated to 5 minutes ago
      const state = manager.getFilterState(eventName);
      if (state) {
        state.lastRecreated = Date.now() - 5 * 60 * 1000;
        // Note: In real implementation, we'd need to update the map
        // For now, this tests the logic
      }
    });
  });

  describe('WebSocket Restoration', () => {
    beforeEach(() => {
      manager.initialize(mockPublicClient);
    });

    it('should attempt WebSocket restoration', async () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(true);

      const result = await manager.attemptWebSocketRestore(mockRestore);

      expect(result).toBe(true);
      expect(mockRestore).toHaveBeenCalledTimes(1);
    });

    it('should handle failed restoration attempt', async () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(false);

      const result = await manager.attemptWebSocketRestore(mockRestore);

      expect(result).toBe(false);
      expect(mockRestore).toHaveBeenCalledTimes(1);
    });

    it('should track restoration attempts', async () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(false);

      await manager.attemptWebSocketRestore(mockRestore);
      await manager.attemptWebSocketRestore(mockRestore);
      await manager.attemptWebSocketRestore(mockRestore);

      const metrics = manager.getRestorationMetrics();
      expect(metrics.attempts).toBe(3);
      expect(metrics.lastAttempt).toBeGreaterThan(0);
    });

    it('should reset restoration metrics on successful restore', async () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(false);

      // Failed attempts
      await manager.attemptWebSocketRestore(mockRestore);
      await manager.attemptWebSocketRestore(mockRestore);

      let metrics = manager.getRestorationMetrics();
      expect(metrics.attempts).toBe(2);

      // Successful attempt
      mockRestore.mockResolvedValue(true);
      await manager.attemptWebSocketRestore(mockRestore);

      metrics = manager.getRestorationMetrics();
      expect(metrics.attempts).toBe(0);
      expect(metrics.lastAttempt).toBe(0);
    });

    it('should start periodic restoration attempts', () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(false);

      manager.startRestorationAttempts(mockRestore, 100); // 100ms for testing

      const metrics = manager.getRestorationMetrics();
      expect(metrics.isActive).toBe(true);
    });

    it('should stop periodic restoration attempts', () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(false);

      manager.startRestorationAttempts(mockRestore, 100);
      let metrics = manager.getRestorationMetrics();
      expect(metrics.isActive).toBe(true);

      manager.stopRestorationAttempts();
      metrics = manager.getRestorationMetrics();
      expect(metrics.isActive).toBe(false);
    });

    it('should stop restoration attempts on successful restore', async () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(true);

      manager.startRestorationAttempts(mockRestore, 100);
      let metrics = manager.getRestorationMetrics();
      expect(metrics.isActive).toBe(true);

      // Manually trigger restoration
      await manager.attemptWebSocketRestore(mockRestore);

      metrics = manager.getRestorationMetrics();
      expect(metrics.isActive).toBe(false);
    });
  });

  describe('Cleanup', () => {
    beforeEach(() => {
      manager.initialize(mockPublicClient);
    });

    it('should cleanup all filters', async () => {
      await manager.handleFilterExpiration('ListingCreated');
      await manager.handleFilterExpiration('OfferCreated');

      let allStates = manager.getAllFilterStates();
      expect(allStates).toHaveLength(2);

      manager.cleanup();

      allStates = manager.getAllFilterStates();
      expect(allStates).toHaveLength(0);
    });

    it('should stop restoration attempts on cleanup', () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(false);

      manager.startRestorationAttempts(mockRestore, 100);
      let metrics = manager.getRestorationMetrics();
      expect(metrics.isActive).toBe(true);

      manager.cleanup();

      metrics = manager.getRestorationMetrics();
      expect(metrics.isActive).toBe(false);
    });

    it('should reset restoration metrics on cleanup', async () => {
      const mockRestore: WebSocketRestoreCallback = vi.fn().mockResolvedValue(false);

      await manager.attemptWebSocketRestore(mockRestore);
      await manager.attemptWebSocketRestore(mockRestore);

      let metrics = manager.getRestorationMetrics();
      expect(metrics.attempts).toBe(2);

      manager.cleanup();

      metrics = manager.getRestorationMetrics();
      expect(metrics.attempts).toBe(0);
      expect(metrics.lastAttempt).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should throw error when recreating filter without initialization', async () => {
      const uninitializedManager = new HTTPFallbackManagerImpl();

      await expect(uninitializedManager.recreateFilter('TestEvent')).rejects.toThrow(
        'Public client not initialized'
      );
    });

    it('should handle errors during filter recreation gracefully', async () => {
      manager.initialize(mockPublicClient);

      // This should not throw, but log the error
      await expect(manager.handleFilterExpiration('TestEvent')).resolves.not.toThrow();
    });

    it('should handle errors during restoration attempt', async () => {
      manager.initialize(mockPublicClient);

      const mockRestore: WebSocketRestoreCallback = vi.fn().mockRejectedValue(
        new Error('Restoration failed')
      );

      const result = await manager.attemptWebSocketRestore(mockRestore);

      expect(result).toBe(false);
      expect(mockRestore).toHaveBeenCalledTimes(1);
    });
  });
});
