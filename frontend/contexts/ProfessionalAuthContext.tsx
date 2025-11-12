'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useAccount, useClient } from '@getpara/react-sdk';
import { authManager, AuthState } from '@/lib/auth-manager';
import { errorLogger } from '@/lib/error-logger';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface AuthContextType extends AuthState {
  // Actions
  refreshAuth: () => Promise<boolean>;
  logout: () => void;
  getAuthToken: () => string | null;
  isFullyAuthenticated: () => boolean;
  isReady: () => boolean;
}

// ============================================================================
// CONTEXT CREATION
// ============================================================================

const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: React.ReactNode;
}

// ============================================================================
// ERROR BOUNDARY FOR AUTH CONTEXT
// Requirement: 6.1, 6.2
// ============================================================================

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class AuthErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error using ErrorLogger
    // Requirement: 6.1, 6.2, 9.3
    errorLogger.logError(error, 'AuthErrorBoundary', {
      componentStack: errorInfo.componentStack,
      operation: 'render',
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <h2>Authentication Error</h2>
          <p>Please refresh the page to continue.</p>
          {process.env.NODE_ENV === 'development' && this.state.error && (
            <pre style={{ textAlign: 'left', background: '#f5f5f5', padding: '10px' }}>
              {this.state.error.message}
            </pre>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// PROFESSIONAL AUTHENTICATION PROVIDER
// Requirements: 2.1, 2.2, 2.3, 2.4, 7.2, 7.4
// ============================================================================

/**
 * Enhanced Authentication Provider with optimized state management
 * 
 * IMPROVEMENTS:
 * - Simplified context provider logic with cleaner state synchronization
 * - Optimized subscription management with proper cleanup
 * - Removed redundant state updates through memoization
 * - Added error boundary for better error handling
 * - Improved performance with useMemo and useCallback
 * - Single initialization path with dependency tracking
 * 
 * Requirements: 2.1, 2.2, 2.3, 2.4, 7.2, 7.4
 */
export function ProfessionalAuthProvider({ children }: AuthProviderProps) {
  // ============================================================================
  // STATE MANAGEMENT
  // Requirement: 2.1 - Single source of truth
  // ============================================================================
  
  const [authState, setAuthState] = useState<AuthState>(() => authManager.getState());
  const [isHydrated, setIsHydrated] = useState(false);
  
  // Track initialization to prevent redundant calls
  // Requirement: 7.2 - Optimize performance
  const initializationRef = useRef<{
    isWalletConnected: boolean;
    walletAddress: string | null;
    userInfo: any;
    walletType: string | null;
  } | null>(null);
  
  // ============================================================================
  // PARA SDK INTEGRATION
  // ============================================================================
  
  const account = useAccount();
  const para = useClient();
  
  // Memoize computed values to prevent unnecessary re-renders
  // Requirement: 7.4 - Minimize re-renders
  const walletState = useMemo(() => ({
    isWalletConnected: account.isConnected && (account.embedded?.wallets?.length ?? 0) > 0,
    walletAddress: account.embedded?.wallets?.[0]?.address || null,
    userInfo: account.embedded?.userId || null,
    walletType: account.embedded?.wallets?.[0]?.type || null
  }), [
    account.isConnected,
    account.embedded?.wallets,
    account.embedded?.userId
  ]);
  
  // ============================================================================
  // SUBSCRIPTION MANAGEMENT
  // Requirement: 2.3 - State propagation within 100ms
  // ============================================================================
  
  useEffect(() => {
    // Subscribe to AuthManager state changes
    const unsubscribe = authManager.subscribe((newState) => {
      // Only update if state actually changed (prevent redundant updates)
      // Requirement: 7.4 - Remove redundant state updates
      setAuthState(prevState => {
        // Quick reference equality check
        if (prevState === newState) return prevState;
        
        // Deep comparison for critical fields to avoid unnecessary re-renders
        const hasChanged = 
          prevState.isAuthenticated !== newState.isAuthenticated ||
          prevState.isWalletConnected !== newState.isWalletConnected ||
          prevState.walletAddress !== newState.walletAddress ||
          prevState.isInitialized !== newState.isInitialized ||
          prevState.isInitializing !== newState.isInitializing ||
          prevState.token !== newState.token ||
          prevState.user !== newState.user ||
          prevState.twitterData !== newState.twitterData;
        
        return hasChanged ? newState : prevState;
      });
    });
    
    // Cleanup subscription on unmount
    return unsubscribe;
  }, []); // Empty dependency array - subscribe once
  
  // ============================================================================
  // HYDRATION MANAGEMENT
  // ============================================================================
  
  useEffect(() => {
    setIsHydrated(true);
  }, []);
  
  // ============================================================================
  // AUTHENTICATION INITIALIZATION
  // Requirement: 2.2 - Consistent API across components
  // ============================================================================
  
  useEffect(() => {
    if (!isHydrated) return;
    
    // Check if wallet state has actually changed to prevent redundant initialization
    // Requirement: 7.2 - Reduce authentication checks through caching
    const hasWalletStateChanged = 
      !initializationRef.current ||
      initializationRef.current.isWalletConnected !== walletState.isWalletConnected ||
      initializationRef.current.walletAddress !== walletState.walletAddress ||
      initializationRef.current.userInfo !== walletState.userInfo ||
      initializationRef.current.walletType !== walletState.walletType;
    
    if (!hasWalletStateChanged) {
      return; // Skip initialization if nothing changed
    }
    
    // Update initialization reference
    initializationRef.current = { ...walletState };
    
    // Development-only logging
    // Requirement: 9.3
    if (process.env.NODE_ENV === 'development') {
      console.log('🚀 ProfessionalAuthProvider: Initializing auth with wallet state:', walletState);
    }
    
    // Initialize authentication with current wallet state
    // Requirement: 2.1 - Single AuthManager instance
    authManager.initializeAuth(
      walletState.isWalletConnected,
      walletState.walletAddress,
      walletState.userInfo,
      walletState.walletType,
      para
    );
  }, [isHydrated, walletState, para]);
  
  // ============================================================================
  // MEMOIZED ACTIONS
  // Requirement: 7.4 - Optimize with useCallback
  // ============================================================================
  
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
  
  // ============================================================================
  // MEMOIZED CONTEXT VALUE
  // Requirement: 7.4 - Prevent unnecessary re-renders
  // ============================================================================
  
  const contextValue = useMemo<AuthContextType>(() => ({
    ...authState,
    refreshAuth,
    logout,
    getAuthToken,
    isFullyAuthenticated,
    isReady
  }), [authState, refreshAuth, logout, getAuthToken, isFullyAuthenticated, isReady]);
  
  // ============================================================================
  // RENDER WITH ERROR BOUNDARY
  // Requirement: 6.1, 6.2 - Better error boundaries
  // ============================================================================
  
  return (
    <AuthErrorBoundary>
      <AuthContext.Provider value={contextValue}>
        {children}
      </AuthContext.Provider>
    </AuthErrorBoundary>
  );
}

// ============================================================================
// AUTHENTICATION HOOK
// Requirement: 2.2 - Consistent API across components
// ============================================================================

/**
 * Primary hook for accessing authentication state and actions
 * 
 * @throws {Error} If used outside of ProfessionalAuthProvider
 * @returns {AuthContextType} Complete authentication context
 * 
 * Requirements: 2.2, 9.1
 */
export function useProfessionalAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useProfessionalAuth must be used within a ProfessionalAuthProvider');
  }
  return context;
}

// ============================================================================
// AUTHENTICATION GUARD HOOK
// Requirement: 2.2 - Simplified API for route protection
// ============================================================================

/**
 * Simplified hook for authentication guards and protected routes
 * 
 * @returns Computed authentication status for route protection
 * 
 * Requirements: 2.2, 7.4
 */
export function useAuthGuard() {
  const auth = useProfessionalAuth();
  
  // Memoize computed values to prevent unnecessary re-renders
  // Requirement: 7.4
  return useMemo(() => ({
    isAuthenticated: auth.isAuthenticated,
    isWalletConnected: auth.isWalletConnected,
    isLoading: !auth.isInitialized,
    user: auth.user,
    walletAddress: auth.walletAddress,
    canAccess: auth.isFullyAuthenticated(),
    isReady: auth.isReady()
  }), [
    auth.isAuthenticated,
    auth.isWalletConnected,
    auth.isInitialized,
    auth.user,
    auth.walletAddress,
    auth.isFullyAuthenticated,
    auth.isReady
  ]);
}

// ============================================================================
// ROUTE PROTECTION HOOK
// Requirement: 2.2 - Automatic redirect for protected routes
// ============================================================================

/**
 * Hook that automatically redirects unauthenticated users
 * Use this in protected pages/components
 * 
 * @returns {AuthContextType} Complete authentication context
 * 
 * Requirements: 2.2
 */
export function useRequireAuth(): AuthContextType {
  const auth = useProfessionalAuth();
  
  useEffect(() => {
    // Only redirect if fully initialized and not authenticated
    if (!auth.isFullyAuthenticated() && auth.isReady()) {
      if (typeof window !== 'undefined') {
        window.location.href = '/';
      }
    }
  }, [auth]);
  
  return auth;
}

