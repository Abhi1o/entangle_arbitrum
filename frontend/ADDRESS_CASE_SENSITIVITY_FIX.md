# Address Case Sensitivity Fix

## Problem Description

### Error Message
```
Specified accountAddress is not available through wallet or provider: 
0x61Ce0aFC9FDeF4b3248dcbaCEb69373037c8A98a. 
Accounts available: 0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a
```

### Root Cause
The OpenSea SDK was receiving Ethereum addresses in **checksummed format** (mixed case: `0x61Ce0aFC9FDeF4b3248dcbaCEb69373037c8A98a`) but the wallet provider (Para) was returning addresses in **lowercase format** (`0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a`).

The OpenSea SDK's internal validation performs a **strict string comparison** instead of normalizing addresses before comparison, causing it to reject valid addresses due to case mismatch.

### Technical Details
- **Location**: `frontend/lib/seaport-service.ts`
- **Affected Methods**: 
  - `createOffer()` - Line ~561
  - `createListing()` - Line ~305
  - `cancelListing()` - Line ~365
  - `cancelOffer()` - Line ~595
  - `buyNow()` - Line ~777
  - `acceptOffer()` - Line ~862

- **Error Origin**: `OpenSeaSDK._requireAccountIsAvailable()` in `opensea-js/lib/sdk.js:655`

### Why This Happens
1. Ethereum addresses are case-insensitive by design
2. EIP-55 introduced checksummed addresses (mixed case) for error detection
3. Different libraries/wallets return addresses in different formats:
   - Para wallet: lowercase
   - Some libraries: checksummed (mixed case)
4. OpenSea SDK doesn't normalize addresses before comparison

## Solution

### Fix Applied
Normalize all addresses to **lowercase** before passing them to the OpenSea SDK methods. This ensures consistent comparison with the wallet provider's address format.

### Changes Made

#### 1. `createOffer()` Method
```typescript
// Before
accountAddress: params.buyerAddress,

// After
accountAddress: params.buyerAddress.toLowerCase(),
```

#### 2. `createListing()` Method
```typescript
// Before
accountAddress: params.sellerAddress,

// After
accountAddress: params.sellerAddress.toLowerCase(),
```

#### 3. `cancelListing()` Method
```typescript
// Before
accountAddress: this.walletAdapter!.getAddress(),

// After
accountAddress: this.walletAdapter!.getAddress().toLowerCase(),
```

#### 4. `cancelOffer()` Method
```typescript
// Before
accountAddress: this.walletAdapter!.getAddress(),

// After
accountAddress: this.walletAdapter!.getAddress().toLowerCase(),
```

#### 5. `buyNow()` Method
```typescript
// Before
accountAddress: buyerAddress

// After
accountAddress: buyerAddress.toLowerCase()
```

#### 6. `acceptOffer()` Method
```typescript
// Before
accountAddress: sellerAddress

// After
accountAddress: sellerAddress.toLowerCase()
```

## Testing

### Verification Steps
1. Connect wallet via Para
2. Attempt to create an offer on an NFT
3. Verify the offer is created successfully without address mismatch errors
4. Test other operations (listing, buying, accepting offers)

### Expected Behavior
- All Seaport operations should complete successfully
- No "accountAddress is not available" errors
- Addresses are properly matched between wallet and SDK

## Prevention

### Best Practices
1. **Always normalize addresses** when comparing or passing between systems
2. Use `.toLowerCase()` for Ethereum addresses in comparisons
3. Consider creating a utility function for address normalization:
   ```typescript
   function normalizeAddress(address: string): string {
     return address.toLowerCase();
   }
   ```

### Future Considerations
- Consider submitting a PR to opensea-js to normalize addresses internally
- Add address normalization to the Para adapter layer
- Create a centralized address utility module

## Related Files
- `frontend/lib/seaport-service.ts` - Main fix location
- `frontend/lib/seaport-para-adapter.ts` - Wallet adapter
- `frontend/lib/seaport-errors.ts` - Error handling

## Impact
- **Severity**: Critical (blocking all Seaport operations)
- **Scope**: All marketplace trading functionality
- **Users Affected**: All users attempting to trade NFTs
- **Fix Complexity**: Low (simple string normalization)
- **Risk**: Very low (addresses are case-insensitive)
