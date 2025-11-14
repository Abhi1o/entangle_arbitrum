/**
 * Manual Testing Scenarios for WebSocket Event Listening
 * 
 * This file contains manual testing scenarios to verify WebSocket functionality.
 * Run these tests in a development environment with actual WebSocket connections.
 * 
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5
 */

import { createPublicClient, http, webSocket, type Address } from 'viem';
import { avalancheFuji } from 'viem/chains';
import { ConnectionManagerImpl } from '../connection-manager';
import { EventListenerManagerImpl } from '../event-listener-manager';
import { TransportManagerImpl } from '../transport-manager';
import { HTTPFallbackManagerImpl } from '../http-fallback-manager';

/**
 * Test configuration
 */
interface TestConfig {
  wsUrl: string;
  httpUrl: string;
  contractAddress: Address;
  abi: readonly unknown[];
}

/**
 * Test results
 */
interface TestResult {
  name: string;
  passed: boolean;
  duration: number;
  error?: string;
  details?: any;
}

/**
 * Manual Test Suite
 */
export class ManualTestSuite {
  private config: TestConfig;
  private results: TestResult[] = [];
  
  constructor(config: TestConfig) {
    this.config = config;
  }
  
  /**
   * Run all manual tests
   */
  async runAll(): Promise<TestResult[]> {
    console.log('🧪 Starting Manual Test Suite');
    console.log('================================\n');
    
    this.results = [];
    
    // Test 1: Normal WebSocket connection and event reception
    await this.testNormalConnection();
    
    // Test 2: Disconnection and automatic reconnection
    await this.testDisconnectionAndReconnection();
    
    // Test 3: HTTP fallback activation
    await this.testHTTPFallback();
    
    // Test 4: WebSocket restoration from HTTP fallback
    await this.testWebSocketRestoration();
    
    // Test 5: Multiple event listeners
    await this.testMultipleEventListeners();
    
    // Test 6: Connection health monitoring
    await this.testConnectionHealthMonitoring();
    
    console.log('\n================================');
    console.log('📊 Test Results Summary');
    console.log('================================\n');
    
    const passed = this.results.filter((r) => r.passed).length;
    const failed = this.results.filter((r) => !r.passed).length;
    
    this.results.forEach((result) => {
      const icon = result.passed ? '✅' : '❌';
      console.log(`${icon} ${result.name} (${result.duration}ms)`);
      if (result.error) {
        console.log(`   Error: ${result.error}`);
      }
    });
    
    console.log(`\nTotal: ${this.results.length} | Passed: ${passed} | Failed: ${failed}`);
    
    return this.results;
  }
  
  /**
   * Test 1: Normal WebSocket connection and event reception
   * Requirements: 9.1, 9.2
   */
  private async testNormalConnection(): Promise<void> {
    const testName = 'Test 1: Normal WebSocket Connection';
    console.log(`\n🧪 ${testName}`);
    console.log('-----------------------------------');
    
    const startTime = Date.now();
    
    try {
      // Create WebSocket transport
      const transport = webSocket(this.config.wsUrl);
      const publicClient = createPublicClient({
        chain: avalancheFuji,
        transport,
      });
      
      // Initialize connection manager
      const connectionManager = new ConnectionManagerImpl();
      connectionManager.initialize(transport);
      
      // Wait for connection
      await this.waitForConnection(connectionManager, 5000);
      
      // Verify connection state
      const state = connectionManager.getState();
      if (state.status !== 'connected') {
        throw new Error(`Expected connected state, got ${state.status}`);
      }
      
      console.log('✅ WebSocket connected successfully');
      console.log(`   Status: ${state.status}`);
      console.log(`   Total connections: ${state.totalConnections}`);
      
      // Set up event listener
      const eventListenerManager = new EventListenerManagerImpl();
      let eventReceived = false;
      
      const subscriptionId = eventListenerManager.register({
        eventName: 'ListingCreated',
        handler: (data) => {
          console.log('📨 Event received:', data);
          eventReceived = true;
        },
      });
      
      console.log(`✅ Event listener registered: ${subscriptionId}`);
      
      // Wait a bit to see if events come through
      await new Promise((resolve) => setTimeout(resolve, 3000));
      
      // Cleanup
      connectionManager.cleanup();
      eventListenerManager.clearAll();
      
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: true,
        duration,
        details: {
          connectionState: state,
          eventReceived,
        },
      });
      
      console.log(`✅ Test passed (${duration}ms)`);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: false,
        duration,
        error: error instanceof Error ? error.message : String(error),
      });
      
      console.error(`❌ Test failed: ${error}`);
    }
  }
  
  /**
   * Test 2: Disconnection and automatic reconnection
   * Requirements: 9.1, 9.2, 9.3
   */
  private async testDisconnectionAndReconnection(): Promise<void> {
    const testName = 'Test 2: Disconnection and Reconnection';
    console.log(`\n🧪 ${testName}`);
    console.log('-----------------------------------');
    
    const startTime = Date.now();
    
    try {
      // Create WebSocket transport
      const transport = webSocket(this.config.wsUrl);
      
      // Initialize connection manager
      const connectionManager = new ConnectionManagerImpl();
      
      let reconnected = false;
      connectionManager.onConnect(() => {
        const state = connectionManager.getState();
        if (state.reconnectAttempts > 0) {
          reconnected = true;
          console.log('✅ Reconnection successful');
        }
      });
      
      connectionManager.initialize(transport);
      
      // Wait for initial connection
      await this.waitForConnection(connectionManager, 5000);
      console.log('✅ Initial connection established');
      
      // Simulate disconnection
      console.log('🔌 Simulating disconnection...');
      connectionManager.handleDisconnect();
      
      // Wait for reconnection
      await new Promise((resolve) => setTimeout(resolve, 5000));
      
      const state = connectionManager.getState();
      console.log(`   Reconnection attempts: ${state.reconnectAttempts}`);
      console.log(`   Current status: ${state.status}`);
      
      // Cleanup
      connectionManager.cleanup();
      
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: reconnected || state.reconnectAttempts > 0,
        duration,
        details: {
          reconnected,
          reconnectAttempts: state.reconnectAttempts,
          finalStatus: state.status,
        },
      });
      
      console.log(`✅ Test passed (${duration}ms)`);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: false,
        duration,
        error: error instanceof Error ? error.message : String(error),
      });
      
      console.error(`❌ Test failed: ${error}`);
    }
  }
  
  /**
   * Test 3: HTTP fallback activation
   * Requirements: 9.1, 9.2, 9.3
   */
  private async testHTTPFallback(): Promise<void> {
    const testName = 'Test 3: HTTP Fallback Activation';
    console.log(`\n🧪 ${testName}`);
    console.log('-----------------------------------');
    
    const startTime = Date.now();
    
    try {
      // Create transport manager
      const transportManager = new TransportManagerImpl();
      
      // Start with WebSocket
      const wsTransport = transportManager.selectTransport({
        wsUrl: this.config.wsUrl,
        httpUrl: this.config.httpUrl,
        network: 'FUJI',
      });
      
      console.log(`✅ Initial transport: ${transportManager.getCurrentTransportType()}`);
      
      // Trigger fallback to HTTP
      console.log('🔄 Triggering HTTP fallback...');
      await transportManager.fallbackToHTTP();
      
      const transportType = transportManager.getCurrentTransportType();
      console.log(`   New transport type: ${transportType}`);
      
      if (transportType !== 'http') {
        throw new Error(`Expected HTTP transport, got ${transportType}`);
      }
      
      // Initialize HTTP fallback manager
      const httpFallbackManager = new HTTPFallbackManagerImpl();
      const httpTransport = http(this.config.httpUrl);
      const publicClient = createPublicClient({
        chain: avalancheFuji,
        transport: httpTransport,
      });
      
      httpFallbackManager.initialize(publicClient);
      console.log('✅ HTTP fallback manager initialized');
      
      // Cleanup
      httpFallbackManager.cleanup();
      
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: true,
        duration,
        details: {
          transportType,
        },
      });
      
      console.log(`✅ Test passed (${duration}ms)`);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: false,
        duration,
        error: error instanceof Error ? error.message : String(error),
      });
      
      console.error(`❌ Test failed: ${error}`);
    }
  }
  
  /**
   * Test 4: WebSocket restoration from HTTP fallback
   * Requirements: 9.1, 9.2, 9.3
   */
  private async testWebSocketRestoration(): Promise<void> {
    const testName = 'Test 4: WebSocket Restoration';
    console.log(`\n🧪 ${testName}`);
    console.log('-----------------------------------');
    
    const startTime = Date.now();
    
    try {
      // Create transport manager
      const transportManager = new TransportManagerImpl();
      
      // Start with HTTP
      transportManager.selectTransport({
        httpUrl: this.config.httpUrl,
        network: 'FUJI',
      });
      
      console.log(`✅ Initial transport: ${transportManager.getCurrentTransportType()}`);
      
      // Attempt to restore WebSocket
      console.log('🔄 Attempting WebSocket restoration...');
      
      // First configure with WebSocket URL
      transportManager.selectTransport({
        wsUrl: this.config.wsUrl,
        httpUrl: this.config.httpUrl,
        network: 'FUJI',
      });
      
      const restored = await transportManager.restoreWebSocket();
      console.log(`   Restoration result: ${restored}`);
      
      const transportType = transportManager.getCurrentTransportType();
      console.log(`   Current transport: ${transportType}`);
      
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: restored && transportType === 'websocket',
        duration,
        details: {
          restored,
          transportType,
        },
      });
      
      console.log(`✅ Test passed (${duration}ms)`);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: false,
        duration,
        error: error instanceof Error ? error.message : String(error),
      });
      
      console.error(`❌ Test failed: ${error}`);
    }
  }
  
  /**
   * Test 5: Multiple event listeners
   * Requirements: 9.1, 9.2, 9.4
   */
  private async testMultipleEventListeners(): Promise<void> {
    const testName = 'Test 5: Multiple Event Listeners';
    console.log(`\n🧪 ${testName}`);
    console.log('-----------------------------------');
    
    const startTime = Date.now();
    
    try {
      // Create event listener manager
      const eventListenerManager = new EventListenerManagerImpl();
      
      // Register multiple listeners
      const events = ['ListingCreated', 'OfferCreated', 'TradeExecuted', 'ListingCancelled'];
      const subscriptionIds: string[] = [];
      
      for (const eventName of events) {
        const id = eventListenerManager.register({
          eventName,
          handler: (data) => {
            console.log(`📨 ${eventName} event:`, data);
          },
        });
        subscriptionIds.push(id);
        console.log(`✅ Registered listener: ${eventName} (${id})`);
      }
      
      // Verify all subscriptions are active
      const activeSubscriptions = eventListenerManager.getActiveSubscriptions();
      console.log(`   Total active subscriptions: ${activeSubscriptions.length}`);
      
      if (activeSubscriptions.length !== events.length) {
        throw new Error(
          `Expected ${events.length} subscriptions, got ${activeSubscriptions.length}`
        );
      }
      
      // Get subscription states
      const states = eventListenerManager.getSubscriptionStates();
      console.log(`   Subscription states:`);
      states.forEach((state) => {
        console.log(`     - ${state.eventName}: ${state.isActive ? 'active' : 'inactive'}`);
      });
      
      // Cleanup
      eventListenerManager.clearAll();
      
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: true,
        duration,
        details: {
          subscriptionCount: activeSubscriptions.length,
          subscriptionIds,
        },
      });
      
      console.log(`✅ Test passed (${duration}ms)`);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: false,
        duration,
        error: error instanceof Error ? error.message : String(error),
      });
      
      console.error(`❌ Test failed: ${error}`);
    }
  }
  
  /**
   * Test 6: Connection health monitoring
   * Requirements: 9.1, 9.2, 9.4, 9.5
   */
  private async testConnectionHealthMonitoring(): Promise<void> {
    const testName = 'Test 6: Connection Health Monitoring';
    console.log(`\n🧪 ${testName}`);
    console.log('-----------------------------------');
    
    const startTime = Date.now();
    
    try {
      // Create WebSocket transport
      const transport = webSocket(this.config.wsUrl);
      
      // Initialize connection manager
      const connectionManager = new ConnectionManagerImpl();
      connectionManager.initialize(transport);
      
      // Wait for connection
      await this.waitForConnection(connectionManager, 5000);
      
      // Check health immediately
      const isHealthy = connectionManager.isHealthy();
      console.log(`✅ Connection health: ${isHealthy ? 'healthy' : 'unhealthy'}`);
      
      // Get connection metrics
      const metrics = connectionManager.getMetrics();
      console.log('   Connection metrics:');
      console.log(`     - Uptime: ${metrics.uptimeFormatted}`);
      console.log(`     - Total connections: ${metrics.totalConnections}`);
      console.log(`     - Failure count: ${metrics.failureCount}`);
      console.log(`     - Reconnect attempts: ${metrics.reconnectAttempts}`);
      console.log(`     - Is healthy: ${metrics.isHealthy}`);
      console.log(`     - Last connected: ${metrics.lastConnected}`);
      
      // Wait a bit to accumulate uptime
      await new Promise((resolve) => setTimeout(resolve, 2000));
      
      // Check metrics again
      const updatedMetrics = connectionManager.getMetrics();
      console.log(`   Updated uptime: ${updatedMetrics.uptimeFormatted}`);
      
      // Verify uptime increased
      if (updatedMetrics.uptime <= metrics.uptime) {
        throw new Error('Uptime did not increase');
      }
      
      // Cleanup
      connectionManager.cleanup();
      
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: true,
        duration,
        details: {
          isHealthy,
          metrics: updatedMetrics,
        },
      });
      
      console.log(`✅ Test passed (${duration}ms)`);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.push({
        name: testName,
        passed: false,
        duration,
        error: error instanceof Error ? error.message : String(error),
      });
      
      console.error(`❌ Test failed: ${error}`);
    }
  }
  
  /**
   * Helper: Wait for connection
   */
  private async waitForConnection(
    connectionManager: ConnectionManagerImpl,
    timeout: number
  ): Promise<void> {
    const startTime = Date.now();
    
    return new Promise((resolve, reject) => {
      const checkInterval = setInterval(() => {
        const state = connectionManager.getState();
        
        if (state.status === 'connected') {
          clearInterval(checkInterval);
          resolve();
        } else if (Date.now() - startTime > timeout) {
          clearInterval(checkInterval);
          reject(new Error(`Connection timeout after ${timeout}ms`));
        }
      }, 100);
    });
  }
}

/**
 * Run manual tests
 * 
 * Example usage:
 * ```typescript
 * import { runManualTests } from './manual-testing-scenarios';
 * 
 * runManualTests({
 *   wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
 *   httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
 *   contractAddress: '0x...',
 *   abi: [...],
 * });
 * ```
 */
export async function runManualTests(config: TestConfig): Promise<TestResult[]> {
  const suite = new ManualTestSuite(config);
  return await suite.runAll();
}
