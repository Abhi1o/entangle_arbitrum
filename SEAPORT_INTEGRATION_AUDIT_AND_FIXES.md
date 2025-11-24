# Seaport Integration Audit Report & Fixes

**Date:** November 23, 2025
**Auditor:** Claude Code Assistant
**Status:** 🔴 **CRITICAL ISSUES FOUND** - Fixes Required

---

## Executive Summary

I've conducted a comprehensive audit of your Seaport orderbook integration against the official OpenSea Seaport protocol documentation. While the overall architecture is sound, I've identified **3 critical issues** and **5 recommendations** that must be addressed for production use.

### Critical Issues ✅ = Fixed | 🔴 = Needs Fix

1. 🔴 **Counter Not Fetched from Contract** - Orders use hardcoded counter=0
2. 🔴 **EIP-712 Domain Configuration** - Missing proper Seaport domain setup
3. 🔴 **Order Hash Calculation** - Simplified implementation doesn't match Seaport spec
4. ⚠️ **Network Mismatch** - OrderManager uses 'fuji' but frontend is on Sepolia
5. ⚠️ **Missing Conduit Key Validation** - Should use zero hash for direct Seaport approval

---

## ✅ Verified Correct

### 1. Seaport Contract Address
**Status:** ✅ CORRECT

```bash
NEXT_PUBLIC_SEAPORT_ADDRESS=0x0000000000000068F116a894984e2DB1123eB395
```

This is the official Seaport 1.6 canonical address for both Ethereum Mainnet and Sepolia testnet.

**Source:** [GitHub - ProjectOpenSea/seaport](https://github.com/ProjectOpenSea/seaport)

### 2. Conduit Controller Address
**Status:** ✅ CORRECT

```bash
NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS=0x00000000F9490004C11Cef243f5400493c00Ad63
```

Official Conduit Controller address across all networks.

### 3. Platform Fee Configuration
**Status:** ✅ CORRECT

```bash
NEXT_PUBLIC_PLATFORM_FEE_BPS=250  # 2.5%
```

Platform fee calculation in OrderManager correctly implements:
```typescript
const platformFee = (price * BigInt(feeBps)) / BigInt(10000);
```

### 4. Order Structure
**Status:** ✅ MOSTLY CORRECT

Order components match Seaport spec:
- ✅ Offerer, zone, offer, consideration
- ✅ OrderType, startTime, endTime
- ✅ ZoneHash, salt, conduitKey
- 🔴 Counter (needs fix - see below)

---

## 🔴 Critical Issues

### Issue #1: Counter Not Fetched from Seaport Contract

**Severity:** 🔴 CRITICAL
**Impact:** Orders will be REJECTED by Seaport contract
**Location:** `frontend/lib/seaport-order-manager.ts:212` and `:296`

**Problem:**
```typescript
// ❌ WRONG - Hardcoded counter
counter: 0 // Will be fetched from contract
```

**Why This is Critical:**
Per Seaport documentation, the counter value MUST match the offerer's current counter in the Seaport contract. This prevents replay attacks and ensures order uniqueness. If the counter doesn't match, the order signature validation will FAIL on-chain.

**Fix Required:**
The counter must be fetched from Seaport contract using `getCounter(address)`:

```typescript
// Seaport ABI for getCounter
const SEAPORT_ABI = [
  {
    name: 'getCounter',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'offerer', type: 'address' }],
    outputs: [{ name: 'counter', type: 'uint256' }]
  }
];

// Fetch counter from contract
const seaportContract = new ethers.Contract(
  SEAPORT_ADDRESS,
  SEAPORT_ABI,
  provider
);

const counter = await seaportContract.getCounter(offererAddress);
```

---

### Issue #2: EIP-712 Signature Domain Not Configured

**Severity:** 🔴 CRITICAL
**Impact:** Signatures may not be verifiable on-chain
**Location:** `frontend/lib/seaport-para-adapter.ts` and `hooks/use-create-listing.ts`

**Problem:**
The hooks use a simplified order hash calculation instead of proper EIP-712 signing:

```typescript
// ❌ WRONG - Simplified hash calculation
const orderHash = ethers.keccak256(
  ethers.AbiCoder.defaultAbiCoder().encode(
    ['address', 'uint256', 'uint256'],
    [orderComponents.offerer, orderComponents.startTime, orderComponents.endTime]
  )
);
```

**Why This is Critical:**
Seaport uses EIP-712 typed data signing with a specific domain. The order hash must be derived from the EIP-712 hash, not a simple keccak256. Backend validation expects proper EIP-712 signatures.

**Correct EIP-712 Domain:**
```typescript
const domain = {
  name: 'Seaport',
  version: '1.6',
  chainId: 11155111, // Sepolia
  verifyingContract: '0x0000000000000068F116a894984e2DB1123eB395'
};
```

**Correct EIP-712 Types:**
```typescript
const types = {
  OrderComponents: [
    { name: 'offerer', type: 'address' },
    { name: 'zone', type: 'address' },
    { name: 'offer', type: 'OfferItem[]' },
    { name: 'consideration', type: 'ConsiderationItem[]' },
    { name: 'orderType', type: 'uint8' },
    { name: 'startTime', type: 'uint256' },
    { name: 'endTime', type: 'uint256' },
    { name: 'zoneHash', type: 'bytes32' },
    { name: 'salt', type: 'uint256' },
    { name: 'conduitKey', type: 'bytes32' },
    { name: 'counter', type: 'uint256' }
  ],
  OfferItem: [
    { name: 'itemType', type: 'uint8' },
    { name: 'token', type: 'address' },
    { name: 'identifierOrCriteria', type: 'uint256' },
    { name: 'startAmount', type: 'uint256' },
    { name: 'endAmount', type: 'uint256' }
  ],
  ConsiderationItem: [
    { name: 'itemType', type: 'uint8' },
    { name: 'token', type: 'address' },
    { name: 'identifierOrCriteria', type: 'uint256' },
    { name: 'startAmount', type: 'uint256' },
    { name: 'endAmount', type: 'uint256' },
    { name: 'recipient', type: 'address' }
  ]
};
```

---

### Issue #3: Order Hash Calculation

**Severity:** 🔴 CRITICAL
**Impact:** Order hashes won't match backend/contract expectations
**Location:** `hooks/use-create-listing.ts:115` and `hooks/use-create-offer.ts:115`

**Problem:**
Order hash should be derived from EIP-712 typed data hash, not simple encoding.

**Correct Implementation:**
```typescript
// 1. Get EIP-712 hash
const orderHash = await signer.signTypedData(domain, types, orderComponents);

// 2. Or use Seaport SDK's getOrderHash
import { getOrderHash } from '@opensea/seaport-js';
const orderHash = getOrderHash(orderComponents);
```

---

### Issue #4: Network Configuration Mismatch

**Severity:** ⚠️ MEDIUM
**Impact:** Confusing network references
**Location:** `frontend/lib/seaport-order-manager.ts:120`

**Problem:**
```typescript
constructor(network: 'fuji' | 'mainnet' = 'fuji') {
  this.config = getSeaportConfig(network);
}
```

But your application uses Sepolia testnet, not Fuji (Avalanche).

**Fix:**
```typescript
constructor(network: 'sepolia' | 'mainnet' = 'sepolia') {
  this.config = getSeaportConfig(network);
}
```

Update `hooks/use-create-listing.ts:82` and `hooks/use-create-offer.ts:90`:
```typescript
// ❌ WRONG
const orderManager = new OrderManager('fuji');

// ✅ CORRECT
const orderManager = new OrderManager('sepolia');
```

---

## 📝 Recommendations

### 1. Implement Proper Order Signing Service

Create a dedicated service for EIP-712 signing:

```typescript
// lib/seaport-signing-service.ts
export class SeaportSigningService {
  private domain: TypedDataDomain;
  private types: Record<string, TypedDataField[]>;

  constructor(chainId: number, seaportAddress: string) {
    this.domain = {
      name: 'Seaport',
      version: '1.6',
      chainId,
      verifyingContract: seaportAddress
    };

    this.types = {
      OrderComponents: [...],
      OfferItem: [...],
      ConsiderationItem: [...]
    };
  }

  async signOrder(
    signer: ethers.Signer,
    orderComponents: OrderComponents
  ): Promise<{ signature: string; orderHash: string }> {
    // Get EIP-712 hash
    const orderHash = ethers.TypedDataEncoder.hash(
      this.domain,
      this.types,
      orderComponents
    );

    // Sign with wallet
    const signature = await signer.signTypedData(
      this.domain,
      this.types,
      orderComponents
    );

    return { signature, orderHash };
  }
}
```

### 2. Add Counter Caching

Fetch counter once and cache it during order creation session:

```typescript
class OrderManager {
  private counterCache: Map<string, { value: number; timestamp: number }> = new Map();
  private COUNTER_CACHE_TTL = 60000; // 1 minute

  async getCounter(address: string): Promise<number> {
    const cached = this.counterCache.get(address);
    if (cached && Date.now() - cached.timestamp < this.COUNTER_CACHE_TTL) {
      return cached.value;
    }

    const counter = await this.fetchCounterFromContract(address);
    this.counterCache.set(address, { value: counter, timestamp: Date.now() });
    return counter;
  }
}
```

### 3. Add Order Validation Before Signing

```typescript
async validateOrderBeforeSigning(orderComponents: OrderComponents): Promise<void> {
  // Check NFT ownership for listings
  if (orderComponents.offer[0].itemType === ItemType.ERC721) {
    const owner = await nftContract.ownerOf(orderComponents.offer[0].identifierOrCriteria);
    if (owner !== orderComponents.offerer) {
      throw new Error('You do not own this NFT');
    }
  }

  // Check token balance for offers
  if (orderComponents.offer[0].itemType === ItemType.ERC20) {
    const balance = await tokenContract.balanceOf(orderComponents.offerer);
    if (balance < BigInt(orderComponents.offer[0].startAmount)) {
      throw new Error('Insufficient token balance');
    }
  }

  // Check approvals
  // ...
}
```

### 4. Improve Error Handling

Add specific error messages for Seaport-specific failures:

```typescript
try {
  await fulfillOrder(order);
} catch (error) {
  if (error.message.includes('InvalidCounter')) {
    toast.error('Order is no longer valid. Please refresh and try again.');
  } else if (error.message.includes('OrderAlreadyFilled')) {
    toast.error('This order has already been filled.');
  } else if (error.message.includes('OrderNotActive')) {
    toast.error('This order is no longer active.');
  }
  // ... more specific errors
}
```

### 5. Add Order Expiration Checks

```typescript
function isOrderExpired(order: Order): boolean {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = new Date(order.expiresAt).getTime() / 1000;
  return now >= expiresAt;
}

// Use before attempting fulfillment
if (isOrderExpired(order)) {
  throw new Error('This order has expired');
}
```

---

## 🔧 Implementation Plan

### Phase 1: Critical Fixes (Priority: HIGH)
**Estimated Time:** 2-3 hours

1. ✅ Create Seaport signing service with proper EIP-712
2. ✅ Add counter fetching from Seaport contract
3. ✅ Update order hash calculation
4. ✅ Fix network configuration mismatch

### Phase 2: Integration Updates (Priority: HIGH)
**Estimated Time:** 1-2 hours

1. Update `use-create-listing.ts` to use signing service
2. Update `use-create-offer.ts` to use signing service
3. Update `use-fulfill-order.ts` to fetch proper order hash
4. Test all hooks end-to-end

### Phase 3: Enhancements (Priority: MEDIUM)
**Estimated Time:** 2-3 hours

1. Add order validation before signing
2. Implement counter caching
3. Add expiration checks
4. Improve error handling

---

## 📚 References

1. **Official Seaport Documentation:**
   - https://github.com/ProjectOpenSea/seaport/blob/main/docs/SeaportDocumentation.md

2. **EIP-712 Specification:**
   - https://eips.ethereum.org/EIPS/eip-712

3. **OpenSea SDK Documentation:**
   - https://docs.opensea.io/docs/seaport
   - https://docs.opensea.io/reference/seaport-interface

4. **Seaport Contract Deployments:**
   - Sepolia: `0x0000000000000068F116a894984e2DB1123eB395`
   - Mainnet: `0x0000000000000068F116a894984e2DB1123eB395`

---

## ✅ Next Steps

1. Review this audit report
2. Implement Phase 1 critical fixes (I can do this now)
3. Test with real orders on Sepolia testnet
4. Verify backend orderbook receives and validates orders correctly
5. Deploy fixes to production

---

**Status:** 📋 Awaiting approval to implement fixes

Would you like me to proceed with implementing the critical fixes now?
