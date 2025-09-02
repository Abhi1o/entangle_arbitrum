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

export default function UserMetadataFetcher() {
  const { isLoggedIn, account } = useAuth();
  const { data: linkedAccountsWithMetadata } = useLinkedAccounts({
    withMetadata: true
  });
  
  const [cachedData, setCachedData] = useState<CachedUserData | null>(null);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  const [isFetchingTwitter, setIsFetchingTwitter] = useState(false);
  const [authTriggered, setAuthTriggered] = useState(false);

  // Listen for authentication completion events
  useEffect(() => {
    const handleAuthComplete = (event: CustomEvent) => {
      setAuthTriggered(true);
    };

    const handleSessionSyncComplete = (event: CustomEvent) => {
      setAuthTriggered(true);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('para_authentication_complete', handleAuthComplete as EventListener);
      window.addEventListener('para_session_sync_complete', handleSessionSyncComplete as EventListener);
      
      return () => {
        window.removeEventListener('para_authentication_complete', handleAuthComplete as EventListener);
        window.removeEventListener('para_session_sync_complete', handleSessionSyncComplete as EventListener);
      };
    }
  }, []);

  // Function to fetch Twitter user data
  const fetchTwitterUserData = async (username: string): Promise<TwitterUserData | null> => {
    try {
      setIsFetchingTwitter(true);
      
      const response = await fetch(`https://twitter-api.justx.ai/api/twitter-user/${username}`);
      
      if (!response.ok) {
        throw new Error(`Twitter API error: ${response.status}`);
      }
      
      const twitterData = await response.json();
      
      return {
        username,
        displayName: twitterData.name,
        profileImageUrl: twitterData.profile_image_url,
        followersCount: twitterData.public_metrics?.followers_count,
        followingCount: twitterData.public_metrics?.following_count,
        tweetCount: twitterData.public_metrics?.tweet_count,
        listedCount: twitterData.public_metrics?.listed_count,
        likeCount: twitterData.public_metrics?.like_count,
        mediaCount: twitterData.public_metrics?.media_count,
        description: twitterData.description,
        verified: twitterData.verified,
        createdAt: twitterData.created_at,
        twitterId: twitterData.id,
        cacheStatus: twitterData._cache,
        rawJson: twitterData
      };
    } catch (error) {
      return null;
    } finally {
      setIsFetchingTwitter(false);
    }
  };

  // Load cached data on mount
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

  // Process linked accounts metadata when data is available AND authentication is complete
  useEffect(() => {
    if (linkedAccountsWithMetadata && isLoggedIn && authTriggered) {
      const processUserData = async () => {
        // Extract Twitter username from linked accounts
        let twitterData: TwitterUserData | undefined;
        
        try {
          // Try different possible structures for Twitter data
          let twitterUsername: string | null = null;
          
          const linkedData = linkedAccountsWithMetadata as any;
          
          if (linkedData && typeof linkedData === 'object') {
            // Structure 1: Direct linked array
            if (linkedData.linked && Array.isArray(linkedData.linked)) {
              const twitterAccount = linkedData.linked.find((acc: any) => 
                acc.type === 'TWITTER' || acc.provider === 'TWITTER'
              );
              if (twitterAccount) {
                twitterUsername = twitterAccount.username || twitterAccount.displayName || twitterAccount.name;
              }
            }
            
            // Structure 2: Nested accounts
            if (!twitterUsername && linkedData.accounts && Array.isArray(linkedData.accounts)) {
              const twitterAccount = linkedData.accounts.find((acc: any) => 
                acc.type === 'TWITTER' || acc.provider === 'TWITTER'
              );
              if (twitterAccount) {
                twitterUsername = twitterAccount.username || twitterAccount.displayName || twitterAccount.name;
              }
            }
            
            // Structure 3: Direct properties
            if (!twitterUsername && linkedData.twitter) {
              twitterUsername = linkedData.twitter.username || linkedData.twitter.displayName;
            }
          }
          
          if (twitterUsername) {
            // Remove @ symbol if present
            const cleanUsername = twitterUsername.replace('@', '');
            
            // Fetch Twitter user data
            twitterData = await fetchTwitterUserData(cleanUsername) || undefined;
          }
        } catch (error) {
          // Silent error handling
        }

        // Store the entire object in cache
        const userData: CachedUserData = {
          linkedAccounts: [{
            type: 'linked_accounts',
            metadata: linkedAccountsWithMetadata,
            timestamp: Date.now()
          }],
          twitterData,
          lastUpdated: Date.now(),
          userId: account.embedded?.userId
        };

        // Update state
        setCachedData(userData);
        setLastFetch(new Date());

        // Store in localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem(CACHE_KEY, JSON.stringify(userData));
          
          // Dispatch event to notify other components that metadata is updated
          window.dispatchEvent(new CustomEvent('para_user_metadata_updated', {
            detail: { success: true, data: userData }
          }));
        }
      };

      processUserData();
    }
  }, [linkedAccountsWithMetadata, isLoggedIn, authTriggered, account.embedded?.userId]);

  // Clear cache when user logs out
  useEffect(() => {
    if (!isLoggedIn && typeof window !== 'undefined') {
      localStorage.removeItem(CACHE_KEY);
      setCachedData(null);
      setLastFetch(null);
    }
  }, [isLoggedIn]);

  // Don't render anything - this is a utility component
  return null;
}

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
