/**
 * Orderbook WebSocket Client
 *
 * Real-time WebSocket client for receiving order updates.
 * Uses Socket.IO to connect to the backend orderbook namespace.
 */

import { io, Socket } from 'socket.io-client';
import { logError, logInfo, logWarning } from './error-logger';

// ============================================================================
// CONFIGURATION
// ============================================================================

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5009';
const ORDERBOOK_NAMESPACE = '/orders';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface OrderEvent {
  orderHash: string;
  orderType: 'listing' | 'offer';
  tokenId: string;
  nftContract: string;
  maker: string;
  price?: string;
  timestamp: number;
}

export interface MarketplaceOrderEvent extends OrderEvent {
  // Additional fields for marketplace-wide events
}

export interface OrderbookEventHandlers {
  onOrderCreated?: (event: OrderEvent) => void;
  onOrderCancelled?: (event: OrderEvent) => void;
  onOrderFulfilled?: (event: OrderEvent) => void;
  onMarketplaceOrderCreated?: (event: MarketplaceOrderEvent) => void;
  onMarketplaceOrderCancelled?: (event: MarketplaceOrderEvent) => void;
  onMarketplaceOrderFulfilled?: (event: MarketplaceOrderEvent) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Error) => void;
}

// ============================================================================
// SINGLETON SOCKET INSTANCE
// ============================================================================

let socket: Socket | null = null;
let connectionAttempts = 0;
const MAX_RECONNECTION_ATTEMPTS = 5;

/**
 * Initialize WebSocket connection to orderbook
 *
 * @param authToken - JWT authentication token
 * @returns Socket instance
 */
export function initializeOrderbookSocket(authToken?: string): Socket {
  // Return existing socket if already connected
  if (socket && socket.connected) {
    logInfo('Socket already connected', 'OrderbookSocket');
    return socket;
  }

  // Disconnect existing socket if present
  if (socket) {
    socket.disconnect();
  }

  logInfo('Initializing orderbook socket', 'OrderbookSocket', { url: BACKEND_URL + ORDERBOOK_NAMESPACE });

  // Create new socket connection
  socket = io(`${BACKEND_URL}${ORDERBOOK_NAMESPACE}`, {
    auth: authToken ? { token: authToken } : undefined,
    transports: ['websocket', 'polling'], // Try WebSocket first, fallback to polling
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: MAX_RECONNECTION_ATTEMPTS,
    timeout: 20000,
  });

  // Connection event handlers
  socket.on('connect', () => {
    connectionAttempts = 0;
    logInfo('Socket connected', 'OrderbookSocket', { socketId: socket!.id });
  });

  socket.on('disconnect', (reason) => {
    logWarning('Socket disconnected', 'OrderbookSocket', { reason });
  });

  socket.on('connect_error', (error) => {
    connectionAttempts++;
    logError(
      `Socket connection error (attempt ${connectionAttempts}/${MAX_RECONNECTION_ATTEMPTS})`,
      'OrderbookSocket',
      { error: error.message }
    );

    if (connectionAttempts >= MAX_RECONNECTION_ATTEMPTS) {
      logError('Max reconnection attempts reached', 'OrderbookSocket');
      socket?.disconnect();
    }
  });

  socket.on('error', (error) => {
    logError('Socket error', 'OrderbookSocket', { error });
  });

  return socket;
}

/**
 * Get existing socket instance
 *
 * @returns Socket instance or null if not initialized
 */
export function getOrderbookSocket(): Socket | null {
  return socket;
}

/**
 * Check if socket is connected
 *
 * @returns true if socket is connected
 */
export function isSocketConnected(): boolean {
  return socket?.connected || false;
}

/**
 * Join NFT-specific room for targeted updates
 *
 * @param nftContract - NFT contract address
 * @param tokenId - NFT token ID
 * @returns Promise that resolves when joined
 */
export function joinNFTRoom(nftContract: string, tokenId: string): Promise<void> {
  if (!socket) {
    throw new Error('Socket not initialized. Call initializeOrderbookSocket() first.');
  }

  logInfo('Joining NFT room', 'OrderbookSocket', { nftContract, tokenId });

  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Timeout waiting for room join confirmation'));
    }, 10000);

    socket!.emit('join-nft', { nftContract, tokenId });

    socket!.once('joined-nft', (data: { room: string }) => {
      clearTimeout(timeout);
      logInfo('Joined NFT room', 'OrderbookSocket', { room: data.room });
      resolve();
    });

    socket!.once('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

/**
 * Leave NFT-specific room
 *
 * @param nftContract - NFT contract address
 * @param tokenId - NFT token ID
 */
export function leaveNFTRoom(nftContract: string, tokenId: string): void {
  if (!socket) {
    logWarning('Cannot leave room: socket not initialized', 'OrderbookSocket');
    return;
  }

  logInfo('Leaving NFT room', 'OrderbookSocket', { nftContract, tokenId });
  socket.emit('leave-nft', { nftContract, tokenId });
}

/**
 * Register event handlers for order updates
 *
 * @param handlers - Event handler callbacks
 * @returns Cleanup function to remove all handlers
 */
export function registerOrderbookHandlers(handlers: OrderbookEventHandlers): () => void {
  if (!socket) {
    throw new Error('Socket not initialized. Call initializeOrderbookSocket() first.');
  }

  // Register order-specific events
  if (handlers.onOrderCreated) {
    socket.on('order:created', handlers.onOrderCreated);
  }

  if (handlers.onOrderCancelled) {
    socket.on('order:cancelled', handlers.onOrderCancelled);
  }

  if (handlers.onOrderFulfilled) {
    socket.on('order:fulfilled', handlers.onOrderFulfilled);
  }

  // Register marketplace-wide events
  if (handlers.onMarketplaceOrderCreated) {
    socket.on('marketplace:order:created', handlers.onMarketplaceOrderCreated);
  }

  if (handlers.onMarketplaceOrderCancelled) {
    socket.on('marketplace:order:cancelled', handlers.onMarketplaceOrderCancelled);
  }

  if (handlers.onMarketplaceOrderFulfilled) {
    socket.on('marketplace:order:fulfilled', handlers.onMarketplaceOrderFulfilled);
  }

  // Register connection events
  if (handlers.onConnect) {
    socket.on('connect', handlers.onConnect);
  }

  if (handlers.onDisconnect) {
    socket.on('disconnect', handlers.onDisconnect);
  }

  if (handlers.onError) {
    socket.on('error', handlers.onError);
  }

  // Return cleanup function
  return () => {
    if (!socket) return;

    if (handlers.onOrderCreated) {
      socket.off('order:created', handlers.onOrderCreated);
    }

    if (handlers.onOrderCancelled) {
      socket.off('order:cancelled', handlers.onOrderCancelled);
    }

    if (handlers.onOrderFulfilled) {
      socket.off('order:fulfilled', handlers.onOrderFulfilled);
    }

    if (handlers.onMarketplaceOrderCreated) {
      socket.off('marketplace:order:created', handlers.onMarketplaceOrderCreated);
    }

    if (handlers.onMarketplaceOrderCancelled) {
      socket.off('marketplace:order:cancelled', handlers.onMarketplaceOrderCancelled);
    }

    if (handlers.onMarketplaceOrderFulfilled) {
      socket.off('marketplace:order:fulfilled', handlers.onMarketplaceOrderFulfilled);
    }

    if (handlers.onConnect) {
      socket.off('connect', handlers.onConnect);
    }

    if (handlers.onDisconnect) {
      socket.off('disconnect', handlers.onDisconnect);
    }

    if (handlers.onError) {
      socket.off('error', handlers.onError);
    }
  };
}

/**
 * Disconnect socket
 */
export function disconnectOrderbookSocket(): void {
  if (socket) {
    logInfo('Disconnecting orderbook socket', 'OrderbookSocket');
    socket.disconnect();
    socket = null;
    connectionAttempts = 0;
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  initializeOrderbookSocket,
  getOrderbookSocket,
  isSocketConnected,
  joinNFTRoom,
  leaveNFTRoom,
  registerOrderbookHandlers,
  disconnectOrderbookSocket,
};
