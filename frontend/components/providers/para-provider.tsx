"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ParaProvider } from "@getpara/react-sdk";
import "@getpara/react-sdk/styles.css";
import { ClientOnly } from "./hydration-safe";
import { Environment } from "@getpara/react-sdk";
import { useState, useEffect } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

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
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-yellow-400 mx-auto"></div>
              <p className="mt-4 text-lg">Loading...</p>
            </div>
          </div>
        }
      >
        <ParaErrorBoundary>
          <ParaProvider
            paraClientConfig={{
              apiKey: apiKey,
              env: Environment.DEVELOPMENT,
            }}
            config={{
              appName: "Entangle",
            }}
            paraModalConfig={{
              // Enable Twitter OAuth
              logo: "/assets/logos/hero_logo.svg",
              oAuthMethods: ["TWITTER"],
              // Enable wallet injection for transaction signing
              hideWallets: false,
              // Enable on-ramp in test mode (set to false for production)
              onRampTestMode: true,
              disableEmailLogin: true,
              disablePhoneLogin: true,
              // Enhanced theme customization to match app's design with light borders and yellow accents
              theme: {
                foregroundColor: "#FFFFFF",
                backgroundColor: "#0A0A0A", // Deep black background
                accentColor: "#FFD700", // Golden yellow primary accent (like "Go to app" button)
                mode: "dark",
                borderRadius: "xl", // More rounded corners for modern look
                font: "var(--font-dm-sans), system-ui, sans-serif",
              },
              // Enhanced styling for better UX
              recoverySecretStepEnabled: true,
              twoFactorAuthEnabled: false,
            }}
            // Remove externalWalletConfig to allow Para to inject its own wallet  
          >
            {children}
          </ParaProvider>
        </ParaErrorBoundary>
      </ClientOnly>
    </QueryClientProvider>
  );
}