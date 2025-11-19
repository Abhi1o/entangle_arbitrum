# Architecture Diagrams

This document provides comprehensive visual representations of the Carpe Tempus platform architecture, including system architecture, authentication flows, auction lifecycle, and component hierarchy.

## Table of Contents

1. [High-Level System Architecture](#high-level-system-architecture)
2. [Detailed Authentication Flow](#detailed-authentication-flow)
3. [Auction Lifecycle Sequence](#auction-lifecycle-sequence)
4. [Component Hierarchy](#component-hierarchy)

---

## 1. High-Level System Architecture

This diagram shows the overall system architecture with all major layers and their interactions.

```mermaid
graph TB
    subgraph "Client Layer - Next.js 15 App"
        UI[UI Components<br/>React 19 + Tailwind]
        Pages[Page Routes<br/>App Router]
        Contexts[Context Providers<br/>Auth, State]
        Hooks[Custom Hooks<br/>useAuth, useViemAuction]
    end
    
    subgraph "Integration Layer"
        ParaSDK[Para SDK 2.0<br/>Wallet Management]
        ViemClient[Viem 2.36<br/>Blockchain Client]
        ApiService[API Service<br/>Singleton Pattern]
        SessionMgr[Session Manager<br/>Token Management]
        AuthMgr[Auth Manager<br/>Singleton Pattern]
    end
    
    subgraph "Backend Services"
        Express[Express API Server<br/>Node.js]
        AuthAPI[Auth Endpoints<br/>JWT Generation]
        AuctionAPI[Auction Endpoints<br/>CRUD Operations]
        MeetingAPI[Meeting Endpoints<br/>Access Control]
        Database[(PostgreSQL<br/>User & Auction Data)]
    end
    
    subgraph "Blockchain Layer - Avalanche"
        Contract[MeetingAuction.sol<br/>Smart Contract]
        FujiNet[Fuji Testnet<br/>Chain ID: 43113]
        MainNet[Avalanche Mainnet<br/>Chain ID: 43114]
    end
    
    subgraph "External Services"
        Jitsi[Jitsi Meet<br/>Video Conferencing]
        IPFS[IPFS<br/>Metadata Storage]
        Twitter[Twitter API<br/>Profile Data]
    end
    
    %% Client Layer Connections
    UI --> Pages
    Pages --> Contexts
    Contexts --> Hooks
    
    %% Integration Layer Connections
    Hooks --> ParaSDK
    Hooks --> ViemClient
    Hooks --> ApiService
    Contexts --> AuthMgr
    AuthMgr --> SessionMgr
    
    %% Para SDK Connections
    ParaSDK --> Twitter
    ParaSDK --> FujiNet
    ParaSDK --> MainNet
    
    %% Viem Connections
    ViemClient --> Contract
    Contract --> FujiNet
    Contract --> MainNet
    
    %% API Service Connections
    ApiService --> Express
    SessionMgr --> Express
    
    %% Backend Connections
    Express --> AuthAPI
    Express --> AuctionAPI
    Express --> MeetingAPI
    AuthAPI --> Database
    AuctionAPI --> Database
    MeetingAPI --> Database
    MeetingAPI --> Jitsi
    
    %% Contract to IPFS
    Contract -.->|Metadata URI| IPFS
    
    %% Styling
    classDef clientStyle fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    classDef integrationStyle fill:#fff3e0,stroke:#e65100,stroke-width:2px
    classDef backendStyle fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    classDef blockchainStyle fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    classDef externalStyle fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    
    class UI,Pages,Contexts,Hooks clientStyle
    class ParaSDK,ViemClient,ApiService,SessionMgr,AuthMgr integrationStyle
    class Express,AuthAPI,AuctionAPI,MeetingAPI,Database backendStyle
    class Contract,FujiNet,MainNet blockchainStyle
    class Jitsi,IPFS,Twitter externalStyle
```

### Architecture Overview

**Client Layer:**
- Built with Next.js 15 using the App Router architecture
- React 19 components with TypeScript for type safety
- Tailwind CSS for styling with Radix UI component library
- Context providers manage global state (authentication, wallet)
- Custom hooks encapsulate business logic and API interactions

**Integration Layer:**
- Para SDK handles wallet connection and transaction signing
- Viem provides type-safe blockchain interactions
- API Service singleton manages HTTP requests with caching
- Auth Manager singleton handles authentication state
- Session Manager persists tokens and verification codes

**Backend Services:**
- Express.js API server with RESTful endpoints
- JWT-based authentication with token refresh
- PostgreSQL database for user profiles and auction metadata
- Jitsi integration for meeting room creation

**Blockchain Layer:**
- Solidity smart contract deployed on Avalanche
- Supports both Fuji testnet and mainnet
- Handles auction logic, bidding, and NFT minting
- IPFS integration for metadata storage

---

## 2. Detailed Authentication Flow

This diagram illustrates the complete authentication process from wallet connection to periodic token verification.

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant UI as Next.js UI
    participant AuthCtx as ProfessionalAuthContext
    participant AuthMgr as AuthManager Singleton
    participant Para as Para SDK
    participant SessionMgr as SessionManager
    participant Backend as Express API
    participant DB as Database
    participant Blockchain as Avalanche Network
    
    %% Initial App Load
    Note over User,Blockchain: App Initialization
    User->>UI: Opens Application
    UI->>AuthCtx: Initialize Context
    AuthCtx->>AuthMgr: getInstance()
    AuthMgr-->>AuthCtx: Singleton Instance
    
    %% Wallet Connection
    Note over User,Blockchain: Wallet Connection Phase
    User->>UI: Click "Connect Wallet"
    UI->>Para: initParaClient()
    Para->>Para: Initialize SDK
    Para-->>UI: Para Client Ready
    
    UI->>Para: connectWallet()
    Para->>Blockchain: Request Wallet Connection
    Blockchain-->>User: Show Wallet Prompt
    User->>Blockchain: Approve Connection
    Blockchain-->>Para: Wallet Connected
    Para-->>UI: Account Data + Address
    
    %% Authentication with Backend
    Note over User,Blockchain: Backend Authentication Phase
    UI->>AuthMgr: initializeAuth(walletData, paraClient)
    AuthMgr->>Para: getVerificationToken()
    Para->>Para: Generate Signed Token
    Para-->>AuthMgr: Verification Token
    
    AuthMgr->>SessionMgr: setVerificationCode(token)
    SessionMgr->>SessionMgr: Store in localStorage
    
    AuthMgr->>Backend: POST /api/auth/para-auth
    Note right of Backend: {verificationToken, walletAddress}
    Backend->>Para: Verify Token Signature
    Para-->>Backend: Token Valid
    
    Backend->>DB: findOrCreateUser(walletAddress)
    DB-->>Backend: User Record
    Backend->>Backend: Generate JWT Token
    Backend-->>AuthMgr: {token, user, twitterData}
    
    AuthMgr->>SessionMgr: setAuthToken(jwt)
    SessionMgr->>SessionMgr: Store in localStorage
    AuthMgr->>AuthMgr: Cache Twitter Data
    AuthMgr->>AuthMgr: Start Periodic Verification
    AuthMgr-->>AuthCtx: Authentication Complete
    AuthCtx-->>UI: Update State
    UI-->>User: Show Authenticated UI
    
    %% Periodic Token Verification
    Note over User,Blockchain: Periodic Verification (Every 2 Minutes)
    loop Every 2 Minutes
        AuthMgr->>AuthMgr: verifyTokenPeriodically()
        AuthMgr->>Backend: GET /api/auth/verify
        Note right of Backend: Bearer: JWT Token
        
        alt Token Valid
            Backend->>Backend: Validate JWT
            Backend-->>AuthMgr: {valid: true}
            AuthMgr->>AuthMgr: Continue Session
        else Token Expired/Invalid
            Backend-->>AuthMgr: {valid: false}
            AuthMgr->>Para: getVerificationToken()
            Para-->>AuthMgr: New Verification Token
            AuthMgr->>Backend: POST /api/auth/para-auth
            Backend-->>AuthMgr: New JWT Token
            AuthMgr->>SessionMgr: setAuthToken(newJWT)
            AuthMgr->>AuthMgr: Update Cache
        end
    end
    
    %% Logout Flow
    Note over User,Blockchain: Logout Phase
    User->>UI: Click "Logout"
    UI->>AuthMgr: logout()
    AuthMgr->>SessionMgr: clearAuthToken()
    SessionMgr->>SessionMgr: Remove from localStorage
    AuthMgr->>SessionMgr: clearVerificationCode()
    AuthMgr->>AuthMgr: Clear Cache
    AuthMgr->>AuthMgr: Stop Periodic Verification
    AuthMgr-->>AuthCtx: Logout Complete
    AuthCtx-->>UI: Update State
    UI-->>User: Show Unauthenticated UI
```

### Authentication Flow Details

**Phase 1: Wallet Connection**
- User initiates wallet connection through Para SDK
- Para SDK communicates with Avalanche network
- User approves connection in wallet interface
- Account data and address returned to application

**Phase 2: Backend Authentication**
- Auth Manager requests verification token from Para SDK
- Verification token is cryptographically signed by wallet
- Backend verifies token signature with Para
- User record created/updated in database
- JWT token generated and returned to client

**Phase 3: Session Management**
- JWT token stored in localStorage via Session Manager
- Twitter data cached to avoid redundant API calls
- Periodic verification started (2-minute intervals)
- Authentication state propagated through Context

**Phase 4: Token Refresh**
- Every 2 minutes, token validity checked with backend
- If expired, new verification token obtained from Para
- Silent re-authentication without user interaction
- New JWT token stored and cache updated

**Phase 5: Logout**
- All tokens cleared from localStorage
- Cached data removed from memory
- Periodic verification stopped
- UI updated to unauthenticated state

---

## 3. Auction Lifecycle Sequence

This diagram shows the complete lifecycle of an auction from creation through bidding to NFT minting and meeting access.

```mermaid
sequenceDiagram
    autonumber
    participant Creator
    participant UI as Next.js UI
    participant Viem as Viem Client
    participant Contract as MeetingAuction.sol
    participant Backend as Express API
    participant IPFS
    participant Bidder1 as Bidder 1
    participant Bidder2 as Bidder 2
    participant Winner
    participant Jitsi
    
    %% Auction Creation
    Note over Creator,Jitsi: Phase 1: Auction Creation
    Creator->>UI: Fill Auction Form
    Note right of Creator: Title, Description<br/>Reserve Price, Duration<br/>Meeting Duration
    UI->>UI: Validate Input
    
    UI->>IPFS: Upload Metadata JSON
    Note right of IPFS: {title, description,<br/>creator, image}
    IPFS-->>UI: IPFS Hash (CID)
    
    UI->>Viem: prepareTransaction(createAuction)
    Note right of Viem: Parameters:<br/>- reservePrice<br/>- duration<br/>- metadataURI
    Viem->>Contract: createAuction(params)
    Contract->>Contract: Validate Parameters
    Contract->>Contract: Increment auctionCounter
    Contract->>Contract: Store Auction Data
    Contract->>Contract: Calculate endBlock
    Contract->>Contract: Emit AuctionCreated Event
    Note right of Contract: Event: AuctionCreated<br/>(auctionId, creator,<br/>reservePrice, endBlock)
    Contract-->>Viem: Transaction Hash
    
    Viem->>Viem: Wait for Confirmation
    Viem-->>UI: Transaction Confirmed
    
    UI->>Backend: POST /api/auctions/created
    Note right of Backend: {auctionId, txHash,<br/>metadata, creator}
    Backend->>Backend: Store Auction Record
    Backend-->>UI: Auction Saved
    UI-->>Creator: Show Success + Auction ID
    
    %% Bidding Phase
    Note over Creator,Jitsi: Phase 2: Bidding Process
    Bidder1->>UI: View Auction Details
    UI->>Viem: getAuction(auctionId)
    Viem->>Contract: Read Auction Data
    Contract-->>Viem: Auction Details
    Viem-->>UI: Display Auction Info
    
    Bidder1->>UI: Place Bid (0.5 AVAX)
    UI->>UI: Validate Bid > Reserve Price
    UI->>Viem: prepareTransaction(placeBid)
    Viem->>Contract: placeBid(auctionId) + 0.5 AVAX
    Contract->>Contract: Validate Auction Active
    Contract->>Contract: Validate Bid Amount
    Contract->>Contract: Update highestBid
    Contract->>Contract: Update highestBidder
    Contract->>Contract: Emit BidPlaced Event
    Note right of Contract: Event: BidPlaced<br/>(auctionId, bidder,<br/>amount)
    Contract-->>Viem: Transaction Hash
    Viem-->>UI: Bid Confirmed
    UI-->>Bidder1: Bid Successful
    
    %% Second Bid with Refund
    Bidder2->>UI: Place Higher Bid (1.0 AVAX)
    UI->>Viem: prepareTransaction(placeBid)
    Viem->>Contract: placeBid(auctionId) + 1.0 AVAX
    Contract->>Contract: Validate Bid > Current Highest
    Contract->>Contract: Store New Highest Bid
    Contract->>Bidder1: Refund Previous Bid (0.5 AVAX)
    Note right of Contract: Automatic refund<br/>to previous bidder
    Contract->>Contract: Emit BidPlaced Event
    Contract-->>Viem: Transaction Hash
    Viem-->>UI: Bid Confirmed
    UI-->>Bidder2: Bid Successful
    UI-->>Bidder1: Notification: Outbid
    
    %% Auction Ending
    Note over Creator,Jitsi: Phase 3: Auction Ending & NFT Minting
    Creator->>UI: End Auction (After Duration)
    UI->>Viem: prepareTransaction(endAuction)
    Viem->>Contract: endAuction(auctionId)
    Contract->>Contract: Validate Auction Ended
    Contract->>Contract: Validate Has Winner
    Contract->>Contract: Mark Auction as Ended
    Contract->>Contract: Mint NFT to Winner
    Note right of Contract: ERC721 mint<br/>tokenId = auctionId
    Contract->>Contract: Transfer Funds to Creator
    Contract->>Contract: Emit AuctionEnded Event
    Note right of Contract: Event: AuctionEnded<br/>(auctionId, winner,<br/>finalBid, tokenId)
    Contract->>Contract: Emit NFTMinted Event
    Note right of Contract: Event: NFTMinted<br/>(tokenId, winner,<br/>metadataURI)
    Contract-->>Viem: Transaction Hash
    Viem-->>UI: Auction Ended
    UI-->>Creator: Funds Transferred
    UI-->>Bidder2: NFT Minted to Wallet
    
    %% Meeting Access
    Note over Creator,Jitsi: Phase 4: NFT Burn & Meeting Access
    Winner->>UI: Request Meeting Access
    UI->>Viem: ownerOf(tokenId)
    Viem->>Contract: Check NFT Ownership
    Contract-->>Viem: Owner Address
    Viem-->>UI: Ownership Confirmed
    
    UI-->>Winner: Show Burn NFT Option
    Winner->>UI: Confirm Burn NFT
    UI->>Viem: prepareTransaction(burnNFT)
    Viem->>Contract: burnNFT(tokenId)
    Contract->>Contract: Validate Ownership
    Contract->>Contract: Burn NFT (ERC721)
    Contract->>Contract: Mark Meeting as Accessible
    Contract->>Contract: Emit NFTBurned Event
    Note right of Contract: Event: NFTBurned<br/>(tokenId, owner,<br/>auctionId)
    Contract-->>Viem: Transaction Hash
    Viem-->>UI: Burn Confirmed
    
    UI->>Backend: POST /api/meetings/burn-nft-access
    Note right of Backend: {tokenId, txHash,<br/>auctionId}
    Backend->>Backend: Verify Burn Transaction
    Backend->>Jitsi: Create Meeting Room
    Jitsi-->>Backend: Meeting URL + Room ID
    Backend->>Backend: Store Meeting Record
    Backend-->>UI: Meeting URL
    
    UI-->>Winner: Display Meeting Link
    UI-->>Creator: Notify Meeting Scheduled
    
    Winner->>Jitsi: Join Meeting
    Creator->>Jitsi: Join Meeting
    Note over Winner,Creator: Video Conference Active
```

### Auction Lifecycle Phases

**Phase 1: Auction Creation**
1. Creator fills auction form with parameters
2. Metadata uploaded to IPFS for decentralized storage
3. Smart contract transaction creates auction on-chain
4. Auction data stored in backend database
5. Auction appears in marketplace

**Phase 2: Bidding Process**
6. Bidders view auction details from smart contract
7. First bidder places bid above reserve price
8. Bid stored in contract, funds held in escrow
9. Second bidder places higher bid
10. Previous bidder automatically refunded
11. New highest bid recorded

**Phase 3: Auction Ending & NFT Minting**
12. Creator or anyone can end auction after duration
13. Contract validates auction has ended
14. NFT minted to winner's wallet address
15. Auction funds transferred to creator
16. Events emitted for indexing

**Phase 4: Meeting Access**
17. Winner requests meeting access
18. Contract verifies NFT ownership
19. Winner burns NFT to unlock meeting
20. Backend creates Jitsi meeting room
21. Meeting URL provided to both parties
22. Video conference initiated

---

## 4. Component Hierarchy

This diagram shows the React component structure and data flow throughout the application.

```mermaid
graph TD
    subgraph "Root Layout"
        RootLayout[layout.tsx<br/>Root Layout]
        ThemeProvider[ThemeProvider<br/>Dark/Light Mode]
        ParaProvider[ParaProvider<br/>Para SDK Context]
        AuthContext[ProfessionalAuthContext<br/>Auth State]
    end
    
    subgraph "Page Components"
        HomePage[page.tsx<br/>Home Page]
        Dashboard[dashboard/page.tsx<br/>User Dashboard]
        Marketplace[market-place/page.tsx<br/>Marketplace]
        CreateEvent[create-event/page.tsx<br/>Create Auction]
        EventDetail[event/[id]/page.tsx<br/>Auction Details]
        MeetingRoom[meeting/[roomId]/page.tsx<br/>Video Conference]
        NFTsPage[nfts/page.tsx<br/>NFT Collection]
    end
    
    subgraph "Home Page Sections"
        Hero[Hero<br/>Landing Section]
        MMSection[MMSection<br/>Moments/Meetings]
        Trending[Trending<br/>Trending Creators]
        Steps[StepsSection<br/>How It Works]
        Features[FeaturesShowcase<br/>Platform Features]
        FAQ[FAQ<br/>Questions]
    end
    
    subgraph "Dashboard Components"
        UserProfile[UserAccountMenu<br/>Profile Display]
        AuctionList[AuctionGrid<br/>User's Auctions]
        MeetingList[Meeting List<br/>Scheduled Meetings]
        NFTList[NFTList<br/>Owned NFTs]
    end
    
    subgraph "Marketplace Components"
        AuctionGrid[AuctionGrid<br/>Active Auctions]
        AuctionCard[AuctionCard<br/>Individual Auction]
        SearchFilter[Search & Filter<br/>Discovery Tools]
        TrendingCreators[TrendingCreatorCoins<br/>Popular Creators]
    end
    
    subgraph "Auction Components"
        AuctionDetails[Auction Details<br/>Full Information]
        BidForm[Bid Form<br/>Place Bid]
        BidHistory[Bid History<br/>Past Bids]
        EndAuctionBtn[EndAuctionButton<br/>End Auction]
        CancelModal[CancelAuctionModal<br/>Cancel Auction]
    end
    
    subgraph "NFT Components"
        MeetingNFT[MeetingNFT<br/>NFT Display]
        NFTBurnModal[NFTBurnModal<br/>Burn for Access]
        NFTCard[NFT Card<br/>Collection Item]
    end
    
    subgraph "Meeting Components"
        MeetingRoom[MeetingRoom<br/>Jitsi Integration]
        AccessModal[CreatorMeetingAccessModal<br/>Access Control]
        MeetingControls[Meeting Controls<br/>Audio/Video]
    end
    
    subgraph "Shared Components"
        AuthButton[AuthButton<br/>Connect Wallet]
        AuthGuard[AuthGuard<br/>Route Protection]
        ErrorPage[ErrorPage<br/>Error Display]
        LoadingState[Loading States<br/>Skeletons]
        EventCard[EventCard<br/>Reusable Card]
        DefaultDialog[DefaultDialog<br/>Modal Base]
    end
    
    subgraph "UI Components (Radix)"
        Button[Button]
        Card[Card]
        Dialog[Dialog]
        Form[Form]
        Input[Input]
        Select[Select]
        Toast[Toast]
        Avatar[Avatar]
        Badge[Badge]
    end
    
    subgraph "Custom Hooks"
        useAuth[useAuth<br/>Authentication]
        useViemAuction[useViemAuction<br/>Auction Operations]
        useMeetingAuction[useMeetingAuction<br/>Service Lifecycle]
        useCreatorTrading[useCreatorTrading<br/>Trading Logic]
        useWalletData[useWalletData<br/>Wallet Info]
    end
    
    subgraph "Services & Managers"
        AuthManager[AuthManager<br/>Singleton]
        ApiService[ApiService<br/>Singleton]
        SessionManager[SessionManager<br/>Singleton]
        MeetingAuctionService[MeetingAuctionService<br/>Blockchain]
        CreatorTokenService[CreatorTokenService<br/>Token Trading]
    end
    
    %% Root Layout Connections
    RootLayout --> ThemeProvider
    ThemeProvider --> ParaProvider
    ParaProvider --> AuthContext
    
    %% Page Connections
    AuthContext --> HomePage
    AuthContext --> Dashboard
    AuthContext --> Marketplace
    AuthContext --> CreateEvent
    AuthContext --> EventDetail
    AuthContext --> MeetingRoom
    AuthContext --> NFTsPage
    
    %% Home Page Connections
    HomePage --> Hero
    HomePage --> MMSection
    HomePage --> Trending
    HomePage --> Steps
    HomePage --> Features
    HomePage --> FAQ
    
    %% Dashboard Connections
    Dashboard --> UserProfile
    Dashboard --> AuctionList
    Dashboard --> MeetingList
    Dashboard --> NFTList
    
    %% Marketplace Connections
    Marketplace --> AuctionGrid
    AuctionGrid --> AuctionCard
    Marketplace --> SearchFilter
    Marketplace --> TrendingCreators
    
    %% Event Detail Connections
    EventDetail --> AuctionDetails
    EventDetail --> BidForm
    EventDetail --> BidHistory
    EventDetail --> EndAuctionBtn
    EventDetail --> CancelModal
    
    %% NFT Page Connections
    NFTsPage --> NFTList
    NFTList --> MeetingNFT
    MeetingNFT --> NFTBurnModal
    
    %% Meeting Room Connections
    MeetingRoom --> AccessModal
    MeetingRoom --> MeetingRoom
    MeetingRoom --> MeetingControls
    
    %% Shared Component Usage
    HomePage --> AuthButton
    Dashboard --> AuthGuard
    Marketplace --> EventCard
    CreateEvent --> Form
    EventDetail --> Dialog
    
    %% Hook Connections
    AuthContext -.->|provides| useAuth
    useAuth -.->|uses| AuthManager
    useViemAuction -.->|uses| MeetingAuctionService
    useMeetingAuction -.->|uses| MeetingAuctionService
    useAuth -.->|uses| ApiService
    useAuth -.->|uses| SessionManager
    
    %% Service Connections
    AuthManager -.->|singleton| ApiService
    AuthManager -.->|singleton| SessionManager
    MeetingAuctionService -.->|blockchain| ParaProvider
    
    %% UI Component Usage
    AuctionCard --> Card
    AuctionCard --> Button
    AuctionCard --> Badge
    BidForm --> Form
    BidForm --> Input
    BidForm --> Button
    NFTBurnModal --> Dialog
    NFTBurnModal --> Button
    AuthButton --> Button
    AuthButton --> Avatar
    
    %% Styling
    classDef layoutStyle fill:#e3f2fd,stroke:#1565c0,stroke-width:2px
    classDef pageStyle fill:#f3e5f5,stroke:#6a1b9a,stroke-width:2px
    classDef componentStyle fill:#fff3e0,stroke:#e65100,stroke-width:2px
    classDef hookStyle fill:#e8f5e9,stroke:#2e7d32,stroke-width:2px
    classDef serviceStyle fill:#fce4ec,stroke:#c2185b,stroke-width:2px
    classDef uiStyle fill:#f1f8e9,stroke:#558b2f,stroke-width:2px
    
    class RootLayout,ThemeProvider,ParaProvider,AuthContext layoutStyle
    class HomePage,Dashboard,Marketplace,CreateEvent,EventDetail,MeetingRoom,NFTsPage pageStyle
    class Hero,MMSection,Trending,Steps,Features,FAQ,UserProfile,AuctionList,MeetingList,NFTList,AuctionGrid,AuctionCard,SearchFilter,TrendingCreators,AuctionDetails,BidForm,BidHistory,EndAuctionBtn,CancelModal,MeetingNFT,NFTBurnModal,NFTCard,MeetingRoom,AccessModal,MeetingControls,AuthButton,AuthGuard,ErrorPage,LoadingState,EventCard,DefaultDialog componentStyle
    class useAuth,useViemAuction,useMeetingAuction,useCreatorTrading,useWalletData hookStyle
    class AuthManager,ApiService,SessionManager,MeetingAuctionService,CreatorTokenService serviceStyle
    class Button,Card,Dialog,Form,Input,Select,Toast,Avatar,Badge uiStyle
```

### Component Hierarchy Details

**Root Layout Layer:**
- `RootLayout`: Main application wrapper with metadata and fonts
- `ThemeProvider`: Manages dark/light theme switching
- `ParaProvider`: Initializes Para SDK and provides wallet context
- `ProfessionalAuthContext`: Manages authentication state globally

**Page Components:**
- **HomePage**: Landing page with marketing sections
- **Dashboard**: User's personal dashboard with auctions and meetings
- **Marketplace**: Browse and discover active auctions
- **CreateEvent**: Form to create new auctions
- **EventDetail**: Detailed view of specific auction with bidding
- **MeetingRoom**: Video conference interface with Jitsi
- **NFTsPage**: User's NFT collection display

**Feature Components:**
- **Auction Components**: Handle auction display, bidding, and management
- **NFT Components**: Display and manage NFT ownership and burning
- **Meeting Components**: Video conferencing and access control
- **Dashboard Components**: User profile and activity displays
- **Marketplace Components**: Discovery and browsing features

**Shared Components:**
- **AuthButton**: Wallet connection button
- **AuthGuard**: Protects routes requiring authentication
- **ErrorPage**: Standardized error display
- **EventCard**: Reusable auction card component
- **DefaultDialog**: Base modal component

**Custom Hooks:**
- **useAuth**: Authentication state and methods
- **useViemAuction**: High-level auction operations
- **useMeetingAuction**: Service lifecycle management
- **useCreatorTrading**: Token trading logic
- **useWalletData**: Wallet information retrieval

**Services & Managers:**
- **AuthManager**: Singleton managing authentication flow
- **ApiService**: Singleton for HTTP requests with caching
- **SessionManager**: Token and session persistence
- **MeetingAuctionService**: Blockchain interaction layer
- **CreatorTokenService**: Token trading operations

**UI Components:**
- Radix UI primitives for accessible, composable components
- Styled with Tailwind CSS
- Consistent design system across application

---

## Data Flow Patterns

### Authentication Data Flow
```
User Action → UI Component → useAuth Hook → AuthManager → 
SessionManager → ApiService → Backend → Database
                ↓
         AuthContext (Global State)
                ↓
         All Components (via useAuth)
```

### Blockchain Data Flow
```
User Action → UI Component → useViemAuction Hook → 
MeetingAuctionService → Viem Client → Smart Contract → 
Avalanche Network
                ↓
         Transaction Result
                ↓
         Backend API (Record Transaction)
                ↓
         UI Update (Optimistic + Confirmed)
```

### API Data Flow
```
Component → Custom Hook → ApiService → 
HTTP Request (with JWT) → Backend API → Database
                ↓
         Response Cache (30s TTL)
                ↓
         Component State Update
```

---

## Summary

These architecture diagrams provide a comprehensive visual representation of the Carpe Tempus platform:

1. **System Architecture**: Shows the layered architecture with clear separation of concerns between client, integration, backend, and blockchain layers.

2. **Authentication Flow**: Illustrates the sophisticated authentication system with Para wallet integration, JWT token management, and periodic verification.

3. **Auction Lifecycle**: Demonstrates the complete flow from auction creation through bidding, NFT minting, and meeting access with all participants and systems involved.

4. **Component Hierarchy**: Maps the React component structure showing how data flows from providers through hooks to UI components, with clear service layer separation.

These diagrams serve as essential documentation for:
- Onboarding new developers
- Understanding system interactions
- Planning feature additions
- Debugging complex flows
- Architectural decision-making
- System maintenance and scaling

All diagrams use Mermaid syntax for easy rendering in documentation tools and can be updated as the system evolves.
