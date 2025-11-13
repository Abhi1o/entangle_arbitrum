'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useAccount, useClient } from '@getpara/react-sdk';
import SessionManager, { BackendSessionResponse } from '@/lib/session-manager';
import { apiService } from '@/lib/api-service';

// ============================================================================
// AUTHENTICATION TYPES
// ============================================================================

export interface AuthUser {
  id: number;
  paraUserId?: string;
  email?: string;
  walletAddress?: string;
  hasWallet?: boolean;
}

export interface AuthState {
  // Wallet state
  isWalletConnected: boolean;
  walletAddress: string | null;
  userInfo: any;
  walletType: string | null;
  
  // Backend authentication state
  isAuthenticated: boolean;
  user: AuthUser | null;
  token: string | null;
  
  // Loading states
  isInitializing: boolean;
  isAuthenticating: boolean;
  isApiAvailable: boolean;
  
  // Metadata
  twitterData: any;
  lastAuthCheck: number;
}

export interface AuthActions {
  // Authentication methods
  authenticate: () => Promise<boolean>;
  refreshAuth: () => Promise<boolean>;
  logout: () => void;
  
  // Utility methods
  getAuthToken: () => string | null;
  isTokenValid: () => boolean;
  triggerUserMetadataFetching: () => Promise<void>;
}

export type AuthContextType = AuthState & AuthActions;

// ============================================================================
// AUTHENTICATION CONTEXT
// ============================================================================

const AuthContext = createContext<AuthContextType | null>(null);

// ============================================================================
// AUTHENTICATION PROVIDER
// ============================================================================

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  // Para SDK hooks
  const account = useAccount();
  const para = useClient();
  
  // Session manager
  const [sessionManager] = useState(() => SessionManager.getInstance());
  
  // Core authentication state
  const [authState, setAuthState] = useState<AuthState>({
    isWalletConnected: false,
    walletAddress: null,
    userInfo: null,
    walletType: null,
    isAuthenticated: false,
    user: null,
    token: null,
    isInitializing: true,
    isAuthenticating: false,
    isApiAvailable: false,
    twitterData: null,
    lastAuthCheck: 0
  });
  
  // Hydration state
  const [isHydrated, setIsHydrated] = useState(false);
  
  // ============================================================================
  // COMPUTED VALUES
  // ============================================================================
  
  const isWalletConnected = useMemo(() => {
    if (!isHydrated) return false;
    return account.isConnected && (account.embedded.wallets?.length ?? 0) > 0;
  }, [account.isConnected, account.embedded.wallets, isHydrated]);
  
  const walletAddress = useMemo(() => {
    if (!isHydrated) return null;
    return account.embedded.wallets?.[0]?.address || null;
  }, [account.embedded.wallets, isHydrated]);
  
  const userInfo = useMemo(() => {
    if (!isHydrated) return null;
    return account.embedded?.userId || null;
  }, [account.embedded?.userId, isHydrated]);
  
  const walletType = useMemo(() => {
    if (!isHydrated) return null;
    return account.embedded.wallets?.[0]?.type || null;
  }, [account.embedded.wallets, isHydrated]);
  
  // ============================================================================
  // AUTHENTICATION METHODS
  // ============================================================================
  
  /**
   * Check if token is valid and not expired
   */
  const isTokenValid = useCallback((): boolean => {
    const token = sessionManager.getAuthToken();
    if (!token) return false;
    
    try {
      // Basic JWT validation (check if it's a valid JWT structure)
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      
      // Check expiration (basic check)
      const payload = JSON.parse(atob(parts[1]));
      const now = Math.floor(Date.now() / 1000);
      return payload.exp > now;
    } catch {
      return false;
    }
  }, [sessionManager]);
  
  /**
   * Authenticate with Para wallet and backend
   */
  const authenticate = useCallback(async (): Promise<boolean> => {
    if (!para || !isWalletConnected || !walletAddress) {
      return false;
    }
    
    setAuthState(prev => ({ ...prev, isAuthenticating: true }));
    
    try {
      const result = await sessionManager.authenticateWithPara(para, walletAddress);
      
      if (result?.success && result.token) {
        setAuthState(prev => ({
          ...prev,
          isAuthenticated: true,
          user: result.user || null,
          token: result.token || null,
          isAuthenticating: false,
          lastAuthCheck: Date.now()
        }));
        
        // Fetch user metadata after successful authentication
        await triggerUserMetadataFetching();
        
        return true;
      }
      
      setAuthState(prev => ({ ...prev, isAuthenticating: false }));
      return false;
    } catch (error) {
      console.error('Authentication failed:', error);
      setAuthState(prev => ({ ...prev, isAuthenticating: false }));
      return false;
    }
  }, [para, isWalletConnected, walletAddress, sessionManager]);
  
  /**
   * Refresh authentication token
   */
  const refreshAuth = useCallback(async (): Promise<boolean> => {
    if (!para || !isWalletConnected || !walletAddress) {
      return false;
    }
    
    setAuthState(prev => ({ ...prev, isAuthenticating: true }));
    
    try {
      // First try to validate existing token
      const authStatus = await sessionManager.verifyAuthenticationStatus();
      
      if (authStatus.isAuthenticated) {
        setAuthState(prev => ({
          ...prev,
          isAuthenticated: true,
          user: authStatus.user || null,
          isAuthenticating: false,
          lastAuthCheck: Date.now()
        }));
        return true;
      }
      
      // If token is invalid, re-authenticate
      return await authenticate();
    } catch (error) {
      console.error('Auth refresh failed:', error);
      setAuthState(prev => ({ ...prev, isAuthenticating: false }));
      return false;
    }
  }, [para, isWalletConnected, walletAddress, sessionManager, authenticate]);
  
  /**
   * Logout and clear all authentication data
   */
  const logout = useCallback(() => {
    sessionManager.clearStoredSession();
    setAuthState({
      isWalletConnected: false,
      walletAddress: null,
      userInfo: null,
      walletType: null,
      isAuthenticated: false,
      user: null,
      token: null,
      isInitializing: false,
      isAuthenticating: false,
      isApiAvailable: authState.isApiAvailable,
      twitterData: null,
      lastAuthCheck: 0
    });
  }, [sessionManager, authState.isApiAvailable]);
  
  /**
   * Get authentication token
   */
  const getAuthToken = useCallback((): string | null => {
    return sessionManager.getAuthToken();
  }, [sessionManager]);
  
  /**
   * Fetch user metadata (Twitter data, etc.)
   */
  const triggerUserMetadataFetching = useCallback(async (): Promise<void> => {
    if (!para || !isWalletConnected) return;
    
    try {
      const linkedAccountsData = await para.getLinkedAccounts({ withMetadata: true });
      
      if (linkedAccountsData) {
        // Extract Twitter username
        let twitterUsername: string | null = null;
        
        try {
          const linkedData = linkedAccountsData as any;
          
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
            const cleanUsername = twitterUsername.replace('@', '');
            const response = await fetch(`https://entangle-twitter.vercel.app/api/twitter/user/${cleanUsername}`);
            
            if (response.ok) {
              const apiResponse = await response.json();
              
              if (apiResponse.success && apiResponse.user) {
                const twitterApiData = apiResponse.user;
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
        
        // Store metadata
        const userData = {
          linkedAccounts: [{
            type: 'linked_accounts',
            metadata: linkedAccountsData,
            timestamp: Date.now()
          }],
          twitterData,
          lastUpdated: Date.now(),
          userId: account.embedded?.userId
        };
        
        if (typeof window !== 'undefined') {
          localStorage.setItem('para_user_metadata', JSON.stringify(userData));
          
          window.dispatchEvent(new CustomEvent('para_user_metadata_updated', {
            detail: { success: true, data: userData }
          }));
        }
        
        setAuthState(prev => ({ ...prev, twitterData }));
      }
    } catch (error) {
      console.error('Failed to fetch user metadata:', error);
    }
  }, [para, isWalletConnected, account.embedded?.userId]);
  
  // ============================================================================
  // INITIALIZATION EFFECTS
  // ============================================================================
  
  // Initialize hydration
  useEffect(() => {
    setIsHydrated(true);
  }, []);
  
  // Update wallet state when Para connection changes
  useEffect(() => {
    if (isHydrated) {
      setAuthState(prev => ({
        ...prev,
        isWalletConnected,
        walletAddress,
        userInfo,
        walletType
      }));
    }
  }, [isHydrated, isWalletConnected, walletAddress, userInfo, walletType]);
  
  // Check API availability once
  useEffect(() => {
    if (isHydrated) {
      const checkApiAvailability = async () => {
        try {
          const available = await apiService.isAvailable();
          setAuthState(prev => ({ ...prev, isApiAvailable: available }));
        } catch (error) {
          setAuthState(prev => ({ ...prev, isApiAvailable: false }));
        }
      };
      
      checkApiAvailability();
    }
  }, [isHydrated]);
  
  // Initialize authentication state
  useEffect(() => {
    if (isHydrated && authState.isApiAvailable) {
      const initializeAuth = async () => {
        setAuthState(prev => ({ ...prev, isInitializing: true }));
        
        try {
          // Check if we have a valid token first
          if (isTokenValid()) {
            const token = getAuthToken();
            setAuthState(prev => ({
              ...prev,
              token,
              isAuthenticated: true,
              isInitializing: false
            }));
            return;
          }
          
          // If wallet is connected but no valid token, try to authenticate
          if (isWalletConnected && walletAddress) {
            await authenticate();
          }
        } catch (error) {
          console.error('Auth initialization failed:', error);
        } finally {
          setAuthState(prev => ({ ...prev, isInitializing: false }));
        }
      };
      
      initializeAuth();
    }
  }, [isHydrated, authState.isApiAvailable, isWalletConnected, walletAddress, isTokenValid, getAuthToken, authenticate]);
  
  // ============================================================================
  // CONTEXT VALUE
  // ============================================================================
  
  const contextValue: AuthContextType = {
    ...authState,
    authenticate,
    refreshAuth,
    logout,
    getAuthToken,
    isTokenValid,
    triggerUserMetadataFetching
  };
  
  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

// ============================================================================
// AUTHENTICATION HOOK
// ============================================================================

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// ============================================================================
// AUTHENTICATION GUARD HOOK
// ============================================================================

export function useAuthGuard() {
  const auth = useAuth();
  
  return {
    isAuthenticated: auth.isAuthenticated,
    isWalletConnected: auth.isWalletConnected,
    isLoading: auth.isInitializing || auth.isAuthenticating,
    user: auth.user,
    walletAddress: auth.walletAddress
  };
}

// ============================================================================
// ROUTE PROTECTION HOOK
// ============================================================================

export function useRequireAuth() {
  const auth = useAuth();
  
  if (!auth.isAuthenticated && !auth.isInitializing) {
    throw new Error('Authentication required');
  }
  
  return auth;
}

