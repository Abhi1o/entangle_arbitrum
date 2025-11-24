/**
 * useOrderSync Hook
 *
 * Hook for real-time order synchronization via WebSocket.
 * Listens for order creation, cancellation, and fulfillment events.
 */

'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  initializeOrderbookSocket,
  registerOrderbookHandlers,
  disconnectOrderbookSocket,
  joinNFTRoom,
  leaveNFTRoom,
  isSocketConnected,
  type OrderEvent,
} from '@/lib/orderbook-socket';
import { logInfo, logWarning } from '@/lib/error-logger';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface OrderSyncOptions {
  /** Authentication token for WebSocket connection */
  authToken?: string;
  /** NFT contract address to subscribe to specific NFT updates */
  nftContract?: string;
  /** NFT token ID to subscribe to specific NFT updates */
  tokenId?: string;
  /** Enable marketplace-wide events */
  subscribeToMarketplace?: boolean;
}

export interface OrderSyncState {
  /** Whether WebSocket is connected */
  isConnected: boolean;
  /** Last order event received */
  lastEvent: OrderEvent | null;
  /** Timestamp of last event */
  lastEventTime: number | null;
  /** Connection error if any */
  error: Error | null;
}

// ============================================================================
// HOOK
// ============================================================================

export function useOrderSync(options: OrderSyncOptions = {}) {
  const [state, setState] = useState<OrderSyncState>({
    isConnected: false,
    lastEvent: null,
    lastEventTime: null,
    error: null,
  });

  const [eventCount, setEventCount] = useState({
    created: 0,
    cancelled: 0,
    fulfilled: 0,
  });

  /**
   * Handle order created event
   */
  const handleOrderCreated = useCallback((event: OrderEvent) => {
    logInfo('Order created event received', 'useOrderSync', event);
    setState((prev) => ({
      ...prev,
      lastEvent: event,
      lastEventTime: Date.now(),
    }));
    setEventCount((prev) => ({ ...prev, created: prev.created + 1 }));
  }, []);

  /**
   * Handle order cancelled event
   */
  const handleOrderCancelled = useCallback((event: OrderEvent) => {
    logInfo('Order cancelled event received', 'useOrderSync', event);
    setState((prev) => ({
      ...prev,
      lastEvent: event,
      lastEventTime: Date.now(),
    }));
    setEventCount((prev) => ({ ...prev, cancelled: prev.cancelled + 1 }));
  }, []);

  /**
   * Handle order fulfilled event
   */
  const handleOrderFulfilled = useCallback((event: OrderEvent) => {
    logInfo('Order fulfilled event received', 'useOrderSync', event);
    setState((prev) => ({
      ...prev,
      lastEvent: event,
      lastEventTime: Date.now(),
    }));
    setEventCount((prev) => ({ ...prev, fulfilled: prev.fulfilled + 1 }));
  }, []);

  /**
   * Handle connection established
   */
  const handleConnect = useCallback(() => {
    logInfo('WebSocket connected', 'useOrderSync');
    setState((prev) => ({
      ...prev,
      isConnected: true,
      error: null,
    }));
  }, []);

  /**
   * Handle disconnection
   */
  const handleDisconnect = useCallback(() => {
    logWarning('WebSocket disconnected', 'useOrderSync');
    setState((prev) => ({
      ...prev,
      isConnected: false,
    }));
  }, []);

  /**
   * Handle connection error
   */
  const handleError = useCallback((error: Error) => {
    logWarning('WebSocket error', 'useOrderSync', { error: error.message });
    setState((prev) => ({
      ...prev,
      error,
    }));
  }, []);

  /**
   * Initialize WebSocket connection and event handlers
   */
  useEffect(() => {
    // Only initialize on client side
    if (typeof window === 'undefined') return;

    try {
      // Initialize socket connection
      const socket = initializeOrderbookSocket(options.authToken);

      // Register event handlers
      const cleanup = registerOrderbookHandlers({
        onOrderCreated: handleOrderCreated,
        onOrderCancelled: handleOrderCancelled,
        onOrderFulfilled: handleOrderFulfilled,
        onMarketplaceOrderCreated: options.subscribeToMarketplace ? handleOrderCreated : undefined,
        onMarketplaceOrderCancelled: options.subscribeToMarketplace ? handleOrderCancelled : undefined,
        onMarketplaceOrderFulfilled: options.subscribeToMarketplace ? handleOrderFulfilled : undefined,
        onConnect: handleConnect,
        onDisconnect: handleDisconnect,
        onError: handleError,
      });

      // Join NFT-specific room if specified
      if (options.nftContract && options.tokenId) {
        joinNFTRoom(options.nftContract, options.tokenId).catch((err) => {
          logWarning('Failed to join NFT room', 'useOrderSync', { error: err.message });
        });
      }

      // Update connected state after initial connection
      setState((prev) => ({
        ...prev,
        isConnected: isSocketConnected(),
      }));

      // Cleanup on unmount
      return () => {
        if (options.nftContract && options.tokenId) {
          leaveNFTRoom(options.nftContract, options.tokenId);
        }
        cleanup();
        disconnectOrderbookSocket();
      };
    } catch (err: any) {
      logWarning('Failed to initialize order sync', 'useOrderSync', { error: err.message });
      setState((prev) => ({
        ...prev,
        error: err,
      }));
    }
  }, [
    options.authToken,
    options.nftContract,
    options.tokenId,
    options.subscribeToMarketplace,
    handleOrderCreated,
    handleOrderCancelled,
    handleOrderFulfilled,
    handleConnect,
    handleDisconnect,
    handleError,
  ]);

  /**
   * Manually refresh connection
   */
  const refresh = useCallback(() => {
    disconnectOrderbookSocket();
    const socket = initializeOrderbookSocket(options.authToken);
    setState((prev) => ({
      ...prev,
      isConnected: isSocketConnected(),
    }));
  }, [options.authToken]);

  return {
    ...state,
    eventCount,
    refresh,
  };
}
