"use client";

/**
 * 🚀 USER METADATA FETCHER
 * 
 * Refactored component for better caching with stale-while-revalidate pattern.
 * Provides hooks and utilities for accessing cached user metadata.
 * 
 * IMPROVEMENTS:
 * - Stale-while-revalidate pattern for better UX
 * - Optimized localStorage access with memoization
 * - Cache warming on authentication
 * - Removed redundant cache checks
 * - Better cache validation logic
 * 
 * Requirements: 4.2, 4.3, 4.4, 7.1, 7.2
 */

import { useEffect, useState, useMemo, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { metadataService, TwitterUserData, CachedUserData } from "@/lib/metadata-service";

// ============================================================================
// CONSTANTS
// ============================================================================

const CACHE_KEY = 'para_user_metadata';
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes
const STALE_THRESHOLD = 5 * 60 * 1000; // 5 minutes - when to trigger background refresh

// ============================================================================
// CACHE UTILITIES (OPTIMIZED)
// ============================================================================

/**
 * Optimized cache reader with single localStorage access
 * Requirement: 7.1, 7.2
 */
const readCacheOnce = (() => {
  let cachedValue: CachedUserData | null = null;
  let lastRead = 0;
  const READ_THROTTLE = 1000; // Only read from localStorage once per second
  
  return (): CachedUserData | null => {
    if (typeof window === 'undefined') return null;
    
    const now = Date.now();
    
    // Return cached value if we read recently
    if (cachedValue && (now - lastRead) < READ_THROTTLE) {
      return cachedValue;
    }
    
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        cachedValue = JSON.parse(cached);
        lastRead = now;
        return cachedValue;
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ UserMetadataFetcher: Cache read error:', error);
      }
    }
    
    cachedValue = null;
    lastRead = now;
    return null;
  };
})();

/**
 * Invalidate the in-memory cache
 * Call this when cache is updated externally
 */
const invalidateMemoryCache = (() => {
  let cachedValue: CachedUserData | null = null;
  let lastRead = 0;
  
  return () => {
    cachedValue = null;
    lastRead = 0;
  };
})();

// ============================================================================
// CACHE VALIDATION (IMPROVED)
// ============================================================================

/**
 * Improved cache validation with stale detection
 * Requirement: 4.2, 4.3, 4.4
 */
interface CacheStatus {
  isValid: boolean;
  isStale: boolean;
  age: number;
  shouldRefresh: boolean;
}

const getCacheStatus = (cachedData: CachedUserData | null): CacheStatus => {
  if (!cachedData || !cachedData.lastUpdated) {
    return {
      isValid: false,
      isStale: false,
      age: 0,
      shouldRefresh: true
    };
  }
  
  const age = Date.now() - cachedData.lastUpdated;
  const isValid = age < CACHE_DURATION;
  const isStale = age > STALE_THRESHOLD;
  const shouldRefresh = isStale || !isValid;
  
  return { isValid, isStale, age, shouldRefresh };
};

// ============================================================================
// MAIN HOOK: useCachedUserMetadata (REFACTORED)
// ============================================================================

/**
 * Hook to access cached user metadata with stale-while-revalidate pattern
 * Requirements: 4.2, 4.3, 4.4, 7.1, 7.2
 */
export const useCachedUserMetadata = () => {
  const [cachedData, setCachedData] = useState<CachedUserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { isAuthenticated } = useAuth();
  
  // ============================================================================
  // INITIAL CACHE LOAD (OPTIMIZED)
  // ============================================================================
  
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Optimized: Single localStorage read
    // Requirement: 7.1
    const data = readCacheOnce();
    
    if (data) {
      setCachedData(data);
      
      if (process.env.NODE_ENV === 'development') {
        const status = getCacheStatus(data);
        console.log('🔍 useCachedUserMetadata - Cache loaded:', {
          age: `${Math.round(status.age / 1000)}s`,
          isValid: status.isValid,
          isStale: status.isStale
        });
      }
    }
    
    setIsLoading(false);
  }, []);
  
  // ============================================================================
  // CACHE WARMING ON AUTHENTICATION
  // ============================================================================
  
  useEffect(() => {
    if (!isAuthenticated) return;
    
    // Cache warming: Load fresh data when user authenticates
    // Requirement: 4.4
    const warmCache = async () => {
      const data = readCacheOnce();
      const status = getCacheStatus(data);
      
      // Only warm cache if data is stale or missing
      if (status.shouldRefresh) {
        if (process.env.NODE_ENV === 'development') {
          console.log('🔥 useCachedUserMetadata - Warming cache on authentication');
        }
        
        // The MetadataService will handle the actual fetching
        // We just need to listen for updates
        const data = metadataService.getCachedTwitterData();
        if (data) {
          setCachedData({
            linkedAccounts: [],
            twitterData: data,
            lastUpdated: Date.now()
          });
        }
      }
    };
    
    warmCache();
  }, [isAuthenticated]);
  
  // ============================================================================
  // LISTEN FOR CACHE UPDATES
  // ============================================================================
  
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const handleCacheUpdate = (event: CustomEvent) => {
      if (event.detail?.success && event.detail?.data) {
        setCachedData(event.detail.data);
        invalidateMemoryCache();
        
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ useCachedUserMetadata - Cache updated from event');
        }
      }
    };
    
    window.addEventListener('para_user_metadata_updated', handleCacheUpdate as EventListener);
    
    return () => {
      window.removeEventListener('para_user_metadata_updated', handleCacheUpdate as EventListener);
    };
  }, []);
  
  // ============================================================================
  // STALE-WHILE-REVALIDATE PATTERN
  // ============================================================================
  
  const cacheStatus = useMemo(() => getCacheStatus(cachedData), [cachedData]);
  
  // Background refresh when data is stale
  // Requirement: 4.4, 7.2
  useEffect(() => {
    if (!cacheStatus.shouldRefresh || isRefreshing || !isAuthenticated) return;
    
    const refreshInBackground = async () => {
      setIsRefreshing(true);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 useCachedUserMetadata - Refreshing stale data in background');
      }
      
      try {
        // MetadataService will fetch and cache automatically
        const freshData = metadataService.getCachedTwitterData();
        if (freshData) {
          setCachedData({
            linkedAccounts: cachedData?.linkedAccounts || [],
            twitterData: freshData,
            lastUpdated: Date.now()
          });
        }
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.error('❌ useCachedUserMetadata - Background refresh failed:', error);
        }
      } finally {
        setIsRefreshing(false);
      }
    };
    
    // Debounce refresh to avoid multiple simultaneous requests
    const timeoutId = setTimeout(refreshInBackground, 100);
    
    return () => clearTimeout(timeoutId);
  }, [cacheStatus.shouldRefresh, isRefreshing, isAuthenticated, cachedData]);
  
  // ============================================================================
  // MANUAL REFRESH CALLBACK
  // ============================================================================
  
  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    
    try {
      // Force refresh from MetadataService
      const freshData = metadataService.getCachedTwitterData();
      if (freshData) {
        setCachedData({
          linkedAccounts: cachedData?.linkedAccounts || [],
          twitterData: freshData,
          lastUpdated: Date.now()
        });
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [cachedData]);
  
  // ============================================================================
  // RETURN OPTIMIZED DATA
  // ============================================================================
  
  // Memoized return values to prevent unnecessary re-renders
  // Requirement: 7.2
  return useMemo(() => ({
    // Core data - always return even if stale (stale-while-revalidate)
    cachedData,
    twitterData: cachedData?.twitterData || null,
    linkedAccounts: cachedData?.linkedAccounts || null,
    rawTwitterJson: cachedData?.twitterData?.rawJson || null,
    twitterUsername: cachedData?.twitterData?.username || null,
    
    // Status flags
    isLoading,
    isRefreshing,
    isCacheValid: cacheStatus.isValid,
    isStale: cacheStatus.isStale,
    
    // Metadata
    lastUpdated: cachedData?.lastUpdated ? new Date(cachedData.lastUpdated) : null,
    cacheAge: cacheStatus.age,
    
    // Actions
    refresh
  }), [cachedData, isLoading, isRefreshing, cacheStatus, refresh]);
};

// ============================================================================
// UTILITY FUNCTIONS (OPTIMIZED)
// ============================================================================

/**
 * Optimized utility to get raw Twitter JSON from localStorage
 * Requirement: 7.1
 */
export const getRawTwitterJson = (): any => {
  if (typeof window === 'undefined') return null;
  
  const data = readCacheOnce();
  return data?.twitterData?.rawJson || null;
};

/**
 * Optimized utility to get all Twitter data from localStorage
 * Requirement: 7.1
 */
export const getAllTwitterData = (): {
  processed: TwitterUserData | null;
  raw: any;
  username: string | null;
} => {
  if (typeof window === 'undefined') {
    return { processed: null, raw: null, username: null };
  }
  
  const data = readCacheOnce();
  
  if (!data) {
    return { processed: null, raw: null, username: null };
  }
  
  return {
    processed: data.twitterData || null,
    raw: data.twitterData?.rawJson || null,
    username: data.twitterData?.username || null
  };
};

/**
 * Clear all cached metadata
 * Requirement: 7.1
 */
export const clearCachedMetadata = (): void => {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.removeItem(CACHE_KEY);
    invalidateMemoryCache();
    
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ UserMetadataFetcher: Cache cleared');
    }
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('❌ UserMetadataFetcher: Error clearing cache:', error);
    }
  }
};
