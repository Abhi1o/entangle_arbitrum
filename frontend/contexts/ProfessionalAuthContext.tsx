'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAccount, useClient } from '@getpara/react-sdk';
import { authManager, AuthState } from '@/lib/auth-manager';

// ============================================================================
// PROFESSIONAL AUTHENTICATION CONTEXT
// ============================================================================

interface AuthContextType extends AuthState {
  // Actions
  refreshAuth: () => Promise<boolean>;
  logout: () => void;
  getAuthToken: () => string | null;
  isFullyAuthenticated: () => boolean;
  isReady: () => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * 🚀 PROFESSIONAL AUTHENTICATION PROVIDER
 * 
 * This provider implements the SINGLE-CHECK authentication system:
 * - Authentication is checked ONLY ONCE on app initialization
 * - State is cached and shared across all components
 * - No redundant API calls on page navigation
 * - Professional token management
 */
export function ProfessionalAuthProvider({ children }: AuthProviderProps) {
  const [authState, setAuthState] = useState<AuthState>(authManager.getState());
  const [isHydrated, setIsHydrated] = useState(false);
  
  // Para SDK hooks
  const account = useAccount();
  const para = useClient();
  
  // Computed values
  const isWalletConnected = account.isConnected && account.embedded.wallets?.length > 0;
  const walletAddress = account.embedded.wallets?.[0]?.address || null;
  const userInfo = account.embedded?.userId || null;
  const walletType = account.embedded.wallets?.[0]?.type || null;
  
  // Subscribe to authentication state changes
  useEffect(() => {
    const unsubscribe = authManager.subscribe((newState) => {
      setAuthState(newState);
    });
    
    return unsubscribe;
  }, []);
  
  // Initialize hydration
  useEffect(() => {
    setIsHydrated(true);
  }, []);
  
  // 🚀 SINGLE AUTHENTICATION CHECK - This runs only once on app initialization
  useEffect(() => {
    if (!isHydrated) return;
    
    console.log('🚀 ProfessionalAuthProvider: Starting SINGLE authentication check...');
    
    // Initialize authentication with the professional manager
    authManager.initializeAuth(
      isWalletConnected,
      walletAddress,
      userInfo,
      walletType,
      para
    );
  }, [isHydrated, isWalletConnected, walletAddress, userInfo, walletType, para]);
  
  // Actions
  const refreshAuth = useCallback(async (): Promise<boolean> => {
    return await authManager.refreshAuth();
  }, []);
  
  const logout = useCallback(() => {
    authManager.logout();
  }, []);
  
  const getAuthToken = useCallback((): string | null => {
    return authManager.getAuthToken();
  }, []);
  
  const isFullyAuthenticated = useCallback((): boolean => {
    return authManager.isFullyAuthenticated();
  }, []);
  
  const isReady = useCallback((): boolean => {
    return authManager.isReady();
  }, []);
  
  // Context value
  const contextValue: AuthContextType = {
    ...authState,
    refreshAuth,
    logout,
    getAuthToken,
    isFullyAuthenticated,
    isReady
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

export function useProfessionalAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useProfessionalAuth must be used within a ProfessionalAuthProvider');
  }
  return context;
}

// ============================================================================
// AUTHENTICATION GUARD HOOK
// ============================================================================

export function useAuthGuard() {
  const auth = useProfessionalAuth();
  
  return {
    isAuthenticated: auth.isAuthenticated,
    isWalletConnected: auth.isWalletConnected,
    isLoading: !auth.isInitialized,
    user: auth.user,
    walletAddress: auth.walletAddress,
    canAccess: auth.isFullyAuthenticated(),
    isReady: auth.isReady()
  };
}

// ============================================================================
// ROUTE PROTECTION HOOK
// ============================================================================

export function useRequireAuth() {
  const auth = useProfessionalAuth();
  
  if (!auth.isFullyAuthenticated() && auth.isReady()) {
    // Redirect to home if not authenticated
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  }
  
  return auth;
}

