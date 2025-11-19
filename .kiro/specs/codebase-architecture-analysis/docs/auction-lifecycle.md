# Auction Lifecycle Documentation

## Overview

This document provides a comprehensive analysis of the complete auction lifecycle in the Carpe Tempus platform, from creation through bidding, ending, NFT minting, and meeting access. The auction system is implemented across smart contracts (Solidity), blockchain integration services (TypeScript/Viem), and UI components (React/Next.js).

## Table of Contents

1. [Auction Creation Flow](#auction-creation-flow)
2. [Bidding Mechanism and Refund Logic](#bidding-mechanism-and-refund-logic)
3. [Auction Ending and NFT Minting](#auction-ending-and-nft-minting)
4. [Winner Determination and Notification](#winner-determination-and-notification)
5. [Meeting Access Flow](#meeting-access-flow)
6. [State Transitions](#state-transitions)
7. [Error Handling](#error-handling)

---

## 1. Auction Creation Flow

### 1.1 High-Level Flow

```mermaid
sequenceDiagram
    participant Creator
    participant UI
    participant AuthManager
    participant MeetingAuctionService
    participant TransactionService
    participant SmartContract
    participant Backend
    participant IPFS
    
    Creator->>UI: Fill Auction Form
    UI->>UI: Validate Input
    UI->>IPFS: Upload Metadata
    IPFS-->>UI: IPFS Hash
    
    UI->>MeetingAuctionService: createAuction(params)
    MeetingAuctionService->>MeetingAuctionService: Validate Service Initialized
    MeetingAuctionService->>MeetingAuctionService: Encode Function Data (12 params)
    MeetingAuctionService->>TransactionService: signAndSendTransaction()
    TransactionService->>TransactionService: Prepare Transaction
    TransactionService->>SmartContract: createAuction()
    SmartContract->>SmartContract: Validate Parameters
    SmartContract->>SmartContract: Check Twitter ID Limit (3 max)
    SmartContract->>SmartContract: Increment auctionCounter
    SmartContract->>SmartContract: Store Auction Data
    SmartContract->>SmartContract: Increment twitterIdAuctionCount
    SmartContract->>SmartContract: Emit AuctionCreated Event
    SmartContract-->>TransactionService: Transaction Receipt
    TransactionService-->>MeetingAuctionService: Receipt
    MeetingAuctionService-->>UI: Success
    
    UI->>Backend: POST /api/auctions/created
    Backend->>Backend: Store Auction Metadata
    Backend-->>UI: Confirmation
    UI->>Creator: Show Success + Auction ID
```


### 1.2 Frontend Implementation

**Location:** `frontend/app/create-event/page.tsx` → `frontend/components/shared/event-posting-modal.tsx`

**Key Components:**
- Event posting modal auto-opens on page load
- Form collects 12 parameters for auction creation
- Integrates with Para wallet for transaction signing

**Auction Parameters (12 total):**
```typescript
interface CreateAuctionParams {
  host: Address;                    // Creator's wallet address
  twitterId: string;                // Creator's Twitter ID
  duration: bigint;                 // Auction duration in blocks
  reservePrice: string;             // Minimum bid in AVAX
  metadataIPFS: string;             // IPFS hash for metadata
  meetingDuration: bigint;          // Meeting length in minutes
  sellerName: string;               // Creator display name
  eventName: string;                // Event title
  eventDate: number;                // Unix timestamp
  eventStartTime: number;           // Unix timestamp
  eventEndTime: number;             // Unix timestamp
  profilePicture: string;           // Creator profile image URL
}
```

### 1.3 Service Layer Implementation

**Location:** `frontend/lib/contract/meeting-auction-service.ts`

**Method:** `createAuction(params: CreateAuctionParams)`

**Process:**
1. **Validation:**
   - Check service initialization
   - Verify contract and transaction service availability
   - Validate all 12 parameters

2. **Price Conversion:**
   ```typescript
   const reservePriceWei = parseEther(params.reservePrice);
   ```

3. **Function Encoding:**
   ```typescript
   const data = encodeFunctionData({
     abi: MEETING_AUCTION_ABI,
     functionName: 'createAuction',
     args: [/* 12 parameters */]
   });
   ```

4. **Transaction Submission:**
   ```typescript
   const receipt = await this.transactionService.signAndSendTransaction({
     to: config.contractAddress,
     data,
     value: BigInt(0)  // No value sent for creation
   });
   ```


### 1.4 Smart Contract Implementation

**Location:** `contracts/contracts/MeetingAuction.sol`

**Function:** `createAuction()`

**Validation Checks:**
```solidity
require(_host != address(0), "Invalid host address");
require(bytes(_twitterId).length > 0, "Twitter ID cannot be empty");
require(twitterIdAuctionCount[_twitterId] < MAX_AUCTIONS_PER_TWITTER_ID, 
        "Twitter ID auction limit exceeded");
require(_duration > ANTI_SNIPE_BLOCKS, "Duration too short");
require(_reservePrice >= MIN_BID_INCREMENT, "Reserve too low");
```

**State Changes:**
1. Increment `auctionCounter`
2. Calculate `endBlock = block.number + _duration`
3. Store auction in `auctions` mapping
4. Increment `twitterIdAuctionCount[_twitterId]`
5. Emit `AuctionCreated` event

**Auction Limits:**
- `MAX_AUCTIONS_PER_TWITTER_ID = 3` - Each Twitter ID can have max 3 active auctions
- `MIN_BID_INCREMENT = 0.01 ether` - Minimum reserve price
- `ANTI_SNIPE_BLOCKS = 50` - Minimum duration (~10 minutes on Avalanche)

### 1.5 Backend Integration

**Endpoint:** `POST /api/auctions/created`

**Purpose:**
- Store auction metadata in database
- Link auction to creator's user account
- Enable fast querying without blockchain calls

**Data Stored:**
- Auction ID (from blockchain)
- Transaction hash
- Creator wallet address
- Metadata IPFS hash
- Creation timestamp

---

## 2. Bidding Mechanism and Refund Logic

### 2.1 Bidding Flow

```mermaid
sequenceDiagram
    participant Bidder
    participant UI
    participant MeetingAuctionService
    participant SmartContract
    participant PreviousBidder
    
    Bidder->>UI: Enter Bid Amount
    UI->>UI: Validate Bid > Current Highest
    UI->>MeetingAuctionService: placeBid(auctionId, amount)
    MeetingAuctionService->>MeetingAuctionService: Convert AVAX to Wei
    MeetingAuctionService->>MeetingAuctionService: Encode Function Data
    MeetingAuctionService->>SmartContract: placeBid(auctionId) + value
    
    SmartContract->>SmartContract: Validate Auction Active
    SmartContract->>SmartContract: Check Bid Amount
    SmartContract->>SmartContract: Anti-Snipe Check
    
    alt Within Anti-Snipe Window
        SmartContract->>SmartContract: Extend endBlock by 25 blocks
    end
    
    SmartContract->>SmartContract: Add Previous Bid to pendingReturns
    SmartContract->>SmartContract: Update highestBid & highestBidder
    SmartContract->>SmartContract: Update Bidder Statistics
    SmartContract->>SmartContract: Record Bid Transaction
    SmartContract->>SmartContract: Mark Previous Bid as Outbid
    SmartContract->>SmartContract: Update User Bid Summary
    SmartContract->>SmartContract: Emit BidPlaced Event
    SmartContract->>SmartContract: Emit BidOutbid Event
    
    SmartContract-->>MeetingAuctionService: Receipt
    MeetingAuctionService-->>UI: Success
    UI->>Bidder: Show Success Message
```


### 2.2 Frontend Bidding Component

**Location:** `frontend/app/event/[id]/page.tsx`

**Component:** `BiddingComponent`

**Features:**
- Real-time bid validation
- Current bid display
- Reserve price indication
- Transaction status handling (idle, loading, success, error)

**Validation:**
```typescript
const bidValue = parseFloat(bidAmount);
const currentBidValue = parseFloat(currentBid);

if (bidValue <= currentBidValue) {
  toast.error(`Bid must be higher than current bid (${currentBid} AVAX)`);
  return;
}
```

**Transaction Submission:**
```typescript
const tx = await contractService.placeBid(BigInt(auctionId), bidAmount);
```

### 2.3 Service Layer Bidding

**Location:** `frontend/lib/contract/meeting-auction-service.ts`

**Method:** `placeBid(auctionId: bigint, bidAmount: string | bigint)`

**Process:**
1. **Amount Validation:**
   ```typescript
   if (typeof bidAmount === 'string') {
     const amount = parseFloat(bidAmount);
     if (isNaN(amount) || amount <= 0) {
       throw new Error('Invalid bid amount');
     }
   }
   ```

2. **Wei Conversion:**
   ```typescript
   const bidAmountWei = typeof bidAmount === 'string' 
     ? parseEther(bidAmount) 
     : bidAmount;
   ```

3. **Transaction with Value:**
   ```typescript
   const receipt = await this.transactionService.signAndSendTransaction({
     to: config.contractAddress,
     data,
     value: bidAmountWei  // AVAX sent with transaction
   });
   ```

### 2.4 Smart Contract Bidding Logic

**Function:** `placeBid(uint256 _auctionId)`

**Validation:**
```solidity
require(auction.id != 0, "Auction does not exist");
require(!auction.ended, "Auction already ended");
require(msg.sender != auction.host, "Host cannot bid");
require(msg.value >= auction.highestBid + MIN_BID_INCREMENT, "Bid too low");
require(msg.value >= auction.reservePrice, "Below reserve price");
```

**Anti-Sniping Protection:**
```solidity
if (auction.endBlock - block.number < ANTI_SNIPE_BLOCKS) {
    newEndBlock = auction.endBlock + EXTENSION_BLOCKS;
    auction.endBlock = newEndBlock;
}
```
- If bid placed within last 50 blocks (~10 min), extend by 25 blocks (~5 min)
- Prevents last-second sniping

**Refund Mechanism:**
```solidity
if (previousHighestBidder != address(0)) {
    pendingReturns[_auctionId][previousHighestBidder] += previousHighestBid;
}
```
- Previous highest bidder's funds moved to `pendingReturns`
- Automatic refund processing on auction end
- Manual withdrawal available via `withdrawBid()`


### 2.5 Bid Tracking and History

**Data Structures:**

```solidity
struct BidTransaction {
    address bidder;
    uint256 amount;
    uint256 timestamp;
    uint256 blockNumber;
    bytes32 blockHash;
    bool isOutbid;
}

struct UserBidSummary {
    uint256 auctionId;
    uint256 highestBidAmount;
    uint256 totalBidsPlaced;
    uint256 firstBidTime;
    uint256 lastBidTime;
    bool isWinning;
    bool hasWon;
}
```

**Tracking Mappings:**
```solidity
mapping(uint256 => BidTransaction[]) public auctionBidHistory;
mapping(uint256 => uint256) public auctionBidCount;
mapping(address => uint256[]) public userBidAuctions;
mapping(uint256 => mapping(address => UserBidSummary)) public userAuctionBids;
```

**Bid Recording:**
```solidity
BidTransaction memory newBid = BidTransaction({
    bidder: msg.sender,
    amount: msg.value,
    timestamp: block.timestamp,
    blockNumber: block.number,
    blockHash: blockhash(block.number - 1),
    isOutbid: false
});

auctionBidHistory[_auctionId].push(newBid);
auctionBidCount[_auctionId]++;
```

### 2.6 Refund Logic

**Automatic Refunds:**

The contract implements automatic refund processing when auctions end:

```solidity
function _processAutomaticRefunds(uint256 _auctionId, address _winner) internal {
    BidTransaction[] storage bidHistory = auctionBidHistory[_auctionId];
    uint256 maxRefundsPerTx = 50;  // Gas limit protection
    uint256 refundsProcessed = 0;
    
    for (uint256 i = 0; i < bidHistory.length && refundsProcessed < maxRefundsPerTx; i++) {
        address bidder = bidHistory[i].bidder;
        
        // Skip winner to avoid double refund
        if (_winner != address(0) && bidder == _winner) continue;
        
        uint256 refundAmount = pendingReturns[_auctionId][bidder];
        
        if (refundAmount > 0) {
            pendingReturns[_auctionId][bidder] = 0;
            
            (bool success, ) = bidder.call{value: refundAmount}("");
            if (success) {
                emit RefundProcessed(_auctionId, bidder, refundAmount);
            } else {
                pendingReturns[_auctionId][bidder] = refundAmount;
                emit RefundFailed(_auctionId, bidder, refundAmount);
            }
        }
    }
}
```

**Manual Withdrawal:**

Bidders can manually withdraw pending returns:

```solidity
function withdrawBid(uint256 _auctionId) external nonReentrant {
    uint256 amount = pendingReturns[_auctionId][msg.sender];
    require(amount > 0, "No funds to withdraw");
    
    pendingReturns[_auctionId][msg.sender] = 0;
    
    (bool success, ) = msg.sender.call{value: amount}("");
    require(success, "Withdrawal failed");
    
    emit FundsWithdrawn(_auctionId, msg.sender, amount);
}
```

**Bulk Withdrawal:**

```solidity
function withdrawAllPendingReturns() external nonReentrant {
    uint256[] memory userAuctions = userBidAuctions[msg.sender];
    uint256 totalAmount = 0;
    
    // Calculate total
    for (uint256 i = 0; i < userAuctions.length; i++) {
        totalAmount += pendingReturns[userAuctions[i]][msg.sender];
    }
    
    require(totalAmount > 0, "No funds to withdraw");
    
    // Clear and transfer
    for (uint256 i = 0; i < userAuctions.length; i++) {
        if (pendingReturns[userAuctions[i]][msg.sender] > 0) {
            pendingReturns[userAuctions[i]][msg.sender] = 0;
        }
    }
    
    (bool success, ) = msg.sender.call{value: totalAmount}("");
    require(success, "Withdrawal failed");
}
```


---

## 3. Auction Ending and NFT Minting

### 3.1 Auction Ending Flow

```mermaid
sequenceDiagram
    participant User
    participant SmartContract
    participant Winner
    participant Host
    participant Platform
    participant OutbidBidders
    
    User->>SmartContract: endAuction(auctionId)
    SmartContract->>SmartContract: Validate Auction Exists
    SmartContract->>SmartContract: Check endBlock Reached
    SmartContract->>SmartContract: Check Not Already Ended
    
    SmartContract->>SmartContract: Mark auction.ended = true
    SmartContract->>SmartContract: Decrement twitterIdAuctionCount
    SmartContract->>SmartContract: Reset All Bidders' Winning Status
    
    alt Has Winner
        SmartContract->>SmartContract: Calculate Platform Fee (2.5%)
        SmartContract->>SmartContract: Calculate Host Amount
        SmartContract->>Platform: Transfer Platform Fee
        SmartContract->>Host: Transfer Host Amount
        SmartContract->>SmartContract: Process Automatic Refunds
        SmartContract->>OutbidBidders: Refund Pending Returns
        SmartContract->>SmartContract: Increment nftCounter
        SmartContract->>SmartContract: Mint NFT to Winner
        SmartContract->>SmartContract: Store NFT Metadata
        SmartContract->>SmartContract: Mark Winner as hasWon
    else No Winner
        SmartContract->>SmartContract: Process Automatic Refunds
        SmartContract->>OutbidBidders: Refund All Bidders
    end
    
    SmartContract->>SmartContract: Emit AuctionEnded Event
    SmartContract-->>User: Success
```

### 3.2 Ending Triggers

**Manual Ending:**
```solidity
function endAuction(uint256 _auctionId) external nonReentrant {
    Auction storage auction = auctions[_auctionId];
    
    require(auction.id != 0, "Auction does not exist");
    require(block.number >= auction.endBlock, "Auction still active");
    require(!auction.ended, "Auction already ended");
    
    _endAuctionInternal(_auctionId);
}
```

**Automatic Ending:**
```solidity
function checkAndEndExpiredAuctions(uint256[] memory _auctionIds) external {
    for (uint256 i = 0; i < _auctionIds.length; i++) {
        uint256 auctionId = _auctionIds[i];
        Auction storage auction = auctions[auctionId];
        
        if (auction.id != 0 && !auction.ended && block.number >= auction.endBlock) {
            _endAuctionInternal(auctionId);
        }
    }
}
```

**Auto-End on Late Bid:**
```solidity
// In placeBid function
if (block.number >= auction.endBlock) {
    _endAuctionInternal(_auctionId);
    // Refund the bidder
    if (msg.value > 0) {
        (bool success, ) = msg.sender.call{value: msg.value}("");
        if (!success) {
            pendingReturns[_auctionId][msg.sender] += msg.value;
        }
    }
    return;
}
```


### 3.3 Fund Distribution

**Platform Fee Calculation:**
```solidity
uint256 platformFee = 250; // 2.5% in basis points
uint256 platformAmount = (auction.highestBid * platformFee) / 10000;
uint256 hostAmount = auction.highestBid - platformAmount;
```

**Transfer Logic:**
```solidity
// Transfer to platform (owner)
(bool platformSuccess, ) = payable(owner()).call{value: platformAmount}("");
require(platformSuccess, "Platform transfer failed");

// Transfer to host
(bool hostSuccess, ) = auction.host.call{value: hostAmount}("");
require(hostSuccess, "Host transfer failed");
```

**Example:**
- Winning bid: 1.0 AVAX
- Platform fee: 0.025 AVAX (2.5%)
- Host receives: 0.975 AVAX (97.5%)

### 3.4 NFT Minting Process

**NFT Structure:**
```solidity
struct NFTMetadata {
    uint256 auctionId;
    address host;
    string hostTwitterId;
    string meetingMetadataIPFS;
    uint256 meetingDuration;
    uint256 mintTimestamp;
}
```

**Minting Logic:**
```solidity
// Mint NFT for winner as meeting access pass
nftTokenId = ++nftCounter;
auction.nftTokenId = nftTokenId;
_safeMint(auction.highestBidder, nftTokenId);

// Store NFT metadata
nftMetadata[nftTokenId] = NFTMetadata({
    auctionId: _auctionId,
    host: auction.host,
    hostTwitterId: auction.hostTwitterId,
    meetingMetadataIPFS: auction.meetingMetadataIPFS,
    meetingDuration: auction.duration,
    mintTimestamp: block.timestamp
});
```

**NFT Properties:**
- **Standard:** ERC-721 (Non-Fungible Token)
- **Name:** "MeetingPass"
- **Symbol:** "MEET"
- **Purpose:** Proof of meeting access rights
- **Transferable:** Yes (until burned for meeting)
- **Burnable:** Yes (required for meeting access)

**Token URI:**
```solidity
function tokenURI(uint256 tokenId) public view override returns (string memory) {
    require(_exists(tokenId), "Token does not exist");
    
    NFTMetadata memory metadata = nftMetadata[tokenId];
    
    return string(abi.encodePacked(
        "ipfs://",
        metadata.meetingMetadataIPFS
    ));
}
```

### 3.5 Winner Status Tracking

**Reset All Bidders:**
```solidity
function _resetAllBiddersWinningStatus(uint256 _auctionId) internal {
    BidTransaction[] storage bidHistory = auctionBidHistory[_auctionId];
    
    for (uint256 i = 0; i < bidHistory.length; i++) {
        address bidder = bidHistory[i].bidder;
        if (bidder != address(0)) {
            userAuctionBids[_auctionId][bidder].isWinning = false;
        }
    }
}
```

**Mark Winner:**
```solidity
// Only mark the actual winner as having won
userAuctionBids[_auctionId][auction.highestBidder].hasWon = true;
userAuctionBids[_auctionId][auction.highestBidder].isWinning = true;
```

**Frontend Winner Check:**

Location: `frontend/app/event/[id]/page.tsx`

```typescript
useEffect(() => {
  const checkWinnerWithNFT = async () => {
    if (!auctionData || !account.embedded?.wallets?.[0]?.address || !contractService) {
      setIsWinnerWithNFT(false);
      return;
    }

    // Check if auction has ended
    if (!auctionData.isEnded) {
      setIsWinnerWithNFT(false);
      return;
    }

    // Check if current user is the winner
    const currentUserAddress = account.embedded.wallets[0].address.toLowerCase();
    const winnerAddress = auctionData.highestBidder.toLowerCase();
    
    if (currentUserAddress !== winnerAddress) {
      setIsWinnerWithNFT(false);
      return;
    }

    // Verify NFT ownership
    const nftOwner = await contractService.ownerOf(BigInt(auctionData.nftTokenId));
    
    if (nftOwner.toLowerCase() === currentUserAddress) {
      setIsWinnerWithNFT(true);
    }
  };

  checkWinnerWithNFT();
}, [auctionData, account.embedded?.wallets, contractService]);
```


---

## 4. Winner Determination and Notification

### 4.1 Winner Determination Logic

**Smart Contract Level:**

The winner is determined automatically when the auction ends:

```solidity
function _endAuctionInternal(uint256 _auctionId) internal {
    Auction storage auction = auctions[_auctionId];
    
    require(!auction.ended, "Auction already ended");
    
    auction.ended = true;
    uint256 nftTokenId = 0;
    
    // Decrement Twitter ID auction count
    twitterIdAuctionCount[auction.hostTwitterId]--;
    
    // Reset ALL bidders' winning status first
    _resetAllBiddersWinningStatus(_auctionId);
    
    // Transfer funds and mint NFT if there was a winner
    if (auction.highestBidder != address(0)) {
        // ... fund distribution ...
        // ... NFT minting ...
        
        // Mark winner
        userAuctionBids[_auctionId][auction.highestBidder].hasWon = true;
        userAuctionBids[_auctionId][auction.highestBidder].isWinning = true;
    }
    
    emit AuctionEnded(
        _auctionId,
        auction.highestBidder,
        auction.host,
        auction.highestBid,
        nftTokenId
    );
}
```

**Winner Criteria:**
1. Auction must have ended (`block.number >= endBlock`)
2. Must have at least one bid (`highestBidder != address(0)`)
3. Highest bid must meet or exceed reserve price
4. Winner is the address in `auction.highestBidder` at auction end

### 4.2 Bid Status Determination

**Status Function:**
```solidity
function _determineBidStatus(Auction memory auction, UserBidSummary memory userBid) 
    internal 
    pure 
    returns (string memory) 
{
    // Check if user has bid on this auction
    if (userBid.auctionId == 0) {
        return "No Bid";
    }
    
    // Check if auction has ended
    bool auctionEnded = auction.ended;
    
    if (!auctionEnded) {
        // Auction still active
        if (userBid.isWinning) {
            return "Winning";
        } else {
            return "Outbid";
        }
    }
    
    // Auction has ended
    if (userBid.hasWon) {
        return "Won auction";
    } else {
        return "Lost Auction";
    }
}
```

**Possible Statuses:**
- `"No Bid"` - User hasn't bid on this auction
- `"Winning"` - User has highest bid (auction active)
- `"Outbid"` - User was outbid (auction active)
- `"Won auction"` - User won (auction ended)
- `"Lost Auction"` - User lost (auction ended)

### 4.3 Dashboard Integration

**Host Dashboard:**

Location: `frontend/app/dashboard/page.tsx`

```typescript
const hostDashboard = await contractService.getHostDashboardCategorized(walletAddress);

// Categories:
// - upcomingEvents: Ended auctions with winners (meetings scheduled)
// - eventsInAuction: Active auctions
// - pastEvents: Completed meetings
```

**User Dashboard:**

```typescript
const userDashboard = await contractService.getUserDashboardCategorized(walletAddress);

// Categories:
// - myBids: Active bids on ongoing auctions
// - myBidAuctions: Auction details for active bids
// - pastEvents: Won auctions
// - pastEventAuctions: Auction details for won auctions
```

**Smart Contract Dashboard Functions:**

```solidity
function getHostDashboardCategorized(address _host) 
    external 
    view 
    returns (
        Auction[] memory upcomingEvents,
        Auction[] memory eventsInAuction,
        Auction[] memory pastEvents
    );

function getUserDashboardCategorized(address _user) 
    external 
    view 
    returns (
        UserBidSummary[] memory myBids,
        Auction[] memory myBidAuctions,
        UserBidSummary[] memory pastEvents,
        Auction[] memory pastEventAuctions
    );
```


### 4.4 Event Notifications

**Blockchain Events:**

```solidity
event AuctionEnded(
    uint256 indexed auctionId,
    address indexed winner,
    address indexed host,
    uint256 winningBid,
    uint256 nftTokenId
);

event BidOutbid(
    uint256 indexed auctionId,
    address indexed outbidBidder,
    uint256 outbidAmount,
    address indexed newHighestBidder,
    uint256 newHighestBid
);

event RefundProcessed(
    uint256 indexed auctionId, 
    address indexed bidder, 
    uint256 amount
);
```

**Frontend Toast Notifications:**

Location: `frontend/hooks/useViemAuction.ts`

```typescript
// Bid placed successfully
toast.success('Bid placed successfully!');

// Auction ended
toast.success('Auction ended successfully!');

// Errors
toast.error('Failed to place bid');
toast.error('Transaction failed: ' + error.message);
```

**Backend Notification System:**

The backend can listen to blockchain events and send notifications:

```typescript
// Pseudo-code for event listening
contract.on('AuctionEnded', async (auctionId, winner, host, winningBid, nftTokenId) => {
  // Send email to winner
  await sendEmail(winner, {
    subject: 'Congratulations! You won the auction',
    body: `You won auction #${auctionId} with a bid of ${winningBid} AVAX`
  });
  
  // Send email to host
  await sendEmail(host, {
    subject: 'Your auction has ended',
    body: `Auction #${auctionId} ended with winning bid of ${winningBid} AVAX`
  });
  
  // Update database
  await updateAuctionStatus(auctionId, 'ended', winner);
});
```

---

## 5. Meeting Access Flow

### 5.1 NFT Burn for Meeting Access

```mermaid
sequenceDiagram
    participant Winner
    participant UI
    participant NFTBurnModal
    participant MeetingAuctionService
    participant SmartContract
    participant Backend
    participant Jitsi
    
    Winner->>UI: Click "Access Meeting"
    UI->>MeetingAuctionService: Check NFT Ownership
    MeetingAuctionService->>SmartContract: ownerOf(tokenId)
    SmartContract-->>MeetingAuctionService: Owner Address
    
    alt Winner Owns NFT
        UI->>NFTBurnModal: Show Burn Confirmation
        Winner->>NFTBurnModal: Confirm Burn
        NFTBurnModal->>MeetingAuctionService: burnNFTForMeeting(tokenId)
        MeetingAuctionService->>SmartContract: burnNFTForMeeting(tokenId)
        
        SmartContract->>SmartContract: Validate Token Exists
        SmartContract->>SmartContract: Validate Ownership
        SmartContract->>SmartContract: Check Not Already Used
        SmartContract->>SmartContract: Verify Auction Ended
        SmartContract->>SmartContract: Verify Meeting Scheduled
        SmartContract->>SmartContract: Mark nftUsedForMeeting[tokenId] = true
        SmartContract->>SmartContract: Burn NFT (_burn)
        SmartContract->>SmartContract: Emit NFTBurnedForMeeting Event
        SmartContract-->>MeetingAuctionService: auctionId
        
        MeetingAuctionService-->>NFTBurnModal: Success
        NFTBurnModal->>Backend: POST /api/meetings/burn-nft-access
        Backend->>Backend: Verify Burn Transaction
        Backend->>Jitsi: Create Meeting Room
        Jitsi-->>Backend: Meeting URL
        Backend->>Backend: Store Meeting Data
        Backend-->>NFTBurnModal: Meeting URL
        
        NFTBurnModal->>Winner: Display Meeting Link
    else Winner Does Not Own NFT
        UI->>Winner: Show Error - NFT Not Owned
    end
```


### 5.2 NFT Burn Implementation

**Smart Contract:**

```solidity
function burnNFTForMeeting(uint256 _tokenId) 
    external 
    nonReentrant 
    returns (uint256 auctionId) 
{
    require(_exists(_tokenId), "Token does not exist");
    require(ownerOf(_tokenId) == msg.sender, "Not token owner");
    require(!nftUsedForMeeting[_tokenId], "NFT already used for meeting");
    
    // Get auction ID from NFT metadata
    NFTMetadata memory metadata = nftMetadata[_tokenId];
    auctionId = metadata.auctionId;
    
    // Verify auction is ended and meeting is scheduled
    Auction memory auction = auctions[auctionId];
    require(auction.ended, "Auction not ended");
    require(auction.meetingScheduled, "Meeting not scheduled");
    
    // Mark as used and burn
    nftUsedForMeeting[_tokenId] = true;
    _burn(_tokenId);
    
    emit NFTBurnedForMeeting(_tokenId, auctionId, msg.sender);
    
    return auctionId;
}
```

**Service Layer:**

Location: `frontend/lib/contract/meeting-auction-service.ts`

```typescript
async burnNFTForMeeting(tokenId: bigint): Promise<TransactionReceipt> {
  if (!this.transactionService) {
    throw new Error('Transaction service not initialized');
  }

  try {
    const data = encodeFunctionData({
      abi: MEETING_AUCTION_ABI,
      functionName: 'burnNFTForMeeting',
      args: [tokenId]
    });

    const config = getNetworkConfig(this.network);
    const receipt = await this.transactionService.signAndSendTransaction({
      to: config.contractAddress,
      data,
      value: BigInt(0)
    });

    return receipt;
  } catch (error) {
    console.error('❌ Failed to burn NFT:', error);
    throw error;
  }
}
```

**Frontend Component:**

Location: `frontend/components/modals/NFTBurnModal.tsx`

```typescript
const handleBurnNFT = async () => {
  try {
    setIsBurning(true);
    
    // Burn NFT on blockchain
    const tx = await contractService.burnNFTForMeeting(BigInt(nft.tokenId));
    
    // Request meeting access from backend
    const response = await fetch('/api/meetings/burn-nft-access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tokenId: nft.tokenId,
        auctionId: nft.auctionId,
        transactionHash: tx.transactionHash
      })
    });
    
    const data = await response.json();
    
    if (data.meetingUrl) {
      setMeetingUrl(data.meetingUrl);
      toast.success('NFT burned! Meeting access granted');
    }
  } catch (error) {
    toast.error('Failed to burn NFT');
  } finally {
    setIsBurning(false);
  }
};
```

### 5.3 Meeting Scheduling

**Smart Contract:**

```solidity
function scheduleMeeting(
    uint256 _auctionId,
    string memory _meetingAccessHash
) external {
    Auction storage auction = auctions[_auctionId];
    require(auction.id != 0, "Auction does not exist");
    require(auction.host == msg.sender || msg.sender == owner(), 
            "Only host or owner can schedule meeting");
    require(auction.ended, "Auction not ended");
    require(!auction.meetingScheduled, "Meeting already scheduled");
    
    auction.meetingScheduled = true;
    
    emit MeetingScheduled(_auctionId, _meetingAccessHash);
}
```

**Backend Integration:**

```typescript
// After auction ends, backend schedules meeting
async function scheduleAuctionMeeting(auctionId: number) {
  // Generate Jitsi meeting room
  const meetingUrl = await createJitsiRoom({
    roomName: `auction-${auctionId}`,
    hostAddress: auction.host,
    winnerAddress: auction.winner
  });
  
  // Generate access hash
  const accessHash = generateAccessHash(meetingUrl);
  
  // Call smart contract
  await contract.scheduleMeeting(auctionId, accessHash);
  
  // Store in database
  await db.meetings.create({
    auctionId,
    meetingUrl,
    accessHash,
    scheduledAt: new Date()
  });
}
```


### 5.4 Access Control

**Smart Contract Verification:**

```solidity
function canAccessMeeting(uint256 _auctionId, address _user) 
    external 
    view 
    returns (bool) 
{
    Auction memory auction = auctions[_auctionId];
    require(auction.ended, "Auction not ended");
    require(auction.meetingScheduled, "Meeting not scheduled");
    
    // Host can always access
    if (auction.host == _user) {
        return true;
    }
    
    // For participants: Check if they have a valid NFT they can burn
    if (auction.nftTokenId > 0 && _exists(auction.nftTokenId)) {
        return (ownerOf(auction.nftTokenId) == _user && 
               !nftUsedForMeeting[auction.nftTokenId]);
    }
    
    return false;
}

function canBurnForMeeting(uint256 _tokenId, address _user) 
    external 
    view 
    returns (bool) 
{
    if (!_exists(_tokenId)) return false;
    if (ownerOf(_tokenId) != _user) return false;
    if (nftUsedForMeeting[_tokenId]) return false;
    
    NFTMetadata memory metadata = nftMetadata[_tokenId];
    Auction memory auction = auctions[metadata.auctionId];
    
    return auction.ended && auction.meetingScheduled;
}
```

**Backend Access Verification:**

```typescript
// API endpoint: POST /api/meetings/access-winner-meeting
async function verifyMeetingAccess(req, res) {
  const { auctionId, userAddress } = req.body;
  
  // Verify on blockchain
  const canAccess = await contract.canAccessMeeting(auctionId, userAddress);
  
  if (!canAccess) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  // Get meeting URL from database
  const meeting = await db.meetings.findOne({ auctionId });
  
  return res.json({
    meetingUrl: meeting.meetingUrl,
    hostAddress: meeting.hostAddress,
    scheduledAt: meeting.scheduledAt
  });
}
```

### 5.5 Meeting Room Integration

**Jitsi Integration:**

Location: `frontend/components/meeting/MeetingRoom.tsx`

```typescript
const MeetingRoom = ({ roomId, userAddress, isHost }) => {
  useEffect(() => {
    const domain = 'meet.jit.si';
    const options = {
      roomName: roomId,
      width: '100%',
      height: '100%',
      parentNode: document.querySelector('#jitsi-container'),
      userInfo: {
        displayName: isHost ? 'Host' : 'Participant',
        email: userAddress
      },
      configOverwrite: {
        startWithAudioMuted: true,
        startWithVideoMuted: false,
        enableWelcomePage: false
      },
      interfaceConfigOverwrite: {
        TOOLBAR_BUTTONS: [
          'microphone', 'camera', 'closedcaptions', 'desktop',
          'fullscreen', 'fodeviceselection', 'hangup', 'chat',
          'recording', 'livestreaming', 'etherpad', 'settings',
          'raisehand', 'videoquality', 'filmstrip', 'stats',
          'shortcuts', 'tileview', 'download', 'help', 'mute-everyone'
        ]
      }
    };
    
    const api = new JitsiMeetExternalAPI(domain, options);
    
    return () => api.dispose();
  }, [roomId]);
  
  return <div id="jitsi-container" style={{ height: '100vh' }} />;
};
```

---

## 6. State Transitions

### 6.1 Auction State Machine

```mermaid
stateDiagram-v2
    [*] --> Created: createAuction()
    Created --> Active: First bid placed
    Created --> Cancelled: cancelAuction()
    Active --> Active: Additional bids
    Active --> Extended: Bid in anti-snipe window
    Extended --> Extended: More bids in window
    Active --> Ended: endBlock reached
    Extended --> Ended: endBlock reached
    Ended --> Scheduled: scheduleMeeting()
    Scheduled --> Completed: burnNFTForMeeting()
    Cancelled --> [*]
    Completed --> [*]
```

### 6.2 State Properties

**Created State:**
```solidity
{
  ended: false,
  meetingScheduled: false,
  highestBid: 0,
  highestBidder: address(0),
  nftTokenId: 0
}
```

**Active State:**
```solidity
{
  ended: false,
  meetingScheduled: false,
  highestBid: > 0,
  highestBidder: != address(0),
  nftTokenId: 0,
  block.number < endBlock
}
```

**Ended State:**
```solidity
{
  ended: true,
  meetingScheduled: false,
  highestBid: final amount,
  highestBidder: winner address,
  nftTokenId: > 0 (if winner exists),
  block.number >= endBlock
}
```

**Scheduled State:**
```solidity
{
  ended: true,
  meetingScheduled: true,
  nftTokenId: > 0,
  nftUsedForMeeting[nftTokenId]: false
}
```

**Completed State:**
```solidity
{
  ended: true,
  meetingScheduled: true,
  nftTokenId: > 0,
  nftUsedForMeeting[nftTokenId]: true
}
```


### 6.3 User State Transitions

**Bidder States:**

```mermaid
stateDiagram-v2
    [*] --> NoBid: Initial state
    NoBid --> Winning: Place first/highest bid
    Winning --> Outbid: Someone bids higher
    Outbid --> Winning: Bid higher again
    Winning --> Won: Auction ends (highest bidder)
    Outbid --> Lost: Auction ends (not highest)
    Won --> MeetingAccess: Burn NFT
    Lost --> [*]: Refund received
    MeetingAccess --> [*]: Meeting completed
```

**Status Tracking:**
```typescript
interface UserBidSummary {
  auctionId: uint256;
  highestBidAmount: uint256;
  totalBidsPlaced: uint256;
  firstBidTime: uint256;
  lastBidTime: uint256;
  isWinning: boolean;      // Currently highest bidder
  hasWon: boolean;         // Won after auction ended
}
```

---

## 7. Error Handling

### 7.1 Smart Contract Errors

**Auction Creation Errors:**
```solidity
require(_host != address(0), "Invalid host address");
require(bytes(_twitterId).length > 0, "Twitter ID cannot be empty");
require(twitterIdAuctionCount[_twitterId] < MAX_AUCTIONS_PER_TWITTER_ID, 
        "Twitter ID auction limit exceeded");
require(_duration > ANTI_SNIPE_BLOCKS, "Duration too short");
require(_reservePrice >= MIN_BID_INCREMENT, "Reserve too low");
```

**Bidding Errors:**
```solidity
require(auction.id != 0, "Auction does not exist");
require(!auction.ended, "Auction already ended");
require(msg.sender != auction.host, "Host cannot bid");
require(msg.value >= auction.highestBid + MIN_BID_INCREMENT, "Bid too low");
require(msg.value >= auction.reservePrice, "Below reserve price");
```

**NFT Burn Errors:**
```solidity
require(_exists(_tokenId), "Token does not exist");
require(ownerOf(_tokenId) == msg.sender, "Not token owner");
require(!nftUsedForMeeting[_tokenId], "NFT already used for meeting");
require(auction.ended, "Auction not ended");
require(auction.meetingScheduled, "Meeting not scheduled");
```

### 7.2 Frontend Error Handling

**Location:** `frontend/app/event/[id]/page.tsx`

```typescript
try {
  const tx = await contractService.placeBid(BigInt(auctionId), bidAmount);
  setStatus("success");
} catch (error: any) {
  setStatus("error");
  
  if (error.message.includes('Para Wallet Transaction Methods Not Available')) {
    toast.error('Para Wallet Transaction API Not Available');
  } else if (error.message.includes('Auction ended')) {
    toast.error('Auction has already ended. Please refresh the page.');
    onRefresh();
  } else if (error.message.includes('insufficient funds')) {
    toast.error('Insufficient funds for bid');
  } else if (error.message.includes('user rejected')) {
    toast.error('Transaction was cancelled');
  } else {
    toast.error(error.message || 'Failed to place bid');
  }
}
```

### 7.3 Service Layer Error Handling

**Location:** `frontend/lib/contract/meeting-auction-service.ts`

```typescript
async createAuction(params: CreateAuctionParams): Promise<TransactionReceipt> {
  if (!this.contract || !this.transactionService) {
    throw ErrorFactory.create(
      'CONFIGURATION',
      'Service not properly initialized',
      { operation: 'createAuction' }
    );
  }

  try {
    // ... auction creation logic ...
    return receipt;
  } catch (error) {
    console.error('❌ Failed to create auction:', error);
    throw error; // Re-throw to preserve error type
  }
}
```

**Custom Error Types:**

Location: `frontend/lib/contract/errors.ts`

```typescript
export class ParaWalletError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParaWalletError';
  }
}

export class ViemAuctionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ViemAuctionError';
  }
}

export class TransactionError extends Error {
  constructor(message: string, public transactionHash?: string) {
    super(message);
    this.name = 'TransactionError';
  }
}
```

### 7.4 Refund Failure Handling

**Automatic Refund with Fallback:**

```solidity
function _processAutomaticRefunds(uint256 _auctionId, address _winner) internal {
    // ... loop through bidders ...
    
    if (refundAmount > 0) {
        pendingReturns[_auctionId][bidder] = 0;
        
        (bool success, ) = bidder.call{value: refundAmount}("");
        if (success) {
            emit RefundProcessed(_auctionId, bidder, refundAmount);
        } else {
            // If refund fails, restore the pending returns
            pendingReturns[_auctionId][bidder] = refundAmount;
            emit RefundFailed(_auctionId, bidder, refundAmount);
        }
    }
}
```

**Manual Withdrawal Option:**

Users can always manually withdraw failed refunds:

```solidity
function withdrawBid(uint256 _auctionId) external nonReentrant {
    uint256 amount = pendingReturns[_auctionId][msg.sender];
    require(amount > 0, "No funds to withdraw");
    
    pendingReturns[_auctionId][msg.sender] = 0;
    
    (bool success, ) = msg.sender.call{value: amount}("");
    require(success, "Withdrawal failed");
    
    emit FundsWithdrawn(_auctionId, msg.sender, amount);
}
```

---

## Summary

The auction lifecycle in Carpe Tempus is a comprehensive system that handles:

1. **Creation:** Multi-parameter auction setup with Twitter ID limits and validation
2. **Bidding:** Anti-sniping protection, automatic refunds, and detailed bid tracking
3. **Ending:** Automatic fund distribution, NFT minting, and winner determination
4. **Access:** NFT burn mechanism for meeting access with Jitsi integration

**Key Features:**
- ERC-721 NFTs as meeting access passes
- 2.5% platform fee on winning bids
- Maximum 3 active auctions per Twitter ID
- Anti-sniping with 50-block window and 25-block extensions
- Automatic refund processing with manual withdrawal fallback
- Comprehensive bid history and status tracking
- Multi-layer error handling across smart contract, service, and UI layers

**Technology Stack:**
- Smart Contracts: Solidity 0.8.19 with OpenZeppelin
- Blockchain: Avalanche (Fuji testnet / Mainnet)
- Frontend: Next.js 15 + React 19 + TypeScript
- Blockchain Integration: Viem 2.36.0
- Wallet: Para SDK 2.0.0-alpha.53
- Meeting: Jitsi video conferencing

This architecture ensures a secure, transparent, and user-friendly auction experience for trading time on the blockchain.
