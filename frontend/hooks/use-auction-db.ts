/**
 * Custom hook for fetching auction data from database
 * Handles pagination, loading states, and error handling
 */

import { useState, useCallback, useEffect } from 'react';
import { 
  fetchActiveAuctions, 
  fetchEndedAuctions, 
  transformDBAuctionToFrontend,
  type DBAuction 
} from '@/lib/services/auction-db-service';

interface UseAuctionDBOptions {
  initialLimit?: number;
  autoLoad?: boolean;
}

interface AuctionState {
  auctions: any[];
  loading: boolean;
  error: string | null;
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export function useActiveAuctions(options: UseAuctionDBOptions = {}) {
  const { initialLimit = 20, autoLoad = true } = options;

  const [state, setState] = useState<AuctionState>({
    auctions: [],
    loading: false,
    error: null,
    pagination: {
      total: 0,
      limit: initialLimit,
      offset: 0,
      hasMore: false,
    },
  });

  const loadAuctions = useCallback(async (offset: number = 0, limit?: number) => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const actualLimit = limit || initialLimit;
      const response = await fetchActiveAuctions(actualLimit, offset);

      if (!response.success) {
        throw new Error('error' in response ? response.error : 'Failed to fetch auctions');
      }

      // Transform database auctions to frontend format
      const transformedAuctions = response.auctions.map(transformDBAuctionToFrontend);

      setState({
        auctions: transformedAuctions,
        loading: false,
        error: null,
        pagination: response.pagination,
      });

      console.log('✅ Active auctions loaded:', transformedAuctions.length);
    } catch (error) {
      console.error('❌ Error loading active auctions:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load auctions',
      }));
    }
  }, [initialLimit]);

  const loadMore = useCallback(async () => {
    setState(prev => {
      if (!prev.pagination.hasMore || prev.loading) return prev;

      const newOffset = prev.pagination.offset + prev.pagination.limit;
      
      // Start loading
      fetchActiveAuctions(prev.pagination.limit, newOffset)
        .then(response => {
          if (!response.success) {
            throw new Error('error' in response ? response.error : 'Failed to fetch more auctions');
          }

          const transformedAuctions = response.auctions.map(transformDBAuctionToFrontend);

          setState(current => ({
            ...current,
            auctions: [...current.auctions, ...transformedAuctions],
            loading: false,
            pagination: response.pagination,
          }));

          console.log('✅ More active auctions loaded:', transformedAuctions.length);
        })
        .catch(error => {
          console.error('❌ Error loading more auctions:', error);
          setState(current => ({
            ...current,
            loading: false,
            error: error instanceof Error ? error.message : 'Failed to load more auctions',
          }));
        });

      return { ...prev, loading: true };
    });
  }, []);

  const refresh = useCallback(() => {
    loadAuctions(0);
  }, [loadAuctions]);

  // Auto-load on mount if enabled
  useEffect(() => {
    if (autoLoad) {
      loadAuctions(0);
    }
  }, [autoLoad]); // Only run on mount

  return {
    auctions: state.auctions,
    loading: state.loading,
    error: state.error,
    pagination: state.pagination,
    loadMore,
    refresh,
    loadAuctions,
  };
}

export function useEndedAuctions(options: UseAuctionDBOptions = {}) {
  const { initialLimit = 20, autoLoad = false } = options;

  const [state, setState] = useState<AuctionState>({
    auctions: [],
    loading: false,
    error: null,
    pagination: {
      total: 0,
      limit: initialLimit,
      offset: 0,
      hasMore: false,
    },
  });

  const loadAuctions = useCallback(async (offset: number = 0, limit?: number) => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const actualLimit = limit || initialLimit;
      const response = await fetchEndedAuctions(actualLimit, offset);

      if (!response.success) {
        throw new Error('error' in response ? response.error : 'Failed to fetch ended auctions');
      }

      // Transform database auctions to frontend format
      const transformedAuctions = response.auctions.map(transformDBAuctionToFrontend);

      setState({
        auctions: transformedAuctions,
        loading: false,
        error: null,
        pagination: response.pagination,
      });

      console.log('✅ Ended auctions loaded:', transformedAuctions.length);
    } catch (error) {
      console.error('❌ Error loading ended auctions:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load ended auctions',
      }));
    }
  }, [initialLimit]);

  const loadMore = useCallback(async () => {
    setState(prev => {
      if (!prev.pagination.hasMore || prev.loading) return prev;

      const newOffset = prev.pagination.offset + prev.pagination.limit;
      
      // Start loading
      fetchEndedAuctions(prev.pagination.limit, newOffset)
        .then(response => {
          if (!response.success) {
            throw new Error('error' in response ? response.error : 'Failed to fetch more ended auctions');
          }

          const transformedAuctions = response.auctions.map(transformDBAuctionToFrontend);

          setState(current => ({
            ...current,
            auctions: [...current.auctions, ...transformedAuctions],
            loading: false,
            pagination: response.pagination,
          }));

          console.log('✅ More ended auctions loaded:', transformedAuctions.length);
        })
        .catch(error => {
          console.error('❌ Error loading more ended auctions:', error);
          setState(current => ({
            ...current,
            loading: false,
            error: error instanceof Error ? error.message : 'Failed to load more ended auctions',
          }));
        });

      return { ...prev, loading: true };
    });
  }, []);

  const refresh = useCallback(() => {
    loadAuctions(0);
  }, [loadAuctions]);

  // Auto-load on mount if enabled
  useEffect(() => {
    if (autoLoad) {
      loadAuctions(0);
    }
  }, [autoLoad]); // Only run on mount

  return {
    auctions: state.auctions,
    loading: state.loading,
    error: state.error,
    pagination: state.pagination,
    loadMore,
    refresh,
    loadAuctions,
  };
}
