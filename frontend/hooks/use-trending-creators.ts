"use client"
import { useState, useEffect, useCallback, useRef } from 'react';
import { CreatorTokenService } from '@/lib/contract/creator-token-service';
import { usePara } from '@/components/providers/para-provider';
import { useCreatorTrading } from './use-creator-trading';

interface TrendingCreator {
  id: string;
  name: string;
  symbol: string;
  price: string;
  change: number;
  changePercent: string;
  avatar: string;
  verified: boolean;
  rank?: number;
  tokenAddress?: string; // Add token address for swap integration
  hasPool?: boolean; // Add pool availability flag
}

interface UseTrendingCreatorsReturn {
  trendingCreators: TrendingCreator[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useTrendingCreators = (limit: number = 7): UseTrendingCreatorsReturn => {
  const [trendingCreators, setTrendingCreators] = useState<TrendingCreator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Cache to prevent duplicate fetches
  const fetchCacheRef = useRef<{
    lastFetch: number;
    data: TrendingCreator[];
    serviceId: string | null;
  }>({
    lastFetch: 0,
    data: [],
    serviceId: null
  });

  // Track if initial fetch has been triggered to prevent multiple calls
  const hasFetchedRef = useRef(false);

  const CACHE_DURATION = 30000; // 30 seconds cache

  // Get wallet connection from Para
  const { isConnected, address } = usePara();

  // Use the trading hook for better integration
  const { tokenService, isInitializing } = useCreatorTrading();

  // No more mock data - we use real data from smart contracts

  const fetchTrendingCreators = useCallback(async (forceRefresh = false) => {
    try {
      // Check cache first
      const now = Date.now();
      const serviceId = tokenService ? 'ready' : 'not-ready';

      if (!forceRefresh &&
          fetchCacheRef.current.serviceId === serviceId &&
          fetchCacheRef.current.lastFetch > 0 &&
          now - fetchCacheRef.current.lastFetch < CACHE_DURATION &&
          fetchCacheRef.current.data.length > 0) {
        console.log('📦 Using cached trending creators data');
        setTrendingCreators(fetchCacheRef.current.data.slice(0, limit));
        setIsLoading(false);
        hasFetchedRef.current = true;
        return;
      }

      // Prevent duplicate fetches (unless forcing refresh)
      if (!forceRefresh && hasFetchedRef.current && !tokenService) {
        console.log('⏭️ Skipping duplicate fetch - already fetching or fetched');
        return;
      }

      setIsLoading(true);
      setError(null);
      hasFetchedRef.current = true;
      
      console.log('🔍 Fetching ALL available creator tokens for trading...');
      console.log('📊 Wallet connected:', isConnected);
      console.log('📊 Wallet address:', address);
      console.log('📊 Trading service ready:', !!tokenService);
      
      // Wait for trading service to be ready
      if (!tokenService) {
        console.log('⏳ Waiting for trading service to initialize...');
        setIsLoading(false);
        return;
      }
      
      const allCreators: TrendingCreator[] = [];
      
      // REAL CREATOR ADDRESSES - These are actual addresses from the system
      const knownCreatorAddresses = [
        '0x8335b0275895ad81aac4d033f2f94899ea756ddd',
        '0x44965bc934883ac6a5067992122b9468429887e0',
        '0x6daa02f03f05d7330ec10f12e66ac3db0cd7718d',
        '0xc5686ec88a4c5c271e0c2504dd54dfa2a117f4d7',
        '0x0cb9d7191c9dd544a9994dce38211bfb7097307e',
        '0xf19c7d8895cedfa4a1826b4445da4ae86181ad93',
        '0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a',
        '0x01dc1d7701bfb6143eb885c8d57f8fddfdd1e256',
        '0x3278d696c4a2e86e6c4a07a158f5cc79fb3a4165'
      ];
      
      console.log(`🔍 Checking ${knownCreatorAddresses.length} known creator addresses...`);
      
      // Check each known creator address for tokens
      for (let i = 0; i < knownCreatorAddresses.length; i++) {
        const creatorAddress = knownCreatorAddresses[i];
        console.log(`🔍 Checking creator ${i + 1}/${knownCreatorAddresses.length}: ${creatorAddress}`);
        
        try {
          const creatorInfo = await tokenService.getCompleteCreatorInfo(creatorAddress as `0x${string}`);
          
          if (creatorInfo.hasToken && creatorInfo.tokenAddress) {
            console.log(`✅ Found creator token for ${creatorAddress}`);
            
            // Get pool info for pricing
            const poolInfo = creatorInfo.pool;
            const hasPool = poolInfo?.exists || false;
            
            // DETAILED POOL LOGGING
            console.log(`🏊 Pool Information for ${creatorAddress}:`);
            console.log(`   📊 Pool exists: ${hasPool}`);
            if (hasPool && poolInfo) {
              console.log(`   💰 Token Reserve: ${poolInfo.tokenReserve || 'N/A'}`);
              console.log(`   💰 Native Reserve: ${poolInfo.nativeReserve || 'N/A'}`);
              console.log(`   💰 Price: ${poolInfo.price || 'N/A'}`);
              console.log(`   💰 Price Formatted: ${poolInfo.priceFormatted || 'N/A'}`);
              console.log(`   📍 Token Address: ${poolInfo.tokenAddress || 'N/A'}`);
            } else {
              console.log(`   ❌ No pool available for this token`);
            }
            
            // Calculate price from pool or use default
            let price = 1.0; // Default price
            if (hasPool && poolInfo?.price) {
              price = poolInfo.price;
            }
            
            // Calculate price change (mock for now, could be real in future)
            const change = (Math.random() - 0.5) * 20;
            
            allCreators.push({
              id: creatorAddress,
              name: creatorInfo.name || `Creator ${i + 1}`,
              symbol: creatorInfo.symbol || `CREATOR${i + 1}`,
              price: `$${price.toFixed(2)}`,
              change: change,
              changePercent: `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`,
              avatar: '/assets/home-page/person.png',
              verified: true,
              rank: allCreators.length + 1,
              tokenAddress: creatorInfo.tokenAddress,
              hasPool: hasPool
            });
            
            console.log(`✅ Added creator token: ${creatorInfo.name || `Creator ${i + 1}`} (${creatorInfo.symbol || `CREATOR${i + 1}`})`);
          } else {
            console.log(`ℹ️ No creator token found for ${creatorAddress}`);
          }
        } catch (error) {
          console.log(`⚠️ Error checking creator ${creatorAddress}:`, error);
        }
      }
      
      // POOL SUMMARY LOGGING
      console.log('\n🏊 POOL SUMMARY:');
      console.log('================');
      const poolsWithTokens = allCreators.filter(creator => creator.hasPool);
      const poolsWithoutTokens = allCreators.filter(creator => !creator.hasPool);
      
      console.log(`📊 Total creators found: ${allCreators.length}`);
      console.log(`✅ Creators with pools: ${poolsWithTokens.length}`);
      console.log(`❌ Creators without pools: ${poolsWithoutTokens.length}`);
      
      if (poolsWithTokens.length > 0) {
        console.log('\n✅ AVAILABLE POOLS:');
        poolsWithTokens.forEach((creator, index) => {
          console.log(`   ${index + 1}. ${creator.name} (${creator.symbol}) - ${creator.price}`);
        });
      }
      
      if (poolsWithoutTokens.length > 0) {
        console.log('\n❌ CREATORS WITHOUT POOLS:');
        poolsWithoutTokens.forEach((creator, index) => {
          console.log(`   ${index + 1}. ${creator.name} (${creator.symbol}) - No pool available`);
        });
      }
      
      console.log('\n================\n');
      
      // If we found creators, use them
      if (allCreators.length > 0) {
        console.log(`✅ Found ${allCreators.length} creator tokens available for trading`);
        const limitedCreators = allCreators.slice(0, limit);
        
        // Update cache
        fetchCacheRef.current = {
          lastFetch: Date.now(),
          data: allCreators,
          serviceId: serviceId
        };
        
        setTrendingCreators(limitedCreators);
      } else {
        console.log('ℹ️ No creator tokens found. Showing empty state.');
        
        // Update cache even for empty results
        fetchCacheRef.current = {
          lastFetch: Date.now(),
          data: [],
          serviceId: serviceId
        };
        
        setTrendingCreators([]);
      }
      
    } catch (err) {
      console.error('❌ Failed to fetch trending creators:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch trending creators');
      setTrendingCreators([]);
    } finally {
      setIsLoading(false);
    }
  }, [limit, tokenService, isConnected, address]);

  const refetch = useCallback(() => {
    fetchTrendingCreators(true); // Force refresh
  }, [fetchTrendingCreators]);

  useEffect(() => {
    // Only fetch if service is ready, not initializing, and haven't fetched yet
    if (!isInitializing && tokenService && !hasFetchedRef.current) {
      console.log('🚀 Initial fetch triggered - service is ready');
      fetchTrendingCreators(false);
    }
  }, [isInitializing, tokenService, fetchTrendingCreators]); // Depend on service readiness

  return {
    trendingCreators,
    isLoading,
    error,
    refetch
  };
};
