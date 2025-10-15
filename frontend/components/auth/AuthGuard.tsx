'use client';

import React from 'react';
import { useAuthGuard } from '@/contexts/ProfessionalAuthContext';
import { ClientOnly } from './ClientOnly';

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireAuth?: boolean;
  requireWallet?: boolean;
}

/**
 * 🚀 PROFESSIONAL AUTHENTICATION GUARD
 * 
 * This component protects routes using the SINGLE-CHECK authentication system.
 * No redundant API calls - uses cached authentication state.
 */
export function AuthGuard({ 
  children, 
  fallback, 
  requireAuth = false, 
  requireWallet = false 
}: AuthGuardProps) {
  const { isAuthenticated, isWalletConnected, isLoading, canAccess } = useAuthGuard();
  
  // Show loading state while initializing
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }
  
  // Check authentication requirements
  if (requireAuth && !isAuthenticated) {
    return fallback || (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <h2 className="text-2xl font-bold mb-4">Authentication Required</h2>
        <p className="text-gray-400 mb-6">Please connect your wallet to access this page.</p>
        <button 
          onClick={() => window.location.href = '/'}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Go to Home
        </button>
      </div>
    );
  }
  
  // Check wallet requirements
  if (requireWallet && !isWalletConnected) {
    return fallback || (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <h2 className="text-2xl font-bold mb-4">Wallet Required</h2>
        <p className="text-gray-400 mb-6">Please connect your Para wallet to access this page.</p>
        <button 
          onClick={() => window.location.href = '/'}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Go to Home
        </button>
      </div>
    );
  }
  
  // Check combined requirements
  if (requireAuth && requireWallet && !canAccess) {
    return fallback || (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <h2 className="text-2xl font-bold mb-4">Full Authentication Required</h2>
        <p className="text-gray-400 mb-6">Please connect your wallet and authenticate to access this page.</p>
        <button 
          onClick={() => window.location.href = '/'}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Go to Home
        </button>
      </div>
    );
  }
  
  return <>{children}</>;
}

/**
 * Higher-order component for protecting pages
 */
export function withAuthGuard<P extends object>(
  Component: React.ComponentType<P>,
  options: {
    requireAuth?: boolean;
    requireWallet?: boolean;
    fallback?: React.ReactNode;
  } = {}
) {
  return function AuthGuardedComponent(props: P) {
    return (
      <ClientOnly>
        <AuthGuard {...options}>
          <Component {...props} />
        </AuthGuard>
      </ClientOnly>
    );
  };
}

/**
 * Hook for conditional rendering based on authentication state
 */
export function useAuthConditional() {
  const { isAuthenticated, isWalletConnected, isLoading, canAccess } = useAuthGuard();
  
  return {
    showWhenAuthenticated: (component: React.ReactNode) => 
      isAuthenticated ? component : null,
    showWhenWalletConnected: (component: React.ReactNode) => 
      isWalletConnected ? component : null,
    showWhenFullyAuthenticated: (component: React.ReactNode) => 
      canAccess ? component : null,
    showWhenNotAuthenticated: (component: React.ReactNode) => 
      !isAuthenticated && !isLoading ? component : null,
    showWhenLoading: (component: React.ReactNode) => 
      isLoading ? component : null
  };
}