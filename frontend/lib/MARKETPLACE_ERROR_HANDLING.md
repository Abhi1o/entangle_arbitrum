# Marketplace Error Handling & Validation

This document describes the comprehensive error handling and validation system for the NFT marketplace.

## Overview

The marketplace implements a multi-layered error handling and validation approach:

1. **Client-side validation** - Real-time form validation before submission
2. **Service-level error handling** - Transaction error detection and recovery
3. **User feedback** - Clear, actionable error messages
4. **Automatic retry** - Retry logic for transient failures

## Components

### 1. Validation Utilities (`marketplace-validation.ts`)

Provides comprehensive validation functions for all marketplace operations.

#### Key Functions

**Price Validation**
```typescript
validateListingPrice(price: string, tokenSymbol: string): ValidationResult
```
- Validates listing prices
- Checks for positive numbers, reasonable ranges
- Enforces minimum/maximum limits
- Validates decimal places

**Offer Validation**
```typescript
validateOfferAmount(amount: string, userBalance: string, tokenSymbol: string): ValidationResult
```
- Validates offer amounts
- Checks user balance
- Enforces minimum/maximum limits
- Real-time balance verification

**Trading Window Validation**
```typescript
validateTradingWindow(expiresAt: number, currentTime?: number): ValidationResult
```
- Checks if trading window is active
- Warns when window is closing soon
- Prevents operations after expiration

**Combined Validation**
```typescript
validateCreateListing(params): ValidationResult
validateMakeOffer(params): ValidationResult
validateBuyNow(params): ValidationResult
```
- Validates all requirements for specific operations
- Combines multiple validation checks
- Returns comprehensive validation results

#### Validation Constants

```typescript
VALIDATION_CONSTANTS = {
  MIN_PRICE: 0.01,
  MAX_PRICE: 1000000,
  MIN_OFFER: 0.01,
  MAX_OFFER: 1000000,
  PRICE_DECIMALS: 18,
  MAX_DECIMALS_DISPLAY: 6,
}
```

### 2. Enhanced MarketplaceService

The service includes comprehensive error handling with recovery mechanisms.

#### Error Codes

```typescript
enum MarketplaceErrorCode {
  TRADING_WINDOW_EXPIRED,
  INSUFFICIENT_BALANCE,
  NOT_NFT_OWNER,
  LISTING_NOT_ACTIVE,
  OFFER_NOT_ACTIVE,
  TRANSACTION_FAILED,
  USER_REJECTED,
  NETWORK_ERROR,
  NOT_INITIALIZED,
  INVALID_PARAMETERS,
  INVALID_PRICE,
  INVALID_AMOUNT,
  APPROVAL_FAILED,
  CONTRACT_ERROR,
  TIMEOUT,
  GAS_ESTIMATION_FAILED
}
```

#### MarketplaceError Class

Enhanced error class with recovery information:

```typescript
class MarketplaceError extends Error {
  code: MarketplaceErrorCode;
  details?: any;
  recoverable: boolean;  // Can user recover from this error?
  retryable: boolean;    // Should we retry this operation?
  
  getUserMessage(): string;      // User-friendly message
  getSuggestedAction(): string;  // Suggested action to resolve
}
```

#### Error Handling Features

**Automatic Error Detection**
- Parses blockchain errors
- Detects user rejections
- Identifies network issues
- Recognizes contract-specific errors

**Transaction Retry Logic**
```typescript
retryTransaction<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T>
```
- Exponential backoff
- Only retries retryable errors
- Configurable retry attempts

**Transaction Validation**
```typescript
validateTransactionParams(params): void
```
- Validates contract addresses
- Checks transaction data
- Prevents invalid transactions

**Enhanced Transaction Sending**
- Timeout protection (2 minutes)
- Status verification
- Detailed logging
- Revert detection

### 3. UI Components

#### MarketplaceErrorDisplay Component

Displays errors with appropriate styling and actions:

```typescript
<MarketplaceErrorDisplay
  error={error}
  onRetry={() => retryOperation()}
  onGetTokens={() => navigateToSwap()}
  onDismiss={() => clearError()}
/>
```

Features:
- Color-coded severity (error/warning)
- User-friendly messages
- Actionable buttons (Retry, Get Tokens, Dismiss)
- Technical details in development mode

#### Enhanced Modal Validation

**MakeOfferModal**
- Real-time amount validation with debouncing
- Balance checking
- Trading window warnings
- Visual feedback (error/warning states)

**ListForSaleModal**
- Real-time price validation
- Comparison with highest offer
- Trading window warnings
- Price suggestion buttons

**BuyNowModal**
- Balance verification before purchase
- Confirmation requirement
- Clear fee breakdown

**AcceptOfferModal**
- Offer validation
- Fee calculation display
- Confirmation requirement

### 4. Error Handling Hook

`useMarketplaceError` hook provides centralized error handling:

```typescript
const { handleError, showSuccess, showLoading, dismissToast } = useMarketplaceError({
  onGetTokens: () => navigateToTokenSwap(),
  onRetry: () => retryLastOperation()
});

try {
  await marketplaceService.makeOffer(...);
  showSuccess('Offer Created', 'Your offer has been submitted');
} catch (error) {
  handleError(error);
}
```

Features:
- Automatic toast notifications
- Context-aware error messages
- Action buttons in toasts
- Success/loading states

## Usage Examples

### Example 1: Creating a Listing with Validation

```typescript
import { validateCreateListing } from '@/lib/marketplace-validation';
import { useMarketplaceError } from '@/hooks/use-marketplace-error';

function CreateListingForm() {
  const [price, setPrice] = useState('');
  const { handleError, showSuccess } = useMarketplaceError();

  const handleSubmit = async () => {
    // Validate before submission
    const validation = validateCreateListing({
      price,
      userAddress,
      nftOwnerAddress,
      tradingWindowExpiresAt,
      tokenSymbol
    });

    if (!validation.isValid) {
      toast.error(validation.error);
      return;
    }

    try {
      await marketplaceService.createListing(tokenId, price, ...);
      showSuccess('Listing Created', 'Your NFT is now listed for sale');
    } catch (error) {
      handleError(error);
    }
  };
}
```

### Example 2: Real-time Validation

```typescript
import { validateOfferAmount, debounce } from '@/lib/marketplace-validation';

function OfferInput() {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  // Debounced validation
  const validateRealTime = debounce((value: string) => {
    const result = validateOfferAmount(value, userBalance, tokenSymbol);
    setError(result.isValid ? '' : result.error || '');
  }, 300);

  return (
    <Input
      value={amount}
      onChange={(e) => {
        setAmount(e.target.value);
        validateRealTime(e.target.value);
      }}
      className={error ? 'border-destructive' : ''}
    />
  );
}
```

### Example 3: Error Recovery

```typescript
import { MarketplaceError, MarketplaceErrorCode } from '@/lib/marketplace-service';

async function handleTransaction() {
  try {
    await marketplaceService.buyNow(listingId);
  } catch (error) {
    if (error instanceof MarketplaceError) {
      // Check if recoverable
      if (error.recoverable) {
        if (error.code === MarketplaceErrorCode.INSUFFICIENT_BALANCE) {
          // Redirect to token swap
          router.push('/market-place');
        } else if (error.retryable) {
          // Retry the operation
          await handleTransaction();
        }
      } else {
        // Show error and don't retry
        toast.error(error.getUserMessage());
      }
    }
  }
}
```

## Error Categories

### Non-Recoverable Errors
- `TRADING_WINDOW_EXPIRED` - Window has closed
- `NOT_NFT_OWNER` - User doesn't own NFT
- `LISTING_NOT_ACTIVE` - Listing no longer exists
- `OFFER_NOT_ACTIVE` - Offer no longer exists

### Recoverable Errors
- `INSUFFICIENT_BALANCE` - User can get more tokens
- `INVALID_PRICE` - User can enter valid price
- `INVALID_AMOUNT` - User can enter valid amount

### Retryable Errors
- `NETWORK_ERROR` - Temporary network issue
- `TIMEOUT` - Transaction may still process
- `GAS_ESTIMATION_FAILED` - Can retry with different gas
- `APPROVAL_FAILED` - Can retry approval

### User-Initiated Errors
- `USER_REJECTED` - User cancelled transaction

## Best Practices

### 1. Always Validate Before Submission
```typescript
// ✅ Good
const validation = validateOfferAmount(amount, balance, symbol);
if (!validation.isValid) {
  setError(validation.error);
  return;
}
await submitOffer();

// ❌ Bad
await submitOffer(); // No validation
```

### 2. Use Real-time Validation with Debouncing
```typescript
// ✅ Good
const validateRealTime = debounce(validateAmount, 300);
onChange={(e) => validateRealTime(e.target.value)}

// ❌ Bad
onChange={(e) => validateAmount(e.target.value)} // Too frequent
```

### 3. Provide Clear Error Messages
```typescript
// ✅ Good
"Insufficient balance. You have 100 TOKENS but need 150 TOKENS"

// ❌ Bad
"Error: insufficient balance"
```

### 4. Handle Errors Gracefully
```typescript
// ✅ Good
try {
  await operation();
  showSuccess('Success!');
} catch (error) {
  handleError(error); // Centralized handling
}

// ❌ Bad
try {
  await operation();
} catch (error) {
  console.error(error); // No user feedback
}
```

### 5. Offer Recovery Actions
```typescript
// ✅ Good
<MarketplaceErrorDisplay
  error={error}
  onRetry={retryOperation}
  onGetTokens={navigateToSwap}
/>

// ❌ Bad
<div>Error: {error.message}</div> // No actions
```

## Testing

### Unit Tests
```typescript
describe('validateOfferAmount', () => {
  it('should reject negative amounts', () => {
    const result = validateOfferAmount('-10', '100', 'TOKEN');
    expect(result.isValid).toBe(false);
  });

  it('should reject amounts exceeding balance', () => {
    const result = validateOfferAmount('150', '100', 'TOKEN');
    expect(result.isValid).toBe(false);
  });

  it('should accept valid amounts', () => {
    const result = validateOfferAmount('50', '100', 'TOKEN');
    expect(result.isValid).toBe(true);
  });
});
```

### Integration Tests
```typescript
describe('MarketplaceService error handling', () => {
  it('should retry on network errors', async () => {
    // Mock network error
    mockNetworkError();
    
    // Should retry automatically
    await expect(service.makeOffer(...)).resolves.toBeDefined();
    expect(retryCount).toBe(3);
  });

  it('should not retry on user rejection', async () => {
    mockUserRejection();
    
    await expect(service.makeOffer(...)).rejects.toThrow(MarketplaceError);
    expect(retryCount).toBe(0);
  });
});
```

## Requirements Coverage

This implementation satisfies the following requirements:

- **Requirement 3.2**: Validates NFT ownership before listing
- **Requirement 4.2**: Validates offer amounts and balance
- **Requirement 13.1**: Real-time balance verification
- **Requirement 13.2**: Error messages for insufficient balance
- **All Requirements**: Comprehensive error handling for all operations

## Future Enhancements

1. **Error Analytics** - Track error rates and types
2. **Smart Retry** - Adaptive retry strategies based on error type
3. **Offline Support** - Queue operations when offline
4. **Error Recovery Wizard** - Step-by-step error resolution
5. **Predictive Validation** - Warn before errors occur
