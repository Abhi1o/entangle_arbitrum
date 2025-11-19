# Component Architecture Documentation

## Overview

The Carpe Tempus platform follows a modern React component architecture built on Next.js 15 with the App Router. The architecture emphasizes performance optimization through code splitting, lazy loading, and efficient state management.

## Table of Contents

1. [Routing Structure](#routing-structure)
2. [Component Hierarchy](#component-hierarchy)
3. [Shared Components](#shared-components)
4. [Component Props Interfaces](#component-props-interfaces)
5. [Lazy Loading Strategy](#lazy-loading-strategy)
6. [Code Splitting Configuration](#code-splitting-configuration)
7. [Data Flow Patterns](#data-flow-patterns)

---

## 1. Routing Structure

### App Router Structure

The application uses Next.js 15 App Router with the following page structure:

```
frontend/app/
├── page.tsx                    # Home/Landing page
├── layout.tsx                  # Root layout with providers
├── dashboard/
│   ├── page.tsx               # User dashboard (host & attendee views)
│   └── layout.tsx             # Dashboard-specific layout
├── market-place/
│   ├── page.tsx               # Auction marketplace
│   └── layout.tsx             # Marketplace layout
├── create-event/
│   ├── page.tsx               # Event creation page
│   └── layout.tsx             # Create event layout
├── event/[id]/
│   ├── page.tsx               # Individual event detail page
│   └── layout.tsx             # Event detail layout
├── meeting/[roomId]/
│   └── page.tsx               # Jitsi meeting room
├── nfts/
│   └── page.tsx               # NFT collection view
└── api/
    ├── auctions/              # Auction API routes
    └── meetings/              # Meeting API routes
```

### Route Characteristics


**Home Page (`/`)**
- Server-side rendered for SEO
- Composed of multiple section components
- Lazy loads heavy components below the fold
- No authentication required

**Dashboard (`/dashboard`)**
- Client-side rendered with authentication guard
- Dual-mode interface (host/attendee tabs)
- Heavy data fetching and state management
- Lazy loads chart components

**Marketplace (`/market-place`)**
- Client-side rendered with optional authentication
- Real-time auction data updates
- Lazy loads ended auctions on demand
- Implements infinite scroll patterns

**Create Event (`/create-event`)**
- Client-side rendered with authentication required
- Auto-opens modal on page load
- Redirects to dashboard on close
- Heavy form validation and blockchain interaction

**Event Detail (`/event/[id]`)**
- Dynamic route with auction ID parameter
- Client-side rendered with real-time updates
- Supports bidding, cancellation, and NFT burning
- Complex state management for transaction flows

**Meeting Room (`/meeting/[roomId]`)**
- Client-side rendered with NFT verification
- Embeds Jitsi video conferencing
- Access control based on NFT ownership

---

## 2. Component Hierarchy

### Page Component Structure


#### Home Page Hierarchy

```
Home (page.tsx)
├── Hero
├── MMSection
├── Trending
├── StepsSection
├── Testimonial
├── FeaturesShowcase
├── SecurityTrust
├── FAQ
└── Footer
```

**Component Responsibilities:**
- **Hero**: Main landing section with animated logo and CTA
- **MMSection**: Moments/meetings showcase section
- **Trending**: Displays trending auctions (first 8)
- **StepsSection**: How-it-works guide with bento grid layout
- **Testimonial**: User testimonials carousel
- **FeaturesShowcase**: Platform features highlight
- **SecurityTrust**: Security and trust indicators
- **FAQ**: Frequently asked questions accordion
- **Footer**: Site footer with links and social media

#### Dashboard Hierarchy

```
Dashboard (page.tsx)
├── Tab Switcher (Host/Attendee)
├── Quick Actions Bar
│   ├── Refresh Button
│   └── Create Event / Browse Events Button
├── Host Dashboard View
│   ├── Events In Auction Section
│   │   └── EventCard[] (with cancel action)
│   ├── Upcoming Events Section
│   │   └── EventCard[] (with join meeting action)
│   └── Past Events Section
│       └── EventCard[]
├── Attendee Dashboard View
│   ├── My Bids Section
│   │   └── BidCard[]
│   ├── Won Auctions Section
│   │   └── EventCard[] (with burn NFT action)
│   └── Past Events Section
│       └── EventCard[]
├── CancelAuctionModal
├── NFTBurnModal
└── LoadingSpinner / EmptyState
```


**Component Responsibilities:**
- **EventCard**: Displays auction/event information with action buttons
- **BidCard**: Shows bid information with status indicators
- **CancelAuctionModal**: Confirms auction cancellation
- **NFTBurnModal**: Handles NFT burning for meeting access
- **LoadingSpinner**: Shows loading state during data fetching
- **EmptyState**: Displays when no data is available

#### Marketplace Hierarchy

```
MarketPlace (page.tsx)
├── AuctionStateManager (wrapper)
│   ├── TradingDashboard
│   ├── TrendingCreatorCoins
│   ├── Active Auctions Section
│   │   ├── TextHeading
│   │   ├── View All Button
│   │   └── TrendingCard[] (grid)
│   ├── Ended Auctions Section (lazy loaded)
│   │   ├── TextHeading
│   │   ├── Load Button
│   │   └── TrendingCard[] (grid)
│   └── NoActiveAuctions (empty state)
└── DemoPoolCreator Modal
```

**Component Responsibilities:**
- **AuctionStateManager**: Manages auction data fetching and state
- **TradingDashboard**: Shows trading statistics and charts
- **TrendingCreatorCoins**: Displays trending creator tokens
- **TrendingCard**: Individual auction card with real-time countdown
- **NoActiveAuctions**: Empty state with refresh action

#### Event Detail Hierarchy

```
EventDetail (event/[id]/page.tsx)
├── Event Header
│   ├── Profile Image
│   ├── Creator Info
│   └── Action Buttons (Share, Cancel)
├── Event Details Section
│   ├── Event Title
│   ├── Date & Time
│   ├── Duration
│   └── Description
├── Bidding Section
│   ├── Current Bid Display
│   ├── Reserve Price
│   ├── Time Remaining
│   └── Place Bid Button
├── Transaction History
│   └── DivTable (bid history)
├── BiddingComponent Modal
├── CancelEventModal
├── NFTBurnModal
├── CreatorMeetingAccessModal
└── ShareModal
```


**Component Responsibilities:**
- **BiddingComponent**: Handles bid placement with transaction status
- **CancelEventModal**: Confirms event cancellation for hosts
- **NFTBurnModal**: Manages NFT burning for winners
- **CreatorMeetingAccessModal**: Provides meeting access for creators
- **ShareModal**: Social sharing functionality
- **DivTable**: Displays transaction history in table format

---

## 3. Shared Components

### Card Components

#### TrendingCard
**Location**: `frontend/components/cards/trending-card.tsx`

**Purpose**: Displays auction information in a modern card format with real-time updates

**Key Features**:
- Real-time countdown timer
- Dynamic status badges (hot, ending-soon, ended, new)
- Hover animations with bid button reveal
- Twitter profile integration
- Responsive image handling with fallbacks
- Click-through navigation to event detail

**Props Interface**:
```typescript
interface TrendingCardProps {
  profileImage: string;
  name: string;
  username: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  floorPrice: string;
  currentBid: string;
  timeRemaining?: string;
  bidCount?: number;
  status?: "active" | "ending-soon" | "hot" | "new";
  category?: string;
  verified?: boolean;
  followers?: number;
  posts?: number;
  onBid?: () => void;
  bidderCount?: number;
  endTime?: number;
  startTime?: number;
  auctionId?: number;
}
```


#### EventCard
**Location**: `frontend/components/shared/event-card.tsx`

**Purpose**: Simple event card for basic auction display

**Props Interface**:
```typescript
interface EventCardProps {
  profileImage: string;
  name: string;
  username: string;
  title: string;
  date: string;
  time: string;
  floorPrice: string;
  currentBid: string;
  href?: string;
}
```

#### AuctionCard
**Location**: `frontend/components/auction/AuctionCard.tsx`

**Purpose**: Interactive auction card with bidding functionality

**Key Features**:
- Direct blockchain interaction
- Real-time auction data updates
- Bid placement with transaction signing
- Withdrawal functionality for outbid users
- Host controls for ending auction
- NFT token display for completed auctions

**Props Interface**:
```typescript
interface AuctionCardProps {
  auctionId: number;
  service: MeetingAuctionService;
  onUpdate?: () => void;
}
```

### NFT Components

#### MeetingNFT
**Location**: `frontend/components/nft/MeetingNFT.tsx`

**Purpose**: Displays NFT details and handles burning for meeting access

**Key Features**:
- Two-step verification process (verify access → burn NFT)
- Backend API integration for meeting access
- Transaction status tracking
- Meeting metadata display
- Security warnings for irreversible actions

**Props Interface**:
```typescript
interface MeetingNFTProps {
  tokenId: number;
  service: MeetingAuctionService;
  onBurn?: () => void;
}
```


### Modal Components

#### NFTBurnModal
**Location**: `frontend/components/modals/NFTBurnModal.tsx`

**Purpose**: Handles NFT burning workflow for meeting access

**Key Features**:
- Blockchain transaction for NFT burning
- Backend API call for meeting URL generation
- Transaction status tracking
- Error handling with user-friendly messages
- Success callback with meeting data

#### CreatorMeetingAccessModal
**Location**: `frontend/components/modals/CreatorMeetingAccessModal.tsx`

**Purpose**: Provides direct meeting access for auction creators

**Key Features**:
- Direct meeting creation without NFT burning
- Host-specific access controls
- Meeting URL generation
- Integration with Jitsi API

#### CancelAuctionModal
**Location**: `frontend/components/ui/cancel-auction-modal.tsx`

**Purpose**: Confirms auction cancellation with details

**Key Features**:
- Auction summary display
- Confirmation workflow
- Transaction signing
- Loading states

#### ShareModal
**Location**: `frontend/components/shared/share-modal.tsx`

**Purpose**: Social sharing functionality

**Key Features**:
- Multiple platform support (Twitter, Facebook, LinkedIn)
- Copy link functionality
- QR code generation (optional)

### UI Components

#### Button
**Location**: `frontend/components/ui/button.tsx`

**Purpose**: Reusable button component with variants

**Variants**:
- default
- destructive
- outline
- secondary
- ghost
- link


#### FormInput
**Location**: `frontend/components/ui/form-input.tsx`

**Purpose**: Styled input component for forms

**Features**:
- Consistent styling across the app
- Error state handling
- Label integration
- Validation support

#### FormButton
**Location**: `frontend/components/ui/form-button.tsx`

**Purpose**: Form-specific button with loading states

**Features**:
- Loading spinner integration
- Disabled state handling
- Form submission optimization

#### DivTable
**Location**: `frontend/components/shared/div-table.tsx`

**Purpose**: Responsive table component using div elements

**Props Interface**:
```typescript
interface TransactionTableData {
  columns: string[];
  rows: string[][];
}
```

**Features**:
- Mobile-responsive design
- Sortable columns (optional)
- Pagination support (optional)
- Custom cell rendering

### Layout Components

#### Container
**Location**: `frontend/components/layout/container.tsx`

**Purpose**: Consistent page width and padding

**Features**:
- Responsive max-width
- Horizontal padding
- Centered content

#### Footer
**Location**: `frontend/components/layout/footer.tsx`

**Purpose**: Site footer with links and information

**Features**:
- Social media links
- Navigation links
- Copyright information
- Newsletter signup (optional)


---

## 4. Component Props Interfaces

### Common Patterns

#### Auction Data Interface

```typescript
interface AuctionData {
  id: number;
  host: string;
  twitterId: string;
  startTime: number;
  endTime: number;
  duration: number;
  reservePrice: string;
  highestBid: string;
  highestBidder: string;
  meetingDuration: number;
  metadataIPFS: string;
  isActive: boolean;
  isEnded: boolean;
  nftTokenId?: number;
  // Parsed metadata fields
  eventName?: string;
  sellerName?: string;
  dateOfEvent?: string;
  startTimeFormatted?: string;
  endTimeFormatted?: string;
  profileImage?: string;
  // Time calculation fields
  endTimeMs?: number;
  startTimeMs?: number;
}
```

#### Bid Transaction Interface

```typescript
interface BidTransaction {
  bidder: string;
  amount: bigint;
  timestamp: bigint;
  blockNumber?: bigint;
  isOutbid?: boolean;
}
```

#### Burnable NFT Interface

```typescript
interface BurnableNFT {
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


### Modal Props Patterns

#### Standard Modal Props

```typescript
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  isLoading?: boolean;
}
```

#### Transaction Modal Props

```typescript
interface TransactionModalProps extends ModalProps {
  auctionId: number;
  contractService: MeetingAuctionService | null;
  onTransactionSuccess: () => void;
  auctionData?: {
    id: string;
    title: string;
    currentBid: string;
    bidCount: number;
    timeLeft: string;
  };
}
```

### Status Type Patterns

```typescript
type BidStatus = "idle" | "loading" | "success" | "error";
type MintStatus = "loading" | "success" | "error";
type CancelStatus = "confirm" | "loading" | "success" | "error";
type AuthStatus = "unauthenticated" | "authenticating" | "authenticated" | "error";
```

---

## 5. Lazy Loading Strategy

### Dynamic Import Configuration

**Location**: `frontend/lib/dynamic-imports.tsx`

The application implements a comprehensive lazy loading strategy to optimize initial page load and runtime performance.

#### Loading Components

```typescript
const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-4">
    <div className="w-6 h-6 border-2 border-yellow-500 
                    border-t-transparent rounded-full animate-spin" />
  </div>
);

const PageLoading = () => (
  <div className="min-h-screen bg-black flex items-center justify-center">
    <div className="text-center">
      <div className="w-12 h-12 border-2 border-yellow-500 
                      border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-yellow-500">Loading...</p>
    </div>
  </div>
);
```


#### Heavy Component Lazy Loading

```typescript
export const DynamicComponents = {
  // Para SDK - load only when wallet connection needed
  ParaProvider: dynamic(
    () => import('@getpara/react-sdk').then(mod => ({ default: mod.ParaProvider })),
    { ssr: false, loading: () => <PageLoading /> }
  ),

  // Chart components - load only on dashboard
  Chart: dynamic(
    () => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })),
    { ssr: false, loading: () => <div className="h-64 bg-gray-800 rounded animate-pulse" /> }
  ),

  // Modal components - load on demand
  EventPostingModal: dynamic(
    () => import('@/components/shared/event-posting-modal'),
    { ssr: false, loading: () => <ModalLoading /> }
  ),

  // Page components - load on route navigation
  MarketPlace: dynamic(
    () => import('@/app/market-place/page'),
    { ssr: false, loading: () => <PageLoading /> }
  ),

  Dashboard: dynamic(
    () => import('@/app/dashboard/page'),
    { ssr: false, loading: () => <PageLoading /> }
  ),
};
```

#### Library Lazy Loading

```typescript
export const LazyLibraries = {
  // Ethers.js - load only when wallet connected
  ethers: () => import('ethers').catch(err => {
    console.warn('Failed to load ethers:', err);
    return { ethers: null };
  }),
  
  // Para SDK - load only when needed
  para: () => import('@getpara/core-sdk').catch(err => {
    console.warn('Failed to load Para SDK:', err);
    return { para: null };
  }),
  
  // Chart libraries - load on dashboard
  recharts: () => import('recharts').catch(err => {
    console.warn('Failed to load recharts:', err);
    return { recharts: null };
  }),
  
  // Form libraries - load on form pages
  reactHookForm: () => import('react-hook-form').catch(err => {
    console.warn('Failed to load react-hook-form:', err);
    return { reactHookForm: null };
  }),
};
```


#### Preloading Utilities

```typescript
export const DynamicLoadingUtils = {
  // Preload critical components on app init
  preloadCritical: () => {
    import('@/components/optimized-loading');
    import('@/components/ui/button');
  },

  // Preload based on route
  preloadByRoute: (route: string) => {
    switch (route) {
      case '/market-place':
        import('@/app/market-place/page');
        break;
      case '/dashboard':
        import('@/app/dashboard/page');
        import('recharts');
        break;
      case '/create-event':
        import('@/app/create-event/page');
        import('@/components/shared/event-posting-modal');
        break;
    }
  },

  // Preload on hover for instant navigation
  preloadOnHover: (component: keyof typeof DynamicComponents) => {
    console.log(`Preloading ${component}...`);
    // Trigger dynamic import
  },
};
```

### Lazy Loading Best Practices

1. **Route-based splitting**: Each page is a separate chunk
2. **Component-based splitting**: Heavy components loaded on demand
3. **Library splitting**: Large libraries loaded only when needed
4. **Preloading on hover**: Instant navigation experience
5. **Error boundaries**: Graceful fallbacks for failed imports
6. **Loading states**: Consistent loading UI across the app

---

## 6. Code Splitting Configuration

### Next.js Configuration

**Location**: `frontend/next.config.mjs`

#### Webpack Optimization

```javascript
config.optimization = {
  splitChunks: {
    chunks: 'all',
    minSize: 10000,
    maxSize: 200000,
    cacheGroups: {
      // Para SDK - separate chunk (priority 20)
      para: {
        test: /[\\/]node_modules[\\/]@getpara[\\/]/,
        name: 'para',
        chunks: 'all',
        priority: 20,
        enforce: true,
      },
      // Ethers.js - separate chunk (priority 19)
      ethers: {
        test: /[\\/]node_modules[\\/]ethers[\\/]/,
        name: 'ethers',
        chunks: 'all',
        priority: 19,
        enforce: true,
      },
      // React Query - separate chunk (priority 18)
      reactQuery: {
        test: /[\\/]node_modules[\\/]@tanstack[\\/]/,
        name: 'react-query',
        chunks: 'all',
        priority: 18,
        enforce: true,
      },
      // Radix UI - separate chunk (priority 17)
      radix: {
        test: /[\\/]node_modules[\\/]@radix-ui[\\/]/,
        name: 'radix',
        chunks: 'all',
        priority: 17,
        enforce: true,
      },
      // Chart libraries - separate chunk (priority 16)
      charts: {
        test: /[\\/]node_modules[\\/](recharts|d3)[\\/]/,
        name: 'charts',
        chunks: 'all',
        priority: 16,
        enforce: true,
      },
      // Form libraries - separate chunk (priority 15)
      forms: {
        test: /[\\/]node_modules[\\/](react-hook-form|zod|@hookform)[\\/]/,
        name: 'forms',
        chunks: 'all',
        priority: 15,
        enforce: true,
      },
      // Utility libraries - separate chunk (priority 14)
      utils: {
        test: /[\\/]node_modules[\\/](date-fns|lodash|moment|clsx)[\\/]/,
        name: 'utils',
        chunks: 'all',
        priority: 14,
        enforce: true,
      },
      // Other vendor libraries (priority 10)
      vendor: {
        test: /[\\/]node_modules[\\/]/,
        name: 'vendors',
        chunks: 'all',
        priority: 10,
        minChunks: 2,
      },
      // Common chunks (priority 5)
      common: {
        name: 'common',
        minChunks: 2,
        chunks: 'all',
        priority: 5,
        reuseExistingChunk: true,
      },
    },
  },
  sideEffects: false, // Enable tree shaking
};
```


#### Package Optimization

```javascript
experimental: {
  optimizeCss: true,
  optimizePackageImports: [
    '@radix-ui/react-icons', 
    'lucide-react',
    '@radix-ui/react-dialog',
    '@radix-ui/react-dropdown-menu',
    '@radix-ui/react-popover',
    '@radix-ui/react-select',
    '@radix-ui/react-tabs',
    '@radix-ui/react-toast',
    '@radix-ui/react-tooltip'
  ],
  esmExternals: true,
}
```

### Bundle Analysis

The configuration includes bundle analyzer support:

```bash
ANALYZE=true npm run build
```

This generates a visual representation of bundle sizes to identify optimization opportunities.

### Code Splitting Benefits

1. **Reduced Initial Load**: Main bundle < 200KB
2. **Faster Time to Interactive**: Critical path optimized
3. **Better Caching**: Vendor chunks cached separately
4. **Parallel Loading**: Multiple chunks loaded simultaneously
5. **On-Demand Loading**: Heavy features loaded when needed

---

## 7. Data Flow Patterns

### Component Data Flow

#### Top-Down Data Flow (Props)

```
Page Component
  ├─> Fetches data from API/Blockchain
  ├─> Transforms data to component format
  └─> Passes props to child components
      ├─> Card Components (display)
      ├─> Modal Components (actions)
      └─> UI Components (interaction)
```

#### Bottom-Up Event Flow (Callbacks)

```
UI Component (Button Click)
  └─> Triggers callback prop
      └─> Parent Component Handler
          ├─> Updates local state
          ├─> Calls API/Blockchain
          └─> Refreshes data
              └─> Re-renders children with new props
```


### State Management Patterns

#### Local Component State

Used for UI-specific state that doesn't need to be shared:

```typescript
const [isModalOpen, setIsModalOpen] = useState(false);
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);
```

#### Lifted State

Shared state lifted to common parent:

```typescript
// Parent Component
const [auctions, setAuctions] = useState<AuctionData[]>([]);
const [selectedAuction, setSelectedAuction] = useState<AuctionData | null>(null);

// Child Components receive via props
<AuctionGrid auctions={auctions} onSelect={setSelectedAuction} />
<AuctionDetail auction={selectedAuction} />
```

#### Context-Based State

Global state managed through React Context:

```typescript
// ProfessionalAuthContext
const { 
  isAuthenticated, 
  user, 
  walletAddress,
  refreshAuth,
  logout 
} = useAuth();

// Available in any component via useAuth() hook
```

#### Service-Based State

Singleton services maintain their own state:

```typescript
// MeetingAuctionService (singleton)
const service = MeetingAuctionService.getInstance();
await service.initialize({ accountData, paraClient });

// ApiService (singleton with caching)
const apiService = ApiService.getInstance();
const data = await apiService.getMyMeetings(); // Cached for 30s
```

### Data Fetching Patterns

#### Initial Load Pattern

```typescript
useEffect(() => {
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchAuctions();
      setAuctions(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  
  loadData();
}, []); // Run once on mount
```


#### Cached Fetch Pattern

```typescript
const dataCacheRef = useRef({
  lastLoadTime: 0,
  cacheKey: '',
  data: null
});

const loadData = useCallback(async (forceRefresh = false) => {
  const cacheKey = `${userAddress}-${dataLoaded}`;
  const now = Date.now();
  const CACHE_DURATION = 30000; // 30 seconds

  // Check cache first
  if (!forceRefresh &&
      dataCacheRef.current.cacheKey === cacheKey &&
      now - dataCacheRef.current.lastLoadTime < CACHE_DURATION) {
    console.log('Using cached data');
    return;
  }

  // Fetch fresh data
  const data = await fetchData();
  
  // Update cache
  dataCacheRef.current = {
    lastLoadTime: now,
    cacheKey,
    data
  };
}, [userAddress, dataLoaded]);
```

#### Lazy Load Pattern

```typescript
const [endedAuctions, setEndedAuctions] = useState([]);
const [endedLoaded, setEndedLoaded] = useState(false);

const loadEndedAuctions = async () => {
  if (endedLoaded) return; // Already loaded
  
  setLoading(true);
  const data = await fetchEndedAuctions();
  setEndedAuctions(data);
  setEndedLoaded(true);
  setLoading(false);
};

// Triggered by user action
<Button onClick={loadEndedAuctions}>
  Load Ended Auctions
</Button>
```

#### Real-Time Update Pattern

```typescript
useEffect(() => {
  if (!endTime) return;

  const calculateTimeRemaining = () => {
    const now = Date.now();
    const timeDiff = endTime - now;
    
    if (timeDiff <= 0) {
      setIsEnded(true);
      setTimeLeft("Ended");
      return;
    }

    // Calculate and format time
    const hours = Math.floor(timeDiff / (1000 * 60 * 60));
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
    setTimeLeft(`${hours}h ${minutes}m`);
  };

  // Update immediately
  calculateTimeRemaining();

  // Update every second
  const interval = setInterval(calculateTimeRemaining, 1000);

  return () => clearInterval(interval);
}, [endTime]);
```


### Transaction Flow Pattern

```typescript
const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

const handleTransaction = async () => {
  setStatus("loading");
  
  try {
    // Step 1: Prepare transaction
    const tx = await service.prepareTransaction(params);
    
    // Step 2: Sign with wallet
    const signedTx = await paraClient.signTransaction(tx);
    
    // Step 3: Broadcast to blockchain
    const result = await service.broadcastTransaction(signedTx);
    
    // Step 4: Wait for confirmation
    await result.wait();
    
    // Step 5: Update backend
    await apiService.recordTransaction(result.hash);
    
    setStatus("success");
    onSuccess?.();
  } catch (error) {
    setStatus("error");
    handleError(error);
  }
};
```

### Component Communication Patterns

#### Parent-Child Communication (Props & Callbacks)

```typescript
// Parent
<ChildComponent 
  data={parentData}
  onAction={(result) => handleChildAction(result)}
/>

// Child
const ChildComponent = ({ data, onAction }) => {
  const handleClick = () => {
    const result = processData(data);
    onAction(result);
  };
  
  return <button onClick={handleClick}>Action</button>;
};
```

#### Sibling Communication (Lifted State)

```typescript
// Parent manages shared state
const [sharedData, setSharedData] = useState(null);

<SiblingA data={sharedData} onUpdate={setSharedData} />
<SiblingB data={sharedData} />
```

#### Cross-Component Communication (Context)

```typescript
// Provider
<AuthContext.Provider value={{ user, login, logout }}>
  <App />
</AuthContext.Provider>

// Consumer (anywhere in tree)
const { user, logout } = useAuth();
```


---

## Component Architecture Diagrams

### Overall Component Flow

```
┌─────────────────────────────────────────────────────────────┐
│                        Root Layout                           │
│  ├─ ParaProvider (Wallet & Auth)                            │
│  ├─ AuthContext (Global Auth State)                         │
│  └─ ThemeProvider (Dark Mode)                               │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Page Components                         │
│  ├─ Home (SSR)                                              │
│  ├─ Dashboard (CSR + Auth)                                  │
│  ├─ Marketplace (CSR)                                       │
│  ├─ Create Event (CSR + Auth)                              │
│  └─ Event Detail (CSR + Dynamic)                           │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Shared Components                          │
│  ├─ Cards (TrendingCard, EventCard, AuctionCard)           │
│  ├─ Modals (NFTBurn, Cancel, Share, Bidding)               │
│  ├─ UI (Button, Input, Table, Badge)                       │
│  └─ Layout (Container, Footer, Header)                     │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                             │
│  ├─ MeetingAuctionService (Blockchain)                     │
│  ├─ ApiService (Backend API)                               │
│  ├─ AuthManager (Authentication)                           │
│  └─ SessionManager (Session State)                         │
└─────────────────────────────────────────────────────────────┘
```

### Dashboard Component Flow

```
Dashboard Page
    │
    ├─> useAuth() ──────────────> AuthContext
    │                                  │
    │                                  └─> AuthManager
    │
    ├─> useMeetingApi() ────────────> ApiService
    │                                  │
    │                                  └─> Backend API
    │
    ├─> MeetingAuctionService ──────> Blockchain
    │       │
    │       ├─> getHostDashboard()
    │       └─> getUserDashboard()
    │
    ├─> Tab State (Host/Attendee)
    │
    ├─> Host View
    │   ├─> Events In Auction
    │   │   └─> EventCard[]
    │   │       └─> CancelAuctionModal
    │   ├─> Upcoming Events
    │   │   └─> EventCard[]
    │   │       └─> JoinMeeting()
    │   └─> Past Events
    │       └─> EventCard[]
    │
    └─> Attendee View
        ├─> My Bids
        │   └─> BidCard[]
        ├─> Won Auctions
        │   └─> EventCard[]
        │       └─> NFTBurnModal
        └─> Past Events
            └─> EventCard[]
```


### Marketplace Component Flow

```
Marketplace Page
    │
    ├─> AuctionStateManager (Wrapper)
    │   │
    │   ├─> fetchAllAuctions()
    │   │   ├─> MeetingAuctionService.getActiveAuctions()
    │   │   └─> Transform to AuctionData[]
    │   │
    │   └─> Provides: { auctions, loading, error, refresh }
    │
    ├─> TradingDashboard
    │   └─> Trading statistics & charts
    │
    ├─> TrendingCreatorCoins
    │   └─> Creator token prices
    │
    ├─> Active Auctions Section
    │   ├─> TextHeading
    │   ├─> View All Button
    │   └─> TrendingCard[] (grid)
    │       ├─> Real-time countdown
    │       ├─> Status badges
    │       └─> Click → Event Detail
    │
    └─> Ended Auctions Section (Lazy)
        ├─> Load Button
        └─> TrendingCard[] (grid)
```

### Event Detail Component Flow

```
Event Detail Page
    │
    ├─> URL Params: auctionId
    │
    ├─> Initialize Contract Service
    │   └─> MeetingAuctionService.getInstance()
    │
    ├─> Fetch Auction Data
    │   ├─> service.getAuctionSafe(auctionId)
    │   └─> Parse metadata from IPFS
    │
    ├─> Check User Role
    │   ├─> isHost? (wallet === auction.host)
    │   └─> isWinner? (wallet === auction.highestBidder)
    │
    ├─> Event Header
    │   ├─> Profile Image
    │   ├─> Creator Info
    │   └─> Action Buttons
    │       ├─> Share Button → ShareModal
    │       └─> Cancel Button → CancelEventModal (host only)
    │
    ├─> Event Details
    │   ├─> Title, Date, Time
    │   ├─> Duration
    │   └─> Description
    │
    ├─> Bidding Section
    │   ├─> Current Bid Display
    │   ├─> Reserve Price
    │   ├─> Time Remaining (real-time)
    │   └─> Place Bid Button → BiddingComponent
    │
    ├─> Transaction History
    │   └─> DivTable (bid history)
    │
    ├─> Winner Actions (if isWinner && auction.ended)
    │   └─> Burn NFT Button → NFTBurnModal
    │
    └─> Host Actions (if isHost && auction.ended)
        └─> Join Meeting Button → CreatorMeetingAccessModal
```


---

## Performance Optimization Strategies

### Component-Level Optimizations

#### 1. Memoization

```typescript
// Memoize expensive calculations
const formattedAuctions = useMemo(() => {
  return auctions.map(formatAuctionForCard);
}, [auctions]);

// Memoize callbacks to prevent re-renders
const handleBid = useCallback(async (auctionId, amount) => {
  await placeBid(auctionId, amount);
}, [placeBid]);

// Memoize components
const MemoizedCard = React.memo(TrendingCard, (prev, next) => {
  return prev.auctionId === next.auctionId && 
         prev.endTime === next.endTime;
});
```

#### 2. Lazy Rendering

```typescript
// Render only visible items
const [visibleCount, setVisibleCount] = useState(8);

const visibleAuctions = auctions.slice(0, visibleCount);

<Button onClick={() => setVisibleCount(prev => prev + 8)}>
  Load More
</Button>
```

#### 3. Debouncing & Throttling

```typescript
// Debounce search input
const debouncedSearch = useMemo(
  () => debounce((query) => {
    searchAuctions(query);
  }, 300),
  []
);

// Throttle scroll events
const throttledScroll = useMemo(
  () => throttle(() => {
    handleScroll();
  }, 100),
  []
);
```

### Image Optimization

```typescript
// Next.js Image component with optimization
<Image
  src={profileImage}
  alt="Profile"
  width={400}
  height={400}
  loading="lazy"
  placeholder="blur"
  blurDataURL="/placeholder.jpg"
/>

// Fallback for external images
const [imageError, setImageError] = useState(false);
const imageSrc = imageError ? "/fallback.png" : profileImage;

<img 
  src={imageSrc}
  onError={() => setImageError(true)}
  loading="lazy"
/>
```


### Bundle Size Optimization

#### Current Bundle Breakdown

```
Main Bundle:        ~180 KB (gzipped)
Para SDK:           ~120 KB (lazy loaded)
Ethers.js:          ~90 KB (lazy loaded)
Radix UI:           ~60 KB (code split)
Charts:             ~80 KB (lazy loaded)
Forms:              ~40 KB (lazy loaded)
Utilities:          ~30 KB (code split)
```

#### Optimization Techniques

1. **Tree Shaking**: Remove unused code
2. **Code Splitting**: Separate vendor chunks
3. **Dynamic Imports**: Load on demand
4. **Package Optimization**: Import only needed modules
5. **Compression**: Gzip/Brotli compression

---

## Best Practices & Patterns

### Component Design Principles

1. **Single Responsibility**: Each component has one clear purpose
2. **Composition over Inheritance**: Build complex UIs from simple components
3. **Props Drilling Limit**: Use context for deeply nested props
4. **Controlled Components**: Parent controls component state
5. **Error Boundaries**: Graceful error handling

### Naming Conventions

```typescript
// Components: PascalCase
const TrendingCard = () => {};

// Hooks: camelCase with 'use' prefix
const useAuth = () => {};

// Utilities: camelCase
const formatPrice = () => {};

// Constants: UPPER_SNAKE_CASE
const API_BASE_URL = '';

// Types/Interfaces: PascalCase
interface AuctionData {}
type BidStatus = 'idle' | 'loading';
```

### File Organization

```
components/
├── cards/              # Card components
├── modals/             # Modal components
├── ui/                 # Base UI components
├── shared/             # Shared utilities
├── layout/             # Layout components
├── auction/            # Auction-specific
├── nft/                # NFT-specific
└── providers/          # Context providers
```


### Testing Strategy

#### Unit Testing

```typescript
// Component testing
describe('TrendingCard', () => {
  it('renders auction data correctly', () => {
    render(<TrendingCard {...mockAuctionData} />);
    expect(screen.getByText('Event Title')).toBeInTheDocument();
  });

  it('shows ended status when time expires', () => {
    render(<TrendingCard endTime={Date.now() - 1000} />);
    expect(screen.getByText('Ended')).toBeInTheDocument();
  });
});
```

#### Integration Testing

```typescript
// Page testing
describe('Dashboard', () => {
  it('loads and displays user auctions', async () => {
    render(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('Events In Auction')).toBeInTheDocument();
    });
  });
});
```

#### E2E Testing

```typescript
// User flow testing
test('user can place bid on auction', async () => {
  await page.goto('/market-place');
  await page.click('[data-testid="auction-card-1"]');
  await page.fill('[data-testid="bid-input"]', '1.5');
  await page.click('[data-testid="place-bid-button"]');
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
});
```

---

## Future Improvements

### Planned Enhancements

1. **Virtual Scrolling**: For large auction lists
2. **Optimistic UI Updates**: Instant feedback for transactions
3. **Service Workers**: Offline support and caching
4. **Web Workers**: Heavy computation off main thread
5. **Suspense Boundaries**: Better loading states
6. **Error Boundaries**: Component-level error handling
7. **Performance Monitoring**: Real-time metrics
8. **A/B Testing**: Component variants

### Component Refactoring Opportunities

1. **Extract Common Patterns**: Reduce code duplication
2. **Improve Type Safety**: Stricter TypeScript types
3. **Enhance Accessibility**: ARIA labels and keyboard navigation
4. **Mobile Optimization**: Touch-friendly interactions
5. **Animation Library**: Consistent motion design

---

## Conclusion

The Carpe Tempus component architecture is designed for:

- **Performance**: Lazy loading, code splitting, and caching
- **Maintainability**: Clear separation of concerns and consistent patterns
- **Scalability**: Modular design allows easy feature additions
- **User Experience**: Fast load times and smooth interactions

The architecture leverages modern React patterns and Next.js optimizations to deliver a high-performance, user-friendly application.

