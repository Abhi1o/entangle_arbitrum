'use client';
import { useMemo, useEffect, useState, useCallback } from 'react';
import { Environment, useAccount, useClient } from '@getpara/react-sdk';
import SessionManager, { BackendSessionResponse } from '@/lib/session-manager';
import { apiService } from '@/lib/api-service';

export const useAuth = () => {
  const account = useAccount();
  const para = useClient();
  const [isHydrated, setIsHydrated] = useState(false);
  const [sessionManager] = useState(() => SessionManager.getInstance());
  const [backendSession, setBackendSession] = useState<BackendSessionResponse | null>(null);
  const [isSessionSyncing, setIsSessionSyncing] = useState(false);
  const [authStatus, setAuthStatus] = useState<{
    isAuthenticated: boolean;
    hasWallet: boolean;
    user?: any;
  }>({
    isAuthenticated: false,
    hasWallet: false
  });
  
  // Check API availability
  const [isApiAvailable, setIsApiAvailable] = useState(false);
  
  // Add flags to prevent excessive re-authentication
  const [hasInitialized, setHasInitialized] = useState(false);
  const [lastAuthCheck, setLastAuthCheck] = useState<number>(0);
  const [hasCheckedAuthWhenLoggedOut, setHasCheckedAuthWhenLoggedOut] = useState(false);
  const AUTH_CHECK_INTERVAL = 30000; // 30 seconds minimum between auth checks
  
  // Prevent hydration mismatch by only rendering after client-side hydration
  useEffect(() => {
    setIsHydrated(true);
  }, []);
  
  const isLoggedIn = useMemo(() => {
    if (!isHydrated) return false; // Return false during SSR
    return account.isConnected && account.embedded.wallets?.length && account.embedded.wallets.length > 0;
  }, [account.isConnected, account.embedded.wallets, isHydrated]);

  const walletAddress = useMemo(() => {
    if (!isHydrated) return null; // Return null during SSR
    return account.embedded.wallets?.[0]?.address;
  }, [account.embedded.wallets, isHydrated]);

  const userInfo = useMemo(() => {
    if (!isHydrated) return null; // Return null during SSR
    return account.embedded.userId;
  }, [account.embedded.userId, isHydrated]);

  const walletType = useMemo(() => {
    if (!isHydrated) return null; // Return null during SSR
    return account.embedded.wallets?.[0]?.type;
  }, [account.embedded.wallets, isHydrated]);

  /**
   * Complete authentication flow with Para wallet
   */
  const authenticateWithPara = useCallback(async (): Promise<BackendSessionResponse | null> => {
    if (!para || !isLoggedIn) {
      return null;
    }

    if (!isApiAvailable) {
      return null;
    }
    

    // Get wallet address from the account
    const currentWalletAddress = walletAddress;
    if (!currentWalletAddress) {
      console.error('No wallet address available for authentication');
      return null;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.authenticateWithPara(para, currentWalletAddress);
      if (result?.success) {
        setBackendSession(result);
        setAuthStatus({
          isAuthenticated: true,
          hasWallet: result.user?.hasWallet || false,
          user: result.user
        });
        setHasCheckedAuthWhenLoggedOut(false); // Reset flag when successfully authenticated
      }
      return result;
    } catch (error) {
      return null;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager, para, isApiAvailable, walletAddress]);

  /**
   * Export session and sync with backend (legacy method)
   */
  const exportAndSyncSession = useCallback(async (excludeSigners: boolean = true): Promise<BackendSessionResponse | null> => {
    if (!para || !isLoggedIn) {
      return null;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.exportAndSendSession(para, excludeSigners);
      if (result?.success) {
        setBackendSession(result);
        setAuthStatus({
          isAuthenticated: true,
          hasWallet: result.user?.hasWallet || false,
          user: result.user
        });
      }
      return result;
    } catch (error) {
      return null;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager, para]);

  /**
   * Export serialized session
   */
  const exportSession = useCallback(async () => {
    if (!para || !isLoggedIn) {
      return null;
    }

    try {
      const serializedSession = para.exportSession();
      return serializedSession;
    } catch (error) {
      return null;
    }
  }, [para, isLoggedIn]);

  /**
   * Validate session with backend
   */
  const validateSession = useCallback(async (): Promise<boolean> => {
    if (!para || !isLoggedIn) {
      return false;
    }

    if (!walletAddress) {
      console.error('No wallet address available for session validation');
      return false;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.getVerificationTokenAndValidate(para, walletAddress);
      if (result?.success) {
        setBackendSession(result);
        setAuthStatus({
          isAuthenticated: true,
          hasWallet: result.user?.hasWallet || false,
          user: result.user
        });
      }
      return result?.success || false;
    } catch (error) {
      return false;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager, para, walletAddress]);

  /**
   * Verify current authentication status with throttling
   */
  const verifyAuthStatus = useCallback(async (force: boolean = false): Promise<boolean> => {
    if (!isApiAvailable) {
      console.log('⚠️ API not available, skipping auth verification');
      return false;
    }

    // 🚨 CRITICAL FIX: Don't make API calls when user is not logged in
    if (!isLoggedIn) {
      console.log('⏭️ Skipping auth verification - user not logged in');
      return false;
    }

    // Throttle auth checks to prevent excessive API calls
    const now = Date.now();
    if (!force && now - lastAuthCheck < AUTH_CHECK_INTERVAL) {
      console.log('⏭️ Skipping auth verification - too soon since last check');
      return authStatus.isAuthenticated;
    }

    try {
      console.log('🔍 Verifying authentication status...');
      const status = await sessionManager.verifyAuthenticationStatus();
      console.log('✅ Auth verification result:', status);
      setAuthStatus(status);
      setLastAuthCheck(now);
      return status.isAuthenticated;
    } catch (error) {
      console.error('❌ Auth verification failed:', error);
      return false;
    }
  }, [sessionManager, isApiAvailable, lastAuthCheck, isLoggedIn]);

  /**
   * Refresh authentication
   */
  const refreshAuth = useCallback(async (): Promise<BackendSessionResponse | null> => {
    if (!para || !isLoggedIn) {
      return null;
    }

    if (!walletAddress) {
      console.error('No wallet address available for authentication refresh');
      return null;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.refreshAuthentication(para, walletAddress);
      if (result?.success) {
        setBackendSession(result);
        setAuthStatus({
          isAuthenticated: true,
          hasWallet: result.user?.hasWallet || false,
          user: result.user
        });
      }
      return result;
    } catch (error) {
      return null;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager, para, walletAddress]);

  /**
   * Clear session data and reset all states
   */
  const clearSession = useCallback(() => {
    sessionManager.clearStoredSession();
    setBackendSession(null);
    setAuthStatus({
      isAuthenticated: false,
      hasWallet: false
    });
    setHasInitialized(false);
    setLastAuthCheck(0);
    setHasCheckedAuthWhenLoggedOut(false); // Reset the flag when logging out
    
    // Clear API service cache
    if (typeof window !== 'undefined') {
      apiService.clearCache();
    }
  }, [sessionManager]);

  /**
   * Get stored session data
   */
  const getStoredSession = useCallback(() => {
    return sessionManager.getStoredSession();
  }, [sessionManager]);

  /**
   * Get authentication token
   */
  const getAuthToken = useCallback(() => {
    return sessionManager.getAuthToken();
  }, [sessionManager]);

  /**
   * Login with Twitter (placeholder for Para SDK v2)
   */
  const loginWithTwitter = useCallback(async () => {
    if (!para) {
      return { success: false, message: 'Para client not available' };
    }

    try {
      // This is a placeholder implementation for Para SDK v2
      // In the actual implementation, this would trigger Twitter OAuth flow
      return { success: true, message: 'Twitter login initiated' };
    } catch (error) {
      return { success: false, message: 'Twitter login failed' };
    }
  }, [para]);

  /**
   * Get user details
   */
  const getUserDetails = useCallback(() => {
    if (!isHydrated) return null;
    
    return {
      userId: account.embedded?.userId,
      email: account.embedded?.email,
      wallets: account.embedded?.wallets,
      isConnected: account.isConnected,
    };
  }, [account.embedded, account.isConnected, isHydrated]);

  /**
   * 🎯 NEW FUNCTION: Automatically trigger metadata fetching after authentication
   */
  const triggerUserMetadataFetching = useCallback(async () => {
    try {
      if (!para || !isLoggedIn) {
        return;
      }

      // Get linked accounts from Para SDK
      const linkedAccountsData = await para.getLinkedAccounts({ withMetadata: true });
      console.log('linkedAccountsData', linkedAccountsData);
      if (linkedAccountsData) {
        const linkedAccountsWithMetadata = linkedAccountsData;
        
        // Extract Twitter username from linked accounts
        let twitterUsername: string | null = null;
        
        try {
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
        } catch (error) {
          console.error('Error extracting Twitter username:', error);
        }

        // Fetch Twitter user data if username found
        let twitterData: any = null;
        if (twitterUsername) {
          try {
            // Remove @ symbol if present
            const cleanUsername = twitterUsername.replace('@', '');
            
            // Fetch Twitter user data
            const response = await fetch(`https://entangle-twitter.vercel.app/api/twitter/user/${cleanUsername}`);
            
            if (response.ok) {
              const apiResponse = await response.json();
              
              // Check if the API response is successful and has user data
              if (apiResponse.success && apiResponse.user) {
                const twitterApiData = apiResponse.user;
                
                // 🎯 Fix profile image URL: Replace _normal with 400x400 for better quality
                const profileImageUrl = twitterApiData.profileImageUrl?.replace('_normal', '_400x400') || twitterApiData.profileImageUrl;
                
                twitterData = {
                  username: cleanUsername,
                  displayName: twitterApiData.name,
                  profileImageUrl: profileImageUrl,
                  followersCount: twitterApiData.followersCount,
                  followingCount: twitterApiData.followingCount,
                  tweetCount: twitterApiData.tweetCount,
                  bio: twitterApiData.bio,
                  verified: twitterApiData.verified,
                  twitterId: twitterApiData.id,
                  source: twitterApiData.source,
                  timestamp: apiResponse.timestamp,
                  rawJson: apiResponse
                };
              }
            }
          } catch (error) {
            console.error('Error fetching Twitter data:', error);
          }
        }

        // Store the entire object in cache
        const userData = {
          linkedAccounts: [{
            type: 'linked_accounts',
            metadata: linkedAccountsWithMetadata,
            timestamp: Date.now()
          }],
          twitterData,
          lastUpdated: Date.now(),
          userId: account.embedded?.userId
        };

        // Store in localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem('para_user_metadata', JSON.stringify(userData));
          
          // Dispatch event to notify other components that metadata is updated
          window.dispatchEvent(new CustomEvent('para_user_metadata_updated', {
            detail: { success: true, data: userData }
          }));
        }

        console.log('✅ User metadata fetched and stored successfully');
      }
    } catch (error) {
      console.error('Failed to fetch user metadata:', error);
    }
  }, [para, isLoggedIn, account.embedded?.userId]);

  // 🎯 FIRST: Fetch Twitter user data immediately when logged in (before backend check)
  useEffect(() => {
    if (isLoggedIn && isHydrated && !hasInitialized) {
      console.log('🐦 Fetching Twitter user data first...');
      triggerUserMetadataFetching();
      setHasInitialized(true);
    }
  }, [isLoggedIn, isHydrated, hasInitialized, triggerUserMetadataFetching]);

  // 🎯 SECOND: Check API availability after Twitter data is fetched
  useEffect(() => {
    const checkApiAvailability = async () => {
      try {
        const available = await apiService.isAvailable();
        setIsApiAvailable(available);
      } catch (error) {
        setIsApiAvailable(false);
      }
    };
    
    if (isHydrated && hasInitialized) {
      console.log('🔍 Checking backend availability after Twitter data fetch...');
      checkApiAvailability();
    }
  }, [isHydrated, hasInitialized]);

  // Check authentication status on mount (only once)
  useEffect(() => {
    if (isHydrated && isApiAvailable && hasInitialized) {
      // Only verify auth status if we don't have a recent successful authentication
      // This prevents the 401 error on initial load
      if (!backendSession?.success && !isLoggedIn && !hasCheckedAuthWhenLoggedOut) {
        console.log('🔍 Checking initial auth status...');
        setHasCheckedAuthWhenLoggedOut(true);
        verifyAuthStatus(true); // Force initial check
      } else {
        console.log('⏭️ Skipping initial auth verification - user already authenticated or session exists or already checked');
      }
    }
  }, [isHydrated, isApiAvailable, hasInitialized, backendSession, isLoggedIn, hasCheckedAuthWhenLoggedOut, verifyAuthStatus]);

  // On login: authenticate with Para wallet (only when needed)
  useEffect(() => {
    if (isLoggedIn && isHydrated && isApiAvailable && !backendSession?.success && !authStatus.isAuthenticated) {
      const run = async () => {
        const authResult = await authenticateWithPara();
        
        // If authentication is successful, verify token
        if (authResult?.success) {
          // Dispatch custom event to notify other components
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('para_authentication_complete', {
              detail: { success: true, user: authResult.user }
            }));
          }
          
          // 🎯 Verify authentication status after successful auth
          // Twitter data was already fetched earlier
          setTimeout(async () => {
            try {
              console.log('🔍 Verifying token after successful authentication...');
              await verifyAuthStatus(true); // Force verification after auth
            } catch (error) {
              console.log('⚠️ Token verification after auth:', error);
            }
          }, 1000); // Small delay to ensure token is stored
        }
      };
      run();
    }
  }, [isLoggedIn, isHydrated, isApiAvailable, backendSession?.success, authStatus.isAuthenticated, authenticateWithPara, verifyAuthStatus]);

  // Trigger session sync completion event (metadata already fetched earlier)
  useEffect(() => {
    if (backendSession?.success && isLoggedIn && !hasInitialized) {
      // Dispatch custom event to notify other components
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('para_session_sync_complete', {
          detail: { success: true, session: backendSession }
        }));
      }
      
      // Twitter data was already fetched earlier, no need to fetch again
      console.log('✅ Session sync complete - Twitter data already fetched');
    }
  }, [backendSession, isLoggedIn, hasInitialized]);

  return {
    // Para wallet state
    isLoggedIn,
    walletAddress,
    userInfo,
    walletType,
    account,
    isHydrated,
    
    // Backend authentication state
    backendSession,
    authStatus,
    isSessionSyncing,
    isApiAvailable,
    
    // Authentication methods
    authenticateWithPara,
    exportAndSyncSession,
    exportSession,
    validateSession,
    verifyAuthStatus,
    refreshAuth,
    clearSession,
    getStoredSession,
    getAuthToken,
    loginWithTwitter,
    getUserDetails,
    
    // 🎯 NEW: Add metadata fetching method to the returned object
    triggerUserMetadataFetching,
  };
};
