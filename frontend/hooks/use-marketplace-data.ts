/**
 * Marketplace Data Hook
 * 
 * Custom React hook for fetching and caching marketplace data with performance optimizations.
 * 
 * Features:
 * - Data caching with TTL
 * - Automatic refetching on cache expiration
 * - Debounced real-time updates
 * - Lazy loading for trade history
 * - Batch contract calls
 * - Optimistic UI updates
 * 
 * Requirements: All marketplace requirements
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  MarketplaceService,
  type Listing,
  type Offer,
  type TradeHistory,
  type TradingWindow,
  type MarketplaceEventHandler
} from '@/lib/marketplace-service';
import { getMarketplaceCache, type CacheKey, DEFAULT_TTL } from '@/lib/utils/marketplace-cache';
import { debounce } from '@/lib/utils/debounce';

interface CreatorTokenInfo {
  hasToken: boolean;
  tokenAddress?: string;
  name?: string;
  symbol?: string;
  tokenName?: string;
}

interface UseMarketplaceDataOptions {
  tokenId: string;
  auctionEndTime: number;
  meetingStartTime: number;
  creatorToken: CreatorTokenInfo;
  userAddress: string | null;
  isConnected: boolean;
  enableCache?: boolean;
  enableRealtime?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

interface MarketplaceData {
  listing: Listing | null;
  offers: Offer[];
  tradeHistory: TradeHistory[];
  tradingWindow: TradingWindow | null;
  userTokenBalance: string;
  isLoading: boolean;
  isRefreshing: boolean;
  error: Error | null;
}

interface UseMarketplaceDataReturn extends MarketplaceData {
  refresh: () => Promise<void>;
  refreshListing: () => Promise<void>;
  refreshOffers: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  clearCache: () => void;
  loadMoreHistory: () => Promise<void>;
  hasMoreHistory: boolean;
}

const HISTORY_PAGE_SIZE = 10;

/**
 * Custom hook for marketplace data with caching and performance optimizations
 */
export function useMarketplaceData(options: UseMarketplaceDataOptions): UseMarketplaceDataReturn {
  const {
    tokenId,
    auctionEndTime,
    meetingStartTime,
    creatorToken,
    userAddress,
    isConnected,
    enableCache = true,
    enableRealtime = true,
    autoRefresh = false,
    refreshInterval = 30000 // 30 seconds
  } = options;

  // State
  const [data, setData] = useState<MarketplaceData>({
    listing: null,
    offers: [],
    tradeHistory: [],
    tradingWindow: null,
    userTokenBalance: '0',
    isLoading: true,
    isRefreshing: false,
    error: null
  });

  const [historyPage, setHistoryPage] = useState(1);
  const [hasMoreHistory, setHasMoreHistory] = useState(true);

  // Refs
  const marketplaceService = useRef<MarketplaceService | null>(null);
  const cache = useRef(getMarketplaceCache());
  const refreshTimer = useRef<NodeJS.Timeout | null>(null);
  const isMounted = useRef(true);

  // Initialize marketplace service
  useEffect(() => {
    const initService = async () => {
      console.log('🔧 [useMarketplaceData] Starting service initialization...');
      try {
        console.log('🔧 [useMarketplaceData] Getting MarketplaceService instance...');
        const service = MarketplaceService.getInstance();
        console.log('🔧 [useMarketplaceData] Service instance obtained:', !!service);
        console.log('🔧 [useMarketplaceData] Is initialized?', service.isInitialized());
        
        if (!service.isInitialized()) {
          console.log('🔧 [useMarketplaceData] Calling service.initialize()...');
          await service.initialize();
          console.log('✅ [useMarketplaceData] Service initialized successfully');
        } else {
          console.log('✅ [useMarketplaceData] Service already initialized');
        }
        
        marketplaceService.current = service;
        console.log('✅ [useMarketplaceData] marketplaceService.current set:', !!marketplaceService.current);
      } catch (error) {
        console.error('❌ [useMarketplaceData] Failed to initialize marketplace service:', error);
        console.error('❌ [useMarketplaceData] Error details:', {
          message: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
          error
        });
        setData(prev => ({ ...prev, error: error as Error, isLoading: false }));
      }
    };

    initService();

    return () => {
      isMounted.current = false;
      if (refreshTimer.current) {
        clearInterval(refreshTimer.current);
      }
    };
  }, []);

  /**
   * Fetch listing with caching
   */
  const fetchListing = useCallback(async (useCache: boolean = true): Promise<Listing | null> => {
    if (!marketplaceService.current) return null;

    const cacheKey: CacheKey = `listing:${tokenId}`;

    // Check cache first
    if (useCache && enableCache) {
      const cached = cache.current.get<Listing>(cacheKey);
      if (cached) {
        console.log('📦 Using cached listing data');
        return cached;
      }
    }

    // Fetch from blockchain
    const listing = await marketplaceService.current.getListing(tokenId);
    
    // Cache the result
    if (enableCache && listing) {
      cache.current.set(cacheKey, listing, DEFAULT_TTL.LISTING);
    }

    return listing;
  }, [tokenId, enableCache]);

  /**
   * Fetch offers with caching
   */
  const fetchOffers = useCallback(async (useCache: boolean = true): Promise<Offer[]> => {
    if (!marketplaceService.current) return [];

    const cacheKey: CacheKey = `offers:${tokenId}`;

    // Check cache first
    if (useCache && enableCache) {
      const cached = cache.current.get<Offer[]>(cacheKey);
      if (cached) {
        console.log('📦 Using cached offers data');
        return cached;
      }
    }

    // Fetch from blockchain
    const offers = await marketplaceService.current.getOffers(tokenId);
    
    // Cache the result
    if (enableCache) {
      cache.current.set(cacheKey, offers, DEFAULT_TTL.OFFERS);
    }

    return offers;
  }, [tokenId, enableCache]);

  /**
   * Fetch trade history with pagination
   */
  const fetchHistory = useCallback(async (
    page: number = 1,
    useCache: boolean = true
  ): Promise<TradeHistory[]> => {
    if (!marketplaceService.current) return [];

    const cacheKey: CacheKey = `history:${tokenId}`;

    // Check cache first for full history
    if (useCache && enableCache && page === 1) {
      const cached = cache.current.get<TradeHistory[]>(cacheKey);
      if (cached) {
        console.log('📦 Using cached history data');
        return cached.slice(0, page * HISTORY_PAGE_SIZE);
      }
    }

    // Fetch from blockchain
    const history = await marketplaceService.current.getTradeHistory(tokenId);
    
    // Cache the full result
    if (enableCache) {
      cache.current.set(cacheKey, history, DEFAULT_TTL.HISTORY);
    }

    // Return paginated result
    return history.slice(0, page * HISTORY_PAGE_SIZE);
  }, [tokenId, enableCache]);

  /**
   * Fetch trading window with caching
   */
  const fetchTradingWindow = useCallback(async (useCache: boolean = true): Promise<TradingWindow | null> => {
    if (!marketplaceService.current) return null;

    const cacheKey: CacheKey = `window:${tokenId}`;

    // Check cache first
    if (useCache && enableCache) {
      const cached = cache.current.get<TradingWindow>(cacheKey);
      if (cached) {
        console.log('📦 Using cached trading window data');
        return cached;
      }
    }

    try {
      // Fetch from blockchain using the correct method signature
      const window = await marketplaceService.current.getTradingWindow(
        tokenId,
        auctionEndTime || 0,
        meetingStartTime || 0
      );
      
      // Cache the result with shorter TTL since it's time-sensitive
      if (enableCache) {
        cache.current.set(cacheKey, window, DEFAULT_TTL.WINDOW);
      }

      return window;
    } catch (error) {
      console.error('❌ Failed to fetch trading window:', error);
      return null;
    }
  }, [tokenId, auctionEndTime, meetingStartTime, enableCache]);

  /**
   * Fetch user token balance with caching
   */
  const fetchBalance = useCallback(async (useCache: boolean = true): Promise<string> => {
    console.log('🔍 [fetchBalance] START');
    console.log('🔍 [fetchBalance] marketplaceService exists:', !!marketplaceService.current);
    console.log('🔍 [fetchBalance] userAddress:', userAddress);
    console.log('🔍 [fetchBalance] isConnected:', isConnected);
    console.log('🔍 [fetchBalance] creatorToken:', creatorToken);
    console.log('🔍 [fetchBalance] creatorToken.tokenAddress:', creatorToken.tokenAddress);

    if (!marketplaceService.current || !userAddress || !isConnected) {
      console.warn('⚠️ [fetchBalance] Early return - missing requirements');
      return '0';
    }

    // Use tokenAddress from CreatorTokenInfo (not .address)
    const tokenAddress = creatorToken.tokenAddress;
    if (!tokenAddress) {
      console.warn('⚠️ [fetchBalance] No token address found in creatorToken');
      console.warn('⚠️ [fetchBalance] creatorToken object:', JSON.stringify(creatorToken, null, 2));
      return '0';
    }

    console.log('✅ [fetchBalance] Token address found:', tokenAddress);

    const cacheKey: CacheKey = `balance:${userAddress}:${tokenAddress}`;

    // Check cache first
    if (useCache && enableCache) {
      const cached = cache.current.get<string>(cacheKey);
      if (cached) {
        console.log('📦 [fetchBalance] Using cached balance data:', cached);
        return cached;
      }
    }

    console.log('🔄 [fetchBalance] Fetching from blockchain...');

    // Fetch from blockchain
    const balance = await marketplaceService.current.checkCreatorTokenBalance(
      userAddress as `0x${string}`,
      tokenAddress as `0x${string}`
    );
    
    console.log('✅ [fetchBalance] Balance received:', balance);

    // Cache the result
    if (enableCache) {
      cache.current.set(cacheKey, balance, DEFAULT_TTL.BALANCE);
      console.log('💾 [fetchBalance] Balance cached');
    }

    return balance;
  }, [userAddress, isConnected, creatorToken.tokenAddress, enableCache]);

  /**
   * Batch fetch all marketplace data
   */
  const fetchAllData = useCallback(async (useCache: boolean = true) => {
    if (!marketplaceService.current) return;

    setData(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Fetch trading window first to check if trading is active
      const window = await fetchTradingWindow(useCache);
      
      if (!window || !window.isActive) {
        setData(prev => ({
          ...prev,
          tradingWindow: window,
          isLoading: false
        }));
        return;
      }

      // Batch fetch all data in parallel
      const [listing, offers, history, balance] = await Promise.all([
        fetchListing(useCache),
        fetchOffers(useCache),
        fetchHistory(1, useCache),
        fetchBalance(useCache)
      ]);

      if (isMounted.current) {
        setData(prev => ({
          ...prev,
          listing,
          offers,
          tradeHistory: history,
          tradingWindow: window,
          userTokenBalance: balance,
          isLoading: false,
          error: null
        }));

        // Check if there's more history
        const fullHistory = await marketplaceService.current!.getTradeHistory(tokenId);
        setHasMoreHistory(fullHistory.length > HISTORY_PAGE_SIZE);
      }
    } catch (error) {
      console.error('Failed to fetch marketplace data:', error);
      if (isMounted.current) {
        setData(prev => ({
          ...prev,
          error: error as Error,
          isLoading: false
        }));
      }
    }
  }, [fetchListing, fetchOffers, fetchHistory, fetchTradingWindow, fetchBalance, tokenId]);

  /**
   * Refresh all data (bypass cache)
   */
  const refresh = useCallback(async () => {
    setData(prev => ({ ...prev, isRefreshing: true }));
    await fetchAllData(false);
    setData(prev => ({ ...prev, isRefreshing: false }));
  }, [fetchAllData]);

  /**
   * Refresh individual data sections
   */
  const refreshListing = useCallback(async () => {
    const listing = await fetchListing(false);
    setData(prev => ({ ...prev, listing }));
  }, [fetchListing]);

  const refreshOffers = useCallback(async () => {
    const offers = await fetchOffers(false);
    setData(prev => ({ ...prev, offers }));
  }, [fetchOffers]);

  const refreshHistory = useCallback(async () => {
    const history = await fetchHistory(historyPage, false);
    setData(prev => ({ ...prev, tradeHistory: history }));
  }, [fetchHistory, historyPage]);

  const refreshBalance = useCallback(async () => {
    const balance = await fetchBalance(false);
    setData(prev => ({ ...prev, userTokenBalance: balance }));
  }, [fetchBalance]);

  /**
   * Load more trade history
   */
  const loadMoreHistory = useCallback(async () => {
    if (!hasMoreHistory || !marketplaceService.current) return;

    const nextPage = historyPage + 1;
    const history = await fetchHistory(nextPage, false);
    
    setData(prev => ({ ...prev, tradeHistory: history }));
    setHistoryPage(nextPage);

    // Check if there's more
    const fullHistory = await marketplaceService.current.getTradeHistory(tokenId);
    setHasMoreHistory(fullHistory.length > nextPage * HISTORY_PAGE_SIZE);
  }, [hasMoreHistory, historyPage, fetchHistory, tokenId]);

  /**
   * Clear cache for this token
   */
  const clearCache = useCallback(() => {
    cache.current.clearToken(tokenId);
  }, [tokenId]);

  /**
   * Debounced refresh for real-time updates
   */
  const debouncedRefresh = useMemo(
    () => debounce(refresh, 2000),
    [refresh]
  );

  /**
   * Set up real-time event listeners
   */
  useEffect(() => {
    if (!marketplaceService.current || !enableRealtime) return;

    const handlers: MarketplaceEventHandler = {
      onListingCreated: () => {
        console.log('🔔 Listing created event received');
        clearCache();
        debouncedRefresh();
      },
      onOfferCreated: () => {
        console.log('🔔 Offer created event received');
        clearCache();
        debouncedRefresh();
      },
      onTradeExecuted: () => {
        console.log('🔔 Trade executed event received');
        clearCache();
        debouncedRefresh();
      },
      onListingCancelled: () => {
        console.log('🔔 Listing cancelled event received');
        clearCache();
        debouncedRefresh();
      },
      onOfferCancelled: () => {
        console.log('🔔 Offer cancelled event received');
        clearCache();
        debouncedRefresh();
      }
    };

    marketplaceService.current.setupEventListeners(handlers, tokenId);

    return () => {
      if (marketplaceService.current) {
        marketplaceService.current.removeEventListeners();
      }
    };
  }, [tokenId, enableRealtime, clearCache, debouncedRefresh]);

  /**
   * Initial data fetch - runs after service is initialized
   */
  useEffect(() => {
    if (marketplaceService.current) {
      console.log('🔄 [useMarketplaceData] Fetching initial marketplace data...');
      fetchAllData(true).then(() => {
        console.log('✅ [useMarketplaceData] Initial data fetch complete');
      });
    }
  }, [fetchAllData]);

  /**
   * Auto-refresh interval
   */
  useEffect(() => {
    if (!autoRefresh) return;

    refreshTimer.current = setInterval(() => {
      console.log('🔄 Auto-refreshing marketplace data...');
      refresh();
    }, refreshInterval);

    return () => {
      if (refreshTimer.current) {
        clearInterval(refreshTimer.current);
      }
    };
  }, [autoRefresh, refreshInterval, refresh]);

  return {
    ...data,
    refresh,
    refreshListing,
    refreshOffers,
    refreshHistory,
    refreshBalance,
    clearCache,
    loadMoreHistory,
    hasMoreHistory
  };
}
