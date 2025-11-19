# External Dependencies Documentation

## Overview

This document provides a comprehensive catalog of all third-party services, libraries, and SDKs used in the Carpe Tempus platform. It includes their purposes, versions, configuration details, and usage patterns.

---

## Table of Contents

1. [Core Framework Dependencies](#core-framework-dependencies)
2. [Blockchain & Wallet Integration](#blockchain--wallet-integration)
3. [UI Component Libraries](#ui-component-libraries)
4. [State Management & Data Fetching](#state-management--data-fetching)
5. [Form Management & Validation](#form-management--validation)
6. [Video Conferencing](#video-conferencing)
7. [Utility Libraries](#utility-libraries)
8. [Development & Build Tools](#development--build-tools)
9. [Smart Contract Development](#smart-contract-development)
10. [External Services](#external-services)

---

## Core Framework Dependencies

### Next.js
- **Version:** 15.2.4
- **Purpose:** React framework for server-side rendering, routing, and API routes
- **Key Features Used:**
  - App Router (Next.js 13+ architecture)
  - Server-side rendering (SSR)
  - API routes for backend proxy
  - Image optimization
  - Code splitting and lazy loading
  - Static site generation (SSG)

**Configuration Location:** `frontend/next.config.mjs`

**Key Configuration:**
```javascript
{
  output: 'standalone',
  images: { unoptimized: true },
  transpilePackages: ['@getpara/web-sdk', '@getpara/react-components'],
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['@radix-ui/*', 'lucide-react']
  }
}
```

### React
- **Version:** 19
- **Purpose:** Core UI library for building component-based interfaces
- **Key Features Used:**
  - Hooks (useState, useEffect, useContext, useCallback, useMemo)
  - Context API for state management
  - Suspense for lazy loading
  - Error boundaries
  - Server components (Next.js 15)

### TypeScript
- **Version:** 5.9.2
- **Purpose:** Type-safe JavaScript superset for improved developer experience
- **Configuration Location:** `frontend/tsconfig.json`
- **Key Features Used:**
  - Strict type checking
  - Interface definitions
  - Type inference
  - Generic types
  - Union and intersection types

---

## Blockchain & Wallet Integration

### Para SDK (@getpara/react-sdk)
- **Version:** 2.0.0-alpha.53
- **Purpose:** Embedded wallet solution for seamless blockchain interactions
- **Documentation:** https://docs.para.space/

**Key Packages:**
- `@getpara/core-sdk` - Core SDK functionality
- `@getpara/react-sdk` - React-specific hooks and components
- `@getpara/ethers-v6-integration` - Ethers.js v6 integration
- `@getpara/user-management-client` - User authentication and management
- `@getpara/graz` - Cosmos chain integration

**Configuration Location:** `frontend/lib/para.ts`

**Initialization:**
```typescript
import { Environment, ParaWeb } from "@getpara/react-sdk";

export const para = new ParaWeb(
  Environment.BETA, 
  process.env.NEXT_PUBLIC_PARA_API_KEY
);
```

**Key Features Used:**
- Wallet connection and management
- Transaction signing
- Multi-chain support (Avalanche, Ethereum, Cosmos, Solana)
- Social login integration (Twitter)
- Verification token generation for backend authentication
- Account data retrieval

**Usage Pattern:**
```typescript
// In ProfessionalAuthContext.tsx
const paraClient = para.getClient();
await paraClient.connect();
const accountData = paraClient.getAccountData();

// Get verification token for backend auth
const verificationToken = await paraClient.getVerificationToken();

// Sign transactions
const signedTx = await paraClient.signTransaction(transaction);
```

**Environment Variables:**
- `NEXT_PUBLIC_PARA_API_KEY` - Para API key for SDK initialization

### Viem
- **Version:** 2.36.0
- **Purpose:** TypeScript interface for Ethereum and EVM-compatible chains
- **Documentation:** https://viem.sh/

**Configuration Location:** `frontend/lib/contract/config.ts`

**Key Features Used:**
- Contract interaction (read/write)
- Transaction preparation and signing
- Event listening and parsing
- Chain configuration (Avalanche Fuji, Avalanche Mainnet)
- Type-safe contract ABIs
- Gas estimation
- Block number tracking

**Network Configuration:**
```typescript
import { avalancheFuji, avalanche } from 'viem/chains';

export const CONTRACT_CONFIG = {
  FUJI: {
    chain: avalancheFuji,
    contractAddress: '0x9171Cf8E1d3c7EBf7bf8866CcD2c8C58512A3Be8',
    rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
    explorer: 'https://testnet.snowtrace.io'
  }
};
```

**Usage Pattern:**
```typescript
// In meeting-auction-service.ts
import { createPublicClient, createWalletClient, http } from 'viem';

const publicClient = createPublicClient({
  chain: config.chain,
  transport: http(config.rpcUrl)
});

const walletClient = createWalletClient({
  chain: config.chain,
  transport: custom(window.ethereum)
});

// Read contract
const auction = await publicClient.readContract({
  address: contractAddress,
  abi: MEETING_AUCTION_ABI,
  functionName: 'getAuction',
  args: [auctionId]
});

// Write contract
const hash = await walletClient.writeContract({
  address: contractAddress,
  abi: MEETING_AUCTION_ABI,
  functionName: 'placeBid',
  args: [auctionId],
  value: parseEther(bidAmount)
});
```

### Ethers.js
- **Version:** 6.15.0
- **Purpose:** Legacy blockchain interaction library (being phased out in favor of Viem)
- **Documentation:** https://docs.ethers.org/v6/

**Usage Pattern:**
```typescript
// In use-ethers.ts hook
import { ethers } from 'ethers';

const provider = new ethers.JsonRpcProvider(rpcUrl);
const signer = await provider.getSigner();
const contract = new ethers.Contract(address, abi, signer);
```

**Note:** The codebase is transitioning from Ethers.js to Viem for better TypeScript support and performance.

### Wagmi
- **Version:** 2.16.8
- **Purpose:** React hooks for Ethereum wallet connections
- **Documentation:** https://wagmi.sh/

**Key Features Used:**
- Wallet connection management
- Account state management
- Network switching
- Transaction status tracking

### Additional Blockchain Libraries

**Solana Integration:**
- `@solana/web3.js` (1.98.4) - Solana blockchain interaction
- `@solana/wallet-adapter-react` (0.15.35) - Solana wallet adapters
- `@solana/wallet-adapter-walletconnect` (0.1.16) - WalletConnect integration

**Cosmos Integration:**
- `@cosmjs/stargate` (0.32.4) - Cosmos SDK interaction
- `@cosmjs/cosmwasm-stargate` (0.32.4) - CosmWasm smart contracts
- `@cosmjs/proto-signing` (0.32.4) - Transaction signing

**Starknet Integration:**
- `starknet` (6.24.1) - Starknet blockchain interaction

**Farcaster Integration:**
- `@farcaster/miniapp-sdk` (0.1.9) - Farcaster mini-app SDK
- `@farcaster/mini-app-solana` (1.0.8) - Solana integration for Farcaster

---

## UI Component Libraries

### Radix UI
- **Version:** Various (1.x - 2.x)
- **Purpose:** Unstyled, accessible UI component primitives
- **Documentation:** https://www.radix-ui.com/

**Installed Components:**

| Component | Version | Purpose |
|-----------|---------|---------|
| `@radix-ui/react-accordion` | 1.2.2 | Collapsible content sections |
| `@radix-ui/react-alert-dialog` | 1.1.4 | Modal dialogs for critical actions |
| `@radix-ui/react-aspect-ratio` | 1.1.1 | Maintain aspect ratios |
| `@radix-ui/react-avatar` | 1.1.2 | User profile images |
| `@radix-ui/react-checkbox` | 1.1.3 | Checkbox inputs |
| `@radix-ui/react-collapsible` | 1.1.2 | Expandable content |
| `@radix-ui/react-context-menu` | 2.2.4 | Right-click context menus |
| `@radix-ui/react-dialog` | 1.1.4 | Modal dialogs |
| `@radix-ui/react-dropdown-menu` | 2.1.4 | Dropdown menus |
| `@radix-ui/react-hover-card` | 1.1.4 | Hover-triggered cards |
| `@radix-ui/react-label` | 2.1.1 | Form labels |
| `@radix-ui/react-menubar` | 1.1.4 | Menu bars |
| `@radix-ui/react-navigation-menu` | 1.2.3 | Navigation menus |
| `@radix-ui/react-popover` | 1.1.4 | Popover content |
| `@radix-ui/react-progress` | 1.1.1 | Progress indicators |
| `@radix-ui/react-radio-group` | 1.2.2 | Radio button groups |
| `@radix-ui/react-scroll-area` | 1.2.2 | Custom scrollbars |
| `@radix-ui/react-select` | 2.1.4 | Select dropdowns |
| `@radix-ui/react-separator` | 1.1.1 | Visual separators |
| `@radix-ui/react-slider` | 1.2.2 | Range sliders |
| `@radix-ui/react-slot` | 1.1.1 | Component composition |
| `@radix-ui/react-switch` | 1.1.2 | Toggle switches |
| `@radix-ui/react-tabs` | 1.1.2 | Tabbed interfaces |
| `@radix-ui/react-toast` | 1.2.4 | Toast notifications |
| `@radix-ui/react-toggle` | 1.1.1 | Toggle buttons |
| `@radix-ui/react-toggle-group` | 1.1.1 | Toggle button groups |
| `@radix-ui/react-tooltip` | 1.1.6 | Tooltips |

**Usage Pattern:**
```typescript
// Example: Button component using Radix Slot
import { Slot } from "@radix-ui/react-slot";

const Button = ({ asChild, ...props }) => {
  const Comp = asChild ? Slot : "button";
  return <Comp {...props} />;
};

// Example: Dialog component
import * as Dialog from "@radix-ui/react-dialog";

<Dialog.Root>
  <Dialog.Trigger>Open</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content>
      <Dialog.Title>Title</Dialog.Title>
      <Dialog.Description>Description</Dialog.Description>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
```

**Key Benefits:**
- Fully accessible (ARIA compliant)
- Unstyled (full styling control)
- Composable architecture
- Keyboard navigation support
- Focus management

### Tailwind CSS
- **Version:** 3.4.17
- **Purpose:** Utility-first CSS framework
- **Documentation:** https://tailwindcss.com/

**Configuration Location:** `frontend/tailwind.config.ts`

**Key Plugins:**
- `tailwindcss-animate` (1.0.7) - Animation utilities
- `autoprefixer` (10.4.20) - CSS vendor prefixing

**Usage Pattern:**
```typescript
// Utility classes in components
<button className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium hover:bg-primary/90">
  Click me
</button>

// With cn() utility for conditional classes
import { cn } from "@/lib/utils";

<div className={cn(
  "base-classes",
  isActive && "active-classes",
  className
)}>
```

### Supporting UI Libraries

**Class Variance Authority (CVA)**
- **Version:** 0.7.1
- **Purpose:** Type-safe variant management for components
- **Usage:**
```typescript
import { cva } from "class-variance-authority";

const buttonVariants = cva("base-classes", {
  variants: {
    variant: {
      default: "bg-primary",
      destructive: "bg-destructive"
    },
    size: {
      default: "h-10 px-4",
      sm: "h-9 px-3"
    }
  }
});
```

**Lucide React**
- **Version:** 0.454.0
- **Purpose:** Icon library with 1000+ icons
- **Usage:**
```typescript
import { ChevronDown, User, Settings } from "lucide-react";
<ChevronDown className="h-4 w-4" />
```

**React Icons**
- **Version:** 5.5.0
- **Purpose:** Additional icon sets (Font Awesome, Material Design, etc.)

**Vaul**
- **Version:** 1.0.0
- **Purpose:** Drawer component for mobile interfaces

**Sonner**
- **Version:** 1.7.1
- **Purpose:** Toast notification system
- **Usage:**
```typescript
import { toast } from "sonner";
toast.success("Auction created successfully!");
```

**Next Themes**
- **Version:** 0.4.4
- **Purpose:** Dark mode and theme management
- **Usage:**
```typescript
import { ThemeProvider } from "next-themes";

<ThemeProvider attribute="class" defaultTheme="system">
  {children}
</ThemeProvider>
```

**Embla Carousel**
- **Version:** 8.5.1
- **Purpose:** Carousel/slider component
- **Package:** `embla-carousel-react`

**Recharts**
- **Version:** 2.15.0
- **Purpose:** Chart and data visualization library
- **Usage:** Trading dashboard, analytics displays

**CMDK**
- **Version:** 1.0.4
- **Purpose:** Command palette component (⌘K menu)

**Lottie Files**
- **Version:** 0.16.2
- **Package:** `@lottiefiles/dotlottie-react`
- **Purpose:** Animated illustrations and loading states

---

## State Management & Data Fetching

### TanStack Query (React Query)
- **Version:** 5.85.5
- **Package:** `@tanstack/react-query`
- **Purpose:** Server state management and data fetching
- **Documentation:** https://tanstack.com/query/latest

**Key Features Used:**
- Automatic caching
- Background refetching
- Optimistic updates
- Infinite queries
- Mutation management

**Usage Pattern:**
```typescript
import { useQuery, useMutation } from '@tanstack/react-query';

// Query
const { data, isLoading } = useQuery({
  queryKey: ['auctions', 'active'],
  queryFn: () => apiService.getActiveAuctions(),
  staleTime: 30000
});

// Mutation
const mutation = useMutation({
  mutationFn: (params) => apiService.createAuction(params),
  onSuccess: () => {
    queryClient.invalidateQueries(['auctions']);
  }
});
```

### React Context API
- **Purpose:** Global state management for authentication and user data
- **Key Contexts:**
  - `ProfessionalAuthContext` - Authentication state
  - `AuthContext` - Legacy authentication (being phased out)

---

## Form Management & Validation

### React Hook Form
- **Version:** 7.54.1
- **Purpose:** Performant form state management
- **Documentation:** https://react-hook-form.com/

**Usage Pattern:**
```typescript
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const form = useForm({
  resolver: zodResolver(auctionSchema),
  defaultValues: {
    title: "",
    reservePrice: 0
  }
});

const onSubmit = form.handleSubmit(async (data) => {
  await createAuction(data);
});
```

### Zod
- **Version:** 3.24.1
- **Purpose:** TypeScript-first schema validation
- **Documentation:** https://zod.dev/

**Usage Pattern:**
```typescript
import { z } from "zod";

const auctionSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(10),
  reservePrice: z.number().positive(),
  duration: z.number().min(1),
  meetingDuration: z.number().min(15).max(180)
});

type AuctionFormData = z.infer<typeof auctionSchema>;
```

### Hookform Resolvers
- **Version:** 3.9.1
- **Package:** `@hookform/resolvers`
- **Purpose:** Validation resolver for React Hook Form (Zod integration)

### React Day Picker
- **Version:** 9.4.3
- **Purpose:** Date picker component for scheduling
- **Usage:** Meeting scheduling, auction end date selection

### Input OTP
- **Version:** 1.4.1
- **Purpose:** One-time password input component
- **Usage:** Verification code inputs

---

## Video Conferencing

### Jitsi React SDK
- **Version:** 1.4.4
- **Package:** `@jitsi/react-sdk`
- **Purpose:** Video conferencing integration
- **Documentation:** https://jitsi.github.io/handbook/

**Usage Pattern:**
```typescript
import { JitsiMeeting } from '@jitsi/react-sdk';

<JitsiMeeting
  domain="meet.jit.si"
  roomName={meetingRoomId}
  configOverwrite={{
    startWithAudioMuted: true,
    disableModeratorIndicator: true,
    startScreenSharing: false
  }}
  interfaceConfigOverwrite={{
    DISABLE_JOIN_LEAVE_NOTIFICATIONS: true
  }}
  userInfo={{
    displayName: userName,
    email: userEmail
  }}
  onApiReady={(externalApi) => {
    // Meeting API ready
  }}
/>
```

**Key Features Used:**
- Room creation and management
- Participant management
- Audio/video controls
- Screen sharing
- Chat functionality
- Recording capabilities

**Environment Variables:**
- `NEXT_PUBLIC_JITSI_DOMAIN` - Custom Jitsi domain (optional)

---

## Utility Libraries

### Axios
- **Version:** 1.11.0
- **Purpose:** HTTP client for API requests
- **Documentation:** https://axios-http.com/

**Usage Pattern:**
```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

### Date-fns
- **Version:** 3.6.0
- **Purpose:** Modern date utility library
- **Documentation:** https://date-fns.org/

**Usage Pattern:**
```typescript
import { format, formatDistance, addDays } from 'date-fns';

const formattedDate = format(new Date(), 'PPP');
const timeAgo = formatDistance(auctionEndDate, new Date(), { addSuffix: true });
```

### clsx
- **Version:** 2.1.1
- **Purpose:** Utility for constructing className strings conditionally

**Usage Pattern:**
```typescript
import clsx from 'clsx';

const className = clsx(
  'base-class',
  isActive && 'active-class',
  isDisabled && 'disabled-class'
);
```

### tailwind-merge
- **Version:** 2.6.0
- **Purpose:** Merge Tailwind CSS classes without conflicts

**Usage Pattern:**
```typescript
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Usage
<div className={cn("p-4 bg-red-500", "bg-blue-500")} />
// Result: "p-4 bg-blue-500" (blue wins)
```

### JSON Web Token (JWT)
- **Version:** 9.0.2
- **Package:** `jsonwebtoken`
- **Purpose:** JWT token generation and verification
- **Types:** `@types/jsonwebtoken` (9.0.10)

**Usage Pattern:**
```typescript
import jwt from 'jsonwebtoken';

// Decode token (client-side)
const decoded = jwt.decode(token);

// Verify token (server-side)
const verified = jwt.verify(token, secret);
```

### RLP (Recursive Length Prefix)
- **Version:** 3.0.0
- **Purpose:** Ethereum data encoding/decoding
- **Usage:** Transaction encoding for blockchain interactions

### Long
- **Version:** 5.3.2
- **Purpose:** Long integer support for JavaScript
- **Usage:** Handling large numbers in blockchain operations

### React Resizable Panels
- **Version:** 2.1.7
- **Purpose:** Resizable panel layouts
- **Usage:** Dashboard layouts, split views

---

## Development & Build Tools

### ESLint
- **Version:** 9.34.0
- **Purpose:** JavaScript/TypeScript linting
- **Config:** `eslint-config-next` (15.5.2)

**Configuration Location:** `frontend/.eslintrc.json`

### PostCSS
- **Version:** 8.x
- **Purpose:** CSS transformation tool
- **Configuration Location:** `frontend/postcss.config.mjs`

**Plugins:**
- Tailwind CSS
- Autoprefixer

### Next.js Bundle Analyzer
- **Version:** 15.5.3
- **Package:** `@next/bundle-analyzer`
- **Purpose:** Analyze bundle size and composition

**Usage:**
```bash
ANALYZE=true npm run build
```

### Webpack Configuration
**Purpose:** Custom webpack configuration in Next.js

**Key Configurations:**
1. **Polyfills for Para SDK:**
```javascript
config.resolve.fallback = {
  crypto: 'crypto-browserify',
  stream: 'stream-browserify',
  buffer: 'buffer',
  process: 'process/browser',
  util: 'util'
};
```

2. **Code Splitting:**
```javascript
config.optimization.splitChunks = {
  cacheGroups: {
    para: { /* Para SDK chunk */ },
    ethers: { /* Ethers.js chunk */ },
    radix: { /* Radix UI chunk */ }
  }
};
```

### Browser Polyfills
- `buffer` (6.0.3) - Buffer polyfill for browsers
- `crypto-browserify` (3.12.1) - Crypto polyfill
- `stream-browserify` (3.0.0) - Stream polyfill
- `process` (0.11.10) - Process polyfill
- `util` (0.12.5) - Util polyfill

**Purpose:** Enable Node.js APIs in browser for Para SDK and blockchain libraries

### Critters
- **Version:** 0.0.23
- **Purpose:** Critical CSS inlining for performance optimization

---

## Smart Contract Development

### Hardhat
- **Version:** 2.17.1
- **Purpose:** Ethereum development environment
- **Documentation:** https://hardhat.org/

**Configuration Location:** `contracts/hardhat.config.js`

**Key Features Used:**
- Smart contract compilation
- Local blockchain network
- Contract deployment scripts
- Network configuration (Sepolia, Fuji, Avalanche)
- Contract verification

**Usage:**
```bash
npx hardhat compile
npx hardhat run scripts/deploy.js --network fuji
npx hardhat verify --network fuji <address> <args>
```

### OpenZeppelin Contracts
- **Version:** 4.9.0
- **Package:** `@openzeppelin/contracts`
- **Purpose:** Secure smart contract library
- **Documentation:** https://docs.openzeppelin.com/contracts/

**Contracts Used:**
- `ERC721` - NFT standard implementation
- `Ownable` - Access control
- `ReentrancyGuard` - Reentrancy protection
- `Pausable` - Emergency pause functionality

**Usage in MeetingAuction.sol:**
```solidity
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

contract MeetingAuction is ERC721, Ownable, ReentrancyGuard, Pausable {
    // Contract implementation
}
```

### OpenZeppelin Contracts Upgradeable
- **Version:** 4.9.6
- **Package:** `@openzeppelin/contracts-upgradeable`
- **Purpose:** Upgradeable smart contract patterns
- **Usage:** Proxy pattern implementations

### Hardhat Plugins

**@nomiclabs/hardhat-ethers**
- **Version:** 2.2.3
- **Purpose:** Ethers.js integration for Hardhat

**@nomiclabs/hardhat-waffle**
- **Version:** 2.0.6
- **Purpose:** Waffle testing framework integration

**@nomicfoundation/hardhat-verify**
- **Version:** 1.1.0
- **Purpose:** Contract verification on block explorers

### Testing Libraries

**Chai**
- **Version:** 4.3.8
- **Purpose:** Assertion library for testing

**Ethereum Waffle**
- **Version:** 3.4.4
- **Purpose:** Smart contract testing framework

**Usage Pattern:**
```javascript
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MeetingAuction", function () {
  it("Should create an auction", async function () {
    const [owner] = await ethers.getSigners();
    const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
    const auction = await MeetingAuction.deploy();
    
    await auction.createAuction(/* params */);
    expect(await auction.auctionCounter()).to.equal(1);
  });
});
```

### Ethers.js (Contracts)
- **Version:** 5.7.2
- **Purpose:** Blockchain interaction in contract scripts
- **Note:** Different version from frontend (v6.15.0)

### dotenv
- **Version:** 16.3.1
- **Purpose:** Environment variable management
- **Usage:** Load `.env` file for private keys and API keys

---

## External Services

### Para Platform
- **Service Type:** Embedded Wallet Provider
- **Website:** https://para.space/
- **Purpose:** Multi-chain wallet infrastructure

**Features Used:**
- Wallet creation and management
- Social login (Twitter)
- Transaction signing
- Multi-chain support
- User authentication

**API Endpoints:**
- Authentication: Para handles user authentication
- Verification tokens: Generated for backend auth
- Account data: User profile and wallet information

**Environment Variables:**
- `NEXT_PUBLIC_PARA_API_KEY` - API key for Para SDK

### Avalanche Network
- **Service Type:** Blockchain Network
- **Website:** https://www.avax.network/
- **Purpose:** Smart contract deployment and execution

**Networks Used:**
- **Fuji Testnet** - Development and testing
  - RPC: `https://api.avax-test.network/ext/bc/C/rpc`
  - Explorer: `https://testnet.snowtrace.io`
  - Chain ID: 43113

- **Avalanche Mainnet** - Production
  - RPC: Custom RPC URL
  - Explorer: `https://snowtrace.io`
  - Chain ID: 43114

**Environment Variables:**
- `NEXT_PUBLIC_FUJI_TESTNET_RPC_URL`
- `NEXT_PUBLIC_AVALANCHE_RPC_URL`
- `NEXT_PUBLIC_BETA_CONTRACT_ADDRESS`
- `NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS`

### Jitsi Meet
- **Service Type:** Video Conferencing Platform
- **Website:** https://jitsi.org/
- **Purpose:** Host video meetings for auction winners

**Default Domain:** `meet.jit.si`

**Features Used:**
- Room creation with custom names
- Participant management
- Audio/video controls
- Screen sharing
- Chat functionality

**Environment Variables:**
- `NEXT_PUBLIC_JITSI_DOMAIN` (optional)

### Twitter API
- **Service Type:** Social Media Integration
- **Purpose:** User profile data and social login

**Data Retrieved:**
- Username and display name
- Profile image
- Follower/following counts
- Bio and verification status

**Integration:** Through Para SDK social login

### IPFS (InterPlanetary File System)
- **Service Type:** Decentralized Storage
- **Purpose:** Store NFT metadata

**Usage:**
- Auction metadata storage
- NFT metadata storage
- Image hosting

**Environment Variables:**
- `NEXT_PUBLIC_IPFS_GATEWAY` (optional)

### Vercel
- **Service Type:** Hosting and Deployment Platform
- **Website:** https://vercel.com/
- **Purpose:** Frontend hosting and serverless functions

**Features Used:**
- Automatic deployments from Git
- Preview deployments for PRs
- Edge functions
- Analytics
- Environment variable management

**Configuration Location:** `vercel.json`, `frontend/vercel.json`

### Backend API
- **Service Type:** Custom Node.js/Express API
- **Purpose:** User management, auction data, authentication

**Base URL:** Configured via `NEXT_PUBLIC_BACKEND_URL`

**Key Endpoints:**
- `POST /api/auth/para-auth` - Para authentication
- `POST /api/auth/import-session` - Session import
- `GET /api/auth/verify` - Token verification
- `POST /api/auctions/created` - Record auction
- `GET /api/auctions/active` - Get active auctions
- `GET /api/auctions/user` - Get user auctions
- `GET /api/meetings/my-meetings` - Get meetings
- `POST /api/meetings/burn-nft-access` - Burn NFT for access

**Environment Variables:**
- `NEXT_PUBLIC_BACKEND_URL`

---

## Package Management

### NPM
- **Version:** 10.9.3
- **Purpose:** Package manager
- **Lock File:** `package-lock.json`

**Key Scripts:**
```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "build:analyze": "ANALYZE=true next build"
}
```

---

## Environment Variables Summary

### Required Variables

**Frontend:**
```bash
# Para SDK
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key

# Blockchain
NEXT_PUBLIC_FUJI_TESTNET_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x9171Cf8E1d3c7EBf7bf8866CcD2c8C58512A3Be8

# Backend
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009

# Network
NEXT_PUBLIC_NETWORK=FUJI
```

**Contracts:**
```bash
# Deployment
PRIVATE_KEY=your_private_key
AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Verification
SNOWTRACE_API_KEY=your_snowtrace_api_key
```

### Optional Variables

```bash
# Custom Jitsi
NEXT_PUBLIC_JITSI_DOMAIN=meet.jit.si

# IPFS
NEXT_PUBLIC_IPFS_GATEWAY=https://ipfs.io/ipfs/

# Mainnet
NEXT_PUBLIC_AVALANCHE_RPC_URL=
NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS=
```

---

## Dependency Management Best Practices

### Version Pinning
- Most dependencies use exact versions (no `^` or `~`)
- Ensures consistent builds across environments
- Reduces risk of breaking changes

### Security Updates
- Regular dependency audits with `npm audit`
- Update security patches promptly
- Monitor GitHub security advisories

### Bundle Size Optimization
- Code splitting by vendor (Para, Ethers, Radix)
- Tree shaking enabled
- Dynamic imports for heavy components
- Bundle analysis with `@next/bundle-analyzer`

### Compatibility Considerations
- React 19 compatibility (some libraries may need updates)
- Next.js 15 App Router compatibility
- Node.js polyfills for browser (Para SDK requirement)
- TypeScript strict mode compatibility

---

## Migration Notes

### Ongoing Migrations

1. **Ethers.js v5 → v6 → Viem**
   - Frontend uses Ethers v6 (6.15.0)
   - Contracts use Ethers v5 (5.7.2)
   - Transitioning to Viem for better TypeScript support

2. **AuthContext → ProfessionalAuthContext**
   - Legacy `AuthContext` being phased out
   - New `ProfessionalAuthContext` with singleton pattern
   - Improved performance and caching

3. **Class Components → Functional Components**
   - All components use React hooks
   - No class components in codebase

### Deprecated Dependencies
- None currently deprecated, but monitoring:
  - Ethers.js v5 in contracts (should upgrade to v6)
  - Some Radix UI components may have newer versions

---

## Conclusion

This document provides a comprehensive overview of all external dependencies used in the Carpe Tempus platform. Regular updates to this document are recommended as dependencies are added, updated, or removed.

**Last Updated:** November 8, 2025

**Maintained By:** Development Team
