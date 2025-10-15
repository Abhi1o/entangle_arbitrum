"use client";

import { useEffect, useState } from "react";
import { useLinkedAccounts } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";

interface UserMetadata {
  type: string;
  metadata: any;
  timestamp: number;
}

interface TwitterUserData {
  username: string;
  displayName?: string;
  profileImageUrl?: string;
  followersCount?: number;
  followingCount?: number;
  tweetCount?: number;
  bio?: string;
  verified?: boolean;
  twitterId?: string;
  source?: string;
  timestamp?: string;
  rawJson?: any; // Store the complete raw JSON response
}

interface CachedUserData {
  linkedAccounts: UserMetadata[];
  twitterData?: TwitterUserData | null;
  lastUpdated: number;
  userId?: string;
}

const CACHE_KEY = 'para_user_metadata';
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes



// Hook to access cached user metadata
export const useCachedUserMetadata = () => {
  const [cachedData, setCachedData] = useState<CachedUserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem(CACHE_KEY);
      console.log('🔍 useCachedUserMetadata - Reading localStorage:', CACHE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          console.log('✅ useCachedUserMetadata - Found data:', parsed);
          console.log('  - Twitter Data:', parsed?.twitterData);
          setCachedData(parsed);
        } catch (error) {
          console.error('❌ useCachedUserMetadata - Parse error:', error);
        }
      } else {
        console.log('⚠️ useCachedUserMetadata - No cached data found');
      }
      setIsLoading(false);
    }
  }, []);

  const isCacheValid = cachedData && (Date.now() - cachedData.lastUpdated < CACHE_DURATION);

  // IMPORTANT: Always return Twitter data if it exists, even if cache is "expired"
  // The cache expiration is more of a "stale" indicator, not a hard invalidation
  return {
    cachedData: cachedData,
    isCacheValid,
    isLoading,
    lastUpdated: cachedData?.lastUpdated ? new Date(cachedData.lastUpdated) : null,
    twitterData: cachedData?.twitterData || null, // Return data even if cache is "expired"
    linkedAccounts: cachedData?.linkedAccounts || null,
    rawTwitterJson: cachedData?.twitterData?.rawJson || null,
    twitterUsername: cachedData?.twitterData?.username || null
  };
};

// Utility function to get raw Twitter JSON from localStorage
export const getRawTwitterJson = (): any => {
  if (typeof window === 'undefined') return null;
  
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      return parsed?.twitterData?.rawJson || null;
    }
  } catch (error) {
    // Silent error handling
  }
  
  return null;
};

// Utility function to get all Twitter data from localStorage
export const getAllTwitterData = (): {
  processed: TwitterUserData | null;
  raw: any;
  username: string | null;
} => {
  if (typeof window === 'undefined') {
    return { processed: null, raw: null, username: null };
  }
  
  try {
    const mainCache = localStorage.getItem(CACHE_KEY);
    if (mainCache) {
      const parsed = JSON.parse(mainCache);
      const processed = parsed?.twitterData || null;
      const raw = parsed?.twitterData?.rawJson || null;
      const username = parsed?.twitterData?.username || null;
      
      return { processed, raw, username };
    }
    
    return { processed: null, raw: null, username: null };
  } catch (error) {
    return { processed: null, raw: null, username: null };
  }
};
