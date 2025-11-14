/**
 * Connection Manager for WebSocket connections
 * Handles connection lifecycle, health monitoring, and reconnection logic
 */

import { Transport } from 'viem';
import { 
  WebSocketError, 
  WebSocketErrorCode, 
  createWebSocketError 
} from './websocket-errors';

/**
 * Connection state interface with status, timestamps, and metrics
 * Requirements: 5.1, 5.2, 5.3, 5.4
 */
export interface ConnectionState {
  status: 'connecting' | 'connected' | 'disconnected' | 'failed';
  lastConnected: number | null;
  lastDisconnected: number | null;
  reconnectAttempts: number;
  uptime: number;
  failureCount: number;
  totalConnections: number;
  connectionStartTime: number | null;
}

/**
 * Callback types for connection events
 */
export type ConnectionCallback = () => void;
export type ErrorCallback = (error: WebSocketError) => void;

/**
 * ConnectionManager interface with lifecycle methods
 */
export interface ConnectionManager {
  /**
   * Initialize connection monitoring
   */
  initialize(transport: Transport): void;

  /**
   * Get current connection state
   */
  getState(): ConnectionState;

  /**
   * Manually trigger reconnection
   */
  reconnect(): Promise<boolean>;

  /**
   * Check connection health
   */
  isHealthy(): boolean;

  /**
   * Clean up resources
   */
  cleanup(): void;

  /**
   * Register callback for connection events
   */
  onConnect(callback: ConnectionCallback): void;

  /**
   * Register callback for disconnection events
   */
  onDisconnect(callback: ConnectionCallback): void;

  /**
   * Register callback for error events
   */
  onError(callback: ErrorCallback): void;

  /**
   * Register callback for successful reconnection events
   */
  onReconnect(callback: ConnectionCallback): void;
}


/**
 * ConnectionManager implementation
 * Manages WebSocket connection lifecycle, health monitoring, and reconnection
 */
export class ConnectionManagerImpl implements ConnectionManager {
  private state: ConnectionState = {
    status: 'disconnected',
    lastConnected: null,
    lastDisconnected: null,
    reconnectAttempts: 0,
    uptime: 0,
    failureCount: 0,
    totalConnections: 0,
    connectionStartTime: null,
  };

  private transport: Transport | null = null;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private lastHealthCheckTime: number = 0;
  private lastActivityTime: number = 0;

  // Reconnection configuration
  private readonly maxReconnectAttempts = 10;
  private readonly baseDelay = 1000; // 1 second
  private readonly maxDelay = 30000; // 30 seconds
  
  // Health check configuration
  // Requirements: 5.1, 5.2, 5.3, 5.4
  private readonly healthCheckInterval_ms = 30000; // 30 seconds
  private readonly staleConnectionThreshold = 120000; // 2 minutes without activity

  private callbacks = {
    onConnect: [] as ConnectionCallback[],
    onDisconnect: [] as ConnectionCallback[],
    onError: [] as ErrorCallback[],
    onReconnect: [] as ConnectionCallback[],
  };

  /**
   * Initialize connection monitoring
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
   */
  initialize(transport: Transport): void {
    this.transport = transport;
    this.state.status = 'connecting';
    this.lastActivityTime = Date.now();

    console.log('🔌 Initializing connection manager', {
      timestamp: new Date().toISOString(),
      healthCheckInterval: this.healthCheckInterval_ms + 'ms',
      staleThreshold: this.staleConnectionThreshold + 'ms',
    });

    // Set up periodic health check (every 30 seconds)
    // Requirements: 5.1, 5.2, 5.3, 5.4
    this.healthCheckInterval = setInterval(() => {
      this.checkHealth();
    }, this.healthCheckInterval_ms);

    // Simulate connection success (WebSocket connects automatically)
    // In real implementation, this would be triggered by actual WebSocket events
    setTimeout(() => {
      this.handleConnect();
    }, 100);
  }

  /**
   * Get current connection state
   */
  getState(): ConnectionState {
    return { ...this.state };
  }

  /**
   * Check connection health
   * Requirements: 5.1, 5.2
   */
  isHealthy(): boolean {
    return this.state.status === 'connected';
  }

  /**
   * Get connection metrics
   * Requirements: 5.1, 5.2, 5.3, 5.4
   */
  getMetrics(): {
    uptime: number;
    uptimeFormatted: string;
    totalConnections: number;
    failureCount: number;
    reconnectAttempts: number;
    isHealthy: boolean;
    lastConnected: string | null;
    lastDisconnected: string | null;
  } {
    const uptimeSeconds = Math.floor(this.state.uptime / 1000);
    const uptimeMinutes = Math.floor(uptimeSeconds / 60);
    const uptimeHours = Math.floor(uptimeMinutes / 60);
    
    let uptimeFormatted = '';
    if (uptimeHours > 0) {
      uptimeFormatted = `${uptimeHours}h ${uptimeMinutes % 60}m ${uptimeSeconds % 60}s`;
    } else if (uptimeMinutes > 0) {
      uptimeFormatted = `${uptimeMinutes}m ${uptimeSeconds % 60}s`;
    } else {
      uptimeFormatted = `${uptimeSeconds}s`;
    }

    return {
      uptime: this.state.uptime,
      uptimeFormatted,
      totalConnections: this.state.totalConnections,
      failureCount: this.state.failureCount,
      reconnectAttempts: this.state.reconnectAttempts,
      isHealthy: this.isHealthy(),
      lastConnected: this.state.lastConnected 
        ? new Date(this.state.lastConnected).toISOString() 
        : null,
      lastDisconnected: this.state.lastDisconnected 
        ? new Date(this.state.lastDisconnected).toISOString() 
        : null,
    };
  }

  /**
   * Record activity to prevent stale connection detection
   * Should be called when events are received or other activity occurs
   * Requirements: 5.4
   */
  recordActivity(): void {
    this.lastActivityTime = Date.now();
  }

  /**
   * Clean up resources
   * Requirements: 8.4
   */
  cleanup(): void {
    console.log('🧹 Cleaning up connection manager', {
      status: this.state.status,
      reconnectAttempts: this.state.reconnectAttempts,
      uptime: Math.floor(this.state.uptime / 1000) + 's',
    });

    // Clear reconnection timer
    // Requirements: 8.4
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
      console.log('✅ Reconnection timer cleared');
    }

    // Clear health check interval
    // Requirements: 8.4
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
      console.log('✅ Health check interval cleared');
    }

    // Clear all callbacks to prevent memory leaks
    // Requirements: 8.4
    this.callbacks.onConnect = [];
    this.callbacks.onDisconnect = [];
    this.callbacks.onError = [];
    this.callbacks.onReconnect = [];

    // Reset state
    this.state.status = 'disconnected';
    this.state.connectionStartTime = null;
    
    // Clear transport reference
    this.transport = null;

    console.log('✅ Connection manager cleaned up');
  }

  /**
   * Register callback for connection events
   */
  onConnect(callback: ConnectionCallback): void {
    this.callbacks.onConnect.push(callback);
  }

  /**
   * Register callback for disconnection events
   */
  onDisconnect(callback: ConnectionCallback): void {
    this.callbacks.onDisconnect.push(callback);
  }

  /**
   * Register callback for error events
   */
  onError(callback: ErrorCallback): void {
    this.callbacks.onError.push(callback);
  }

  /**
   * Register callback for successful reconnection events
   */
  onReconnect(callback: ConnectionCallback): void {
    this.callbacks.onReconnect.push(callback);
  }

  /**
   * Manually trigger reconnection
   * Requirements: 5.1, 5.2, 5.5
   */
  async reconnect(): Promise<boolean> {
    const now = Date.now();
    this.state.reconnectAttempts++;
    this.state.status = 'connecting';

    // Log reconnection attempt with timestamp
    // Requirements: 5.5
    console.log(`🔄 Reconnection attempt ${this.state.reconnectAttempts}/${this.maxReconnectAttempts}`, {
      timestamp: new Date(now).toISOString(),
      attemptNumber: this.state.reconnectAttempts,
      maxAttempts: this.maxReconnectAttempts,
      failureCount: this.state.failureCount,
    });

    try {
      // Attempt to reconnect (in real implementation, this would
      // coordinate with TransportManager to recreate the connection)
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Simulate successful reconnection
      this.handleConnect();
      
      // Log successful reconnection
      // Requirements: 5.5
      console.log('✅ Reconnection successful', {
        timestamp: new Date().toISOString(),
        attemptNumber: this.state.reconnectAttempts,
        totalConnections: this.state.totalConnections,
      });
      
      // Trigger reconnection callbacks
      this.callbacks.onReconnect.forEach((cb) => {
        try {
          cb();
        } catch (callbackError) {
          console.error('Error in onReconnect callback:', callbackError);
        }
      });
      
      return true;
    } catch (error) {
      // Log reconnection failure
      // Requirements: 5.5
      console.error('❌ Reconnection failed', {
        timestamp: new Date().toISOString(),
        attemptNumber: this.state.reconnectAttempts,
        error: error instanceof Error ? error.message : String(error),
      });
      
      this.scheduleReconnect();
      return false;
    }
  }

  /**
   * Schedule reconnection with exponential backoff
   * Requirements: 5.1, 5.2, 5.5
   */
  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      return;
    }

    if (this.state.reconnectAttempts >= this.maxReconnectAttempts) {
      const now = Date.now();
      
      // Log fallback activation with timestamp
      // Requirements: 5.5
      console.error('❌ Max reconnection attempts reached', {
        timestamp: new Date(now).toISOString(),
        totalAttempts: this.state.reconnectAttempts,
        maxAttempts: this.maxReconnectAttempts,
        totalFailures: this.state.failureCount,
        willFallbackToHTTP: true,
      });
      
      this.state.status = 'failed';
      return;
    }

    // Calculate exponential backoff delay
    const delay = Math.min(
      this.baseDelay * Math.pow(2, this.state.reconnectAttempts),
      this.maxDelay
    );

    console.log(
      `⏳ Scheduling reconnection attempt ${this.state.reconnectAttempts + 1} in ${delay}ms`,
      {
        timestamp: new Date().toISOString(),
        nextAttempt: this.state.reconnectAttempts + 1,
        maxAttempts: this.maxReconnectAttempts,
        delayMs: delay,
      }
    );

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnect();
    }, delay);
  }

  /**
   * Check connection health and update metrics
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
   */
  private checkHealth(): void {
    const now = Date.now();
    this.lastHealthCheckTime = now;
    
    if (this.state.status === 'connected' && this.state.connectionStartTime) {
      // Update uptime based on current connection start time
      this.state.uptime = now - this.state.connectionStartTime;

      // Check for stale connection (no activity for extended period)
      // Requirements: 5.4
      const timeSinceLastActivity = now - this.lastActivityTime;
      const isStale = timeSinceLastActivity > this.staleConnectionThreshold;

      if (isStale) {
        console.warn('⚠️ Stale connection detected', {
          timestamp: new Date(now).toISOString(),
          timeSinceLastActivity: Math.floor(timeSinceLastActivity / 1000) + 's',
          threshold: Math.floor(this.staleConnectionThreshold / 1000) + 's',
          willReconnect: true,
        });
        
        // Trigger reconnection for stale connection
        this.handleDisconnect();
        return;
      }

      // Log health status periodically with detailed metrics
      // Requirements: 5.5
      const uptimeSeconds = Math.floor(this.state.uptime / 1000);
      const uptimeMinutes = Math.floor(uptimeSeconds / 60);
      const uptimeHours = Math.floor(uptimeMinutes / 60);
      
      let uptimeDisplay = '';
      if (uptimeHours > 0) {
        uptimeDisplay = `${uptimeHours}h ${uptimeMinutes % 60}m`;
      } else if (uptimeMinutes > 0) {
        uptimeDisplay = `${uptimeMinutes}m ${uptimeSeconds % 60}s`;
      } else {
        uptimeDisplay = `${uptimeSeconds}s`;
      }

      console.log('💚 Connection healthy', {
        timestamp: new Date(now).toISOString(),
        uptime: uptimeDisplay,
        totalConnections: this.state.totalConnections,
        failureCount: this.state.failureCount,
        status: this.state.status,
        timeSinceLastActivity: Math.floor(timeSinceLastActivity / 1000) + 's',
      });
    } else if (this.state.status === 'disconnected') {
      console.warn('⚠️ Connection health check: disconnected', {
        timestamp: new Date(now).toISOString(),
        lastDisconnected: this.state.lastDisconnected 
          ? new Date(this.state.lastDisconnected).toISOString() 
          : 'never',
        reconnectAttempts: this.state.reconnectAttempts,
        maxAttempts: this.maxReconnectAttempts,
      });
    } else if (this.state.status === 'connecting') {
      console.log('🔄 Connection health check: connecting...', {
        timestamp: new Date(now).toISOString(),
        reconnectAttempts: this.state.reconnectAttempts,
      });
    } else if (this.state.status === 'failed') {
      console.error('❌ Connection health check: failed', {
        timestamp: new Date(now).toISOString(),
        failureCount: this.state.failureCount,
        lastDisconnected: this.state.lastDisconnected 
          ? new Date(this.state.lastDisconnected).toISOString() 
          : 'never',
      });
    }
  }

  /**
   * Handle successful connection
   * Requirements: 5.1, 5.2, 5.3
   */
  private handleConnect(): void {
    const now = Date.now();
    const wasReconnecting = this.state.reconnectAttempts > 0;
    
    this.state.status = 'connected';
    this.state.lastConnected = now;
    this.state.connectionStartTime = now;
    this.state.reconnectAttempts = 0;
    this.state.totalConnections++;

    // Log connection with timestamp
    // Requirements: 5.5
    console.log('✅ WebSocket connected', {
      timestamp: new Date(now).toISOString(),
      totalConnections: this.state.totalConnections,
      wasReconnecting,
      uptime: 0,
    });

    // Trigger all registered connect callbacks
    this.callbacks.onConnect.forEach((cb) => {
      try {
        cb();
      } catch (error) {
        console.error('Error in onConnect callback:', error);
      }
    });
  }

  /**
   * Handle disconnection
   * Requirements: 5.1, 5.2, 5.3, 5.5
   */
  handleDisconnect(): void {
    if (this.state.status === 'disconnected') {
      return;
    }

    const now = Date.now();
    const previousUptime = this.state.connectionStartTime 
      ? now - this.state.connectionStartTime 
      : 0;

    this.state.status = 'disconnected';
    this.state.lastDisconnected = now;
    this.state.connectionStartTime = null;

    // Log disconnection with timestamp and metrics
    // Requirements: 5.5
    console.log('❌ WebSocket disconnected', {
      timestamp: new Date(now).toISOString(),
      previousUptime: Math.floor(previousUptime / 1000) + 's',
      totalFailures: this.state.failureCount,
      willReconnect: this.state.reconnectAttempts < this.maxReconnectAttempts,
    });

    // Trigger all registered disconnect callbacks
    this.callbacks.onDisconnect.forEach((cb) => {
      try {
        cb();
      } catch (error) {
        console.error('Error in onDisconnect callback:', error);
      }
    });

    // Trigger reconnection
    this.scheduleReconnect();
  }

  /**
   * Handle connection error
   * Requirements: 6.1, 6.2, 6.3, 6.4, 5.5
   */
  handleError(error: Error): void {
    const now = Date.now();
    
    // Convert to WebSocketError for proper categorization
    const wsError = createWebSocketError(error);
    
    // Log error with detailed information and timestamp
    // Requirements: 5.5
    console.error('❌ WebSocket error:', {
      timestamp: new Date(now).toISOString(),
      code: wsError.code,
      message: wsError.message,
      recoverable: wsError.recoverable,
      userMessage: wsError.getUserMessage(),
      failureCount: this.state.failureCount + 1,
      connectionStatus: this.state.status,
    });
    
    this.state.failureCount++;

    // Trigger all registered error callbacks with the categorized error
    this.callbacks.onError.forEach((cb) => {
      try {
        cb(wsError);
      } catch (callbackError) {
        console.error('Error in onError callback:', callbackError);
      }
    });

    // Trigger reconnection for recoverable errors
    // Requirements: 6.3
    if (this.isRecoverableError(wsError)) {
      console.log('🔄 Error is recoverable, triggering reconnection', {
        timestamp: new Date(now).toISOString(),
        errorCode: wsError.code,
        reconnectAttempts: this.state.reconnectAttempts,
      });
      this.handleDisconnect();
    } else {
      // Non-recoverable error - mark as failed
      // Requirements: 6.4
      this.state.status = 'failed';
      console.error('❌ Non-recoverable error, not attempting reconnection', {
        timestamp: new Date(now).toISOString(),
        errorCode: wsError.code,
        totalFailures: this.state.failureCount,
      });
    }
  }

  /**
   * Determine if error is recoverable
   * Requirements: 6.2, 6.3, 6.4
   */
  private isRecoverableError(error: Error | WebSocketError): boolean {
    // If it's a WebSocketError, use its recoverable flag
    if (error instanceof WebSocketError) {
      return error.isRecoverable();
    }

    // Fallback: categorize based on error message
    const recoverableErrors = [
      'ECONNRESET',
      'ETIMEDOUT',
      'ECONNREFUSED',
      'network timeout',
      'connection reset',
      'connection closed',
      'socket hang up',
      'network error',
    ];

    const errorMessage = error.message.toLowerCase();
    return recoverableErrors.some((msg) =>
      errorMessage.includes(msg.toLowerCase())
    );
  }

  /**
   * Categorize error by type
   * Requirements: 6.2, 6.3, 6.4
   */
  categorizeError(error: Error): {
    code: WebSocketErrorCode;
    recoverable: boolean;
    shouldReconnect: boolean;
    shouldFallback: boolean;
  } {
    const wsError = createWebSocketError(error);

    // Network errors are recoverable - should reconnect
    const networkErrors = [
      WebSocketErrorCode.CONNECTION_TIMEOUT,
      WebSocketErrorCode.CONNECTION_CLOSED,
      WebSocketErrorCode.NETWORK_ERROR,
    ];

    // Authentication errors are non-recoverable - should fallback
    const authErrors = [
      WebSocketErrorCode.INVALID_URL,
      WebSocketErrorCode.AUTHENTICATION_FAILED,
    ];

    // Timeout errors are recoverable - should reconnect
    const timeoutErrors = [
      WebSocketErrorCode.CONNECTION_TIMEOUT,
    ];

    const shouldReconnect = 
      networkErrors.includes(wsError.code) || 
      timeoutErrors.includes(wsError.code);

    const shouldFallback = 
      authErrors.includes(wsError.code) ||
      wsError.code === WebSocketErrorCode.MAX_RETRIES_EXCEEDED;

    return {
      code: wsError.code,
      recoverable: wsError.isRecoverable(),
      shouldReconnect,
      shouldFallback,
    };
  }
}
