# Para SDK - Complete Code Samples

## Overview
This document contains the exact code we're using with Para SDK 2.0.0-alpha.53 that's causing the Add Funds/Withdraw error.

---

## 1. ParaProvider Configuration

**File**: `frontend/components/providers/para-provider.tsx`

### Full Provider Setup
```typescript
"use client";
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ParaProvider, useAccount, useModal, useClient, Environment, AuthLayout } from "@getpara/react-sdk";
import { ParaEthersSigner } from "@getpara/ethers-v6-integration";
import { ethers } from "ethers";
import "@getpara/react-sdk/styles.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 0,
      refetchOnWindowFocus: true,
    },
  },
});

const FUJI_RPC_URL = "https://api.avax-test.network/ext/bc/C/rpc";

// Main Providers component
export function Providers({ children }: { children: React.ReactNode }) {
  const apiKey = process.env.NEXT_PUBLIC_PARA_API_KEY;

  if (!apiKey) {
    return <div>Para API key is missing</div>;
  }

  return (
    <QueryClientProvider client={queryClient}>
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
          theme: {
            foregroundColor: "#ffdf9e",
            backgroundColor: "#151515",
            accentColor: "#ffffff",
            mode: "dark",
            borderRadius: "lg",
            font: "var(--font-dm-sans), system-ui, sans-serif",
          },
          oAuthMethods: ["TWITTER"],
          disableEmailLogin: true,
          disablePhoneLogin: true,
          authLayout: [AuthLayout.AUTH_FULL],
          recoverySecretStepEnabled: true,
          hideWallets: true,
          onRampTestMode: true,  // ✅ Enabled for Fuji testnet
        }}
      >
        <ParaContextProvider>
          {children}
        </ParaContextProvider>
      </ParaProvider>
    </QueryClientProvider>
  );
}
```

### Context Provider (Where Error Occurs)
```typescript
function ParaContextProvider({ children }: { children: React.ReactNode }) {
  const [signer, setSigner] = useState<ParaEthersSigner | null>(null);
  const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);

  // Use Para 2.0 hooks
  const account = useAccount();
  const { openModal, closeModal } = useModal();
  const para = useClient();

  const isConnected = account.isConnected;

  // ⚠️ ERROR OCCURS HERE - Line 103-104
  // When openModal({ step: ADD_FUNDS_BUY }) is called,
  // account.embedded.wallets becomes undefined
  const address = account.embedded?.wallets?.[0]?.address || null;
  const walletId = account.embedded?.wallets?.[0]?.id || null;
  const isLoading = account.isLoading;

  return (
    <ParaContext.Provider
      value={{
        isConnected,
        address,
        walletId,
        isLoading,
        openModal,
        closeModal,
        signer,
        provider,
        paraClient: para,
      }}
    >
      {children}
    </ParaContext.Provider>
  );
}
```

---

## 2. Add Funds / Withdraw Buttons Implementation

**File**: `frontend/components/auth/UserAccountMenu.tsx`

### Full Implementation
```typescript
"use client";
import { useCallback, useState, useEffect, useRef } from "react";
import { useModal, ModalStep } from "@getpara/react-sdk";
import { toast } from "sonner";

function FundingButtons() {
  const { openModal, isOpen } = useModal();
  const [pendingStep, setPendingStep] = useState<ModalStep | null>(null);
  const wasOpenRef = useRef(false);

  // Handle navigation to specific step once modal is open
  useEffect(() => {
    if (isOpen && !wasOpenRef.current && pendingStep) {
      // Modal just opened, now navigate to the desired step
      const timer = setTimeout(() => {
        try {
          console.log('🔍 Navigating to step:', pendingStep);
          console.log('🔍 Account state before navigation:', {
            hasEmbedded: !!account.embedded,
            hasWallets: !!account.embedded?.wallets,
            walletsCount: account.embedded?.wallets?.length
          });

          openModal({ step: pendingStep });
          setPendingStep(null);
        } catch (error) {
          console.error('❌ Error navigating to modal step:', error);
          setPendingStep(null);
        }
      }, 100);

      return () => clearTimeout(timer);
    }

    wasOpenRef.current = isOpen;
  }, [isOpen, pendingStep, openModal]);

  const handleAddFunds = useCallback(() => {
    try {
      console.log('🔵 Add Funds button clicked');
      console.log('🔍 Modal isOpen:', isOpen);

      if (!isOpen) {
        // Modal is closed, so we need to open it first then navigate
        console.log('📤 Opening modal first...');
        setPendingStep(ModalStep.ADD_FUNDS_BUY);
        openModal();
      } else {
        // Modal is already open, navigate directly
        console.log('📤 Navigating directly to Add Funds...');
        setTimeout(() => {
          try {
            openModal({ step: ModalStep.ADD_FUNDS_BUY });
          } catch (error) {
            console.error('❌ Error opening Add Funds:', error);
            openModal();  // Fallback: just keep modal open
          }
        }, 10);
      }
    } catch (error) {
      console.error('❌ Error in handleAddFunds:', error);
      toast.error('Unable to open Add Funds. Please try again.');
    }
  }, [isOpen, openModal]);

  const handleWithdraw = useCallback(() => {
    try {
      console.log('🟣 Withdraw button clicked');
      console.log('🔍 Modal isOpen:', isOpen);

      if (!isOpen) {
        // Modal is closed, so we need to open it first then navigate
        console.log('📤 Opening modal first...');
        setPendingStep(ModalStep.ADD_FUNDS_WITHDRAW);
        openModal();
      } else {
        // Modal is already open, navigate directly
        console.log('📤 Navigating directly to Withdraw...');
        setTimeout(() => {
          try {
            openModal({ step: ModalStep.ADD_FUNDS_WITHDRAW });
          } catch (error) {
            console.error('❌ Error opening Withdraw:', error);
            openModal();  // Fallback: just keep modal open
          }
        }, 10);
      }
    } catch (error) {
      console.error('❌ Error in handleWithdraw:', error);
      toast.error('Unable to open Withdraw. Please try again.');
    }
  }, [isOpen, openModal]);

  return (
    <div className="px-4 pt-5">
      <div className="grid grid-cols-2 gap-4 w-full">
        {/* Add Funds Button */}
        <button
          onClick={handleAddFunds}
          className="w-full h-16 rounded-xl bg-[#FEDE9D] text-black hover:bg-[#e3c589] transition-colors flex flex-col items-center justify-center"
        >
          <span className="text-sm font-semibold">Add Funds</span>
        </button>

        {/* Withdraw Button */}
        <button
          onClick={handleWithdraw}
          className="w-full h-16 rounded-xl hover:bg-[#1f1f1f] transition-colors flex flex-col items-center justify-center border border-[#FEDE9D]"
        >
          <span className="text-sm font-semibold text-white">Withdraw</span>
        </button>
      </div>
    </div>
  );
}
```

---

## 3. Alternative Approaches Tried

### Approach 1: Direct Modal Opening (Crashes Immediately)
```typescript
// ❌ This crashes immediately
const handleAddFunds = () => {
  openModal({ step: ModalStep.ADD_FUNDS_BUY });
};

// Error: Cannot read properties of undefined (reading '0')
```

### Approach 2: Two-Step with Delay (Still Crashes)
```typescript
// ⚠️ This still crashes, just slightly delayed
const handleAddFunds = () => {
  openModal();  // Step 1
  setTimeout(() => {
    openModal({ step: ModalStep.ADD_FUNDS_BUY });  // Step 2 - CRASHES HERE
  }, 100);
};

// Error: Cannot read properties of undefined (reading '0')
```

### Approach 3: State-Based Navigation (Current - Still Crashes)
```typescript
// ⚠️ Current approach - still crashes
const [pendingStep, setPendingStep] = useState<ModalStep | null>(null);

const handleAddFunds = () => {
  if (!isOpen) {
    setPendingStep(ModalStep.ADD_FUNDS_BUY);
    openModal();
  } else {
    openModal({ step: ModalStep.ADD_FUNDS_BUY });  // CRASHES HERE
  }
};

useEffect(() => {
  if (isOpen && pendingStep) {
    setTimeout(() => {
      openModal({ step: pendingStep });  // CRASHES HERE
    }, 100);
  }
}, [isOpen, pendingStep]);

// Error: Cannot read properties of undefined (reading '0')
```

---

## 4. Debugging Code

### Console Logging Before Error
```typescript
// Add this to ParaContextProvider to debug
useEffect(() => {
  console.log('🔍 Account State Changed:', {
    isConnected: account.isConnected,
    isLoading: account.isLoading,
    hasEmbedded: !!account.embedded,
    hasWallets: !!account.embedded?.wallets,
    walletsType: typeof account.embedded?.wallets,
    walletsIsArray: Array.isArray(account.embedded?.wallets),
    walletsLength: account.embedded?.wallets?.length,
    wallets: account.embedded?.wallets,
  });
}, [account]);

// Output when working:
// ✅ { hasWallets: true, walletsType: 'object', walletsIsArray: true, walletsLength: 1 }

// Output when error occurs:
// ❌ { hasWallets: false, walletsType: 'undefined', walletsIsArray: false }
```

### Error Boundary to Catch
```typescript
function ParaErrorBoundary({ children }: { children: React.ReactNode }) {
  const [hasError, setHasError] = useState(false);
  const [errorDetails, setErrorDetails] = useState<string>('');

  useEffect(() => {
    const handleError = (event: any) => {
      console.error('🚨 Para wallet error detected:', event);
      if (event.message?.includes('Cannot read properties of undefined')) {
        setErrorDetails('Account wallet data became undefined during modal operation');
        setHasError(true);
      }
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (hasError) {
    return (
      <div>
        <h1>Para Wallet Error</h1>
        <p>{errorDetails}</p>
        <button onClick={() => setHasError(false)}>Try Again</button>
      </div>
    );
  }

  return <>{children}</>;
}
```

---

## 5. Expected vs Actual Behavior

### Expected Behavior
```typescript
// User clicks Add Funds
handleAddFunds();

// Expected flow:
1. openModal({ step: ModalStep.ADD_FUNDS_BUY }) called
2. account.embedded.wallets remains [wallet]  ✅
3. Modal opens to Add Funds screen  ✅
4. User can purchase crypto  ✅
```

### Actual Behavior
```typescript
// User clicks Add Funds
handleAddFunds();

// Actual flow:
1. openModal({ step: ModalStep.ADD_FUNDS_BUY }) called
2. account.embedded.wallets becomes undefined  ❌
3. ParaContextProvider tries to access wallets[0]  ❌
4. Application crashes  ❌
5. Error: Cannot read properties of undefined (reading '0')
```

---

## 6. Working Features (For Comparison)

### Standard Modal Open (Works Fine)
```typescript
// ✅ This works perfectly
const handleOpenModal = () => {
  openModal();  // Opens to default auth/wallet view
};

// No crash, modal opens successfully
```

### Account Access (Works When No Modal Transition)
```typescript
// ✅ This works when not transitioning modals
const getWalletAddress = () => {
  if (account.embedded?.wallets?.[0]?.address) {
    return account.embedded.wallets[0].address;
  }
  return null;
};

// Works fine when modal is not transitioning
```

---

## 7. Minimal Reproduction Case

### Simplest Code to Reproduce Error
```typescript
import { ParaProvider, useModal, useAccount, ModalStep, Environment } from "@getpara/react-sdk";

export function App() {
  return (
    <ParaProvider
      paraClientConfig={{ env: Environment.BETA, apiKey: "your-key" }}
      paraModalConfig={{ onRampTestMode: true }}
    >
      <TestComponent />
    </ParaProvider>
  );
}

function TestComponent() {
  const { openModal } = useModal();
  const account = useAccount();

  // Log account state
  console.log('Wallets:', account.embedded?.wallets);

  return (
    <button onClick={() => {
      console.log('Before:', account.embedded?.wallets);  // ✅ Shows array

      openModal({ step: ModalStep.ADD_FUNDS_BUY });

      console.log('After:', account.embedded?.wallets);   // ❌ Shows undefined
      // Then crashes: Cannot read properties of undefined (reading '0')
    }}>
      Add Funds
    </button>
  );
}
```

---

## 8. Package.json (Exact Versions)

```json
{
  "dependencies": {
    "@getpara/core-sdk": "^2.0.0-alpha.53",
    "@getpara/ethers-v6-integration": "2.0.0-alpha.53",
    "@getpara/graz": "^2.0.0-alpha.15",
    "@getpara/react-sdk": "^2.0.0-alpha.53",
    "@getpara/user-management-client": "^2.0.0-alpha.53",
    "ethers": "6.15.0",
    "next": "15.2.4",
    "react": "^19",
    "react-dom": "^19"
  }
}
```

---

## 9. Environment Variables

```bash
# .env.local
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key_here
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

---

## 10. What We Need from Para Support

### Code Sample Request
Please provide a working code sample for Next.js 15 + Para SDK 2.0.0-alpha.53 showing:

```typescript
// How to properly implement:
1. Add Funds button
2. Withdraw Funds button
3. Safe account.embedded.wallets access during modal transitions

// Specific questions:
- Should we use openModal({ step: ModalStep.ADD_FUNDS_BUY })?
- Or is there a different API for funds management?
- Is there a <AddFundsButton> component we should use instead?
```

---

**Files to Share with Para Support**:
1. ✅ This code samples document
2. ✅ PARA_SUPPORT_TECHNICAL_REPORT.md (full details)
3. ✅ PARA_ERROR_FLOW_DIAGRAM.md (visual flow)
4. ✅ PARA_QUICK_REFERENCE.md (summary)

**Reproducibility**: 100% (happens every single time)
**Tested On**: macOS, Chrome, Safari, Firefox
**Date**: 2025-11-11
**SDK Version**: 2.0.0-alpha.53
