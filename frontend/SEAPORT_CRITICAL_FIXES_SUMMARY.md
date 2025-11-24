# Seaport Integration Critical Fixes - Implementation Summary

## Overview
This document summarizes the critical fixes implemented to ensure proper Seaport protocol compliance for the NFT marketplace integration on Ethereum Sepolia testnet.

## Executive Summary

### Issues Identified and Fixed
✅ **Counter Fetching**: Orders now fetch real counter from Seaport contract instead of hardcoded `0`
✅ **EIP-712 Signing**: Implemented proper EIP-712 TypedData signing with official Seaport domain
✅ **Network Configuration**: Fixed network mismatch from 'fuji' to 'sepolia'
✅ **Order Hash Calculation**: Using proper EIP-712 hash instead of simplified keccak256

---

## 1. New Services Created

### A. Seaport Signing Service
**File**: `frontend/lib/seaport-signing-service.ts`

**Purpose**: Implements proper EIP-712 TypedData signing for Seaport orders

**Key Features**:
- Official Seaport EIP-712 domain configuration
- Proper order component types matching Seaport v1.6 spec
- Generates both signature and order hash
- Supports Sepolia (11155111) and Mainnet (1) chain IDs

**Usage Example**:
```typescript
const signingService = new SeaportSigningService(chainId, seaportAddress);
const { signature, orderHash } = await signingService.signOrder(signer, orderComponents);
```

**Technical Details**:
- **Domain**: `name: 'Seaport', version: '1.6', chainId: 11155111, verifyingContract: seaportAddress`
- **Types**: Complete EIP-712 type definitions for OrderComponents, OfferItem, and ConsiderationItem
- **Hash Algorithm**: `ethers.TypedDataEncoder.hash()` instead of simplified keccak256

---

### B. Seaport Counter Service
**File**: `frontend/lib/seaport-counter-service.ts`

**Purpose**: Fetches and caches offerer counters from Seaport contract

**Key Features**:
- Fetches counter using Seaport's `getCounter(address)` function
- 1-minute TTL cache to reduce RPC calls
- Fallback to cached value on RPC errors
- Singleton pattern for efficiency

**Usage Example**:
```typescript
const counterService = getCounterService(seaportAddress, provider);
const counter = await counterService.getCounter(walletAddress);
```

**Technical Details**:
- **Caching**: Map-based cache with timestamp tracking
- **TTL**: 60 seconds (60000ms)
- **Error Handling**: Returns expired cache as fallback on RPC failures
- **Contract ABI**: `getCounter(address offerer) returns (uint256 counter)`

---

## 2. Updated Files

### A. Seaport Order Manager
**File**: `frontend/lib/seaport-order-manager.ts`

**Change**: Network parameter updated
```typescript
// Before:
constructor(network: 'fuji' | 'mainnet' = 'fuji')

// After:
constructor(network: 'sepolia' | 'mainnet' = 'sepolia')
```

**Reason**: Align with Ethereum Sepolia testnet instead of Avalanche Fuji

---

### B. useCreateListing Hook
**File**: `frontend/hooks/use-create-listing.ts`

**Major Changes**:

1. **Added Imports**:
   ```typescript
   import { SeaportSigningService } from '@/lib/seaport-signing-service';
   import { getCounterService } from '@/lib/seaport-counter-service';
   import { para } from '@/lib/para';
   ```

2. **Updated Authentication**:
   ```typescript
   // Before:
   const { walletAddress, paraClient, accountData } = useAuth();

   // After:
   const { walletAddress, account } = useAuth();
   const walletId = account.embedded.wallets[0]?.address;
   ```

3. **Proper Wallet Adapter Initialization**:
   ```typescript
   // Before:
   const walletAdapter = new ParaSeaportAdapter(paraClient, accountData);

   // After:
   const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc.sepolia.org';
   const walletAdapter = new ParaSeaportAdapter(rpcUrl);
   await walletAdapter.connect(para, walletId);
   ```

4. **Counter Fetching**:
   ```typescript
   // NEW - Fetch counter from Seaport contract
   const seaportAddress = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS!;
   const counterService = getCounterService(seaportAddress, provider);
   const counter = await counterService.getCounter(walletAddress);

   // Set counter on order components
   orderComponents.counter = counter;
   ```

5. **EIP-712 Signing**:
   ```typescript
   // Before - Simplified hash:
   const orderHash = ethers.keccak256(
     ethers.AbiCoder.defaultAbiCoder().encode(
       ['address', 'uint256', 'uint256'],
       [orderComponents.offerer, orderComponents.startTime, orderComponents.endTime]
     )
   );

   // After - Proper EIP-712:
   const chainId = 11155111; // Sepolia chain ID
   const signingService = new SeaportSigningService(chainId, seaportAddress);
   const { signature, orderHash } = await signingService.signOrder(signer, orderComponents);
   ```

6. **Updated Step Comments**:
   - Step 1: Initialize Para wallet adapter
   - Step 2: Get provider and signer
   - Step 3: Fetch counter from Seaport contract
   - Step 4: Build Seaport order
   - Step 5: Sign order with proper EIP-712 signature
   - Step 6: Prepare order data for backend
   - Step 7: Send to backend API

---

### C. useCreateOffer Hook
**File**: `frontend/hooks/use-create-offer.ts`

**Changes**: Identical to useCreateListing, adapted for offer creation flow

**Key Differences**:
- Uses `buildOfferOrder()` instead of `buildListingOrder()`
- Calculates total amount including platform fee (buyer pays)
- Uses expiration time instead of trading window

---

## 3. Critical Fixes Explained

### Fix 1: Counter Fetching from Seaport Contract

**Problem**:
```typescript
// ❌ WRONG - Hardcoded counter
orderComponents.counter = 0; // Will be fetched from contract (but never was!)
```

**Why It Matters**:
- Seaport contract maintains a counter for each address for replay protection
- If counter doesn't match, order will be REJECTED on-chain
- Counter increments when orders are fulfilled or bulk cancelled
- Hardcoding to 0 only works for first order, then all subsequent orders fail

**Solution**:
```typescript
// ✅ CORRECT - Fetch from contract
const counterService = getCounterService(seaportAddress, provider);
const counter = await counterService.getCounter(walletAddress);
orderComponents.counter = counter; // Use real counter
```

**Technical Details**:
- Seaport contract function: `getCounter(address offerer) returns (uint256)`
- Counter starts at 0 and increments with each fulfillment or cancellation
- Must match exactly or transaction reverts

---

### Fix 2: EIP-712 TypedData Signing

**Problem**:
```typescript
// ❌ WRONG - Simplified hash
const orderHash = ethers.keccak256(
  ethers.AbiCoder.defaultAbiCoder().encode(
    ['address', 'uint256', 'uint256'],
    [orderComponents.offerer, orderComponents.startTime, orderComponents.endTime]
  )
);
```

**Why It Matters**:
- Seaport protocol requires EIP-712 structured data signing
- Order hash must be computed using EIP-712 domain + types
- Signatures must be recoverable to verify offerer on-chain
- Incorrect hash = signature verification fails = order invalid

**Solution**:
```typescript
// ✅ CORRECT - EIP-712 with proper domain
const domain = {
  name: 'Seaport',
  version: '1.6',
  chainId: 11155111,
  verifyingContract: seaportAddress
};

const types = {
  OrderComponents: [
    { name: 'offerer', type: 'address' },
    { name: 'zone', type: 'address' },
    { name: 'offer', type: 'OfferItem[]' },
    { name: 'consideration', type: 'ConsiderationItem[]' },
    // ... all 11 fields
  ],
  OfferItem: [...],
  ConsiderationItem: [...]
};

const orderHash = ethers.TypedDataEncoder.hash(domain, types, orderComponents);
const signature = await signer.signTypedData(domain, types, orderComponents);
```

**Technical Details**:
- **EIP-712 Standard**: Structured data signing for readable messages
- **Domain Separator**: Prevents cross-chain and cross-contract replay attacks
- **Type Hash**: Ensures all order fields are included in signature
- **Recovery**: Seaport contract can recover signer from signature + hash

---

### Fix 3: Network Configuration

**Problem**:
```typescript
// ❌ WRONG - Using Avalanche Fuji
const orderManager = new OrderManager('fuji');
```

**Why It Matters**:
- Application is deployed on Ethereum Sepolia testnet
- Mixing network references causes confusion
- Different chains have different contract addresses and configurations

**Solution**:
```typescript
// ✅ CORRECT - Using Ethereum Sepolia
const orderManager = new OrderManager('sepolia');
```

**Verification**:
- Seaport address: `0x0000000000000068F116a894984e2DB1123eB395` (same on all networks)
- Chain ID: 11155111 (Sepolia)
- RPC URL: `https://rpc.sepolia.org` or Alchemy/Infura Sepolia endpoint

---

## 4. Integration Flow

### Complete Order Creation Flow

```
1. User initiates listing/offer creation
   ↓
2. Hook validates wallet connection
   ↓
3. Initialize Para wallet adapter
   - Create adapter with RPC URL
   - Connect with para client + wallet ID
   ↓
4. Get provider and signer from adapter
   ↓
5. Fetch current counter from Seaport contract
   - Check cache (1-minute TTL)
   - If miss, call getCounter(address)
   - Cache result
   ↓
6. Build order components
   - Use OrderManager to build listing/offer
   - Set fetched counter value
   ↓
7. Sign order with EIP-712
   - Create SeaportSigningService
   - Generate EIP-712 domain + types
   - Sign with user's wallet
   - Get signature + orderHash
   ↓
8. Send to backend API
   - Package order data
   - POST to /api/orders/listings or /api/orders/offers
   ↓
9. Backend validates and stores
   - Verify signature
   - Store in database
   - Broadcast via WebSocket
   ↓
10. Success!
   - Order is discoverable
   - Can be fulfilled on-chain
```

---

## 5. Verification Checklist

### Pre-Production Checklist

- [ ] **Counter Service**: Test counter fetching on Sepolia
- [ ] **EIP-712 Signing**: Verify signature is recoverable
- [ ] **Order Validation**: Backend validates order structure
- [ ] **On-Chain Fulfillment**: Test actual order execution on Sepolia
- [ ] **Error Handling**: Test RPC failures, cache behavior
- [ ] **Network Configuration**: Verify all env variables point to Sepolia
- [ ] **Platform Fees**: Validate 2.5% fee calculation
- [ ] **Trading Window**: Test 24-hour window enforcement

### Testing Commands

```bash
# 1. Test counter fetching
# Create listing → Fulfill → Create another → Counter should be 1

# 2. Test EIP-712 signature
# Verify signature on Etherscan or with ecrecover

# 3. Test order fulfillment
# Submit order to Seaport contract via fulfillOrder()

# 4. Test cache behavior
# Create multiple orders quickly → Should use cached counter
```

---

## 6. Environment Variables

### Required Configuration

```bash
# Seaport Protocol
NEXT_PUBLIC_SEAPORT_ADDRESS=0x0000000000000068F116a894984e2DB1123eB395
NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS=0x00000000F9490004C11Cef243f5400493c00Ad63

# Network
NEXT_PUBLIC_RPC_URL=https://rpc.sepolia.org # Or Alchemy/Infura
NEXT_PUBLIC_CHAIN_ID=11155111

# Platform Fees
NEXT_PUBLIC_PLATFORM_FEE_BPS=250 # 2.5%
NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT=<your_fee_recipient_address>

# NFT Contract
NEXT_PUBLIC_NFT_CONTRACT_ADDRESS=<your_nft_contract>

# Para Wallet
NEXT_PUBLIC_PARA_API_KEY=<your_para_api_key>

# Backend
NEXT_PUBLIC_BACKEND_URL=<your_backend_url>
```

---

## 7. Next Steps

### Immediate Actions

1. **Test on Sepolia Testnet**
   - Create test listings and offers
   - Fulfill orders on-chain
   - Verify counter increments correctly

2. **Monitor Logs**
   - Check counter fetching logs
   - Verify EIP-712 signatures
   - Monitor RPC call frequency

3. **Backend Coordination**
   - Ensure backend validates EIP-712 signatures
   - Verify order structure matches expectations
   - Test WebSocket event broadcasting

### Future Improvements

1. **Dynamic Decimals**
   - Fetch token decimals from contract instead of assuming 18
   - Support tokens with different decimal places

2. **Gas Estimation**
   - Estimate gas before transactions
   - Show user estimated cost

3. **Bulk Operations**
   - Support bulk order cancellation
   - Batch counter fetching for multiple addresses

4. **Advanced Caching**
   - Implement Redis cache for production
   - Add cache invalidation on order fulfillment

---

## 8. Technical Reference

### Seaport Contract Addresses

| Network | Address |
|---------|---------|
| Mainnet | `0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC` (v1.5) |
| Mainnet | `0x0000000000000068F116a894984e2DB1123eB395` (v1.6) |
| Sepolia | `0x0000000000000068F116a894984e2DB1123eB395` (v1.6) |
| All Networks | Same address (CREATE2 deployment) |

### EIP-712 Domain

```typescript
{
  name: 'Seaport',
  version: '1.6',
  chainId: 11155111, // Sepolia
  verifyingContract: '0x0000000000000068F116a894984e2DB1123eB395'
}
```

### Order Components Structure

```typescript
interface OrderComponents {
  offerer: address;           // Order creator
  zone: address;              // Optional zone for restrictions
  offer: OfferItem[];         // What offerer is giving
  consideration: ConsiderationItem[]; // What offerer wants
  orderType: uint8;           // 0-4 (FULL_OPEN, etc.)
  startTime: uint256;         // Unix timestamp
  endTime: uint256;           // Unix timestamp
  zoneHash: bytes32;          // Zone configuration
  salt: uint256;              // Random salt for uniqueness
  conduitKey: bytes32;        // Conduit for token transfers
  counter: uint256;           // Replay protection counter
}
```

---

## 9. Troubleshooting

### Common Issues

**Issue**: "Invalid counter" error when fulfilling order
- **Cause**: Counter mismatch between order and contract
- **Solution**: Ensure counter is fetched fresh before each order creation
- **Prevention**: Use CounterService with proper caching

**Issue**: "Invalid signature" error
- **Cause**: Signature doesn't match EIP-712 hash
- **Solution**: Use SeaportSigningService for all signatures
- **Prevention**: Never manually construct order hashes

**Issue**: Orders not appearing in orderbook
- **Cause**: Backend validation failure
- **Solution**: Check backend logs for validation errors
- **Prevention**: Ensure order structure matches API expectations

---

## 10. Documentation References

- [Seaport Protocol Documentation](https://docs.opensea.io/reference/seaport-overview)
- [EIP-712 Standard](https://eips.ethereum.org/EIPS/eip-712)
- [Seaport GitHub](https://github.com/ProjectOpenSea/seaport)
- [OpenSea SDK Documentation](https://github.com/ProjectOpenSea/opensea-js)

---

## Summary

All critical Seaport integration issues have been identified and fixed:

✅ Counter fetching from Seaport contract
✅ Proper EIP-712 TypedData signing
✅ Network configuration aligned with Sepolia
✅ Order hash calculation using EIP-712

The marketplace is now fully compliant with Seaport v1.6 protocol specifications and ready for testing on Ethereum Sepolia testnet.

---

**Date**: 2025-11-23
**Author**: Claude Code
**Status**: Implementation Complete - Ready for Testing
