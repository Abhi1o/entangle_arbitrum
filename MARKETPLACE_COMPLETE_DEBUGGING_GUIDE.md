# Complete Marketplace Debugging Guide

## Problem

1. **Make Offer button does nothing** - No logs appear when clicking "Make Offer"
2. **List for Sale button not showing** - Auction winner doesn't see "List for Sale" option

## Debugging Added

### Level 1: Modal Level (MakeOfferModal.tsx)

When you click "Make Offer" button in the modal, you should see:

```
🔵 [MakeOfferModal] handleSubmit CALLED
🔵 [MakeOfferModal] Amount: 100
🔵 [MakeOfferModal] Token ID: 33
🔵 [MakeOfferModal] Creator Token: {...}
✅ [MakeOfferModal] Amount validated, submitting...
🚀 [MakeOfferModal] Calling onSubmit with amount: 100
```

**If you DON'T see these logs:**
- The button click handler isn't working
- The modal isn't properly connected
- JavaScript error before this point

### Level 2: Component Level (MarketplaceSection.tsx)

After the modal calls onSubmit, you should see:

```
🎯 [MarketplaceSection] handleMakeOffer CALLED
🎯 [MarketplaceSection] Amount: 100
🎯 [MarketplaceSection] Token ID: 33
🎯 [MarketplaceSection] Marketplace Service: true
🎯 [MarketplaceSection] Trading Window: {...}
🎯 [MarketplaceSection] Creator Token: {...}
🎯 [MarketplaceSection] Creator Token Address: 0x...
✅ [MarketplaceSection] All checks passed, executing transaction...
🚀 [MarketplaceSection] Calling marketplaceService.makeOffer...
```

**If you see error messages:**

```
❌ [MarketplaceSection] Marketplace service not initialized!
```
→ Service didn't initialize. Check Para wallet connection.

```
❌ [MarketplaceSection] Trading window not available!
```
→ Trading window data not loaded. Check network connection.

```
❌ [MarketplaceSection] Creator token address not available!
```
→ Creator token not loaded. Check if creator has a token.

### Level 3: Service Level (marketplace-service.ts)

After the component calls the service, you should see:

```
🔍 [makeOffer] START
🔍 [makeOffer] Parameters: {tokenId: "33", amount: "100", ...}
✅ [makeOffer] Service initialized
✅ [makeOffer] Wallet client available
✅ [makeOffer] Marketplace address: 0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9
💡 [makeOffer] Starting offer creation process
💰 [makeOffer] Amount in Wei: 100000000000000000000
👛 [makeOffer] Wallet address: 0x...
🔍 [makeOffer] STEP 1: Checking token allowance...
📊 [makeOffer] Current allowance (Wei): 0
📊 [makeOffer] Needs approval: true
🔐 [makeOffer] STEP 2: Approving tokens for marketplace...
✅ [makeOffer] Approval transaction sent: 0x...
📝 [makeOffer] STEP 3: Sending makeOffer transaction...
✅ [makeOffer] Transaction sent: 0x...
✅ [makeOffer] Offer created successfully!
```

## Component State Logging

When the marketplace section loads, you should see:

```
📊 [MarketplaceSection] Component State: {
  tokenId: "33",
  isOwner: true,  // ← Should be true for NFT owner
  isConnected: true,
  userAddress: "0x1234...",
  nftOwnerAddress: "0x1234...",  // ← Should match userAddress if owner
  hasListing: false,
  listingDetails: null,
  offersCount: 0,
  marketplaceServiceInitialized: true,
  tradingWindowActive: true,
  creatorTokenAddress: "0x5678..."
}
```

### Owner Check Logging

```
🔍 [MarketplaceSection] Checking isOwner: {
  userAddress: "0x1234...",
  nftOwnerAddress: "0x1234...",
  isOwner: true
}
✅ [MarketplaceSection] isOwner result: true
```

## Troubleshooting Steps

### Issue 1: No Logs at All

**Symptoms:** Nothing appears in console when clicking "Make Offer"

**Possible Causes:**
1. Console is filtered (check console filter settings)
2. JavaScript error before the click handler
3. Button is disabled
4. Modal isn't opening

**Debug Steps:**
1. Open console (F12)
2. Clear console
3. Click "Make Offer" button to open modal
4. Enter amount
5. Click "Make Offer" submit button
6. Check console for ANY logs

**If still no logs:**
- Check browser console for JavaScript errors (red messages)
- Check if console is set to show all logs (not just errors)
- Try refreshing the page

### Issue 2: Stops at Modal Level

**Symptoms:** See `🔵 [MakeOfferModal]` logs but not `🎯 [MarketplaceSection]` logs

**Possible Causes:**
1. Validation failed
2. onSubmit prop not passed correctly
3. Error in onSubmit call

**Look for:**
```
❌ [MakeOfferModal] Amount validation failed
```
or
```
❌ [MakeOfferModal] onSubmit failed: Error: ...
```

### Issue 3: Stops at Component Level

**Symptoms:** See `🎯 [MarketplaceSection]` logs but not `🔍 [makeOffer]` logs

**Possible Causes:**
1. Marketplace service not initialized
2. Trading window not available
3. Creator token address missing

**Look for error messages:**
```
❌ [MarketplaceSection] Marketplace service not initialized!
❌ [MarketplaceSection] Trading window not available!
❌ [MarketplaceSection] Creator token address not available!
```

**Solutions:**
- **Service not initialized:** Refresh page, check Para wallet connection
- **Trading window not available:** Check network connection, refresh page
- **Token address missing:** Creator may not have a token, check creator token info

### Issue 4: Stops at Service Level

**Symptoms:** See `🔍 [makeOffer]` logs but transaction doesn't complete

**Check where it stops:**

**Stops at "Checking token allowance":**
- RPC connection issue
- Wrong token address
- Network error

**Stops at "Approving tokens":**
- User rejected approval in wallet
- Insufficient gas
- Approval transaction failed

**Stops at "Sending makeOffer":**
- User rejected transaction in wallet
- Insufficient balance
- Transaction failed

## List for Sale Button Not Showing

### Requirements for "List for Sale" Button

The button shows ONLY when:
1. `isOwner === true` (user owns the NFT)
2. `listing === null` (no active listing exists)

### Debug Steps

1. **Check Component State Log:**
```
📊 [MarketplaceSection] Component State: {
  isOwner: false,  // ← Should be true!
  hasListing: false,
  userAddress: "0xABC...",
  nftOwnerAddress: "0xDEF..."  // ← Should match userAddress!
}
```

2. **Check Owner Calculation:**
```
🔍 [MarketplaceSection] Checking isOwner: {
  userAddress: "0xABC...",
  nftOwnerAddress: "0xDEF...",
  isOwner: false  // ← Addresses don't match!
}
```

### Common Issues

**Issue: isOwner is false but user is the owner**

**Possible Causes:**
1. `nftOwnerAddress` prop is wrong
2. `userAddress` is wrong
3. Addresses are in different formats (checksummed vs lowercase)

**Solution:**
- Check what's being passed as `nftOwnerAddress` prop
- Check if Para wallet address matches
- Both addresses are converted to lowercase for comparison

**Issue: Button shows but disappears**

**Possible Causes:**
1. Listing was created (hasListing becomes true)
2. Owner status changed

## Complete Test Procedure

### Step 1: Open Console
Press F12 → Console tab

### Step 2: Clear Console
Click the 🚫 icon to clear old logs

### Step 3: Check Component State
Look for:
```
📊 [MarketplaceSection] Component State: {...}
```

Verify:
- `isOwner` is correct
- `isConnected` is true
- `marketplaceServiceInitialized` is true
- `tradingWindowActive` is true
- `creatorTokenAddress` exists

### Step 4: Try Making an Offer

1. Click "Make Offer" button
2. Enter amount
3. Click "Make Offer" submit button
4. Watch console logs

### Step 5: Share Logs

If it's not working, copy ALL console logs and share them. They will show exactly where it's failing.

## Expected Complete Log Flow

```
// Component loads
📊 [MarketplaceSection] Component State: {...}
🔍 [MarketplaceSection] Checking isOwner: {...}
✅ [MarketplaceSection] isOwner result: true

// User clicks Make Offer in modal
🔵 [MakeOfferModal] handleSubmit CALLED
🔵 [MakeOfferModal] Amount: 100
✅ [MakeOfferModal] Amount validated, submitting...
🚀 [MakeOfferModal] Calling onSubmit with amount: 100

// Component receives the call
🎯 [MarketplaceSection] handleMakeOffer CALLED
🎯 [MarketplaceSection] Amount: 100
✅ [MarketplaceSection] All checks passed, executing transaction...
🚀 [MarketplaceSection] Calling marketplaceService.makeOffer...

// Service executes
🔍 [makeOffer] START
✅ [makeOffer] Service initialized
✅ [makeOffer] Wallet client available
🔍 [makeOffer] STEP 1: Checking token allowance...
🔐 [makeOffer] STEP 2: Approving tokens...
✅ [makeOffer] Approval transaction sent: 0x...
📝 [makeOffer] STEP 3: Sending makeOffer transaction...
✅ [makeOffer] Transaction sent: 0x...
✅ [makeOffer] Offer created successfully!

// Back to component
✅ [MarketplaceSection] Offer successful!
```

## Quick Checklist

- [ ] Console is open (F12)
- [ ] Console shows all logs (not filtered)
- [ ] Para wallet is connected
- [ ] User is on the correct network (Fuji)
- [ ] Trading window is active
- [ ] Creator has a token
- [ ] User has token balance
- [ ] Component state logs appear
- [ ] Owner check logs appear
- [ ] Click "Make Offer" and watch logs
- [ ] Share console output if failing
