# Wallet Provider Address Format Fix for Seaport

## Problem

When creating offers through the Seaport integration, users were encountering this error:

```
SeaportService Error
Message: Specified accountAddress is not available through wallet or provider: 
0x61Ce0aFC9FDeF4b3248dcbaCEb69373037c8A98a. 
Accounts available: 0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a
```

## Root Cause Analysis

The issue was caused by an **address format mismatch** between:
1. The address format we were passing to OpenSea SDK (checksummed/mixed case)
2. The address format returned by the wallet provider's account list (lowercase)

### Technical Details

When the OpenSea SDK receives an `accountAddress` parameter, it validates it by checking if it exists in the list of accounts available from the signer's provider:

```typescript
// Inside OpenSea SDK
const accounts = await signer.provider.listAccounts();
if (!accounts.includes(accountAddress)) {
  throw new Error(`Specified accountAddress is not available...`);
}
```

The problem:
- **Para wallet provider** returns accounts in **lowercase format**: `0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a`
- **ParaEthersSigner.getAddress()** returns **EIP-55 checksummed format**: `0x61Ce0aFC9FDeF4b3248dcbaCEb69373037c8A98a`
- **String comparison** fails because `"0x61Ce0aFC..." !== "0x61ce0afc..."`

## Solution

The fix was applied in **two places**:

### 1. ParaSeaportAdapter - Store Lowercase Address

Modified `frontend/lib/seaport-para-adapter.ts` to normalize the address to lowercase when storing it:

```typescript
// Before:
this.address = (await this.signer.getAddress()) as Address;

// After:
const signerAddress = await this.signer.getAddress();
this.address = signerAddress.toLowerCase() as Address;
```

This ensures that `getAddress()` returns the same format as the wallet provider's account list.

### 2. SeaportService - Use Lowercase for SDK Calls

Ensured all OpenSea SDK calls use lowercase addresses:

```typescript
// Example in createOffer:
const normalizedAddress = params.buyerAddress.toLowerCase();
accountAddress: normalizedAddress
```

## Files Modified

### `frontend/lib/seaport-para-adapter.ts`

**Line ~192** - Modified address storage:
```typescript
// Get wallet address and normalize to lowercase to match wallet provider's account list
// The OpenSea SDK checks accountAddress against provider.listAccounts() which returns lowercase
const signerAddress = await this.signer.getAddress();
this.address = signerAddress.toLowerCase() as Address;
```

### `frontend/lib/seaport-service.ts`

**All SDK method calls** now use lowercase addresses:

1. **createListing** (line ~326)
   ```typescript
   accountAddress: params.sellerAddress.toLowerCase()
   ```

2. **cancelListing** (line ~364)
   ```typescript
   accountAddress: this.walletAdapter!.getAddress().toLowerCase()
   ```

3. **createOffer** (line ~560) - **PRIMARY FIX**
   ```typescript
   const normalizedAddress = params.buyerAddress.toLowerCase();
   accountAddress: normalizedAddress
   ```

4. **cancelOffer** (line ~607)
   ```typescript
   accountAddress: this.walletAdapter!.getAddress().toLowerCase()
   ```

5. **buyNow** (line ~778)
   ```typescript
   accountAddress: buyerAddress.toLowerCase()
   ```

6. **acceptOffer** (line ~868)
   ```typescript
   accountAddress: sellerAddress.toLowerCase()
   ```

## Why Lowercase Instead of Checksummed?

While EIP-55 checksummed addresses are the standard for display and validation, wallet providers often return lowercase addresses from their account lists for simplicity. The OpenSea SDK performs a strict string comparison, so we must match the format returned by the provider.

Key points:
- **Checksummed format** (`0x61Ce0aFC...`) is for display and validation
- **Lowercase format** (`0x61ce0afc...`) is what wallet providers return
- **OpenSea SDK** expects the format to match the provider's account list
- **Both formats** represent the same address, just different string representations

## Testing

To verify the fix:

1. **Connect wallet** with Para authentication
2. **Navigate to marketplace** and select an NFT
3. **Click "Make Offer"**
4. **Enter offer amount** and submit
5. **Verify** the transaction proceeds without the "accountAddress not available" error

The console should show:
```
🔧 [FIX APPLIED] Using lowercase buyer address to match wallet provider:
  original: '0x61Ce0aFC9FDeF4b3248dcbaCEb69373037c8A98a'
  normalized: '0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a'
```

## Impact

This fix resolves:
- ✅ Offer creation failures
- ✅ Listing creation issues
- ✅ Order cancellation problems
- ✅ Buy now functionality
- ✅ Accept offer functionality

All Seaport operations now use consistent, lowercase address formats that match the wallet provider's expectations.

## Related Files

- `frontend/lib/seaport-para-adapter.ts` - Wallet adapter with address normalization
- `frontend/lib/seaport-service.ts` - Main service with lowercase address usage
- `frontend/components/marketplace/MakeOfferModal.tsx` - UI component (no changes needed)

## Prevention

Going forward:
- Always normalize addresses to lowercase when interfacing with wallet providers
- The ParaSeaportAdapter now handles this automatically
- All addresses returned by `getAddress()` are already in the correct format
- No additional normalization needed in calling code
