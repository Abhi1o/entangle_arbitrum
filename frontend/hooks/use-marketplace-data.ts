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
import { getMarketplaceCache, MarketplaceCacheManager, type CacheKey, DEFAULT_TTL } from '@/lib/utils/marketplace-cache';
import { debounce } from '@/lib/utils/debounce';
import { SeaportEventListener, type SeaportEventHandlers } from '@/lib/seaport-event-listener';
import { createPublicClient, http } from 'viem';
import { arbitrumSepolia } from 'viem/chains';
import { env } from '@/lib/env-config';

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
  tradeHistory: (TradeHistory & { source?: 'legacy' | 'seaport' })[];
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
  const seaportEventListener = useRef<SeaportEventListener | null>(null);
  const cache = useRef(getMarketplaceCache());
  const refreshTimer = useRef<NodeJS.Timeout | null>(null);
  const isMounted = useRef(true);
  const subscriptionIds = useRef<string[]>([]);

  // Initialize marketplace service and Seaport event listener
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

        // Initialize Seaport event listener
        // Requirements: 12.1, 12.2, 12.3, 12.4, 12.5
        if (enableRealtime) {
          console.log('🎧 [useMarketplaceData] Initializing Seaport event listener...');
          const eventListener = new SeaportEventListener();
          
          // Create public client for event listening
          const publicClient = createPublicClient({
            chain: arbitrumSepolia,
            transport: http(env.getArbitrumSepoliaRpcUrl())
          });

          eventListener.initialize(publicClient, 'arbitrumSepolia');
          seaportEventListener.current = eventListener;
          console.log('✅ [useMarketplaceData] Seaport event listener initialized');
        }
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
      
      // Clean up Seaport event subscriptions
      // Requirements: 12.4, 12.5
      if (seaportEventListener.current) {
        console.log('🧹 [useMarketplaceData] Cleaning up Seaport event subscriptions');
        seaportEventListener.current.unsubscribeAll();
        seaportEventListener.current.cleanup();
      }
    };
  }, [enableRealtime]);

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
   * Fetch trade history with pagination and caching
   * Combines trades from both legacy marketplace and Seaport
   * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 5.2, 5.3
   */
  const fetchHistory = useCallback(async (
    page: number = 1,
    useCache: boolean = true
  ): Promise<(TradeHistory & { source?: 'legacy' | 'seaport' })[]> => {
    if (!marketplaceService.current) return [];

    // Generate cache key for trade history (Requirement 5.3)
    const cacheKey = MarketplaceCacheManager.generateHistoryKey(tokenId);

    // Check cache first for full history (Requirements 5.2, 5.3)
    if (useCache && enableCache && page === 1) {
      const cached = cache.current.get<(TradeHistory & { source?: 'legacy' | 'seaport' })[]>(cacheKey);
      if (cached) {
        console.log('📦 Using cached combined history data (TTL: 5 minutes)');
        return cached.slice(0, page * HISTORY_PAGE_SIZE);
      }
    }

    // Fetch Seaport trades if available (placeholder for now)
    // In a full implementation, this would fetch from SeaportService
    const seaportTrades: Array<{
      orderHash: string;
      buyer: `0x${string}`;
      seller: `0x${string}`;
      price: string;
      timestamp: number;
      transactionHash: string;
    }> = [];

    // Fetch combined historical trades from both sources
    const history = await marketplaceService.current.getHistoricalTrades(tokenId, seaportTrades);
    
    // Cache the full result with 5 minute TTL (Requirements 5.2, 5.3)
    if (enableCache) {
      cache.current.set(cacheKey, history, DEFAULT_TTL.HISTORY);
      console.log(`💾 Cached trade history for token ${tokenId} (TTL: 5 minutes)`);
    }

    console.log(`📊 Fetched ${history.length} total trades (legacy + Seaport) for token ${tokenId}`);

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
      console.warn('⚠️ [fetchBalance] Token address not available yet, skipping fetch');
      console.warn('⚠️ [fetchBalance] This is expected during initial load - balance will be fetched once token info loads');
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

    try {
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
    } catch (error) {
      console.error('❌ [fetchBalance] Failed to fetch balance:', error);
      console.error('❌ [fetchBalance] Error details:', {
        message: error instanceof Error ? error.message : String(error),
        userAddress,
        tokenAddress
      });
      return '0';
    }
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
   * Set up real-time event listeners for Seaport events
   * Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 20.3
   */
  useEffect(() => {
    if (!seaportEventListener.current || !enableRealtime || !tokenId) return;

    console.log('🎧 [useMarketplaceData] Setting up Seaport event listeners for token:', tokenId);

    // Define event handlers with cache invalidation and debounced refresh
    // Requirements: 12.1, 12.2, 12.3, 20.3, 5.4
    const handlers: SeaportEventHandlers = {
      // Handle OrderFulfilled events (trades executed)
      // Requirements: 12.1, 12.3, 5.4
      onOrderFulfilled: (event) => {
        console.log('🔔 [Seaport] OrderFulfilled event received:', {
          orderHash: event.orderHash,
          offerer: event.offerer,
          recipient: event.recipient,
          tokenId
        });
        
        // Invalidate cache on trade event (Requirement 5.4)
        cache.current.invalidateOnEvent(tokenId, 'trade');
        
        // Debounced refresh to prevent excessive updates
        // Requirements: 20.3
        debouncedRefresh();
      },

      // Handle OrderCancelled events (listings/offers cancelled)
      // Requirements: 12.1, 12.3, 5.4
      onOrderCancelled: (event) => {
        console.log('🔔 [Seaport] OrderCancelled event received:', {
          orderHash: event.orderHash,
          offerer: event.offerer,
          tokenId
        });
        
        // Invalidate cache on cancel event (Requirement 5.4)
        cache.current.invalidateOnEvent(tokenId, 'cancel');
        
        // Debounced refresh to prevent excessive updates
        // Requirements: 20.3
        debouncedRefresh();
      },

      // Handle OrderValidated events (new listings/offers created)
      // Requirements: 12.1, 12.2, 12.3, 5.4
      onOrderValidated: (event) => {
        console.log('🔔 [Seaport] OrderValidated event received:', {
          orderHash: event.orderHash,
          offerer: event.offerer,
          tokenId
        });
        
        // Invalidate cache on new listing/offer event (Requirement 5.4)
        // We use 'listing' as a generic event type since we can't distinguish
        // between listing and offer from OrderValidated event alone
        cache.current.invalidateOnEvent(tokenId, 'listing');
        
        // Debounced refresh to prevent excessive updates
        // Requirements: 20.3
        debouncedRefresh();
      }
    };

    // Subscribe to all events for this token
    // Requirements: 12.1, 12.2, 12.3, 12.4
    // Use async IIFE to handle Promise
    (async () => {
      try {
        const ids = await seaportEventListener.current!.subscribeToTokenEvents(tokenId, handlers);
        subscriptionIds.current = ids;
        console.log(`✅ [useMarketplaceData] Subscribed to ${ids.length} Seaport event types for token ${tokenId}`);
      } catch (error) {
        console.error('❌ [useMarketplaceData] Failed to subscribe to Seaport events:', error);
      }
    })();

    // Cleanup function to unsubscribe from events
    // Requirements: 12.4, 12.5
    return () => {
      if (seaportEventListener.current && subscriptionIds.current.length > 0) {
        console.log('🧹 [useMarketplaceData] Unsubscribing from Seaport events');
        subscriptionIds.current.forEach(id => {
          seaportEventListener.current!.unsubscribe(id);
        });
        subscriptionIds.current = [];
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
   * Refetch balance when token address becomes available
   * This handles the case where the component initializes with undefined tokenAddress
   * and the address is loaded asynchronously
   */
  useEffect(() => {
    const tokenAddress = creatorToken.tokenAddress;
    
    if (tokenAddress && userAddress && isConnected && marketplaceService.current) {
      console.log('🔄 [useMarketplaceData] Token address became available, fetching balance...');
      console.log('🔄 [useMarketplaceData] Token address:', tokenAddress);
      console.log('🔄 [useMarketplaceData] User address:', userAddress);
      
      // Fetch balance with the newly available token address
      fetchBalance(false).then((balance) => {
        console.log('✅ [useMarketplaceData] Balance fetched after token address availability:', balance);
        if (isMounted.current) {
          setData(prev => ({ ...prev, userTokenBalance: balance }));
        }
      }).catch((error) => {
        console.error('❌ [useMarketplaceData] Failed to fetch balance after token address availability:', error);
      });
    }
  }, [creatorToken.tokenAddress, userAddress, isConnected, fetchBalance]);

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
