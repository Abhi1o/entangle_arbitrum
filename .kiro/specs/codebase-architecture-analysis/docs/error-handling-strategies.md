# Error Handling Strategies Documentation

## Overview

The Carpe Tempus platform implements a comprehensive, multi-layered error handling strategy that provides robust error recovery, user-friendly feedback, and detailed logging for debugging. The error handling system is designed to gracefully handle failures at every layer of the application stack while maintaining a positive user experience.

## Table of Contents

1. [Custom Error Types](#custom-error-types)
2. [Error Boundaries and Fallback UI](#error-boundaries-and-fallback-ui)
3. [Transaction Error Handling](#transaction-error-handling)
4. [API Error Handling and Retry Mechanisms](#api-error-handling-and-retry-mechanisms)
5. [Error Logging and Monitoring](#error-logging-and-monitoring)
6. [Best Practices](#best-practices)

---

## Custom Error Types

### Base Error Architecture

The platform uses a hierarchical error class structure with a base `ContractError` class that all specialized errors extend from.

**Location:** `frontend/lib/contract/errors.ts`

#### ContractError (Base Class)

```typescript
abstract class ContractError extends Error {
  public readonly code: string;
  public readonly context: ErrorContext;
  public readonly timestamp: Date;
  
  constructor(message: string, code: string, context: ErrorContext, cause?: Error)
}
```

**Features:**
- Maintains proper stack traces using `Error.captureStackTrace`
- Stores error context for debugging
- Timestamps all errors
- Supports error chaining with `cause`
- Provides JSON serialization for logging

**Methods:**
- `toJSON()`: Converts error to structured JSON format for logging and monitoring

### Specialized Error Types

#### 1. ParaWalletError

**Purpose:** Handles errors related to Para wallet operations

**Common Scenarios:**
- Wallet not connected
- Wallet connection lost
- Para client initialization failure
- Wallet ID not found

**Example:**
```typescript
throw new ParaWalletError(
  'Wallet not connected',
  { operation: 'signAndSendTransaction' }
);
```

#### 2. TransactionError

**Purpose:** Handles blockchain transaction failures

**Additional Properties:**
- `transactionHash?: string` - Transaction hash for failed transactions

**Common Scenarios:**
- Transaction reverted by smart contract
- Gas estimation failure
- Insufficient funds
- User rejected transaction
- Network timeout

**Example:**
```typescript
throw new TransactionError(
  'Transaction failed due to gas estimation issues',
  { operation: 'createAuction' },
  '0x123...'
);
```

#### 3. NetworkError

**Purpose:** Handles network connectivity issues

**Common Scenarios:**
- RPC endpoint unavailable
- Network timeout
- Connection lost
- Invalid network configuration

**Example:**
```typescript
throw new NetworkError(
  'Unable to connect to Avalanche network',
  { operation: 'getAuction', network: 'FUJI' }
);
```

#### 4. ValidationError

**Purpose:** Handles input validation failures

**Common Scenarios:**
- Invalid auction parameters
- Invalid bid amount
- Invalid wallet address format
- Missing required fields

**Example:**
```typescript
throw new ValidationError(
  'Reserve price must be greater than 0',
  { operation: 'createAuction', field: 'reservePrice' }
);
```

#### 5. ConfigurationError

**Purpose:** Handles configuration and setup issues

**Common Scenarios:**
- Missing environment variables
- Invalid contract address
- Unsupported network
- Missing ABI

**Example:**
```typescript
throw new ConfigurationError(
  'Contract address not configured for network',
  { operation: 'initialize', network: 'FUJI' }
);
```

### Error Factory Pattern

The `ErrorFactory` class provides centralized error creation and user-friendly message generation.

#### Creating Errors

```typescript
ErrorFactory.create(
  'TRANSACTION',
  'Transaction failed',
  { operation: 'placeBid' },
  originalError,
  transactionHash
);
```

#### User-Friendly Messages

The `getUserFriendlyMessage()` method converts technical errors into user-understandable messages:

```typescript
ErrorFactory.getUserFriendlyMessage(error);
```

**Message Mappings:**
- `timeout` → "Transaction timed out. Please try again."
- `rejected` → "Transaction was rejected. Please try again."
- `insufficient funds` → "Insufficient funds for transaction."
- `gas` → "Transaction failed due to gas estimation issues."
- `network` → "Network connection error. Please check your internet connection."
- `wallet` → "Wallet connection error. Please reconnect your wallet."
- Default → "An unexpected error occurred. Please try again."

### Error Logger

The `ErrorLogger` singleton provides centralized error logging and history tracking.

**Features:**
- Maintains error history
- Console logging with structured format
- Recent error retrieval
- Error history clearing

**Usage:**
```typescript
const logger = ErrorLogger.getInstance();
logger.log(contractError);
const recentErrors = logger.getRecentErrors(10);
logger.clear();
```

---

## Error Boundaries and Fallback UI

### Current Implementation

The platform currently uses **component-level error handling** rather than React Error Boundaries. This approach provides more granular control over error states and recovery.

### ErrorPage Component

**Location:** `frontend/components/shared/ErrorPage.tsx`

**Purpose:** Provides a user-friendly error display with retry functionality

**Features:**
- Astronaut-themed illustration for visual appeal
- Clear error message display
- Retry button with loading state
- Automatic page reload fallback
- Responsive design

**Usage:**
```typescript
<ErrorPage 
  error="Failed to load auctions"
  onRetry={async () => {
    await refetchAuctions();
  }}
/>
```

**Visual Design:**
- Space-themed illustration (astronaut, moon, stars)
- Clear "Connect to the internet" heading
- Error message with context
- Yellow retry button with hover effects

### Error Message Parser

**Location:** `frontend/components/shared/error-message-parser.tsx`

**Purpose:** Parses technical errors and displays user-friendly messages with appropriate icons

**Supported Error Categories:**

#### 1. Auction Limit Errors
- **Icon:** User icon
- **Color:** Red
- **Message:** "You already have three auctions active. You can't create more than three active auctions at once."

#### 2. Insufficient Funds Errors
- **Icon:** Credit card icon
- **Color:** Yellow
- **Message:** "You don't have enough AVAX in your wallet to create this auction."

#### 3. Twitter ID Conflict
- **Icon:** User icon
- **Color:** Red
- **Message:** "This Twitter account is already being used for an active auction."

#### 4. Smart Contract Errors
- **Icon:** Shield icon
- **Color:** Red
- **Message:** "The smart contract rejected your auction creation request."

#### 5. Network Errors
- **Icon:** Wifi icon
- **Color:** Orange
- **Message:** "Unable to connect to the blockchain network. Please check your internet connection."

#### 6. Para Wallet Issues
- **Icon:** Zap icon
- **Color:** Blue
- **Message:** "Para wallet is having trouble signing the transaction. Please try again."

#### 7. User Rejected Transaction
- **Icon:** Alert triangle icon
- **Color:** Gray
- **Message:** "You cancelled the transaction in your wallet. No charges were made."

#### 8. Gas Errors
- **Icon:** Zap icon
- **Color:** Yellow
- **Message:** "Transaction failed due to gas issues. Please try again."

#### 9. Timeout Errors
- **Icon:** Clock icon
- **Color:** Orange
- **Message:** "Transaction took too long to process. Please try again."

**Usage:**
```typescript
<ErrorMessageParser 
  error={error}
  className="mt-4"
/>
```

### Component-Level Error Handling Pattern

Most components implement error handling using React state:

```typescript
const [error, setError] = useState<string | null>(null);
const [isLoading, setIsLoading] = useState(false);

const handleOperation = async () => {
  setIsLoading(true);
  setError(null);
  
  try {
    await performOperation();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Operation failed');
  } finally {
    setIsLoading(false);
  }
};

// In render:
{error && <ErrorMessageParser error={error} />}
```

### Recommendation: Implementing Error Boundaries

While not currently implemented, React Error Boundaries would provide additional safety for unexpected errors:

```typescript
// Recommended implementation
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, errorInfo) {
    ErrorLogger.getInstance().log(error);
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorPage error={this.state.error} />;
    }
    return this.props.children;
  }
}
```

---

## Transaction Error Handling

### TransactionService Error Handling

**Location:** `frontend/lib/contract/transaction-service.ts`

The `TransactionService` class handles all blockchain transaction operations with comprehensive error handling.

### Error Handling Flow

```mermaid
graph TD
    A[Transaction Request] --> B{Wallet Connected?}
    B -->|No| C[Throw ParaWalletError]
    B -->|Yes| D{Wallet ID Available?}
    D -->|No| E[Throw ParaWalletError]
    D -->|Yes| F[Create Para Signer]
    F --> G{Transaction Sent?}
    G -->|No| H[Parse Error Type]
    H --> I{Error Type?}
    I -->|User Rejection| J[User-Friendly Message]
    I -->|Insufficient Funds| K[Show Balance Info]
    I -->|Gas Error| L[Gas Estimation Message]
    I -->|Network Error| M[Network Message]
    I -->|Contract Revert| N[Parse Revert Reason]
    G -->|Yes| O[Wait for Confirmation]
    O --> P{Confirmed?}
    P -->|Yes| Q[Return Receipt]
    P -->|No| R[Throw TransactionError]
```

### Key Error Handling Methods

#### 1. signAndSendTransaction()

**Error Scenarios:**
- Para client not available
- Wallet not connected
- Wallet ID not found
- Transaction data missing
- Transaction execution failure
- Transaction confirmation timeout

**Error Handling:**
```typescript
try {
  const tx = await ethersSigner.sendTransaction({
    to: transaction.to,
    data: transaction.data,
    value: transaction.value
  });
  
  const receipt = await tx.wait();
  return this.convertEthersReceiptToViem(receipt);
  
} catch (error) {
  throw ErrorFactory.create(
    'TRANSACTION',
    ErrorFactory.getUserFriendlyMessage(error as Error),
    { operation: 'signAndSendTransaction' },
    error as Error
  );
}
```

#### 2. checkAndEndExpiredAuctions()

**Purpose:** Prevents Twitter ID count from getting stuck by ending expired auctions

**Error Handling:**
```typescript
try {
  const tx = await contract.checkAndEndExpiredAuctions(auctionIds);
  const receipt = await tx.wait();
  return this.convertEthersReceiptToViem(receipt);
  
} catch (error) {
  console.error('❌ Failed to check expired auctions:', error);
  throw ErrorFactory.create(
    'TRANSACTION',
    ErrorFactory.getUserFriendlyMessage(error as Error),
    { operation: 'checkAndEndExpiredAuctions' },
    error as Error
  );
}
```

### Transaction Receipt Conversion

The service converts Ethers.js receipts to Viem format with proper error handling:

```typescript
private convertEthersReceiptToViem(ethersReceipt: any): TransactionReceipt {
  return {
    transactionHash: ethersReceipt.transactionHash as `0x${string}`,
    status: ethersReceipt.status === 1 ? 'success' : 'reverted',
    blockNumber: BigInt(ethersReceipt.blockNumber),
    // ... additional fields
  };
}
```

### User Feedback for Transaction Errors

Transaction errors are displayed using toast notifications:

```typescript
// Success
toast.success('Transaction confirmed!');

// Error
toast.error(ErrorFactory.getUserFriendlyMessage(error));
```

---

## API Error Handling and Retry Mechanisms

### ApiService Error Handling

**Location:** `frontend/lib/api-service.ts`

The `ApiService` singleton implements comprehensive error handling with caching, fallbacks, and retry mechanisms.

### Error Handling Architecture

```mermaid
graph TD
    A[API Request] --> B{Cache Available?}
    B -->|Yes| C[Return Cached Data]
    B -->|No| D[Make HTTP Request]
    D --> E{Response OK?}
    E -->|Yes| F[Cache Response]
    F --> G[Return Data]
    E -->|No| H{Status Code?}
    H -->|500/503| I[Backend Error]
    H -->|403| J[Auth Error]
    H -->|404| K[Not Found]
    I --> L[Trigger Fallback]
    J --> M[Refresh Token]
    K --> N[Use Mock Data]
    L --> O[Return Fallback Response]
    M --> P{Token Refreshed?}
    P -->|Yes| D
    P -->|No| Q[Logout User]
```

### Request Caching Strategy

**Cache TTL:** 30 seconds for GET requests

**Implementation:**
```typescript
private requestCache: Map<string, { 
  data: any; 
  timestamp: number; 
  ttl: number 
}> = new Map();

private getCachedData(key: string): any | null {
  const cached = this.requestCache.get(key);
  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    return cached.data;
  }
  if (cached) {
    this.requestCache.delete(key);
  }
  return null;
}
```

### Error Response Handling

#### 1. Backend Errors (500, 503)

**Strategy:** Graceful fallback with mock data

```typescript
if (response.status === 500 || response.status === 503) {
  throw new Error(`Backend error ${response.status}: ${errorText}`);
}
```

**Fallback Implementation:**
```typescript
catch (error) {
  console.log('ℹ️ Using fallback - backend endpoint not available');
  return {
    success: true,
    data: [], // Mock data
    note: 'Using fallback - backend endpoint not available'
  };
}
```

#### 2. Authentication Errors (403)

**Strategy:** Token refresh and retry

```typescript
async verifyToken(): Promise<AuthResponse> {
  try {
    return await this.request<AuthResponse>('/api/auth/verify', {}, false);
  } catch (error: any) {
    if (error?.message?.includes('403')) {
      return {
        success: false,
        error: 'Token invalid or expired - needs refresh'
      };
    }
    throw error;
  }
}
```

#### 3. Not Found Errors (404)

**Strategy:** Return empty data or mock response

```typescript
catch (error) {
  return {
    success: true,
    auctions: [] // Empty array for missing data
  };
}
```

### Retry Mechanisms

#### 1. Automatic Token Refresh

**Location:** `frontend/lib/auth-manager.ts`

**Strategy:** Periodic token verification every 2 minutes

```typescript
private readonly TOKEN_CHECK_INTERVAL = 2 * 60 * 1000; // 2 minutes

private startPeriodicTokenVerification(): void {
  this.tokenVerificationInterval = setInterval(() => {
    this.verifyTokenPeriodically();
  }, this.TOKEN_CHECK_INTERVAL);
}
```

**Silent Refresh Flow:**
```typescript
private async verifyTokenPeriodically(): Promise<void> {
  try {
    const verifyResponse = await apiService.verifyToken();
    
    if (verifyResponse.success) {
      // Token valid - update state silently
      this.updateState({
        isAuthenticated: true,
        user: verifyResponse.user,
        lastCheck: Date.now()
      });
    } else {
      // Token expired - refresh silently
      await this.refreshTokenWithParaAuth();
    }
  } catch (error: any) {
    if (error?.message?.includes('403')) {
      await this.refreshTokenWithParaAuth();
    }
  }
}
```

#### 2. Smart Token Validation

**Strategy:** Check token expiration before making requests

```typescript
private isTokenValid(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    
    const payload = JSON.parse(atob(parts[1]));
    const now = Math.floor(Date.now() / 1000);
    return payload.exp > now;
  } catch {
    return false;
  }
}
```

#### 3. Manual Retry with UI

**Component:** `ErrorPage` component provides manual retry button

```typescript
const handleRetry = async () => {
  if (onRetry) {
    setIsRetrying(true);
    try {
      await onRetry();
    } finally {
      setIsRetrying(false);
    }
  } else {
    window.location.reload();
  }
};
```

### API Endpoint Error Handling

#### Authentication Endpoints

**paraAuth():**
- Fallback: Generate mock JWT token
- User feedback: Silent fallback with note

**importSession():**
- Fallback: Extract wallet info from session
- User feedback: Silent fallback with note

**verifyToken():**
- Retry: Automatic refresh on 403
- User feedback: Silent background operation

#### Auction Endpoints

**recordAuctionCreation():**
- Fallback: Return error (no silent fallback)
- User feedback: Error toast with message

**getActiveAuctions():**
- Fallback: Return empty array
- User feedback: Silent fallback

**getUserAuctions():**
- Fallback: Return empty array
- User feedback: Silent fallback

#### Meeting Endpoints

**getMyMeetings():**
- Fallback: Return empty array
- User feedback: Silent fallback

**getMyAuctionNFTs():**
- Fallback: Return empty array
- User feedback: Silent fallback

**verifyWinnerAccess():**
- Fallback: Return error
- User feedback: Error message

**burnNFTForAccess():**
- Fallback: Return error
- User feedback: Error message

### Error Callback Pattern

The `ApiService` supports error callbacks for custom error handling:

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

### React Hook Error Handling

#### useApi Hook

```typescript
export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const handleApiCall = useCallback(async <T>(
    apiCall: () => Promise<T>,
    successMessage?: string,
    errorMessage?: string
  ): Promise<T | null> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await apiCall();
      if (successMessage) {
        toast.success(successMessage);
      }
      return result;
    } catch (err) {
      const errorMsg = errorMessage || (err instanceof Error ? err.message : 'Operation failed');
      toast.error(errorMsg);
      setError(errorMsg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);
  
  return { loading, error, handleApiCall, apiService, clearError };
};
```

#### useViemAuction Hook

```typescript
const createAuction = useCallback(async (params: CreateAuctionParams): Promise<TransactionResult> => {
  if (!service || !isInitialized) {
    return { success: false, error: 'Service not initialized' };
  }
  
  try {
    setIsLoading(true);
    setError(null);
    
    const result = await service.createAuction(params);
    toast.success('Auction created successfully!');
    return { success: true, ...result };
    
  } catch (err) {
    if (err instanceof ParaWalletError) {
      toast.error('Para wallet error: ' + err.message);
    } else if (err instanceof TransactionError) {
      toast.error('Transaction failed: ' + err.message);
    } else if (err instanceof ViemAuctionError) {
      toast.error('Auction error: ' + err.message);
    } else {
      toast.error('Failed to create auction');
    }
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    
  } finally {
    setIsLoading(false);
  }
}, [service, isInitialized]);
```

---

## Error Logging and Monitoring

### Console Logging Strategy

The platform uses structured console logging with emoji prefixes for easy identification:

**Log Levels:**
- `🚀` - Initialization/Start
- `✅` - Success
- `❌` - Error
- `⚠️` - Warning
- `🔍` - Debug/Inspection
- `📦` - Cache operations
- `🔄` - Refresh/Retry
- `🔐` - Authentication
- `📤` - Transaction sent
- `🐦` - Twitter/Social
- `🌐` - Network/API

**Example:**
```typescript
console.log('🚀 AuthManager: Starting SMART authentication check...');
console.log('✅ AuthManager: Token refreshed successfully');
console.error('❌ AuthManager: Token refresh failed:', error);
console.warn('⚠️ AuthManager: Token expiring soon, refreshing...');
```

### Development vs Production Logging

```typescript
if (process.env.NODE_ENV === 'development') {
  console.group(`🌐 API Call: ${method} ${endpoint}`);
  console.log('URL:', url);
  console.log('Headers:', headers);
  console.groupEnd();
}
```

### Error Logger Singleton

**Purpose:** Centralized error tracking and history

```typescript
const logger = ErrorLogger.getInstance();

// Log error
logger.log(contractError);

// Get recent errors
const recentErrors = logger.getRecentErrors(10);

// Clear history
logger.clear();
```

**Error Storage:**
```typescript
private errors: ContractError[] = [];

log(error: ContractError): void {
  this.errors.push(error);
  console.error('Contract Error:', error.toJSON());
}
```

### Recommended Monitoring Integration

While not currently implemented, the error handling system is designed to integrate with monitoring services:

**Sentry Integration (Recommended):**
```typescript
import * as Sentry from '@sentry/nextjs';

// In ErrorLogger
log(error: ContractError): void {
  this.errors.push(error);
  console.error('Contract Error:', error.toJSON());
  
  // Send to Sentry
  Sentry.captureException(error, {
    contexts: {
      error: error.toJSON()
    }
  });
}
```

**Custom Analytics:**
```typescript
// Track error metrics
analytics.track('error_occurred', {
  errorType: error.name,
  errorCode: error.code,
  operation: error.context.operation,
  timestamp: error.timestamp
});
```

---

## Best Practices

### 1. Always Use Custom Error Types

✅ **Good:**
```typescript
throw new ParaWalletError(
  'Wallet not connected',
  { operation: 'createAuction' }
);
```

❌ **Bad:**
```typescript
throw new Error('Wallet not connected');
```

### 2. Provide Context in Errors

✅ **Good:**
```typescript
throw new TransactionError(
  'Transaction failed',
  { 
    operation: 'placeBid',
    auctionId: '123',
    bidAmount: '1.5'
  },
  transactionHash
);
```

❌ **Bad:**
```typescript
throw new TransactionError('Transaction failed', {});
```

### 3. Use Error Factory for User Messages

✅ **Good:**
```typescript
const userMessage = ErrorFactory.getUserFriendlyMessage(error);
toast.error(userMessage);
```

❌ **Bad:**
```typescript
toast.error(error.message); // Technical message
```

### 4. Implement Graceful Fallbacks

✅ **Good:**
```typescript
try {
  return await apiService.getActiveAuctions();
} catch (error) {
  console.log('Using fallback data');
  return { success: true, auctions: [] };
}
```

❌ **Bad:**
```typescript
try {
  return await apiService.getActiveAuctions();
} catch (error) {
  throw error; // No fallback
}
```

### 5. Log Errors with Context

✅ **Good:**
```typescript
console.error('❌ Failed to create auction:', {
  error: error.message,
  params: auctionParams,
  timestamp: new Date().toISOString()
});
```

❌ **Bad:**
```typescript
console.error(error);
```

### 6. Handle Errors at Appropriate Levels

**Component Level:** UI feedback and user actions
```typescript
try {
  await createAuction(params);
  toast.success('Auction created!');
} catch (error) {
  setError(error.message);
}
```

**Service Level:** Error transformation and logging
```typescript
try {
  const result = await contract.createAuction(params);
  return result;
} catch (error) {
  throw ErrorFactory.create('TRANSACTION', 'Failed to create auction', context, error);
}
```

**Hook Level:** State management and error propagation
```typescript
const createAuction = useCallback(async (params) => {
  try {
    setIsLoading(true);
    const result = await service.createAuction(params);
    return { success: true, result };
  } catch (error) {
    return { success: false, error: error.message };
  } finally {
    setIsLoading(false);
  }
}, [service]);
```

### 7. Provide Retry Mechanisms

✅ **Good:**
```typescript
<ErrorPage 
  error={error}
  onRetry={async () => {
    await refetchData();
  }}
/>
```

❌ **Bad:**
```typescript
<div>Error: {error}</div>
// No retry option
```

### 8. Use Type Guards for Error Handling

✅ **Good:**
```typescript
if (err instanceof ParaWalletError) {
  toast.error('Wallet error: ' + err.message);
} else if (err instanceof TransactionError) {
  toast.error('Transaction failed: ' + err.message);
} else {
  toast.error('Unknown error occurred');
}
```

❌ **Bad:**
```typescript
toast.error(err.message);
```

### 9. Silent Background Operations

✅ **Good:**
```typescript
private async verifyTokenPeriodically(): Promise<void> {
  try {
    // Silent check - no console logs unless error
    const result = await apiService.verifyToken();
    if (!result.success) {
      await this.refreshTokenSilently();
    }
  } catch (error) {
    // Log only on error
    console.warn('Token verification failed:', error);
  }
}
```

❌ **Bad:**
```typescript
private async verifyTokenPeriodically(): Promise<void> {
  console.log('Checking token...');
  const result = await apiService.verifyToken();
  console.log('Token check result:', result);
  // Noisy background operation
}
```

### 10. Cache Error States

✅ **Good:**
```typescript
const [error, setError] = useState<string | null>(null);

const clearError = useCallback(() => {
  setError(null);
}, []);

// Clear error when user takes action
const handleRetry = async () => {
  clearError();
  await performOperation();
};
```

---

## Summary

The Carpe Tempus platform implements a comprehensive error handling strategy that:

1. **Uses custom error types** for precise error categorization and handling
2. **Provides user-friendly feedback** through error message parsing and toast notifications
3. **Implements graceful fallbacks** for API failures and missing endpoints
4. **Includes automatic retry mechanisms** for authentication and network errors
5. **Maintains detailed error logs** for debugging and monitoring
6. **Handles errors at multiple levels** (component, service, hook) for proper separation of concerns
7. **Supports silent background operations** for token refresh and periodic verification
8. **Provides visual error UI** with retry options for better user experience

This multi-layered approach ensures that users receive clear, actionable feedback while developers have the detailed information needed for debugging and monitoring.

---

## Requirements Coverage

This documentation addresses all requirements from the specification:

- **Requirement 8.1:** Custom error types and their usage ✅
- **Requirement 8.2:** Error boundaries and fallback UI ✅
- **Requirement 8.3:** Transaction error handling and user feedback ✅
- **Requirement 8.4:** API error handling and retry mechanisms ✅
- **Requirement 8.5:** Error logging and monitoring strategies ✅
