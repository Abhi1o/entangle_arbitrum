# 🔍 Understanding Blockchain Event Filters & Your Error

## Table of Contents
1. [What Are Blockchain Events?](#what-are-blockchain-events)
2. [What Are Event Filters?](#what-are-event-filters)
3. [How Event Listening Works](#how-event-listening-works)
4. [Understanding Your Specific Error](#understanding-your-specific-error)
5. [Where This Is Used In Your Project](#where-this-is-used-in-your-project)
6. [Why You Need This](#why-you-need-this)
7. [The Technical Flow](#the-technical-flow)

---

## What Are Blockchain Events?

Think of blockchain events like **notifications** from your smart contracts.

### Real-World Analogy
Imagine you're selling something on eBay:
- When someone places a bid → eBay sends you a notification
- When someone buys it → eBay sends you a notification
- When someone cancels → eBay sends you a notification

**Blockchain events work the same way!**

### In Your Auction/Marketplace Project

Your smart contracts emit events when important things happen:

```
📢 Event: "ListingCreated"
   → Someone listed an NFT for sale

📢 Event: "OfferCreated"  
   → Someone made an offer on an NFT

📢 Event: "TradeExecuted"
   → Someone bought an NFT

📢 Event: "OfferCancelled"
   → Someone cancelled their offer

📢 Event: "ListingCancelled"
   → Someone cancelled their listing
```

---

## What Are Event Filters?

**Event filters** are like **subscriptions** to specific notifications.

### Real-World Analogy
Think of YouTube notifications:
- You subscribe to a channel (create a filter)
- YouTube remembers your subscription (stores filter ID)
- When new videos come out, YouTube notifies you (filter catches events)
- If you don't check for a while, YouTube might forget (filter expires)

### Technical Definition

A **filter** is a request you make to the blockchain RPC node that says:
> "Hey, tell me whenever event X happens on contract Y"

The RPC node gives you back a **Filter ID** (like a ticket number) that you use to check for new events.

---

## How Event Listening Works

### The Process (Step by Step)

```
┌─────────────────────────────────────────────────────────┐
│ 1. YOUR FRONTEND (Event Page)                          │
│    "I want to know about new offers on this NFT"       │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│ 2. MARKETPLACE SERVICE                                  │
│    Creates event listener using viem library            │
│    watchContractEvent({ eventName: "OfferCreated" })   │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│ 3. VIEM LIBRARY                                         │
│    Calls RPC method: eth_newFilter                      │
│    Creates a filter on the blockchain node              │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│ 4. AVALANCHE RPC NODE                                   │
│    Returns: Filter ID = "0x193a64691d69b765..."        │
│    Stores this filter for ~5 minutes                    │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│ 5. POLLING LOOP (Every few seconds)                    │
│    Calls: eth_getFilterChanges(filterID)               │
│    "Any new events for my filter?"                      │
└────────────────┬────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────┐
│ 6. RPC NODE RESPONDS                                    │
│    ✅ Returns new events (if any)                       │
│    ❌ OR "filter not found" (if expired)                │
└─────────────────────────────────────────────────────────┘
```

---

## Understanding Your Specific Error

### The Error Message Breakdown

```
❌ Error listening for OfferCancelled events: 
   InvalidInputRpcError: Missing or invalid parameters.
   
   URL: https://api.avax-test.network/ext/bc/C/rpc
   
   Request body: {
     "method": "eth_getFilterChanges",
     "params": ["0x193a64691d69b765c69294facf3170b5"]
   }
   
   Details: filter not found
```

### What Each Part Means

| Part | What It Means |
|------|---------------|
| `OfferCancelled` | The event type you're listening for |
| `InvalidInputRpcError` | The RPC node rejected your request |
| `eth_getFilterChanges` | The method trying to check for new events |
| `0x193a64691d69b765...` | Your filter ID (like a ticket number) |
| `filter not found` | **THE PROBLEM**: The RPC node doesn't have this filter anymore |

### Why "Filter Not Found"?

**Filters expire!** The Avalanche RPC node automatically deletes filters after:
- ⏰ **~5 minutes of inactivity** (no polling)
- 🔄 **Node restart** (maintenance)
- 📊 **Too many filters** (memory cleanup)

### What's Happening in Your Case

```
Timeline:
─────────────────────────────────────────────────────────

T=0:00    ✅ Filter created: "0x193a64691d69b765..."
          Your page starts listening for events

T=0:30    ✅ Polling: "Any new events?" → "No"
T=1:00    ✅ Polling: "Any new events?" → "No"
T=1:30    ✅ Polling: "Any new events?" → "No"

T=5:00    ⚠️  Filter expires on RPC node
          (You didn't know this happened!)

T=5:30    ❌ Polling: "Any new events?" 
          → "ERROR: filter not found"
          
T=6:00    ❌ Polling: "Any new events?"
          → "ERROR: filter not found"
          
          (Errors keep repeating...)
```

---

## Where This Is Used In Your Project

### File: `frontend/lib/marketplace-service.ts`

This is your **MarketplaceService** - it handles all NFT trading operations.

### The Event Listening Code

Located around **line 900-1100**, you have these methods:

```typescript
// Sets up all event listeners
setupEventListeners(handlers: MarketplaceEventHandler, tokenId?: string)

// Individual listener methods:
listenForListingCreated()   // When someone lists an NFT
listenForOfferCreated()     // When someone makes an offer
listenForTradeExecuted()    // When someone buys an NFT
listenForListingCancelled() // When someone cancels listing
listenForOfferCancelled()   // When someone cancels offer
```

### How It's Called

In your **Event Page** (`frontend/app/event/[id]/page.tsx`):

```typescript
// When the page loads, it initializes the marketplace service
useEffect(() => {
  const initMarketplace = async () => {
    const service = MarketplaceService.getInstance();
    await service.initialize(paraClient, account);
    
    // Set up event listeners to watch for marketplace activity
    service.setupEventListeners({
      onOfferCreated: (offer) => {
        // Update UI when new offer comes in
      },
      onTradeExecuted: (trade) => {
        // Update UI when trade happens
      },
      // ... other handlers
    }, tokenId);
  };
  
  initMarketplace();
}, []);
```

### The Viem Library Call

Inside each listener method, you use **viem's `watchContractEvent`**:

```typescript
const unwatch = this.publicClient.watchContractEvent({
  address: this.marketplaceAddress,
  abi: NFT_MARKETPLACE_ABI,
  eventName: 'OfferCreated',
  args: tokenId ? { tokenId: BigInt(tokenId) } : undefined,
  onLogs: (logs) => {
    // Process new events
  },
  onError: (error) => {
    console.error('❌ Error listening:', error);
  }
});
```

**Behind the scenes**, viem:
1. Calls `eth_newFilter` to create a filter
2. Gets back a filter ID
3. Polls `eth_getFilterChanges` every few seconds
4. **This is where your error happens!**

---

## Why You Need This

### The Business Purpose

Your marketplace needs **real-time updates** so users see:

✅ **New offers** appearing instantly  
✅ **Trades** happening live  
✅ **Cancelled listings** removed immediately  
✅ **Price changes** reflected in real-time  

### Without Event Listening

❌ Users would have to **refresh the page** constantly  
❌ They might **miss important offers**  
❌ The UI would feel **slow and outdated**  
❌ **Bad user experience**  

### With Event Listening

✅ **Instant notifications** when something happens  
✅ **Live updates** without page refresh  
✅ **Better UX** - feels responsive and modern  
✅ **Competitive advantage** - users see opportunities first  

---

## The Technical Flow

### Complete Data Flow Diagram

```
┌──────────────────────────────────────────────────────────────┐
│                    SMART CONTRACT                            │
│  (NFTMarketplace.sol on Avalanche Blockchain)                │
│                                                              │
│  function makeOffer(...) {                                   │
│    // ... business logic ...                                 │
│    emit OfferCreated(tokenId, buyer, amount);  ◄─────┐      │
│  }                                                     │      │
└────────────────────────────────────────────────────────┼──────┘
                                                         │
                                                         │ Event emitted
                                                         │
┌────────────────────────────────────────────────────────┼──────┐
│              AVALANCHE RPC NODE                        │      │
│  (api.avax-test.network)                               │      │
│                                                        │      │
│  1. Receives event from blockchain ◄───────────────────┘      │
│  2. Stores in event log                                       │
│  3. Checks active filters                                     │
│  4. Matches event to filter "0x193a64..."                    │
│  5. Queues event for delivery                                 │
└────────────────────────────────────────────────────────┬──────┘
                                                         │
                                                         │ Filter polling
                                                         │
┌────────────────────────────────────────────────────────┼──────┐
│                    VIEM LIBRARY                        │      │
│  (In your browser)                                     │      │
│                                                        │      │
│  setInterval(() => {                                   │      │
│    eth_getFilterChanges("0x193a64...") ────────────────┘      │
│  }, 2000); // Poll every 2 seconds                            │
│                                                               │
│  ✅ Receives: [{ event: "OfferCreated", data: {...} }]       │
│  ❌ OR Error: "filter not found"                             │
└────────────────────────────────────────────────────────┬──────┘
                                                         │
                                                         │ Callback
                                                         │
┌────────────────────────────────────────────────────────┼──────┐
│              MARKETPLACE SERVICE                       │      │
│  (marketplace-service.ts)                              │      │
│                                                        │      │
│  onLogs: (logs) => {                    ◄──────────────┘      │
│    const offer = parseLog(logs[0]);                           │
│    handlers.onOfferCreated(offer); ────────────┐              │
│  }                                              │              │
└─────────────────────────────────────────────────┼──────────────┘
                                                  │
                                                  │ UI Update
                                                  │
┌─────────────────────────────────────────────────┼──────────────┐
│                  EVENT PAGE                     │              │
│  (app/event/[id]/page.tsx)                      │              │
│                                                 │              │
│  onOfferCreated: (offer) => {    ◄──────────────┘              │
│    setOffers(prev => [...prev, offer]);                        │
│    toast.success("New offer received!");                       │
│  }                                                             │
│                                                                │
│  ┌──────────────────────────────────────┐                     │
│  │  💰 New Offer: 5.5 AVAX              │  ◄─── User sees this│
│  │  From: 0xab5f...dafd                 │                     │
│  └──────────────────────────────────────┘                     │
└────────────────────────────────────────────────────────────────┘
```

### Key Technical Terms Explained

| Term | Simple Explanation | Technical Definition |
|------|-------------------|---------------------|
| **RPC** | Remote Procedure Call - talking to blockchain | A protocol for calling functions on a remote server |
| **Filter** | A subscription to specific events | A server-side query that watches for matching events |
| **Filter ID** | Your subscription ticket number | Unique identifier for your filter (hex string) |
| **eth_newFilter** | "Create a subscription" | RPC method to create a new event filter |
| **eth_getFilterChanges** | "Check for new notifications" | RPC method to retrieve new events since last check |
| **Polling** | Checking repeatedly | Periodically calling getFilterChanges |
| **Event Log** | History of what happened | Blockchain record of emitted events |
| **ABI** | Contract's instruction manual | Application Binary Interface - defines contract functions/events |
| **viem** | Library for blockchain interaction | TypeScript library for Ethereum-compatible chains |
| **watchContractEvent** | "Subscribe to events" | Viem function that creates filter and polls automatically |

---

## Summary: What's Happening & Why

### The Problem
Your event page creates filters to listen for marketplace events, but these filters **expire after ~5 minutes** on the RPC node. Your code keeps trying to poll expired filters, causing the "filter not found" errors.

### Why It Matters
Without working event listeners, your users won't see real-time updates for:
- New offers on NFTs
- Completed trades
- Cancelled listings
- Price changes

### The Solution (Coming Next)
You need to implement **filter recreation logic** that:
1. Detects when a filter expires
2. Creates a new filter automatically
3. Resumes listening without errors
4. Cleans up old filters properly

Would you like me to create a spec to fix this issue properly?
