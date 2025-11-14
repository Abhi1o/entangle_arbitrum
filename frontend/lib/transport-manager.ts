/**
 * Transport Manager
 * 
 * Manages transport selection and switching between WebSocket and HTTP
 * for blockchain RPC connections. Provides automatic fallback and restoration
 * capabilities for reliable event listening.
 */

import { http, webSocket, type Transport } from 'viem';
import type { SupportedNetwork } from './contract/config';
import { env } from './env-config';

// ============================================================================
// Types and Interfaces
// ============================================================================

/**
 * Transport type enum
 */
export enum TransportType {
  WEBSOCKET = 'websocket',
  HTTP = 'http'
}

/**
 * Transport configuration
 */
export interface TransportConfig {
  wsUrl?: string;
  httpUrl: string;
  network: SupportedNetwork;
}

/**
 * Transport Manager interface
 */
export interface TransportManager {
  /**
   * Select appropriate transport based on configuration
   * Prefers WebSocket if available, falls back to HTTP
   */
  selectTransport(config: TransportConfig): Transport;
  
  /**
   * Get current transport type
   */
  getCurrentTransportType(): TransportType;
  
  /**
   * Switch to HTTP fallback
   */
  fallbackToHTTP(): Promise<void>;
  
  /**
   * Attempt to restore WebSocket connection
   */
  restoreWebSocket(): Promise<boolean>;
  
  /**
   * Check if WebSocket is available
   */
  isWebSocketAvailable(): boolean;

  /**
   * Clean up resources
   */
  cleanup(): void;
}

// ============================================================================
// Transport Manager Implementation
// ============================================================================

/**
 * Transport Manager implementation
 * Handles transport selection, switching, and validation
 */
export class TransportManagerImpl implements TransportManager {
  private currentTransport: Transport | null = null;
  private transportType: TransportType = TransportType.HTTP;
  private config: TransportConfig | null = null;
  
  /**
   * Select appropriate transport based on configuration
   * Prefers WebSocket if available and valid, falls back to HTTP
   * 
   * Backward Compatibility (Requirements: 10.1, 10.2, 10.3):
   * - WebSocket URL is optional
   * - Defaults to HTTP when WebSocket URL not provided
   * - Maintains existing API interface
   * 
   * Feature Flag (Requirements: 10.5):
   * - Checks NEXT_PUBLIC_ENABLE_WEBSOCKET before using WebSocket
   * - Allows gradual rollout of WebSocket feature
   */
  selectTransport(config: TransportConfig): Transport {
    this.config = config;
    
    // Check feature flag first (Requirements: 10.5)
    const isWebSocketEnabled = env.isWebSocketEnabled();
    
    if (!isWebSocketEnabled) {
      console.log(`ℹ️ [${config.network}] WebSocket feature is disabled (NEXT_PUBLIC_ENABLE_WEBSOCKET=false)`);
      // Use HTTP when feature flag is disabled
      this.currentTransport = http(config.httpUrl, {
        timeout: 10000,
        retryCount: 3,
      });
      this.transportType = TransportType.HTTP;
      console.log(`✅ [${config.network}] Using HTTP transport:`, config.httpUrl);
      return this.currentTransport;
    }
    
    // Prefer WebSocket if available and enabled (Requirements: 10.1, 10.2, 10.5)
    if (config.wsUrl && this.validateWebSocketUrl(config.wsUrl)) {
      try {
        this.currentTransport = webSocket(config.wsUrl, {
          reconnect: false, // We handle reconnection ourselves
          timeout: 10000,
        });
        this.transportType = TransportType.WEBSOCKET;
        console.log(`✅ [${config.network}] Using WebSocket transport:`, config.wsUrl);
        return this.currentTransport;
      } catch (error) {
        console.warn(`⚠️ [${config.network}] WebSocket creation failed, falling back to HTTP:`, error);
      }
    } else if (!config.wsUrl) {
      // No WebSocket URL provided - use HTTP (Requirements: 10.1, 10.2)
      console.log(`ℹ️ [${config.network}] No WebSocket URL configured, using HTTP transport`);
    }
    
    // Fallback to HTTP (Requirements: 10.1, 10.2, 10.3)
    this.currentTransport = http(config.httpUrl, {
      timeout: 10000,
      retryCount: 3,
    });
    this.transportType = TransportType.HTTP;
    console.log(`✅ [${config.network}] Using HTTP transport:`, config.httpUrl);
    return this.currentTransport;
  }
  
  /**
   * Get current transport type
   */
  getCurrentTransportType(): TransportType {
    return this.transportType;
  }
  
  /**
   * Switch to HTTP fallback
   * Used when WebSocket connection fails permanently
   */
  async fallbackToHTTP(): Promise<void> {
    if (!this.config) {
      throw new Error('Transport not configured');
    }
    
    if (this.transportType === TransportType.HTTP) {
      console.log(`ℹ️ [${this.config.network}] Already using HTTP transport`);
      return;
    }
    
    console.log(`🔄 [${this.config.network}] Falling back to HTTP transport`);
    this.currentTransport = http(this.config.httpUrl, {
      timeout: 10000,
      retryCount: 3,
    });
    this.transportType = TransportType.HTTP;
    console.log(`✅ [${this.config.network}] HTTP fallback activated`);
  }
  
  /**
   * Attempt to restore WebSocket connection
   * Used to recover from HTTP fallback when WebSocket becomes available
   */
  async restoreWebSocket(): Promise<boolean> {
    if (!this.config?.wsUrl) {
      console.log(`ℹ️ [${this.config?.network}] No WebSocket URL configured, cannot restore`);
      return false;
    }
    
    if (this.transportType === TransportType.WEBSOCKET) {
      console.log(`ℹ️ [${this.config.network}] Already using WebSocket transport`);
      return true;
    }
    
    try {
      console.log(`🔄 [${this.config.network}] Attempting to restore WebSocket connection`);
      
      if (!this.validateWebSocketUrl(this.config.wsUrl)) {
        console.warn(`⚠️ [${this.config.network}] Invalid WebSocket URL, cannot restore`);
        return false;
      }
      
      this.currentTransport = webSocket(this.config.wsUrl, {
        reconnect: false,
        timeout: 10000,
      });
      this.transportType = TransportType.WEBSOCKET;
      console.log(`✅ [${this.config.network}] WebSocket connection restored`);
      return true;
    } catch (error) {
      console.warn(`⚠️ [${this.config.network}] WebSocket restoration failed:`, error);
      return false;
    }
  }
  
  /**
   * Check if WebSocket is available
   * Returns true if WebSocket URL is configured and valid
   */
  isWebSocketAvailable(): boolean {
    if (!this.config?.wsUrl) {
      return false;
    }
    
    return this.validateWebSocketUrl(this.config.wsUrl);
  }
  
  /**
   * Validate WebSocket URL format
   * Must start with 'wss://' or 'ws://'
   */
  private validateWebSocketUrl(url: string): boolean {
    if (!url) {
      return false;
    }
    
    // Check protocol
    if (!url.startsWith('wss://') && !url.startsWith('ws://')) {
      console.warn(`⚠️ Invalid WebSocket URL format: ${url}`);
      console.warn(`   WebSocket URLs must start with 'ws://' or 'wss://'`);
      return false;
    }
    
    // Validate URL structure
    try {
      new URL(url);
      return true;
    } catch {
      console.warn(`⚠️ Invalid WebSocket URL structure: ${url}`);
      return false;
    }
  }
  
  /**
   * Get current transport instance
   * For internal use and testing
   */
  getCurrentTransport(): Transport | null {
    return this.currentTransport;
  }
  
  /**
   * Get current configuration
   * For internal use and testing
   */
  getConfig(): TransportConfig | null {
    return this.config;
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    // Clear references
    this.currentTransport = null;
    this.config = null;
    console.log('🧹 TransportManager cleanup completed');
  }
}

// ============================================================================
// Factory Function
// ============================================================================

/**
 * Create a new Transport Manager instance
 */
export function createTransportManager(): TransportManager {
  return new TransportManagerImpl();
}
