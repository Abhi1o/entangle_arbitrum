"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ParaProvider, useAccount, useModal } from "@getpara/react-sdk";
import { ParaEthersSigner } from "@getpara/ethers-v6-integration";
import { ethers } from "ethers";
import { para } from "@/lib/para";
import "@getpara/react-sdk/styles.css";
import { ClientOnly } from "./hydration-safe";
import { Environment } from "@getpara/react-sdk";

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
  
  // Use Para 2.0 hooks
  const account = useAccount();
  const { openModal, closeModal } = useModal();
  
  const isConnected = account.isConnected;
  const address = account.embedded?.wallets?.[0]?.address || null;
  const isLoading = account.isLoading;
  const error = null; // Para 2.0 may handle errors differently

  const initializeEthers = useCallback(() => {
    if (isConnected && address) {
      const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
      setProvider(provider);
      
      // Create Para-enabled signer for transaction signing
      const signer = new ParaEthersSigner(para, provider);
      setSigner(signer);
    }
  }, [isConnected, address]);

  const clearEthers = useCallback(() => {
    setProvider(null);
    setSigner(null);
  }, []);

  useEffect(() => {
    if (isConnected) {
      initializeEthers();
    } else {
      clearEthers();
    }
  }, [isConnected, initializeEthers, clearEthers]);

  return (
    <ParaContext.Provider
      value={{
        isConnected,
        address,
        walletId: null, // Para 2.0 may not expose walletId directly
        isLoading,
        error,
        openModal,
        closeModal,
        signer,
        provider,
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
                  <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-24 h-24 rounded-2xl object-contain"
                  >
                    <source src="/assets/logo_animation_loading.mp4" type="video/mp4" />
                  </video>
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