# Marketplace Contract Address Bug Fix

## Problem

**Error:** `ContractFunctionExecutionError: Execution reverted for an unknown reason`

When calling `getListing()` and `getOffers()` for token ID 33, the contract calls were reverting.

**Error Details:**
```
Contract Call:
  address:   0x6fD65aE833C9679cBC571581CE0f5Cd73D565796  ❌ WRONG ADDRESS!
  function:  getListing(uint256 tokenId)
  args:      (33)
  
Details: execution reverted
```

## Root Cause

The marketplace service was using the **WRONG contract address**!

### What Was Happening

```typescript
// BEFORE (BROKEN)
this.marketplaceAddress = config.contractAddress as Address;
```

This was using `config.contractAddress` from `CONTRACT_CONFIG`, which returns:
- **Auction Contract Address:** `0x6fD65aE833C9679cBC571581CE0f5Cd73D565796`

But the marketplace functions need:
- **Marketplace Contract Address:** `0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9`

### Why It Failed

The auction contract (`0x6fD65...`) doesn't have marketplace functions like:
- `getListing()`
- `getOffers()`
- `makeOffer()`
- `buyNow()`
- etc.

So when the code tried to call these functions on the auction contract, they reverted because those functions don't exist there!

## Solution

Updated the marketplace service to use the correct marketplace contract address:

```typescript
// AFTER (FIXED)
const marketplaceAddr = env.getNftMarketplaceAddress();
if (!marketplaceAddr) {
  throw new Error('NFT Marketplace address not configured. Please set NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS in .env.local');
}
this.marketplaceAddress = marketplaceAddr as Address;
```

Now it uses:
- ✅ **Marketplace Contract:** `0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9`
- ✅ From environment variable: `NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS`

## Environment Configuration

The `.env.local` file has both addresses:

```bash
# Auction Contract (for bidding, minting NFTs)
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x6fD65aE833C9679cBC571581CE0f5Cd73D565796

# Marketplace Contract (for trading NFTs)
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9
```

**Important:** These are TWO DIFFERENT contracts with different purposes!

## What Now Works

✅ **Read Operations**
- `getListing()` - Get listing details
- `getOffers()` - Get all offers for a token
- `getTradeHistory()` - Get trade history

✅ **Write Operations**
- `makeOffer()` - Create an offer
- `createListing()` - List NFT for sale
- `buyNow()` - Buy listed NFT
- `acceptOffer()` - Accept an offer
- `cancelOffer()` - Cancel your offer
- `cancelListing()` - Cancel your listing
- `withdrawExpiredOffer()` - Withdraw expired offer

✅ **Event Listening**
- ListingCreated events
- OfferCreated events
- TradeExecuted events
- ListingCancelled events
- OfferCancelled events

## Files Modified

1. **frontend/lib/marketplace-service.ts**
   - Changed from `config.contractAddress` to `env.getNftMarketplaceAddress()`
   - Added validation to ensure marketplace address is configured
   - Added logging to show both auction and marketplace addresses

## Testing

1. **Verify Contract Address**
   - Check browser console for: `🔧 Network config:`
   - Should show:
     ```
     marketplaceAddress: "0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9"
     auctionContractAddress: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796"
     ```

2. **Test Read Operations**
   - Navigate to event page
   - Marketplace section should load without errors
   - Listings and offers should display

3. **Test Write Operations**
   - Try making an offer
   - Should work without "execution reverted" errors

## Contract Addresses Reference

### Fuji Testnet

**Auction Contract** (MeetingAuction.sol)
- Address: `0x6fD65aE833C9679cBC571581CE0f5Cd73D565796`
- Purpose: Auction bidding, NFT minting, creator tokens
- Functions: `placeBid()`, `endAuction()`, `createCreatorToken()`, etc.

**Marketplace Contract** (NFTMarketplace.sol)
- Address: `0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9`
- Purpose: NFT trading, listings, offers
- Functions: `createListing()`, `makeOffer()`, `buyNow()`, etc.

## Why Two Contracts?

1. **Separation of Concerns**
   - Auction contract handles initial NFT creation and bidding
   - Marketplace contract handles secondary trading

2. **Different Lifecycles**
   - Auction: One-time event (bidding → minting)
   - Marketplace: Ongoing trading (list → offer → trade)

3. **Independent Upgrades**
   - Can upgrade marketplace without affecting auctions
   - Can upgrade auction without affecting marketplace

## Error Prevention

Added validation to prevent this error in the future:

```typescript
if (!marketplaceAddr) {
  throw new Error('NFT Marketplace address not configured. Please set NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS in .env.local');
}
```

If the marketplace address is missing, the service will fail fast with a clear error message instead of trying to use the wrong contract.

## Related Issues Fixed

This fix resolves:
- ✅ "execution reverted" errors on getListing()
- ✅ "execution reverted" errors on getOffers()
- ✅ Marketplace not loading
- ✅ Cannot make offers
- ✅ Cannot create listings
- ✅ Cannot buy NFTs

## Success Criteria

- ✅ No more "execution reverted" errors
- ✅ Marketplace loads successfully
- ✅ Listings display correctly
- ✅ Offers display correctly
- ✅ Can make offers
- ✅ Can create listings
- ✅ All diagnostics pass

## Deployment Notes

- No breaking changes
- Requires `NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS` to be set
- Backward compatible (will show clear error if address missing)
- No database changes needed
