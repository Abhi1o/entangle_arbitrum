# Seaport Error Handling System

## Overview

The Seaport error handling system provides comprehensive, user-friendly error management for all marketplace operations. It includes custom error classes, automatic retry logic, error parsing, and utilities for displaying errors to users.

## Features

- ✅ **Custom Error Classes**: Specific error types for different failure scenarios
- ✅ **Automatic Retry Logic**: Network errors are automatically retried up to 3 times with exponential backoff
- ✅ **Error Parsing**: Intelligent parsing of Seaport-specific error messages
- ✅ **User-Friendly Messages**: Clear, actionable error messages for end users
- ✅ **Error Context**: Rich context information for debugging and logging
- ✅ **Type Safety**: Full TypeScript support with proper error types

## Requirements Coverage

This implementation satisfies the following requirements:

- **Requirement 13.1**: Clear error messages for wallet connection issues
- **Requirement 13.2**: Show balance requirements when insufficient funds
- **Requirement 13.3**: Explain trading window restrictions
- **Requirement 13.4**: Retry mechanisms for network errors (max 3 attempts)
- **Requirement 13.5**: Consistent error handling and logging

## Error Classes

### Base Class: `SeaportError`

All Seaport errors extend from this base class, which provides:

```typescript
abstract class SeaportError extends Error {
  code: string;           // Error code (e.g., 'WALLET_NOT_CONNECTED')
  recoverable: boolean;   // Can user take action to fix?
  retryable: boolean;     // Should operation be retried?
  context?: ErrorContext; // Additional context for debugging
  
  abstract getUserMessage(): string; // User-friendly message
}
```

### Specific Error Classes

#### 1. WalletNotConnectedError
**When**: Wallet is not connected or initialized
**Recoverable**: Yes (user can connect wallet)
**Retryable**: No

```typescript
throw new WalletNotConnectedError({ operation: 'createListing' });
```

#### 2. InsufficientBalanceError
**When**: User doesn't have enough tokens
**Recoverable**: Yes (user can acquire more tokens)
**Retryable**: No

```typescript
throw new InsufficientBalanceError(
  '100',      // required amount
  '50',       // available amount
  'creator tokens', // token name
  { tokenAddress: '0x...' }
);
```

#### 3. TradingWindowExpiredError
**When**: Trading window has closed
**Recoverable**: No
**Retryable**: No

```typescript
throw new TradingWindowExpiredError(
  '123',                    // token ID
  new Date('2024-12-31'),  // expiration date
  { nftContract: '0x...' }
);
```

#### 4. InvalidOrderParametersError
**When**: Order parameters are invalid
**Recoverable**: Yes (user can correct input)
**Retryable**: No

```typescript
throw new InvalidOrderParametersError(
  'Price must be greater than 0',
  { price: '0' }
);
```

#### 5. TransactionFailedError
**When**: Blockchain transaction fails
**Recoverable**: Yes
**Retryable**: Yes (for network issues)

```typescript
throw new TransactionFailedError(
  'createListing',  // operation name
  'Gas estimation failed', // reason
  '0x...txHash',    // optional transaction hash
  { gasLimit: 150000 }
);
```

#### 6. ApprovalRequiredError
**When**: Token/NFT approval needed
**Recoverable**: Yes (user can approve)
**Retryable**: No

```typescript
throw new ApprovalRequiredError(
  'NFT',      // or 'Token'
  '0x...',    // contract address
  { tokenId: '123' }
);
```

#### 7. OrderNotFoundError
**When**: Order doesn't exist
**Recoverable**: No
**Retryable**: No

```typescript
throw new OrderNotFoundError(
  '0x...orderHash',
  { operation: 'buyNow' }
);
```

#### 8. OrderExpiredError
**When**: Order has expired
**Recoverable**: No
**Retryable**: No

```typescript
throw new OrderExpiredError(
  '0x...orderHash',
  { expirationTime: 1234567890 }
);
```

#### 9. NotNFTOwnerError
**When**: User doesn't own the NFT
**Recoverable**: No
**Retryable**: No

```typescript
throw new NotNFTOwnerError(
  '123',      // token ID
  '0x...',    // user address
  { nftContract: '0x...' }
);
```

#### 10. UnauthorizedError
**When**: User not authorized for action
**Recoverable**: No
**Retryable**: No

```typescript
throw new UnauthorizedError(
  'cancel this order',
  { orderHash: '0x...' }
);
```

#### 11. InitializationError
**When**: Service initialization fails
**Recoverable**: Yes (can retry initialization)
**Retryable**: Yes

```typescript
throw new InitializationError(
  'Failed to connect to RPC',
  { rpcUrl: 'https://...' }
);
```

#### 12. NetworkError
**When**: Network connection issues
**Recoverable**: Yes
**Retryable**: Yes (automatically retried)

```typescript
throw new NetworkError(
  'Connection timeout',
  { endpoint: 'https://...' }
);
```

## Error Handling Wrapper

### `handleSeaportOperation()`

Wraps operations with automatic retry logic and error parsing:

```typescript
async function handleSeaportOperation<T>(
  operation: () => Promise<T>,
  operationName: string,
  context?: ErrorContext,
  maxRetries: number = 3
): Promise<T>
```

**Features**:
- Automatic retry for retryable errors (network issues, etc.)
- Exponential backoff between retries (1s, 2s, 4s, max 5s)
- Error parsing and enhancement
- Logging of all attempts
- Context preservation

**Usage**:

```typescript
const orderHash = await handleSeaportOperation(
  async () => {
    return await seaportService.createListing(params);
  },
  'createListing',
  { tokenId: '123', nftContract: '0x...' },
  3 // optional: custom retry count
);
```

## Error Parsing

### `parseSeaportError()`

Parses any error into a structured format:

```typescript
interface ParsedError {
  type: 'wallet' | 'balance' | 'trading_window' | 'order' | 'transaction' | 'approval' | 'network' | 'unknown';
  message: string;
  userMessage: string;
  recoverable: boolean;
  retryable: boolean;
  context?: ErrorContext;
}
```

**Usage**:

```typescript
try {
  await someOperation();
} catch (error) {
  const parsed = parseSeaportError(error, { operation: 'createListing' });
  
  console.log('Type:', parsed.type);
  console.log('User message:', parsed.userMessage);
  console.log('Can retry?', parsed.retryable);
}
```

## Utility Functions

### `getUserErrorMessage(error)`

Get user-friendly error message:

```typescript
const message = getUserErrorMessage(error);
// "You need 100 creator tokens but only have 50. Please acquire more tokens to continue."
```

### `formatErrorForDisplay(error, includeDetails?)`

Format error for display with optional technical details:

```typescript
const formatted = formatErrorForDisplay(error, true);
// Includes user message + technical details + transaction link
```

### `isRetryableError(error)`

Check if error should be retried:

```typescript
if (isRetryableError(error)) {
  // Show retry button
}
```

### `isRecoverableError(error)`

Check if user can take action to fix:

```typescript
if (isRecoverableError(error)) {
  // Show specific instructions
}
```

## Integration with SeaportService

All `SeaportService` methods automatically use the error handling wrapper:

```typescript
class SeaportService {
  async createListing(params: CreateListingParams): Promise<OrderHash> {
    this.ensureInitialized();
    
    return handleSeaportOperation(
      async () => {
        // Implementation
      },
      'createListing',
      { tokenId: params.tokenId }
    );
  }
}
```

## React Component Example

```typescript
function CreateListingButton({ params }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCreateListing = async () => {
    try {
      setError(null);
      setLoading(true);
      
      const orderHash = await seaportService.createListing(params);
      
      // Success!
      toast.success('Listing created successfully!');
      
    } catch (err) {
      // Display user-friendly error
      const message = getUserErrorMessage(err);
      setError(message);
      
      // Log technical details
      console.error('Listing creation failed:', err);
      
      // Check if retryable
      if (isRetryableError(err)) {
        toast.error(message + ' Please try again.');
      } else {
        toast.error(message);
      }
      
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {error && (
        <Alert variant="error">
          {error}
          {isRetryableError(error) && (
            <Button onClick={handleCreateListing}>Retry</Button>
          )}
        </Alert>
      )}
      
      <Button 
        onClick={handleCreateListing}
        disabled={loading}
      >
        {loading ? 'Creating...' : 'Create Listing'}
      </Button>
    </div>
  );
}
```

## Error Logging

All errors are automatically logged using the `error-logger` service:

```typescript
logError(
  error,
  'SeaportService',
  {
    operation: 'createListing',
    attempt: 1,
    maxRetries: 3,
    errorType: 'network',
    retryable: true,
  }
);
```

## Best Practices

### 1. Always Use the Wrapper

```typescript
// ✅ Good
const result = await handleSeaportOperation(
  async () => await operation(),
  'operationName',
  { context }
);

// ❌ Bad
const result = await operation(); // No retry, no error parsing
```

### 2. Provide Context

```typescript
// ✅ Good
throw new InsufficientBalanceError(
  required,
  available,
  'creator tokens',
  { tokenAddress, operation: 'createListing' }
);

// ❌ Bad
throw new InsufficientBalanceError(required, available, 'tokens');
```

### 3. Display User-Friendly Messages

```typescript
// ✅ Good
const message = getUserErrorMessage(error);
toast.error(message);

// ❌ Bad
toast.error(error.message); // Technical message
```

### 4. Handle Specific Error Types

```typescript
// ✅ Good
if (error instanceof InsufficientBalanceError) {
  showGetTokensButton();
} else if (error instanceof ApprovalRequiredError) {
  showApprovalUI();
}

// ❌ Bad
toast.error('Something went wrong'); // Generic message
```

### 5. Check Error Properties

```typescript
// ✅ Good
if (isRetryableError(error)) {
  showRetryButton();
}

if (isRecoverableError(error)) {
  showActionableInstructions();
}

// ❌ Bad
// Always showing retry button
```

## Testing

See `seaport-errors.example.ts` for comprehensive usage examples.

## Files

- `frontend/lib/seaport-errors.ts` - Error classes and utilities
- `frontend/lib/seaport-errors.example.ts` - Usage examples
- `frontend/lib/seaport-service.ts` - Integration with SeaportService
- `frontend/lib/SEAPORT_ERROR_HANDLING.md` - This documentation

## Related Documentation

- [Error Logger](./ERROR_LOGGER_README.md) - General error logging system
- [Seaport Service](./SEAPORT_SERVICE_README.md) - Seaport service documentation
- [Requirements](../../.kiro/specs/opensea-nft-marketplace-integration/requirements.md) - Full requirements
