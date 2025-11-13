# Transaction State Management

## Overview

This document describes the comprehensive transaction state management system implemented for the NFT marketplace. The system provides real-time transaction tracking, loading states, explorer links, transaction hash display, and automatic retry logic.

## Components

### 1. TransactionStateManager Component

**Location:** `frontend/components/marketplace/TransactionStateManager.tsx`

A visual component that displays transaction states with rich information:

**Features:**
- Real-time state transitions (preparing → signing → pending → confirming → success/error)
- Transaction hash display with explorer links
- Block number and gas usage information
- Retry button for failed transactions
- Helpful tips and guidance for users
- Responsive design with color-coded states

**States:**
- `idle` - No transaction in progress
- `preparing` - Preparing transaction data
- `signing` - Waiting for wallet signature
- `pending` - Transaction submitted to blockchain
- `confirming` - Waiting for blockchain confirmation
- `success` - Transaction completed successfully
- `error` - Transaction failed
- `rejected` - User rejected the transaction

**Usage:**
```tsx
<TransactionStateManager
  state={transactionState.state}
  metadata={transactionState.metadata}
  operationType="listing"
  onRetry={transactionState.retry}
  onDismiss={transactionState.reset}
  showInline={true}
/>
```

### 2. useTransactionState Hook

**Location:** `frontend/hooks/use-transaction-state.ts`

A React hook that manages transaction state and provides automatic retry logic.

**Features:**
- Automatic state transitions
- Transaction metadata tracking (hash, block number, gas used, etc.)
- Retry logic with exponential backoff
- Error handling and recovery
- Success/error callbacks
- State change notifications

**Usage:**
```tsx
const transactionState = useTransactionState();

// Execute a transaction
const receipt = await transactionState.execute(
  () => marketplaceService.createListing(tokenId, price, token, expiresAt),
  {
    operationType: 'listing',
    maxRetries: 3,
    onSuccess: async (receipt) => {
      toast.success('Listing created!');
      await refreshData();
    },
    onError: (error) => {
      toast.error(error.message);
    }
  }
);

// Manually retry
await transactionState.retry();

// Reset state
transactionState.reset();
```

## Integration

### MarketplaceSection Integration

The `MarketplaceSection` component has been updated to use the transaction state management system:

1. **Import the hook:**
```tsx
import { useTransactionState } from '@/hooks/use-transaction-state';
```

2. **Initialize the hook:**
```tsx
const transactionState = useTransactionState();
```

3. **Wrap operations:**
```tsx
const handleCreateListing = async (price: string) => {
  const receipt = await transactionState.execute(
    () => marketplaceService.createListing(...),
    {
      operationType: 'listing',
      onSuccess: async () => {
        toast.success('Listing created!');
        await refreshListing();
      },
      onError: (error) => {
        toast.error(error.getUserMessage());
      }
    }
  );
  
  if (receipt) {
    setIsListForSaleModalOpen(false);
  }
};
```

4. **Display transaction state:**
```tsx
{transactionState.state !== 'idle' && (
  <TransactionStateManager
    state={transactionState.state}
    metadata={transactionState.metadata}
    onRetry={transactionState.retry}
    onDismiss={transactionState.reset}
    showInline={true}
  />
)}
```

5. **Pass loading state to components:**
```tsx
<ListingDisplay
  isLoading={transactionState.isLoading}
  // ... other props
/>
```

### Modal Integration

All marketplace modals have been updated to accept an `isSubmitting` prop:

```tsx
<ListForSaleModal
  isSubmitting={transactionState.isLoading}
  // ... other props
/>
```

This ensures that:
- Form inputs are disabled during transactions
- Submit buttons show loading state
- Users cannot submit multiple transactions simultaneously

## Transaction Metadata

The system tracks comprehensive transaction metadata:

```typescript
interface TransactionMetadata {
  hash?: string;                // Transaction hash
  blockNumber?: number;          // Block number
  from?: string;                 // Sender address
  to?: string;                   // Recipient address
  gasUsed?: string;              // Gas used
  effectiveGasPrice?: string;    // Effective gas price
  error?: Error;                 // Error object
  errorMessage?: string;         // User-friendly error message
  retryable?: boolean;           // Whether transaction can be retried
  retryCount?: number;           // Current retry attempt
}
```

## Explorer Links

The system automatically generates explorer links based on the current network:

- **Fuji Testnet:** `https://testnet.snowtrace.io`
- **Avalanche Mainnet:** `https://snowtrace.io`

Links are provided for:
- Transaction hashes
- Wallet addresses
- Contract addresses

## Retry Logic

### Automatic Retry

The system automatically retries failed transactions with exponential backoff:

1. First retry: 1 second delay
2. Second retry: 2 seconds delay
3. Third retry: 4 seconds delay

**Retryable Errors:**
- Network errors
- Timeout errors
- Gas estimation failures
- User rejection (manual retry only)

**Non-Retryable Errors:**
- Trading window expired
- Not NFT owner
- Listing/offer not active
- Invalid parameters

### Manual Retry

Users can manually retry failed transactions using the "Retry Transaction" button:

```tsx
<Button onClick={transactionState.retry}>
  Retry Transaction
</Button>
```

## Error Handling

The system provides comprehensive error handling:

### Error Types

1. **User Rejection** - User cancelled the transaction in their wallet
2. **Network Error** - Connection issues or RPC errors
3. **Gas Estimation Failed** - Unable to estimate gas for transaction
4. **Contract Error** - Smart contract reverted the transaction
5. **Timeout** - Transaction took too long to confirm

### Error Messages

All errors are converted to user-friendly messages:

```typescript
if (error instanceof MarketplaceError) {
  const message = error.getUserMessage();
  const action = error.getSuggestedAction();
  
  toast.error(message);
  if (action) {
    toast.info(action);
  }
}
```

## Best Practices

### 1. Always Use the Hook

```tsx
// ✅ Good
const transactionState = useTransactionState();
await transactionState.execute(() => operation());

// ❌ Bad
await operation(); // No state management
```

### 2. Provide Operation Type

```tsx
// ✅ Good
await transactionState.execute(
  () => operation(),
  { operationType: 'listing' }
);

// ❌ Bad
await transactionState.execute(() => operation());
```

### 3. Handle Success and Error

```tsx
// ✅ Good
await transactionState.execute(
  () => operation(),
  {
    onSuccess: async () => {
      await refreshData();
      toast.success('Success!');
    },
    onError: (error) => {
      toast.error(error.message);
    }
  }
);

// ❌ Bad
await transactionState.execute(() => operation());
// No callbacks
```

### 4. Close Modals on Success

```tsx
// ✅ Good
const receipt = await transactionState.execute(() => operation());
if (receipt) {
  setIsModalOpen(false);
}

// ❌ Bad
await transactionState.execute(() => operation());
setIsModalOpen(false); // Closes even on error
```

### 5. Display Transaction State

```tsx
// ✅ Good
{transactionState.state !== 'idle' && (
  <TransactionStateManager
    state={transactionState.state}
    metadata={transactionState.metadata}
    onRetry={transactionState.retry}
    onDismiss={transactionState.reset}
  />
)}

// ❌ Bad
// No visual feedback for users
```

## Testing

### Manual Testing Checklist

- [ ] Transaction shows "Preparing" state
- [ ] Transaction shows "Signing" state when wallet opens
- [ ] Transaction shows "Pending" state after signing
- [ ] Transaction hash is displayed with explorer link
- [ ] Transaction shows "Success" state on completion
- [ ] Success toast appears
- [ ] Data refreshes after success
- [ ] Modal closes after success
- [ ] Transaction shows "Error" state on failure
- [ ] Error message is user-friendly
- [ ] Retry button appears for retryable errors
- [ ] Retry button works correctly
- [ ] Transaction shows "Rejected" state when user cancels
- [ ] Loading states disable form inputs
- [ ] Multiple transactions cannot be submitted simultaneously

### Error Scenarios to Test

1. **User Rejection:** Cancel transaction in wallet
2. **Network Error:** Disconnect internet during transaction
3. **Insufficient Balance:** Try to make offer without enough tokens
4. **Trading Window Expired:** Try to trade after window closes
5. **Gas Estimation Failed:** Try transaction with insufficient AVAX

## Future Enhancements

1. **Transaction History:** Store completed transactions in local storage
2. **Notifications:** Browser notifications for transaction completion
3. **Gas Price Estimation:** Show estimated gas cost before transaction
4. **Transaction Queue:** Allow multiple transactions to be queued
5. **Advanced Retry:** Allow users to adjust gas price on retry
6. **Transaction Analytics:** Track success/failure rates

## Troubleshooting

### Transaction Stuck in Pending

**Cause:** Blockchain congestion or low gas price

**Solution:**
1. Wait for blockchain confirmation (can take several minutes)
2. Check transaction on block explorer
3. If stuck for >10 minutes, try speeding up in wallet

### Retry Not Working

**Cause:** Error is not retryable

**Solution:**
1. Check error message for specific issue
2. Fix underlying problem (e.g., get more tokens)
3. Try transaction again manually

### Explorer Link Not Working

**Cause:** Wrong network configuration

**Solution:**
1. Check `NEXT_PUBLIC_NETWORK` environment variable
2. Verify explorer URLs in `env-config.ts`
3. Ensure transaction hash is valid

## Support

For issues or questions about transaction state management:

1. Check console logs for detailed error information
2. Verify network configuration in `.env.local`
3. Test on Fuji testnet before mainnet
4. Review transaction on block explorer
5. Contact development team with transaction hash and error details
