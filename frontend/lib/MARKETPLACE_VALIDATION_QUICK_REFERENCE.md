# Marketplace Validation Quick Reference

Quick reference guide for using the marketplace validation and error handling system.

## Import Statements

```typescript
// Validation functions
import {
  validateListingPrice,
  validateOfferAmount,
  validateTradingWindow,
  validateNFTOwnership,
  validateSufficientBalance,
  validateCreateListing,
  validateMakeOffer,
  validateBuyNow,
  debounce,
  VALIDATION_CONSTANTS
} from '@/lib/marketplace-validation';

// Error handling
import {
  MarketplaceError,
  MarketplaceErrorCode
} from '@/lib/marketplace-service';

// Error hook
import { useMarketplaceError } from '@/hooks/use-marketplace-error';

// Error display component
import MarketplaceErrorDisplay from '@/components/marketplace/MarketplaceErrorDisplay';
```

## Common Patterns

### 1. Simple Validation

```typescript
const result = validateListingPrice(price, 'TOKEN');
if (!result.isValid) {
  setError(result.error);
  return;
}
```

### 2. Real-time Validation

```typescript
const validateRealTime = debounce((value: string) => {
  const result = validateOfferAmount(value, balance, symbol);
  setError(result.isValid ? '' : result.error || '');
}, 300);

<Input
  value={amount}
  onChange={(e) => validateRealTime(e.target.value)}
/>
```

### 3. Combined Validation

```typescript
const result = validateMakeOffer({
  amount,
  userBalance,
  tradingWindowExpiresAt,
  tokenSymbol
});

if (!result.isValid) {
  toast.error(result.error);
  return;
}
```

### 4. Error Handling with Hook

```typescript
const { handleError, showSuccess } = useMarketplaceError({
  onGetTokens: () => router.push('/market-place'),
  onRetry: () => retryOperation()
});

try {
  await marketplaceService.makeOffer(...);
  showSuccess('Offer Created');
} catch (error) {
  handleError(error); // Automatically shows toast
}
```

### 5. Error Display Component

```typescript
{error && (
  <MarketplaceErrorDisplay
    error={error}
    onRetry={handleRetry}
    onGetTokens={handleGetTokens}
    onDismiss={() => setError(null)}
  />
)}
```

### 6. Manual Error Creation

```typescript
throw new MarketplaceError(
  MarketplaceErrorCode.INSUFFICIENT_BALANCE,
  'Not enough tokens',
  { required: 100, available: 50 },
  true,  // recoverable
  false  // not retryable
);
```

## Validation Functions

### validateListingPrice(price, tokenSymbol)
```typescript
const result = validateListingPrice('100', 'TOKEN');
// Checks: required, valid number, positive, min/max, decimals
```

### validateOfferAmount(amount, userBalance, tokenSymbol)
```typescript
const result = validateOfferAmount('50', '100', 'TOKEN');
// Checks: required, valid number, positive, min/max, balance, decimals
```

### validateTradingWindow(expiresAt, currentTime?)
```typescript
const result = validateTradingWindow(1234567890);
// Checks: not expired, warns if < 1 hour remaining
```

### validateNFTOwnership(userAddress, nftOwnerAddress)
```typescript
const result = validateNFTOwnership(user, owner);
// Checks: addresses exist, addresses match
```

### validateSufficientBalance(required, available, tokenSymbol)
```typescript
const result = validateSufficientBalance('100', '150', 'TOKEN');
// Checks: valid numbers, sufficient balance
```

## Error Codes Reference

| Code | Recoverable | Retryable | Action |
|------|-------------|-----------|--------|
| `TRADING_WINDOW_EXPIRED` | ❌ | ❌ | None |
| `INSUFFICIENT_BALANCE` | ✅ | ❌ | Get Tokens |
| `NOT_NFT_OWNER` | ❌ | ❌ | None |
| `LISTING_NOT_ACTIVE` | ❌ | ❌ | None |
| `OFFER_NOT_ACTIVE` | ❌ | ❌ | None |
| `USER_REJECTED` | ✅ | ✅ | Retry |
| `NETWORK_ERROR` | ✅ | ✅ | Retry |
| `INVALID_PRICE` | ✅ | ❌ | Fix Input |
| `INVALID_AMOUNT` | ✅ | ❌ | Fix Input |
| `APPROVAL_FAILED` | ✅ | ✅ | Retry |
| `GAS_ESTIMATION_FAILED` | ✅ | ✅ | Retry |
| `TIMEOUT` | ✅ | ✅ | Retry |
| `TRANSACTION_FAILED` | ✅ | ✅ | Retry |

## Validation Constants

```typescript
VALIDATION_CONSTANTS.MIN_PRICE          // 0.01
VALIDATION_CONSTANTS.MAX_PRICE          // 1,000,000
VALIDATION_CONSTANTS.MIN_OFFER          // 0.01
VALIDATION_CONSTANTS.MAX_OFFER          // 1,000,000
VALIDATION_CONSTANTS.PRICE_DECIMALS     // 18
VALIDATION_CONSTANTS.MAX_DECIMALS_DISPLAY // 6
```

## Error Properties

```typescript
error.code              // MarketplaceErrorCode
error.message           // Technical message
error.details           // Additional context
error.recoverable       // Can user recover?
error.retryable         // Should retry?
error.getUserMessage()  // User-friendly message
error.getSuggestedAction() // Suggested action
```

## Toast Notifications

```typescript
// Success
showSuccess('Title', 'Description');

// Loading
const toastId = showLoading('Processing...', 'Please wait');
dismissToast(toastId);

// Error (automatic)
handleError(error); // Shows appropriate toast based on error type
```

## Form Validation Pattern

```typescript
function MyForm() {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  // Real-time validation
  const validateRealTime = debounce((val: string) => {
    const result = validateOfferAmount(val, balance, symbol);
    if (!result.isValid) {
      setError(result.error || '');
      setWarning('');
    } else {
      setError('');
      // Add warnings if needed
    }
  }, 300);

  // Submit validation
  const handleSubmit = () => {
    const result = validateOfferAmount(value, balance, symbol);
    if (!result.isValid) {
      setError(result.error || '');
      return;
    }
    // Proceed with submission
  };

  return (
    <div>
      <Input
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          validateRealTime(e.target.value);
        }}
        onBlur={(e) => {
          const result = validateOfferAmount(e.target.value, balance, symbol);
          setError(result.isValid ? '' : result.error || '');
        }}
        className={error ? 'border-destructive' : warning ? 'border-yellow-500' : ''}
      />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!error && warning && <WarningMessage>{warning}</WarningMessage>}
    </div>
  );
}
```

## Testing Helpers

```typescript
// Mock validation result
const mockValidationResult = (isValid: boolean, error?: string) => ({
  isValid,
  error
});

// Mock marketplace error
const mockMarketplaceError = (code: MarketplaceErrorCode) => 
  new MarketplaceError(code, 'Test error', null, true, true);

// Test validation
expect(validateListingPrice('100', 'TOKEN').isValid).toBe(true);
expect(validateOfferAmount('-10', '100', 'TOKEN').isValid).toBe(false);
```

## Debugging

```typescript
// Enable detailed logging
console.log('Validation result:', result);
console.log('Error details:', error.details);

// Check error properties
if (error instanceof MarketplaceError) {
  console.log('Code:', error.code);
  console.log('Recoverable:', error.recoverable);
  console.log('Retryable:', error.retryable);
  console.log('User message:', error.getUserMessage());
  console.log('Suggested action:', error.getSuggestedAction());
}
```

## Best Practices

1. ✅ Always validate before submission
2. ✅ Use debounced real-time validation
3. ✅ Show clear error messages
4. ✅ Provide recovery actions
5. ✅ Handle errors gracefully
6. ✅ Test validation logic
7. ✅ Log errors for debugging
8. ✅ Use TypeScript types

## Common Mistakes

❌ **Don't**: Validate on every keystroke
```typescript
onChange={(e) => validate(e.target.value)} // Too frequent
```

✅ **Do**: Use debounced validation
```typescript
onChange={(e) => validateDebounced(e.target.value)} // Better
```

❌ **Don't**: Show technical errors to users
```typescript
toast.error(error.message) // Technical
```

✅ **Do**: Use user-friendly messages
```typescript
handleError(error) // User-friendly
```

❌ **Don't**: Ignore error types
```typescript
catch (error) {
  toast.error('Error occurred');
}
```

✅ **Do**: Handle different error types
```typescript
catch (error) {
  handleError(error); // Context-aware
}
```
