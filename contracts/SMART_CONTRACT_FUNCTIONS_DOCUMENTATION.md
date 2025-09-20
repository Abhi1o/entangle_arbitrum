# Smart Contract Functions Documentation

## 📋 **Contract Overview**
- **Contract Name**: MeetingPass
- **Symbol**: MEET
- **Network**: Fuji Testnet (Avalanche)
- **Address**: `0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC`
- **Platform Fee**: 250 basis points (2.5%)
- **Max Auctions per Twitter ID**: 3

---

## 🏗️ **AUCTION MANAGEMENT FUNCTIONS**

### 1. `createAuction`
**Purpose**: Creates a new auction for a meeting
**Type**: Function (payable)
**Parameters**:
- `address _host` - Address of the auction host
- `string _twitterId` - Twitter ID of the host
- `uint256 _duration` - Auction duration in blocks
- `uint256 _reservePrice` - Minimum bid amount in wei
- `string _metadataIPFS` - IPFS hash for meeting metadata
- `uint256 _meetingDuration` - Meeting duration in minutes
- `string _sellerName` - Name of the seller/host
- `string _eventName` - Name of the event
- `uint256 _eventDate` - Event date timestamp
- `uint256 _eventStartTime` - Event start time timestamp
- `uint256 _eventEndTime` - Event end time timestamp
- `string _profilePicture` - URL to host's profile picture
- `string _meetingURL` - Meeting access URL

**Returns**: `uint256` - Auction ID
**Features**:
- Enforces 3 auction limit per Twitter ID
- Mints NFT for the auction
- Sets up auction parameters
- Emits `AuctionCreated` event

### 2. `endAuction`
**Purpose**: Ends an active auction
**Type**: Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction to end

**Returns**: None
**Features**:
- Can only be called by auction host
- Transfers winning bid to host (minus platform fee)
- Refunds all outbid bidders automatically
- Burns the NFT
- Decrements auction count for Twitter ID
- Emits `AuctionEnded` event

### 3. `cancelAuction`
**Purpose**: Cancels an active auction
**Type**: Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction to cancel

**Returns**: None
**Features**:
- Can only be called by auction host
- Refunds ALL bidders (including highest bidder)
- Burns the NFT
- Decrements auction count for Twitter ID
- Emits `AuctionCancelled` event

### 4. `canCreateAuction`
**Purpose**: Checks if a Twitter ID can create a new auction
**Type**: View Function
**Parameters**:
- `string _twitterId` - Twitter ID to check

**Returns**: `bool` - True if can create, false if limit reached
**Features**:
- Checks against 3 auction limit
- Real-time validation
- Used by frontend for validation

---

## 💰 **BIDDING FUNCTIONS**

### 5. `placeBid`
**Purpose**: Places a bid on an active auction
**Type**: Payable Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction to bid on

**Returns**: None
**Features**:
- Must send ETH with transaction
- Bid must be higher than current highest bid
- Host cannot bid on own auction
- Automatically refunds previous highest bidder
- Updates auction state
- Emits `BidPlaced` event

### 6. `withdrawBid`
**Purpose**: Withdraws a specific bid from an auction
**Type**: Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction

**Returns**: None
**Features**:
- Can only withdraw if outbid
- Transfers refunded amount to bidder
- Updates pending returns

### 7. `withdrawAllPendingReturns`
**Purpose**: Withdraws all pending returns for a user
**Type**: Function
**Parameters**: None

**Returns**: None
**Features**:
- Withdraws all refunded amounts across all auctions
- Gas-efficient for multiple refunds
- Updates all pending return states

---

## 🎫 **NFT MANAGEMENT FUNCTIONS**

### 8. `burnNFTForMeeting`
**Purpose**: Burns an NFT to access a meeting
**Type**: Function
**Parameters**:
- `uint256 _tokenId` - ID of the NFT to burn

**Returns**: `uint256` - Associated auction ID
**Features**:
- Can only be called by NFT owner
- Burns the NFT permanently
- Grants access to the meeting
- Emits `NFTBurned` event

### 9. `getNFTsOwnedByUser`
**Purpose**: Gets all NFTs owned by a user
**Type**: View Function
**Parameters**:
- `address _user` - User address to query

**Returns**: 
- `uint256[] tokenIds` - Array of NFT token IDs
- `uint256[] auctionIds` - Array of associated auction IDs

### 10. `getNFTMetadata`
**Purpose**: Gets metadata for a specific NFT
**Type**: View Function
**Parameters**:
- `uint256 _tokenId` - NFT token ID

**Returns**: `tuple` containing:
- `uint256 auctionId` - Associated auction ID
- `address host` - Host address
- `string hostTwitterId` - Host's Twitter ID
- `string meetingMetadataIPFS` - IPFS metadata hash
- `uint256 meetingDuration` - Meeting duration in minutes
- `uint256 mintTimestamp` - When NFT was minted

---

## 📅 **MEETING MANAGEMENT FUNCTIONS**

### 11. `scheduleMeeting`
**Purpose**: Schedules a meeting after auction ends
**Type**: Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction
- `string _meetingAccessHash` - Meeting access hash/URL

**Returns**: None
**Features**:
- Can only be called by auction host
- Sets meeting as scheduled
- Emits `MeetingScheduled` event

### 12. `canAccessMeeting`
**Purpose**: Checks if a user can access a meeting
**Type**: View Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction
- `address _user` - User address to check

**Returns**: `bool` - True if user can access meeting
**Features**:
- Checks if user won the auction
- Verifies meeting is scheduled
- Used for access control

---

## 📊 **DASHBOARD & QUERY FUNCTIONS**

### 13. `getHostDashboardCategorized`
**Purpose**: Gets categorized dashboard data for a host
**Type**: View Function
**Parameters**:
- `address _host` - Host address

**Returns**: `tuple[]` containing:
- `upcomingEvents[]` - Upcoming events
- `eventsInAuction[]` - Events currently in auction
- `pastEvents[]` - Past events

### 14. `getUserDashboardCategorized`
**Purpose**: Gets categorized dashboard data for a user
**Type**: View Function
**Parameters**:
- `address _user` - User address

**Returns**: `tuple[]` containing:
- `myBids[]` - User's bids
- `myBidAuctions[]` - Auctions user bid on
- `pastEvents[]` - Past events
- `pastEventAuctions[]` - Past event auctions

### 15. `getActiveAuctions`
**Purpose**: Gets list of active auction IDs
**Type**: View Function
**Parameters**:
- `uint256 _limit` - Maximum number of auctions to return

**Returns**: `uint256[]` - Array of active auction IDs

### 16. `getAuction`
**Purpose**: Gets detailed information about a specific auction
**Type**: View Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction

**Returns**: `tuple` containing all auction details

### 17. `getAuctionBidHistory`
**Purpose**: Gets complete bid history for an auction
**Type**: View Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction

**Returns**: `tuple[]` - Array of bid information

### 18. `getUserBidStatus`
**Purpose**: Gets user's bid status for an auction
**Type**: View Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction
- `address _user` - User address

**Returns**: `string` - Bid status ("winning", "outbid", "none")

### 19. `getUserBidStatusDetailed`
**Purpose**: Gets detailed bid status for a user
**Type**: View Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction
- `address _user` - User address

**Returns**: `tuple` containing:
- `string status` - Bid status
- `uint256 myBidAmount` - User's bid amount
- `uint256 currentBidAmount` - Current highest bid
- `bool isWinning` - Is user winning
- `bool hasWon` - Has user won
- `bool auctionEnded` - Is auction ended

---

## 💸 **REFUND FUNCTIONS**

### 20. `getAllPendingReturns`
**Purpose**: Gets all pending returns for a user
**Type**: View Function
**Parameters**:
- `address _user` - User address

**Returns**: 
- `uint256 totalAmount` - Total pending amount
- `uint256[] auctionIds` - Array of auction IDs
- `uint256[] amounts` - Array of amounts per auction

### 21. `getPendingReturn`
**Purpose**: Gets pending return for a specific auction
**Type**: View Function
**Parameters**:
- `uint256 _auctionId` - ID of the auction
- `address _bidder` - Bidder address

**Returns**: `uint256` - Pending return amount

---

## 🔧 **UTILITY FUNCTIONS**

### 22. `checkAndEndExpiredAuctions`
**Purpose**: Checks and ends expired auctions
**Type**: Function
**Parameters**:
- `uint256[] _auctionIds` - Array of auction IDs to check

**Returns**: None
**Features**:
- Can be called by anyone
- Automatically ends expired auctions
- Processes refunds for ended auctions
- Gas-efficient batch processing

### 23. `getTwitterIdAuctionCount`
**Purpose**: Gets current auction count for a Twitter ID
**Type**: View Function
**Parameters**:
- `string _twitterId` - Twitter ID to check

**Returns**: `uint256` - Current auction count

### 24. `getMaxAuctionsPerTwitterId`
**Purpose**: Gets maximum auctions allowed per Twitter ID
**Type**: View Function
**Parameters**: None

**Returns**: `uint256` - Maximum auctions (3)

### 25. `getContractBalance`
**Purpose**: Gets current contract balance
**Type**: View Function
**Parameters**: None

**Returns**: `uint256` - Contract balance in wei

---

## 🔒 **ADMIN FUNCTIONS**

### 26. `pause`
**Purpose**: Pauses the contract
**Type**: Function
**Parameters**: None

**Returns**: None
**Features**:
- Can only be called by owner
- Stops all non-essential functions
- Emergency stop mechanism

### 27. `unpause`
**Purpose**: Unpauses the contract
**Type**: Function
**Parameters**: None

**Returns**: None
**Features**:
- Can only be called by owner
- Resumes all functions

### 28. `updatePlatformFee`
**Purpose**: Updates the platform fee
**Type**: Function
**Parameters**:
- `uint256 _newFee` - New platform fee in basis points

**Returns**: None
**Features**:
- Can only be called by owner
- Updates fee for future auctions

### 29. `emergencyWithdraw`
**Purpose**: Emergency withdrawal of contract funds
**Type**: Function
**Parameters**: None

**Returns**: None
**Features**:
- Can only be called by owner
- Emergency function for fund recovery

---

## 🎯 **KEY FEATURES & BENEFITS**

### ✅ **Automatic Refunds**
- Outbid bidders get refunded automatically
- No manual withdrawal needed
- Gas-efficient batch processing

### ✅ **Auction Limits**
- 3 auctions per Twitter ID maximum
- Real-time validation
- Prevents spam and abuse

### ✅ **Security Features**
- Hosts cannot bid on own auctions
- Reentrancy protection
- Pausable for emergencies

### ✅ **NFT Integration**
- Each auction mints an NFT
- NFT represents meeting access
- Burnable for meeting access

### ✅ **Comprehensive Dashboard**
- Categorized data for hosts and users
- Real-time status updates
- Complete bid history

### ✅ **Gas Optimization**
- Batch operations available
- Efficient refund processing
- Optimized for production use

---

## 🚀 **PRODUCTION READINESS**

**Status**: ✅ **PRODUCTION READY**

All core functions are working correctly:
- ✅ Auction creation and management
- ✅ Bidding system with automatic refunds
- ✅ NFT minting and burning
- ✅ Dashboard queries
- ✅ Security measures
- ✅ Admin controls

The contract is fully functional and ready for production use on the Fuji testnet.
