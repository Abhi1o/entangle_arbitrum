# Auction "Ended" Status Fix

## Problem

Auction #4 was showing as "Ended" in the status but still displaying time remaining in the card. This was confusing for users.

## Root Cause

The issue was caused by how the smart contract handles auction ending:

1. **Contract Behavior**: The `MeetingAuction.sol` contract has an `ended` boolean flag that only gets set to `true` when the `endAuction()` function is explicitly called.

2. **Auction Expiration**: An auction expires when `block.number >= auction.endBlock`, but the contract doesn't automatically set `ended = true` when this happens.

3. **Manual Finalization**: The `endAuction()` function must be called manually (or by a backend cron job) to:
   - Set `ended = true`
   - Transfer funds to the host
   - Mint NFT to the winner
   - Process refunds

4. **Frontend Issue**: The frontend was only checking the `ended` flag from the contract, which would be `false` even though the auction time had expired.

## Example: Auction #4

```
Current Block: 218,470,324
End Block:     9,701,796
Ended Flag:    false (should be true!)
```

The auction expired ~208 million blocks ago, but `ended` is still `false` because `endAuction()` hasn't been called yet.

## Solution

### 1. Frontend Service Update

Updated `meeting-auction-service.ts` to check both the `ended` flag AND compare current block with end block:

```typescript
async getAuction(auctionId: bigint): Promise<any> {
  const auction = await this.publicClient!.readContract({
    address: this.contract!.address,
    abi: MEETING_AUCTION_ABI,
    functionName: 'getAuction',
    args: [auctionId]
  }) as any;
  
  // Check if auction has actually ended based on block number
  const currentBlock = await this.getCurrentBlockNumber();
  const hasExpired = currentBlock >= auction.endBlock;
  
  return {
    ...auction,
    hasExpired, // True if current block >= end block
    ended: auction.ended || hasExpired // Consider ended if either is true
  };
}
```

### 2. Database Service Update

Updated `auction-db-service.ts` to properly handle ended auctions:

```typescript
export function transformDBAuctionToFrontend(auction: DBAuction): any {
  // If auction has ended or timeLeftSeconds is 0 or negative, set to 0
  const timeRemainingMs = auction.ended || auction.timeLeftSeconds <= 0 
    ? 0 
    : auction.timeLeftSeconds * 1000;

  return {
    // ... other fields
    // If auction has ended, set endTimeMs to past time
    endTimeMs: auction.ended || timeRemainingMs === 0 
      ? Date.now() - 1000 
      : Date.now() + timeRemainingMs,
    // Force "Ended" for ended auctions
    timeRemaining: auction.ended ? 'Ended' : auction.timeLeft,
    isEnded: auction.ended,
  };
}
```

### 3. Card Component Update

Updated `event-horizontal-card.tsx` to immediately check if auction has ended:

```typescript
useEffect(() => {
  if (!endTime) {
    setIsEnded(true);
    return;
  }

  // Check immediately if auction has already ended
  const now = Date.now();
  if (now >= endTime) {
    setIsEnded(true);
    return;
  }

  const interval = setInterval(() => {
    const now = Date.now();
    if (now >= endTime) {
      setIsEnded(true);
      clearInterval(interval);
    }
  }, 1000);

  return () => clearInterval(interval);
}, [endTime]);
```

## Backend Recommendation

The backend should have a cron job that:

1. Periodically checks for expired auctions (`block.number >= endBlock` AND `ended = false`)
2. Calls `endAuction()` for each expired auction
3. This ensures:
   - Winners receive their NFTs
   - Hosts receive their funds
   - Losers get refunded
   - The `ended` flag is properly set

## Testing

To verify the fix works:

1. Check auction #4 on the frontend - it should now show "Ended" with no time remaining
2. The card should display "Ended" in the time remaining section
3. No conflicting status messages

## Files Changed

1. `frontend/lib/contract/meeting-auction-service.ts` - Added block number check
2. `frontend/lib/services/auction-db-service.ts` - Fixed time calculation for ended auctions
3. `frontend/components/cards/event-horizontal-card.tsx` - Improved ended state detection
4. `frontend/scripts/check-auction-4.ts` - Created diagnostic script

## Contract Improvement Suggestion

Consider adding a view function to the contract:

```solidity
function isAuctionExpired(uint256 _auctionId) external view returns (bool) {
    Auction storage auction = auctions[_auctionId];
    return block.number >= auction.endBlock;
}
```

This would make it easier for the frontend to check if an auction has expired without needing to compare block numbers manually.
