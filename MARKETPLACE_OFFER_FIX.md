# Marketplace Make Offer Fix - Para Wallet Integration

## Problem
The makeOffer functionality was failing with the error:
```
paraClient.request is not a function
```

This occurred because the marketplace service was trying to use Viem's `writeContract` with a custom Para wallet client, which doesn't have the proper structure for Viem's expectations.

## Root Cause
The marketplace service was using:
```typescript
const hash = await this.walletClient.writeContract({
  address: creatorToken,
  abi: ERC20_ABI,
  functionName: 'approve',
  args: [this.marketplaceAddress, amountWei],
  chain: undefined
} as any);
```

This approach creates a wallet client with a custom transport that wraps `paraClient.request()`, but Viem's internal implementation expects a different structure, causing the error.

## Solution
Changed the marketplace service to use the same pattern as the auction service, which successfully handles Para wallet transactions:

### 1. Store Para Client and Create ParaEthersSigner
```typescript
// Added to class properties
private paraClient: any = null;
private paraEthersSigner: ParaEthersSigner | null = null;

// In initialize() method
if (paraClient && accountData?.embedded?.wallets?.[0]) {
  this.paraClient = paraClient;
  this.accountData = accountData;
  
  const walletId = accountData.embedded.wallets[0].id;
  const ethersProvider = new ethers.JsonRpcProvider(config.rpcUrl);
  
  // Create ParaEthersSigner (SAME AS AUCTION SERVICE)
  this.paraEthersSigner = new ParaEthersSigner(paraClient, ethersProvider, walletId);
}
```

### 2. Use Ethers Contract with ParaEthersSigner
Instead of Viem's `writeContract`, use ethers contracts:

```typescript
// For ERC20 approval
const erc20Contract = new ethers.Contract(
  creatorToken,
  ERC20_ABI,
  this.paraEthersSigner
);

const approveTx = await erc20Contract.approve(this.marketplaceAddress, amountWei);
const approveReceipt = await approveTx.wait();

// For marketplace makeOffer
const marketplaceContract = new ethers.Contract(
  this.marketplaceAddress,
  NFT_MARKETPLACE_ABI,
  this.paraEthersSigner
);

const tx = await marketplaceContract.makeOffer(
  BigInt(tokenId),
  amountWei,
  creatorToken,
  BigInt(expiresAt)
);

const receipt = await tx.wait();
```

### 3. Convert Ethers Receipt to Viem Format
Added a helper method to convert ethers receipt format to viem format for consistency:

```typescript
private convertEthersReceiptToViem(ethersReceipt: any): TransactionReceipt {
  return {
    transactionHash: ethersReceipt.hash as `0x${string}`,
    status: ethersReceipt.status === 1 ? 'success' : 'reverted',
    blockNumber: BigInt(ethersReceipt.blockNumber),
    // ... other fields
  };
}
```

## Why This Works
1. **ParaEthersSigner** is specifically designed to work with Para wallet and ethers.js
2. **Ethers contracts** use a different transaction flow that properly integrates with Para's signing mechanism
3. **Auction service** already uses this pattern successfully for `createAuction` and `placeBid`
4. **Consistent pattern** across the codebase - both auction and marketplace now use the same approach

## Files Modified
- `frontend/lib/marketplace-service.ts`
  - Added `paraClient` property
  - Updated `initialize()` to create `ParaEthersSigner`
  - Rewrote `makeOffer()` to use ethers contracts instead of viem
  - Added `convertEthersReceiptToViem()` helper method

## Testing
After this fix, the makeOffer flow should:
1. ✅ Check token allowance
2. ✅ Approve tokens if needed (using ethers + ParaEthersSigner)
3. ✅ Create offer (using ethers + ParaEthersSigner)
4. ✅ Return proper transaction receipt

## Next Steps
Consider updating other marketplace methods that use transactions:
- `createListing()` - currently uses viem's writeContract
- `buyNow()` - currently uses viem's writeContract
- `cancelListing()` - if it exists
- `cancelOffer()` - if it exists

These should also be migrated to use the ethers + ParaEthersSigner pattern for consistency.
