/**
 * Transport Manager Tests
 * 
 * Tests for backward compatibility and feature flag support
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TransportManagerImpl, TransportType } from '../transport-manager';
import type { TransportConfig } from '../transport-manager';

// Mock env module
vi.mock('../env-config', () => ({
  env: {
    isWebSocketEnabled: vi.fn(() => true),
  },
}));

describe('TransportManager - Backward Compatibility', () => {
  let transportManager: TransportManagerImpl;

  beforeEach(() => {
    transportManager = new TransportManagerImpl();
  });

  describe('HTTP-only mode (Requirement 10.1, 10.2, 10.3)', () => {
    it('should use HTTP when WebSocket URL is not provided', () => {
      const config: TransportConfig = {
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      const transport = transportManager.selectTransport(config);

      expect(transport).toBeDefined();
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
    });

    it('should use HTTP when WebSocket URL is empty string', () => {
      const config: TransportConfig = {
        wsUrl: '',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      const transport = transportManager.selectTransport(config);

      expect(transport).toBeDefined();
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
    });

    it('should use HTTP when WebSocket URL is undefined', () => {
      const config: TransportConfig = {
        wsUrl: undefined,
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      const transport = transportManager.selectTransport(config);

      expect(transport).toBeDefined();
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
    });

    it('should maintain existing API interface', () => {
      const config: TransportConfig = {
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      // Should not throw error
      expect(() => transportManager.selectTransport(config)).not.toThrow();
      
      // Should return valid transport
      const transport = transportManager.selectTransport(config);
      expect(transport).toBeDefined();
    });
  });

  describe('Feature Flag Support (Requirement 10.5)', () => {
    it('should use HTTP when feature flag is disabled', async () => {
      // Mock feature flag as disabled
      const { env } = await import('../env-config');
      vi.mocked(env.isWebSocketEnabled).mockReturnValue(false);

      const config: TransportConfig = {
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      const transport = transportManager.selectTransport(config);

      expect(transport).toBeDefined();
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
    });

    it('should use WebSocket when feature flag is enabled and URL is valid', async () => {
      // Mock feature flag as enabled
      const { env } = await import('../env-config');
      vi.mocked(env.isWebSocketEnabled).mockReturnValue(true);

      const config: TransportConfig = {
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      const transport = transportManager.selectTransport(config);

      expect(transport).toBeDefined();
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
    });
  });

  describe('Mixed Transport Mode (Requirement 10.4)', () => {
    it('should support different transports for different networks', async () => {
      const { env } = await import('../env-config');
      vi.mocked(env.isWebSocketEnabled).mockReturnValue(true);

      // Create two transport managers for different networks
      const fujiManager = new TransportManagerImpl();
      const avalancheManager = new TransportManagerImpl();

      // Configure Fuji with WebSocket
      const fujiConfig: TransportConfig = {
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      // Configure Avalanche with HTTP only
      const avalancheConfig: TransportConfig = {
        httpUrl: 'https://api.avax.network/ext/bc/C/rpc',
        network: 'AVALANCHE',
      };

      fujiManager.selectTransport(fujiConfig);
      avalancheManager.selectTransport(avalancheConfig);

      // Verify different transports
      expect(fujiManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
      expect(avalancheManager.getCurrentTransportType()).toBe(TransportType.HTTP);
    });
  });

  describe('WebSocket URL Validation', () => {
    it('should fallback to HTTP for invalid WebSocket URL', async () => {
      const { env } = await import('../env-config');
      vi.mocked(env.isWebSocketEnabled).mockReturnValue(true);

      const config: TransportConfig = {
        wsUrl: 'http://invalid-protocol.com', // Invalid: should be ws:// or wss://
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      const transport = transportManager.selectTransport(config);

      expect(transport).toBeDefined();
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
    });

    it('should accept wss:// protocol', async () => {
      const { env } = await import('../env-config');
      vi.mocked(env.isWebSocketEnabled).mockReturnValue(true);

      const config: TransportConfig = {
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      };

      const transport = transportManager.selectTransport(config);

      expect(transport).toBeDefined();
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
    });

    it('should accept ws:// protocol', async () => {
      const { env } = await import('../env-config');
      vi.mocked(env.isWebSocketEnabled).mockReturnValue(true);

      const config: TransportConfig = {
        wsUrl: 'ws://localhost:8545',
        httpUrl: 'http://localhost:8545',
        network: 'FUJI',
      };

      const transport = transportManager.selectTransport(config);

      expect(transport).toBeDefined();
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
    });
  });
});
