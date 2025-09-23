"use client";
import React from "react";
import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ParaProvider, useAccount, useModal, useClient } from "@getpara/react-sdk";
import { ParaEthersSigner } from "@getpara/ethers-v6-integration";
import { ethers } from "ethers";
// import { para } from "@/lib/para"; // We'll use the para from useClient hook instead
import "@getpara/react-sdk/styles.css";
import { ClientOnly } from "./hydration-safe";
import { Environment } from "@getpara/react-sdk";
import { OptimizedLoading } from "../optimized-loading";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 0,
      refetchOnWindowFocus: true,
    },
  },
});

// RPC URL for Avalanche Fuji testnet
const FUJI_RPC_URL = process.env.NEXT_PUBLIC_FUJI_RPC_URL || "https://api.avax-test.network/ext/bc/C/rpc";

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

// Error boundary component for Para wallet issues
function ParaErrorBoundary({ children }: { children: React.ReactNode }) {
  const [hasError, setHasError] = useState(false);
  const [errorDetails, setErrorDetails] = useState<string>('');

  useEffect(() => {
    // Listen for Para wallet errors
    const handleParaError = (event: any) => {
      console.error('🚨 Para wallet error detected:', event);
      setErrorDetails(event.detail || 'Unknown Para wallet error');
      setHasError(true);
    };

    // Listen for Para SDK import errors (like PARA_STORAGE_PREFIX)
    const handleImportError = (event: any) => {
      if (event.message && event.message.includes('PARA_STORAGE_PREFIX')) {
        console.warn('⚠️ Para SDK import error detected (non-critical):', event.message);
        // Don't set hasError for import errors as they're non-critical
        return;
      }
    };

    window.addEventListener('para-error', handleParaError);
    window.addEventListener('error', handleImportError);
    
    return () => {
      window.removeEventListener('para-error', handleParaError);
      window.removeEventListener('error', handleImportError);
    };
  }, []);

  if (hasError) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="text-red-500 text-xl mb-4">🚨 Para Wallet Error</div>
          <p className="text-lg mb-4">{errorDetails}</p>
          <button 
            onClick={() => setHasError(false)}
            className="bg-yellow-500 text-black px-4 py-2 rounded hover:bg-yellow-400 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

// Para 2.0 Context Provider that wraps the official ParaProvider
function ParaContextProvider({ children }: { children: React.ReactNode }) {
  const [signer, setSigner] = useState<ParaEthersSigner | null>(null);
  const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);
  const isInitializing = useRef(false);
  
  // Use Para 2.0 hooks
  const account = useAccount();
  const { openModal, closeModal } = useModal();
  const para = useClient();
  
  const isConnected = account.isConnected;
  const address = account.embedded?.wallets?.[0]?.address || null;
  const walletId = account.embedded?.wallets?.[0]?.id || null;
  const isLoading = account.isLoading;
  const error = null; // Para 2.0 may handle errors differently

  const initializeEthers = useCallback(async () => {
    if (isConnected && address) {
      // Prevent unnecessary re-initialization if signer already exists
      if (signer) {
        console.log('✅ ParaEthersSigner already exists, skipping initialization');
        return;
      }

      // Prevent multiple simultaneous initializations
      if (isInitializing.current) {
        console.log('⏳ Initialization already in progress, skipping...');
        return;
      }

      isInitializing.current = true;

      try {
        const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
        setProvider(provider);
        
        // Wait for Para wallet to be fully ready
        console.log('🔍 Para wallet state:', {
          para: !!para,
          isConnected,
          address,
          accountEmbedded: account.embedded
        });
        
        // Check if we have a valid wallet from the account
        const wallet = account.embedded?.wallets?.[0];
        if (wallet && wallet.address === address && para && wallet.id) {
          console.log('✅ Valid wallet found, creating ParaEthersSigner...');
          console.log('🔑 Wallet ID:', wallet.id);
          console.log('🔑 Wallet type:', wallet.type);
          
          // Create Para-enabled signer for transaction signing
          // Pass the wallet ID explicitly to the ParaEthersSigner constructor
          const newSigner = new ParaEthersSigner(para as any, provider, wallet.id);
          setSigner(newSigner);
          console.log('✅ ParaEthersSigner created successfully');
        } else {
          console.warn('⚠️ No valid wallet found in account, using read-only mode');
          console.log('Account details:', {
            hasAccount: !!account,
            hasEmbedded: !!account.embedded,
            walletsCount: account.embedded?.wallets?.length || 0,
            walletAddress: wallet?.address,
            expectedAddress: address,
            hasPara: !!para
          });
          setSigner(null);
        }
      } catch (error) {
        console.error('❌ Error creating ParaEthersSigner:', error);
        console.error('Error details:', {
          message: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
          name: error instanceof Error ? error.name : 'Unknown'
        });
        
        // Fallback: create a regular provider without Para integration
        const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
        setProvider(provider);
        setSigner(null); // Will use read-only mode
      } finally {
        isInitializing.current = false;
      }
    }
  }, [isConnected, address, walletId, account, signer]);

  const clearEthers = useCallback(() => {
    setProvider(null);
    setSigner(null);
    isInitializing.current = false;
  }, []);

  useEffect(() => {
    if (isConnected) {
      // Add a small delay to ensure Para wallet is fully initialized
      const timer = setTimeout(() => {
        initializeEthers();
      }, 1000); // 1 second delay
      
      return () => {
        clearTimeout(timer);
      };
    } else {
      clearEthers();
    }
  }, [isConnected, initializeEthers, clearEthers]);

  // Separate effect for retry logic - only runs when signer is null and we're connected
  useEffect(() => {
    if (isConnected && !signer) {
      const retryTimer = setTimeout(() => {
        console.log('🔄 Retrying ParaEthersSigner creation...');
        initializeEthers();
      }, 3000); // 3 second retry
      
      return () => {
        clearTimeout(retryTimer);
      };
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

// Main Providers component that wraps everything
export function Providers({ children }: { children: React.ReactNode }) {
  // Get API key from environment variables
  const apiKey = process.env.NEXT_PUBLIC_PARA_API_KEY;
  
  if (!apiKey) {
    console.error('❌ NEXT_PUBLIC_PARA_API_KEY is not set');
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">Configuration Error</div>
          <p className="text-lg">Para API key is missing. Please check your environment variables.</p>
          <div className="mt-4 text-sm text-gray-400">
            <p>Required: NEXT_PUBLIC_PARA_API_KEY</p>
            <p>Current value: {process.env.NEXT_PUBLIC_PARA_API_KEY || 'undefined'}</p>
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
              authLayout: ["AUTH:FULL"],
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