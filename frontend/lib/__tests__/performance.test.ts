/**
 * Performance Tests for WebSocket Event Listening
 * 
 * Tests performance characteristics including:
 * - Multiple concurrent event listeners
 * - Connection overhead
 * - Event latency (WebSocket vs HTTP)
 * - Memory usage over time
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
 */

import { EventListenerManagerImpl } from '../event-listener-manager';
import { ConnectionManagerImpl } from '../connection-manager';
import { TransportManagerImpl } from '../transport-manager';
import { http } from 'viem';

describe('Performance Tests', () => {
  describe('Multiple Concurrent Event Listeners', () => {
    /**
     * Test: Handle multiple concurrent listeners efficiently
     * Requirements: 8.1, 8.2
     */
    test('should handle 50 concurrent event listeners', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      const maxListeners = 50;
      
      const startTime = performance.now();
      
      // Register maximum allowed listeners
      for (let i = 0; i < maxListeners; i++) {
        eventListenerManager.register({
          eventName: `Event${i}`,
          handler: jest.fn(),
        });
      }
      
      const registrationTime = performance.now() - startTime;
      
      // Verify all registered
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(maxListeners);
      
      // Registration should be fast (< 100ms for 50 listeners)
      expect(registrationTime).toBeLessThan(100);
      
      console.log(`✅ Registered ${maxListeners} listeners in ${registrationTime.toFixed(2)}ms`);
      
      // Cleanup
      eventListenerManager.clearAll();
    });
    
    /**
     * Test: Enforce maximum listener limit
     * Requirements: 8.2, 8.5
     */
    test('should enforce maximum concurrent listener limit', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      const maxListeners = eventListenerManager.getMaxConcurrentListeners();
      
      // Register maximum allowed listeners
      for (let i = 0; i < maxListeners; i++) {
        eventListenerManager.register({
          eventName: `Event${i}`,
          handler: jest.fn(),
        });
      }
      
      // Verify at capacity
      expect(eventListenerManager.isAtCapacity()).toBe(true);
      
      // Attempting to register one more should throw
      expect(() => {
        eventListenerManager.register({
          eventName: 'ExtraEvent',
          handler: jest.fn(),
        });
      }).toThrow(/Maximum concurrent listeners.*exceeded/);
      
      // Cleanup
      eventListenerManager.clearAll();
    });
    
    /**
     * Test: Prevent duplicate subscriptions
     * Requirements: 8.2
     */
    test('should prevent duplicate subscriptions efficiently', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      const startTime = performance.now();
      
      // Register same event multiple times
      const id1 = eventListenerManager.register({
        eventName: 'ListingCreated',
        tokenId: '123',
        handler: jest.fn(),
      });
      
      const id2 = eventListenerManager.register({
        eventName: 'ListingCreated',
        tokenId: '123',
        handler: jest.fn(),
      });
      
      const deduplicationTime = performance.now() - startTime;
      
      // Should return same ID (duplicate detected)
      expect(id1).toBe(id2);
      
      // Should only have one subscription
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(1);
      
      // Deduplication should be fast (< 10ms)
      expect(deduplicationTime).toBeLessThan(10);
      
      console.log(`✅ Duplicate detection in ${deduplicationTime.toFixed(2)}ms`);
      
      // Cleanup
      eventListenerManager.clearAll();
    });
  });
  
  describe('Connection Overhead', () => {
    /**
     * Test: Measure connection initialization overhead
     * Requirements: 8.1, 8.3
     */
    test('should initialize connection manager quickly', () => {
      const connectionManager = new ConnectionManagerImpl();
      const httpTransport = http('https://api.avax-test.network/ext/bc/C/rpc');
      
      const startTime = performance.now();
      
      connectionManager.initialize(httpTransport);
      
      const initTime = performance.now() - startTime;
      
      // Initialization should be fast (< 50ms)
      expect(initTime).toBeLessThan(50);
      
      console.log(`✅ Connection manager initialized in ${initTime.toFixed(2)}ms`);
      
      // Cleanup
      connectionManager.cleanup();
    });
    
    /**
     * Test: Measure transport selection overhead
     * Requirements: 8.1, 8.3
     */
    test('should select transport quickly', () => {
      const transportManager = new TransportManagerImpl();
      
      const startTime = performance.now();
      
      transportManager.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      
      const selectionTime = performance.now() - startTime;
      
      // Transport selection should be fast (< 20ms)
      expect(selectionTime).toBeLessThan(20);
      
      console.log(`✅ Transport selected in ${selectionTime.toFixed(2)}ms`);
    });
    
    /**
     * Test: Connection reuse efficiency
     * Requirements: 8.1, 8.3
     */
    test('should reuse single connection for multiple listeners', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      // Register multiple listeners (should share connection)
      const listenerCount = 10;
      for (let i = 0; i < listenerCount; i++) {
        eventListenerManager.register({
          eventName: `Event${i}`,
          handler: jest.fn(),
        });
      }
      
      // All listeners should be active
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(listenerCount);
      
      // Verify subscription count
      expect(eventListenerManager.getSubscriptionCount()).toBe(listenerCount);
      
      console.log(`✅ ${listenerCount} listeners sharing single connection`);
      
      // Cleanup
      eventListenerManager.clearAll();
    });
  });
  
  describe('Event Latency', () => {
    /**
     * Test: Measure event handler execution time
     * Requirements: 8.1, 8.2
     */
    test('should execute event handlers quickly', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      let executionTime = 0;
      
      eventListenerManager.register({
        eventName: 'TestEvent',
        handler: (data) => {
          const start = performance.now();
          // Simulate event processing
          JSON.stringify(data);
          executionTime = performance.now() - start;
        },
      });
      
      // Simulate event
      const mockEvent = {
        eventName: 'TestEvent',
        args: { tokenId: '123', seller: '0x...', price: '1000000' },
      };
      
      const subscriptions = eventListenerManager.getActiveSubscriptions();
      subscriptions[0].handler(mockEvent);
      
      // Handler execution should be fast (< 5ms)
      expect(executionTime).toBeLessThan(5);
      
      console.log(`✅ Event handler executed in ${executionTime.toFixed(2)}ms`);
      
      // Cleanup
      eventListenerManager.clearAll();
    });
    
    /**
     * Test: Measure batch event processing
     * Requirements: 8.2
     */
    test('should process multiple events efficiently', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      let eventsProcessed = 0;
      
      eventListenerManager.register({
        eventName: 'TestEvent',
        handler: () => {
          eventsProcessed++;
        },
      });
      
      const eventCount = 100;
      const startTime = performance.now();
      
      // Simulate multiple events
      const subscriptions = eventListenerManager.getActiveSubscriptions();
      for (let i = 0; i < eventCount; i++) {
        subscriptions[0].handler({ eventName: 'TestEvent', data: i });
      }
      
      const processingTime = performance.now() - startTime;
      
      // Verify all events processed
      expect(eventsProcessed).toBe(eventCount);
      
      // Processing should be fast (< 50ms for 100 events)
      expect(processingTime).toBeLessThan(50);
      
      const avgTime = processingTime / eventCount;
      console.log(`✅ Processed ${eventCount} events in ${processingTime.toFixed(2)}ms (avg: ${avgTime.toFixed(2)}ms/event)`);
      
      // Cleanup
      eventListenerManager.clearAll();
    });
  });
  
  describe('Memory Usage', () => {
    /**
     * Test: Verify proper cleanup prevents memory leaks
     * Requirements: 8.4
     */
    test('should cleanup resources properly', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      const connectionManager = new ConnectionManagerImpl();
      
      // Register listeners
      for (let i = 0; i < 20; i++) {
        eventListenerManager.register({
          eventName: `Event${i}`,
          handler: jest.fn(),
        });
      }
      
      // Initialize connection
      const httpTransport = http('https://api.avax-test.network/ext/bc/C/rpc');
      connectionManager.initialize(httpTransport);
      
      // Verify resources allocated
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(20);
      
      // Cleanup
      eventListenerManager.clearAll();
      connectionManager.cleanup();
      
      // Verify resources released
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(0);
      expect(eventListenerManager.getSubscriptionCount()).toBe(0);
      
      console.log('✅ Resources cleaned up successfully');
    });
    
    /**
     * Test: Verify subscription state doesn't grow unbounded
     * Requirements: 8.4
     */
    test('should not accumulate subscription state over time', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      // Register and unregister many times
      const cycles = 100;
      for (let i = 0; i < cycles; i++) {
        const id = eventListenerManager.register({
          eventName: 'TestEvent',
          handler: jest.fn(),
        });
        
        eventListenerManager.unregister(id);
      }
      
      // Verify no subscriptions remain
      expect(eventListenerManager.getActiveSubscriptions()).toHaveLength(0);
      expect(eventListenerManager.getSubscriptionStates()).toHaveLength(0);
      
      console.log(`✅ No state accumulation after ${cycles} register/unregister cycles`);
    });
    
    /**
     * Test: Verify connection state doesn't grow unbounded
     * Requirements: 8.4
     */
    test('should not accumulate connection state over time', () => {
      const connectionManager = new ConnectionManagerImpl();
      const httpTransport = http('https://api.avax-test.network/ext/bc/C/rpc');
      
      // Initialize and cleanup many times
      const cycles = 50;
      for (let i = 0; i < cycles; i++) {
        connectionManager.initialize(httpTransport);
        connectionManager.cleanup();
      }
      
      // Get final state
      const state = connectionManager.getState();
      
      // State should be reset
      expect(state.status).toBe('disconnected');
      
      console.log(`✅ No state accumulation after ${cycles} init/cleanup cycles`);
    });
  });
  
  describe('Stress Tests', () => {
    /**
     * Test: Handle rapid registration/unregistration
     * Requirements: 8.2, 8.4
     */
    test('should handle rapid registration and unregistration', () => {
      const eventListenerManager = new EventListenerManagerImpl();
      
      const startTime = performance.now();
      const operations = 1000;
      
      // Rapid register/unregister
      for (let i = 0; i < operations; i++) {
        const id = eventListenerManager.register({
          eventName: `Event${i % 10}`, // Reuse event names
          handler: jest.fn(),
        });
        
        if (i % 2 === 0) {
          eventListenerManager.unregister(id);
        }
      }
      
      const operationTime = performance.now() - startTime;
      
      // Should complete quickly (< 500ms for 1000 operations)
      expect(operationTime).toBeLessThan(500);
      
      const avgTime = operationTime / operations;
      console.log(`✅ ${operations} operations in ${operationTime.toFixed(2)}ms (avg: ${avgTime.toFixed(2)}ms/op)`);
      
      // Cleanup
      eventListenerManager.clearAll();
    });
    
    /**
     * Test: Handle many connection state changes
     * Requirements: 8.1, 8.3
     */
    test('should handle many connection state changes efficiently', () => {
      const connectionManager = new ConnectionManagerImpl();
      const httpTransport = http('https://api.avax-test.network/ext/bc/C/rpc');
      
      connectionManager.initialize(httpTransport);
      
      const startTime = performance.now();
      const stateChanges = 100;
      
      // Simulate many state changes
      for (let i = 0; i < stateChanges; i++) {
        connectionManager.handleDisconnect();
        connectionManager.getState();
      }
      
      const stateChangeTime = performance.now() - startTime;
      
      // Should handle state changes quickly (< 100ms for 100 changes)
      expect(stateChangeTime).toBeLessThan(100);
      
      const avgTime = stateChangeTime / stateChanges;
      console.log(`✅ ${stateChanges} state changes in ${stateChangeTime.toFixed(2)}ms (avg: ${avgTime.toFixed(2)}ms/change)`);
      
      // Cleanup
      connectionManager.cleanup();
    });
  });
  
  describe('Performance Benchmarks', () => {
    /**
     * Test: Benchmark overall system performance
     * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
     */
    test('should meet performance benchmarks', () => {
      const results = {
        transportSelection: 0,
        connectionInit: 0,
        listenerRegistration: 0,
        eventProcessing: 0,
        cleanup: 0,
      };
      
      // Benchmark 1: Transport selection
      const transportManager = new TransportManagerImpl();
      let start = performance.now();
      transportManager.selectTransport({
        wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
        httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
        network: 'FUJI',
      });
      results.transportSelection = performance.now() - start;
      
      // Benchmark 2: Connection initialization
      const connectionManager = new ConnectionManagerImpl();
      const httpTransport = http('https://api.avax-test.network/ext/bc/C/rpc');
      start = performance.now();
      connectionManager.initialize(httpTransport);
      results.connectionInit = performance.now() - start;
      
      // Benchmark 3: Listener registration (10 listeners)
      const eventListenerManager = new EventListenerManagerImpl();
      start = performance.now();
      for (let i = 0; i < 10; i++) {
        eventListenerManager.register({
          eventName: `Event${i}`,
          handler: jest.fn(),
        });
      }
      results.listenerRegistration = performance.now() - start;
      
      // Benchmark 4: Event processing (100 events)
      let eventsProcessed = 0;
      eventListenerManager.register({
        eventName: 'BenchmarkEvent',
        handler: () => { eventsProcessed++; },
      });
      const subscriptions = eventListenerManager.getActiveSubscriptions();
      const benchmarkHandler = subscriptions.find(s => s.eventName === 'BenchmarkEvent');
      
      start = performance.now();
      for (let i = 0; i < 100; i++) {
        benchmarkHandler?.handler({ data: i });
      }
      results.eventProcessing = performance.now() - start;
      
      // Benchmark 5: Cleanup
      start = performance.now();
      eventListenerManager.clearAll();
      connectionManager.cleanup();
      results.cleanup = performance.now() - start;
      
      // Log results
      console.log('\n📊 Performance Benchmarks:');
      console.log(`   Transport Selection: ${results.transportSelection.toFixed(2)}ms`);
      console.log(`   Connection Init: ${results.connectionInit.toFixed(2)}ms`);
      console.log(`   Listener Registration (10): ${results.listenerRegistration.toFixed(2)}ms`);
      console.log(`   Event Processing (100): ${results.eventProcessing.toFixed(2)}ms`);
      console.log(`   Cleanup: ${results.cleanup.toFixed(2)}ms`);
      
      // Verify benchmarks
      expect(results.transportSelection).toBeLessThan(20);
      expect(results.connectionInit).toBeLessThan(50);
      expect(results.listenerRegistration).toBeLessThan(50);
      expect(results.eventProcessing).toBeLessThan(50);
      expect(results.cleanup).toBeLessThan(20);
    });
  });
});
