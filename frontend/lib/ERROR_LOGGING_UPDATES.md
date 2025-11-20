# Error Logging Updates - Task 11

## Overview

Updated error logging throughout the codebase to ensure all RPC errors include operation name, block range, and details as required by Requirement 4.1.

## Changes Made

### 1. Enhanced Error Logger (`frontend/lib/error-logger.ts`)

#### Added RPC-Specific Error Logging
- **New Method**: `logRpcError()` - Specialized method for logging RPC errors with structured context
- **Enhanced ErrorContext Interface**: Added `blockRange`, `errorType`, and `errorMessage` fields
- **Convenience Function**: Added `logRpcError()` export for easy use throughout codebase

#### Key Features
```typescript
logRpcError(
  error: Error | string,
  operation: string,
  blockRange?: { from: number | string; to: number | string },
  additionalContext?: ErrorContext
)
```

This method automatically:
- Captures operation name
- Includes block range information
- Adds error type and message
- Flags errors as RPC operations for filtering
- Applies all existing sanitization and production logging

### 2. Updated Marketplace Service (`frontend/lib/marketplace-service.ts`)

#### Structured RPC Error Logging in `getTradeHistory()`
- Replaced generic `logError()` calls with `logRpcError()` for all RPC operations
- All chunk query errors now include:
  - Operation name: `'getTradeHistory-chunk'`
  - Block range: `{ from: chunk.from, to: chunk.to }`
  - Context: tokenId, chunkNumber, totalChunks, currentMaxBlocks, errorType
  - Action taken: adaptive retry, continuing with remaining chunks, etc.

#### Error Categories Now Logged with Full Context
1. **"Too many blocks" errors**: Includes new chunk size and adaptive retry flag
2. **"Filter not found" errors**: Includes recommendation to use polling
3. **General RPC errors**: Includes all context for debugging

### 3. Updated Error Handler (`frontend/lib/utils/error-handler.ts`)

#### Enhanced `handleWithRetry()` Method
- Detects if `blockRange` is present in context
- Automatically uses `logRpcError()` for operations with block ranges
- Falls back to standard `logError()` for non-RPC operations
- All retry attempts now include full structured context

#### Improved Error Context
- Operation name always included
- Block range included when available
- Retry attempt number tracked
- Retryable status logged

### 4. Updated Polling Event Listener (`frontend/lib/utils/polling-event-listener.ts`)

#### Structured Logging in `pollForEvents()`
- All polling errors now use `logRpcError()` with block range
- Context includes:
  - Operation: `'pollForEvents'`
  - Block range: `{ from: fromBlock, to: actualToBlock }`
  - Subscription ID, event name, address
  - Error count and retry status

### 5. Updated Seaport Event Listener (`frontend/lib/seaport-event-listener.ts`)

- Added `logRpcError` import for future RPC error logging
- Ready for structured logging when RPC operations are added

### 6. Updated Seaport Service (`frontend/lib/seaport-service.ts`)

#### Replaced Console Logging with Structured Logging
Replaced all `console.error()` and `console.warn()` calls with proper error logging:

1. **Initialization errors**: Now use `logError()` with operation context
2. **API fetch errors**: Use `logWarning()` with operation and error message
3. **Order validation errors**: Include order hash in context
4. **Approval check errors**: Include token ID/address in context
5. **Status check errors**: Include order hash in context

#### Operations Updated
- `initialize()`
- `getListing()`
- `getOffers()`
- `validateOrder()`
- `isOrderActive()`
- `getOrderStatus()`
- `getOrder()`
- `checkNFTApprovals()`
- `checkTokenApprovals()`
- `getPaginatedOffers()`
- `getPaginatedTradeHistory()`
- `getBatchOrderStatus()`

## Benefits

### 1. Structured Error Data
All RPC errors now include:
- ✅ Operation name (e.g., 'getTradeHistory-chunk', 'pollForEvents')
- ✅ Block range (from and to blocks)
- ✅ Error type and message
- ✅ Additional context (tokenId, chunkNumber, etc.)

### 2. Better Debugging
- Errors are now searchable by operation name
- Block ranges make it easy to identify problematic queries
- Context helps reproduce issues

### 3. Production Monitoring
- Structured logs can be sent to monitoring services (Sentry, LogRocket)
- Errors are automatically sanitized in production
- Analytics endpoints receive consistent data format

### 4. Consistent Logging
- All RPC operations use the same logging pattern
- No more mixed console.log/console.error/logError calls
- Easier to maintain and extend

## Requirement Compliance

✅ **Requirement 4.1**: All RPC errors include operation name, block range, and details
- Operation name: Always included via `operation` parameter
- Block range: Included via `blockRange` parameter when available
- Details: Included via `additionalContext` parameter

## Testing

All files pass TypeScript diagnostics:
- ✅ `frontend/lib/error-logger.ts`
- ✅ `frontend/lib/marketplace-service.ts`
- ✅ `frontend/lib/utils/error-handler.ts`
- ✅ `frontend/lib/utils/polling-event-listener.ts`
- ✅ `frontend/lib/seaport-event-listener.ts`
- ✅ `frontend/lib/seaport-service.ts`

## Usage Examples

### Example 1: Logging RPC Error with Block Range
```typescript
try {
  const events = await contract.queryFilter(filter, fromBlock, toBlock);
} catch (error) {
  logRpcError(
    error,
    'queryEvents',
    { from: fromBlock, to: toBlock },
    { tokenId, operation: 'getTradeHistory' }
  );
}
```

### Example 2: Error Handler with Block Range
```typescript
const result = await errorHandler.handleWithRetry(
  async () => await fetchEvents(1000, 3000),
  'fetchEvents',
  { 
    blockRange: { from: 1000, to: 3000 },
    tokenId: '123'
  }
);
// Automatically uses logRpcError() because blockRange is present
```

### Example 3: Polling Error
```typescript
// In PollingEventListener.pollForEvents()
catch (error: any) {
  logRpcError(
    error,
    'pollForEvents',
    { from: fromBlock, to: actualToBlock },
    {
      subscriptionId,
      eventName: subscription.eventName,
      errorCount: subscription.errorCount
    }
  );
}
```

## Migration Notes

### For Future Development
When adding new RPC operations:
1. Use `logRpcError()` instead of `logError()` for blockchain queries
2. Always include the block range if querying specific blocks
3. Include operation name that describes what's being done
4. Add relevant context (tokenId, address, etc.)

### Backward Compatibility
- All existing `logError()` calls still work
- `logRpcError()` is an enhancement, not a replacement
- No breaking changes to existing code
