# Ethereum Sepolia Network Migration Summary

## Overview

This document summarizes the migration from Avalanche Fuji testnet to Ethereum Sepolia testnet, including all block time calculations and network configurations.

## Network Comparison

| Aspect | Avalanche Fuji (Old) | Ethereum Sepolia (New) |
|--------|---------------------|----------------------|
| Block Time | ~2 seconds | ~12 seconds |
| 100 blocks | ~3.3 minutes | ~20 minutes |
| 7200 blocks | ~4 hours | ~24 hours |
| Native Currency | AVAX | ETH |
| Faucet | faucet.avax.network | sepoliafaucet.com |

## Changes Made

### 1. Block Time Calculations

All block time calculations have been updated to use **12-second blocks** (Ethereum Sepolia standard):

#### Validation Logic (`validateCreateEvent`)
```typescript
// Calculate duration from auction end to meeting start
const durationInSeconds = Math.floor((meetingStartDate.getTime() - auctionEndDate.getTime()) / 1000);
const durationInBlocks = Math.floor(durationInSeconds / 12); // 12 second block time on Ethereum Sepolia
const durationInMinutes = Math.floor(durationInSeconds / 60);

// Minimum: 100 blocks = 1200 seconds = 20 minutes
if (durationInBlocks < 100) {
    newErrors.closingTime = `Bidding duration must be at least 100 blocks (~20 minutes). Currently: ${durationInBlocks} blocks (~${durationInMinutes} minutes)`;
}

// Maximum: 7200 blocks = 86400 seconds = 24 hours
if (durationInBlocks > 7200) {
    newErrors.closingTime = `Bidding duration cannot exceed 24 hours (currently ${durationInMinutes} minutes)`;
}
```

#### Auction Creation Logic (`createAuctionOnChain`)
```typescript
// Calculate auction duration in blocks (12 second block time on Ethereum Sepolia)
// Duration is from auction closing time to meeting start time
const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
const meetingStartDate = new Date(`${eventData.dateOfEvent}T${eventData.startTime}`);
const durationInSeconds = Math.floor((meetingStartDate.getTime() - auctionEndDate.getTime()) / 1000);
const durationInBlocks = Math.max(Math.floor(durationInSeconds / 12), 100); // Minimum 100 blocks (~20 minutes)
```

### 2. Duration Calculation Fix

**Previous Bug**: Duration was calculated from **current time** to auction closing time.

**Fixed**: Duration is now correctly calculated from **auction closing time** to **meeting start time**.

This ensures:
- Validation matches actual auction behavior
- Users get accurate feedback about their selections
- The auction duration represents the actual bidding window

### 3. Faucet URL Update

Updated testnet faucet reference:
```typescript
// Old (Avalanche)
toast.info('💡 Need testnet AVAX? Visit: https://faucet.avax.network/');

// New (Ethereum Sepolia)
toast.info('💡 Need testnet ETH? Visit: https://sepoliafaucet.com/');
```

### 4. Network Configuration

Environment variables are already configured for Ethereum Sepolia:

```env
# Ethereum Sepolia Testnet RPC URL
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://1rpc.io/sepolia

# Smart Contract Addresses (Sepolia)
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x6783A0B48f44dd244A96e01c435CB5315C2AA5Af
NEXT_PUBLIC_NFT_CONTRACT_ADDRESS=0x6783A0B48f44dd244A96e01c435CB5315C2AA5Af
NEXT_PUBLIC_BETA_POOL_MANAGER=0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486

# Seaport Protocol (Canonical addresses work on both Sepolia and Mainnet)
NEXT_PUBLIC_SEAPORT_ADDRESS=0x0000000000000068F116a894984e2DB1123eB395
NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS=0x00000000F9490004C11Cef243f5400493c00Ad63
```

## Validation Rules

### Minimum Duration
- **Blocks**: 100 blocks
- **Time**: ~20 minutes (100 × 12 seconds)
- **Reason**: Ensures sufficient time for bidding activity

### Maximum Duration
- **Blocks**: 7200 blocks
- **Time**: 24 hours (7200 × 12 seconds)
- **Reason**: Prevents excessively long auctions

### Calculation Method
```
Duration = Meeting Start Time - Auction Closing Time
Blocks = Duration (seconds) ÷ 12 seconds per block
```

## User Experience

### Before Fix
- User selects 15-minute gap between closing and meeting
- System shows error: "Must be at least 100 blocks (~3.3 minutes)"
- Confusing because 15 minutes > 3.3 minutes
- **Root cause**: Calculating from NOW instead of from closing time

### After Fix
- User selects 15-minute gap between closing and meeting
- System calculates: 15 minutes = 900 seconds = 75 blocks
- System shows: "Must be at least 100 blocks (~20 minutes). Currently: 75 blocks (~15 minutes)"
- Clear feedback showing exactly what's needed

## Testing Checklist

- [x] Block time calculations use 12 seconds
- [x] Validation logic matches auction creation logic
- [x] Error messages show accurate time conversions
- [x] Faucet URL points to Sepolia faucet
- [x] Network configuration uses Sepolia RPC
- [x] Contract addresses are for Sepolia testnet
- [x] Minimum duration is 100 blocks (~20 minutes)
- [x] Maximum duration is 7200 blocks (~24 hours)

## Files Modified

1. `frontend/components/shared/event-posting-modal.tsx`
   - Updated validation logic (lines 504-524)
   - Updated auction creation logic (lines 787-793)
   - Updated faucet URL (line 866)

2. `frontend/.env.local`
   - Already configured for Ethereum Sepolia
   - No changes needed

3. `frontend/lib/contract/config.ts`
   - Already configured for Ethereum Sepolia
   - No changes needed

## Additional Notes

### Why 12 Seconds?

Ethereum Sepolia (and Mainnet) uses a ~12-second block time after The Merge (Proof of Stake). This is consistent across:
- Ethereum Mainnet
- Ethereum Sepolia Testnet
- Other Ethereum testnets (Goerli, Holesky)

### Seaport Protocol

The Seaport protocol addresses are canonical and work on both Sepolia and Mainnet:
- Seaport 1.6: `0x0000000000000068F116a894984e2DB1123eB395`
- Conduit Controller: `0x00000000F9490004C11Cef243f5400493c00Ad63`

These addresses are the same across all Ethereum networks, making deployment easier.

## Migration Complete ✅

All configurations and calculations have been updated for Ethereum Sepolia. The application is now fully compatible with Ethereum's 12-second block time.
