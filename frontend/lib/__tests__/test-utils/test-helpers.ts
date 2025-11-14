/**
 * Test Helpers for WebSocket Testing
 * 
 * Provides helper functions for simulating various WebSocket scenarios
 * including disconnections, reconnections, and error conditions.
 * 
 * Requirements: 9.1, 9.2, 9.3
 */

import { MockWebSocketTransport } from './mock-websocket-transport';
import { ConnectionManagerImpl } from '../../connection-manager';
import { EventListenerManagerImpl } from '../../event-listener-manager';
import { TransportManagerImpl } from '../../transport-manager';

/**
 * Test scenario configuration
 */
export interface TestScenarioConfig {
  /**
   * Delay before triggering the scenario (ms)
   */
  delay?: number;
  
  /**
   * Number of times to repeat the scenario
   */
  repeat?: number;
  
  /**
   * Interval between repeats (ms)
   */
  repeatInterval?: number;
}

/**
 * Simulate disconnection scenario
 * 
 * Simulates a WebSocket disconnection and optionally triggers reconnection
 * 
 * @param mockTransport - Mock WebSocket transport
 * @param config - Scenario configuration
 * @returns Promise that resolves when scenario completes
 */
export async function simulateDisconnection(
  mockTransport: MockWebSocketTransport,
  config: TestScenarioConfig = {}
): Promise<void> {
  const { delay = 0, repeat = 1, repeatInterval = 1000 } = config;
  
  // Wait for initial delay
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  
  // Execute disconnection(s)
  for (let i = 0; i < repeat; i++) {
    console.log(`[Test] Simulating disconnection ${i + 1}/${repeat}`);
    mockTransport.disconnect();
    
    // Wait before next repeat
    if (i < repeat - 1 && repeatInterval > 0) {
      await new Promise((resolve) => setTimeout(resolve, repeatInterval));
    }
  }
}

/**
 * Simulate reconnection scenario
 * 
 * Simulates a WebSocket reconnection after disconnection
 * 
 * @param mockTransport - Mock WebSocket transport
 * @param connectionManager - Connection manager instance
 * @param config - Scenario configuration
 * @returns Promise that resolves when scenario completes
 */
export async function simulateReconnection(
  mockTransport: MockWebSocketTransport,
  connectionManager: ConnectionManagerImpl,
  config: TestScenarioConfig = {}
): Promise<void> {
  const { delay = 0, repeat = 1, repeatInterval = 2000 } = config;
  
  // Wait for initial delay
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  
  // Execute reconnection(s)
  for (let i = 0; i < repeat; i++) {
    console.log(`[Test] Simulating reconnection ${i + 1}/${repeat}`);
    
    // Disconnect first
    mockTransport.disconnect();
    
    // Wait a bit
    await new Promise((resolve) => setTimeout(resolve, 500));
    
    // Trigger reconnection
    await connectionManager.reconnect();
    
    // Wait before next repeat
    if (i < repeat - 1 && repeatInterval > 0) {
      await new Promise((resolve) => setTimeout(resolve, repeatInterval));
    }
  }
}

/**
 * Simulate connection failure scenario
 * 
 * Simulates a WebSocket connection that fails to establish
 * 
 * @param mockTransport - Mock WebSocket transport
 * @param config - Scenario configuration
 * @returns Promise that resolves when scenario completes
 */
export async function simulateConnectionFailure(
  mockTransport: MockWebSocketTransport,
  config: TestScenarioConfig = {}
): Promise<void> {
  const { delay = 0 } = config;
  
  // Wait for initial delay
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  
  console.log('[Test] Simulating connection failure');
  
  // Simulate connection error
  const error = new Error('Connection failed: ECONNREFUSED');
  mockTransport.simulateError(error);
}

/**
 * Simulate network timeout scenario
 * 
 * Simulates a network timeout error
 * 
 * @param mockTransport - Mock WebSocket transport
 * @param config - Scenario configuration
 * @returns Promise that resolves when scenario completes
 */
export async function simulateNetworkTimeout(
  mockTransport: MockWebSocketTransport,
  config: TestScenarioConfig = {}
): Promise<void> {
  const { delay = 0 } = config;
  
  // Wait for initial delay
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  
  console.log('[Test] Simulating network timeout');
  
  // Simulate timeout error
  const error = new Error('Connection timeout: ETIMEDOUT');
  mockTransport.simulateError(error);
}

/**
 * Simulate intermittent connection scenario
 * 
 * Simulates a connection that repeatedly connects and disconnects
 * 
 * @param mockTransport - Mock WebSocket transport
 * @param connectionManager - Connection manager instance
 * @param config - Scenario configuration with cycles
 * @returns Promise that resolves when scenario completes
 */
export async function simulateIntermittentConnection(
  mockTransport: MockWebSocketTransport,
  connectionManager: ConnectionManagerImpl,
  config: TestScenarioConfig & { cycles?: number } = {}
): Promise<void> {
  const { delay = 0, cycles = 3, repeatInterval = 1000 } = config;
  
  // Wait for initial delay
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  
  console.log(`[Test] Simulating intermittent connection (${cycles} cycles)`);
  
  // Execute connect/disconnect cycles
  for (let i = 0; i < cycles; i++) {
    console.log(`[Test] Cycle ${i + 1}/${cycles}: Connecting...`);
    await mockTransport.connect();
    
    await new Promise((resolve) => setTimeout(resolve, repeatInterval / 2));
    
    console.log(`[Test] Cycle ${i + 1}/${cycles}: Disconnecting...`);
    mockTransport.disconnect();
    
    await new Promise((resolve) => setTimeout(resolve, repeatInterval / 2));
  }
}

/**
 * Wait for connection state
 * 
 * Waits until the connection reaches a specific state
 * 
 * @param connectionManager - Connection manager instance
 * @param targetState - Target connection state
 * @param timeout - Maximum time to wait (ms)
 * @returns Promise that resolves when state is reached or rejects on timeout
 */
export async function waitForConnectionState(
  connectionManager: ConnectionManagerImpl,
  targetState: 'connecting' | 'connected' | 'disconnected' | 'failed',
  timeout: number = 5000
): Promise<void> {
  const startTime = Date.now();
  
  return new Promise((resolve, reject) => {
    const checkInterval = setInterval(() => {
      const state = connectionManager.getState();
      
      if (state.status === targetState) {
        clearInterval(checkInterval);
        resolve();
      } else if (Date.now() - startTime > timeout) {
        clearInterval(checkInterval);
        reject(
          new Error(
            `Timeout waiting for state '${targetState}'. Current state: '${state.status}'`
          )
        );
      }
    }, 100);
  });
}

/**
 * Wait for reconnection attempts
 * 
 * Waits until a specific number of reconnection attempts have been made
 * 
 * @param connectionManager - Connection manager instance
 * @param targetAttempts - Target number of attempts
 * @param timeout - Maximum time to wait (ms)
 * @returns Promise that resolves when attempts reached or rejects on timeout
 */
export async function waitForReconnectionAttempts(
  connectionManager: ConnectionManagerImpl,
  targetAttempts: number,
  timeout: number = 10000
): Promise<void> {
  const startTime = Date.now();
  
  return new Promise((resolve, reject) => {
    const checkInterval = setInterval(() => {
      const state = connectionManager.getState();
      
      if (state.reconnectAttempts >= targetAttempts) {
        clearInterval(checkInterval);
        resolve();
      } else if (Date.now() - startTime > timeout) {
        clearInterval(checkInterval);
        reject(
          new Error(
            `Timeout waiting for ${targetAttempts} reconnection attempts. Current: ${state.reconnectAttempts}`
          )
        );
      }
    }, 100);
  });
}

/**
 * Create test environment
 * 
 * Creates a complete test environment with all managers
 * 
 * @returns Test environment with managers and mock transport
 */
export function createTestEnvironment(): {
  mockTransport: MockWebSocketTransport;
  connectionManager: ConnectionManagerImpl;
  eventListenerManager: EventListenerManagerImpl;
  transportManager: TransportManagerImpl;
} {
  const mockTransport = new MockWebSocketTransport();
  const connectionManager = new ConnectionManagerImpl();
  const eventListenerManager = new EventListenerManagerImpl();
  const transportManager = new TransportManagerImpl();
  
  return {
    mockTransport,
    connectionManager,
    eventListenerManager,
    transportManager,
  };
}

/**
 * Cleanup test environment
 * 
 * Cleans up all resources in the test environment
 * 
 * @param env - Test environment to clean up
 */
export function cleanupTestEnvironment(env: {
  mockTransport: MockWebSocketTransport;
  connectionManager: ConnectionManagerImpl;
  eventListenerManager: EventListenerManagerImpl;
}): void {
  console.log('[Test] Cleaning up test environment');
  
  // Reset mock transport
  env.mockTransport.reset();
  
  // Cleanup connection manager
  env.connectionManager.cleanup();
  
  // Clear event listeners
  env.eventListenerManager.clearAll();
}

/**
 * Assert connection metrics
 * 
 * Asserts that connection metrics match expected values
 * 
 * @param connectionManager - Connection manager instance
 * @param expected - Expected metric values
 */
export function assertConnectionMetrics(
  connectionManager: ConnectionManagerImpl,
  expected: {
    status?: 'connecting' | 'connected' | 'disconnected' | 'failed';
    reconnectAttempts?: number;
    failureCount?: number;
    totalConnections?: number;
  }
): void {
  const state = connectionManager.getState();
  
  if (expected.status !== undefined && state.status !== expected.status) {
    throw new Error(
      `Expected status '${expected.status}' but got '${state.status}'`
    );
  }
  
  if (
    expected.reconnectAttempts !== undefined &&
    state.reconnectAttempts !== expected.reconnectAttempts
  ) {
    throw new Error(
      `Expected ${expected.reconnectAttempts} reconnection attempts but got ${state.reconnectAttempts}`
    );
  }
  
  if (
    expected.failureCount !== undefined &&
    state.failureCount !== expected.failureCount
  ) {
    throw new Error(
      `Expected ${expected.failureCount} failures but got ${state.failureCount}`
    );
  }
  
  if (
    expected.totalConnections !== undefined &&
    state.totalConnections !== expected.totalConnections
  ) {
    throw new Error(
      `Expected ${expected.totalConnections} total connections but got ${state.totalConnections}`
    );
  }
}

/**
 * Create mock event data
 * 
 * Creates mock blockchain event data for testing
 * 
 * @param eventName - Name of the event
 * @param data - Event data
 * @returns Mock event object
 */
export function createMockEvent(eventName: string, data: any = {}): any {
  return {
    eventName,
    args: data,
    blockNumber: BigInt(12345),
    blockHash: '0x' + '0'.repeat(64),
    transactionHash: '0x' + '1'.repeat(64),
    transactionIndex: 0,
    logIndex: 0,
    removed: false,
    ...data,
  };
}
