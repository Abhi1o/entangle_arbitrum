# 🏗️ Entangle Architecture Flow Analysis

## Current Architecture vs. Seaport Integration

This document provides a comprehensive analysis of:
1. Your current marketplace architecture
2. How OpenSea/Seaport works
3. What changes are needed for integration
4. The new flow after integration

---

## Part 1: Current Entangle Architecture

### 📋 Current Flow Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    CURRENT ENTANGLE FLOW                     │
└─────────────────────────────────────────────────────────────┘

1. AUCTION PHASE
   User → Frontend → MeetingAuction Contract
   - Create auction
   - Place bids
   - End auction
   - Mint NFT to winner

2. MARKETPLACE PHASE (Custom NFTMarketplace Contract)
   Winner → Frontend → NFTMarketplace Contract
   - Create listing (sell NFT)
   - Make offer (buy NFT)
   - Execute trade
   - Transfer NFT + tokens

3. MEETING PHASE
   Winner → Frontend → MeetingAuction Contract
   - Burn NFT
   - Get meeting access
```

### 🔧 Current Components

#### Smart Contracts
1. **MeetingAuction.sol** (Already deployed)
   - Creates auctions
   - Handles bidding
   - Mints NFTs to winners
   - Burns NFTs for meeting access
   - Has `approvedMarketplaces` mapping ✅
   - Has `_beforeTokenTransfer()` hook ✅

2. **NFTMarketplace.sol** (Custom marketplace - TO BE REPLACED)
   - Creates listings
   - Handles offers
   - Executes trades
   - Manages escrow

#### Frontend Services
1. **marketplace-service.ts** (1659 lines)
   - Interacts with NFTMarketplace contract
   - Handles WebSocket events
   - Manages transactions via Para wallet
   - Caches marketplace data

2. **use-marketplace-data.ts** (Hook)
   - Fetches listings, offers, trade history
   - Real-time updates via WebSocket
   - Caching with TTL

---

## Part 2: How OpenSea/Seaport Works

### 🌊 Seaport Protocol Overview

Seaport is a **decentralized marketplace protocol** (NOT a centralized platform).

```
┌─────────────────────────────────────────────────────────────┐
│                    SEAPORT ARCHITECTURE                      │
└─────────────────────────────────────────────────────────────┘


┌──────────────┐
│   Your App   │ (Entangle Frontend)
└──────┬───────┘
       │
       │ Uses opensea-js SDK
       │
       ▼
┌──────────────────┐
│  Seaport Smart   │ (Already deployed on Avalanche Fuji)
│    Contract      │ Address: 0x0000000000000068F116a894984e2DB1123eB395
└──────┬───────────┘
       │
       │ Transfers NFTs
       │
       ▼
┌──────────────────┐
│ MeetingAuction   │ (Your NFT contract)
│   NFT Contract   │
└──────────────────┘
```

### Key Seaport Concepts

#### 1. **Orders (Not Listings)**
Seaport uses "orders" instead of traditional listings:

```typescript
Order = {
  offer: [NFT],           // What seller gives
  consideration: [Token], // What seller wants
  startTime: timestamp,
  endTime: timestamp,
  signature: "0x..."
}
```

#### 2. **Off-Chain Order Creation**
- Orders are created OFF-CHAIN (signed by wallet)
- Orders are stored in YOUR database (or OpenSea's API)
- Orders are only submitted ON-CHAIN when fulfilled

#### 3. **On-Chain Fulfillment**
- When buyer accepts, order is submitted to Seaport contract
- Seaport validates signature
- Seaport transfers NFT + tokens atomically

### 🔑 Key Differences from Custom Marketplace

| Feature | Custom NFTMarketplace | Seaport Protocol |
|---------|----------------------|------------------|
| **Order Storage** | On-chain (expensive) | Off-chain (free) |
| **Order Creation** | Transaction required | Just signature |
| **Gas Costs** | High (create + fulfill) | Low (only fulfill) |
| **Flexibility** | Limited | Highly flexible |
| **Security** | Custom code | Battle-tested |
| **Adoption** | Only your app | Used by OpenSea, etc. |

---

## Part 3: What Changes Are Needed

### ✅ Smart Contract Changes: MINIMAL!

**Good News:** Your MeetingAuction contract already has everything needed!

```solidity
// ALREADY EXISTS in MeetingAuction.sol ✅
mapping(address => bool) public approvedMarketplaces;

function setApprovedMarketplace(address _marketplace, bool _approved) 
    external onlyOwner { ... }

function _beforeTokenTransfer(...) internal override {
    // Already checks approvedMarketplaces ✅
    if (isWithinTradingWindow(tokenId)) {
        if (!approvedMarketplaces[msg.sender]) {
            revert("Transfers restricted to marketplace");
        }
    }
}
```

**Only Action Required:**
```typescript
// ONE-TIME SETUP - Call this once as contract owner
await meetingAuctionContract.setApprovedMarketplace(
  '0x0000000000000068F116a894984e2DB1123eB395', // Seaport address
  true
);
```

That's it! No redeployment needed.

---

### 🔄 Frontend Changes: SIGNIFICANT

You need to replace the custom marketplace service with Seaport integration.



#### Files to Create (NEW)

1. **frontend/lib/seaport-config.ts** ✅ DONE
   - Configuration for Seaport addresses
   - Network-specific settings

2. **frontend/lib/seaport-para-adapter.ts** (NEW)
   - Bridges Para wallet with Seaport SDK
   - Handles transaction signing

3. **frontend/lib/seaport-service.ts** (NEW - REPLACES marketplace-service.ts)
   - Uses opensea-js SDK
   - Creates/cancels orders
   - Fulfills orders
   - Queries order status

4. **frontend/lib/seaport-order-manager.ts** (NEW)
   - Builds Seaport order structures
   - Validates parameters
   - Calculates trading windows
   - Adds platform fees

5. **frontend/lib/seaport-event-listener.ts** (NEW)
   - Listens to Seaport events
   - Integrates with existing WebSocket infrastructure

6. **frontend/lib/seaport-errors.ts** (NEW)
   - Custom error classes
   - Error handling utilities

#### Files to Modify (UPDATE)

1. **frontend/hooks/use-marketplace-data.ts**
   - Change from `MarketplaceService` to `SeaportService`
   - Update data fetching logic
   - Keep caching and WebSocket logic

2. **frontend/app/event/[id]/page.tsx**
   - Update UI to use Seaport terminology
   - Add new marketplace components

3. **frontend/components/marketplace/** (NEW FOLDER)
   - ListingCard.tsx
   - OfferCard.tsx
   - CreateListingModal.tsx
   - MakeOfferModal.tsx
   - TradingWindowBanner.tsx

#### Files to Keep (LEGACY SUPPORT)

1. **frontend/lib/marketplace-service.ts**
   - Keep for READ-ONLY access to old trades
   - Display historical data from custom marketplace

---

## Part 4: New Flow After Integration

### 🎯 Complete User Journey

```
┌─────────────────────────────────────────────────────────────┐
│              NEW FLOW WITH SEAPORT INTEGRATION               │
└─────────────────────────────────────────────────────────────┘

PHASE 1: AUCTION (Unchanged)
─────────────────────────────
User → Entangle Frontend → MeetingAuction Contract
1. Create auction
2. Place bids
3. End auction
4. NFT minted to winner ✅

PHASE 2: MARKETPLACE (NEW - Using Seaport)
───────────────────────────────────────────
Winner wants to sell NFT:

Step 1: CREATE LISTING (Off-chain)
  Winner → Entangle Frontend
  ├─ Opens "List NFT" modal
  ├─ Enters price in creator tokens
  ├─ Clicks "Create Listing"
  │
  └─→ SeaportService.createListing()
      ├─ Builds Seaport order structure
      ├─ Adds platform fee (2.5%)
      ├─ Sets expiration (trading window end)
      ├─ Requests NFT approval for Seaport
      │   └─→ Para Wallet signs approval tx
      ├─ Requests order signature
      │   └─→ Para Wallet signs order (FREE - no gas!)
      └─ Stores order in YOUR database
          └─ Order is now "active" and visible to buyers

Step 2: BUYER SEES LISTING
  Buyer → Entangle Frontend
  ├─ Views event page
  ├─ Sees active listing
  └─ Clicks "Buy Now"

Step 3: FULFILL ORDER (On-chain)
  Buyer → Entangle Frontend
  └─→ SeaportService.buyNow()
      ├─ Checks buyer has enough creator tokens
      ├─ Requests token approval for Seaport
      │   └─→ Para Wallet signs approval tx
      ├─ Calls Seaport.fulfillOrder()
      │   └─→ Para Wallet signs fulfill tx
      │
      └─→ Seaport Contract
          ├─ Validates order signature
          ├─ Checks trading window (via MeetingAuction)
          ├─ Transfers NFT: Seller → Buyer
          ├─ Transfers tokens: Buyer → Seller
          ├─ Transfers platform fee: Buyer → Platform
          └─ Emits OrderFulfilled event
              │
              └─→ Entangle Frontend (WebSocket)
                  └─ Updates UI in real-time

PHASE 3: MEETING ACCESS (Unchanged)
────────────────────────────────────
NFT Owner → Entangle Frontend → MeetingAuction Contract
1. Burn NFT
2. Get meeting URL
```

---

## Part 5: Detailed Component Interactions

### 🔄 Creating a Listing Flow

```typescript
// USER ACTION: Click "List NFT"
// ↓

// 1. FRONTEND: CreateListingModal.tsx
const handleCreateListing = async () => {
  const params = {
    nftContract: MEETING_AUCTION_ADDRESS,
    tokenId: '123',
    price: '100', // in creator tokens
    creatorToken: CREATOR_TOKEN_ADDRESS,
    auctionEndTime: 1234567890,
    meetingStartTime: 1234567890,
    sellerAddress: userAddress
  };

  // 2. SEAPORT SERVICE
  const orderHash = await seaportService.createListing(params);
  // ↓
}

// Inside SeaportService.createListing():
async createListing(params) {
  // 3. ORDER MANAGER: Build order structure
  const order = await orderManager.buildListingOrder(params);
  // order = {
  //   offer: [{ NFT #123 }],
  //   consideration: [
  //     { 100 creator tokens → seller },
  //     { 2.5 creator tokens → platform }
  //   ],
  //   startTime: now,
  //   endTime: tradingWindowEnd
  // }

  // 4. PARA ADAPTER: Check NFT approval
  const isApproved = await paraAdapter.checkNFTApproval(
    MEETING_AUCTION_ADDRESS,
    '123'
  );

  if (!isApproved) {
    // 5. Request approval transaction
    await paraAdapter.approveNFT(
      MEETING_AUCTION_ADDRESS,
      '123'
    );
    // Para wallet prompts user to sign
  }

  // 6. OPENSEA SDK: Create order
  const { orderHash } = await openseaSDK.createOrder(order);
  // User signs order (FREE - no gas!)

  // 7. Store order in YOUR database
  await fetch('/api/marketplace/orders', {
    method: 'POST',
    body: JSON.stringify({ orderHash, order })
  });

  return orderHash;
}
```

### 🛒 Buying an NFT Flow

```typescript
// USER ACTION: Click "Buy Now"
// ↓

// 1. FRONTEND: ListingCard.tsx
const handleBuyNow = async (orderHash) => {
  // 2. SEAPORT SERVICE
  const receipt = await seaportService.buyNow(orderHash);
  // ↓
}

// Inside SeaportService.buyNow():
async buyNow(orderHash) {
  // 3. Fetch order from database
  const order = await fetch(`/api/marketplace/orders/${orderHash}`);

  // 4. PARA ADAPTER: Check token approval
  const tokenAmount = order.consideration[0].amount;
  const isApproved = await paraAdapter.checkTokenApproval(
    CREATOR_TOKEN_ADDRESS,
    tokenAmount
  );

  if (!isApproved) {
    // 5. Request token approval
    await paraAdapter.approveToken(
      CREATOR_TOKEN_ADDRESS,
      tokenAmount
    );
  }

  // 6. OPENSEA SDK: Fulfill order
  const tx = await openseaSDK.fulfillOrder({
    order,
    accountAddress: buyerAddress
  });
  // ↓
  // This calls Seaport contract on-chain
  // Seaport validates and executes the trade

  // 7. Wait for confirmation
  const receipt = await tx.wait();

  return receipt;
}
```

---

## Part 6: Key Integration Points

### 🔗 Para Wallet Integration

Seaport SDK needs an ethers v6 signer. You already have this pattern:

```typescript
// SAME AS YOUR AUCTION SERVICE ✅
const ethersProvider = new ethers.JsonRpcProvider(rpcUrl);
const paraEthersSigner = new ParaEthersSigner(
  paraClient,
  ethersProvider,
  walletId
);

// Use with Seaport SDK
const openseaSDK = new OpenSeaSDK(paraEthersSigner, {
  chain: Chain.AvalancheFuji,
  apiKey: OPENSEA_API_KEY
});
```

### 📡 WebSocket Events

Seaport emits standard events you can listen to:

```typescript
// Listen to Seaport contract events
publicClient.watchContractEvent({
  address: SEAPORT_ADDRESS,
  abi: SEAPORT_ABI,
  eventName: 'OrderFulfilled',
  onLogs: (logs) => {
    // Update UI when trade happens
    refreshMarketplaceData();
  }
});
```

### 💾 Order Storage

You need to store orders somewhere (Seaport doesn't store them):

**Option 1: Your Backend Database**
```typescript
// POST /api/marketplace/orders
{
  orderHash: "0x...",
  tokenId: "123",
  seller: "0x...",
  price: "100",
  creatorToken: "0x...",
  expiresAt: 1234567890,
  signature: "0x..."
}
```

**Option 2: OpenSea API** (if you want orders visible on OpenSea)
- Requires OpenSea API key
- Orders automatically appear on OpenSea.io
- More complex integration

---

## Part 7: Migration Strategy

### Phase 1: Preparation
1. ✅ Add Seaport address to approved marketplaces (one transaction)
2. ✅ Install opensea-js SDK
3. ✅ Create seaport-config.ts

### Phase 2: Core Services
4. Create seaport-para-adapter.ts
5. Create seaport-service.ts
6. Create seaport-order-manager.ts

### Phase 3: UI Components
7. Create marketplace UI components
8. Update event page to use new components

### Phase 4: Testing
9. Test on Fuji testnet
10. Verify trading window enforcement
11. Test Para wallet integration

### Phase 5: Deployment
12. Deploy frontend
13. Keep legacy marketplace for historical data
14. Monitor for issues

---

## Part 8: Comparison Summary

### Before (Custom Marketplace)

```
Create Listing:
  ❌ Gas cost: ~$5-10
  ❌ On-chain storage
  ❌ Slow (wait for tx)

Buy NFT:
  ❌ Gas cost: ~$10-20
  ❌ Custom escrow logic
  ❌ Limited to your app
```

### After (Seaport)

```
Create Listing:
  ✅ Gas cost: $0 (just signature)
  ✅ Off-chain storage
  ✅ Instant

Buy NFT:
  ✅ Gas cost: ~$5-10 (optimized)
  ✅ Battle-tested protocol
  ✅ Could list on OpenSea too
```

---

## Conclusion

**Smart Contract Changes:** MINIMAL (just approve Seaport address)

**Frontend Changes:** SIGNIFICANT (replace marketplace service)

**Benefits:**
- Lower gas costs
- Better UX (instant listings)
- More secure (battle-tested)
- Potential OpenSea integration

**Effort:** ~2-3 weeks of development

