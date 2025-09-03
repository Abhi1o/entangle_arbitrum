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
  listedCount?: number;
  likeCount?: number;
  mediaCount?: number;
  description?: string;
  verified?: boolean;
  createdAt?: string;
  twitterId?: string;
  cacheStatus?: string;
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

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          setCachedData(parsed);
        } catch (error) {
          // Silent error handling
        }
      }
    }
  }, []);

  const isCacheValid = cachedData && (Date.now() - cachedData.lastUpdated < CACHE_DURATION);
  
  return {
    cachedData: isCacheValid ? cachedData : null,
    isCacheValid,
    lastUpdated: cachedData?.lastUpdated ? new Date(cachedData.lastUpdated) : null,
    twitterData: isCacheValid ? cachedData?.twitterData : null,
    linkedAccounts: isCacheValid ? cachedData?.linkedAccounts : null,
    rawTwitterJson: isCacheValid ? cachedData?.twitterData?.rawJson : null,
    twitterUsername: isCacheValid ? cachedData?.twitterData?.username : null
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
