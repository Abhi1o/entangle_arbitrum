# 🔄 ERC-20 to ERC-721 Swap Mechanics in Seaport

## How Seaport Handles Token Swaps

This document explains the EXACT mechanics of how Seaport swaps ERC-20 tokens for ERC-721 NFTs.

---

## The Atomic Swap Concept

### What is an Atomic Swap?

An **atomic swap** means the trade either:
- ✅ Completes 100% (both parties get what they want)
- ❌ Fails 100% (nobody loses anything)

**There is NO in-between state!**

```
Traditional (Risky):
  Step 1: Seller sends NFT → Buyer
  Step 2: Buyer sends tokens → Seller
  ⚠️ Problem: What if buyer doesn't send tokens?

Atomic Swap (Safe):
  Step 1: Both transfers happen in ONE transaction
  ✅ If NFT transfer fails → Token transfer reverts
  ✅ If token transfer fails → NFT transfer reverts
  ✅ Both succeed or both fail together
```

---

## Seaport Order Structure for ERC-20 ↔ ERC-721

### Example: Selling NFT for Creator Tokens

```typescript
const order = {
  // What seller gives up
  offer: [
    {
      itemType: ItemType.ERC721,
      token: "0xMeetingAuctionAddress",  // Your NFT contract
      identifierOrCriteria: "123",        // Token ID
      startAmount: "1",                   // 1 NFT
      endAmount: "1"
    }
  ],
  
  // What seller receives
  consideration: [
    {
      itemType: ItemType.ERC20,
      token: "0xCreatorTokenAddress",     // Your ERC-20 token
      identifierOrCriteria: "0",          // Not used for ERC-20
      startAmount: "100000000000000000000", // 100 tokens (18 decimals)
      endAmount: "100000000000000000000",
      recipient: "0xSellerAddress"        // Seller gets tokens
    },
    {
      itemType: ItemType.ERC20,
      token: "0xCreatorTokenAddress",     // Same token
      identifierOrCriteria: "0",
      startAmount: "2500000000000000000",  // 2.5 tokens (2.5% fee)
      endAmount: "2500000000000000000",
      recipient: "0xPlatformFeeAddress"   // Platform gets fee
    }
  ],
  
  // Order metadata
  offerer: "0xSellerAddress",
  startTime: 1234567890,
  endTime: 1234567890 + (7 * 24 * 60 * 60), // 7 days
  orderType: OrderType.FULL_OPEN,
  zone: "0x0000000000000000000000000000000000000000",
  zoneHash: "0x0000000000000000000000000000000000000000000000000000000000000000",
  salt: "12345",
  conduitKey: "0x0000000000000000000000000000000000000000000000000000000000000000"
};
```

---

## Step-by-Step: What Happens On-Chain

### Phase 1: Pre-Fulfillment (Approvals)

Before the swap can happen, both parties need to approve Seaport:

#### Seller's Approval (One-Time)

```solidity
// Seller calls this ONCE on NFT contract
MeetingAuction.setApprovalForAll(
  SEAPORT_ADDRESS,  // 0x0000000000000068F116a894984e2DB1123eB395
  true              // Approve Seaport to transfer NFTs
);
```

**What this means:**
- Seaport can now transfer ANY of seller's NFTs from this contract
- This is a one-time approval (works for all future listings)
- Seller still owns the NFT (it stays in their wallet)

#### Buyer's Approval (Per Token)

```solidity
// Buyer calls this on ERC-20 token contract
CreatorToken.approve(
  SEAPORT_ADDRESS,  // 0x0000000000000068F116a894984e2DB1123eB395
  102500000000000000000  // 102.5 tokens (100 + 2.5 fee)
);
```

**What this means:**
- Seaport can now transfer up to 102.5 tokens from buyer
- Buyer still owns the tokens (they stay in their wallet)
- This approval is consumed when the trade executes

---

### Phase 2: Order Fulfillment (The Actual Swap)

When buyer clicks "Buy Now", this happens:

#### Step 1: Buyer Calls Seaport

```solidity
// Buyer's transaction
Seaport.fulfillOrder(
  order,           // The signed order from seller
  fulfillerConduitKey  // Usually 0x0 (no conduit)
);
```

#### Step 2: Seaport Validates Order

```solidity
// Inside Seaport contract

function fulfillOrder(Order calldata order, bytes32 fulfillerConduitKey) 
  external 
  payable 
  returns (bool fulfilled) 
{
  // 1. Verify signature
  address signer = _recoverSigner(order);
  require(signer == order.offerer, "Invalid signature");
  
  // 2. Check order hasn't expired
  require(block.timestamp >= order.startTime, "Order not started");
  require(block.timestamp <= order.endTime, "Order expired");
  
  // 3. Check order hasn't been fulfilled or cancelled
  require(!_orderStatus[orderHash].isFulfilled, "Already fulfilled");
  require(!_orderStatus[orderHash].isCancelled, "Order cancelled");
  
  // 4. Execute the swap
  _executeOrder(order);
  
  return true;
}
```

#### Step 3: Seaport Executes Transfers

```solidity
function _executeOrder(Order calldata order) internal {
  // CRITICAL: All transfers happen in ONE transaction
  
  // Transfer offer items (NFT from seller to buyer)
  for (uint i = 0; i < order.offer.length; i++) {
    OfferItem memory item = order.offer[i];
    
    if (item.itemType == ItemType.ERC721) {
      // Transfer NFT
      IERC721(item.token).transferFrom(
        order.offerer,     // From: Seller
        msg.sender,        // To: Buyer
        item.identifierOrCriteria  // Token ID
      );
    }
  }
  
  // Transfer consideration items (Tokens from buyer to seller + platform)
  for (uint i = 0; i < order.consideration.length; i++) {
    ConsiderationItem memory item = order.consideration[i];
    
    if (item.itemType == ItemType.ERC20) {
      // Transfer tokens
      IERC20(item.token).transferFrom(
        msg.sender,        // From: Buyer
        item.recipient,    // To: Seller or Platform
        item.startAmount   // Amount
      );
    }
  }
  
  // Mark order as fulfilled
  _orderStatus[orderHash].isFulfilled = true;
  
  // Emit event
  emit OrderFulfilled(orderHash, order.offerer, msg.sender);
}
```

---

## Visual Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│           ERC-20 TO ERC-721 ATOMIC SWAP FLOW            │
└─────────────────────────────────────────────────────────┘

BEFORE SWAP:
┌──────────────┐                           ┌──────────────┐
│    Seller    │                           │    Buyer     │
│              │                           │              │
│ Has: NFT #123│                           │ Has: 102.5   │
│              │                           │ Creator Token│
└──────────────┘                           └──────────────┘

DURING SWAP (Single Transaction):
┌──────────────────────────────────────────────────────────┐
│                    Seaport Contract                       │
│                                                           │
│  1. Validate order signature ✓                           │
│  2. Check expiration ✓                                   │
│  3. Execute transfers:                                   │
│                                                           │
│     ┌─────────────────────────────────────┐             │
│     │  Transfer NFT #123                  │             │
│     │  From: Seller → To: Buyer           │             │
│     └─────────────────────────────────────┘             │
│                                                           │
│     ┌─────────────────────────────────────┐             │
│     │  Transfer 100 Creator Tokens        │             │
│     │  From: Buyer → To: Seller           │             │
│     └─────────────────────────────────────┘             │
│                                                           │
│     ┌─────────────────────────────────────┐             │
│     │  Transfer 2.5 Creator Tokens        │             │
│     │  From: Buyer → To: Platform         │             │
│     └─────────────────────────────────────┘             │
│                                                           │
│  4. Mark order as fulfilled ✓                            │
│  5. Emit OrderFulfilled event ✓                          │
└──────────────────────────────────────────────────────────┘

AFTER SWAP:
┌──────────────┐                           ┌──────────────┐
│    Seller    │                           │    Buyer     │
│              │                           │              │
│ Has: 100     │                           │ Has: NFT #123│
│ Creator Token│                           │              │
└──────────────┘                           └──────────────┘

┌──────────────┐
│   Platform   │
│              │
│ Has: 2.5     │
│ Creator Token│
└──────────────┘
```

---

## Error Handling: What If Something Fails?

### Scenario 1: Buyer Doesn't Have Enough Tokens

```solidity
// Buyer has 50 tokens, needs 102.5

Seaport.fulfillOrder(order);
  ↓
IERC20.transferFrom(buyer, seller, 100 tokens);
  ↓
❌ REVERT: "Insufficient balance"
  ↓
Entire transaction reverts
  ↓
Result:
  ✅ NFT stays with seller
  ✅ Tokens stay with buyer
  ✅ Nobody loses anything
```

### Scenario 2: Seller No Longer Owns NFT

```solidity
// Seller sold NFT elsewhere

Seaport.fulfillOrder(order);
  ↓
IERC721.transferFrom(seller, buyer, tokenId);
  ↓
❌ REVERT: "Not owner"
  ↓
Entire transaction reverts
  ↓
Result:
  ✅ Tokens stay with buyer
  ✅ Nobody loses anything
```

### Scenario 3: Order Expired

```solidity
// Order expired 1 hour ago

Seaport.fulfillOrder(order);
  ↓
require(block.timestamp <= order.endTime);
  ↓
❌ REVERT: "Order expired"
  ↓
Transaction reverts immediately
  ↓
Result:
  ✅ No transfers attempted
  ✅ Nobody loses anything
```

---

## Trading Window Enforcement

Your MeetingAuction contract has a `_beforeTokenTransfer` hook that Seaport will trigger:

```solidity
// In MeetingAuction.sol

function _beforeTokenTransfer(
    address from,
    address to,
    uint256 tokenId,
    uint256 batchSize
) internal override {
    super._beforeTokenTransfer(from, to, tokenId, batchSize);
    
    // Allow minting and burning
    if (from == address(0) || to == address(0)) {
        return;
    }
    
    // Check if within trading window
    if (isWithinTradingWindow(tokenId)) {
        // Only allow transfers from approved marketplaces
        if (!approvedMarketplaces[msg.sender]) {
            revert("Transfers restricted to marketplace during trading window");
        }
    }
    // After trading window, allow free transfers
}
```

**How this works with Seaport:**

```
Buyer calls Seaport.fulfillOrder()
  ↓
Seaport calls MeetingAuction.transferFrom()
  ↓
MeetingAuction._beforeTokenTransfer() is triggered
  ↓
Check: Is msg.sender (Seaport) in approvedMarketplaces?
  ↓
If YES: ✅ Transfer allowed
If NO: ❌ Revert "Transfers restricted"
```

**This is why you need to approve Seaport:**

```typescript
// ONE-TIME SETUP
await meetingAuctionContract.setApprovedMarketplace(
  SEAPORT_ADDRESS,
  true
);
```

---

## Gas Costs Breakdown

### Creating Listing (Seller)

```
1. NFT Approval (first time only):
   setApprovalForAll() → ~46,000 gas → ~$3

2. Sign Order (every listing):
   Off-chain signature → 0 gas → $0 (FREE!)

Total: $3 (first time), then $0 for all future listings
```

### Buying NFT (Buyer)

```
1. Token Approval (first time only):
   approve() → ~46,000 gas → ~$3

2. Fulfill Order (every purchase):
   fulfillOrder() → ~150,000 gas → ~$10
   ├─ Validate order: ~20,000 gas
   ├─ Transfer NFT: ~50,000 gas
   ├─ Transfer tokens (2x): ~60,000 gas
   └─ Update state: ~20,000 gas

Total: $13 (first time), then $10 for future purchases
```

---

## Comparison: Custom Marketplace vs Seaport

### Custom Marketplace

```solidity
// Creating listing (on-chain)
function createListing(uint256 tokenId, uint256 price) external {
  // Store listing on-chain
  listings[tokenId] = Listing({
    seller: msg.sender,
    price: price,
    active: true
  });
  
  emit ListingCreated(tokenId, msg.sender, price);
}
// Gas: ~80,000 → ~$5

// Buying NFT
function buyNFT(uint256 tokenId) external {
  Listing memory listing = listings[tokenId];
  
  // Transfer tokens
  token.transferFrom(msg.sender, listing.seller, listing.price);
  
  // Transfer NFT
  nft.transferFrom(listing.seller, msg.sender, tokenId);
  
  // Update state
  delete listings[tokenId];
  
  emit ListingSold(tokenId, msg.sender, listing.price);
}
// Gas: ~180,000 → ~$12
```

**Total: $5 (list) + $12 (buy) = $17**

### Seaport

```solidity
// Creating listing (off-chain)
// Just sign a message → $0

// Buying NFT
Seaport.fulfillOrder(order);
// Gas: ~150,000 → ~$10
```

**Total: $0 (list) + $10 (buy) = $10**

**Savings: $7 per trade (41% cheaper!)**

---

## Summary

### How ERC-20 to ERC-721 Swap Works:

1. **Seller:** Signs order off-chain (FREE)
2. **Buyer:** Calls Seaport.fulfillOrder() (pays gas)
3. **Seaport:** Validates order signature
4. **Seaport:** Transfers NFT from seller to buyer
5. **Seaport:** Transfers tokens from buyer to seller + platform
6. **Result:** Atomic swap complete!

### Key Benefits:

- ✅ **Atomic:** Both transfers succeed or both fail
- ✅ **Secure:** Battle-tested by OpenSea
- ✅ **Cheap:** Listing is FREE
- ✅ **Flexible:** Works with ANY ERC-20 token
- ✅ **Standard:** Same protocol as OpenSea

### Your Integration:

You'll use the EXACT same mechanics, just with:
- Your creator tokens (instead of WETH)
- Your NFTs (MeetingAuction)
- Your platform (instead of OpenSea.io)

