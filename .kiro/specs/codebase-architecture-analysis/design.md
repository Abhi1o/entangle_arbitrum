# Design Document

## Overview

The Carpe Tempus platform is a full-stack decentralized application (dApp) built on Next.js 15 with React 19, integrating with the Avalanche blockchain through Para SDK and Viem. The architecture follows a modern JAMstack approach with server-side rendering, client-side state management, and blockchain integration.

### Technology Stack

**Frontend:**
- Next.js 15.2.4 (App Router)
- React 19
- TypeScript 5.9.2
- Tailwind CSS 3.4.17
- Radix UI components
- Para SDK 2.0.0-alpha.53 (wallet management)
- Viem 2.36.0 (blockchain interactions)
- Ethers.js 6.15.0 (legacy support)

**Backend:**
- Node.js/Express (inferred from API endpoints)
- PostgreSQL or similar (inferred from user/auction data)
- JWT authentication

**Blockchain:**
- Avalanche Fuji Testnet (primary)
- Avalanche Mainnet (production)
- Solidity smart contracts

**Infrastructure:**
- Vercel (deployment platform)
- Jitsi (video conferencing)
- IPFS (metadata storage)

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        UI[Next.js UI]
        Auth[Auth Context]
        State[React State]
    end
    
    subgraph "Integration Layer"
        Para[Para SDK]
        Viem[Viem Client]
        API[API Service]
    end
    
    subgraph "Backend Layer"
        Express[Express API]
        DB[(Database)]
        JWT[JWT Auth]
    end
    
    subgraph "Blockchain Layer"
        Contract[MeetingAuction Contract]
        AVAX[Avalanche Network]
    end
    
    subgraph "External Services"
        Jitsi[Jitsi Meetings]
        IPFS[IPFS Storage]
        Twitter[Twitter API]
    end
    
    UI --> Auth
    UI --> State
    Auth --> Para
    State --> Viem
    State --> API
    
    Para --> AVAX
    Viem --> Contract
    Contract --> AVAX
    
    API --> Express
    Express --> DB
    Express --> JWT
    Express --> Jitsi
    
    Para --> Twitter
    Contract --> IPFS
```

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Para
    participant AuthManager
    participant Backend
    participant Blockchain
    
    User->>UI: Connect Wallet
    UI->>Para: Initialize Para Client
    Para->>Blockchain: Connect Wallet
    Blockchain-->>Para: Wallet Connected
    Para-->>UI: Account Data
    
    UI->>AuthManager: Initialize Auth
    AuthManager->>Para: Get Verification Token
    Para-->>AuthManager: Verification Token
    
    AuthManager->>Backend: POST /api/auth/para-auth
    Backend->>Backend: Verify Token
    Backend->>Backend: Create/Update User
    Backend->>Backend: Generate JWT
    Backend-->>AuthManager: JWT Token + User Data
    
    AuthManager->>AuthManager: Store Token in localStorage
    AuthManager->>AuthManager: Start Periodic Verification (2 min)
    AuthManager-->>UI: Authentication Complete
    
    Note over AuthManager,Backend: Every 2 minutes
    AuthManager->>Backend: GET /api/auth/verify
    Backend->>Backend: Validate JWT
    Backend-->>AuthManager: Token Valid/Invalid
    
    alt Token Invalid
        AuthManager->>Para: Get New Verification Token
        Para-->>AuthManager: New Token
        AuthManager->>Backend: POST /api/auth/para-auth
        Backend-->>AuthManager: New JWT Token
    end
```

### Auction Creation Flow

```mermaid
sequenceDiagram
    participant Creator
    participant UI
    participant Viem
    participant Contract
    participant Backend
    participant IPFS
    
    Creator->>UI: Fill Auction Form
    UI->>UI: Validate Input
    
    UI->>IPFS: Upload Metadata
    IPFS-->>UI: IPFS Hash
    
    UI->>Viem: Prepare Transaction
    Viem->>Contract: createAuction(params)
    Contract->>Contract: Validate Parameters
    Contract->>Contract: Create Auction Record
    Contract->>Contract: Emit AuctionCreated Event
    Contract-->>Viem: Transaction Hash
    
    Viem->>Viem: Wait for Confirmation
    Viem-->>UI: Transaction Confirmed
    
    UI->>Backend: POST /api/auctions/created
    Backend->>Backend: Store Auction Data
    Backend->>Backend: Link to Creator
    Backend-->>UI: Auction Recorded
    
    UI->>Creator: Show Success + Auction ID
```

### Bidding Flow

```mermaid
sequenceDiagram
    participant Bidder
    participant UI
    participant Viem
    participant Contract
    participant PreviousBidder
    
    Bidder->>UI: Enter Bid Amount
    UI->>UI: Validate Bid > Current Highest
    
    UI->>Viem: Prepare Bid Transaction
    Viem->>Contract: placeBid(auctionId) + AVAX
    
    Contract->>Contract: Validate Auction Active
    Contract->>Contract: Validate Bid Amount
    Contract->>Contract: Store New Highest Bid
    
    alt Previous Bidder Exists
        Contract->>PreviousBidder: Refund Previous Bid
    end
    
    Contract->>Contract: Emit BidPlaced Event
    Contract-->>Viem: Transaction Hash
    
    Viem->>Viem: Wait for Confirmation
    Viem-->>UI: Bid Confirmed
    
    UI->>Bidder: Show Success Message
```

### NFT Burn and Meeting Access Flow

```mermaid
sequenceDiagram
    participant Winner
    participant UI
    participant Viem
    participant Contract
    participant Backend
    participant Jitsi
    
    Winner->>UI: Request Meeting Access
    UI->>Viem: Check NFT Ownership
    Viem->>Contract: ownerOf(tokenId)
    Contract-->>Viem: Owner Address
    
    alt Winner Owns NFT
        UI->>Winner: Show Burn NFT Option
        Winner->>UI: Confirm Burn
        
        UI->>Viem: Prepare Burn Transaction
        Viem->>Contract: burnNFT(tokenId)
        Contract->>Contract: Validate Ownership
        Contract->>Contract: Burn NFT
        Contract->>Contract: Emit NFTBurned Event
        Contract-->>Viem: Transaction Hash
        
        Viem-->>UI: Burn Confirmed
        
        UI->>Backend: POST /api/meetings/burn-nft-access
        Backend->>Backend: Verify Burn Transaction
        Backend->>Jitsi: Create Meeting Room
        Jitsi-->>Backend: Meeting URL
        Backend->>Backend: Store Meeting Data
        Backend-->>UI: Meeting URL
        
        UI->>Winner: Display Meeting Link
    else Winner Does Not Own NFT
        UI->>Winner: Show Error - NFT Not Owned
    end
```

## Components and Interfaces

### Core Context Providers

#### 1. ProfessionalAuthContext

**Location:** `frontend/contexts/ProfessionalAuthContext.tsx`

**Purpose:** Manages authentication state using a singleton pattern with single-check authentication system

**Key Features:**
- Single authentication check on app initialization
- Cached authentication state across all components
- Periodic token verification every 2 minutes
- Automatic token refresh before expiration
- No redundant API calls on page navigation

**State Interface:**
```typescript
interface AuthState {
  isWalletConnected: boolean;
  walletAddress: string | null;
  userInfo: any;
  walletType: string | null;
  isAuthenticated: boolean;
  user: any;
  token: string | null;
  isInitialized: boolean;
  isApiAvailable: boolean;
  lastCheck: number;
  twitterData: any;
}
```

**Methods:**
- `refreshAuth()`: Refreshes authentication token
- `logout()`: Clears all authentication data
- `getAuthToken()`: Returns current JWT token
- `isFullyAuthenticated()`: Checks wallet + backend authentication
- `isReady()`: Checks if authentication is initialized

#### 2. AuthManager (Singleton)

**Location:** `frontend/lib/auth-manager.ts`

**Purpose:** Centralized authentication state management with smart caching

**Key Features:**
- Singleton pattern prevents multiple instances
- Smart token validation (checks expiration before refresh)
- Cached Twitter data to avoid redundant API calls
- Periodic token verification with silent background refresh
- Automatic Para client storage for token refresh

**Critical Methods:**
```typescript
// Initialize authentication (called once on app load)
initializeAuth(
  walletConnected: boolean,
  walletAddress: string | null,
  userInfo: any,
  walletType: string | null,
  paraClient: any
): Promise<void>

// Smart refresh - only refreshes if token is expired
refreshAuth(): Promise<boolean>

// Periodic verification (every 2 minutes)
private verifyTokenPeriodically(): Promise<void>

// Silent token refresh using Para auth
private refreshTokenWithParaAuth(): Promise<void>
```

### Service Layer

#### 1. ApiService (Singleton)

**Location:** `frontend/lib/api-service.ts`

**Purpose:** Centralized API communication with caching and error handling

**Key Features:**
- Singleton pattern for consistent instance
- Request caching (30-second TTL for GET requests)
- Automatic JWT token injection
- Graceful fallback for missing endpoints
- Mock token generation for development

**Endpoint Categories:**

**Authentication:**
- `POST /api/auth/para-auth` - Basic Para authentication
- `POST /api/auth/import-session` - Full session import
- `GET /api/auth/verify` - Token verification

**Auctions:**
- `POST /api/auctions/created` - Record auction creation
- `GET /api/auctions/active` - Get active auctions
- `GET /api/auctions/user` - Get user's auctions

**Meetings:**
- `GET /api/meetings/my-meetings` - Get creator's meetings
- `GET /api/meetings/my-auction-nfts` - Get winner's NFTs
- `POST /api/meetings/access-winner-meeting` - Verify winner access
- `POST /api/meetings/burn-nft-access` - Burn NFT for access

**System:**
- `GET /health` - Health check

#### 2. MeetingAuctionService

**Location:** `frontend/lib/contract/` (modular structure)

**Purpose:** Blockchain interaction layer using Viem

**Key Features:**
- Network configuration (Fuji/Avalanche)
- Transaction preparation and signing
- Event listening and parsing
- Error handling with custom error types
- Gas estimation and optimization

**Core Methods:**
```typescript
// Initialize with Para wallet
initialize(options: {
  accountData: any;
  paraClient?: any;
  signTransactionHook?: any;
}): Promise<boolean>

// Auction operations
createAuction(params: CreateAuctionParams): Promise<TransactionResult>
placeBid(auctionId: bigint, bidAmount: string): Promise<TransactionResult>
endAuction(auctionId: bigint): Promise<TransactionResult>
withdrawBid(auctionId: bigint): Promise<TransactionResult>

// Read operations
getAuction(auctionId: bigint): Promise<AuctionData>
getActiveAuctions(startId: bigint, limit: bigint): Promise<bigint[]>
getAuctionCounter(): Promise<bigint>
```

#### 3. SessionManager (Singleton)

**Location:** `frontend/lib/session-manager.ts`

**Purpose:** Manages Para session and verification codes

**Key Features:**
- Session data persistence in localStorage
- Verification code storage and retrieval
- Two-step authentication (basic auth → full session)
- Session validation (24-hour expiry)

**Methods:**
```typescript
// Complete authentication flow
authenticateWithPara(paraClient: any, walletAddress: string): Promise<BackendSessionResponse | null>

// Token management
setAuthToken(token: string): void
getAuthToken(): string | null
clearAuthToken(): void

// Verification code management
setVerificationCode(code: string): void
getVerificationCode(): string | null
clearVerificationCode(): void
hasVerificationCode(): boolean

// Session management
getStoredSession(): SessionData | null
clearStoredSession(): void
```

### Custom Hooks

#### 1. useAuth

**Location:** `frontend/hooks/use-auth.tsx`

**Purpose:** Primary authentication hook for components

**Returns:**
```typescript
{
  // Authentication state
  isLoggedIn: boolean;
  isAuthenticated: boolean;
  isApiAvailable: boolean;
  
  // Wallet information
  walletAddress: string | null;
  userInfo: any;
  walletType: string | null;
  account: AccountData;
  
  // Backend session
  backendSession: BackendSessionResponse | null;
  authStatus: AuthStatus;
  
  // Loading states
  isSessionSyncing: boolean;
  isHydrated: boolean;
  
  // User metadata
  twitterData: TwitterData | null;
  
  // Methods
  authenticateWithPara: () => Promise<boolean>;
  refreshAuth: () => Promise<boolean>;
  clearSession: () => void;
  getAuthToken: () => string | null;
  triggerUserMetadataFetching: () => Promise<void>;
}
```

#### 2. useMeetingAuction

**Location:** `frontend/hooks/useMeetingAuction.ts`

**Purpose:** Manages MeetingAuctionService lifecycle

**Returns:**
```typescript
{
  service: MeetingAuctionService | null;
  isInitialized: boolean;
  error: string | null;
  isLoggedIn: boolean;
  account: AccountData;
  isPending: boolean;
}
```

#### 3. useViemAuction

**Location:** `frontend/hooks/useViemAuction.ts`

**Purpose:** High-level auction operations with loading states

**Returns:**
```typescript
{
  service: MeetingAuctionService | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  networkConfig: NetworkConfig;
  isWalletConnected: boolean;
  walletAddress: string | null;
  
  // Operations
  createAuction: (params: CreateAuctionParams) => Promise<TransactionResult>;
  placeBid: (params: BidParams) => Promise<TransactionResult>;
  endAuction: (auctionId: number) => Promise<TransactionResult>;
  withdrawBid: (auctionId: number) => Promise<TransactionResult>;
  
  // Queries
  getAuction: (auctionId: number) => Promise<AuctionData | null>;
  getActiveAuctions: (limit: number) => Promise<bigint[]>;
  getAuctionCounter: () => Promise<bigint | null>;
  
  clearError: () => void;
  account: AccountData;
}
```

### Page Components

#### 1. Home Page

**Location:** `frontend/app/page.tsx`

**Sections:**
- Hero - Main landing section with logo animation
- MMSection - Moments/meetings showcase
- Trending - Trending creators display
- StepsSection - How it works (bento grid)
- Testimonial - User testimonials
- FeaturesShowcase - Platform features
- SecurityTrust - Security information
- FAQ - Frequently asked questions
- Footer - Site footer

#### 2. Dashboard

**Location:** `frontend/app/dashboard/page.tsx`

**Features:**
- User's created auctions
- Active bids
- Won auctions
- Scheduled meetings
- NFT collection

#### 3. Marketplace

**Location:** `frontend/app/market-place/page.tsx`

**Features:**
- Active auction grid
- Search and filter
- Creator profiles
- Auction cards with real-time updates

#### 4. Create Event

**Location:** `frontend/app/create-event/page.tsx`

**Features:**
- Auction creation form
- IPFS metadata upload
- Transaction signing
- Success confirmation

#### 5. Meeting Room

**Location:** `frontend/app/meeting/[roomId]/page.tsx`

**Features:**
- Jitsi integration
- NFT burn verification
- Access control
- Meeting controls

## Data Models

### User Model

```typescript
interface User {
  id: number;
  paraUserId: string;
  email?: string;
  walletAddress: string;
  hasWallet: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### Auction Model

```typescript
interface Auction {
  id: string; // Blockchain auction ID
  title: string;
  description: string;
  creatorWallet: string;
  reservePrice: number; // in AVAX
  duration: number; // in blocks
  meetingDuration: number; // in minutes
  status: 'active' | 'ended' | 'cancelled';
  createdAt: Date;
  endBlock: number;
  highestBid?: number;
  highestBidder?: string;
  transactionHash: string;
  metadataIPFS: string;
  nftTokenId?: string;
}
```

### Meeting Model

```typescript
interface Meeting {
  id: number;
  auctionId: string;
  title: string;
  meetingUrl: string;
  scheduledAt: Date;
  status: 'active' | 'completed' | 'cancelled';
  creatorWallet: string;
  winnerWallet: string;
  nftTokenId: string;
  burnTransactionHash?: string;
  createdAt: Date;
}
```

### NFT Model

```typescript
interface NFT {
  tokenId: string;
  auctionId: string;
  ownerWallet: string;
  title: string;
  metadataIPFS: string;
  mintedAt: Date;
  burnedAt?: Date;
  canBurnForMeeting: boolean;
}
```

### Twitter Data Model

```typescript
interface TwitterData {
  username: string;
  displayName: string;
  profileImageUrl: string;
  followersCount: number;
  followingCount: number;
  tweetCount: number;
  bio: string;
  verified: boolean;
  twitterId: string;
  source: string;
  timestamp: Date;
}
```

## Error Handling

### Custom Error Types

```typescript
// Para wallet errors
class ParaWalletError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParaWalletError';
  }
}

// Viem auction errors
class ViemAuctionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ViemAuctionError';
  }
}

// Transaction errors
class TransactionError extends Error {
  constructor(message: string, public transactionHash?: string) {
    super(message);
    this.name = 'TransactionError';
  }
}
```

### Error Handling Strategy

1. **Blockchain Errors:**
   - User rejection: Show cancellation message
   - Insufficient funds: Display required amount
   - Network errors: Offer retry option
   - Contract revert: Parse revert reason

2. **API Errors:**
   - 401 Unauthorized: Trigger re-authentication
   - 403 Forbidden: Refresh token
   - 404 Not Found: Use fallback data
   - 500 Server Error: Show error message

3. **Validation Errors:**
   - Client-side validation before submission
   - Server-side validation with detailed messages
   - Form field-level error display

## Testing Strategy

### Unit Testing

**Target Coverage:** Core business logic and utilities

**Test Files:**
- `lib/auth-manager.test.ts` - Authentication logic
- `lib/api-service.test.ts` - API service methods
- `lib/session-manager.test.ts` - Session management
- `hooks/use-auth.test.tsx` - Authentication hook
- `hooks/useViemAuction.test.tsx` - Auction operations

### Integration Testing

**Target Coverage:** Component interactions and API flows

**Test Scenarios:**
- Complete authentication flow
- Auction creation end-to-end
- Bidding and refund process
- NFT burn and meeting access
- Dashboard data loading

### E2E Testing

**Target Coverage:** Critical user journeys

**Test Scenarios:**
- User registration and wallet connection
- Create auction → Place bid → End auction → Access meeting
- Multiple bidders competing
- Token refresh during long session
- Error recovery flows

### Performance Testing

**Metrics:**
- Page load time < 2 seconds
- Time to interactive < 3 seconds
- API response time < 500ms
- Blockchain transaction confirmation < 30 seconds

## Security Considerations

### Authentication Security

1. **JWT Token Management:**
   - Tokens stored in localStorage (not cookies to avoid CSRF)
   - Short expiration time (24 hours)
   - Automatic refresh before expiration
   - Secure token generation on backend

2. **Wallet Security:**
   - Private keys never leave Para SDK
   - Transaction signing in secure enclave
   - User confirmation for all transactions

3. **API Security:**
   - Bearer token authentication
   - Rate limiting on all endpoints
   - Input validation and sanitization
   - CORS configuration

### Smart Contract Security

1. **Access Control:**
   - Only auction host can end auction
   - Only NFT owner can burn NFT
   - Reentrancy guards on all state-changing functions

2. **Fund Security:**
   - Automatic refunds for outbid bidders
   - Pull payment pattern for withdrawals
   - No direct ETH transfers to users

3. **Data Validation:**
   - Reserve price > 0
   - Duration > 0
   - Meeting duration > 0
   - Auction must be active for bids

## Performance Optimization

### Code Splitting

**Strategy:** Route-based and component-based splitting

**Implementation:**
```javascript
// next.config.mjs
optimization: {
  splitChunks: {
    chunks: 'all',
    cacheGroups: {
      para: { /* Para SDK */ },
      ethers: { /* Ethers.js */ },
      reactQuery: { /* React Query */ },
      radix: { /* Radix UI */ },
      charts: { /* Chart libraries */ },
      forms: { /* Form libraries */ },
      utils: { /* Utility libraries */ }
    }
  }
}
```

### Caching Strategy

1. **API Response Caching:**
   - GET requests cached for 30 seconds
   - Cache invalidation on mutations
   - Per-user cache keys

2. **Static Asset Caching:**
   - Images optimized with Next.js Image
   - Font preloading
   - CSS critical path optimization

3. **Blockchain Data Caching:**
   - Auction data cached until block update
   - NFT ownership cached for 1 minute
   - Event logs cached per block range

### Lazy Loading

1. **Component Lazy Loading:**
   - Below-the-fold components
   - Modal dialogs
   - Heavy chart components

2. **Image Lazy Loading:**
   - Native lazy loading for images
   - Placeholder blur effect
   - Responsive image sizes

3. **Route Prefetching:**
   - Next.js automatic prefetching
   - Manual prefetch for critical routes

## Deployment Architecture

### Vercel Deployment

**Configuration:**
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "framework": "nextjs",
  "regions": ["iad1"],
  "env": {
    "NEXT_PUBLIC_PARA_API_KEY": "@para-api-key",
    "NEXT_PUBLIC_AVALANCHE_RPC_URL": "@avalanche-rpc",
    "NEXT_PUBLIC_BACKEND_URL": "@backend-url"
  }
}
```

### Environment Variables

**Required:**
- `NEXT_PUBLIC_PARA_API_KEY` - Para SDK API key
- `NEXT_PUBLIC_AVALANCHE_RPC_URL` - Avalanche RPC endpoint
- `NEXT_PUBLIC_SEPOLIA_RPC_URL` - Sepolia RPC endpoint (testing)
- `NEXT_PUBLIC_BACKEND_URL` - Backend API URL

**Optional:**
- `NEXT_PUBLIC_JITSI_DOMAIN` - Custom Jitsi domain
- `NEXT_PUBLIC_IPFS_GATEWAY` - IPFS gateway URL

### CI/CD Pipeline

**Stages:**
1. Lint and type check
2. Run unit tests
3. Build application
4. Run integration tests
5. Deploy to preview (PR)
6. Deploy to production (main branch)

### Monitoring and Logging

**Tools:**
- Vercel Analytics for performance
- Sentry for error tracking
- Custom logging for blockchain events
- API request logging

**Metrics:**
- Page load times
- API response times
- Transaction success rates
- Error rates by type
- User authentication success rate
