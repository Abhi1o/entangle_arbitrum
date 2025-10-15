# 🎯 Entangle - App Overview & Fetchers

## 📱 What is Entangle?

**Entangle** is a **decentralized meeting marketplace** built on Avalanche blockchain where people can auction their time for meetings. Think of it as "Uber for time" - where valuable people can monetize their expertise through blockchain-based auctions.

### 🌟 Core Concept
- **Time Sellers**: Auction their time for meetings (e.g., Elon Musk auctions 30-min meeting)
- **Bidders**: Compete to win valuable meeting opportunities  
- **Smart Contracts**: Handle all payments and logic automatically
- **NFTs**: Serve as meeting access passes
- **No Intermediaries**: Direct peer-to-peer transactions

### 💡 Real Example
1. Elon creates auction with 0.1 ETH reserve price
2. People bid (0.2 ETH, 0.5 ETH, 1 ETH...)
3. Highest bidder wins
4. Smart contract automatically:
   - Sends 97.5% to Elon (after 2.5% platform fee)
   - Refunds all other bidders
   - Mints NFT meeting pass for winner

---

## 🏗️ Technology Stack

### Frontend
- **Next.js 15** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Viem** - Ethereum library
- **Para SDK** - Multi-chain wallet integration

### Blockchain
- **Solidity** - Smart contracts
- **Avalanche** - Primary network
- **Hardhat** - Development framework
- **OpenZeppelin** - Security libraries

---

## 🔌 All Data Fetchers & Services

### 🔐 Authentication Services

#### `AuthManager` (`lib/auth-manager.ts`)
**Central authentication management**
```typescript
// Singleton pattern for auth state
const authManager = AuthManager.getInstance();

// Key methods:
- initializeAuth()           // Initialize auth system
- connectWallet()            // Connect Para wallet
- disconnectWallet()         // Disconnect wallet
- getAuthState()            // Get current auth state
- refreshAuthToken()        // Refresh authentication
```

#### `useAuth` Hook (`hooks/use-auth.tsx`)
**React hook for authentication state**
```typescript
const { 
  isLoggedIn,           // Boolean auth status
  walletAddress,        // User's wallet address
  userInfo,            // User profile data
  walletType,          // Type of connected wallet
  account              // Full Para account object
} = useAuth();
```

---

### 🌐 API Services

#### `ApiService` (`lib/api-service.ts`)
**Centralized backend API communication**
```typescript
// Singleton API service
const apiService = ApiService.getInstance();

// Core methods:
- isAvailable()                    // Check backend health
- healthCheck()                   // Get system status
- request<T>(endpoint, options)   // Generic HTTP requests
```

#### `useApi` Hook (`lib/api-service.ts`)
**React hook for API operations**
```typescript
const { 
  loading,           // Loading state
  error,            // Error state
  handleApiCall,    // Execute API calls
  apiService,       // API service instance
  clearError        // Clear error state
} = useApi();
```

#### `useAuthApi` Hook (`lib/api-service.ts`)
**Authentication API operations**
```typescript
const {
  paraAuth,          // Para wallet authentication
  importSession,     // Import existing session
  verifyToken,       // Verify auth token
  refreshToken      // Refresh authentication
} = useAuthApi();
```

#### `useAuctionApi` Hook (`lib/api-service.ts`)
**Auction-related API operations**
```typescript
const {
  recordAuctionCreation,  // Record new auction
  getActiveAuctions,      // Get active auctions
  getUserAuctions,        // Get user's auctions
  getAuctionDetails,      // Get specific auction
  updateAuctionStatus    // Update auction status
} = useAuctionApi();
```

#### `useMeetingApi` Hook (`lib/api-service.ts`)
**Meeting-related API operations**
```typescript
const {
  getMyMeetings,         // Get user's meetings
  getMyAuctionNFTs,      // Get user's NFTs
  verifyWinnerAccess,    // Verify meeting access
  burnNFTForAccess,     // Burn NFT for meeting
  scheduleMeeting,       // Schedule new meeting
  updateMeetingStatus   // Update meeting status
} = useMeetingApi();
```

---

### 🏛️ Smart Contract Services

#### `MeetingAuctionService` (`lib/contract/meeting-auction-service.ts`)
**Main smart contract interaction service**
```typescript
// Singleton service for contract operations
const service = MeetingAuctionService.getInstance('FUJI');

// Core methods:
- initialize(accountData, paraClient)     // Initialize service
- createAuction(auctionData)             // Create new auction
- placeBid(auctionId, bidAmount)         // Place bid on auction
- endAuction(auctionId)                  // End auction
- getAuction(auctionId)                  // Get auction details
- getActiveAuctions()                    // Get all active auctions
- getHostDashboardCategorized(address)  // Get host dashboard data
- getUserDashboardCategorized(address) // Get user dashboard data
```

#### `TransactionService` (`lib/contract/transaction-service.ts`)
**Transaction management and monitoring**
```typescript
const transactionService = new TransactionService();

// Key methods:
- sendTransaction(txData)        // Send blockchain transaction
- waitForConfirmation(hash)     // Wait for transaction confirmation
- getTransactionStatus(hash)     // Get transaction status
- estimateGas(txData)           // Estimate gas costs
```

#### `CreatorTokenService` (`lib/contract/creator-token-service.ts`)
**Creator token operations**
```typescript
const creatorService = new CreatorTokenService();

// Methods:
- mintCreatorToken(data)        // Mint creator token
- getCreatorTokens(address)    // Get user's creator tokens
- transferToken(tokenId, to)   // Transfer token
```

---

### 🎨 NFT Services

#### `NFTBurnService` (`lib/nft-burn-service.ts`)
**NFT burning and meeting access**
```typescript
const nftBurnService = NFTBurnService.getInstance();

// Key methods:
- burnNFTForMeeting(tokenId)    // Burn NFT for meeting access
- verifyNFTOwnership(tokenId)   // Verify NFT ownership
- getMeetingAccess(tokenId)     // Get meeting access after burn
- checkBurnEligibility(tokenId) // Check if NFT can be burned
```

---

### 🪝 Custom Hooks

#### `useMeetingAuction` Hook (`hooks/useMeetingAuction.ts`)
**Smart contract interaction hook**
```typescript
const {
  service,              // MeetingAuctionService instance
  isInitialized,        // Service initialization status
  createAuction,        // Create auction function
  placeBid,            // Place bid function
  endAuction,          // End auction function
  getAuction,          // Get auction function
  loading,             // Loading state
  error               // Error state
} = useMeetingAuction();
```

#### `useWalletData` Hook (`hooks/use-wallet-data.ts`)
**Wallet data fetching and caching**
```typescript
const {
  balance,             // Wallet balance
  transactions,        // Transaction history
  gasUsed,            // Gas usage stats
  loading,            // Loading state
  refresh             // Refresh data function
} = useWalletData(walletAddress);
```

#### `useApiIntegration` Hook (`hooks/use-api-integration.ts`)
**Comprehensive API integration**
```typescript
const {
  isApiAvailable,      // Backend availability
  isBackendConnected,  // Connection status
  authStatus,          // Authentication status
  loading,             // Loading states
  error               // Error handling
} = useApiIntegration();
```

---

### 📊 Data Fetching Patterns

#### Dashboard Data Loading (`app/dashboard/page.tsx`)
**Optimized data loading with caching**
```typescript
// Parallel data loading with 30-second cache
const [hostData, userData, meetingsResult, nftsResult] = await Promise.allSettled([
  contractService.getHostDashboardCategorized(userAddress),
  contractService.getUserDashboardCategorized(userAddress),
  getMyMeetings(),
  getMyAuctionNFTs()
]);
```

#### Marketplace Data Fetching (`app/market-place/page.tsx`)
**Auction data with caching and fallbacks**
```typescript
// Fetch all auctions with cache
const fetchAllAuctions = async (forceRefresh = false) => {
  // 30-second cache check
  if (!forceRefresh && cacheValid) return cachedData;
  
  // Fetch from blockchain
  const service = MeetingAuctionService.getInstance('FUJI');
  const auctions = await service.getActiveAuctions();
  
  // Update cache
  updateCache(auctions);
};
```

---

### 🔄 Caching Strategy

#### Request Caching
- **Duration**: 30 seconds for most API calls
- **Storage**: In-memory Map with TTL
- **Invalidation**: Manual refresh or time-based expiry

#### Data Loading Optimization
- **Parallel Loading**: Multiple API calls in Promise.allSettled
- **Fallback Handling**: Graceful degradation when services fail
- **Loading States**: Granular loading indicators per service

---

### 🛠️ Service Architecture

#### Singleton Pattern
Most services use singleton pattern to prevent multiple instances:
- `AuthManager.getInstance()`
- `ApiService.getInstance()`
- `MeetingAuctionService.getInstance()`
- `NFTBurnService.getInstance()`

#### Error Handling
- **Network Errors**: Automatic retry with exponential backoff
- **Contract Errors**: User-friendly error messages
- **API Errors**: Fallback to cached data when possible

#### Type Safety
- **Full TypeScript**: All services are fully typed
- **Interface Definitions**: Clear contracts for all data structures
- **Generic Types**: Reusable type definitions across services

---

## 🚀 Quick Start

### Development
```bash
# Frontend
cd frontend
npm install
npm run dev

# Smart Contracts  
cd contracts
npm install
npm run deploy:fuji
```

### Environment Variables
```bash
# Required
NEXT_PUBLIC_PARA_API_KEY=your_para_key
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009
NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS=0x...

# Optional
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud
```

---

## 📚 Key Features

### ✅ Implemented
- Multi-chain wallet integration (Para SDK)
- Smart contract auction system
- NFT-based meeting access
- Real-time bidding interface
- Responsive web design
- Professional authentication system

### 🚧 In Development
- Mobile application
- Video meeting integration
- Advanced auction types
- Reputation system

---

**Built with ❤️ using modern Web3 technologies**

*Carpe Tempus - Seize Your Time* 🚀
