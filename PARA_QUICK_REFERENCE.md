# Para SDK Issue - Quick Reference for Support

## 🚨 Critical Issue Summary

**Problem**: Cannot use Add Funds and Withdraw Funds modals in Para SDK
**Error**: `Cannot read properties of undefined (reading '0')`
**Impact**: Users unable to add funds or withdraw, blocking core functionality
**SDK Version**: `@getpara/react-sdk@2.0.0-alpha.53`

---

## 📋 Key Information for Support Ticket

### Environment
- **SDK**: Para React SDK 2.0.0-alpha.53
- **Framework**: Next.js 15.2.4 + React 19
- **Network**: Avalanche Fuji Testnet
- **Auth**: Twitter OAuth only
- **Mode**: BETA environment with `onRampTestMode: true`

### What We're Trying to Do
```typescript
import { useModal, ModalStep } from "@getpara/react-sdk";

const { openModal } = useModal();

// This causes the error:
openModal({ step: ModalStep.ADD_FUNDS_BUY });
openModal({ step: ModalStep.ADD_FUNDS_WITHDRAW });
```

### The Error
```
Error: Cannot read properties of undefined (reading '0')
Location: para-provider.tsx:271:11
Trigger: Calling openModal with ADD_FUNDS_* steps
Root Cause: account.embedded.wallets becomes undefined
```

### What Happens
```javascript
// Normal state:
account.embedded.wallets = [{ address, id, type }]  ✅

// When opening Add Funds modal:
account.embedded.wallets = undefined  ❌ CAUSES CRASH
```

---

## 📊 Current Implementation

### Our Configuration
```typescript
<ParaProvider
  paraClientConfig={{
    env: Environment.BETA,
    apiKey: "***"
  }}
  paraModalConfig={{
    onRampTestMode: true,
    oAuthMethods: ["TWITTER"],
    hideWallets: true,
    // ... theme config
  }}
/>
```

### How We're Calling Modals
```typescript
// Current approach (causes error)
function handleAddFunds() {
  openModal();  // Step 1: Open modal
  setTimeout(() => {
    openModal({ step: ModalStep.ADD_FUNDS_BUY });  // Step 2: Navigate
  }, 100);
}
```

---

## ❓ Questions for Para Support

1. **Is `ModalStep.ADD_FUNDS_BUY` supported in alpha.53?**
   - Should we use a different approach?
   - Is this feature incomplete in alpha?

2. **What's the correct way to open Add Funds modal?**
   - Current: Two-step process with setTimeout
   - Preferred: Direct `openModal({ step: "ADD_FUNDS_BUY" })`?

3. **Why does `account.embedded.wallets` become undefined?**
   - Should it always be an array?
   - Is this a known issue in alpha.53?

4. **Should we wait for stable 2.0.0 release?**
   - Timeline for stable release?
   - Are there workarounds?

---

## 🎯 What We Need

### Immediate Need
✅ **Confirmation**: Is Add Funds/Withdraw supported in alpha.53?
✅ **Code Example**: Correct implementation for these modals
✅ **Bug Fix**: If this is a bug, when will it be fixed?

### Documentation Need
📚 Official example for Next.js 15 + Para SDK 2.0
📚 Best practices for funds management integration
📚 Expected behavior of `account.embedded` state

### Long-term
🔧 Stable SDK release timeline
🔧 Built-in `<AddFundsButton>` component (if available)
🔧 TypeScript types for all ModalStep values

---

## 📁 Files to Share with Support

### Main Files
1. **Full Technical Report**: `PARA_SUPPORT_TECHNICAL_REPORT.md`
2. **Error Flow Diagram**: `PARA_ERROR_FLOW_DIAGRAM.md`
3. **Implementation File**: `components/providers/para-provider.tsx`
4. **Funds Buttons File**: `components/auth/UserAccountMenu.tsx`

### Package Info
```json
{
  "@getpara/core-sdk": "^2.0.0-alpha.53",
  "@getpara/ethers-v6-integration": "2.0.0-alpha.53",
  "@getpara/react-sdk": "^2.0.0-alpha.53",
  "next": "15.2.4",
  "react": "^19"
}
```

---

## 🔄 Workarounds Attempted

### ❌ Failed Workarounds
1. **Two-step modal opening** - Still crashes
2. **Delayed navigation (100ms)** - Still crashes
3. **Checking isOpen state** - Still crashes
4. **Optional chaining** - Prevents crash but modal doesn't work

### ⚠️ Current Temporary Solution
We've disabled Add Funds/Withdraw buttons until this is resolved.
Users must manually fund wallets outside the app (poor UX).

---

## 📞 Support Contact Template

```
Subject: [Critical] Add Funds Modal Error in Para SDK 2.0.0-alpha.53

Hi Para Support Team,

We're experiencing a critical issue with Add Funds and Withdraw modals in
Para SDK 2.0.0-alpha.53 on Next.js 15.2.4.

ERROR: Cannot read properties of undefined (reading '0')
TRIGGER: openModal({ step: ModalStep.ADD_FUNDS_BUY })
ISSUE: account.embedded.wallets becomes undefined during modal transition

We've prepared detailed documentation:
1. Full technical report (attached)
2. Error flow diagram (attached)
3. Code samples and configuration

QUESTIONS:
1. Is ADD_FUNDS_BUY supported in alpha.53?
2. What's the correct implementation pattern?
3. Is this a known bug in the alpha version?
4. Should we wait for stable 2.0.0 release?

This is blocking our production launch. Any guidance would be appreciated.

Environment:
- SDK: @getpara/react-sdk@2.0.0-alpha.53
- Framework: Next.js 15.2.4
- Network: Avalanche Fuji Testnet
- Auth: Twitter OAuth

Thank you!
```

---

## 🎬 How to Reproduce

1. Install Para SDK 2.0.0-alpha.53
2. Configure ParaProvider with `onRampTestMode: true`
3. Create Add Funds button using:
   ```typescript
   const { openModal } = useModal();
   openModal({ step: ModalStep.ADD_FUNDS_BUY });
   ```
4. Click the button
5. **Result**: Application crashes with undefined error

**Reproducibility**: 100% (happens every time)

---

## 📸 Evidence to Include

### Error Screenshot
- ✅ Browser error overlay
- ✅ Console error message
- ✅ Stack trace

### Console Logs
```javascript
// Before error:
account.embedded.wallets = [{ address: "0x...", id: "...", type: "embedded" }]

// After calling openModal({ step: ADD_FUNDS_BUY }):
account.embedded.wallets = undefined  // ❌

// Error:
Cannot read properties of undefined (reading '0')
```

### Network Tab
- Para authentication: ✅ Success
- Twitter OAuth: ✅ Success
- Modal API calls: ⚠️ Not reached (crashes before)

---

## 🚀 Project Context

**Project**: Entangle - Meeting Auction Platform
**Use Case**: Users bid on meetings using crypto
**Why We Need This**: Users must add funds to bid, withdraw winnings

**Urgency**: High - Blocking mainnet launch in 2-4 weeks

**Current Status**:
- ✅ Authentication working
- ✅ Wallet creation working
- ✅ Transactions working
- ❌ Add Funds/Withdraw BLOCKED

---

## 📚 Related Documentation

- Para SDK Docs: https://docs.getpara.com
- Our Implementation Guide: `FUNDS-MANAGEMENT-USAGE.md`
- Next.js 15 Docs: https://nextjs.org/docs

---

**Last Updated**: 2025-11-11
**Report Version**: 1.0
**Status**: Awaiting Para Support Response

---

## 💡 Alternative Solutions If Para Cannot Help

1. **Wait for stable SDK release** (timeline unknown)
2. **Implement custom on-ramp** (not preferred)
3. **Manual funding instructions** (poor UX)
4. **Switch to different wallet provider** (last resort)

**Preferred**: Fix in Para SDK 🙏
