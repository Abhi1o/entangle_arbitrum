import { useMemo, useEffect, useState, useCallback } from 'react';
import { useAccount } from '@getpara/react-sdk';
import SessionManager, { BackendSessionResponse } from '@/lib/session-manager';

// Helper function to get Para client
const getParaClient = () => {
  if (typeof window !== 'undefined' && (window as any).para) {
    return (window as any).para;
  }
  return null;
};

export const useAuth = () => {
  const account = useAccount();
  const [isHydrated, setIsHydrated] = useState(false);
  const [sessionManager] = useState(() => SessionManager.getInstance());
  const [backendSession, setBackendSession] = useState<BackendSessionResponse | null>(null);
  const [isSessionSyncing, setIsSessionSyncing] = useState(false);
  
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
   * Export session and sync with backend
   */
  const exportAndSyncSession = useCallback(async (excludeSigners: boolean = true): Promise<BackendSessionResponse | null> => {
    const paraClient = getParaClient();
    if (!paraClient || !isLoggedIn) {
      console.error('Para client not available or user not logged in');
      return null;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.exportAndSendSession(paraClient, excludeSigners);
      if (result?.success) {
        setBackendSession(result);
      }
      return result;
    } catch (error) {
      console.error('Session export and sync error:', error);
      return null;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager]);

  /**
   * Validate session with backend
   */
  const validateSession = useCallback(async (): Promise<boolean> => {
    const paraClient = getParaClient();
    if (!paraClient || !isLoggedIn) {
      return false;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.getVerificationTokenAndValidate(paraClient);
      if (result?.success) {
        setBackendSession(result);
      }
      return result?.success || false;
    } catch (error) {
      console.error('Session validation error:', error);
      return false;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager]);

  /**
   * Validate and sync session if needed
   */
  const validateAndSyncSession = useCallback(async (): Promise<boolean> => {
    const paraClient = getParaClient();
    if (!paraClient || !isLoggedIn) {
      return false;
    }

    setIsSessionSyncing(true);
    try {
      const result = await sessionManager.validateAndSyncSession(paraClient);
      return result;
    } catch (error) {
      console.error('Session validation and sync error:', error);
      return false;
    } finally {
      setIsSessionSyncing(false);
    }
  }, [isLoggedIn, sessionManager]);

  /**
   * Issue JWT token
   */
  const issueJwtToken = useCallback(async (): Promise<{ token: string; keyId: string } | null> => {
    const paraClient = getParaClient();
    if (!paraClient || !isLoggedIn) {
      return null;
    }

    try {
      return await sessionManager.issueJwtToken(paraClient);
    } catch (error) {
      console.error('JWT token issuance error:', error);
      return null;
    }
  }, [isLoggedIn, sessionManager]);

  /**
   * Keep session alive
   */
  const keepSessionAlive = useCallback(async (): Promise<boolean> => {
    const paraClient = getParaClient();
    if (!paraClient || !isLoggedIn) {
      return false;
    }

    try {
      return await sessionManager.keepSessionAlive(paraClient);
    } catch (error) {
      console.error('Keep session alive error:', error);
      return false;
    }
  }, [isLoggedIn, sessionManager]);

  /**
   * Clear session data
   */
  const clearSession = useCallback(() => {
    sessionManager.clearStoredSession();
    setBackendSession(null);
  }, [sessionManager]);

  /**
   * Get stored session data
   */
  const getStoredSession = useCallback(() => {
    return sessionManager.getStoredSession();
  }, [sessionManager]);

  // Auto-sync session when user logs in
  useEffect(() => {
    if (isLoggedIn && isHydrated) {
      // Validate and sync session after login
      const syncSession = async () => {
        await validateAndSyncSession();
      };
      syncSession();
    }
  }, [isLoggedIn, isHydrated, validateAndSyncSession]);

  // Keep session alive periodically
  useEffect(() => {
    if (!isLoggedIn || !isHydrated) return;

    const interval = setInterval(async () => {
      await keepSessionAlive();
    }, 5 * 60 * 1000); // Every 5 minutes

    return () => clearInterval(interval);
  }, [isLoggedIn, isHydrated, keepSessionAlive]);

  return {
    isLoggedIn,
    walletAddress,
    userInfo,
    walletType,
    account,
    isHydrated,
    backendSession,
    isSessionSyncing,
    exportAndSyncSession,
    validateSession,
    validateAndSyncSession,
    issueJwtToken,
    keepSessionAlive,
    clearSession,
    getStoredSession,
  };
};
