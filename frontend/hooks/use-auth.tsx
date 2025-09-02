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
      console.error('Para client not available or user not logged in');
      return null;
    }

    if (!isApiAvailable) {
      console.warn('Backend API not available, skipping authentication');
      return null;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.authenticateWithPara(para);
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
      console.error('Authentication error:', error);
      return null;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager, para, isApiAvailable]);

  /**
   * Export session and sync with backend (legacy method)
   */
  const exportAndSyncSession = useCallback(async (excludeSigners: boolean = true): Promise<BackendSessionResponse | null> => {
    if (!para || !isLoggedIn) {
      console.error('Para client not available or user not logged in');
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
      console.error('Session export and sync error:', error);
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
      console.error('Para client not available or user not logged in');
      return null;
    }

    try {
      const serializedSession = para.exportSession();
      console.log('Serialized session:', serializedSession);
      return serializedSession;
    } catch (error) {
      console.error('Session export error:', error);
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

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.getVerificationTokenAndValidate(para);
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
      console.error('Session validation error:', error);
      return false;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager, para]);

  /**
   * Verify current authentication status
   */
  const verifyAuthStatus = useCallback(async (): Promise<boolean> => {
    if (!isApiAvailable) {
      return false;
    }

    try {
      const status = await sessionManager.verifyAuthenticationStatus();
      setAuthStatus(status);
      return status.isAuthenticated;
    } catch (error) {
      console.error('Auth status verification error:', error);
      return false;
    }
  }, [sessionManager, isApiAvailable]);

  /**
   * Refresh authentication
   */
  const refreshAuth = useCallback(async (): Promise<BackendSessionResponse | null> => {
    if (!para || !isLoggedIn) {
      return null;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.refreshAuthentication(para);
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
      console.error('Auth refresh error:', error);
      return null;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager, para]);

  /**
   * Clear session data
   */
  const clearSession = useCallback(() => {
    sessionManager.clearStoredSession();
    setBackendSession(null);
    setAuthStatus({
      isAuthenticated: false,
      hasWallet: false
    });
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
      console.log('Twitter login initiated (placeholder)');
      return { success: true, message: 'Twitter login initiated' };
    } catch (error) {
      console.error('Twitter login error:', error);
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

  // Check API availability on mount
  useEffect(() => {
    const checkApiAvailability = async () => {
      try {
        const available = await apiService.isAvailable();
        setIsApiAvailable(available);
      } catch (error) {
        console.error('Failed to check API availability:', error);
        setIsApiAvailable(false);
      }
    };
    
    if (isHydrated) {
      checkApiAvailability();
    }
  }, [isHydrated]);

  // Check authentication status on mount
  useEffect(() => {
    if (isHydrated && isApiAvailable) {
      verifyAuthStatus();
    }
  }, [isHydrated, isApiAvailable, verifyAuthStatus]);

  // On login: authenticate with Para wallet
  useEffect(() => {
    if (isLoggedIn && isHydrated && isApiAvailable) {
      const run = async () => {
        console.log('🔄 User logged in, starting authentication flow...');
        const authResult = await authenticateWithPara();
        
        // If authentication is successful, trigger metadata fetching
        if (authResult?.success) {
          console.log('✅ Authentication successful, triggering metadata fetch...');
          // Dispatch custom event to trigger metadata fetching
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('para_authentication_complete', {
              detail: { success: true, user: authResult.user }
            }));
          }
        }
      };
      run();
    }
  }, [isLoggedIn, isHydrated, isApiAvailable, authenticateWithPara]);

  // Trigger metadata fetching after successful session sync
  useEffect(() => {
    if (backendSession?.success && isLoggedIn) {
      console.log('✅ Backend session established, triggering metadata fetch...');
      // Dispatch custom event to trigger metadata fetching
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('para_session_sync_complete', {
          detail: { success: true, session: backendSession }
        }));
      }
    }
  }, [backendSession, isLoggedIn]);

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
  };
};
