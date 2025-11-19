# API Service Quick Reference Guide

A concise reference for developers working with the API Service layer.

---

## Quick Start

### Import and Initialize

```typescript
// Use default singleton instance
import { apiService } from '@/lib/api-service';

// Or get instance explicitly
import { ApiService } from '@/lib/api-service';
const apiService = ApiService.getInstance();
```

### Use in React Components

```typescript
import { useAuthApi, useAuctionApi, useMeetingApi } from '@/lib/api-service';

function MyComponent() {
  const { paraAuth } = useAuthApi();
  const { getActiveAuctions } = useAuctionApi();
  const { getMyMeetings } = useMeetingApi();
  
  // Use the methods...
}
```

---

## Common Operations

### Authentication

```typescript
// Para wallet authentication
const response = await apiService.paraAuth(verificationToken, walletAddress);
if (response.success && response.token) {
  apiService.setAuthToken(response.token);
}

// Import session
const response = await apiService.importSession(paraSession);

// Verify token
const response = await apiService.verifyToken();

// Check auth status
const status = await apiService.getAuthStatus();

// Logout
apiService.clearAuth();
apiService.clearCache();
```

### Auctions

```typescript
// Record auction creation
const response = await apiService.recordAuctionCreation({
  title: "Meeting Title",
  description: "Description",
  duration: 100,
  reservePrice: 0.1,
  meetingDuration: 30,
  creatorWallet: "0x...",
  transactionHash: "0x..."
});

// Get active auctions
const { auctions } = await apiService.getActiveAuctions();

// Get user's auctions
const { auctions } = await apiService.getUserAuctions();
```

### Meetings & NFTs

```typescript
// Get creator's meetings
const { meetings } = await apiService.getMyMeetings();

// Get winner's NFTs
const { nfts } = await apiService.getMyAuctionNFTs();

// Verify winner access
const response = await apiService.verifyWinnerAccess(auctionId, nftTokenId);

// Burn NFT for access
const response = await apiService.burnNFTForAccess(
  auctionId,
  nftTokenId,
  transactionHash
);
```

### System

```typescript
// Health check
const health = await apiService.healthCheck();

// Check availability
const isAvailable = await apiService.isAvailable();

// Clear cache
apiService.clearCache();
```

---

## React Hooks

### useApi

```typescript
const { loading, error, handleApiCall, apiService, clearError } = useApi();

const fetchData = async () => {
  const result = await handleApiCall(
    () => apiService.getActiveAuctions(),
    'Success message',
    'Error message'
  );
};
```

### useAuthApi

```typescript
const { paraAuth, importSession, verifyToken, apiService } = useAuthApi();

const authenticate = async () => {
  const response = await paraAuth(token, address);
};
```

### useAuctionApi

```typescript
const { 
  recordAuctionCreation, 
  getActiveAuctions, 
  getUserAuctions,
  apiService 
} = useAuctionApi();
```

### useMeetingApi

```typescript
const { 
  getMyMeetings, 
  getMyAuctionNFTs, 
  verifyWinnerAccess, 
  burnNFTForAccess,
  apiService 
} = useMeetingApi();
```

---

## API Endpoints Reference

| Endpoint | Method | Purpose | Auth Required |
|----------|--------|---------|---------------|
| `/api/auth/para-auth` | POST | Para authentication | No |
| `/api/auth/import-session` | POST | Import Para session | No |
| `/api/auth/verify` | GET | Verify JWT token | Yes |
| `/api/auctions/created` | POST | Record auction creation | Yes |
| `/api/auctions/active` | GET | Get active auctions | No |
| `/api/auctions/user` | GET | Get user's auctions | Yes |
| `/api/meetings/my-meetings` | GET | Get creator's meetings | Yes |
| `/api/meetings/my-auction-nfts` | GET | Get winner's NFTs | Yes |
| `/api/meetings/access-winner-meeting` | POST | Verify winner access | Yes |
| `/api/meetings/burn-nft-access` | POST | Burn NFT for access | Yes |
| `/health` | GET | System health check | No |

---

## Response Types

### AuthResponse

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

### AuctionData

```typescript
{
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
```

### MeetingData

```typescript
{
  auctionId: string;
  title: string;
  meetingUrl: string;
  scheduledAt: string;
  status: 'active' | 'completed' | 'cancelled';
}
```

### NFTData

```typescript
{
  tokenId: string;
  auctionId: string;
  title: string;
  canBurnForMeeting: boolean;
}
```

---

## Error Handling

### Try-Catch Pattern

```typescript
try {
  const response = await apiService.getActiveAuctions();
  if (response.success) {
    // Handle success
  } else {
    // Handle error
    console.error(response.error);
  }
} catch (error) {
  // Handle exception
  console.error(error);
}
```

### With Hooks

```typescript
const { loading, error, handleApiCall } = useApi();

const fetchData = async () => {
  const result = await handleApiCall(
    () => apiService.getActiveAuctions(),
    'Auctions loaded successfully',
    'Failed to load auctions'
  );
  
  if (result) {
    // Handle success
  }
};

// Error is automatically set in state
if (error) {
  return <div>Error: {error}</div>;
}
```

---

## Caching

### Cache Behavior

- **Cached:** GET requests (30 seconds)
- **Not Cached:** POST, PUT, DELETE requests
- **Never Cached:** Token verification

### Cache Management

```typescript
// Clear all cache
apiService.clearCache();

// Cache is automatically cleared on:
// - Logout
// - Token expiration
// - Manual clearCache() call
```

### Cache Keys

```typescript
// Format: endpoint_authstate
// Examples:
// - "/api/auctions/active_auth"
// - "/api/auctions/active_noauth"
// - "/api/meetings/my-meetings_auth"
```

---

## Fallback Behavior

### Endpoints with Fallback

| Endpoint | Fallback Behavior |
|----------|-------------------|
| Authentication | Mock token and user data |
| Active Auctions | Empty array |
| User Auctions | Empty array |
| Meetings | Empty array |
| NFTs | Empty array |
| Health Check | Unknown status |

### Endpoints without Fallback

| Endpoint | Behavior on Error |
|----------|-------------------|
| Record Auction | Return error |
| Verify Winner Access | Return error |
| Burn NFT | Return error |

---

## Best Practices

### ✅ Do

- Use singleton instance via `getInstance()`
- Use React hooks in components
- Handle errors gracefully
- Clear cache after mutations
- Use TypeScript types
- Check `success` field in responses
- Log fallback usage in development

### ❌ Don't

- Create multiple ApiService instances
- Use `new ApiService()` directly
- Ignore error responses
- Assume requests always succeed
- Skip type checking
- Cache mutation requests
- Rely on fallback in production

---

## Common Patterns

### Authentication Flow

```typescript
// 1. Connect wallet
const paraClient = await Para.init();

// 2. Get verification token
const verificationToken = await paraClient.getVerificationToken();

// 3. Authenticate
const response = await apiService.paraAuth(
  verificationToken,
  walletAddress
);

// 4. Store token
if (response.success && response.token) {
  apiService.setAuthToken(response.token);
}
```

### Data Fetching with Loading State

```typescript
const [data, setData] = useState([]);
const { loading, error, handleApiCall } = useApi();

useEffect(() => {
  const fetchData = async () => {
    const result = await handleApiCall(
      () => apiService.getActiveAuctions()
    );
    
    if (result?.success) {
      setData(result.auctions);
    }
  };
  
  fetchData();
}, []);

if (loading) return <Loading />;
if (error) return <Error message={error} />;
return <DataDisplay data={data} />;
```

### Mutation with Cache Invalidation

```typescript
const createAuction = async (auctionData) => {
  const response = await apiService.recordAuctionCreation(auctionData);
  
  if (response.success) {
    // Clear cache to refresh auction lists
    apiService.clearCache();
    
    // Optionally refetch data
    const { auctions } = await apiService.getActiveAuctions();
    setAuctions(auctions);
  }
};
```

---

## Debugging

### Enable Development Logging

Development mode automatically logs:
- API requests (method, endpoint, headers, body)
- API responses (status, data)
- Cache hits
- Fallback usage
- Errors

### Check Logs

```typescript
// Look for these log prefixes:
// 🌐 API Call
// 📨 API Response
// 📦 Cache hit
// ℹ️ Using fallback
// ❌ API Error
```

### Inspect Cache

```typescript
// Access cache directly (for debugging only)
const apiService = ApiService.getInstance();
console.log(apiService['requestCache']);
```

### Test Fallback

```typescript
// Temporarily disable backend to test fallback
const apiService = ApiService.getInstance('http://invalid-url');
```

---

## Environment Variables

```bash
# Backend API URL
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001

# Or for production
NEXT_PUBLIC_BACKEND_URL=https://api.carpetempus.com
```

---

## Troubleshooting

### Issue: "Token invalid or expired"

**Solution:**
```typescript
// Token is automatically refreshed by AuthManager
// If manual refresh needed:
const response = await apiService.verifyToken();
if (!response.success) {
  // Re-authenticate
  await apiService.paraAuth(newToken, address);
}
```

### Issue: "Backend endpoint not available"

**Solution:**
- Check `NEXT_PUBLIC_BACKEND_URL` environment variable
- Verify backend is running
- Check network connectivity
- Fallback will activate automatically

### Issue: "Stale data displayed"

**Solution:**
```typescript
// Clear cache to force fresh data
apiService.clearCache();
const { auctions } = await apiService.getActiveAuctions();
```

### Issue: "Multiple API instances"

**Solution:**
```typescript
// ❌ Wrong
const api1 = new ApiService();
const api2 = new ApiService();

// ✅ Correct
const api = ApiService.getInstance();
```

---

## Performance Tips

1. **Use Caching:** Let GET requests cache automatically
2. **Batch Requests:** Group related requests when possible
3. **Clear Cache Wisely:** Only clear when data changes
4. **Use Hooks:** Leverage built-in loading states
5. **Singleton Pattern:** Always use `getInstance()`

---

## Security Checklist

- [ ] JWT tokens stored in localStorage
- [ ] Tokens automatically injected in headers
- [ ] Tokens cleared on logout
- [ ] HTTPS used for all requests
- [ ] Input validation before requests
- [ ] Error messages don't expose sensitive data
- [ ] Token expiration handled automatically

---

## Quick Links

- **Full Documentation:** `api-service-architecture.md`
- **Visual Diagrams:** `api-service-diagrams.md`
- **Source Code:** `frontend/lib/api-service.ts`
- **API Routes:** `frontend/app/api/`
- **Type Definitions:** Exported from `api-service.ts`

---

## Support

For issues or questions:
1. Check this quick reference
2. Review full documentation
3. Inspect browser console logs
4. Check network tab in DevTools
5. Verify environment variables
6. Test with fallback mode

---

**Last Updated:** November 2024  
**Version:** 1.0.0  
**Maintainer:** Carpe Tempus Development Team
