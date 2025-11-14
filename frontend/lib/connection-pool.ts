/**
 * Connection Pool Manager
 * 
 * Manages WebSocket connection pooling to ensure single connection per network
 * and efficient connection sharing across multiple event listeners.
 * 
 * Requirements: 8.1, 8.3
 * 
 * Mixed Transport Mode Support (Requirements: 10.4):
 * - Each network maintains its own connection with independent transport
 * - One network can use WebSocket while another uses HTTP
 * - Connection states are maintained separately per network
 * - Transport switching is handled independently for each network
 */

import { type Transport, type PublicClient, createPublicClient } from 'viem';
import type { SupportedNetwork } from './contract/config';
import { getNetworkConfig } from './contract/config';
import { TransportManagerImpl, type TransportManager, TransportType } from './transport-manager';
import { ConnectionManagerImpl, type ConnectionManager } from './connection-manager';

/**
 * Connection pool entry containing client and metadata
 */
interface PooledConnection {
  network: SupportedNetwork;
  publicClient: any; // Use any to avoid viem type issues
  transport: Transport;
  transportManager: TransportManager;
  connectionManager: ConnectionManager;
  refCount: number;
  createdAt: number;
  lastUsedAt: number;
}

/**
 * Connection pool statistics
 */
interface PoolStats {
  totalConnections: number;
  activeConnections: number;
  totalRefCount: number;
  networks: {
    network: SupportedNetwork;
    refCount: number;
    transportType: 'websocket' | 'http';
    isHealthy: boolean;
    createdAt: number;
    lastUsedAt: number;
  }[];
}

/**
 * Connection Pool Manager
 * Ensures single WebSocket connection per network with reference counting
 * Requirements: 8.1, 8.3
 */
export class ConnectionPool {
  private static instance: ConnectionPool | null = null;
  private pool: Map<SupportedNetwork, PooledConnection> = new Map();
  private readonly maxIdleTime = 5 * 60 * 1000; // 5 minutes
  private cleanupInterval: NodeJS.Timeout | null = null;

  private constructor() {
    // Start periodic cleanup of idle connections
    this.startCleanupInterval();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): ConnectionPool {
    if (!ConnectionPool.instance) {
      ConnectionPool.instance = new ConnectionPool();
    }
    return ConnectionPool.instance;
  }

  /**
   * Reset singleton instance (for testing)
   */
  public static resetInstance(): void {
    ConnectionPool.instance?.cleanup();
    ConnectionPool.instance = null;
  }

  /**
   * Acquire a connection for a network
   * Creates new connection if none exists, otherwise returns existing connection
   * Requirements: 8.1, 8.3
   */
  async acquire(network: SupportedNetwork): Promise<{
    publicClient: any;
    transportManager: TransportManager;
    connectionManager: ConnectionManager;
  }> {
    const existing = this.pool.get(network);

    if (existing) {
      // Reuse existing connection
      existing.refCount++;
      existing.lastUsedAt = Date.now();
      
      console.log(`♻️ Reusing connection for ${network}`, {
        refCount: existing.refCount,
        transportType: existing.transportManager.getCurrentTransportType(),
        isHealthy: existing.connectionManager.isHealthy(),
      });

      return {
        publicClient: existing.publicClient,
        transportManager: existing.transportManager,
        connectionManager: existing.connectionManager,
      };
    }

    // Create new connection
    console.log(`🔌 Creating new connection for ${network}`);
    
    const config = getNetworkConfig(network);
    const transportManager = new TransportManagerImpl();
    const connectionManager = new ConnectionManagerImpl();

    // Select appropriate transport
    const transport = transportManager.selectTransport({
      wsUrl: config.wsUrl,
      httpUrl: config.rpcUrl,
      network,
    });

    // Create public client
    const publicClient = createPublicClient({
      chain: config.chain,
      transport,
    });

    // Initialize connection manager if using WebSocket
    if (transportManager.getCurrentTransportType() === TransportType.WEBSOCKET) {
      connectionManager.initialize(transport);
    }

    // Store in pool
    const pooledConnection: PooledConnection = {
      network,
      publicClient,
      transport,
      transportManager,
      connectionManager,
      refCount: 1,
      createdAt: Date.now(),
      lastUsedAt: Date.now(),
    };

    this.pool.set(network, pooledConnection);

    console.log(`✅ Connection created for ${network}`, {
      transportType: transportManager.getCurrentTransportType(),
      poolSize: this.pool.size,
    });

    return {
      publicClient,
      transportManager,
      connectionManager,
    };
  }

  /**
   * Release a connection for a network
   * Decrements reference count but keeps connection alive for reuse
   * Requirements: 8.1, 8.3
   */
  release(network: SupportedNetwork): void {
    const connection = this.pool.get(network);

    if (!connection) {
      console.warn(`⚠️ Attempted to release non-existent connection for ${network}`);
      return;
    }

    connection.refCount = Math.max(0, connection.refCount - 1);
    connection.lastUsedAt = Date.now();

    console.log(`📤 Released connection for ${network}`, {
      refCount: connection.refCount,
      willKeepAlive: connection.refCount > 0,
    });

    // Don't immediately close connection - let cleanup interval handle it
    // This allows for connection reuse if another component needs it soon
  }

  /**
   * Get connection for a network without incrementing ref count
   * Used for read-only access to connection state
   */
  get(network: SupportedNetwork): PooledConnection | undefined {
    return this.pool.get(network);
  }

  /**
   * Check if connection exists for a network
   */
  has(network: SupportedNetwork): boolean {
    return this.pool.has(network);
  }

  /**
   * Get pool statistics
   * Requirements: 8.1, 8.3
   */
  getStats(): PoolStats {
    const networks = Array.from(this.pool.entries()).map(([network, conn]) => ({
      network,
      refCount: conn.refCount,
      transportType: conn.transportManager.getCurrentTransportType(),
      isHealthy: conn.connectionManager.isHealthy(),
      createdAt: conn.createdAt,
      lastUsedAt: conn.lastUsedAt,
    }));

    return {
      totalConnections: this.pool.size,
      activeConnections: networks.filter(n => n.refCount > 0).length,
      totalRefCount: networks.reduce((sum, n) => sum + n.refCount, 0),
      networks,
    };
  }

  /**
   * Get transport type for a specific network
   * Useful for checking mixed transport mode status
   * Requirements: 10.4
   */
  getTransportType(network: SupportedNetwork): 'websocket' | 'http' | null {
    const connection = this.pool.get(network);
    return connection ? connection.transportManager.getCurrentTransportType() : null;
  }

  /**
   * Check if pool is using mixed transport modes
   * Returns true if different networks are using different transports
   * Requirements: 10.4
   */
  isMixedTransportMode(): boolean {
    const transportTypes = new Set<string>();
    
    // Convert to array to avoid iterator issues
    const connections = Array.from(this.pool.values());
    for (const connection of connections) {
      transportTypes.add(connection.transportManager.getCurrentTransportType());
    }
    
    // Mixed mode if we have both websocket and http
    return transportTypes.size > 1;
  }

  /**
   * Start periodic cleanup of idle connections
   * Requirements: 8.4
   */
  private startCleanupInterval(): void {
    // Run cleanup every minute
    this.cleanupInterval = setInterval(() => {
      this.cleanupIdleConnections();
    }, 60000);
  }

  /**
   * Clean up idle connections that haven't been used recently
   * Requirements: 8.4
   */
  private cleanupIdleConnections(): void {
    const now = Date.now();
    const toRemove: SupportedNetwork[] = [];

    // Convert to array to avoid iterator issues
    const entries = Array.from(this.pool.entries());
    for (const [network, connection] of entries) {
      // Only clean up connections with no active references
      if (connection.refCount === 0) {
        const idleTime = now - connection.lastUsedAt;
        
        if (idleTime > this.maxIdleTime) {
          toRemove.push(network);
        }
      }
    }

    if (toRemove.length > 0) {
      console.log(`🧹 Cleaning up ${toRemove.length} idle connections`, {
        networks: toRemove,
        maxIdleTime: this.maxIdleTime / 1000 + 's',
      });

      for (const network of toRemove) {
        this.forceClose(network);
      }
    }
  }

  /**
   * Force close a connection and remove from pool
   * Requirements: 8.4
   */
  forceClose(network: SupportedNetwork): void {
    const connection = this.pool.get(network);

    if (!connection) {
      return;
    }

    console.log(`🔌 Force closing connection for ${network}`, {
      refCount: connection.refCount,
      idleTime: Math.floor((Date.now() - connection.lastUsedAt) / 1000) + 's',
    });

    // Clean up connection manager
    connection.connectionManager.cleanup();

    // Remove from pool
    this.pool.delete(network);

    console.log(`✅ Connection closed for ${network}`, {
      remainingConnections: this.pool.size,
    });
  }

  /**
   * Clean up all connections and stop cleanup interval
   * Requirements: 8.4
   */
  cleanup(): void {
    console.log('🧹 Cleaning up connection pool', {
      totalConnections: this.pool.size,
    });

    // Stop cleanup interval
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    // Close all connections - convert to array to avoid iterator issues
    const networks = Array.from(this.pool.keys());
    for (const network of networks) {
      this.forceClose(network);
    }

    console.log('✅ Connection pool cleaned up');
  }
}

/**
 * Get the singleton connection pool instance
 */
export function getConnectionPool(): ConnectionPool {
  return ConnectionPool.getInstance();
}
