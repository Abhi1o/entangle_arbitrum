/**
 * Mock WebSocket Transport for Testing
 * 
 * Provides a mock WebSocket transport that simulates WebSocket behavior
 * for testing purposes without requiring actual network connections.
 * 
 * Requirements: 9.1, 9.2, 9.3
 */

import { type Transport } from 'viem';

/**
 * Mock WebSocket state
 */
export interface MockWebSocketState {
  connected: boolean;
  disconnected: boolean;
  failed: boolean;
  messagesSent: any[];
  messagesReceived: any[];
  connectionAttempts: number;
  lastError: Error | null;
}

/**
 * Mock WebSocket transport configuration
 */
export interface MockWebSocketConfig {
  /**
   * Simulate connection delay in milliseconds
   */
  connectionDelay?: number;
  
  /**
   * Simulate connection failure
   */
  shouldFailConnection?: boolean;
  
  /**
   * Simulate disconnection after N messages
   */
  disconnectAfterMessages?: number;
  
  /**
   * Simulate random disconnections
   */
  randomDisconnectProbability?: number;
  
  /**
   * Simulate message delay in milliseconds
   */
  messageDelay?: number;
}

/**
 * Mock WebSocket Transport
 * 
 * Simulates WebSocket behavior for testing:
 * - Connection/disconnection events
 * - Message sending/receiving
 * - Error conditions
 * - Reconnection scenarios
 */
export class MockWebSocketTransport {
  private state: MockWebSocketState = {
    connected: false,
    disconnected: false,
    failed: false,
    messagesSent: [],
    messagesReceived: [],
    connectionAttempts: 0,
    lastError: null,
  };
  
  private config: MockWebSocketConfig;
  private connectionTimer: NodeJS.Timeout | null = null;
  private disconnectTimer: NodeJS.Timeout | null = null;
  
  // Event callbacks
  private onConnectCallbacks: Array<() => void> = [];
  private onDisconnectCallbacks: Array<() => void> = [];
  private onErrorCallbacks: Array<(error: Error) => void> = [];
  private onMessageCallbacks: Array<(message: any) => void> = [];
  
  constructor(config: MockWebSocketConfig = {}) {
    this.config = {
      connectionDelay: 100,
      shouldFailConnection: false,
      disconnectAfterMessages: undefined,
      randomDisconnectProbability: 0,
      messageDelay: 50,
      ...config,
    };
  }
  
  /**
   * Simulate connection
   */
  async connect(): Promise<void> {
    this.state.connectionAttempts++;
    this.state.connected = false;
    this.state.disconnected = false;
    this.state.failed = false;
    
    return new Promise((resolve, reject) => {
      this.connectionTimer = setTimeout(() => {
        if (this.config.shouldFailConnection) {
          const error = new Error('Mock connection failed');
          this.state.failed = true;
          this.state.lastError = error;
          this.triggerError(error);
          reject(error);
        } else {
          this.state.connected = true;
          this.triggerConnect();
          resolve();
        }
      }, this.config.connectionDelay);
    });
  }
  
  /**
   * Simulate disconnection
   */
  disconnect(): void {
    if (!this.state.connected) {
      return;
    }
    
    this.state.connected = false;
    this.state.disconnected = true;
    
    if (this.connectionTimer) {
      clearTimeout(this.connectionTimer);
      this.connectionTimer = null;
    }
    
    if (this.disconnectTimer) {
      clearTimeout(this.disconnectTimer);
      this.disconnectTimer = null;
    }
    
    this.triggerDisconnect();
  }
  
  /**
   * Simulate sending a message
   */
  async send(message: any): Promise<void> {
    if (!this.state.connected) {
      throw new Error('Cannot send message: not connected');
    }
    
    this.state.messagesSent.push(message);
    
    // Check if we should disconnect after this message
    if (
      this.config.disconnectAfterMessages !== undefined &&
      this.state.messagesSent.length >= this.config.disconnectAfterMessages
    ) {
      setTimeout(() => this.disconnect(), 10);
    }
    
    // Check for random disconnection
    if (
      this.config.randomDisconnectProbability &&
      Math.random() < this.config.randomDisconnectProbability
    ) {
      setTimeout(() => this.disconnect(), 10);
    }
  }
  
  /**
   * Simulate receiving a message
   */
  async receiveMessage(message: any): Promise<void> {
    if (!this.state.connected) {
      throw new Error('Cannot receive message: not connected');
    }
    
    return new Promise((resolve) => {
      setTimeout(() => {
        this.state.messagesReceived.push(message);
        this.triggerMessage(message);
        resolve();
      }, this.config.messageDelay);
    });
  }
  
  /**
   * Simulate an error
   */
  simulateError(error: Error): void {
    this.state.lastError = error;
    this.triggerError(error);
  }
  
  /**
   * Get current state
   */
  getState(): MockWebSocketState {
    return { ...this.state };
  }
  
  /**
   * Reset state
   */
  reset(): void {
    this.state = {
      connected: false,
      disconnected: false,
      failed: false,
      messagesSent: [],
      messagesReceived: [],
      connectionAttempts: 0,
      lastError: null,
    };
    
    if (this.connectionTimer) {
      clearTimeout(this.connectionTimer);
      this.connectionTimer = null;
    }
    
    if (this.disconnectTimer) {
      clearTimeout(this.disconnectTimer);
      this.disconnectTimer = null;
    }
  }
  
  /**
   * Register connection callback
   */
  onConnect(callback: () => void): void {
    this.onConnectCallbacks.push(callback);
  }
  
  /**
   * Register disconnection callback
   */
  onDisconnect(callback: () => void): void {
    this.onDisconnectCallbacks.push(callback);
  }
  
  /**
   * Register error callback
   */
  onError(callback: (error: Error) => void): void {
    this.onErrorCallbacks.push(callback);
  }
  
  /**
   * Register message callback
   */
  onMessage(callback: (message: any) => void): void {
    this.onMessageCallbacks.push(callback);
  }
  
  /**
   * Trigger connect event
   */
  private triggerConnect(): void {
    this.onConnectCallbacks.forEach((cb) => {
      try {
        cb();
      } catch (error) {
        console.error('Error in onConnect callback:', error);
      }
    });
  }
  
  /**
   * Trigger disconnect event
   */
  private triggerDisconnect(): void {
    this.onDisconnectCallbacks.forEach((cb) => {
      try {
        cb();
      } catch (error) {
        console.error('Error in onDisconnect callback:', error);
      }
    });
  }
  
  /**
   * Trigger error event
   */
  private triggerError(error: Error): void {
    this.onErrorCallbacks.forEach((cb) => {
      try {
        cb(error);
      } catch (callbackError) {
        console.error('Error in onError callback:', callbackError);
      }
    });
  }
  
  /**
   * Trigger message event
   */
  private triggerMessage(message: any): void {
    this.onMessageCallbacks.forEach((cb) => {
      try {
        cb(message);
      } catch (error) {
        console.error('Error in onMessage callback:', error);
      }
    });
  }
  
  /**
   * Create a viem-compatible transport mock
   */
  toViemTransport(): Transport {
    // Return a minimal transport-like object for testing
    return {
      type: 'webSocket',
      url: 'ws://mock-websocket',
    } as Transport;
  }
}

/**
 * Create a mock WebSocket transport
 */
export function createMockWebSocketTransport(
  config?: MockWebSocketConfig
): MockWebSocketTransport {
  return new MockWebSocketTransport(config);
}
