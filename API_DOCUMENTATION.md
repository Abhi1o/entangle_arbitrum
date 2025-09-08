# 📡 API Documentation - Entangle

This document provides comprehensive API documentation for the Entangle platform, covering smart contract interactions, frontend services, and backend endpoints.

## 📋 Table of Contents
1. [Smart Contract API](#smart-contract-api)
2. [Frontend Services](#frontend-services)
3. [Backend API](#backend-api)
4. [Authentication](#authentication)
5. [Error Handling](#error-handling)
6. [Rate Limits](#rate-limits)
7. [Examples](#examples)

## 🔗 Smart Contract API

### Contract Address
- **Fuji Testnet**: `0xceBD87246e91C7D70C82D5aE5C196a0028543933`
- **Avalanche Mainnet**: TBD (To be deployed)

### Core Functions

#### createAuction
Creates a new time auction.

```solidity
function createAuction(
    address _host,
    string memory _twitterId,
    uint256 _duration,
    uint256 _reservePrice,
    string memory _metadataIPFS,
    uint256 _meetingDuration,
    string memory _sellerName,
    string memory _eventName,
    uint256 _eventDate,
    uint256 _eventStartTime,
    uint256 _eventEndTime,
    string memory _profilePicture
) external returns (uint256)
```

**Parameters:**
- `_host`: Address of the time seller
- `_twitterId`: Twitter ID for authentication
- `_duration`: Auction duration in blocks
- `_reservePrice`: Minimum bid in wei
- `_metadataIPFS`: IPFS hash for meeting metadata
- `_meetingDuration`: Meeting length in minutes
- `_sellerName`: Display name of the seller
- `_eventName`: Title of the meeting/event
- `_eventDate`: Unix timestamp of event date
- `_eventStartTime`: Unix timestamp of start time
- `_eventEndTime`: Unix timestamp of end time
- `_profilePicture`: URL of seller's profile picture

**Returns:** `uint256` - Auction ID

**Events Emitted:**
```solidity
event AuctionCreated(
    uint256 indexed auctionId,
    address indexed host,
    string twitterId,
    uint256 reservePrice,
    uint256 endBlock,
    string metadataIPFS
);
```

#### placeBid
Places a bid on an auction with anti-sniping protection.

```solidity
function placeBid(uint256 _auctionId) external payable
```

**Parameters:**
- `_auctionId`: ID of the auction to bid on

**Requirements:**
- `msg.value >= auction.highestBid + MIN_BID_INCREMENT`
- `msg.value >= auction.reservePrice`
- Auction must be active
- Bidder cannot be the host

**Events Emitted:**
```solidity
event BidPlaced(
    uint256 indexed auctionId,
    address indexed bidder,
    uint256 amount,
    uint256 newEndBlock
);
```

#### endAuction
Ends an auction and distributes funds.

```solidity
function endAuction(uint256 _auctionId) external
```

**Parameters:**
- `_auctionId`: ID of the auction to end

**Requirements:**
- Auction must have reached end block
- Auction must not be already ended

**Events Emitted:**
```solidity
event AuctionEnded(
    uint256 indexed auctionId,
    address indexed winner,
    address indexed host,
    uint256 winningBid,
    uint256 nftTokenId
);
```

#### burnNFTForMeeting
Burns NFT to access meeting (critical for backend flow).

```solidity
function burnNFTForMeeting(uint256 _tokenId) external returns (uint256)
```

**Parameters:**
- `_tokenId`: NFT token ID to burn

**Returns:** `uint256` - Associated auction ID

**Requirements:**
- Caller must own the NFT
- NFT must not have been used already
- Associated auction must be ended and meeting scheduled

**Events Emitted:**
```solidity
event NFTBurnedForMeeting(
    uint256 indexed tokenId,
    uint256 indexed auctionId,
    address indexed user
);
```

### View Functions

#### getAuction
Retrieves auction details.

```solidity
function getAuction(uint256 _auctionId) external view returns (Auction memory)
```

**Returns:** Complete auction struct with all details

#### getActiveAuctions
Gets list of active auctions with pagination.

```solidity
function getActiveAuctions(uint256 _limit) external view returns (uint256[] memory)
```

**Parameters:**
- `_limit`: Maximum number of auctions to return (0 = all)

**Returns:** Array of active auction IDs

#### getNFTsOwnedByUser
Gets all NFTs owned by a user.

```solidity
function getNFTsOwnedByUser(address _user) external view returns (uint256[] memory, uint256[] memory)
```

**Parameters:**
- `_user`: Address to check

**Returns:** 
- Array of token IDs
- Array of corresponding auction IDs

#### canAccessMeeting
Checks if user can access a meeting.

```solidity
function canAccessMeeting(uint256 _auctionId, address _user) external view returns (bool)
```

**Parameters:**
- `_auctionId`: Auction ID to check
- `_user`: User address to check

**Returns:** `bool` - Whether user can access the meeting

## 🎨 Frontend Services

### MeetingAuctionService
Main service class for smart contract interactions.

#### Initialization
```typescript
import { MeetingAuctionService } from '@/lib/contract';

const service = new MeetingAuctionService('FUJI'); // or 'MAINNET'
await service.initialize(accountData, paraClient, signTransactionHook);
```

#### Key Methods

**createAuction**
```typescript
async createAuction(auctionData: AuctionCreationData): Promise<TransactionResult>
```

**placeBid**
```typescript
async placeBid(auctionId: number, bidAmount: string): Promise<TransactionResult>
```

**endAuction**
```typescript
async endAuction(auctionId: number): Promise<TransactionResult>
```

**getAuctionDetails**
```typescript
async getAuctionDetails(auctionId: number): Promise<AuctionData>
```

**getActiveAuctions**
```typescript
async getActiveAuctions(limit?: number): Promise<AuctionData[]>
```

### ApiService
Service for backend API communication.

#### Initialization
```typescript
import { ApiService } from '@/lib/api-service';

const apiService = new ApiService(
  process.env.NEXT_PUBLIC_BACKEND_URL,
  () => localStorage.getItem('auth_token')
);
```

#### Authentication Methods

**login**
```typescript
async login(credentials: LoginCredentials): Promise<AuthResponse>
```

**logout**
```typescript
async logout(): Promise<void>
```

**refreshToken**
```typescript
async refreshToken(): Promise<AuthResponse>
```

#### Auction Methods

**createAuction**
```typescript
async createAuction(auctionData: CreateAuctionRequest): Promise<AuctionResponse>
```

**getAuctions**
```typescript
async getAuctions(filters?: AuctionFilters): Promise<AuctionListResponse>
```

**getMyAuctions**
```typescript
async getMyAuctions(): Promise<AuctionListResponse>
```

#### Meeting Methods

**scheduleMeeting**
```typescript
async scheduleMeeting(request: ScheduleMeetingRequest): Promise<MeetingResponse>
```

**joinMeeting**
```typescript
async joinMeeting(meetingId: string, nftTokenId: number): Promise<MeetingAccessResponse>
```

**getMeetings**
```typescript
async getMeetings(): Promise<MeetingListResponse>
```

## 🌐 Backend API

### Base URL
- **Development**: `http://localhost:5009`
- **Production**: `https://api.entangle.club`

### Authentication Endpoints

#### POST /auth/login
Authenticate user with Twitter/email.

**Request:**
```json
{
  "provider": "twitter",
  "token": "twitter_oauth_token",
  "verifier": "oauth_verifier"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "jwt_token_here",
    "user": {
      "id": "user_id",
      "email": "user@example.com",
      "twitter_id": "twitter_username",
      "wallet_address": "0x..."
    }
  }
}
```

#### POST /auth/refresh
Refresh authentication token.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "new_jwt_token"
  }
}
```

### Auction Endpoints

#### POST /auctions
Create a new auction.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request:**
```json
{
  "title": "30-min Strategy Session",
  "description": "Discuss your business strategy",
  "duration": 30,
  "reserve_price": "0.1",
  "auction_duration": 7200,
  "event_date": "2024-02-01",
  "start_time": "14:00",
  "end_time": "14:30",
  "metadata": {
    "topics": ["strategy", "business"],
    "requirements": "Prepare questions in advance"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "auction_id": 123,
    "contract_auction_id": 456,
    "transaction_hash": "0x...",
    "status": "pending"
  }
}
```

#### GET /auctions
Get list of auctions.

**Query Parameters:**
- `status`: `active`, `ended`, `all`
- `limit`: Number of results (default: 20)
- `offset`: Pagination offset
- `host`: Filter by host address

**Response:**
```json
{
  "success": true,
  "data": {
    "auctions": [
      {
        "id": 123,
        "contract_id": 456,
        "title": "30-min Strategy Session",
        "host": {
          "name": "John Doe",
          "twitter_id": "johndoe",
          "profile_picture": "https://..."
        },
        "current_bid": "0.25",
        "reserve_price": "0.1",
        "end_time": "2024-01-15T16:00:00Z",
        "status": "active"
      }
    ],
    "total": 50,
    "has_more": true
  }
}
```

#### GET /auctions/:id
Get auction details.

**Response:**
```json
{
  "success": true,
  "data": {
    "auction": {
      "id": 123,
      "contract_id": 456,
      "title": "30-min Strategy Session",
      "description": "Detailed description...",
      "host": {
        "name": "John Doe",
        "twitter_id": "johndoe",
        "wallet_address": "0x...",
        "profile_picture": "https://..."
      },
      "bids": [
        {
          "bidder": "0x...",
          "amount": "0.25",
          "timestamp": "2024-01-15T14:30:00Z"
        }
      ],
      "current_bid": "0.25",
      "reserve_price": "0.1",
      "end_time": "2024-01-15T16:00:00Z",
      "status": "active",
      "metadata": {
        "ipfs_hash": "Qm...",
        "meeting_duration": 30
      }
    }
  }
}
```

### Meeting Endpoints

#### POST /meetings/schedule
Schedule a meeting after auction ends.

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "auction_id": 123,
  "meeting_time": "2024-01-20T14:00:00Z",
  "meeting_platform": "jitsi",
  "additional_notes": "Meeting link will be sent via email"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "meeting_id": "meeting_789",
    "access_hash": "secure_hash_123",
    "meeting_link": "https://meet.jit.si/entangle-meeting-789",
    "scheduled_time": "2024-01-20T14:00:00Z"
  }
}
```

#### POST /meetings/:id/join
Join a meeting using NFT.

**Headers:**
```
Authorization: Bearer <token>
```

**Request:**
```json
{
  "nft_token_id": 456,
  "burn_signature": "0x..." // Signature proving NFT ownership
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "meeting_link": "https://meet.jit.si/entangle-meeting-789?jwt=...",
    "access_granted": true,
    "meeting_info": {
      "host": "John Doe",
      "duration": 30,
      "start_time": "2024-01-20T14:00:00Z"
    }
  }
}
```

#### GET /meetings/my
Get user's meetings.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "meetings": [
      {
        "id": "meeting_789",
        "auction_id": 123,
        "title": "30-min Strategy Session",
        "role": "participant", // or "host"
        "status": "scheduled", // scheduled, completed, cancelled
        "scheduled_time": "2024-01-20T14:00:00Z",
        "nft_token_id": 456,
        "meeting_link": "https://meet.jit.si/entangle-meeting-789"
      }
    ]
  }
}
```

## 🔐 Authentication

### JWT Token Structure
```json
{
  "sub": "user_id",
  "email": "user@example.com",
  "twitter_id": "username",
  "wallet_address": "0x...",
  "iat": 1642680000,
  "exp": 1642766400
}
```

### Header Format
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## ❌ Error Handling

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "AUCTION_NOT_FOUND",
    "message": "Auction with ID 123 not found",
    "details": {
      "auction_id": 123,
      "timestamp": "2024-01-15T12:00:00Z"
    }
  }
}
```

### Common Error Codes

#### Authentication Errors
- `UNAUTHORIZED` (401): Invalid or missing token
- `TOKEN_EXPIRED` (401): JWT token has expired
- `INVALID_CREDENTIALS` (401): Login credentials are invalid

#### Auction Errors
- `AUCTION_NOT_FOUND` (404): Auction doesn't exist
- `AUCTION_ENDED` (400): Auction has already ended
- `BID_TOO_LOW` (400): Bid below minimum increment
- `INSUFFICIENT_FUNDS` (400): Not enough balance to bid

#### Meeting Errors
- `MEETING_NOT_SCHEDULED` (400): Meeting hasn't been scheduled yet
- `NFT_ALREADY_USED` (400): NFT has already been burned for access
- `INVALID_NFT_OWNER` (403): User doesn't own the required NFT

#### Smart Contract Errors
- `TRANSACTION_FAILED` (500): Blockchain transaction failed
- `GAS_ESTIMATION_FAILED` (500): Cannot estimate gas for transaction
- `NETWORK_ERROR` (503): Blockchain network is unreachable

## 🚦 Rate Limits

### API Rate Limits
- **Authentication**: 10 requests per minute per IP
- **Auction Creation**: 5 requests per hour per user
- **Bidding**: 60 requests per minute per user
- **General API**: 100 requests per minute per user

### Rate Limit Headers
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642680000
```

### Rate Limit Exceeded Response
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Try again later.",
    "details": {
      "retry_after": 60
    }
  }
}
```

## 💡 Examples

### Complete Auction Flow

#### 1. Create Auction
```typescript
// Frontend
const auctionService = new MeetingAuctionService('FUJI');
await auctionService.initialize(accountData, paraClient);

const result = await auctionService.createAuction({
  title: "30-min Strategy Session",
  duration: 30,
  reservePrice: "0.1",
  auctionDuration: 7200, // 2 hours in seconds
  eventDate: "2024-02-01",
  startTime: "14:00",
  endTime: "14:30"
});

console.log('Auction created:', result.transactionHash);
```

#### 2. Place Bid
```typescript
const bidResult = await auctionService.placeBid(123, "0.25");
console.log('Bid placed:', bidResult.transactionHash);
```

#### 3. End Auction
```typescript
const endResult = await auctionService.endAuction(123);
console.log('Auction ended, NFT minted:', endResult.nftTokenId);
```

#### 4. Schedule Meeting
```typescript
const meetingResult = await apiService.scheduleMeeting({
  auction_id: 123,
  meeting_time: "2024-01-20T14:00:00Z",
  meeting_platform: "jitsi"
});
console.log('Meeting scheduled:', meetingResult.meeting_link);
```

#### 5. Join Meeting
```typescript
const joinResult = await apiService.joinMeeting("meeting_789", 456);
console.log('Meeting access granted:', joinResult.meeting_link);
```

### Error Handling Example
```typescript
try {
  const result = await auctionService.placeBid(123, "0.05");
} catch (error) {
  if (error instanceof TransactionError) {
    console.error('Transaction failed:', error.transactionHash);
  } else if (error instanceof ValidationError) {
    console.error('Validation error:', error.message);
  } else {
    console.error('Unknown error:', error);
  }
}
```

### Using React Hooks
```typescript
import { useApi, useMeetingApi } from '@/lib/api-service';

function AuctionComponent() {
  const { loading, error, handleApiCall } = useApi();
  const { createAuction } = useMeetingApi();

  const handleCreateAuction = async (data) => {
    const result = await handleApiCall(
      () => createAuction(data),
      'Auction created successfully!',
      'Failed to create auction'
    );
    
    if (result) {
      // Handle success
    }
  };

  return (
    <div>
      {loading && <p>Creating auction...</p>}
      {error && <p>Error: {error}</p>}
      <button onClick={() => handleCreateAuction(auctionData)}>
        Create Auction
      </button>
    </div>
  );
}
```

---

## 📚 Additional Resources

- [Smart Contract Source Code](contracts/contracts/MeetingAuction.sol)
- [Frontend Service Implementation](frontend/lib/contract.ts)
- [API Service Implementation](frontend/lib/api-service.ts)
- [Type Definitions](frontend/types/)

For more detailed examples and implementation details, check the source code and other documentation files in the repository.
