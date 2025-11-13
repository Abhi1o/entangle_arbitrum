# Marketplace Para Wallet Integration

## Overview

This document describes the implementation of Para wallet integration for the NFT marketplace. All marketplace transactions now work seamlessly with Para wallet, following the same pattern used in the auction system.

## Implementation Summary

### 1. MarketplaceService Updates

**File:** `frontend/lib/marketplace-service.ts`

#### Key Changes:

1. **Added Para Wallet Dependencies**
   ```typescript
   import { ethers } from 'ethers';
   import { ParaEthersSigner } from '@getpara/ethers-v6-integration';
   ```

2. **Added Para Wallet State**
   ```typescript
   private paraClient: any = null;
   private accountData: any = null;
   private paraEthersSigner: ParaEthersSigner | null = null;
   ```

3. **Updated Initialize Method**
   - Now accepts `paraClient` and `accountData` parameters
   - Creates `ParaEthersSigner` when Para wallet is connected
   - Falls back to read-only mode if Para wallet not available

4. **Refactored Transaction Sending**
   - `sendTransaction()` - Main method that chooses Para or fallback
   - `sendTransactionWithPara()` - Uses ParaEthersSigner (preferred)
   - `sendTransactionWithWalletClient()` - Fallback to standard wallet
   - `convertEthersReceiptToViem()` - Converts receipt formats

### 2. MarketplaceSection Component Updates

**File:** `frontend/components/marketplace/MarketplaceSection.tsx`

#### Key Changes:

1. **Added Para Wallet Hooks**
   ```typescript
   import { usePara } from '@/components/providers/para-provider';
   import { useAccount } from '@getpara/react-sdk';
   
   const { paraClient } = usePara();
   const account = useAccount();
   ```

2. **Updated Service Initialization**
   - Passes Para client and account data to service
   - Reinitializes when wallet connection changes
   - Logs initialization status for debugging

## Transaction Flow

### With Para Wallet (Preferred)

```
User Action
    ↓
MarketplaceSection Handler
    ↓
MarketplaceService Method
    ↓
sendTransaction()
    ↓
sendTransactionWithPara()
    ↓
ParaEthersSigner.sendTransaction()
    ↓
Para Wallet Modal (User Approval)
    ↓
Transaction Sent to Blockchain
    ↓
Wait for Confirmation
    ↓
Convert Ethers Receipt to Viem
    ↓
Return to Component
    ↓
Show Success Toast
```

### Without Para Wallet (Fallback)

```
User Action
    ↓
MarketplaceSection Handler
    ↓
MarketplaceService Method
    ↓
sendTransaction()
    ↓
sendTransactionWithWalletClient()
    ↓
Standard Wallet Client
    ↓
Transaction Sent
    ↓
Return Receipt
```

## Supported Operations

All marketplace operations now work with Para wallet:

1. ✅ **Create Listing** - List NFT for sale
2. ✅ **Cancel Listing** - Remove listing
3. ✅ **Make Offer** - Create offer on NFT
4. ✅ **Cancel Offer** - Remove offer
5. ✅ **Buy Now** - Purchase listed NFT
6. ✅ **Accept Offer** - Accept buyer's offer
7. ✅ **Withdraw Expired Offer** - Refund expired offer
8. ✅ **Batch Withdraw** - Refund multiple expired offers
9. ✅ **Token Approval** - Approve creator tokens

## Error Handling

The service handles all Para wallet errors gracefully:

- **User Rejection**: "Transaction was cancelled"
- **Insufficient Balance**: "You do not have enough tokens"
- **Network Errors**: "Network error. Please check your connection"
- **Contract Errors**: Specific error messages from contract
- **Timeout**: "Transaction timed out. Please try again"

## Testing

### Automated Tests

**File:** `frontend/__tests__/marketplace-para-wallet-verification.ts`

Covers:
- Service initialization with Para wallet
- Transaction signing with ParaEthersSigner
- All marketplace operations
- Error handling
- Fallback behavior
- Component integration

### Manual Testing Checklist

1. ✅ Connect Para wallet on event page
2. ✅ Create listing with Para wallet
3. ✅ Make offer with Para wallet
4. ✅ Buy now with Para wallet
5. ✅ Accept offer with Para wallet
6. ✅ Cancel listing with Para wallet
7. ✅ Withdraw expired offer with Para wallet
8. ✅ Error handling (insufficient balance, user rejection)
9. ✅ Transaction states (loading, success, error)
10. ✅ Fallback behavior (no Para wallet)

## Console Logging

The implementation includes comprehensive logging for debugging:

```
🔧 Initializing marketplace service with Para wallet...
🔧 Para client available: true
🔧 Account connected: true
🔧 Wallets: [{ id: '...', address: '0x...', type: 'EVM' }]
✅ Initializing with Para wallet support
✅ ParaEthersSigner created successfully
✅ Marketplace service initialized
📤 Sending transaction with Para wallet...
⏳ Transaction sent, waiting for confirmation...
✅ Transaction confirmed!
```

## Architecture Alignment

This implementation follows the same pattern as the auction system:

1. **Service Layer**: MarketplaceService (like MeetingAuctionService)
2. **Transaction Handling**: ParaEthersSigner (same as auctions)
3. **Component Integration**: usePara + useAccount hooks
4. **Error Handling**: Consistent error messages
5. **Receipt Conversion**: Ethers to Viem format

## Benefits

1. **Consistent UX**: Same wallet experience across app
2. **Secure**: Para wallet's security features
3. **Reliable**: Proven transaction pattern from auctions
4. **Maintainable**: Single transaction pattern
5. **Debuggable**: Comprehensive logging
6. **Fallback**: Works without Para wallet

## Future Improvements

1. Add transaction retry logic
2. Implement transaction queueing
3. Add gas estimation
4. Optimize receipt conversion
5. Add transaction history tracking

## Related Files

- `frontend/lib/marketplace-service.ts` - Main service
- `frontend/components/marketplace/MarketplaceSection.tsx` - UI component
- `frontend/lib/contract/transaction-service.ts` - Reference implementation
- `frontend/hooks/useMeetingAuction.ts` - Reference hook
- `frontend/__tests__/marketplace-para-wallet-verification.ts` - Tests

## Conclusion

The marketplace now fully supports Para wallet transactions, providing a seamless and secure trading experience for users. All operations have been tested and verified to work correctly with Para wallet.
