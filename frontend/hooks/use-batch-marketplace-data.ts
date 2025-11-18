/**
 * Batch Marketplace Data Hook
 * 
 * Custom React hook for efficiently fetching marketplace data using batch operations.
 * Optimizes performance by fetching multiple orders and approvals in parallel.
 * 
 * Features:
 * - Batch order fetching
 * - Batch approval checking
 * - Paginated offer lists
 * - Lazy-loaded trade history
 * - Optimized for large datasets
 * 
 * Requirements: 20.1, 20.2, 20.5
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { SeaportService, type OrderHash, type SeaportOrder } from '@/lib/seaport-service';
import type { Address } from '@/lib/seaport-para-adapter';

interface UseBatchMarketplaceDataOptions {
  orderHashes?: OrderHash[];
  tokenIds?: string[];
  nftContract?: Address;
  enabled?: boolean;
}

interface BatchMarketplaceData {
  orders: Map<OrderHash, SeaportOrder | null>;
  nftApprovals: Map<string, boolean>;
  orderStatuses: Map<OrderHash, string>;
  isLoading: boolean;
  error: Error | null;
}

interface UseBatchMarketplaceDataReturn extends BatchMarketplaceData {
  refetch: () => Promise<void>;
  fetchOrders: (hashes: OrderHash[]) => Promise<void>;
  checkNFTApprovals: (tokenIds: string[]) => Promise<void>;
  checkOrderStatuses: (hashes: OrderHash[]) => Promise<void>;
}

/**
 * Hook for batch fetching marketplace data
 * 
 * Requirements: 20.1, 20.2
 */
export function useBatchMarketplaceData(
  options: UseBatchMarketplaceDataOptions
): UseBatchMarketplaceDataReturn {
  const {
    orderHashes = [],
    tokenIds = [],
    nftContract,
    enabled = true
  } = options;

  const [data, setData] = useState<BatchMarketplaceData>({
    orders: new Map(),
    nftApprovals: new Map(),
    orderStatuses: new Map(),
    isLoading: false,
    error: null
  });

  const seaportService = useRef<SeaportService | null>(null);
  const isMounted = useRef(true);

  // Initialize Seaport service
  useEffect(() => {
    seaportService.current = new SeaportService();
    
    return () => {
      isMounted.current = false;
    };
  }, []);

  /**
   * Batch fetch orders
   * Requirements: 20.1, 20.2
   */
  const fetchOrders = useCallback(async (hashes: OrderHash[]) => {
    if (!seaportService.current || hashes.length === 0) return;

    try {
      console.log(`📦 Batch fetching ${hashes.length} orders...`);
      
      const orders = await seaportService.current.batchGetOrders(hashes);
      
      if (isMounted.current) {
        setData(prev => {
          const newOrders = new Map(prev.orders);
          hashes.forEach((hash, index) => {
            newOrders.set(hash, orders[index]);
          });
          return { ...prev, orders: newOrders };
        });
      }

      console.log(`✅ Batch fetched ${orders.filter(o => o !== null).length} orders`);
    } catch (error) {
      console.error('❌ Failed to batch fetch orders:', error);
      if (isMounted.current) {
        setData(prev => ({ ...prev, error: error as Error }));
      }
    }
  }, []);

  /**
   * Batch check NFT approvals
   * Requirements: 20.1, 20.2
   */
  const checkNFTApprovals = useCallback(async (tokenIds: string[]) => {
    if (!seaportService.current || !nftContract || tokenIds.length === 0) return;

    try {
      console.log(`🔍 Batch checking ${tokenIds.length} NFT approvals...`);
      
      const approvals = await seaportService.current.batchCheckNFTApprovals(
        nftContract,
        tokenIds
      );
      
      if (isMounted.current) {
        setData(prev => ({
          ...prev,
          nftApprovals: new Map([...prev.nftApprovals, ...approvals])
        }));
      }

      console.log(`✅ Batch checked ${approvals.size} NFT approvals`);
    } catch (error) {
      console.error('❌ Failed to batch check NFT approvals:', error);
      if (isMounted.current) {
        setData(prev => ({ ...prev, error: error as Error }));
      }
    }
  }, [nftContract]);

  /**
   * Batch check order statuses
   * Requirements: 20.1, 20.2
   */
  const checkOrderStatuses = useCallback(async (hashes: OrderHash[]) => {
    if (!seaportService.current || hashes.length === 0) return;

    try {
      console.log(`🔍 Batch checking ${hashes.length} order statuses...`);
      
      const statuses = await seaportService.current.batchGetOrderStatuses(hashes);
      
      if (isMounted.current) {
        setData(prev => ({
          ...prev,
          orderStatuses: new Map([...prev.orderStatuses, ...statuses])
        }));
      }

      console.log(`✅ Batch checked ${statuses.size} order statuses`);
    } catch (error) {
      console.error('❌ Failed to batch check order statuses:', error);
      if (isMounted.current) {
        setData(prev => ({ ...prev, error: error as Error }));
      }
    }
  }, []);

  /**
   * Refetch all data
   */
  const refetch = useCallback(async () => {
    if (!enabled) return;

    setData(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      await Promise.all([
        orderHashes.length > 0 ? fetchOrders(orderHashes) : Promise.resolve(),
        tokenIds.length > 0 && nftContract ? checkNFTApprovals(tokenIds) : Promise.resolve(),
        orderHashes.length > 0 ? checkOrderStatuses(orderHashes) : Promise.resolve()
      ]);
    } finally {
      if (isMounted.current) {
        setData(prev => ({ ...prev, isLoading: false }));
      }
    }
  }, [enabled, orderHashes, tokenIds, nftContract, fetchOrders, checkNFTApprovals, checkOrderStatuses]);

  // Initial fetch
  useEffect(() => {
    if (enabled && seaportService.current) {
      refetch();
    }
  }, [enabled, refetch]);

  return {
    ...data,
    refetch,
    fetchOrders,
    checkNFTApprovals,
    checkOrderStatuses
  };
}

/**
 * Hook for paginated offers
 * 
 * Requirements: 20.5
 */
interface UsePaginatedOffersOptions {
  tokenId: string;
  pageSize?: number;
  enabled?: boolean;
}

interface UsePaginatedOffersReturn {
  offers: SeaportOrder[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  isLoading: boolean;
  error: Error | null;
  nextPage: () => void;
  previousPage: () => void;
  goToPage: (page: number) => void;
  refresh: () => Promise<void>;
}

export function usePaginatedOffers(
  options: UsePaginatedOffersOptions
): UsePaginatedOffersReturn {
  const {
    tokenId,
    pageSize = 10,
    enabled = true
  } = options;

  const [state, setState] = useState({
    offers: [] as SeaportOrder[],
    page: 1,
    pageSize,
    totalCount: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
    isLoading: false,
    error: null as Error | null
  });

  const seaportService = useRef<SeaportService | null>(null);
  const isMounted = useRef(true);

  // Initialize Seaport service
  useEffect(() => {
    seaportService.current = new SeaportService();
    
    return () => {
      isMounted.current = false;
    };
  }, []);

  /**
   * Fetch offers for current page
   */
  const fetchPage = useCallback(async (page: number) => {
    if (!seaportService.current || !enabled) return;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      console.log(`📄 Fetching offers page ${page}...`);
      
      const result = await seaportService.current.getPaginatedOffers(
        tokenId,
        page,
        pageSize
      );
      
      if (isMounted.current) {
        setState(prev => ({
          ...prev,
          ...result,
          isLoading: false
        }));
      }

      console.log(`✅ Fetched page ${page} (${result.offers.length} offers)`);
    } catch (error) {
      console.error('❌ Failed to fetch paginated offers:', error);
      if (isMounted.current) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: error as Error
        }));
      }
    }
  }, [tokenId, pageSize, enabled]);

  /**
   * Navigate to next page
   */
  const nextPage = useCallback(() => {
    if (state.hasNextPage) {
      fetchPage(state.page + 1);
    }
  }, [state.hasNextPage, state.page, fetchPage]);

  /**
   * Navigate to previous page
   */
  const previousPage = useCallback(() => {
    if (state.hasPreviousPage) {
      fetchPage(state.page - 1);
    }
  }, [state.hasPreviousPage, state.page, fetchPage]);

  /**
   * Navigate to specific page
   */
  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= state.totalPages) {
      fetchPage(page);
    }
  }, [state.totalPages, fetchPage]);

  /**
   * Refresh current page
   */
  const refresh = useCallback(async () => {
    await fetchPage(state.page);
  }, [state.page, fetchPage]);

  // Initial fetch
  useEffect(() => {
    if (enabled && seaportService.current && tokenId) {
      fetchPage(1);
    }
  }, [enabled, tokenId, fetchPage]);

  return {
    ...state,
    nextPage,
    previousPage,
    goToPage,
    refresh
  };
}

/**
 * Hook for lazy-loaded trade history
 * 
 * Requirements: 20.5
 */
interface UseLazyTradeHistoryOptions {
  tokenId: string;
  pageSize?: number;
  enabled?: boolean;
}

interface UseLazyTradeHistoryReturn {
  trades: Array<{
    orderHash: OrderHash;
    buyer: Address;
    seller: Address;
    price: string;
    timestamp: number;
    transactionHash: string;
  }>;
  page: number;
  totalCount: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: Error | null;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useLazyTradeHistory(
  options: UseLazyTradeHistoryOptions
): UseLazyTradeHistoryReturn {
  const {
    tokenId,
    pageSize = 10,
    enabled = true
  } = options;

  const [state, setState] = useState({
    trades: [] as Array<{
      orderHash: OrderHash;
      buyer: Address;
      seller: Address;
      price: string;
      timestamp: number;
      transactionHash: string;
    }>,
    page: 1,
    totalCount: 0,
    hasMore: false,
    isLoading: false,
    isLoadingMore: false,
    error: null as Error | null
  });

  const seaportService = useRef<SeaportService | null>(null);
  const isMounted = useRef(true);

  // Initialize Seaport service
  useEffect(() => {
    seaportService.current = new SeaportService();
    
    return () => {
      isMounted.current = false;
    };
  }, []);

  /**
   * Load more trades (append to existing)
   */
  const loadMore = useCallback(async () => {
    if (!seaportService.current || !enabled || !state.hasMore) return;

    setState(prev => ({ ...prev, isLoadingMore: true, error: null }));

    try {
      const nextPage = state.page + 1;
      console.log(`📜 Loading more trades (page ${nextPage})...`);
      
      const result = await seaportService.current.getPaginatedTradeHistory(
        tokenId,
        nextPage,
        pageSize
      );
      
      if (isMounted.current) {
        setState(prev => ({
          ...prev,
          trades: [...prev.trades, ...result.trades],
          page: nextPage,
          totalCount: result.totalCount,
          hasMore: result.hasNextPage,
          isLoadingMore: false
        }));
      }

      console.log(`✅ Loaded ${result.trades.length} more trades`);
    } catch (error) {
      console.error('❌ Failed to load more trades:', error);
      if (isMounted.current) {
        setState(prev => ({
          ...prev,
          isLoadingMore: false,
          error: error as Error
        }));
      }
    }
  }, [tokenId, pageSize, enabled, state.hasMore, state.page]);

  /**
   * Refresh from beginning
   */
  const refresh = useCallback(async () => {
    if (!seaportService.current || !enabled) return;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      console.log('🔄 Refreshing trade history...');
      
      const result = await seaportService.current.getPaginatedTradeHistory(
        tokenId,
        1,
        pageSize
      );
      
      if (isMounted.current) {
        setState(prev => ({
          ...prev,
          trades: result.trades,
          page: 1,
          totalCount: result.totalCount,
          hasMore: result.hasNextPage,
          isLoading: false
        }));
      }

      console.log(`✅ Refreshed trade history (${result.trades.length} trades)`);
    } catch (error) {
      console.error('❌ Failed to refresh trade history:', error);
      if (isMounted.current) {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: error as Error
        }));
      }
    }
  }, [tokenId, pageSize, enabled]);

  // Initial load
  useEffect(() => {
    if (enabled && seaportService.current && tokenId) {
      refresh();
    }
  }, [enabled, tokenId, refresh]);

  return {
    ...state,
    loadMore,
    refresh
  };
}
