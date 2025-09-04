# 🚀 API INTEGRATION README

## 📋 **OVERVIEW**

This document explains how to use the comprehensive API integration system for the Meeting Auction platform. The system provides seamless integration between the frontend, backend APIs, Para wallet, and smart contracts.

## 🏗️ **ARCHITECTURE**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend API   │    │   Smart Contract│
│   (React/Next)  │◄──►│   (Express)     │◄──►│   (Solidity)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Para Wallet   │    │   Database      │    │   Blockchain    │
│   (Authentication)│  │   (PostgreSQL)  │    │   (Avalanche)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🔧 **SETUP**

### **1. Environment Variables**

Add these to your `.env.local`:

```env
# Backend API
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009

# Para Wallet
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key

# Blockchain
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

### **2. Backend Setup**

Ensure your backend is running and accessible at the configured URL. The backend should implement all the API endpoints documented in `API_INTEGRATION_GUIDE.md`.

## 🎯 **USAGE**

### **1. Basic API Service Usage**

```typescript
import { apiService } from '@/lib/api-service';

// Check if backend is available
const isAvailable = await apiService.isAvailable();

// Get authentication status
const authStatus = await apiService.getAuthStatus();

// Make API calls
const auctions = await apiService.getActiveAuctions();
```

### **2. Using React Hooks**

#### **Basic API Hook**
```typescript
import { useApi } from '@/lib/api-service';

const MyComponent = () => {
  const { loading, error, handleApiCall, apiService } = useApi();

  const fetchData = async () => {
    const result = await handleApiCall(
      () => apiService.getActiveAuctions(),
      'Data loaded successfully',
      'Failed to load data'
    );
  };

  return (
    <div>
      {loading && <div>Loading...</div>}
      {error && <div>Error: {error}</div>}
      <button onClick={fetchData}>Load Data</button>
    </div>
  );
};
```

#### **Specialized Hooks**
```typescript
import { useAuthApi, useAuctionApi, useMeetingApi } from '@/lib/api-service';

const MyComponent = () => {
  const { paraAuth, importSession } = useAuthApi();
  const { getActiveAuctions, recordAuctionCreation } = useAuctionApi();
  const { getMyMeetings, verifyWinnerAccess } = useMeetingApi();

  // Use the hooks...
};
```

### **3. Enhanced Integration Hook**

The `useApiIntegration` hook provides seamless integration with existing Para wallet and contract services:

```typescript
import { useApiIntegration } from '@/hooks/use-api-integration';

const AuctionComponent = () => {
  const {
    state,
    isApiAvailable,
    isBackendConnected,
    authStatus,
    loading,
    error,
    createAuctionWithBackend,
    fetchAuctionsWithFallback,
    accessMeetingAsWinner,
    accessMeetingAsCreator
  } = useApiIntegration();

  // Check API status
  if (!isApiAvailable) {
    return <div>Backend API not available</div>;
  }

  // Create auction with backend integration
  const handleCreateAuction = async (auctionData) => {
    const result = await createAuctionWithBackend(auctionData);
    if (result.success) {
      console.log('Auction created:', result.auctionId);
    }
  };

  // Fetch auctions with fallback
  const handleFetchAuctions = async () => {
    const auctions = await fetchAuctionsWithFallback();
    console.log('Auctions:', auctions);
  };

  // Access meeting as winner
  const handleWinnerAccess = async (auctionId, nftTokenId) => {
    const meeting = await accessMeetingAsWinner(auctionId, nftTokenId);
    if (meeting) {
      window.open(meeting.meetingUrl, '_blank');
    }
  };

  // Access meeting as creator
  const handleCreatorAccess = async (auctionId) => {
    const meeting = await accessMeetingAsCreator(auctionId);
    if (meeting) {
      window.open(meeting.meetingUrl, '_blank');
    }
  };

  return (
    <div>
      <div>Backend Connected: {isBackendConnected ? '✅' : '❌'}</div>
      <div>Authenticated: {authStatus.isAuthenticated ? '✅' : '❌'}</div>
      {loading.auctions && <div>Loading auctions...</div>}
      {error && <div>Error: {error}</div>}
      
      <button onClick={handleFetchAuctions}>Load Auctions</button>
      <button onClick={() => handleCreateAuction(sampleAuctionData)}>
        Create Auction
      </button>
    </div>
  );
};
```

## 🔐 **AUTHENTICATION FLOW**

### **1. Automatic Authentication**

The integration hook automatically handles authentication when a user logs in with Para wallet:

```typescript
// This happens automatically in useApiIntegration
useEffect(() => {
  const syncAuthentication = async () => {
    if (!isLoggedIn || !paraAccount.isConnected || !state.isApiAvailable) {
      return;
    }

    // Try to validate existing token
    const authStatus = await apiService.getAuthStatus();
    
    if (authStatus.isAuthenticated) {
      // Use existing authentication
      return;
    }

    // Import session for new authentication
    if (paraAccount.embedded?.wallets?.length) {
      const session = paraAccount.exportSession({ excludeSigners: true });
      const result = await importSession(session);
      
      if (result?.success && result.token) {
        apiService.setAuthToken(result.token);
      }
    }
  };

  syncAuthentication();
}, [isLoggedIn, paraAccount.isConnected, state.isApiAvailable]);
```

### **2. Manual Authentication**

You can also handle authentication manually:

```typescript
import { useAuthApi } from '@/lib/api-service';

const AuthComponent = () => {
  const { paraAuth, importSession } = useAuthApi();

  const handleBasicAuth = async () => {
    const verificationToken = await para.getVerificationToken();
    const result = await paraAuth(verificationToken);
    
    if (result?.success && result.token) {
      console.log('Basic authentication successful');
    }
  };

  const handleSessionImport = async () => {
    const session = para.exportSession({ excludeSigners: true });
    const result = await importSession(session);
    
    if (result?.success && result.token) {
      console.log('Session imported successfully');
    }
  };

  return (
    <div>
      <button onClick={handleBasicAuth}>Basic Auth</button>
      <button onClick={handleSessionImport}>Import Session</button>
    </div>
  );
};
```

## 🏷️ **AUCTION OPERATIONS**

### **1. Creating Auctions**

```typescript
const createAuction = async () => {
  const auctionData = {
    title: "My Auction",
    description: "Auction description",
    duration: 60,
    reservePrice: 0.1,
    meetingDuration: 30,
    host: "0x123...",
    twitterId: "my_twitter",
    metadataIPFS: "ipfs://..."
  };

  const result = await createAuctionWithBackend(auctionData);
  
  if (result.success) {
    console.log('Auction created:', result.auctionId);
    console.log('Transaction:', result.transactionHash);
  }
};
```

### **2. Fetching Auctions**

```typescript
const fetchAuctions = async () => {
  // This will try backend first, then fallback to blockchain
  const auctions = await fetchAuctionsWithFallback();
  
  auctions.forEach(auction => {
    console.log('Auction:', auction.title, auction.status);
  });
};
```

## 🎬 **MEETING ACCESS**

### **1. Creator Access**

```typescript
const accessAsCreator = async (auctionId) => {
  const meeting = await accessMeetingAsCreator(auctionId);
  
  if (meeting) {
    // Open meeting URL
    window.open(meeting.meetingUrl, '_blank');
  }
};
```

### **2. Winner Access**

```typescript
const accessAsWinner = async (auctionId, nftTokenId) => {
  const meeting = await accessMeetingAsWinner(auctionId, nftTokenId);
  
  if (meeting) {
    // NFT will be automatically burned if required
    // Meeting URL will be provided
    window.open(meeting.meetingUrl, '_blank');
  }
};
```

## 🧪 **TESTING**

### **1. API Testing Script**

Use the provided testing script to verify all endpoints:

```bash
# Test against local backend
./scripts/test-api.sh http://localhost:5009

# Test against production backend
./scripts/test-api.sh https://api.yourapp.com production

# Debug mode with detailed output
./scripts/test-api.sh http://localhost:5009 debug
```

### **2. Manual Testing**

```typescript
// Test API availability
const testApi = async () => {
  const isAvailable = await apiService.isAvailable();
  console.log('API Available:', isAvailable);
  
  if (isAvailable) {
    const health = await apiService.healthCheck();
    console.log('Health:', health);
  }
};

// Test authentication
const testAuth = async () => {
  const authStatus = await apiService.getAuthStatus();
  console.log('Auth Status:', authStatus);
};
```

## 🔍 **DEBUGGING**

### **1. Enable Debug Logging**

The API service automatically logs requests and responses in development mode. Check the browser console for:

```
🌐 API Call: POST /api/auth/para-auth
📨 API Response: POST /api/auth/para-auth
```

### **2. Error Handling**

```typescript
const handleApiError = (error: Error, endpoint: string) => {
  console.error(`API Error in ${endpoint}:`, error);
  // Handle error appropriately
};

const apiService = new ApiService(
  process.env.NEXT_PUBLIC_BACKEND_URL,
  () => localStorage.getItem('auth_token'),
  handleApiError
);
```

### **3. State Monitoring**

```typescript
const MyComponent = () => {
  const { state } = useApiIntegration();

  useEffect(() => {
    console.log('API State:', state);
  }, [state]);

  return (
    <div>
      <pre>{JSON.stringify(state, null, 2)}</pre>
    </div>
  );
};
```

## 🚨 **TROUBLESHOOTING**

### **Common Issues**

#### **1. Backend Not Available**
```
❌ Backend API is not available
```
**Solution:** Ensure backend is running and accessible at the configured URL.

#### **2. Authentication Failed**
```
❌ Authentication failed
```
**Solution:** Check Para wallet connection and API key configuration.

#### **3. CORS Errors**
```
❌ CORS policy blocked request
```
**Solution:** Configure CORS on backend to allow frontend domain.

#### **4. Token Expired**
```
❌ Token verification failed
```
**Solution:** The integration hook will automatically refresh authentication.

### **Debug Commands**

```bash
# Check backend health
curl http://localhost:5009/health

# Test authentication
curl -X POST http://localhost:5009/api/auth/para-auth \
  -H "Content-Type: application/json" \
  -d '{"verificationToken": "test"}'

# Check environment variables
echo $NEXT_PUBLIC_BACKEND_URL
echo $NEXT_PUBLIC_PARA_API_KEY
```

## 📚 **API REFERENCE**

### **Core Classes**

- `ApiService` - Main API service class
- `useApi` - Basic API hook with loading/error states
- `useAuthApi` - Authentication-specific hook
- `useAuctionApi` - Auction-specific hook
- `useMeetingApi` - Meeting-specific hook
- `useApiIntegration` - Enhanced integration hook

### **Key Methods**

#### **ApiService**
- `isAvailable()` - Check if backend is available
- `getAuthStatus()` - Get current authentication status
- `setAuthToken(token)` - Set authentication token
- `clearAuth()` - Clear authentication token

#### **useApiIntegration**
- `createAuctionWithBackend()` - Create auction with backend integration
- `fetchAuctionsWithFallback()` - Fetch auctions with blockchain fallback
- `accessMeetingAsWinner()` - Access meeting as auction winner
- `accessMeetingAsCreator()` - Access meeting as auction creator
- `refreshAuthStatus()` - Refresh authentication status

## 🎯 **BEST PRACTICES**

### **1. Error Handling**
Always handle errors gracefully and provide user feedback:

```typescript
const handleOperation = async () => {
  try {
    const result = await someApiCall();
    if (result.success) {
      toast.success('Operation successful');
    }
  } catch (error) {
    toast.error('Operation failed');
    console.error('Error:', error);
  }
};
```

### **2. Loading States**
Show loading indicators for better UX:

```typescript
const { loading } = useApiIntegration();

return (
  <div>
    {loading.auctions && <Spinner />}
    {!loading.auctions && <AuctionList />}
  </div>
);
```

### **3. Fallback Strategy**
Use the fallback strategy for critical operations:

```typescript
// This will try backend first, then blockchain
const auctions = await fetchAuctionsWithFallback();
```

### **4. Authentication Checks**
Always check authentication status before making authenticated requests:

```typescript
if (!authStatus.isAuthenticated) {
  toast.error('Please login first');
  return;
}
```

## 🔄 **MIGRATION GUIDE**

### **From Direct API Calls**

**Before:**
```typescript
const response = await fetch('/api/auctions/active');
const data = await response.json();
```

**After:**
```typescript
const { getActiveAuctions } = useAuctionApi();
const result = await getActiveAuctions();
```

### **From Contract-Only Operations**

**Before:**
```typescript
const result = await contractService.createAuction(data);
```

**After:**
```typescript
const result = await createAuctionWithBackend(data);
```

This comprehensive API integration system provides a robust foundation for building scalable, maintainable applications with proper error handling, loading states, and fallback strategies.
