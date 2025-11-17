# 🔍 Entangle Platform - Comprehensive Parameter Analysis

## 📋 Executive Summary

This document provides a complete analysis of all configuration parameters, environment variables, smart contract addresses, API endpoints, and system configurations for the Entangle decentralized meeting marketplace platform.

**Generated:** November 16, 2025  
**Platform:** Entangle - Carpe Tempus (Seize Your Time)  
**Technology Stack:** Next.js 15, Solidity, Avalanche Blockchain, Para SDK

---

## 🌐 Environment Variables

### Required Configuration Parameters

#### 1. Para SDK Configuration
```bash
# Para Wallet Integration
NEXT_PUBLIC_PARA_API_KEY=beta_b62617ac840ed6cddc05aa778914655b
```
**Purpose:** Multi-chain wallet integration with social login  
**Provider:** Para Space (https://para.space/developers)  
**Status:** ✅ Active (Beta Key)  
**Features:** Twitter OAuth, Email authentication, Embedded wallet

#### 2. Backend API Configuration
```bash
# Backend Service URL
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009/
# Production: https://entagled-backend.vercel.app/
```
**Purpose:** Authentication, auction management, meeting scheduling  
**Development:** Local server on port 5009  
**Production:** Vercel deployment  
**Normalization:** Trailing slashes automatically removed

#### 3. Blockchain RPC URLs

##### Avalanche Mainnet
```bash
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
# Alternative: https://rpc.ankr.com/avalanche
```
**Network:** Avalanche C-Chain  
**Chain ID:** 43114  
**Purpose:** Production blockchain interactions  
**Protocol:** HTTPS

##### Avalanche Fuji Testnet
```bash
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```
**Network:** Avalanche Fuji Testnet  
**Chain ID:** 43113  
**Purpose:** Development and testing  
**Faucet:** https://faucet.avax.network/

#### 4. WebSocket RPC URLs (Real-time Events)

##### Avalanche Mainnet WebSocket
```bash
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://api.avax.network/ext/bc/C/ws
# Recommended: wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
```
**Purpose:** Real-time blockchain event listening  
**Protocol:** WSS (Secure WebSocket)  
**Features:** Instant notifications, no filter expiration  
**Status:** Optional (falls back to HTTP)

##### Fuji Testnet WebSocket
```bash
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
# Recommended: wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
```
**Purpose:** Real-time testnet event listening  
**Protocol:** WSS  
**Reconnection:** Exponential backoff (up to 10 attempts)

---

## 🏛️ Smart Contract Addresses

### Deployed Contracts (Fuji Testnet)

#### 1. Meeting Auction Contract
```solidity
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x6fD65aE833C9679cBC571581CE0f5Cd73D565796
```
**Contract:** MeetingAuction.sol  
**Network:** Avalanche Fuji (43113)  
**Deployer:** 0xE129236aAf50E8890a3eaad082FF37232bAB37b2  
**Deployment Date:** September 22, 2025  
**Transaction:** 0x5dbdf4f6fdff65fd7bcc0546d101288ac9853e3720454b0837940c0f52217a7a

**Functions:**
- `createAuction()` - Create time-based auctions
- `placeBid()` - Place bids with anti-sniping
- `endAuction()` - End auction and mint NFT
- `burnNFTForMeeting()` - Burn NFT for meeting access
- `getAuction()` - Query auction details
- `getActiveAuctions()` - List all active auctions

**Platform Fee:** 2.5% (250 basis points)

#### 2. Pool Manager Contract
```solidity
NEXT_PUBLIC_BETA_POOL_MANAGER=0x1b007BCf16A74322D591262d20CEfB3c1594bDBe
```
**Purpose:** Creator token pool management  
**Network:** Avalanche Fuji (43113)  
**Features:** Token minting, pool creation, liquidity management

#### 3. NFT Marketplace Contract
```solidity
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9
```
**Contract:** NFTMarketplace.sol  
**Network:** Avalanche Fuji (43113)  
**Purpose:** Secondary NFT trading with creator tokens  
**Platform Fee:** 2.5%

**Functions:**
- `createListing()` - List NFT for sale
- `makeOffer()` - Make offer on NFT
- `buyNow()` - Instant purchase
- `acceptOffer()` - Accept buyer offer
- `cancelListing()` - Cancel listing
- `cancelOffer()` - Cancel offer

**Trading Window:** 24 hours after auction OR until meeting start (whichever is earlier)

#### 4. Creator Token Contract (Legacy)
```solidity
# NEXT_PUBLIC_BETA_CREATOR_TOKEN=0x2998cce24136B16765f2c265313452Dd2C8Fa72E
```
**Status:** ⚠️ Commented out (integrated into main contract)  
**Note:** Creator token functions now part of MeetingAuction contract

---

## 🔗 Block Explorers

### Fuji Testnet Explorer
```bash
NEXT_PUBLIC_FUJI_EXPLORER_URL=https://testnet.snowtrace.io
```
**Purpose:** View transactions, contracts, and addresses on testnet  
**Features:** Contract verification, transaction history, event logs

### Avalanche Mainnet Explorer
```bash
NEXT_PUBLIC_AVALANCHE_EXPLORER_URL=https://snowtrace.io
```
**Purpose:** View mainnet transactions and contracts  
**Features:** Real-time blockchain data, analytics

---

## 🌍 Additional Services

### IPFS Gateway
```bash
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud
```
**Purpose:** Decentralized file storage for auction metadata  
**Provider:** Pinata  
**Alternatives:** https://ipfs.io, https://cloudflare-ipfs.com  
**Use Cases:** Auction images, meeting descriptions, NFT metadata

### Analytics Services (Optional)
```bash
# Google Analytics
NEXT_PUBLIC_ANALYTICS_ID=G-XXXXXXXXXX

# Custom Analytics Endpoint
NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://your-analytics-endpoint.com/api/events
```
**Purpose:** User behavior tracking, performance monitoring

---

## 🔐 Monitoring & Error Tracking

### Sentry (Error Tracking)
```bash
NEXT_PUBLIC_SENTRY_DSN=https://xxxxx@xxxxx.ingest.sentry.io/xxxxx
```
**Purpose:** Real-time error tracking and monitoring  
**Provider:** Sentry.io  
**Features:** Stack traces, user context, performance monitoring

### LogRocket (Session Replay)
```bash
NEXT_PUBLIC_LOGROCKET_APP_ID=your-app/production
```
**Purpose:** Session replay and user behavior analysis  
**Provider:** LogRocket.com  
**Features:** Video replay, console logs, network requests

---

## 🚩 Feature Flags

### WebSocket Real-Time Events
```bash
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```
**Default:** false  
**Values:** true | false  
**Purpose:** Enable WebSocket for real-time blockchain events

**Behavior when enabled:**
- Prefers WebSocket over HTTP polling
- Automatic reconnection (exponential backoff)
- Falls back to HTTP if WebSocket fails
- Attempts restoration every 60 seconds

**Benefits:**
- Instant event notifications (< 100ms latency)
- No filter expiration issues
- Reduced server load
- Better user experience

### Optimized Components
```bash
NEXT_PUBLIC_USE_OPTIMIZED_COMPONENTS=false
```
**Default:** false  
**Values:** true | false  
**Purpose:** Enable performance-optimized component variants  
**Use Case:** Production deployments with high traffic

---

## 🔧 Smart Contract Configuration

### Hardhat Configuration (contracts/hardhat.config.js)

#### Solidity Compiler
```javascript
{
  version: "0.8.19",
  settings: {
    optimizer: {
      enabled: true,
      runs: 1
    },
    viaIR: true
  }
}
```
**Compiler Version:** 0.8.19  
**Optimizer:** Enabled (1 run for deployment size)  
**Via IR:** Enabled for better optimization

#### Network Configuration
```javascript
networks: {
  hardhat: {
    chainId: 31337,
    gas: 12000000,
    blockGasLimit: 12000000,
    allowUnlimitedContractSize: true
  },
  fuji: {
    url: "https://api.avax-test.network/ext/bc/C/rpc",
    chainId: 43113,
    accounts: [PRIVATE_KEY]
  },
  avalanche: {
    url: "https://api.avax.network/ext/bc/C/rpc",
    chainId: 43114,
    accounts: [PRIVATE_KEY]
  }
}
```

#### Private Key (contracts/.env)
```bash
PRIVATE_KEY=0x69a0a908f3a6c7a26124b6566f973a8c5fc7a89fea1c112126dc5319db4b9ac6
FUJI_URL=https://api.avax-test.network/ext/bc/C/rpc
```
**⚠️ Security Warning:** Never commit private keys to version control  
**Purpose:** Contract deployment and transaction signing

---

## 📊 Platform Economics

### Fee Structure
```
Platform Fee: 2.5% (250 basis points)
Host Receives: 97.5% of winning bid
Bidders: Full refund if not winning
```

### Gas Costs (Approximate on Avalanche)
```
Create Auction:    ~0.001 AVAX
Place Bid:         ~0.0005 AVAX
End Auction:       ~0.002 AVAX
Burn NFT:          ~0.0005 AVAX
Create Listing:    ~0.0008 AVAX
Make Offer:        ~0.0007 AVAX
Buy Now:           ~0.001 AVAX
Accept Offer:      ~0.0012 AVAX
```

### Native Currency
```
Name: Avalanche
Symbol: AVAX
Decimals: 18
```

---

## 🔄 Authentication System Parameters

### JWT Token Configuration
```typescript
// Token expiration
TOKEN_EXPIRY: 24 hours

// Refresh interval
REFRESH_INTERVAL: 5 minutes (300 seconds)

// Storage keys
AUTH_TOKEN_KEY: 'auth_token'
USER_METADATA_KEY: 'para_user_metadata'
```

### Session Management
```typescript
// Para SDK session
SESSION_STORAGE: localStorage
SESSION_TIMEOUT: 24 hours

// Verification token
VERIFICATION_TOKEN_EXPIRY: 15 minutes
```

### Authentication Flow
```
1. User clicks Login
2. Para Modal (Twitter OAuth)
3. Wallet Created
4. Backend validates → Returns JWT
5. Fetch Twitter profile
6. Start periodic verification (every 5 min)
7. User Authenticated
```

---

## 🌐 API Endpoints

### Backend API Routes

#### Authentication
```
POST /api/auth/para-auth
POST /api/auth/verify-token
POST /api/auth/refresh-token
POST /api/auth/import-session
```

#### Auctions
```
GET  /api/auctions
GET  /api/auctions/:id
POST /api/auctions
PUT  /api/auctions/:id
GET  /api/auctions/user/:address
```

#### Meetings
```
GET  /api/meetings
GET  /api/meetings/:id
POST /api/meetings
PUT  /api/meetings/:id
POST /api/meetings/schedule
POST /api/meetings/burn-nft
```

#### NFTs
```
GET  /api/nfts/user/:address
GET  /api/nfts/:tokenId
POST /api/nfts/verify-access
```

#### Health Check
```
GET  /api/health
GET  /api/status
```

---

## 🎨 Frontend Configuration

### Next.js Configuration (next.config.mjs)
```javascript
{
  experimental: {
    appDir: true
  },
  images: {
    domains: ['gateway.pinata.cloud']
  },
  webpack: {
    resolve: {
      fallback: {
        fs: false
      }
    }
  }
}
```

### TypeScript Configuration
```json
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "es6"],
    "strict": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

### Tailwind Theme Colors
```css
--background: 0 0% 100%
--foreground: 222.2 84% 4.9%
--primary: 222.2 47.4% 11.2%
--secondary: 210 40% 98%
```

---

## 🔌 WebSocket Configuration

### Connection Parameters
```typescript
// Reconnection strategy
MAX_RECONNECT_ATTEMPTS: 10
INITIAL_BACKOFF: 1000ms (1 second)
MAX_BACKOFF: 30000ms (30 seconds)
BACKOFF_MULTIPLIER: 2 (exponential)

// Restoration
RESTORATION_INTERVAL: 60000ms (60 seconds)

// Connection timeout
CONNECTION_TIMEOUT: 10000ms (10 seconds)
```

### Transport Selection
```typescript
// Priority order
1. WebSocket (if configured and enabled)
2. HTTP (fallback)

// Per-network configuration
FUJI: WebSocket or HTTP
AVALANCHE: WebSocket or HTTP
```

### Event Subscription
```typescript
// Marketplace events
- ListingCreated
- ListingCancelled
- OfferCreated
- OfferCancelled
- TradeExecuted
- OfferAccepted

// Auction events
- AuctionCreated
- BidPlaced
- AuctionEnded
- NFTMinted
```

---

## 📦 Package Dependencies

### Frontend Core
```json
{
  "next": "15.x",
  "react": "19.x",
  "typescript": "5.x",
  "viem": "latest",
  "para-sdk": "latest"
}
```

### Smart Contracts
```json
{
  "hardhat": "^2.x",
  "@openzeppelin/contracts": "^4.9.0",
  "solidity": "0.8.19"
}
```

---

## 🔍 Validation Rules

### Environment Variable Validation
```typescript
// Required variables
REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_PARA_API_KEY',
  'NEXT_PUBLIC_BACKEND_URL',
  'NEXT_PUBLIC_AVALANCHE_RPC_URL',
  'NEXT_PUBLIC_FUJI_RPC_URL',
  'NEXT_PUBLIC_BETA_CONTRACT_ADDRESS',
  'NEXT_PUBLIC_BETA_POOL_MANAGER'
]

// URL validation
- Must be valid URL format
- HTTP/HTTPS for RPC URLs
- WS/WSS for WebSocket URLs

// Address validation
- Must match: /^0x[a-fA-F0-9]{40}$/
- Ethereum address format
```

### Smart Contract Validation
```solidity
// Auction parameters
MIN_DURATION: 1 hour
MAX_DURATION: 30 days
MIN_RESERVE_PRICE: 0.001 AVAX
ANTI_SNIPE_EXTENSION: 5 minutes

// Marketplace parameters
MIN_LISTING_PRICE: 0.001 Creator Tokens
MAX_PLATFORM_FEE: 10% (1000 basis points)
TRADING_WINDOW: 24 hours OR meeting start
```

---

## 🚀 Deployment Configuration

### Vercel Environment Variables
```bash
# Production
NEXT_PUBLIC_PARA_API_KEY=production_key
NEXT_PUBLIC_BACKEND_URL=https://entagled-backend.vercel.app
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x...mainnet_address

# Preview/Staging
NEXT_PUBLIC_PARA_API_KEY=staging_key
NEXT_PUBLIC_BACKEND_URL=https://staging-backend.vercel.app
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x...testnet_address
```

### Build Configuration
```bash
# Development
npm run dev

# Production build
npm run build
npm start

# Deployment
vercel --prod
```

---

## 📈 Performance Parameters

### Caching Strategy
```typescript
// API response cache
CACHE_DURATION: 30 seconds
CACHE_STORAGE: In-memory Map

// Data loading
PARALLEL_LOADING: Promise.allSettled
FALLBACK_HANDLING: Graceful degradation
```

### Image Optimization
```typescript
// Next.js Image component
FORMAT: WebP
LAZY_LOADING: true
DOMAINS: ['gateway.pinata.cloud']
```

### Bundle Optimization
```typescript
CODE_SPLITTING: Automatic
TREE_SHAKING: Enabled
DYNAMIC_IMPORTS: Large components
```

---

## 🔒 Security Parameters

### Smart Contract Security
```solidity
// Patterns
- ReentrancyGuard
- Pausable
- Ownable
- SafeMath (built-in 0.8.19)

// Access Control
- onlyOwner modifiers
- NFT ownership verification
- Trading window validation
```

### Frontend Security
```typescript
// Input sanitization
XSS_PREVENTION: Enabled
CSRF_PROTECTION: Enabled

// Wallet security
SECURE_KEY_MANAGEMENT: Para SDK
HTTPS_ONLY: Production
```

---

## 📝 Summary

### Total Parameters Identified: 50+

#### Categories:
- ✅ Environment Variables: 20+
- ✅ Smart Contract Addresses: 4
- ✅ API Endpoints: 15+
- ✅ Feature Flags: 2
- ✅ Network Configurations: 3
- ✅ WebSocket Parameters: 10+
- ✅ Security Settings: 5+
- ✅ Performance Settings: 5+

### Critical Parameters for Deployment:
1. NEXT_PUBLIC_PARA_API_KEY
2. NEXT_PUBLIC_BACKEND_URL
3. NEXT_PUBLIC_BETA_CONTRACT_ADDRESS
4. NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS
5. NEXT_PUBLIC_AVALANCHE_RPC_URL
6. NEXT_PUBLIC_FUJI_RPC_URL

### Optional but Recommended:
1. NEXT_PUBLIC_AVALANCHE_WS_URL
2. NEXT_PUBLIC_FUJI_WS_URL
3. NEXT_PUBLIC_ENABLE_WEBSOCKET
4. NEXT_PUBLIC_SENTRY_DSN
5. NEXT_PUBLIC_ANALYTICS_ID

---

**Document Version:** 1.0  
**Last Updated:** November 16, 2025  
**Maintained By:** Entangle Development Team

