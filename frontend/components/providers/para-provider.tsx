"use client";
import React from "react";
import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ParaProvider, useAccount, useModal, useClient, Environment, AuthLayout } from "@getpara/react-sdk";
import { ParaEthersSigner } from "@getpara/ethers-v6-integration";
import { ethers } from "ethers";
import "@getpara/react-sdk/styles.css";
import { ClientOnly } from "./hydration-safe";
import { OptimizedLoading } from "../optimized-loading";
import { errorLogger, logWarning } from "@/lib/error-logger";
import { toast } from "sonner";

// Environment-aware logging utility
const isDevelopment = process.env.NODE_ENV === 'development';

const log = {
  info: (...args: any[]) => {
    if (isDevelopment) console.log(...args);
  },
  warn: (...args: any[]) => {
    if (isDevelopment) console.warn(...args);
  },
  error: (...args: any[]) => {
    // Always log errors, but with less detail in production
    if (isDevelopment) {
      console.error(...args);
    } else {
      console.error(args[0]); // Only log the first argument in production
    }
  },
  group: (label: string) => {
    if (isDevelopment) console.group(label);
  },
  groupEnd: () => {
    if (isDevelopment) console.groupEnd();
  },
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 0,
      refetchOnWindowFocus: true,
    },
  },
});

// RPC URL for Arbitrum Sepolia testnet
const ARBITRUM_SEPOLIA_RPC_URL = process.env.NEXT_PUBLIC_ARBITRUM_SEPOLIA_RPC_URL || "https://sepolia-rollup.arbitrum.io/rpc";

interface ParaContextType {
  isConnected: boolean;
  address: string | null;
  walletId: string | null;
  isLoading: boolean;
  error: string | null;
  openModal: () => void;
  closeModal: () => void;
  signer: ParaEthersSigner | null;
  provider: ethers.JsonRpcProvider | null;
  paraClient: any; // Raw Para client for TransactionService
}

const ParaContext = createContext<ParaContextType | undefined>(undefined);

/**
 * Simplified error boundary for Para wallet issues
 * Provides user-friendly error messages with recovery options
 */
function ParaErrorBoundary({ children }: { children: React.ReactNode }) {
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 3;

  useEffect(() => {
    const handleParaError = (event: any) => {
      const message = event.detail || event.message || 'Wallet connection failed';
      
      // Log using ErrorLogger
      errorLogger.logError(
        new Error(message),
        'ParaErrorBoundary',
        {
          operation: 'para-wallet-connection',
          eventType: 'para-error',
        }
      );
      
      setErrorMessage(message);
      setHasError(true);
    };

    const handleGlobalError = (event: ErrorEvent) => {
      // Only catch Para-related errors
      const isParaError = 
        event.message?.toLowerCase().includes('para') ||
        event.message?.includes('wallets') ||
        event.filename?.includes('para-provider');

      if (isParaError) {
        errorLogger.logError(
          new Error(event.message),
          'ParaErrorBoundary',
          {
            operation: 'global-error-handler',
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
          }
        );
        
        setErrorMessage(event.message || 'An unexpected error occurred');
        setHasError(true);
        event.preventDefault();
      }
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const isParaError = 
        event.reason?.message?.toLowerCase().includes('para') ||
        event.reason?.message?.includes('wallets');

      // Ignore backend authentication errors - they're handled gracefully
      const isBackendAuthError = 
        event.reason?.message?.includes('Para verification failed') ||
        event.reason?.message?.includes('Backend unavailable') ||
        event.reason?.message?.includes('Session expired');

      if (isParaError && !isBackendAuthError) {
        errorLogger.logError(
          event.reason instanceof Error ? event.reason : new Error(event.reason?.message || 'Connection failed'),
          'ParaErrorBoundary',
          {
            operation: 'unhandled-rejection',
            reason: event.reason,
          }
        );
        
        setErrorMessage(event.reason?.message || 'Connection failed');
        setHasError(true);
        event.preventDefault();
      } else if (isBackendAuthError) {
        // Log as warning only, don't show error modal
        if (process.env.NODE_ENV === 'development') {
          console.warn('⚠️ Backend authentication failed, continuing in wallet-only mode');
        }
        
        // Show a friendly notification instead of error modal
        toast.info('Wallet connected', {
          description: 'Some features may be limited. Backend authentication will retry automatically.',
          duration: 5000,
        });
        
        event.preventDefault();
      }
    };

    window.addEventListener('para-error', handleParaError);
    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('para-error', handleParaError);
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  const handleRetry = useCallback(() => {
    if (retryCount < maxRetries) {
      setRetryCount(prev => prev + 1);
      setHasError(false);
      setErrorMessage('');
      log.info(`Retry attempt ${retryCount + 1}/${maxRetries}`);
    } else {
      window.location.reload();
    }
  }, [retryCount]);

  if (hasError) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-red-900/20 border border-red-500 rounded-lg p-6 mb-6">
            <div className="text-red-500 text-xl mb-4 font-bold">
              Wallet Connection Error
            </div>
            <p className="text-gray-300 mb-4">
              {errorMessage || 'Unable to connect to your wallet. Please try again.'}
            </p>
            {isDevelopment && (
              <div className="text-xs text-gray-500 mt-4 p-3 bg-black/40 rounded">
                <p className="font-mono break-all">{errorMessage}</p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <button
              onClick={handleRetry}
              className="w-full bg-yellow-500 text-black px-6 py-3 rounded-lg hover:bg-yellow-400 transition-colors font-semibold"
            >
              {retryCount < maxRetries ? `Try Again (${retryCount}/${maxRetries})` : 'Reload Page'}
            </button>
            {retryCount > 0 && retryCount < maxRetries && (
              <button
                onClick={() => window.location.reload()}
                className="w-full bg-gray-700 text-white px-6 py-3 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Reload Page
              </button>
            )}
          </div>

          <div className="mt-6 text-sm text-gray-400">
            <p>If the problem persists, try:</p>
            <ul className="mt-2 space-y-1 text-left">
              <li>• Clearing your browser cache</li>
              <li>• Using a different browser</li>
              <li>• Checking your internet connection</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

/**
 * Para 2.0 Context Provider with improved error handling and retry logic
 */
function ParaContextProvider({ children }: { children: React.ReactNode }) {
  const [signer, setSigner] = useState<ParaEthersSigner | null>(null);
  const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);
  const isInitializing = useRef(false);
  const retryCount = useRef(0);
  const maxRetries = 3;
  const retryDelay = 2000; // 2 seconds

  // Use Para 2.0 hooks
  const account = useAccount();
  const { openModal, closeModal } = useModal();
  const para = useClient();

  const isConnected = account.isConnected;
  const address = account.embedded?.wallets?.[0]?.address || null;
  const walletId = account.embedded?.wallets?.[0]?.id || null;
  const isLoading = account.isLoading;
  const error = null;

  // Monitor account state changes (development only)
  useEffect(() => {
    if (!isDevelopment) return;

    log.group('Account State Changed');
    log.info('isConnected:', isConnected);
    log.info('address:', address);
    log.info('walletId:', walletId);

    // Critical check for wallet state
    if (isConnected && account.embedded && account.embedded.wallets === undefined) {
      log.error('CRITICAL: account.embedded.wallets is undefined while connected');
    }

    if (isConnected && Array.isArray(account.embedded?.wallets) && account.embedded.wallets.length > 0) {
      log.info('Wallet state is healthy');
    }

    log.groupEnd();
  }, [account, isConnected, isLoading, address, walletId]);

  /**
   * Initialize ethers provider and signer with retry logic
   */
  const initializeEthers = useCallback(async () => {
    if (!isConnected || !address) {
      return;
    }

    // Skip if already initialized
    if (signer) {
      log.info('Signer already exists, skipping initialization');
      return;
    }

    // Prevent concurrent initializations
    if (isInitializing.current) {
      log.info('Initialization in progress, skipping...');
      return;
    }

    isInitializing.current = true;

    try {
      const rpcProvider = new ethers.JsonRpcProvider(ARBITRUM_SEPOLIA_RPC_URL);
      setProvider(rpcProvider);

      // Validate wallet state
      const wallet = account.embedded?.wallets?.[0];
      
      if (!wallet || !wallet.id || wallet.address !== address) {
        log.warn('Invalid wallet state, using read-only mode');
        setSigner(null);
        retryCount.current = 0; // Reset retry count on invalid state
        return;
      }

      if (!para) {
        log.warn('Para client not ready, will retry');
        throw new Error('Para client not initialized');
      }

      // Create Para-enabled signer
      log.info('Creating ParaEthersSigner with wallet ID:', wallet.id);
      const newSigner = new ParaEthersSigner(para as any, rpcProvider, wallet.id);
      setSigner(newSigner);
      retryCount.current = 0; // Reset retry count on success
      log.info('ParaEthersSigner created successfully');

    } catch (error) {
      log.error('Error creating ParaEthersSigner:', error instanceof Error ? error.message : 'Unknown error');
      
      // Fallback to read-only provider
      const rpcProvider = new ethers.JsonRpcProvider(ARBITRUM_SEPOLIA_RPC_URL);
      setProvider(rpcProvider);
      setSigner(null);

      // Increment retry count for retry logic
      retryCount.current += 1;
    } finally {
      isInitializing.current = false;
    }
  }, [isConnected, address, account, para, signer]);

  /**
   * Clear ethers state and reset initialization flags
   */
  const clearEthers = useCallback(() => {
    setProvider(null);
    setSigner(null);
    isInitializing.current = false;
    retryCount.current = 0;
  }, []);

  /**
   * Initialize ethers when connected, with initial delay for Para SDK readiness
   */
  useEffect(() => {
    if (isConnected) {
      // Initial delay to ensure Para wallet is fully initialized
      const timer = setTimeout(() => {
        initializeEthers();
      }, 1000);
      
      return () => clearTimeout(timer);
    } else {
      clearEthers();
    }
  }, [isConnected, initializeEthers, clearEthers]);

  /**
   * Retry logic with exponential backoff
   * Only retries if connected, no signer, and under max retry limit
   */
  useEffect(() => {
    if (isConnected && !signer && !isInitializing.current && retryCount.current < maxRetries) {
      const backoffDelay = retryDelay * Math.pow(2, retryCount.current);
      
      log.info(`Scheduling retry ${retryCount.current + 1}/${maxRetries} in ${backoffDelay}ms`);
      
      const retryTimer = setTimeout(() => {
        log.info(`Retrying ParaEthersSigner creation (attempt ${retryCount.current + 1}/${maxRetries})`);
        initializeEthers();
      }, backoffDelay);
      
      return () => clearTimeout(retryTimer);
    }

    // Log if max retries reached
    if (isConnected && !signer && retryCount.current >= maxRetries) {
      log.warn('Max retry attempts reached. Operating in read-only mode.');
    }
  }, [isConnected, signer, initializeEthers]);

  return (
    <ParaContext.Provider
      value={{
        isConnected,
        address,
        walletId,
        isLoading,
        error,
        openModal,
        closeModal,
        signer,
        provider,
        paraClient: para, // Expose raw Para client
      }}>
      {children}
    </ParaContext.Provider>
  );
}

/**
 * Main Providers component that wraps everything
 * Handles Para SDK initialization with proper error handling
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const apiKey = process.env.NEXT_PUBLIC_PARA_API_KEY;
  
  if (!apiKey) {
    log.error('NEXT_PUBLIC_PARA_API_KEY is not set');
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="max-w-md text-center">
          <div className="bg-red-900/20 border border-red-500 rounded-lg p-6">
            <div className="text-red-500 text-xl mb-4 font-bold">Configuration Error</div>
            <p className="text-gray-300 mb-4">
              Unable to initialize wallet service. Please contact support if this issue persists.
            </p>
            {isDevelopment && (
              <div className="mt-4 text-xs text-gray-500 p-3 bg-black/40 rounded">
                <p className="font-mono">Missing: NEXT_PUBLIC_PARA_API_KEY</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ClientOnly
        fallback={
          <div className="min-h-screen bg-black text-white flex items-center justify-center">
            <div className="text-center">

              <div className="relative">
                <div className="absolute inset-0 flex items-center justify-center">
                  <OptimizedLoading className="w-24 h-24" />
                </div>
              </div>
              <p className="mt-20 text-lg text-yellow-500 tracking-widest">LOADING...</p>
            </div>
          </div>
        }
      >
        <ParaErrorBoundary>
          <ParaProvider
            paraClientConfig={{
              env: Environment.BETA,
              apiKey: apiKey,
            }}
            config={{
              appName: "Entangle",
            }}
            paraModalConfig={{
              logo: "/assets/logos/hero_logo.svg",
              // Enhanced theme customization to match app's design with light borders and yellow accents
              theme: {
                foregroundColor: "#ffdf9e",
                backgroundColor: "#151515", // Deep black background
                accentColor: "#ffffff", // Golden yellow primary accent (like "Go to app" button)
                mode: "dark",
                borderRadius: "lg", // More rounded corners for modern look
                font: "var(--font-dm-sans), system-ui, sans-serif",
              },
              oAuthMethods: ["TWITTER"],
              disableEmailLogin: true,
              disablePhoneLogin: true,
              authLayout: [AuthLayout.AUTH_FULL],
              recoverySecretStepEnabled: true,
              hideWallets: true,
              onRampTestMode: true,
            }}
            // Remove externalWalletConfig to allow Para to inject its own wallet  
          >
            <ParaContextProvider>
              {children}
            </ParaContextProvider>
          </ParaProvider>
        </ParaErrorBoundary>
      </ClientOnly>
    </QueryClientProvider>
  );
}

// Custom hook to use Para context
export function usePara() {
  const context = useContext(ParaContext);
  if (context === undefined) {
    throw new Error("usePara must be used within a ParaProvider");
  }
  return context;
}