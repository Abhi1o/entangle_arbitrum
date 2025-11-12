# Para SDK Error Flow Diagram

## Current Error Flow

```
User Action: Click "Add Funds" Button
         ↓
    ┌─────────────────────────────────┐
    │  FundingButtons Component       │
    │  handleAddFunds() called        │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  Para SDK: openModal()          │
    │  Opens Para modal UI            │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  setTimeout (100ms delay)       │
    │  Wait for modal to initialize   │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  Para SDK: openModal({          │
    │    step: ADD_FUNDS_BUY          │
    │  })                             │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  ⚠️ PROBLEM OCCURS HERE ⚠️      │
    │  Para SDK clears/resets         │
    │  account.embedded.wallets       │
    │  Changes from: [wallet]         │
    │          to: undefined          │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  ParaContextProvider            │
    │  Tries to access:               │
    │  account.embedded.wallets[0]    │
    │                                 │
    │  ❌ ERROR: Cannot read          │
    │     properties of undefined     │
    │     (reading '0')               │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  💥 Application Crash           │
    │  Modal doesn't open             │
    │  User sees error screen         │
    └─────────────────────────────────┘
```

## Expected Flow (How it SHOULD work)

```
User Action: Click "Add Funds" Button
         ↓
    ┌─────────────────────────────────┐
    │  FundingButtons Component       │
    │  handleAddFunds() called        │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  Para SDK: openModal({          │
    │    step: ADD_FUNDS_BUY          │
    │  })                             │
    │  [Direct one-step call]         │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  ✅ Para SDK maintains          │
    │  account.embedded.wallets       │
    │  as valid array throughout      │
    │                                 │
    │  Remains: [wallet] or []        │
    │  (Never undefined)              │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  Add Funds Modal Opens          │
    │  User can buy crypto            │
    └────────────┬────────────────────┘
                 ↓
    ┌─────────────────────────────────┐
    │  ✅ Success!                    │
    │  User completes transaction     │
    │  Funds added to wallet          │
    └─────────────────────────────────┘
```

## Account State Timeline

### Normal Flow (No Modal Operations)
```
t=0s:  account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
t=1s:  account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
t=2s:  account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
✅ STABLE - No issues
```

### Current Flow (With Modal - ERROR)
```
t=0s:  User clicks "Add Funds"
       account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
       ✅ Valid

t=0.1s: openModal() called
       account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
       ✅ Still valid

t=0.2s: openModal({ step: "ADD_FUNDS_BUY" }) called
       account.embedded.wallets = undefined
       ❌ BECOMES UNDEFINED - CAUSES ERROR

t=0.3s: ParaContextProvider tries to access account.embedded.wallets[0]
       💥 CRASH: Cannot read properties of undefined (reading '0')
```

### Expected Flow (With Modal - SHOULD WORK)
```
t=0s:  User clicks "Add Funds"
       account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
       ✅ Valid

t=0.1s: openModal({ step: "ADD_FUNDS_BUY" }) called [Direct]
       account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
       ✅ Remains valid

t=0.2s: Modal rendering Add Funds view
       account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
       ✅ Still valid

t=0.3s: Add Funds modal fully loaded
       account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]
       ✅ Success!
```

## Technical Components Involved

```
┌─────────────────────────────────────────────────────────────────┐
│  Next.js App (React 19)                                        │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  RootLayout (app/layout.tsx)                              │ │
│  │  ┌─────────────────────────────────────────────────────┐  │ │
│  │  │  Providers (para-provider.tsx)                      │  │ │
│  │  │  ┌───────────────────────────────────────────────┐  │  │ │
│  │  │  │  ParaProvider (@getpara/react-sdk)            │  │  │ │
│  │  │  │  - Environment.BETA                           │  │  │ │
│  │  │  │  - onRampTestMode: true                       │  │  │ │
│  │  │  │  - SDK Version: 2.0.0-alpha.53               │  │  │ │
│  │  │  │                                                │  │  │ │
│  │  │  │  ┌─────────────────────────────────────────┐  │  │  │ │
│  │  │  │  │  ParaContextProvider                    │  │  │  │ │
│  │  │  │  │  - useAccount() → account               │  │  │  │ │
│  │  │  │  │  - useModal() → openModal               │  │  │  │ │
│  │  │  │  │  - useClient() → para                   │  │  │  │ │
│  │  │  │  │                                          │  │  │  │ │
│  │  │  │  │  ❌ ERROR LOCATION:                     │  │  │  │ │
│  │  │  │  │  account.embedded.wallets[0]            │  │  │  │ │
│  │  │  │  │  (Line 103-104)                         │  │  │  │ │
│  │  │  │  │                                          │  │  │  │ │
│  │  │  │  │  ┌───────────────────────────────────┐  │  │  │  │ │
│  │  │  │  │  │  UserAccountMenu.tsx              │  │  │  │  │ │
│  │  │  │  │  │  - FundingButtons                 │  │  │  │  │ │
│  │  │  │  │  │  - handleAddFunds()               │  │  │  │  │ │
│  │  │  │  │  │  - handleWithdraw()               │  │  │  │  │ │
│  │  │  │  │  │                                    │  │  │  │  │ │
│  │  │  │  │  │  🔘 [Add Funds Button]            │  │  │  │  │ │
│  │  │  │  │  │  🔘 [Withdraw Button]             │  │  │  │  │ │
│  │  │  │  │  └───────────────────────────────────┘  │  │  │  │ │
│  │  │  │  └─────────────────────────────────────────┘  │  │  │ │
│  │  │  └───────────────────────────────────────────────┘  │  │ │
│  │  └─────────────────────────────────────────────────────┘  │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Para SDK Modal Steps Attempted

### ModalStep Enum Values Used
```typescript
import { ModalStep } from "@getpara/react-sdk";

// Steps we're trying to use:
ModalStep.ADD_FUNDS_BUY       // For buying crypto with card
ModalStep.ADD_FUNDS_WITHDRAW  // For withdrawing to external wallet

// Other possible steps (not tested):
ModalStep.ADD_FUNDS_RECEIVE   // For showing receive address
```

### API Calls Made
```typescript
// Call 1: Open modal (works)
openModal();

// Call 2: Navigate to step (causes error)
openModal({ step: ModalStep.ADD_FUNDS_BUY });
```

## Comparison: What Works vs What Breaks

### ✅ What Currently Works
```
1. Initial authentication with Twitter OAuth
2. Wallet creation and management
3. Basic modal open/close (without step parameter)
4. Account data access (when not transitioning)
5. ParaEthersSigner creation for transactions
```

### ❌ What Breaks
```
1. openModal({ step: ModalStep.ADD_FUNDS_BUY })
2. openModal({ step: ModalStep.ADD_FUNDS_WITHDRAW })
3. Any modal navigation during account state transitions
4. Accessing account.embedded.wallets[0] during modal operations
```

## Debug Information Captured

### When Error Occurs
```javascript
// Console output before error:
🔍 Modal state: {
  isOpen: true,
  wasOpen: false,
  pendingStep: 'ADD_FUNDS_BUY',
  hasWallets: false  // ❌ Should be true
}

// Actual state:
account.embedded.wallets === undefined  // ❌ Should be array

// Expected state:
account.embedded.wallets === []  // Or populated array
```

### Working State (No Modal)
```javascript
// Console output:
✅ Valid wallet state: {
  isConnected: true,
  address: "0x...",
  wallets: [
    {
      address: "0x...",
      id: "...",
      type: "embedded"
    }
  ]
}
```

## Proposed Solutions (For Para Team)

### Solution A: Ensure Array Integrity
```typescript
// Internal Para SDK change needed:
// Never allow account.embedded.wallets to be undefined
// Always keep it as an array (empty or populated)

// Before modal transition:
account.embedded.wallets = [wallet];  // ✅

// During modal transition (current - WRONG):
account.embedded.wallets = undefined; // ❌

// During modal transition (proposed - CORRECT):
account.embedded.wallets = [wallet];  // ✅
// OR at minimum:
account.embedded.wallets = [];        // ✅ (empty is acceptable)
```

### Solution B: Atomic Modal Navigation
```typescript
// Support direct modal opening with step parameter:
openModal({ step: ModalStep.ADD_FUNDS_BUY });
// This should handle state management internally
// without exposing undefined states to consumers
```

### Solution C: State Locking During Transitions
```typescript
// Para SDK could lock account state during transitions:
const isTransitioning = true;  // Internal flag
// Prevent account.embedded from being modified
// until transition is complete
```

---

**Error Frequency**: 100% reproducible when clicking Add Funds/Withdraw
**Impact**: Critical - Blocks core user functionality
**Workaround Available**: None currently working
**SDK Version**: 2.0.0-alpha.53 (may be alpha limitation)
