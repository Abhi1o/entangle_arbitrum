/**
 * useOrderbook Hook
 *
 * Comprehensive hook for fetching and managing orders from the backend orderbook.
 * Provides methods for querying listings, offers, and user orders.
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getListing,
  getOffers,
  getUserListings,
  getUserOffers,
  getMarketplaceOrders,
  cancelOrder,
  type Order,
  type GetOffersOptions,
  type GetMarketplaceOrdersOptions,
} from '@/lib/orderbook-api';
import { logError, logInfo } from '@/lib/error-logger';
import { toast } from 'sonner';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface OrderbookFilters {
  nftContract?: string;
  tokenId?: string;
  orderType?: 'listing' | 'offer';
  onlyActive?: boolean;
}

export interface OrderbookState {
  listing: Order | null;
  offers: Order[];
  userListings: Order[];
  userOffers: Order[];
  marketplaceOrders: Order[];
  isLoading: boolean;
  error: string | null;
}

// ============================================================================
// HOOK
// ============================================================================

export function useOrderbook(filters?: OrderbookFilters) {
  const [state, setState] = useState<OrderbookState>({
    listing: null,
    offers: [],
    userListings: [],
    userOffers: [],
    marketplaceOrders: [],
    isLoading: false,
    error: null,
  });

  /**
   * Fetch active listing for a specific NFT
   */
  const fetchListing = useCallback(async (tokenId: string, nftContract: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      logInfo('Fetching listing', 'useOrderbook', { tokenId, nftContract });
      const listing = await getListing(tokenId, nftContract);
      setState((prev) => ({ ...prev, listing, isLoading: false }));
      return listing;
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to fetch listing';
      logError('Failed to fetch listing', 'useOrderbook', { error: err });
      setState((prev) => ({ ...prev, error: errorMsg, isLoading: false }));
      return null;
    }
  }, []);

  /**
   * Fetch all offers for a specific NFT
   */
  const fetchOffers = useCallback(
    async (tokenId: string, nftContract: string, options?: GetOffersOptions) => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        logInfo('Fetching offers', 'useOrderbook', { tokenId, nftContract, options });
        const result = await getOffers(tokenId, nftContract, options);
        setState((prev) => ({ ...prev, offers: result.offers, isLoading: false }));
        return result;
      } catch (err: any) {
        const errorMsg = err.message || 'Failed to fetch offers';
        logError('Failed to fetch offers', 'useOrderbook', { error: err });
        setState((prev) => ({ ...prev, error: errorMsg, isLoading: false }));
        return { offers: [], total: 0 };
      }
    },
    []
  );

  /**
   * Fetch user's active listings
   */
  const fetchUserListings = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      logInfo('Fetching user listings', 'useOrderbook');
      const listings = await getUserListings();
      setState((prev) => ({ ...prev, userListings: listings, isLoading: false }));
      return listings;
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to fetch user listings';
      logError('Failed to fetch user listings', 'useOrderbook', { error: err });
      setState((prev) => ({ ...prev, error: errorMsg, isLoading: false }));
      return [];
    }
  }, []);

  /**
   * Fetch user's active offers
   */
  const fetchUserOffers = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      logInfo('Fetching user offers', 'useOrderbook');
      const offers = await getUserOffers();
      setState((prev) => ({ ...prev, userOffers: offers, isLoading: false }));
      return offers;
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to fetch user offers';
      logError('Failed to fetch user offers', 'useOrderbook', { error: err });
      setState((prev) => ({ ...prev, error: errorMsg, isLoading: false }));
      return [];
    }
  }, []);

  /**
   * Fetch marketplace orders with filters
   */
  const fetchMarketplaceOrders = useCallback(async (options?: GetMarketplaceOrdersOptions) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      logInfo('Fetching marketplace orders', 'useOrderbook', options);
      const result = await getMarketplaceOrders(options);
      setState((prev) => ({ ...prev, marketplaceOrders: result.orders, isLoading: false }));
      return result;
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to fetch marketplace orders';
      logError('Failed to fetch marketplace orders', 'useOrderbook', { error: err });
      setState((prev) => ({ ...prev, error: errorMsg, isLoading: false }));
      return { orders: [], total: 0 };
    }
  }, []);

  /**
   * Cancel an order
   */
  const cancel = useCallback(async (orderHash: string, reason?: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      logInfo('Cancelling order', 'useOrderbook', { orderHash, reason });
      await cancelOrder(orderHash, { reason });
      toast.success('Order cancelled successfully');
      setState((prev) => ({ ...prev, isLoading: false }));
      return true;
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to cancel order';
      logError('Failed to cancel order', 'useOrderbook', { error: err });
      setState((prev) => ({ ...prev, error: errorMsg, isLoading: false }));
      toast.error(errorMsg);
      return false;
    }
  }, []);

  /**
   * Refresh all data based on filters
   */
  const refresh = useCallback(async () => {
    if (filters?.tokenId && filters?.nftContract) {
      await Promise.all([
        fetchListing(filters.tokenId, filters.nftContract),
        fetchOffers(filters.tokenId, filters.nftContract),
      ]);
    }

    await Promise.all([fetchUserListings(), fetchUserOffers()]);

    if (!filters?.tokenId && !filters?.nftContract) {
      await fetchMarketplaceOrders({
        orderType: filters?.orderType,
      });
    }
  }, [filters, fetchListing, fetchOffers, fetchUserListings, fetchUserOffers, fetchMarketplaceOrders]);

  /**
   * Auto-fetch on mount if filters are provided
   */
  useEffect(() => {
    if (filters?.tokenId && filters?.nftContract) {
      fetchListing(filters.tokenId, filters.nftContract);
      fetchOffers(filters.tokenId, filters.nftContract);
    }
  }, [filters?.tokenId, filters?.nftContract, fetchListing, fetchOffers]);

  return {
    // State
    ...state,

    // Fetch methods
    fetchListing,
    fetchOffers,
    fetchUserListings,
    fetchUserOffers,
    fetchMarketplaceOrders,

    // Actions
    cancelOrder: cancel,
    refresh,
  };
}
