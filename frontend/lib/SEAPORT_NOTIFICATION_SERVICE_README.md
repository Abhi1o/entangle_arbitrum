# Seaport Notification Service

User-friendly error messages and success notifications for Seaport marketplace operations.

## Overview

The Seaport Notification Service provides a comprehensive notification system for all marketplace operations, integrating with the existing toast notification system and error logging infrastructure.

**Requirements Implemented:**
- **13.1**: Clear error messages for wallet connection issues
- **13.2**: Show balance requirements when insufficient funds
- **13.3**: Explain trading window restrictions
- **13.4**: Retry mechanisms for network errors (max 3 attempts)
- **13.5**: Success notifications with transaction links to Snowtrace

## Features

✅ **Automatic Error Parsing** - Converts technical errors into user-friendly messages  
✅ **Smart Retry Logic** - Automatically retries network errors up to 3 times  
✅ **Transaction Links** - All notifications include links to Snowtrace explorer  
✅ **Action Buttons** - Contextual actions like "Connect Wallet", "Get Tokens", "Retry"  
✅ **Throttling** - Prevents notification spam by throttling duplicate errors  
✅ **Type-Safe** - Full TypeScript support with proper error types  
✅ **Logging Integration** - Automatically logs all errors for debugging  

## Quick Start

### Basic Error Notification

```typescript
import { notifySeaportError } from '@/lib/seaport-notification-service';

try {
  await createListing(params);
} catch (error) {
  // Automatically shows user-friendly notification
  notifySeaportError(error);
}
```

### Success Notification

```typescript
import { notifyListingCreated } from '@/lib/seaport-notification-service';

const txHash = '0xabc...def';
notifyListingCreated('123', '100', 'CREATOR', txHash);
// Shows: "✅ Listing Created - NFT #123 listed for 100 CREATOR"
// With "View Transaction" button linking to Snowtrace
```

### Auto-Retry with Notifications

```typescript
import { handleSeaportOperation } from '@/lib/seaport-errors';

const result = await handleSeaportOperation(
  async () => await createListing(params),
  'Create Listing',
  { tokenId: '123' },
  3, // max retries
  true // notify user
);
// Automatically retries on network errors
// Shows retry notifications: "🔄 Retrying... (attempt 2/3)"
```

## Error Types and Notifications

### 1. Wallet Connection Errors

```typescript
import { WalletNotConnectedError, notifyWalletError } from '@/lib/seaport-errors';

try {
  if (!isWalletConnected) {
    throw new WalletNotConnectedError();
  }
} catch (error) {
  notifyWalletError(error);
}
```

**User sees:**
- Title: "🔌 Wallet Not Connected"
- Message: "Please connect your wallet to continue with this operation."
- Action: "Connect Wallet" button

### 2. Insufficient Balance Errors

```typescript
import { InsufficientBalanceError, notifyInsufficientBalance } from '@/lib/seaport-errors';

try {
  if (balance < required) {
    throw new InsufficientBalanceError('100', '50', 'CREATOR');
  }
} catch (error) {
  notifyInsufficientBalance(error);
}
```

**User sees:**
- Title: "💰 Insufficient Balance"
- Message: "You need 100 CREATOR but only have 50. Please acquire more tokens to continue."
- Action: "Get Tokens" button (navigates to marketplace)

### 3. Trading Window Errors

```typescript
import { TradingWindowExpiredError, notifyTradingWindowError } from '@/lib/seaport-errors';

try {
  if (isExpired) {
    throw new TradingWindowExpiredError('123', new Date('2024-01-01'));
  }
} catch (error) {
  notifyTradingWindowError(error);
}
```

**User sees:**
- Title: "⏰ Trading Window Expired"
- Message: "The trading window for this NFT expired on 1/1/2024. This NFT can no longer be traded on the marketplace."

### 4. Approval Required Errors

```typescript
import { ApprovalRequiredError, notifyApprovalRequired } from '@/lib/seaport-errors';

try {
  if (!isApproved) {
    throw new ApprovalRequiredError('Token', '0x1234...5678');
  }
} catch (error) {
  notifyApprovalRequired(error);
}
```

**User sees:**
- Title: "✋ Approval Required"
- Message: "You need to approve the marketplace to transfer your Token. Please approve the transaction to continue."
- Action: "Approve" button

### 5. Network Errors with Retry

```typescript
import { NetworkError, notifyNetworkError } from '@/lib/seaport-errors';

try {
  await fetchData();
} catch (error) {
  notifyNetworkError(error as NetworkError, () => {
    // Retry function
    fetchData();
  });
}
```

**User sees:**
- Title: "🌐 Network Error"
- Message: "Network connection issue. Please check your connection and try again."
- Action: "Retry" button

## Success Notifications

### Listing Created

```typescript
import { notifyListingCreated } from '@/lib/seaport-notification-service';

notifyListingCreated('123', '100', 'CREATOR', '0xabc...def');
```

**User sees:**
- Title: "✅ Success"
- Message: "Listing Created completed successfully. NFT #123 listed for 100 CREATOR."
- Action: "View Transaction" button (opens Snowtrace)

### Offer Created

```typescript
import { notifyOfferCreated } from '@/lib/seaport-notification-service';

notifyOfferCreated('123', '100', 'CREATOR', '0xabc...def');
```

**User sees:**
- Title: "✅ Success"
- Message: "Offer Created completed successfully. Offer of 100 CREATOR placed on NFT #123."
- Action: "View Transaction" button

### Trade Executed

```typescript
import { notifyTradeExecuted } from '@/lib/seaport-notification-service';

notifyTradeExecuted('123', '100', 'CREATOR', '0xabc...def');
```

**User sees:**
- Title: "✅ Success"
- Message: "Trade Executed completed successfully. NFT #123 traded for 100 CREATOR."
- Action: "View Transaction" button

### Order Cancelled

```typescript
import { notifyOrderCancelled } from '@/lib/seaport-notification-service';

notifyOrderCancelled('listing', '0xabc...def');
```

**User sees:**
- Title: "✅ Success"
- Message: "Listing Cancelled completed successfully."
- Action: "View Transaction" button

### Approval Granted

```typescript
import { notifyApprovalGranted } from '@/lib/seaport-notification-service';

notifyApprovalGranted('NFT', '0xabc...def');
```

**User sees:**
- Title: "✅ Success"
- Message: "NFT Approval Granted completed successfully. You can now proceed with your marketplace operation."
- Action: "View Transaction" button

## Transaction Flow Notifications

### Pending Transaction

```typescript
import { notifyTransactionPending } from '@/lib/seaport-notification-service';

notifyTransactionPending('Create Listing', '0xabc...def');
```

**User sees:**
- Title: "⏳ Transaction Pending"
- Message: "Create Listing is being processed. Please wait..."
- Action: "View Transaction" button
- Duration: 10 seconds

### Confirmed Transaction

```typescript
import { notifyTransactionConfirmed } from '@/lib/seaport-notification-service';

notifyTransactionConfirmed('Create Listing', '0xabc...def');
```

**User sees:**
- Title: "✅ Success"
- Message: "Create Listing completed successfully."
- Action: "View Transaction" button
- Duration: 7 seconds

## Retry Notifications

### Retry Attempt

```typescript
import { notifyRetryAttempt } from '@/lib/seaport-notification-service';

notifyRetryAttempt('Create Listing', 2, 3);
```

**User sees:**
- Title: "🔄 Retrying..."
- Message: "Retrying Create Listing (attempt 2/3)"
- Duration: 2 seconds

### Max Retries Exceeded

```typescript
import { notifyMaxRetriesExceeded } from '@/lib/seaport-notification-service';

notifyMaxRetriesExceeded('Create Listing');
```

**User sees:**
- Title: "❌ Operation Failed"
- Message: "Create Listing failed after multiple attempts. Please try again later."
- Duration: 7 seconds

## Complete Flow Example

```typescript
import {
  handleSeaportOperation,
  WalletNotConnectedError,
  InsufficientBalanceError,
  TradingWindowExpiredError,
  ApprovalRequiredError,
} from '@/lib/seaport-errors';
import {
  notifySeaportError,
  notifyTransactionPending,
  notifyApprovalRequired,
  notifyApprovalGranted,
  notifyListingCreated,
} from '@/lib/seaport-notification-service';

async function createListing(tokenId: string, price: string) {
  try {
    // Step 1: Check wallet
    if (!isWalletConnected) {
      throw new WalletNotConnectedError();
    }

    // Step 2: Check trading window
    if (isTradingWindowExpired) {
      throw new TradingWindowExpiredError(tokenId, expiredAt);
    }

    // Step 3: Check NFT approval
    if (!isNFTApproved) {
      notifyApprovalRequired(new ApprovalRequiredError('NFT', nftAddress));
      
      notifyTransactionPending('NFT Approval');
      const approvalTx = await approveNFT();
      notifyApprovalGranted('NFT', approvalTx.hash);
    }

    // Step 4: Create listing with auto-retry
    notifyTransactionPending('Create Listing');
    
    const result = await handleSeaportOperation(
      async () => await seaportService.createListing({ tokenId, price }),
      'Create Listing',
      { tokenId, price },
      3, // max retries
      true // notify user
    );

    // Step 5: Show success
    notifyListingCreated(tokenId, price, 'CREATOR', result.txHash);

  } catch (error) {
    // Automatically shows appropriate error notification
    notifySeaportError(error);
  }
}
```

## Advanced Features

### Throttling

The notification service automatically throttles duplicate notifications to prevent spam:

```typescript
// These will only show one notification (within 3 seconds)
notifySeaportError(new NetworkError('Connection failed'));
notifySeaportError(new NetworkError('Connection failed')); // Throttled
notifySeaportError(new NetworkError('Connection failed')); // Throttled
```

### Custom Notifications

```typescript
import { notifySeaportSuccess } from '@/lib/seaport-notification-service';

notifySeaportSuccess({
  operation: 'Custom Operation',
  txHash: '0xabc...def',
  details: 'Additional details about the operation.',
  duration: 5000,
});
```

### Error Context

```typescript
import { notifySeaportError } from '@/lib/seaport-notification-service';

try {
  await operation();
} catch (error) {
  notifySeaportError(error, {
    operation: 'Create Listing',
    tokenId: '123',
    price: '100',
    userAddress: '0x1234...5678',
  });
}
```

## Snowtrace Links

All transaction notifications automatically include links to the appropriate Snowtrace explorer:

- **Testnet (Fuji)**: `https://testnet.snowtrace.io/tx/{txHash}`
- **Mainnet**: `https://snowtrace.io/tx/{txHash}`

The service automatically detects the network based on environment variables:
- `NEXT_PUBLIC_NETWORK=fuji` → Testnet
- `NEXT_PUBLIC_CHAIN_ID=43113` → Testnet
- Otherwise → Mainnet

## Event Listeners

The notification service can respond to custom events:

### Wallet Connection Event

```typescript
// Trigger from anywhere in the app
window.dispatchEvent(new CustomEvent('open-wallet-modal'));
```

### Approval Request Event

```typescript
// Trigger approval flow
window.dispatchEvent(new CustomEvent('request-approval', {
  detail: { 
    tokenType: 'NFT', 
    address: '0x1234...5678' 
  }
}));
```

## Testing

See `seaport-notification-service.example.tsx` for comprehensive usage examples.

## API Reference

### Error Notifications

- `notifySeaportError(error, context?)` - Generic error notification
- `notifyWalletError(error)` - Wallet connection error
- `notifyInsufficientBalance(error)` - Insufficient balance error
- `notifyTradingWindowError(error)` - Trading window expired error
- `notifyApprovalRequired(error)` - Approval required error
- `notifyNetworkError(error, retryFn?)` - Network error with optional retry

### Success Notifications

- `notifySeaportSuccess(options)` - Generic success notification
- `notifyListingCreated(tokenId, price, token, txHash)` - Listing created
- `notifyOfferCreated(tokenId, amount, token, txHash)` - Offer created
- `notifyTradeExecuted(tokenId, price, token, txHash)` - Trade executed
- `notifyOrderCancelled(orderType, txHash)` - Order cancelled
- `notifyApprovalGranted(tokenType, txHash)` - Approval granted

### Transaction Notifications

- `notifyTransactionPending(operation, txHash?)` - Transaction pending
- `notifyTransactionConfirmed(operation, txHash)` - Transaction confirmed

### Retry Notifications

- `notifyRetryAttempt(operation, attempt, maxAttempts)` - Retry attempt
- `notifyMaxRetriesExceeded(operation)` - Max retries exceeded

## Best Practices

1. **Always use `notifySeaportError`** for error handling - it automatically parses and displays the appropriate notification
2. **Use specific notification functions** for success cases - they provide better context
3. **Include transaction hashes** whenever available - users appreciate transparency
4. **Use `handleSeaportOperation`** for operations that might fail - it handles retries and notifications automatically
5. **Provide retry functions** for network errors - improves user experience
6. **Don't over-notify** - the service throttles automatically, but be mindful of notification frequency

## Troubleshooting

### Notifications not showing

1. Check that toast component is mounted in your layout
2. Verify `use-toast` hook is properly configured
3. Check browser console for errors

### Wrong Snowtrace link

1. Verify `NEXT_PUBLIC_NETWORK` environment variable
2. Check `NEXT_PUBLIC_CHAIN_ID` is set correctly
3. Ensure transaction hash is valid

### Throttling too aggressive

```typescript
import { seaportNotificationService } from '@/lib/seaport-notification-service';

// Clear throttle for testing
seaportNotificationService.clearThrottle();
```

## Related Files

- `frontend/lib/seaport-errors.ts` - Error classes and parsing
- `frontend/lib/seaport-notification-service.ts` - Notification service
- `frontend/lib/seaport-notification-service.example.tsx` - Usage examples
- `frontend/hooks/use-toast.ts` - Toast notification hook
- `frontend/lib/error-logger.ts` - Error logging infrastructure
