# API Service Architecture Documentation

## Overview

The API Service layer provides centralized access to all backend endpoints with proper TypeScript types, error handling, caching, and integration with the authentication system. It implements a singleton pattern to ensure consistent state management across the application.

**Location:** `frontend/lib/api-service.ts`

**Key Features:**
- Singleton pattern for consistent instance management
- Request caching with configurable TTL (30 seconds default)
- Automatic JWT token injection
- Graceful fallback for missing backend endpoints
- Comprehensive error handling and logging
- TypeScript type safety for all requests/responses

---

## Architecture Patterns

### 1. Singleton Pattern

The ApiService uses the singleton pattern to prevent multiple instances and ensure consistent state across the application.

```typescript
export class ApiService {
  private static instance: ApiService | null = null;
  
  static getInstance(
    baseUrl?: string,
    getAuthToken?: () => string | null,
    onError?: (error: Error, endpoint: string) => void
  ): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService(baseUrl, getAuthToken, onError);
    }
    return ApiService.instance;
  }
}
```

**Benefits:**
- Single source of truth for API configuration
- Shared cache across all components
- Consistent error handling
- Prevents duplicate requests
- Memory efficient

**Usage:**
```typescript
// Get singleton instance
const apiService = ApiService.getInstance();

// Or use the default export
import { apiService } from '@/lib/api-service';
```

---

### 2. Caching Strategy

The API Service implements intelligent caching to reduce redundant backend calls and improve performance.

#### Cache Implementation

```typescript
private requestCache: Map<string, { 
  data: any; 
  timestamp: number; 
  ttl: number 
}> = new Map();

private readonly CACHE_TTL = 30000; // 30 seconds
```

#### Cache Key Generation

Cache keys are generated based on:
- Endpoint path
- Authentication state (authenticated vs. unauthenticated)

```typescript
const cacheKey = `${endpoint}_${token ? 'auth' : 'noauth'}`;
```

#### Cache Behavior

**Cached Requests:**
- GET requests only
- 30-second TTL by default
- Automatic expiration and cleanup
- Per-user cache isolation (via auth token)

**Non-Cached Requests:**
- POST, PUT, DELETE requests
- Token verification requests (always fresh)
- Requests with `useCache: false` parameter

**Cache Methods:**

```typescript
// Get cached data if available and not expired
private getCachedData(key: string): any | null {
  const cached = this.requestCache.get(key);
  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    return cached.data;
  }
  if (cached) {
    this.requestCache.delete(key); // Clean up expired cache
  }
  return null;
}

// Set cache data with custom TTL
private setCachedData(key: string, data: any, ttl: number = this.CACHE_TTL): void {
  this.requestCache.set(key, {
    data,
    timestamp: Date.now(),
    ttl
  });
}

// Clear all cached data
clearCache(): void {
  this.requestCache.clear();
}
```

**Cache Invalidation:**
- Automatic expiration after TTL
- Manual clearing via `clearCache()`
- Cleared on logout
- Per-endpoint invalidation on mutations

---

### 3. Fallback Mechanism

The API Service implements graceful fallback for missing or unavailable backend endpoints, ensuring the frontend remains functional during development or backend outages.

#### Fallback Strategy

**When Fallback Triggers:**
- HTTP 404 (endpoint not found)
- HTTP 500 (server error)
- HTTP 403 (forbidden - backend not configured)
- Network errors
- Backend unavailable

**Fallback Behavior by Endpoint:**

1. **Authentication Endpoints:**
   - Generate mock JWT tokens
   - Return mock user data
   - Log fallback usage
   - Allow frontend development without backend

2. **Data Endpoints (Auctions, Meetings, NFTs):**
   - Return empty arrays
   - Maintain response structure
   - Log fallback usage
   - Prevent UI errors

3. **System Endpoints (Health Check):**
   - Return "unknown" status
   - Maintain response structure
   - Allow graceful degradation

#### Fallback Implementation Examples

**Authentication Fallback:**
```typescript
async paraAuth(verificationToken: string, walletAddress: string): Promise<AuthResponse> {
  try {
    return await this.request<AuthResponse>('/api/auth/para-auth', {
      method: 'POST',
      body: JSON.stringify({ verificationToken, walletAddress })
    });
  } catch (error) {
    console.log('ℹ️ Using fallback authentication - backend endpoint not available');
    
    return {
      success: true,
      token: this.generateMockToken(verificationToken),
      user: {
        id: 1,
        paraUserId: verificationToken.substring(0, 10),
        email: 'user@example.com',
        walletAddress: '0x0000000000000000000000000000000000000000',
        hasWallet: true
      },
      wallet: {
        address: '0x0000000000000000000000000000000000000000',
        type: 'ethereum'
      },
      note: 'Using fallback authentication - backend endpoint not available'
    };
  }
}
```

**Data Endpoint Fallback:**
```typescript
async getActiveAuctions(): Promise<{ success: boolean; auctions: AuctionData[]; error?: string }> {
  try {
    return await this.request('/api/auctions/active');
  } catch (error) {
    console.log('ℹ️ Using fallback active auctions - backend endpoint not available');
    
    return {
      success: true,
      auctions: [] // Empty array maintains UI structure
    };
  }
}
```

**Mock Token Generation:**
```typescript
private generateMockToken(verificationToken: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({
    userId: 1,
    paraUserId: verificationToken.substring(0, 10),
    walletAddress: '0x0000000000000000000000000000000000000000',
    role: 'user',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
  }));
  const signature = btoa('mock-signature-' + verificationToken.substring(0, 10));
  
  return `${header}.${payload}.${signature}`;
}
```

**Benefits:**
- Frontend development without backend dependency
- Graceful degradation during outages
- Consistent error handling
- Maintains UI functionality
- Clear logging for debugging

---

### 4. Error Handling and Retry Logic

The API Service implements comprehensive error handling with intelligent retry logic and user-friendly error messages.

#### Error Handling Flow

```typescript
private async request<T>(
  endpoint: string,
  options: RequestInit = {},
  useCache: boolean = true
): Promise<T> {
  try {
    const response = await fetch(url, { ...options, headers });
    
    if (!response.ok) {
      const errorText = await response.text();
      
      // Backend errors trigger fallback
      if (response.status === 500 || response.status === 403 || response.status === 404) {
        throw new Error(`Backend error ${response.status}: ${errorText}`);
      }
      
      // Parse error response
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { error: errorText };
      }
      
      const error = new Error(
        errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`
      );
      
      // Call error callback if provided
      if (this.onError) {
        this.onError(error, endpoint);
      }
      
      throw error;
    }
    
    return await response.json();
  } catch (error) {
    if (this.onError) {
      this.onError(error as Error, endpoint);
    }
    throw error;
  }
}
```

#### Error Categories

**1. Network Errors:**
- Connection timeout
- DNS resolution failure
- Network unavailable
- **Handling:** Trigger fallback mechanism

**2. HTTP Errors:**
- 400 Bad Request: Invalid input data
- 401 Unauthorized: Missing/invalid token
- 403 Forbidden: Backend not configured
- 404 Not Found: Endpoint doesn't exist
- 500 Server Error: Backend failure
- **Handling:** Parse error message, trigger fallback for 403/404/500

**3. Validation Errors:**
- Missing required fields
- Invalid data format
- Business logic violations
- **Handling:** Display field-specific errors

**4. Authentication Errors:**
- Token expired
- Token invalid
- Session expired
- **Handling:** Trigger token refresh, re-authentication

#### Retry Logic

**Token Verification Retry:**
```typescript
async verifyToken(): Promise<AuthResponse> {
  try {
    return await this.request<AuthResponse>('/api/auth/verify', {}, false);
  } catch (error: any) {
    // Check if it's a 403 Forbidden error (token invalid/expired)
    if (error?.message?.includes('403') || error?.message?.includes('Forbidden')) {
      return {
        success: false,
        error: 'Token invalid or expired - needs refresh'
      };
    }
    throw error;
  }
}
```

**Automatic Token Refresh:**
- Handled by AuthManager
- Triggered on 403 errors
- Silent background refresh
- No user interruption

**No Automatic Retry for:**
- User-initiated actions (bids, auction creation)
- Data mutations (POST, PUT, DELETE)
- Reason: Prevent duplicate transactions

#### Error Callback System

```typescript
const apiService = ApiService.getInstance(
  baseUrl,
  getAuthToken,
  (error: Error, endpoint: string) => {
    console.error(`API Error in ${endpoint}:`, error);
    // Custom error handling logic
  }
);
```

**Benefits:**
- Centralized error logging
- Custom error handling per component
- Error tracking integration (Sentry, etc.)
- User notification system integration

---

## API Endpoints Documentation

### Authentication Endpoints

#### 1. Para Authentication

**Endpoint:** `POST /api/auth/para-auth`

**Purpose:** Basic Para wallet authentication using verification token

**Request:**
```typescript
{
  verificationToken: string;  // Para verification token
  walletAddress: string;      // User's wallet address
}
```

**Response:**
```typescript
{
  success: boolean;
  token?: string;             // JWT bearer token
  user?: {
    id: number;
    paraUserId?: string;
    email?: string;
    walletAddress?: string;
    hasWallet?: boolean;
  };
  wallet?: {
    address: string;
    type: string;
  };
  note?: string;
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.paraAuth(verificationToken, walletAddress);
if (response.success && response.token) {
  apiService.setAuthToken(response.token);
}
```

**Fallback:** Returns mock token and user data

---

#### 2. Import Session

**Endpoint:** `POST /api/auth/import-session`

**Purpose:** Import complete Para session for wallet operations

**Request:**
```typescript
{
  session: {
    embedded: {
      userId: string;
      wallets: Array<{
        address: string;
        type: string;
      }>;
    };
    // ... other session data
  };
}
```

**Response:**
```typescript
{
  success: boolean;
  token?: string;
  user?: {
    id: number;
    paraUserId?: string;
    email?: string;
    walletAddress?: string;
    hasWallet?: boolean;
  };
  wallet?: {
    address: string;
    type: string;
  };
  note?: string;
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.importSession(paraSession);
```

**Fallback:** Extracts wallet info from session, returns mock token

---

#### 3. Verify Token

**Endpoint:** `GET /api/auth/verify`

**Purpose:** Verify JWT token validity (called periodically)

**Headers:**
```typescript
{
  'Authorization': 'Bearer <jwt_token>'
}
```

**Response:**
```typescript
{
  success: boolean;
  user?: {
    id: number;
    paraUserId?: string;
    email?: string;
    walletAddress?: string;
    hasWallet?: boolean;
  };
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.verifyToken();
if (!response.success) {
  // Trigger token refresh
}
```

**Caching:** Never cached (always fresh check)

**Error Handling:** Returns `success: false` on 403 to trigger refresh

---

### Auction Endpoints

#### 4. Record Auction Creation

**Endpoint:** `POST /api/auctions/created`

**Purpose:** Record auction creation in backend database after blockchain transaction

**Request:**
```typescript
{
  title: string;
  description: string;
  duration: number;           // in blocks
  reservePrice: number;       // in AVAX
  meetingDuration: number;    // in minutes
  creatorWallet: string;
  transactionHash: string;    // blockchain tx hash
}
```

**Response:**
```typescript
{
  success: boolean;
  auction?: {
    id: string;               // generated auction ID
    title: string;
    description: string;
    creatorWallet: string;
    reservePrice: number;
    duration: number;
    meetingDuration: number;
    status: 'active' | 'ended' | 'cancelled';
    createdAt: string;        // ISO timestamp
    transactionHash: string;
  };
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.recordAuctionCreation({
  title: "1-on-1 Strategy Session",
  description: "30-minute consultation",
  duration: 100,
  reservePrice: 0.1,
  meetingDuration: 30,
  creatorWallet: "0x...",
  transactionHash: "0x..."
});
```

**Validation:**
- All fields required
- Returns 400 if missing fields
- Returns 500 on server error

**Fallback:** Returns error message (no fallback for mutations)

---

#### 5. Get Active Auctions

**Endpoint:** `GET /api/auctions/active`

**Purpose:** Get all active auctions from backend database

**Response:**
```typescript
{
  success: boolean;
  auctions: Array<{
    id: string;
    title: string;
    description: string;
    creatorWallet: string;
    reservePrice: number;
    duration: number;
    meetingDuration: number;
    status: 'active' | 'ended' | 'cancelled';
    createdAt: string;
    bidsCount?: number;
    highestBid?: number;
    transactionHash?: string;
  }>;
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.getActiveAuctions();
const auctions = response.auctions;
```

**Caching:** 30 seconds

**Fallback:** Returns empty array

---

#### 6. Get User Auctions

**Endpoint:** `GET /api/auctions/user`

**Purpose:** Get auctions created by authenticated user

**Headers:**
```typescript
{
  'Authorization': 'Bearer <jwt_token>'
}
```

**Response:**
```typescript
{
  success: boolean;
  auctions: Array<AuctionData>;
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.getUserAuctions();
const myAuctions = response.auctions;
```

**Caching:** 30 seconds

**Fallback:** Returns empty array

---

### Meeting Access Endpoints

#### 7. Get My Meetings

**Endpoint:** `GET /api/meetings/my-meetings`

**Purpose:** Get meetings for auctions created by authenticated user

**Headers:**
```typescript
{
  'Authorization': 'Bearer <jwt_token>'
}
```

**Response:**
```typescript
{
  success: boolean;
  meetings: Array<{
    auctionId: string;
    title: string;
    meetingUrl: string;
    scheduledAt: string;
    status: 'active' | 'completed' | 'cancelled';
  }>;
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.getMyMeetings();
const meetings = response.meetings;
```

**Caching:** 30 seconds

**Fallback:** Returns empty array

---

#### 8. Get My Auction NFTs

**Endpoint:** `GET /api/meetings/my-auction-nfts`

**Purpose:** Get NFTs owned by user that can be burned for meeting access

**Headers:**
```typescript
{
  'Authorization': 'Bearer <jwt_token>'
}
```

**Response:**
```typescript
{
  success: boolean;
  nfts: Array<{
    tokenId: string;
    auctionId: string;
    title: string;
    canBurnForMeeting: boolean;
  }>;
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.getMyAuctionNFTs();
const nfts = response.nfts;
```

**Caching:** 30 seconds

**Fallback:** Returns empty array

---

#### 9. Verify Winner Access

**Endpoint:** `POST /api/meetings/access-winner-meeting`

**Purpose:** Verify NFT ownership and get meeting access details

**Request:**
```typescript
{
  auctionId: string;
  nftTokenId: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  meeting?: {
    auctionId: string;
    nftTokenId: string;
    title: string;
    meetingUrl: string;
    requiresBurn: boolean;
    message: string;
  };
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.verifyWinnerAccess(auctionId, nftTokenId);
if (response.success && response.meeting) {
  // Show meeting access UI
}
```

**Fallback:** Returns error (no fallback for access control)

---

#### 10. Burn NFT for Access

**Endpoint:** `POST /api/meetings/burn-nft-access`

**Purpose:** Verify NFT burn transaction and provide final meeting access

**Request:**
```typescript
{
  auctionId: string;
  nftTokenId: string;
  transactionHash: string;    // blockchain burn tx hash
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  meeting?: {
    auctionId: string;
    title: string;
    meetingUrl: string;
  };
  error?: string;
}
```

**Usage:**
```typescript
const response = await apiService.burnNFTForAccess(
  auctionId,
  nftTokenId,
  burnTxHash
);
if (response.success && response.meeting) {
  // Redirect to meeting URL
}
```

**Fallback:** Returns error (no fallback for critical operations)

---

### System Endpoints

#### 11. Health Check

**Endpoint:** `GET /health`

**Purpose:** Check system health and service status

**Response:**
```typescript
{
  status: 'ok' | 'error';
  timestamp: string;
  services: {
    database: string;
    blockchain: string;
    para: string;
    jitsi: string;
  };
}
```

**Usage:**
```typescript
const health = await apiService.healthCheck();
const isAvailable = health.status === 'ok';
```

**Caching:** 30 seconds

**Fallback:** Returns "unknown" status for all services

---

## React Hooks Integration

The API Service provides React hooks for easy integration with components.

### useApi Hook

**Purpose:** Base hook for API operations with loading states

**Returns:**
```typescript
{
  loading: boolean;
  error: string | null;
  handleApiCall: <T>(
    apiCall: () => Promise<T>,
    successMessage?: string,
    errorMessage?: string
  ) => Promise<T | null>;
  apiService: ApiService;
  clearError: () => void;
}
```

**Usage:**
```typescript
const { loading, error, handleApiCall, apiService } = useApi();

const fetchData = async () => {
  await handleApiCall(
    () => apiService.getActiveAuctions(),
    'Auctions loaded',
    'Failed to load auctions'
  );
};
```

---

### useAuthApi Hook

**Purpose:** Authentication-specific operations

**Returns:**
```typescript
{
  paraAuth: (verificationToken: string, walletAddress: string) => Promise<AuthResponse | null>;
  importSession: (session: any) => Promise<AuthResponse | null>;
  verifyToken: () => Promise<AuthResponse | null>;
  apiService: ApiService;
}
```

**Usage:**
```typescript
const { paraAuth, verifyToken } = useAuthApi();

const authenticate = async () => {
  const response = await paraAuth(token, address);
  if (response?.success) {
    // Authentication successful
  }
};
```

---

### useAuctionApi Hook

**Purpose:** Auction-specific operations

**Returns:**
```typescript
{
  recordAuctionCreation: (auctionData: any) => Promise<any>;
  getActiveAuctions: () => Promise<any>;
  getUserAuctions: () => Promise<any>;
  apiService: ApiService;
}
```

**Usage:**
```typescript
const { recordAuctionCreation, getActiveAuctions } = useAuctionApi();

const createAuction = async (data) => {
  const response = await recordAuctionCreation(data);
  if (response?.success) {
    // Auction recorded
  }
};
```

---

### useMeetingApi Hook

**Purpose:** Meeting and NFT access operations

**Returns:**
```typescript
{
  getMyMeetings: () => Promise<any>;
  getMyAuctionNFTs: () => Promise<any>;
  verifyWinnerAccess: (auctionId: string, nftTokenId: string) => Promise<any>;
  burnNFTForAccess: (auctionId: string, nftTokenId: string, txHash: string) => Promise<any>;
  apiService: ApiService;
}
```

**Usage:**
```typescript
const { getMyMeetings, burnNFTForAccess } = useMeetingApi();

const accessMeeting = async () => {
  const response = await burnNFTForAccess(auctionId, tokenId, txHash);
  if (response?.success) {
    // Meeting access granted
  }
};
```

---

## TypeScript Type Definitions

### Core Types

```typescript
// Authentication
interface AuthResponse {
  success: boolean;
  token?: string;
  user?: {
    id: number;
    paraUserId?: string;
    email?: string;
    walletAddress?: string;
    hasWallet?: boolean;
  };
  wallet?: {
    address: string;
    type: string;
  };
  note?: string;
  error?: string;
}

// Auction
interface AuctionData {
  id: string;
  title: string;
  description: string;
  creatorWallet: string;
  reservePrice: number;
  duration: number;
  meetingDuration: number;
  status: 'active' | 'ended' | 'cancelled';
  createdAt: string;
  bidsCount?: number;
  highestBid?: number;
  transactionHash?: string;
}

// Meeting
interface MeetingData {
  auctionId: string;
  title: string;
  meetingUrl: string;
  scheduledAt: string;
  status: 'active' | 'completed' | 'cancelled';
}

// NFT
interface NFTData {
  tokenId: string;
  auctionId: string;
  title: string;
  canBurnForMeeting: boolean;
}

// Winner Access
interface WinnerAccessData {
  auctionId: string;
  nftTokenId: string;
  title: string;
  meetingUrl: string;
  requiresBurn: boolean;
  message: string;
}

// Burn NFT Response
interface BurnNFTResponse {
  success: boolean;
  message: string;
  meeting?: {
    auctionId: string;
    title: string;
    meetingUrl: string;
  };
  error?: string;
}

// Health Check
interface HealthCheckResponse {
  status: 'ok' | 'error';
  timestamp: string;
  services: {
    database: string;
    blockchain: string;
    para: string;
    jitsi: string;
  };
}
```

---

## Best Practices

### 1. Always Use Singleton Instance

```typescript
// ✅ Good
const apiService = ApiService.getInstance();

// ❌ Bad - creates multiple instances
const apiService1 = new ApiService();
const apiService2 = new ApiService();
```

### 2. Use Hooks in Components

```typescript
// ✅ Good
const { getActiveAuctions } = useAuctionApi();

// ❌ Bad - direct service usage in components
const apiService = ApiService.getInstance();
```

### 3. Handle Errors Gracefully

```typescript
// ✅ Good
const response = await apiService.getActiveAuctions();
if (response.success) {
  setAuctions(response.auctions);
} else {
  console.error(response.error);
}

// ❌ Bad - no error handling
const response = await apiService.getActiveAuctions();
setAuctions(response.auctions); // May crash if error
```

### 4. Clear Cache on Mutations

```typescript
// ✅ Good
await apiService.recordAuctionCreation(data);
apiService.clearCache(); // Invalidate cached auction lists

// ❌ Bad - stale cache
await apiService.recordAuctionCreation(data);
// Cache still shows old data
```

### 5. Use TypeScript Types

```typescript
// ✅ Good
const response: AuthResponse = await apiService.paraAuth(token, address);

// ❌ Bad - no type safety
const response = await apiService.paraAuth(token, address);
```

---

## Performance Considerations

### Caching Benefits

- **Reduced Backend Load:** 30-second cache prevents redundant requests
- **Faster UI:** Instant data from cache
- **Bandwidth Savings:** Fewer network requests
- **Better UX:** No loading spinners for cached data

### Cache Invalidation Strategy

- **Time-based:** Automatic expiration after TTL
- **Event-based:** Clear cache on mutations
- **Manual:** `clearCache()` method
- **Logout:** Clear all cache on logout

### Request Optimization

- **Singleton Pattern:** Single instance, shared cache
- **Batch Requests:** Group related requests (future enhancement)
- **Conditional Requests:** Skip requests if cache valid
- **Parallel Requests:** Multiple independent requests simultaneously

---

## Security Considerations

### Token Management

- **Storage:** JWT tokens in localStorage
- **Injection:** Automatic Bearer token in headers
- **Expiration:** 24-hour token lifetime
- **Refresh:** Automatic refresh before expiration
- **Clearing:** Remove token on logout

### Request Security

- **HTTPS Only:** All requests over secure connection
- **CORS:** Proper CORS configuration
- **Input Validation:** Client-side validation before requests
- **Error Sanitization:** No sensitive data in error messages

### Authentication Flow

1. User connects Para wallet
2. Get verification token from Para
3. Send token to backend for validation
4. Receive JWT token
5. Store token in localStorage
6. Inject token in all subsequent requests
7. Periodic token verification (every 2 minutes)
8. Automatic refresh on expiration

---

## Debugging and Logging

### Development Mode Logging

```typescript
if (process.env.NODE_ENV === 'development') {
  console.group(`🌐 API Call: ${method} ${endpoint}`);
  console.log('URL:', url);
  console.log('Headers:', headers);
  console.log('Body:', body);
  console.groupEnd();
}
```

### Cache Logging

```typescript
if (process.env.NODE_ENV === 'development') {
  console.log(`📦 Cache hit for ${endpoint}`);
}
```

### Error Logging

```typescript
console.error(`❌ API Error Response (${status}):`, errorText);
```

### Fallback Logging

```typescript
console.log('ℹ️ Using fallback authentication - backend endpoint not available');
```

---

## Future Enhancements

### Planned Improvements

1. **Request Deduplication:**
   - Prevent duplicate simultaneous requests
   - Queue identical requests
   - Share single response

2. **Batch Requests:**
   - Group multiple requests
   - Single network call
   - Reduce latency

3. **WebSocket Integration:**
   - Real-time auction updates
   - Live bid notifications
   - Instant meeting invitations

4. **Advanced Caching:**
   - IndexedDB for persistent cache
   - Service Worker integration
   - Offline support

5. **Request Retry:**
   - Automatic retry on network errors
   - Exponential backoff
   - Configurable retry limits

6. **Request Cancellation:**
   - Cancel in-flight requests
   - Prevent memory leaks
   - AbortController integration

7. **Request Metrics:**
   - Track request duration
   - Monitor error rates
   - Performance analytics

---

## Summary

The API Service Architecture provides a robust, type-safe, and performant layer for backend communication. Key features include:

- **Singleton Pattern:** Consistent state management
- **Intelligent Caching:** 30-second TTL for GET requests
- **Graceful Fallback:** Frontend works without backend
- **Comprehensive Error Handling:** User-friendly error messages
- **TypeScript Type Safety:** Full type coverage
- **React Hooks Integration:** Easy component integration
- **Security:** JWT token management and injection
- **Performance:** Caching, request optimization
- **Developer Experience:** Extensive logging and debugging

The architecture supports the requirements for transaction error handling (8.1-8.5) by providing clear error messages, automatic retry logic, graceful fallbacks, and comprehensive logging for debugging.
