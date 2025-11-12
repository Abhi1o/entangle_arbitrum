# 🎨 Entangle Frontend - Next.js Application

This is the frontend application for Entangle, built with Next.js 15, TypeScript, and Tailwind CSS. It provides a modern, responsive interface for trading time on the blockchain.

## 🏗️ Architecture Overview

```
frontend/
├── app/                    # Next.js App Router pages
│   ├── auctions/          # Auction listings
│   ├── create-event/      # Auction creation
│   ├── dashboard/         # User dashboard
│   ├── event/[id]/        # Individual auction pages
│   ├── market-place/      # Main marketplace
│   ├── nfts/             # NFT management
│   └── page.tsx          # Homepage
├── components/            # Reusable React components
│   ├── auth/             # Authentication components
│   ├── auction/          # Auction-related components
│   ├── home-page/        # Homepage sections
│   ├── layout/           # Layout components
│   ├── nft/              # NFT components
│   ├── providers/        # Context providers
│   ├── shared/           # Shared utility components
│   ├── ui/               # Base UI components (shadcn/ui)
│   └── wallet/           # Wallet integration
├── hooks/                 # Custom React hooks
├── lib/                  # Utility libraries and services
├── public/               # Static assets
├── styles/               # Global styles
└── types/                # TypeScript type definitions
```

## ⚙️ Environment Configuration

This project uses a centralized environment configuration system for better type safety and validation.

### Quick Setup

1. **Copy the environment template:**
   ```bash
   cp .env.example .env.local
   ```

2. **Configure your variables:**
   Edit `.env.local` and set your values (see file for detailed documentation)

3. **Verify configuration:**
   ```bash
   npm run verify-env
   ```

### Required Variables

- `NEXT_PUBLIC_PARA_API_KEY` - Para SDK API key
- `NEXT_PUBLIC_BACKEND_URL` - Backend API URL
- `NEXT_PUBLIC_AVALANCHE_RPC_URL` - Avalanche RPC endpoint
- `NEXT_PUBLIC_FUJI_RPC_URL` - Fuji testnet RPC endpoint
- `NEXT_PUBLIC_BETA_CONTRACT_ADDRESS` - Auction contract address
- `NEXT_PUBLIC_BETA_CREATOR_TOKEN` - Creator token contract
- `NEXT_PUBLIC_BETA_POOL_MANAGER` - Pool manager contract

### Documentation

For complete environment variable documentation, see:
- **[Environment Variables Guide](docs/ENVIRONMENT_VARIABLES.md)** - Comprehensive documentation
- **[.env.local](.env.local)** - Inline documentation with examples
- **[.env.example](.env.example)** - Template for new developers

## 🚀 Key Features

### 🔐 Authentication & Wallet Integration
- **Para Wallet SDK**: Multi-chain wallet support
- **Social Login**: Twitter/email authentication
- **MetaMask Support**: Direct Ethereum wallet connection
- **Session Management**: Secure token handling

### 🏛️ Smart Contract Integration
- **Viem**: Modern Ethereum library for blockchain interactions
- **Multi-network**: Avalanche Fuji (testnet) and Mainnet support
- **Type-safe**: Full TypeScript integration with contract ABIs
- **Error Handling**: Comprehensive transaction error management

### 🎯 Auction System
- **Real-time Bidding**: Live auction updates
- **Anti-sniping Protection**: Automatic auction extensions
- **NFT Integration**: Meeting access passes
- **Payment Processing**: Automated fund distribution

### 🎨 User Interface
- **Modern Design**: Clean, professional interface
- **Responsive**: Mobile-first design approach
- **Dark Theme**: Optimized for extended use
- **Accessibility**: WCAG compliant components

## 🛠️ Technology Stack

### Core Framework
- **Next.js 15**: React framework with App Router
- **TypeScript**: Type-safe JavaScript
- **React 19**: Latest React features

### Styling
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn/ui**: Modern component library
- **Radix UI**: Accessible component primitives
- **Lucide React**: Beautiful icons

### Blockchain Integration
- **Viem**: Ethereum library
- **Para SDK**: Multi-chain wallet integration
- **Ethers.js**: Ethereum utilities (legacy support)
- **Wagmi**: React hooks for Ethereum

### State Management
- **React Query**: Server state management
- **React Hook Form**: Form state management
- **Zustand**: Client state management (if needed)

### Development Tools
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **TypeScript**: Static type checking

## 🔧 Environment Configuration

### Required Environment Variables

Create `.env.local` in the frontend directory:

```bash
# Para SDK Configuration
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key_here

# Smart Contract Configuration
NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS=0xcontract_address_here
NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS=0xcontract_address_here

# Blockchain Network Configuration
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc

# Optional: Backend API
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009

# Optional: Block Explorers
NEXT_PUBLIC_FUJI_EXPLORER_URL=https://testnet.snowtrace.io
NEXT_PUBLIC_AVALANCHE_EXPLORER_URL=https://snowtrace.io

# Optional: Additional Services
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud
NEXT_PUBLIC_ANALYTICS_ID=your_analytics_id
```

### Environment Variable Details

#### Para SDK Configuration
- `NEXT_PUBLIC_PARA_API_KEY`: API key from Para Dashboard
  - Get from: [https://para.money/dashboard](https://para.money/dashboard)
  - Required for wallet authentication

#### Smart Contract Configuration
- `NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS`: Contract address on Fuji testnet
- `NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS`: Contract address on Avalanche mainnet
  - Get from deployment scripts output

#### Network Configuration
- `NEXT_PUBLIC_FUJI_RPC_URL`: Avalanche Fuji RPC endpoint
- `NEXT_PUBLIC_AVALANCHE_RPC_URL`: Avalanche Mainnet RPC endpoint
  - Use default values or custom endpoints

## 📱 Pages & Routes

### Public Pages
- `/` - Homepage with hero and features
- `/market-place` - Browse active auctions
- `/auctions` - Detailed auction listings
- `/event/[id]` - Individual auction details

### Protected Pages (Require Authentication)
- `/dashboard` - User profile and activity
- `/create-event` - Create new auctions
- `/nfts` - Manage meeting NFTs

### Page Components

#### Homepage (`app/page.tsx`)
- Hero section with branding
- Feature showcase
- Call-to-action buttons
- Responsive design

#### Marketplace (`app/market-place/page.tsx`)
- Auction grid layout
- Filtering and sorting
- Real-time updates
- Pagination

#### Dashboard (`app/dashboard/page.tsx`)
- User statistics
- Active auctions
- Meeting history
- NFT collection

#### Create Event (`app/create-event/page.tsx`)
- Auction creation form
- Image upload
- Date/time picker
- Validation

## 🧩 Component Architecture

### Authentication Components (`components/auth/`)

#### UserAccountMenu
Comprehensive dropdown menu for authenticated users.

```typescript
import { UserAccountMenu } from "@/components/auth";

<UserAccountMenu />
```

**Features:**
- Real-time wallet balance
- Copy address functionality
- User status indicator
- Quick actions (settings, logout)
- Responsive design

#### AuthButton
Simple authentication toggle button.

```typescript
import { AuthButton } from "@/components/auth";

<AuthButton />
```

### Auction Components (`components/auction/`)

#### AuctionCard
Display individual auction in card format.

```typescript
import { AuctionCard } from "@/components/auction";

<AuctionCard auction={auctionData} />
```

**Props:**
- `auction`: Auction data object
- `showBidButton?`: Whether to show bid button
- `compact?`: Compact display mode

#### AuctionList
Grid of auction cards with filtering.

```typescript
import { AuctionList } from "@/components/auction";

<AuctionList 
  auctions={auctions}
  loading={loading}
  onFilter={handleFilter}
/>
```

#### ViemAuctionDemo
Interactive demo component for testing contract interactions.

```typescript
import { ViemAuctionDemo } from "@/components/auction";

<ViemAuctionDemo />
```

### NFT Components (`components/nft/`)

#### MeetingNFT
Display and manage meeting NFTs.

```typescript
import { MeetingNFT } from "@/components/nft";

<MeetingNFT 
  tokenId={tokenId}
  auctionId={auctionId}
  onBurn={handleBurn}
/>
```

#### NFTList
Grid of user's NFTs.

```typescript
import { NFTList } from "@/components/nft";

<NFTList 
  nfts={userNFTs}
  onSelect={handleSelect}
/>
```

### UI Components (`components/ui/`)

Based on [shadcn/ui](https://ui.shadcn.com/) with custom styling:

- **Button**: Various styles and sizes
- **Input**: Form inputs with validation
- **Dialog**: Modal dialogs
- **Card**: Content containers
- **Badge**: Status indicators
- **Toast**: Notifications
- **Dropdown**: Menu dropdowns
- **Form**: Form components with validation

## 🪝 Custom Hooks

### Authentication Hooks

#### useAuth
Central authentication state management.

```typescript
import { useAuth } from "@/hooks/use-auth";

const { 
  isLoggedIn, 
  walletAddress, 
  userInfo, 
  walletType, 
  account 
} = useAuth();
```

**Returns:**
- `isLoggedIn`: Boolean authentication status
- `walletAddress`: User's wallet address
- `userInfo`: User profile information
- `walletType`: Type of connected wallet
- `account`: Full Para account object

#### useAuthState
Lower-level authentication state.

```typescript
import { useAuthState } from "@/hooks/use-auth-state";

const { 
  isHydrated, 
  isInitialized, 
  authError 
} = useAuthState();
```

### Blockchain Hooks

#### useMeetingAuction
Interact with the MeetingAuction smart contract.

```typescript
import { useMeetingAuction } from "@/hooks/useMeetingAuction";

const {
  createAuction,
  placeBid,
  endAuction,
  getAuction,
  loading,
  error
} = useMeetingAuction();
```

#### useViemAuction
Advanced Viem-based contract interactions.

```typescript
import { useViemAuction } from "@/hooks/useViemAuction";

const {
  service,
  initialized,
  createAuction,
  placeBid,
  getActiveAuctions
} = useViemAuction();
```

### Utility Hooks

#### useWalletData
Fetch and cache wallet information.

```typescript
import { useWalletData } from "@/hooks/use-wallet-data";

const {
  balance,
  transactions,
  gasUsed,
  loading,
  refresh
} = useWalletData(walletAddress);
```

#### useApiIntegration
API service integration.

```typescript
import { useApiIntegration } from "@/hooks/use-api-integration";

const {
  createAuction,
  getAuctions,
  scheduleMeeting,
  loading,
  error
} = useApiIntegration();
```

## 🔌 Services & Libraries

### Smart Contract Service (`lib/contract.ts`)

Main service for blockchain interactions using Viem.

```typescript
import { MeetingAuctionService } from "@/lib/contract";

const service = new MeetingAuctionService('FUJI');
await service.initialize(accountData, paraClient);

// Create auction
const result = await service.createAuction(auctionData);

// Place bid
const bidResult = await service.placeBid(auctionId, bidAmount);
```

### API Service (`lib/api-service.ts`)

Backend API communication service.

```typescript
import { ApiService } from "@/lib/api-service";

const api = new ApiService();

// Authentication
await api.login(credentials);

// Auctions
const auctions = await api.getAuctions();

// Meetings
const meetings = await api.getMeetings();
```

### Utilities (`lib/utils.ts`)

Common utility functions.

```typescript
import { cn, formatCurrency, formatDate } from "@/lib/utils";

// Combine class names
const className = cn("base-class", conditionalClass && "conditional");

// Format currency
const price = formatCurrency("0.25", "AVAX");

// Format dates
const date = formatDate(timestamp);
```

## 🎨 Styling & Theming

### Tailwind Configuration

Custom theme configuration in `tailwind.config.ts`:

```typescript
module.exports = {
  theme: {
    extend: {
      colors: {
        // Custom color palette
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: "hsl(var(--primary))",
        secondary: "hsl(var(--secondary))",
        // ... more colors
      },
      fontFamily: {
        sans: ['DM Sans', ...defaultTheme.fontFamily.sans],
      },
    },
  },
};
```

### CSS Variables

Global CSS variables in `app/globals.css`:

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  /* ... more variables */
}

[data-theme="dark"] {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  /* ... dark theme variables */
}
```

### Component Styling

Components use a combination of:
- **Tailwind classes**: For layout and basic styling
- **CSS modules**: For component-specific styles
- **CSS variables**: For theme-aware colors
- **shadcn/ui**: For consistent component styling

## 🧪 Development & Testing

### Development Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint

# Clean build and restart
npm run clean-restart
```

### Code Quality

#### ESLint Configuration
```json
{
  "extends": [
    "next/core-web-vitals",
    "@typescript-eslint/recommended"
  ],
  "rules": {
    "no-unused-vars": "error",
    "@typescript-eslint/no-explicit-any": "warn"
  }
}
```

#### TypeScript Configuration
```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "exactOptionalPropertyTypes": true
  }
}
```

### Testing Strategy

#### Unit Testing (Planned)
- Jest for unit tests
- React Testing Library for component tests
- Mock blockchain interactions

#### Integration Testing (Planned)
- Playwright for E2E tests
- Test wallet connections
- Test auction flows

#### Manual Testing
- Test on multiple browsers
- Test responsive design
- Test wallet connections
- Test blockchain interactions

## 📦 Deployment

### Development Deployment
```bash
npm run dev
# Access at http://localhost:3000
```

### Production Build
```bash
npm run build
npm start
# Production server on port 3000
```

### Vercel Deployment
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy to Vercel
vercel --prod

# Or connect GitHub repository for automatic deployments
```

### Environment Variables for Deployment
Make sure to set all required environment variables in your deployment platform:
- Vercel: Project Settings → Environment Variables
- Netlify: Site Settings → Environment Variables
- Custom hosting: Set in your deployment environment

## 🔧 Configuration Files

### Next.js Configuration (`next.config.mjs`)
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    appDir: true,
  },
  images: {
    domains: ['gateway.pinata.cloud'],
  },
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
    };
    return config;
  },
};

export default nextConfig;
```

### TypeScript Configuration (`tsconfig.json`)
```json
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "es6"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "baseUrl": ".",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

## 🚀 Performance Optimization

### Image Optimization
- Next.js Image component for automatic optimization
- WebP format support
- Lazy loading by default

### Bundle Optimization
- Automatic code splitting
- Tree shaking for unused code
- Dynamic imports for large components

### Caching Strategy
- React Query for API response caching
- Browser caching for static assets
- Service worker for offline functionality (planned)

## 🐛 Troubleshooting

### Common Issues

#### Wallet Connection Issues
```typescript
// Check if Para SDK is properly initialized
if (!process.env.NEXT_PUBLIC_PARA_API_KEY) {
  console.error('Para API key is missing');
}

// Verify network configuration
console.log('Current network:', getCurrentNetwork());
```

#### Smart Contract Interaction Issues
```typescript
// Check contract address
console.log('Contract address:', CONTRACT_CONFIG.FUJI.contractAddress);

// Verify RPC connection
const client = createPublicClient({
  chain: avalancheFuji,
  transport: http(process.env.NEXT_PUBLIC_FUJI_RPC_URL)
});
```

#### Build Issues
```bash
# Clear Next.js cache
rm -rf .next

# Clear node modules
rm -rf node_modules package-lock.json
npm install

# Check for TypeScript errors
npm run build
```

### Debug Mode
Enable debug logging by setting:
```bash
DEBUG=entangle:* npm run dev
```

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Viem Documentation](https://viem.sh/)
- [Para SDK Documentation](https://docs.para.money/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [shadcn/ui Documentation](https://ui.shadcn.com/)

---

**Built with ❤️ using modern web technologies**

For more information, see the main project [README](../README.md) or check out the [API Documentation](../API_DOCUMENTATION.md).
