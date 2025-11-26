# Arbitrum L2 Block Number Fix

**Date**: November 25, 2025
**Status**: ✅ RESOLVED

## Critical Discovery: L1 vs L2 Block Numbers

### The Problem

On Arbitrum, there are **TWO different block numbers**:

1. **L1 Block Number** (~218 million) - What `provider.getBlockNumber()` returns via RPC
2. **L2 Block Number** (~9.7 million) - What `block.number` returns inside Solidity contracts

### Root Cause

Our contract was **CORRECT** all along! The bug was in our **frontend and backend** code:

```javascript
// ❌ WRONG: Returns L1 block number (218M+)
const currentBlock = await provider.getBlockNumber();

// ✅ CORRECT: Returns L2 block number (9.7M)
const currentBlock = await blockTestContract.getBlockNumber();
```

### The Impact

```
Contract stores: endBlock = 9,706,286 (L2 block) ✅ CORRECT
Backend/Frontend read: currentBlock = 218,692,701 (L1 block) ❌ WRONG

Calculation:
  blocksRemaining = 9,706,286 - 218,692,701 = -208,986,415 ❌ HUGE NEGATIVE!
```

This caused:
- ❌ Auctions always showing as "already ended"
- ❌ Negative time remaining
- ❌ Database errors (inserting negative decimal values into INTEGER columns)
- ❌ Frontend displaying incorrect auction status

## The Solution

### 1. BlockTest Helper Contract

Created a simple contract that exposes `block.number` to external calls:

```solidity
// contracts/contracts/BlockTest.sol
contract BlockTest {
    function getBlockNumber() external view returns (uint256) {
        return block.number; // Returns L2 block number
    }
}
```

**Deployed**: `0x9724612244dD8fBcd15f1B8c5b82585200830eA3`

### 2. BlockNumberService

Created a service that automatically handles L1/L2 differences:

```javascript
// src/services/BlockNumberService.js
async getCurrentBlock() {
  if (this.network.includes('ARBITRUM')) {
    // Use BlockTest contract to get L2 block number
    const l2Block = await this.blockTestContract.getBlockNumber();
    return Number(l2Block);
  } else {
    // For non-Arbitrum networks, provider.getBlockNumber() is correct
    return await this.provider.getBlockNumber();
  }
}
```

### 3. Backend Updates

**Files Updated**:
- ✅ `src/services/ContractService.js` - Added BlockNumberService integration
- ✅ `src/routes/auctions.js` - Use `contractService.getCurrentBlock()`
- ✅ `src/services/AuctionCronService.js` - Use `blockNumberService.getCurrentBlock()`
- ✅ `verify-auction.js` - Use BlockTest contract for verification

### 4. Environment Configuration

Added to all `.env` files:

```bash
BLOCKTEST_CONTRACT_ADDRESS=0x9724612244dD8fBcd15f1B8c5b82585200830eA3
```

## Contract Deployment History

| Version | Contract Address | Status | Issue |
|---------|-----------------|--------|-------|
| v1 (OLD) | `0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486` | ❌ | Unknown bug |
| v2 | `0x51279543E02F36b87F80B84cEE9DA685bfC47b70` | ❌ | Cached bytecode |
| **v3 (CURRENT)** | `0xD1629AAAA65548e367a6FEB07D8eC3aF3E6eD12d` | ✅ | **Working correctly** |

**Note**: The contract code was always correct! The issue was in how we were reading block numbers.

## Testing Instructions

### 1. Verify L1 vs L2 Block Numbers

```bash
cd entagledBackend_Arbitrum
node verify-auction.js <auction_id>
```

**Expected Output**:
```
📊 Current Blockchain State:
   ⚠️  L1 Block (RPC): 218,692,701 ← DO NOT USE
   ✅ L2 Block (Solidity): 9,702,332 ← USE THIS

🔗 Fetching Auction from Blockchain...
   End Block: 9,706,286

⏱️  Timing Calculation:
   Current Block: 9,702,332
   End Block: 9,706,286
   Blocks Remaining: 3,954 ✅
   Time Remaining: 16 minutes 28 seconds
```

### 2. Create New Auction Test

1. Start the backend:
   ```bash
   cd entagledBackend_Arbitrum
   npm start
   ```

2. Create an auction via frontend

3. Verify the auction:
   ```bash
   node verify-auction.js <new_auction_id>
   ```

4. Check that:
   - ✅ `blocksRemaining` is positive
   - ✅ `timeRemainingSeconds` is reasonable (not negative)
   - ✅ Database `blocks_remaining` matches blockchain calculation
   - ✅ Auction shows as active (not ended)

## Key Learnings

### On Arbitrum:

1. **Solidity contracts see L2 block numbers** (~9.7M)
2. **RPC `getBlockNumber()` returns L1 block numbers** (~218M)
3. **Always use a contract call to get block numbers** when comparing with contract storage

### Block Time:
- Arbitrum Sepolia: **~0.25 seconds per L2 block**
- Ethereum Sepolia: **~12 seconds per block**

## References

- Arbitrum Docs: https://docs.arbitrum.io/build-decentralized-apps/arbitrum-vs-ethereum/block-numbers-and-time
- BlockTest Contract: `0x9724612244dD8fBcd15f1B8c5b82585200830eA3`
- Current MeetingAuction: `0xD1629AAAA65548e367a6FEB07D8eC3aF3E6eD12d`

## Status

✅ **Backend Fixed** - All services now use BlockNumberService
✅ **Verification Script Fixed** - Uses BlockTest for L2 block numbers
⏳ **Frontend** - Needs similar updates for client-side block number fetching
✅ **Contract** - Was always correct, no changes needed
