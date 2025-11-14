/**
 * Backward Compatibility Tests for WebSocket Event Listening
 * 
 * Verifies that the WebSocket implementation maintains backward compatibility
 * with existing code and configurations.
 * 
 * Requirements: 10.1, 10.2, 10.3, 10.4, 10.5
 */

import { TransportManagerImpl, TransportType } from '../transport-manager';
import { ConnectionManagerImpl } from '../connection-manager';
import { EventListenerManagerImpl } from '../event-listener-manager';
import { http } from 'viem';

describe('Backward Compatibility Tests', () => {
  describe('HTTP-Only Mode (No WebSocket URL)', () => {
    /**
     * Test: System works without WebSocket URL configured
     * Requirements: 10.1, 10.2, 10.3
     */
    test('should use HTTP transport when WebSocket URL not provided', () => {
      const transportManager = new TransportManagerImpl();
      
      // Select transport without WebSocket URL
      const transport = transportManager.selectTransport({
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      // Verify HTTP transport is used
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
      expect(transport).toBeDefined();
    });
    
    /**
     * Test: Connection manager works with HTTP transport
     * Requirements: 10.1, 10.2, 10.3
     */
    test('should initialize connection manager with HTTP transport', () => {
      const connectionManager = new ConnectionManagerImpl();
      const httpTransport = http('https://api.avax-test.network/ext/bc/C/rpc');
      
      // Should not throw
      expect(() => {
        connectionManager.initialize(httpTransport);
      }).not.toThrow();
      
      // Cleanup
      connectionManager.cleanup();
    });
    
    /**
     * Test: Event listener manager works without WebSocket
     * Requirements: 10.1, 10.2, 10.3
     */
    test('should register event listeners without WebSocket', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      // Register event listener
      const subscriptionId = eventListenerManager.register({
        eventName: 'ListingCreated',
        handler: jest.fn(),
      });
      
      // Verify subscription
      expect(subscriptionId).toMatch(/^sub_\d+$/);
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(1);
      
      // Cleanup
      eventListenerManager.clearAll();
    });
  });
  
  describe('WebSocket Disabled via Feature Flag', () => {
    /**
     * Test: System respects NEXT_PUBLIC_ENABLE_WEBSOCKET=false
     * Requirements: 10.5
     */
    test('should use HTTP when WebSocket feature is disabled', () => {
      // Mock environment variable
      const originalEnv = process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET;
      process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET = 'false';
      
      const transportManager = new TransportManagerImpl();
      
      // Select transport with WebSocket URL but feature disabled
      const transport = transportManager.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      // Verify HTTP transport is used despite WebSocket URL being provided
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
      
      // Restore environment variable
      process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET = originalEnv;
    });
    
    /**
     * Test: Feature flag allows gradual rollout
     * Requirements: 10.5
     */
    test('should allow enabling WebSocket via feature flag', () => {
      // Mock environment variable
      const originalEnv = process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET;
      process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET = 'true';
      
      const transportManager = new TransportManagerImpl();
      
      // Select transport with WebSocket URL and feature enabled
      const transport = transportManager.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      // Verify WebSocket transport is used
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
      
      // Restore environment variable
      process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET = originalEnv;
    });
  });
  
  describe('Existing API Interface', () => {
    /**
     * Test: Event listener registration API unchanged
     * Requirements: 10.2, 10.3
     */
    test('should maintain existing event listener registration API', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      // Old API should still work
      const handler = jest.fn();
      const subscriptionId = eventListenerManager.register({
        eventName: 'ListingCreated',
        handler,
      });
      
      // Verify API works as before
      expect(typeof subscriptionId).toBe('string');
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(1);
      
      // Unregister should work
      eventListenerManager.unregister(subscriptionId);
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(0);
    });
    
    /**
     * Test: Event listener with tokenId still works
     * Requirements: 10.2, 10.3
     */
    test('should support event listeners with tokenId parameter', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      // Register with tokenId (existing API)
      const subscriptionId = eventListenerManager.register({
        eventName: 'ListingCreated',
        tokenId: '123',
        handler: jest.fn(),
      });
      
      // Verify subscription
      const subscriptions = eventListenerManager.getActiveSubscriptions();
      expect(subscriptions).toHaveLength(1);
      expect(subscriptions[0].tokenId).toBe('123');
      
      // Cleanup
      eventListenerManager.clearAll();
    });
    
    /**
     * Test: clearAll method still works
     * Requirements: 10.2, 10.3
     */
    test('should support clearAll method for cleanup', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      // Register multiple listeners
      eventListenerManager.register({
        eventName: 'ListingCreated',
        handler: jest.fn(),
      });
      eventListenerManager.register({
        eventName: 'OfferCreated',
        handler: jest.fn(),
      });
      
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(2);
      
      // Clear all (existing API)
      eventListenerManager.clearAll();
      
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(0);
    });
  });
  
  describe('Mixed Transport Modes', () => {
    /**
     * Test: Support WebSocket for one network, HTTP for another
     * Requirements: 10.4
     */
    test('should support different transports for different networks', () => {
      const fujiTransportManager = new TransportManagerImpl();
      const avalancheTransportManager = new TransportManagerImpl();
      
      // Configure Fuji with WebSocket
      fujiTransportManager.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      // Configure Avalanche with HTTP only
      avalancheTransportManager.selectTransport({
        httpUrl: 'https://api.avax.network/ext/bc/C/rpc',
        network: 'AVALANCHE',
      });
      
      // Verify different transports
      expect(fujiTransportManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
      expect(avalancheTransportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
    });
    
    /**
     * Test: Transport switching per network
     * Requirements: 10.4
     */
    test('should allow transport switching per network independently', async () => {
      const transportManager = new TransportManagerImpl();
      
      // Start with WebSocket
      transportManager.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
      
      // Switch to HTTP
      await transportManager.fallbackToHTTP();
      
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
      
      // Restore WebSocket
      const restored = await transportManager.restoreWebSocket();
      
      expect(restored).toBe(true);
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
    });
  });
  
  describe('No Breaking Changes', () => {
    /**
     * Test: Connection manager cleanup doesn't break
     * Requirements: 10.2, 10.3
     */
    test('should cleanup connection manager without errors', () => {
      const connectionManager = new ConnectionManagerImpl();
      const httpTransport = http('https://api.avax-test.network/ext/bc/C/rpc');
      
      connectionManager.initialize(httpTransport);
      
      // Cleanup should not throw
      expect(() => {
        connectionManager.cleanup();
      }).not.toThrow();
      
      // Should be safe to call multiple times
      expect(() => {
        connectionManager.cleanup();
      }).not.toThrow();
    });
    
    /**
     * Test: Event listener manager handles empty state
     * Requirements: 10.2, 10.3
     */
    test('should handle empty event listener state gracefully', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      // Operations on empty state should not throw
      expect(() => {
        eventListenerManager.getActiveSubscriptions();
      }).not.toThrow();
      
      expect(() => {
        eventListenerManager.clearAll();
      }).not.toThrow();
      
      expect(() => {
        eventListenerManager.unregister('non-existent-id');
      }).not.toThrow();
    });
    
    /**
     * Test: Transport manager handles invalid URLs gracefully
     * Requirements: 10.2, 10.3
     */
    test('should handle invalid WebSocket URLs gracefully', () => {
      const transportManager = new TransportManagerImpl();
      
      // Invalid WebSocket URL should fall back to HTTP
      const transport = transportManager.selectTransport({
        wsUrl: 'invalid-url',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      // Should use HTTP transport
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
      expect(transport).toBeDefined();
    });
  });
  
  describe('Migration Path', () => {
    /**
     * Test: Can migrate from HTTP to WebSocket without code changes
     * Requirements: 10.1, 10.2, 10.3
     */
    test('should allow migration from HTTP to WebSocket via configuration only', () => {
      const transportManager = new TransportManagerImpl();
      
      // Phase 1: HTTP only (no WebSocket URL)
      transportManager.selectTransport({
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.HTTP);
      
      // Phase 2: Add WebSocket URL (no code changes needed)
      transportManager.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      expect(transportManager.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
    });
    
    /**
     * Test: Can rollback from WebSocket to HTTP via configuration
     * Requirements: 10.5
     */
    test('should allow rollback from WebSocket to HTTP via feature flag', () => {
      // Enable WebSocket
      const originalEnv = process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET;
      process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET = 'true';
      
      const transportManager1 = new TransportManagerImpl();
      transportManager1.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      expect(transportManager1.getCurrentTransportType()).toBe(TransportType.WEBSOCKET);
      
      // Disable WebSocket (rollback)
      process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET = 'false';
      
      const transportManager2 = new TransportManagerImpl();
      transportManager2.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      expect(transportManager2.getCurrentTransportType()).toBe(TransportType.HTTP);
      
      // Restore environment variable
      process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET = originalEnv;
    });
  });
});
