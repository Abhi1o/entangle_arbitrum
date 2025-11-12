# Para Wallet SDK - Technical Support Request

## Issue Summary
**Error**: `Cannot read properties of undefined (reading '0')`
**Location**: `components/providers/para-provider.tsx:271:11`
**Trigger**: Opening Para SDK modals for Add Funds and Withdraw Funds functionality
**Severity**: Critical - Prevents users from accessing funds management features

---

## Environment Details

### SDK Versions
```json
{
  "@getpara/core-sdk": "^2.0.0-alpha.53",
  "@getpara/ethers-v6-integration": "2.0.0-alpha.53",
  "@getpara/graz": "^2.0.0-alpha.15",
  "@getpara/react-sdk": "^2.0.0-alpha.53",
  "@getpara/user-management-client": "^2.0.0-alpha.53"
}
```

### Framework & Dependencies
- **Framework**: Next.js 15.2.4
- **React**: 19.x
- **Node Environment**: BETA (Production using `Environment.BETA`)
- **Authentication**: Twitter OAuth only
- **Network**: Avalanche Fuji Testnet (C-Chain)

---

## Current Implementation

### 1. Para Provider Configuration

**File**: `frontend/components/providers/para-provider.tsx`

```typescript
<ParaProvider
  paraClientConfig={{
    env: Environment.BETA,
    apiKey: process.env.NEXT_PUBLIC_PARA_API_KEY,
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
  }}
/>
```

### 2. Funds Management Implementation

**File**: `frontend/components/auth/UserAccountMenu.tsx`

```typescript
import { useModal, ModalStep } from "@getpara/react-sdk";

function FundingButtons() {
  const { openModal, isOpen } = useModal();
  const [pendingStep, setPendingStep] = useState<ModalStep | null>(null);

  const handleAddFunds = useCallback(() => {
    if (!isOpen) {
      // Step 1: Open modal first
      setPendingStep(ModalStep.ADD_FUNDS_BUY);
      openModal();
    } else {
      // Step 2: Navigate to Add Funds step
      openModal({ step: ModalStep.ADD_FUNDS_BUY });
    }
  }, [isOpen, openModal]);

  const handleWithdraw = useCallback(() => {
    if (!isOpen) {
      // Step 1: Open modal first
      setPendingStep(ModalStep.ADD_FUNDS_WITHDRAW);
      openModal();
    } else {
      // Step 2: Navigate to Withdraw step
      openModal({ step: ModalStep.ADD_FUNDS_WITHDRAW });
    }
  }, [isOpen, openModal]);

  // Effect to navigate to pending step after modal opens
  useEffect(() => {
    if (isOpen && pendingStep) {
      const timer = setTimeout(() => {
        openModal({ step: pendingStep });
        setPendingStep(null);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, pendingStep, openModal]);

  return (
    <div className="grid grid-cols-2 gap-4">
      <button onClick={handleAddFunds}>Add Funds</button>
      <button onClick={handleWithdraw}>Withdraw</button>
    </div>
  );
}
```

### 3. Wallet Context Access

**File**: `frontend/components/providers/para-provider.tsx` (Lines 98-106)

```typescript
function ParaContextProvider({ children }: { children: React.ReactNode }) {
  // Use Para 2.0 hooks
  const account = useAccount();
  const { openModal, closeModal } = useModal();
  const para = useClient();

  const isConnected = account.isConnected;
  // ⚠️ ERROR OCCURS HERE - Line 103
  const address = account.embedded?.wallets?.[0]?.address || null;
  // ⚠️ ERROR OCCURS HERE - Line 104
  const walletId = account.embedded?.wallets?.[0]?.id || null;
  const isLoading = account.isLoading;
}
```

---

## Error Details

### Stack Trace
```
Unhandled Runtime Error
Error: Cannot read properties of undefined (reading '0')

Call Stack:
  Providers (components/providers/para-provider.tsx:271:11)
  RootLayout (app/layout.tsx:113:9)
```

### Error Context
The error occurs when trying to access `account.embedded.wallets[0]` when:
1. User clicks "Add Funds" or "Withdraw" button
2. Para modal is opening or transitioning between steps
3. `account.embedded.wallets` is `undefined` instead of an empty array

### Expected Behavior
- `account.embedded.wallets` should be an array (empty `[]` or populated)
- Modal should handle transitions gracefully without causing undefined access errors

### Actual Behavior
- `account.embedded.wallets` becomes `undefined` during modal operations
- Application crashes with "Cannot read properties of undefined"

---

## Root Cause Analysis

### Hypothesis 1: Race Condition
When `openModal({ step: ModalStep.ADD_FUNDS_BUY })` is called, the Para SDK may temporarily reset or clear the `account.embedded` object, causing `wallets` to become `undefined`.

### Hypothesis 2: Modal State Management
The Para SDK's modal navigation might trigger a re-render that temporarily loses the wallet data before the modal fully loads the funds management view.

### Hypothesis 3: Alpha SDK Limitation
The `2.0.0-alpha.53` version may have incomplete handling of the `ADD_FUNDS_*` modal steps, particularly:
- `ModalStep.ADD_FUNDS_BUY`
- `ModalStep.ADD_FUNDS_WITHDRAW`
- `ModalStep.ADD_FUNDS_RECEIVE`

---

## Attempted Solutions

### Solution 1: Added Optional Chaining ✅ (Partial Fix)
```typescript
// Before (crashes)
const address = account.embedded.wallets[0].address;

// After (safer but may cause other issues)
const address = account.embedded?.wallets?.[0]?.address || null;
```

**Result**: Prevents crash but doesn't address underlying issue

### Solution 2: Delayed Modal Navigation ✅ (Workaround)
```typescript
// Added 100ms delay before navigating to step
useEffect(() => {
  if (isOpen && pendingStep) {
    const timer = setTimeout(() => {
      openModal({ step: pendingStep });
      setPendingStep(null);
    }, 100);
    return () => clearTimeout(timer);
  }
}, [isOpen, pendingStep, openModal]);
```

**Result**: Reduces frequency but doesn't eliminate error

### Solution 3: Modal State Tracking ✅ (Debugging)
```typescript
const wasOpenRef = useRef(false);

useEffect(() => {
  console.log('Modal state:', {
    isOpen,
    wasOpen: wasOpenRef.current,
    pendingStep,
    hasWallets: !!account.embedded?.wallets
  });
  wasOpenRef.current = isOpen;
}, [isOpen, pendingStep, account.embedded]);
```

**Result**: Confirmed `account.embedded.wallets` becomes `undefined` during transition

---

## Questions for Para Support Team

### 1. Modal Step Navigation
**Q**: Is `openModal({ step: ModalStep.ADD_FUNDS_BUY })` the correct way to open Add Funds modal directly?

**Current Implementation**:
```typescript
// Two-step process
openModal();  // Step 1: Open modal
openModal({ step: ModalStep.ADD_FUNDS_BUY });  // Step 2: Navigate to step
```

**Expected**: One-step process?
```typescript
openModal({ step: ModalStep.ADD_FUNDS_BUY });  // Direct open to step?
```

### 2. Account State Management
**Q**: Should `account.embedded.wallets` ever be `undefined`, or should it always be an array?

**Current Behavior**:
- Sometimes `undefined`
- Sometimes `[]` (empty array)
- Sometimes `[{ address, id, type }]`

**Expected Behavior**: Always an array?

### 3. On-Ramp Configuration
**Q**: Is `onRampTestMode: true` correct for Fuji testnet?

**Current Config**:
```typescript
paraModalConfig={{
  onRampTestMode: true,
  // ... other config
}}
```

**Question**: Should this be different for production vs testnet?

### 4. Alpha SDK Support
**Q**: Are `ADD_FUNDS_*` modal steps fully supported in `2.0.0-alpha.53`?

**Modal Steps Used**:
- `ModalStep.ADD_FUNDS_BUY`
- `ModalStep.ADD_FUNDS_WITHDRAW`

**Question**: Are these steps stable in alpha.53 or should we wait for a stable release?

### 5. Best Practices
**Q**: What's the recommended way to implement custom "Add Funds" and "Withdraw" buttons?

**Options**:
- A) Use `openModal({ step: ModalStep.ADD_FUNDS_BUY })`
- B) Use built-in Para UI components (if available)
- C) Wait for stable 2.0.0 release
- D) Use alternative approach

---

## Expected Para SDK Behavior

### On Modal Open
```typescript
// Before modal opens
account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]

// During modal operation (SHOULD NOT HAPPEN)
account.embedded.wallets = undefined  // ❌ CAUSES ERROR

// After modal closes
account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
```

### Desired Behavior
```typescript
// Always maintain array structure
account.embedded.wallets = [...]  // Even during modal operations
// OR
account.embedded.wallets = []     // Empty array is acceptable
```

---

## Workaround for Users (Temporary)

Until this is resolved, we've implemented:

### Defensive Programming
```typescript
const address = account.embedded?.wallets?.[0]?.address || null;
const walletId = account.embedded?.wallets?.[0]?.id || null;

// Safety check before accessing wallet data
if (account.embedded?.wallets && account.embedded.wallets.length > 0) {
  const wallet = account.embedded.wallets[0];
  // Safe to use wallet.address, wallet.id, etc.
}
```

### User Experience Impact
- ⚠️ Users may experience brief loading states
- ⚠️ Modal transitions may feel delayed
- ⚠️ Error boundary may catch some errors but UX is degraded

---

## Requested Support Actions

### Priority 1: Critical
1. ✅ **Confirm if `ADD_FUNDS_*` steps are fully supported in alpha.53**
2. ✅ **Provide correct implementation pattern for Add Funds/Withdraw buttons**
3. ✅ **Fix `account.embedded.wallets` becoming undefined during modal operations**

### Priority 2: Documentation
1. 📚 **Provide official examples for funds management in Next.js 15**
2. 📚 **Document expected behavior of `account.embedded` during modal state changes**
3. 📚 **Clarify `onRampTestMode` usage for testnet vs production**

### Priority 3: Enhancement
1. 🔧 **Consider adding built-in `<AddFundsButton>` and `<WithdrawButton>` components**
2. 🔧 **Add TypeScript guards to prevent undefined wallet array access**
3. 🔧 **Improve error messages in alpha SDK for better debugging**

---

## Additional Context

### Why We Need This Feature
Our application is an auction platform where users need to:
1. **Add funds** to place bids on meeting auctions
2. **Withdraw funds** after winning or when exiting platform
3. **Check balances** before participating in auctions

The inability to use Add Funds/Withdraw modals prevents our core user flow from functioning.

### Production Timeline
- **Current**: Testnet deployment (Fuji)
- **Target**: Mainnet launch in 2-4 weeks
- **Blocker**: Cannot proceed without working funds management

### Alternative Solutions Considered
1. ❌ **Custom on-ramp integration** - Prefer using Para's built-in solution
2. ❌ **Manual wallet funding instructions** - Poor UX
3. ⚠️ **Waiting for stable 2.0.0** - Timeline uncertain

---

## Contact Information

**Project**: Entangle - Meeting Auction Platform
**Repository**: Private
**Para SDK Version**: 2.0.0-alpha.53
**Environment**: Next.js 15.2.4, React 19
**Network**: Avalanche Fuji Testnet (C-Chain)

**Request**: Please provide guidance on proper implementation of Add Funds and Withdraw functionality with Para SDK 2.0.0-alpha.53, or confirm if we should wait for a stable release.

---

## Appendix: Full Code References

### A. Para Provider Setup
**File**: `frontend/components/providers/para-provider.tsx`
**Lines**: 233-308
**Key Config**: `onRampTestMode: true`, `hideWallets: true`

### B. Funds Button Implementation
**File**: `frontend/components/auth/UserAccountMenu.tsx`
**Lines**: 14-110
**Modal Steps**: `ADD_FUNDS_BUY`, `ADD_FUNDS_WITHDRAW`

### C. Wallet Data Hook
**File**: `frontend/hooks/use-wallet-data.ts`
**Purpose**: Safe access to wallet data with error handling

### D. Error Boundary
**File**: `frontend/components/providers/para-provider.tsx`
**Lines**: 41-89
**Purpose**: Catch Para-specific errors gracefully

---

## Screenshots & Logs

### Error Screenshot
[Attached: Browser error showing "Cannot read properties of undefined (reading '0')"]

### Console Logs
```
🔍 Modal state: { isOpen: true, pendingStep: 'ADD_FUNDS_BUY', hasWallets: false }
❌ Error: Cannot read properties of undefined (reading '0')
    at ParaContextProvider (para-provider.tsx:103)
    at ParaProvider
```

### Network Requests
```
✅ Para Auth: Success
✅ Twitter OAuth: Success
❌ Modal Navigation: Failed (undefined wallets)
```

---

**Generated**: 2025-11-11
**SDK Version**: @getpara/react-sdk@2.0.0-alpha.53
**Report Version**: 1.0
