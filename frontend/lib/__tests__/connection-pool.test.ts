/**
 * Connection Pool Tests
 * Tests for connection pooling and reuse functionality
 * Requirements: 8.1, 8.3, 8.4
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ConnectionPool } from '../connection-pool';
import type { SupportedNetwork } from '../contract/config';

describe('ConnectionPool', () => {
  let pool: ConnectionPool;

  beforeEach(() => {
    // Reset singleton before each test
    ConnectionPool.resetInstance();
    pool = ConnectionPool.getInstance();
  });

  afterEach(() => {
    // Cleanup after each test
    pool.cleanup();
    ConnectionPool.resetInstance();
  });

  describe('Connection Reuse', () => {
    it('should create a new connection for first acquire', async () => {
      const network: SupportedNetwork = 'FUJI';
      
      const connection = await pool.acquire(network);
      
      expect(connection).toBeDefined();
      expect(connection.publicClient).toBeDefined();
      expect(connection.transportManager).toBeDefined();
      expect(connection.connectionManager).toBeDefined();
      
      const stats = pool.getStats();
      expect(stats.totalConnections).toBe(1);
      expect(stats.activeConnections).toBe(1);
      expect(stats.totalRefCount).toBe(1);
    });

    it('should reuse existing connection for same network', async () => {
      const network: SupportedNetwork = 'FUJI';
      
      // First acquire
      const connection1 = await pool.acquire(network);
      const stats1 = pool.getStats();
      
      // Second acquire (should reuse)
      const connection2 = await pool.acquire(network);
      const stats2 = pool.getStats();
      
      // Should be the same connection
      expect(connection1.publicClient).toBe(connection2.publicClient);
      expect(connection1.transportManager).toBe(connection2.transportManager);
      expect(connection1.connectionManager).toBe(connection2.connectionManager);
      
      // Should still have only 1 connection but ref count should be 2
      expect(stats2.totalConnections).toBe(1);
      expect(stats2.totalRefCount).toBe(2);
    });

    it('should create separate connections for different networks', async () => {
      const network1: SupportedNetwork = 'FUJI';
      const network2: SupportedNetwork = 'AVALANCHE';
      
      const connection1 = await pool.acquire(network1);
      const connection2 = await pool.acquire(network2);
      
      // Should be different connections
      expect(connection1.publicClient).not.toBe(connection2.publicClient);
      
      const stats = pool.getStats();
      expect(stats.totalConnections).toBe(2);
      expect(stats.activeConnections).toBe(2);
      expect(stats.totalRefCount).toBe(2);
    });
  });

  describe('Connection Release', () => {
    it('should decrement ref count on release', async () => {
      const network: SupportedNetwork = 'FUJI';
      
      await pool.acquire(network);
      await pool.acquire(network);
      
      const statsBefore = pool.getStats();
      expect(statsBefore.totalRefCount).toBe(2);
      
      pool.release(network);
      
      const statsAfter = pool.getStats();
      expect(statsAfter.totalRefCount).toBe(1);
      expect(statsAfter.totalConnections).toBe(1); // Connection still exists
    });

    it('should not go below zero ref count', async () => {
      const network: SupportedNetwork = 'FUJI';
      
      await pool.acquire(network);
      
      pool.release(network);
      pool.release(network); // Extra release
      
      const stats = pool.getStats();
      expect(stats.totalRefCount).toBe(0);
    });

    it('should handle release of non-existent connection gracefully', () => {
      const network: SupportedNetwork = 'FUJI';
      
      // Should not throw
      expect(() => pool.release(network)).not.toThrow();
    });
  });

  describe('Connection Cleanup', () => {
    it('should clean up all connections', async () => {
      await pool.acquire('FUJI');
      await pool.acquire('AVALANCHE');
      
      const statsBefore = pool.getStats();
      expect(statsBefore.totalConnections).toBe(2);
      
      pool.cleanup();
      
      const statsAfter = pool.getStats();
      expect(statsAfter.totalConnections).toBe(0);
      expect(statsAfter.totalRefCount).toBe(0);
    });

    it('should force close specific connection', async () => {
      await pool.acquire('FUJI');
      await pool.acquire('AVALANCHE');
      
      pool.forceClose('FUJI');
      
      const stats = pool.getStats();
      expect(stats.totalConnections).toBe(1);
      expect(pool.has('FUJI')).toBe(false);
      expect(pool.has('AVALANCHE')).toBe(true);
    });
  });

  describe('Pool Statistics', () => {
    it('should provide accurate statistics', async () => {
      await pool.acquire('FUJI');
      await pool.acquire('FUJI');
      await pool.acquire('AVALANCHE');
      
      const stats = pool.getStats();
      
      expect(stats.totalConnections).toBe(2);
      expect(stats.activeConnections).toBe(2);
      expect(stats.totalRefCount).toBe(3);
      expect(stats.networks).toHaveLength(2);
      
      // Check network details
      const fujiNetwork = stats.networks.find(n => n.network === 'FUJI');
      expect(fujiNetwork).toBeDefined();
      expect(fujiNetwork?.refCount).toBe(2);
      
      const avalancheNetwork = stats.networks.find(n => n.network === 'AVALANCHE');
      expect(avalancheNetwork).toBeDefined();
      expect(avalancheNetwork?.refCount).toBe(1);
    });

    it('should track connection timestamps', async () => {
      const beforeAcquire = Date.now();
      
      await pool.acquire('FUJI');
      
      const afterAcquire = Date.now();
      const stats = pool.getStats();
      const fujiNetwork = stats.networks.find(n => n.network === 'FUJI');
      
      expect(fujiNetwork).toBeDefined();
      expect(fujiNetwork!.createdAt).toBeGreaterThanOrEqual(beforeAcquire);
      expect(fujiNetwork!.createdAt).toBeLessThanOrEqual(afterAcquire);
      expect(fujiNetwork!.lastUsedAt).toBeGreaterThanOrEqual(beforeAcquire);
      expect(fujiNetwork!.lastUsedAt).toBeLessThanOrEqual(afterAcquire);
    });
  });

  describe('Singleton Pattern', () => {
    it('should return same instance', () => {
      const instance1 = ConnectionPool.getInstance();
      const instance2 = ConnectionPool.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('should reset instance properly', async () => {
      const instance1 = ConnectionPool.getInstance();
      await instance1.acquire('FUJI');
      
      ConnectionPool.resetInstance();
      
      const instance2 = ConnectionPool.getInstance();
      expect(instance2).not.toBe(instance1);
      
      const stats = instance2.getStats();
      expect(stats.totalConnections).toBe(0);
    });
  });
});
