/**
 * Seaport Error Handling - Usage Examples
 * 
 * This file demonstrates how to use the Seaport error handling utilities.
 */

import {
  handleSeaportOperation,
  parseSeaportError,
  getUserErrorMessage,
  formatErrorForDisplay,
  isRetryableError,
  isRecoverableError,
  WalletNotConnectedError,
  InsufficientBalanceError,
  TradingWindowExpiredError,
  InvalidOrderParametersError,
  TransactionFailedError,
  ApprovalRequiredError,
  SeaportError,
} from './seaport-errors';

// ============================================================================
// EXAMPLE 1: Using handleSeaportOperation wrapper
// ============================================================================

async function createListingExample() {
  try {
    // The wrapper automatically handles retries for network errors
    const orderHash = await handleSeaportOperation(
      async () => {
        // Your operation here
        // This will be retried up to 3 times if it fails with a retryable error
        return await someSeaportOperation();
      },
      'createListing', // Operation name for logging
      { tokenId: '123', nftContract: '0x...' } // Optional context
    );

    console.log('Listing created:', orderHash);
  } catch (error) {
    // Error is already parsed and enhanced
    console.error('Failed to create listing:', getUserErrorMessage(error));
  }
}

// ============================================================================
// EXAMPLE 2: Throwing custom errors
// ============================================================================

async function validateAndCreateListing(price: string, balance: string) {
  // Check balance before creating listing
  if (parseFloat(price) > parseFloat(balance)) {
    throw new InsufficientBalanceError(
      price,
      balance,
      'creator tokens',
      { operation: 'createListing' }
    );
  }

  // Check trading window
  const tradingWindowEnd = new Date('2024-12-31');
  if (Date.now() > tradingWindowEnd.getTime()) {
    throw new TradingWindowExpiredError(
      '123',
      tradingWindowEnd,
      { operation: 'createListing' }
    );
  }

  // Proceed with listing creation...
}

// ============================================================================
// EXAMPLE 3: Parsing and displaying errors
// ============================================================================

async function handleUserAction() {
  try {
    await someSeaportOperation();
  } catch (error) {
    // Parse the error to get structured information
    const parsed = parseSeaportError(error, { operation: 'userAction' });

    console.log('Error type:', parsed.type);
    console.log('User message:', parsed.userMessage);
    console.log('Retryable:', parsed.retryable);
    console.log('Recoverable:', parsed.recoverable);

    // Display user-friendly message
    alert(getUserErrorMessage(error));

    // Or display with technical details (for support)
    console.error(formatErrorForDisplay(error, true));
  }
}

// ============================================================================
// EXAMPLE 4: Checking error properties
// ============================================================================

async function smartErrorHandling() {
  try {
    await someSeaportOperation();
  } catch (error) {
    // Check if error is retryable
    if (isRetryableError(error)) {
      console.log('This error can be retried');
      // Maybe show a "Retry" button to the user
    }

    // Check if error is recoverable
    if (isRecoverableError(error)) {
      console.log('User can take action to fix this');
      // Show specific instructions based on error type
    }

    // Check specific error types
    if (error instanceof InsufficientBalanceError) {
      console.log(`Need ${error.required} but have ${error.available}`);
      // Show "Get Tokens" button
    }

    if (error instanceof TradingWindowExpiredError) {
      console.log(`Trading window expired at ${error.expiredAt}`);
      // Hide marketplace UI
    }
  }
}

// ============================================================================
// EXAMPLE 5: Using SeaportError base class
// ============================================================================

function handleSeaportError(error: unknown) {
  if (error instanceof SeaportError) {
    // Access common properties
    console.log('Error code:', error.code);
    console.log('Recoverable:', error.recoverable);
    console.log('Retryable:', error.retryable);
    console.log('Context:', error.context);
    console.log('User message:', error.getUserMessage());

    // Handle based on error code
    switch (error.code) {
      case 'WALLET_NOT_CONNECTED':
        // Show wallet connection UI
        break;
      case 'INSUFFICIENT_BALANCE':
        // Show balance and "Get Tokens" button
        break;
      case 'TRADING_WINDOW_EXPIRED':
        // Hide marketplace UI
        break;
      case 'APPROVAL_REQUIRED':
        // Show approval UI
        break;
      default:
        // Generic error handling
        break;
    }
  }
}

// ============================================================================
// EXAMPLE 6: React component error handling
// ============================================================================

function MarketplaceComponent() {
  const [error, setError] = React.useState<string | null>(null);
  const [isRetrying, setIsRetrying] = React.useState(false);

  const handleCreateListing = async () => {
    try {
      setError(null);
      
      const orderHash = await handleSeaportOperation(
        async () => {
          // Create listing logic
          return await seaportService.createListing(params);
        },
        'createListing',
        { tokenId: params.tokenId }
      );

      // Success!
      console.log('Listing created:', orderHash);
      
    } catch (err) {
      // Display user-friendly error
      setError(getUserErrorMessage(err));

      // Check if we should show retry button
      if (isRetryableError(err)) {
        setIsRetrying(true);
      }
    }
  };

  return (
    <div>
      {error && (
        <div className="error-message">
          {error}
          {isRetrying && (
            <button onClick={handleCreateListing}>Retry</button>
          )}
        </div>
      )}
      <button onClick={handleCreateListing}>Create Listing</button>
    </div>
  );
}

// ============================================================================
// EXAMPLE 7: Custom retry logic
// ============================================================================

async function createListingWithCustomRetry() {
  const maxRetries = 5; // Custom retry count
  
  try {
    const orderHash = await handleSeaportOperation(
      async () => {
        return await seaportService.createListing(params);
      },
      'createListing',
      { tokenId: params.tokenId },
      maxRetries // Pass custom retry count
    );

    return orderHash;
  } catch (error) {
    // After all retries failed
    console.error('Failed after', maxRetries, 'attempts');
    throw error;
  }
}

// ============================================================================
// HELPER FUNCTIONS (for examples)
// ============================================================================

async function someSeaportOperation(): Promise<string> {
  // Placeholder for actual Seaport operation
  return '0x...orderHash';
}

const seaportService = {
  createListing: async (params: any) => '0x...orderHash',
};

const params = {
  tokenId: '123',
  nftContract: '0x...',
  price: '100',
  creatorToken: '0x...',
  auctionEndTime: Date.now() / 1000 + 86400,
  meetingStartTime: Date.now() / 1000 + 172800,
  sellerAddress: '0x...',
};

// Note: React import is just for example, not actually imported
const React = {
  useState: (initial: any) => [initial, (val: any) => {}],
};
