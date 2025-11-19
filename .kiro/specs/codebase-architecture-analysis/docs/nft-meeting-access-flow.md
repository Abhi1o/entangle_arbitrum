# NFT and Meeting Access Flow Documentation

## Overview

This document provides a comprehensive analysis of the NFT minting, ownership verification, burning mechanism, and meeting access flow in the Carpe Tempus platform. The system uses NFTs as access tokens for meetings, implementing a burn-to-access pattern where winners must burn their NFT to gain meeting access.

## Table of Contents

1. [NFT Minting Process](#nft-minting-process)
2. [NFT Ownership Verification](#nft-ownership-verification)
3. [NFT Burn Mechanism](#nft-burn-mechanism)
4. [Jitsi Meeting Room Creation](#jitsi-meeting-room-creation)
5. [Access Control and Permissions](#access-control-and-permissions)
6. [Complete Flow Diagrams](#complete-flow-diagrams)
7. [Error Handling](#error-handling)
8. [Security Considerations](#security-considerations)

---

## 1. NFT Minting Process

### 1.1 When NFTs Are Minted

NFTs are automatically minted when an auction ends with a winner. The minting occurs in the `_endAuctionInternal` function of the smart contract.

**Smart Contract Location:** `contracts/contracts/MeetingAuction.sol`

### 1.2 NFT Minting Flow

```solidity
function _endAuctionInternal(uint256 _auctionId) internal {
    Auction storage auction = auctions[_auctionId];
    
    require(!auction.ended, "Auction already ended");
    auction.ended = true;
    
    // Transfer funds and mint NFT if there was a winner
    if (auction.highestBidder != address(0)) {
        // Calculate platform fee and host amount
        uint256 platformAmount = (auction.highestBid * platformFee) / 10000;
        uint256 hostAmount = auction.highestBid - platformAmount;
        
        // Transfer funds
        (bool platformSuccess, ) = payable(owner()).call{value: platformAmount}("");
        require(platformSuccess, "Platform transfer failed");
        
        (bool hostSuccess, ) = auction.host.call{value: hostAmount}("");
        require(hostSuccess, "Host transfer failed");
        
        // Mint NFT for winner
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
    }
}
```


### 1.3 NFT Metadata Structure

The NFT metadata is stored on-chain and includes:

```solidity
struct NFTMetadata {
    uint256 auctionId;           // Associated auction ID
    address host;                // Meeting host address
    string hostTwitterId;        // Host's Twitter ID
    string meetingMetadataIPFS;  // IPFS hash for meeting details
    uint256 meetingDuration;     // Meeting duration in minutes
    uint256 mintTimestamp;       // When the NFT was minted
}
```

### 1.4 NFT Minting Events

When an NFT is minted, the following event is emitted:

```solidity
event AuctionEnded(
    uint256 indexed auctionId,
    address indexed winner,
    address indexed host,
    uint256 winningBid,
    uint256 nftTokenId
);
```

### 1.5 Key Features

- **Automatic Minting**: NFTs are minted automatically when auction ends
- **ERC721 Standard**: Implements OpenZeppelin's ERC721 standard
- **Metadata Storage**: All metadata stored on-chain for transparency
- **Unique Token IDs**: Each NFT has a unique, incrementing token ID
- **Winner-Only**: Only the auction winner receives the NFT

---

## 2. NFT Ownership Verification

### 2.1 Ownership Verification Methods

The platform provides multiple methods to verify NFT ownership:

#### 2.1.1 Smart Contract Verification

```solidity
// Standard ERC721 ownership check
function ownerOf(uint256 tokenId) public view returns (address) {
    require(_exists(tokenId), "Token does not exist");
    return _ownerOf(tokenId);
}

// Check if user can burn NFT for meeting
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

#### 2.1.2 Frontend Service Verification

**Location:** `frontend/lib/contract/meeting-auction-service.ts`

```typescript
async canBurnForMeeting(tokenId: bigint, userAddress: Address): Promise<boolean> {
    if (!this.contract) {
        throw new Error('Service not initialized');
    }
    
    try {
        const canBurn = await this.publicClient!.readContract({
            address: this.contract!.address,
            abi: MEETING_AUCTION_ABI,
            functionName: 'canBurnForMeeting',
            args: [tokenId, userAddress]
        });
        return canBurn as boolean;
    } catch (error) {
        console.error('❌ Failed to check burn permission:', error);
        return false;
    }
}
```


### 2.2 Getting User's NFTs

The smart contract provides a function to retrieve all NFTs owned by a user:

```solidity
function getNFTsOwnedByUser(address _user) 
    external 
    view 
    returns (uint256[] memory tokenIds, uint256[] memory auctionIds) 
{
    uint256 balance = balanceOf(_user);
    
    if (balance == 0) {
        return (new uint256[](0), new uint256[](0));
    }
    
    uint256[] memory tokens = new uint256[](balance);
    uint256[] memory auctionIdsArray = new uint256[](balance);
    
    uint256 count = 0;
    
    // Only check up to nftCounter
    for (uint256 i = 1; i <= nftCounter && count < balance; i++) {
        if (_exists(i) && ownerOf(i) == _user && !nftUsedForMeeting[i]) {
            tokens[count] = i;
            auctionIdsArray[count] = nftMetadata[i].auctionId;
            count++;
        }
    }
    
    return (tokens, auctionIdsArray);
}
```

### 2.3 NFT Burn Service

**Location:** `frontend/lib/nft-burn-service.ts`

The NFT Burn Service provides high-level methods for checking NFT eligibility:

```typescript
public async checkCanBurnNFT(tokenId: string, userWallet: string): Promise<{
    canBurn: boolean;
    reason?: string;
    auctionId?: string;
    meetingReady?: boolean;
}> {
    try {
        const authToken = localStorage.getItem('auth_token');
        
        const response = await fetch(`api/contract/can-burn/${tokenId}/${userWallet}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('❌ Failed to check burn eligibility:', error);
        return { 
            canBurn: false, 
            reason: 'Check failed' 
        };
    }
}
```

---

## 3. NFT Burn Mechanism

### 3.1 Burn-to-Access Pattern

The platform implements a "burn-to-access" pattern where winners must permanently destroy their NFT to gain meeting access. This ensures:

- **One-time use**: Each NFT can only be used once
- **Proof of consumption**: Burning provides on-chain proof of meeting access
- **No resale**: Winners cannot sell their meeting access

### 3.2 Smart Contract Burn Function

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


### 3.3 Frontend Burn Implementation

**Location:** `frontend/lib/contract/meeting-auction-service.ts`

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

### 3.4 Complete Burn and Meeting Access Flow

**Location:** `frontend/lib/nft-burn-service.ts`

The service provides a complete flow that handles:
1. Winner access verification
2. NFT burning on blockchain
3. Meeting creation on backend
4. Meeting URL retrieval

```typescript
public async burnNFTAndGetMeetingAccess(
    tokenId: string, 
    auctionId: string, 
    userWallet?: string
): Promise<{
    success: boolean;
    meetingUrl?: string;
    token?: string;
    meeting?: any;
    error?: string;
}> {
    try {
        console.log(`🚀 Starting complete burn and meeting flow for auction ${auctionId}...`);

        // Step 1: Check winner access status
        console.log('📋 Step 1: Checking winner access...');
        const accessCheck = await this.checkWinnerAccess(auctionId, userWallet);
        
        if (!accessCheck.success) {
            return {
                success: false,
                error: accessCheck.error || 'Failed to verify winner access'
            };
        }

        // If meeting already exists, return it directly
        if (accessCheck.meetingExists && accessCheck.meeting) {
            console.log('✅ Meeting already exists, returning meeting access');
            return {
                success: true,
                meetingUrl: accessCheck.meeting.url,
                token: accessCheck.meeting.token,
                meeting: accessCheck.meeting
            };
        }

        // Step 2: Burn NFT on blockchain
        console.log('🔥 Step 2: Burning NFT on blockchain...');
        const burnResult = await this.burnNFTForMeeting(tokenId, auctionId);
        
        if (!burnResult.success) {
            return {
                success: false,
                error: burnResult.error || 'Failed to burn NFT on blockchain'
            };
        }

        // Step 3: Verify burn and create meeting
        console.log('🎬 Step 3: Verifying burn and creating meeting...');
        const meetingResult = await this.getMeetingAccess(
            auctionId, 
            tokenId, 
            burnResult.transactionHash!
        );

        if (meetingResult.success) {
            console.log('✅ Complete flow successful - Meeting created!');
            return {
                success: true,
                meetingUrl: meetingResult.meetingUrl,
                token: meetingResult.token,
                meeting: meetingResult.meeting
            };
        } else {
            return {
                success: false,
                error: meetingResult.error || 'Failed to create meeting after burn'
            };
        }
    } catch (error: any) {
        console.error('❌ Complete flow failed:', error);
        return {
            success: false,
            error: error.message || 'Complete flow failed'
        };
    }
}
```


### 3.5 NFT Burn Modal UI

**Location:** `frontend/components/modals/NFTBurnModal.tsx`

The modal provides a user-friendly interface for burning NFTs:

**Features:**
- Visual confirmation of NFT details
- Warning about permanent destruction
- Loading states during burn process
- Success/error feedback
- Automatic redirect to meeting room

**Key States:**
- `confirm`: Initial state showing NFT details and warnings
- `burning`: Active burning process with loading indicator
- `success`: Burn successful, redirecting to meeting
- `error`: Burn failed with error message

---

## 4. Jitsi Meeting Room Creation

### 4.1 Meeting Scheduling Prerequisite

Before an NFT can be burned, the meeting must be scheduled by the host or backend:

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

### 4.2 Backend Meeting Creation

After NFT burn is verified, the backend creates a Jitsi meeting room:

**API Endpoint:** `POST /api/meetings/burn-nft-access`

**Request:**
```json
{
    "auctionId": "123",
    "burnTxHash": "0x...",
    "tokenId": "456"
}
```

**Response:**
```json
{
    "success": true,
    "meeting": {
        "roomId": "meeting-123-456",
        "url": "https://meet.jit.si/meeting-123-456",
        "token": "jwt-token-here",
        "expiresAt": "2024-01-01T12:00:00Z",
        "duration": 60,
        "role": "participant"
    }
}
```

### 4.3 Jitsi Integration

**Location:** `frontend/components/meeting/MeetingRoom.tsx`

The MeetingRoom component initializes Jitsi with the following configuration:

```typescript
const options = {
    roomName: roomName,
    width: '100%',
    height: '100%',
    parentNode: jitsiContainerRef.current,
    userInfo: {
        displayName: userName,
        email: userEmail
    },
    configOverwrite: {
        startWithAudioMuted: true,
        startWithVideoMuted: true,
        enableWelcomePage: false,
        prejoinPageEnabled: false,
        disableModeratorIndicator: false,
        startScreenSharing: false,
        enableEmailInStats: false
    },
    interfaceConfigOverwrite: {
        TOOLBAR_BUTTONS: [
            'microphone', 'camera', 'closedcaptions', 'desktop', 
            'fullscreen', 'fodeviceselection', 'hangup', 'profile', 
            'chat', 'recording', 'livestreaming', 'etherpad', 
            'sharedvideo', 'settings', 'raisehand', 'videoquality', 
            'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
            'tileview', 'videobackgroundblur', 'download', 'help', 
            'mute-everyone'
        ],
        SHOW_JITSI_WATERMARK: false,
        SHOW_WATERMARK_FOR_GUESTS: false,
        SHOW_POWERED_BY: false
    }
};
```


### 4.4 Meeting Room Lifecycle

**Event Listeners:**
```typescript
jitsiApiRef.current.addEventListeners({
    readyToClose: () => {
        console.log('🎥 Meeting ended');
        if (onExit) {
            onExit();
        }
    },
    participantLeft: (participant: any) => {
        console.log('👤 Participant left:', participant);
    },
    participantJoined: (participant: any) => {
        console.log('👤 Participant joined:', participant);
    },
    videoConferenceJoined: () => {
        console.log('🎥 Video conference joined');
        setIsLoading(false);
    },
    videoConferenceLeft: () => {
        console.log('🎥 Video conference left');
    }
});
```

---

## 5. Access Control and Permissions

### 5.1 Meeting Access Verification

The smart contract provides a function to verify if a user can access a meeting:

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
```

### 5.2 Access Control Roles

**Host Access:**
- Can access meeting without burning NFT
- Can schedule meetings
- Can cancel auctions before first bid
- Receives meeting URL directly

**Winner Access:**
- Must own the NFT
- Must burn NFT to access meeting
- One-time access only
- Cannot transfer access after burn

**No Access:**
- Users who didn't win the auction
- Users who already burned their NFT
- Users before meeting is scheduled

### 5.3 Creator Meeting Access Service

**Location:** `frontend/lib/creator-meeting-service.ts`

Provides specialized access for auction creators:

```typescript
public async checkCreatorMeetingAccess(auctionId: string): Promise<CreatorMeetingAccess> {
    try {
        const authToken = localStorage.getItem('auth_token');

        const response = await fetch(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}api/meetings/access-creator`, 
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify({ auctionId })
            }
        );

        const data = await response.json();

        return {
            success: data.success || false,
            meetingExists: data.meetingExists || false,
            meeting: data.meeting,
            winnerInfo: data.winnerInfo,
            nftTokenId: data.nftTokenId,
            message: data.message
        };
    } catch (error: any) {
        console.error('❌ Failed to check creator access:', error);
        return {
            success: false,
            meetingExists: false,
            error: error.message || 'Failed to check creator access'
        };
    }
}
```


### 5.4 Creator Meeting Access Modal

**Location:** `frontend/components/modals/CreatorMeetingAccessModal.tsx`

Provides a specialized interface for creators to access meetings:

**Features:**
- Automatic status checking
- Polling for winner NFT burn
- Winner information display
- Direct meeting join for hosts
- Real-time status updates

**States:**
- `checking`: Initial status verification
- `waiting`: Waiting for winner to burn NFT
- `ready`: Meeting ready, can join
- `error`: Error occurred

---

## 6. Complete Flow Diagrams

### 6.1 Winner Meeting Access Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    WINNER MEETING ACCESS FLOW                    │
└─────────────────────────────────────────────────────────────────┘

1. Auction Ends
   ├─> Winner receives NFT (minted automatically)
   └─> NFT metadata stored on-chain

2. Winner Navigates to Dashboard
   ├─> Sees "Won Auctions" section
   └─> NFT displayed with "Access Meeting" button

3. Winner Clicks "Access Meeting"
   ├─> NFTBurnModal opens
   ├─> Shows NFT details and warnings
   └─> Displays "Burn NFT" button

4. Winner Confirms Burn
   ├─> Frontend: nftBurnService.burnNFTAndGetMeetingAccess()
   │   ├─> Step 1: Check winner access (API call)
   │   ├─> Step 2: Burn NFT on blockchain (transaction)
   │   └─> Step 3: Create meeting (API call with burn tx hash)
   └─> Smart Contract: burnNFTForMeeting()
       ├─> Verify ownership
       ├─> Verify meeting scheduled
       ├─> Mark NFT as used
       ├─> Burn NFT (permanent)
       └─> Emit NFTBurnedForMeeting event

5. Backend Verifies Burn
   ├─> Checks burn transaction on blockchain
   ├─> Creates Jitsi meeting room
   ├─> Generates meeting URL and token
   └─> Returns meeting access data

6. Winner Joins Meeting
   ├─> Redirected to /meeting/[roomId]
   ├─> MeetingRoom component loads
   ├─> Jitsi initialized with meeting URL
   └─> Video conference starts
```

### 6.2 Creator Meeting Access Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                   CREATOR MEETING ACCESS FLOW                    │
└─────────────────────────────────────────────────────────────────┘

1. Auction Ends
   ├─> Creator sees auction in "Upcoming Events"
   └─> Waiting for winner to burn NFT

2. Creator Clicks "Access Meeting"
   ├─> CreatorMeetingAccessModal opens
   └─> Checks meeting status

3. Status Check
   ├─> API: /api/meetings/access-creator
   ├─> Returns winner info and meeting status
   └─> Two possible states:
       ├─> Meeting exists: Show "Join Meeting" button
       └─> Meeting not created: Show "Waiting for winner"

4. If Waiting
   ├─> Poll every 10 seconds for meeting creation
   ├─> Display winner information
   ├─> Show "Waiting for NFT burn" status
   └─> Automatically update when meeting created

5. When Meeting Ready
   ├─> Display "Meeting Ready" status
   ├─> Show "Join Meeting as Host" button
   └─> Creator clicks to join

6. Creator Joins Meeting
   ├─> Redirected to meeting URL
   ├─> Jitsi initialized with host role
   └─> Video conference starts
```


### 6.3 NFT Lifecycle Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        NFT LIFECYCLE                             │
└─────────────────────────────────────────────────────────────────┘

MINTING PHASE
├─> Auction created by host
├─> Bidders place bids
├─> Auction ends (time expires or manually ended)
└─> IF winner exists:
    ├─> Funds transferred (platform fee + host payment)
    ├─> NFT minted to winner's wallet
    ├─> NFT metadata stored on-chain
    └─> AuctionEnded event emitted

OWNERSHIP PHASE
├─> Winner owns NFT
├─> NFT visible in wallet
├─> Can view NFT metadata
├─> Cannot transfer (locked until meeting)
└─> Waiting for meeting to be scheduled

MEETING SCHEDULED
├─> Host or backend schedules meeting
├─> meetingScheduled flag set to true
├─> MeetingScheduled event emitted
└─> NFT now burnable

BURN PHASE
├─> Winner initiates burn
├─> Ownership verified
├─> Meeting scheduled verified
├─> NFT marked as used (nftUsedForMeeting[tokenId] = true)
├─> NFT burned (permanently destroyed)
├─> NFTBurnedForMeeting event emitted
└─> Meeting access granted

POST-BURN
├─> NFT no longer exists
├─> Winner has meeting access
├─> Meeting URL provided
└─> One-time access consumed
```

### 6.4 Access Control Matrix

```
┌──────────────┬──────────┬──────────┬──────────────┬─────────────┐
│   Action     │   Host   │  Winner  │ Other Users  │   Backend   │
├──────────────┼──────────┼──────────┼──────────────┼─────────────┤
│ Create       │    ✓     │    ✗     │      ✗       │      ✗      │
│ Auction      │          │          │              │             │
├──────────────┼──────────┼──────────┼──────────────┼─────────────┤
│ Mint NFT     │    ✗     │    ✗     │      ✗       │   Auto ✓    │
│              │          │          │              │ (Contract)  │
├──────────────┼──────────┼──────────┼──────────────┼─────────────┤
│ Own NFT      │    ✗     │    ✓     │      ✗       │      ✗      │
│              │          │          │              │             │
├──────────────┼──────────┼──────────┼──────────────┼─────────────┤
│ Schedule     │    ✓     │    ✗     │      ✗       │      ✓      │
│ Meeting      │          │          │              │             │
├──────────────┼──────────┼──────────┼──────────────┼─────────────┤
│ Burn NFT     │    ✗     │    ✓     │      ✗       │      ✗      │
│              │          │ (owner)  │              │             │
├──────────────┼──────────┼──────────┼──────────────┼─────────────┤
│ Access       │    ✓     │    ✓     │      ✗       │      ✗      │
│ Meeting      │ (always) │(after    │              │             │
│              │          │ burn)    │              │             │
├──────────────┼──────────┼──────────┼──────────────┼─────────────┤
│ Create       │    ✗     │    ✗     │      ✗       │      ✓      │
│ Meeting Room │          │          │              │             │
└──────────────┴──────────┴──────────┴──────────────┴─────────────┘
```

---

## 7. Error Handling

### 7.1 Smart Contract Error Cases

**NFT Burn Errors:**
```solidity
// Token doesn't exist
require(_exists(_tokenId), "Token does not exist");

// Not the owner
require(ownerOf(_tokenId) == msg.sender, "Not token owner");

// Already used
require(!nftUsedForMeeting[_tokenId], "NFT already used for meeting");

// Auction not ended
require(auction.ended, "Auction not ended");

// Meeting not scheduled
require(auction.meetingScheduled, "Meeting not scheduled");
```

### 7.2 Frontend Error Handling

**NFT Burn Service Error Handling:**

```typescript
// Check if NFT has already been burned
if (accessCheck.error && accessCheck.error.includes('already been burned')) {
    console.log('⚠️ NFT has already been burned, checking for existing meeting...');
    
    try {
        const existingMeeting = await this.getMeetingAccess(
            auctionId, 
            tokenId, 
            'already-burned'
        );
        if (existingMeeting.success) {
            return {
                success: true,
                meetingUrl: existingMeeting.meetingUrl,
                token: existingMeeting.token,
                meeting: existingMeeting.meeting
            };
        }
    } catch (error) {
        console.log('❌ No existing meeting found after NFT burn');
    }
    
    return {
        success: false,
        error: 'NFT has already been burned but no meeting found.'
    };
}
```


### 7.3 Common Error Scenarios

**1. NFT Not Found**
- **Cause**: Invalid token ID or NFT doesn't exist
- **Handling**: Return empty array or error message
- **User Message**: "NFT not found. Please refresh and try again."

**2. Not NFT Owner**
- **Cause**: User trying to burn NFT they don't own
- **Handling**: Ownership check fails in smart contract
- **User Message**: "You don't own this NFT."

**3. Meeting Not Scheduled**
- **Cause**: Host hasn't scheduled meeting yet
- **Handling**: canBurnForMeeting returns false
- **User Message**: "Meeting not scheduled yet. Please wait for host."

**4. NFT Already Burned**
- **Cause**: Attempting to burn already-burned NFT
- **Handling**: Check nftUsedForMeeting mapping
- **User Message**: "This NFT has already been used for meeting access."

**5. Transaction Failed**
- **Cause**: Network issues, insufficient gas, user rejection
- **Handling**: Catch transaction error, don't update state
- **User Message**: "Transaction failed. Please try again."

**6. Backend API Error**
- **Cause**: Backend service unavailable or error
- **Handling**: Retry logic, fallback to cached data
- **User Message**: "Service temporarily unavailable. Please try again."

### 7.4 Error Recovery Strategies

**Automatic Retry:**
```typescript
// Retry failed API calls up to 3 times
let retries = 0;
const maxRetries = 3;

while (retries < maxRetries) {
    try {
        const result = await apiCall();
        return result;
    } catch (error) {
        retries++;
        if (retries >= maxRetries) {
            throw error;
        }
        await new Promise(resolve => setTimeout(resolve, 1000 * retries));
    }
}
```

**Graceful Degradation:**
```typescript
// If blockchain call fails, try backend API
try {
    const nfts = await contractService.getNFTsOwnedByUser(userAddress);
    return nfts;
} catch (error) {
    console.warn('Blockchain call failed, trying backend API...');
    try {
        const nfts = await apiService.getUserNFTs(userAddress);
        return nfts;
    } catch (backendError) {
        console.error('Both blockchain and backend failed');
        return [];
    }
}
```

---

## 8. Security Considerations

### 8.1 Smart Contract Security

**Reentrancy Protection:**
```solidity
function burnNFTForMeeting(uint256 _tokenId) 
    external 
    nonReentrant  // Prevents reentrancy attacks
    returns (uint256 auctionId) 
{
    // ... burn logic
}
```

**Access Control:**
```solidity
// Only owner can burn their own NFT
require(ownerOf(_tokenId) == msg.sender, "Not token owner");

// Only host or owner can schedule meeting
require(auction.host == msg.sender || msg.sender == owner(), 
        "Only host or owner can schedule meeting");
```

**State Validation:**
```solidity
// Prevent double-burning
require(!nftUsedForMeeting[_tokenId], "NFT already used for meeting");

// Ensure proper auction state
require(auction.ended, "Auction not ended");
require(auction.meetingScheduled, "Meeting not scheduled");
```

### 8.2 Frontend Security

**Authentication:**
```typescript
// Always include auth token in API calls
const authToken = localStorage.getItem('auth_token');

const response = await fetch(apiUrl, {
    headers: {
        'Authorization': `Bearer ${authToken}`
    }
});
```

**Input Validation:**
```typescript
// Validate token ID before burning
if (!tokenId || isNaN(Number(tokenId))) {
    throw new Error('Invalid token ID');
}

// Validate wallet address
if (!userWallet || !userWallet.match(/^0x[a-fA-F0-9]{40}$/)) {
    throw new Error('Invalid wallet address');
}
```

**Transaction Verification:**
```typescript
// Verify transaction hash before submitting to backend
if (!burnResult.transactionHash || 
    !burnResult.transactionHash.match(/^0x[a-fA-F0-9]{64}$/)) {
    throw new Error('Invalid transaction hash');
}
```


### 8.3 Meeting Access Security

**Token-Based Access:**
- JWT tokens generated for each meeting
- Tokens expire after meeting duration
- Tokens tied to specific user and meeting

**One-Time Use:**
- NFT can only be burned once
- Meeting access is one-time only
- No resale or transfer after burn

**Blockchain Verification:**
- All burns verified on-chain
- Transaction hash stored for audit
- Immutable proof of access

### 8.4 Privacy Considerations

**On-Chain Data:**
- NFT metadata stored on-chain (public)
- Burn events are public
- Meeting URLs not stored on-chain

**Off-Chain Data:**
- Meeting URLs stored in backend database
- JWT tokens for temporary access
- User personal data kept private

**IPFS Metadata:**
- Meeting details stored on IPFS
- Content-addressed storage
- Decentralized and permanent

---

## 9. Key Files and Locations

### 9.1 Smart Contract Files

```
contracts/contracts/MeetingAuction.sol
├─> NFT minting logic (_endAuctionInternal)
├─> NFT burning logic (burnNFTForMeeting)
├─> Ownership verification (ownerOf, canBurnForMeeting)
├─> Meeting scheduling (scheduleMeeting)
└─> Access control (canAccessMeeting)
```

### 9.2 Frontend Service Files

```
frontend/lib/
├─> nft-burn-service.ts
│   ├─> Complete burn and meeting access flow
│   ├─> NFT eligibility checking
│   └─> Meeting access retrieval
│
├─> creator-meeting-service.ts
│   ├─> Creator meeting access checking
│   ├─> Meeting status polling
│   └─> Host meeting join
│
└─> contract/
    └─> meeting-auction-service.ts
        ├─> Blockchain NFT operations
        ├─> NFT ownership queries
        └─> Burn transaction execution
```

### 9.3 Component Files

```
frontend/components/
├─> modals/
│   ├─> NFTBurnModal.tsx (Winner burn interface)
│   └─> CreatorMeetingAccessModal.tsx (Host access interface)
│
└─> meeting/
    └─> MeetingRoom.tsx (Jitsi integration)
```

### 9.4 API Routes

```
frontend/app/api/meetings/
├─> my-auction-nfts/route.ts (Get user's NFTs)
├─> my-meetings/route.ts (Get user's meetings)
└─> [Backend endpoints]
    ├─> POST /api/meetings/access-winner (Check winner access)
    ├─> POST /api/meetings/access-creator (Check creator access)
    └─> POST /api/meetings/burn-nft-access (Create meeting after burn)
```

---

## 10. Summary

The NFT and Meeting Access Flow implements a secure, blockchain-based access control system for meetings:

**Key Features:**
1. **Automatic NFT Minting**: NFTs minted to winners when auctions end
2. **Burn-to-Access**: Winners must burn NFT to access meeting (one-time use)
3. **On-Chain Verification**: All ownership and burns verified on blockchain
4. **Dual Access**: Separate flows for winners (burn NFT) and hosts (direct access)
5. **Jitsi Integration**: Seamless video conferencing with custom configuration
6. **Security**: Reentrancy protection, access control, and state validation

**Requirements Satisfied:**
- ✅ 4.1: NFT minting to winner's wallet with metadata
- ✅ 4.2: NFT metadata includes auction details
- ✅ 4.3: NFT minting emits blockchain event
- ✅ 4.4: NFT displayed in winner's wallet
- ✅ 4.5: NFT transfer prevented until meeting completion
- ✅ 5.1: NFT ownership verified through blockchain
- ✅ 5.2: NFT burn prompt when accessing meeting
- ✅ 5.3: Unique Jitsi meeting URL generated
- ✅ 5.4: Meeting access granted to creator and winner
- ✅ 5.5: Meeting access denied without NFT burn

**Architecture Strengths:**
- Clean separation of concerns (contract, service, UI)
- Comprehensive error handling
- Security-first design
- User-friendly interfaces
- Scalable and maintainable code structure

