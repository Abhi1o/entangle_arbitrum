# L1/L2 Block Number Fix

## Problem

On Layer 2 networks like Arbitrum, there are two distinct block number systems:

- **L1 Block Number**: Ethereum mainnet block number (~218M+)
- **L2 Block Number**: Arbitrum-specific block number (~9.7M)

The bug occurred because the frontend was using L1 block numbers for comparisons while the smart contract stores L2 block numbers, creating a ~209 million block discrepancy.

### Symptoms

- Auctions appeared to have ended immediately after creation
- `endBlock` stored in contract was ~209M blocks lower than "current block"
- Example: Current block showed as 218,697,162 but stored endBlock was 9,697,891

## Root Cause

The Solidity contract correctly uses `block.number` which returns the L2 block number:

```solidity
// In MeetingAuction.sol
endBlock: block.number + _duration
```

However, the frontend's `getCurrentBlockNumber()` method was using viem's `getBlockNumber()` which returns the L1 block number on Arbitrum networks.

## Solution

### Files Updated

1. **frontend/lib/contract/meeting-auction-service.ts**
   - Updated `getCurrentBlockNumber()` to use `getBlock({ blockTag: 'latest' })` instead of `getBlockNumber()`
   - Added validation to detect L1 block numbers (>200M)
   - Added detailed logging for debugging
   - Added post-creation verification

2. **frontend/lib/marketplace-service.ts**
   - Updated block number retrieval to use `getBlock('latest')` instead of `getBlockNumber()`
   - Added L1/L2 validation

### Code Changes

**Before:**
```typescript
const blockNumber = await this.publicClient.getBlockNumber();
```

**After:**
```typescript
const block = await this.publicClient.getBlock({ blockTag: 'latest' });
const l2BlockNumber = block.number;

// Validation
if (l2BlockNumber > 200000000n) {
  console.warn('⚠️  WARNING: Block number is > 200M, this might be L1 block number!');
}
```

## Verification

### Scripts Created

1. **frontend/scripts/verify-l2-block-numbers.ts**
   - Tests different methods of retrieving block numbers
   - Identifies which methods return L1 vs L2 block numbers
   - Validates the fix is working correctly

2. **frontend/scripts/check-auction-block-numbers.ts**
   - Checks existing auctions for L1/L2 block number issues
   - Identifies auctions with incorrect endBlock values
   - Provides summary of affected auctions

### Running Verification

```bash
# Verify L2 block number retrieval methods
npx tsx frontend/scripts/verify-l2-block-numbers.ts

# Check existing auctions for issues
npx tsx frontend/scripts/check-auction-block-numbers.ts
```

## Expected Results

### L2 Block Numbers on Arbitrum Sepolia
- Should be < 20M (currently ~9-10M)
- Block time: ~0.25 seconds per block
- Blocks per hour: ~14,400

### L1 Block Numbers on Ethereum Mainnet
- Should be > 200M (currently ~218M+)
- Block time: ~12 seconds per block
- Blocks per hour: ~300

## Testing Checklist

After deploying the fix:

- [ ] `getCurrentBlockNumber()` returns L2 block number (<20M)
- [ ] Auction creation stores correct endBlock (current L2 block + duration)
- [ ] Auction display shows correct time remaining
- [ ] Expired auction detection works correctly
- [ ] All block number comparisons use L2 blocks consistently
- [ ] Logging shows L2 block numbers throughout the system
- [ ] No L1 block numbers (>200M) appear in auction-related logs
- [ ] Post-creation verification confirms endBlock matches expected value

## Impact on Existing Auctions

Auctions created before this fix may have incorrect endBlock values stored. These auctions will:

- Appear as expired immediately
- Have endBlock values that are L1 block numbers instead of L2
- Need to be manually ended or recreated

The fix prevents new auctions from having this issue but does not retroactively fix existing auctions.

## Additional Notes

### Why getBlock() Works

On Arbitrum networks:
- `getBlockNumber()` returns the L1 block number from the Ethereum mainnet
- `getBlock({ blockTag: 'latest' }).number` returns the L2 block number from Arbitrum
- Solidity's `block.number` uses the L2 block number

### Arbitrum Block Time

Arbitrum produces blocks much faster than Ethereum:
- Arbitrum: ~0.25 seconds per block (~240 blocks/minute)
- Ethereum: ~12 seconds per block (~5 blocks/minute)

This means duration calculations need to account for the faster block time.

### Duration Examples

For a 1-hour auction on Arbitrum Sepolia:
- Duration in blocks: ~14,400 blocks (60 minutes × 240 blocks/minute)
- Duration in seconds: 3,600 seconds

## References

- [Viem Documentation](https://viem.sh/docs/actions/public/getBlockNumber)
- [Arbitrum Documentation](https://docs.arbitrum.io/)
- [Arbitrum Sepolia Explorer](https://sepolia.arbiscan.io/)
- [Ethereum Block Explorer](https://etherscan.io/)

## Related Files

- `.kiro/specs/auction-end-block-fix/requirements.md` - Requirements document
- `.kiro/specs/auction-end-block-fix/L1_L2_BLOCK_NUMBER_ANALYSIS.md` - Detailed analysis
- `frontend/lib/contract/meeting-auction-service.ts` - Main service file
- `frontend/lib/marketplace-service.ts` - Marketplace service
- `frontend/scripts/verify-l2-block-numbers.ts` - Verification script
- `frontend/scripts/check-auction-block-numbers.ts` - Auction checker script
