# HTTP Fallback Manager

## Overview

The HTTP Fallback Manager handles HTTP polling with filter recreation when WebSocket connections are unavailable. It provides automatic filter expiration detection, recreation, and periodic WebSocket restoration attempts.

## Features

- **Filter Management**: Tracks and recreates expired event filters
- **Filter Expiration Handling**: Automatically detects and handles expired filters (typically after ~5 minutes)
- **WebSocket Restoration**: Periodically attempts to restore WebSocket connections
- **Metrics Tracking**: Monitors filter recreation and restoration attempts
- **Automatic Cleanup**: Properly cleans up resources when no longer needed

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│              HTTP Fallback Manager                          │
│                                                             │
│  ┌─────────────────────┐    ┌──────────────────────┐      │
│  │  Filter Management  │    │  WebSocket Restore   │      │
│  │                     │    │                      │      │
│  │  • Track filters    │    │  • Periodic attempts │      │
│  │  • Handle expiry    │    │  • Success detection │      │
│  │  • Recreate filters │    │  • Auto-stop on OK   │      │
│  └─────────────────────┘    └──────────────────────┘      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Usage

### Basic Setup

```typescript
import { createHTTPFallbackManager } from '@/lib/http-fallback-manager';
import { createPublicClient, http } from 'viem';

// Create manager
const fallbackManager = createHTTPFallbackManager();

// Create public client for HTTP polling
const publicClient = createPublicClient({
  chain: avalancheFuji,
  transport: http('https://api.avax-test.network/ext/bc/C/rpc'),
});

// Initialize fallback mode
fallbackManager.initialize(publicClient);
```

### Filter Expiration Handling

```typescript
// Handle filter expiration for an event
try {
  await fallbackManager.handleFilterExpiration('ListingCreated');
  console.log('Filter recreated successfully');
} catch (error) {
  console.error('Failed to recreate filter:', error);
}

// Check filter state
const state = fallbackManager.getFilterState('ListingCreated');
console.log('Recreation count:', state?.recreationCount);
console.log('Last recreated:', new Date(state?.lastRecreated || 0));
```

### WebSocket Restoration

```typescript
// Define restoration callback
const restoreWebSocket = async (): Promise<boolean> => {
  try {
    // Attempt to restore WebSocket connection
    const restored = await transportManager.restoreWebSocket();
    
    if (restored) {
      // Re-subscribe all events
      await eventListenerManager.resubscribeAll(
        newPublicClient,
        marketplaceAddress,
        abi
      );
    }
    
    return restored;
  } catch (error) {
    console.error('Restoration failed:', error);
    return false;
  }
};

// Start periodic restoration attempts (every 60 seconds)
fallbackManager.startRestorationAttempts(restoreWebSocket, 60000);

// Or manually attempt restoration
const restored = await fallbackManager.attemptWebSocketRestore(restoreWebSocket);
if (restored) {
  console.log('WebSocket restored!');
}

// Stop restoration attempts
fallbackManager.stopRestorationAttempts();
```

### Monitoring

```typescript
// Get all filter states
const allStates = fallbackManager.getAllFilterStates();
allStates.forEach(({ eventName, state }) => {
  console.log(`${eventName}: ${state.recreationCount} recreations`);
});

// Get restoration metrics
const metrics = fallbackManager.getRestorationMetrics();
console.log('Restoration attempts:', metrics.attempts);
console.log('Last attempt:', new Date(metrics.lastAttempt));
console.log('Active:', metrics.isActive);

// Check if filter needs recreation
if (fallbackManager.shouldRecreateFilter('ListingCreated')) {
  await fallbackManager.handleFilterExpiration('ListingCreated');
}
```

### Cleanup

```typescript
// Clean up when done
fallbackManager.cleanup();
```

## Integration with MarketplaceService

The HTTP Fallback Manager is designed to integrate with the MarketplaceService:

```typescript
class MarketplaceService {
  private fallbackManager: HTTPFallbackManager;
  
  async initialize() {
    // ... other initialization
    
    // Create fallback manager
    this.fallbackManager = createHTTPFallbackManager();
    
    // Set up connection event handlers
    connectionManager.onError(async (error) => {
      if (error.code === WebSocketErrorCode.MAX_RETRIES_EXCEEDED) {
        // Activate HTTP fallback
        await transportManager.fallbackToHTTP();
        
        // Initialize fallback manager
        this.fallbackManager.initialize(this.publicClient);
        
        // Start restoration attempts
        this.fallbackManager.startRestorationAttempts(
          async () => {
            const restored = await transportManager.restoreWebSocket();
            if (restored) {
              // Re-subscribe events
              await eventListenerManager.resubscribeAll(
                this.publicClient,
                this.marketplaceAddress,
                NFT_MARKETPLACE_ABI
              );
            }
            return restored;
          },
          60000 // Check every 60 seconds
        );
      }
    });
  }
  
  // Handle filter expiration in event listeners
  private async setupEventListeners() {
    try {
      // Set up event listeners
      this.publicClient.watchContractEvent({
        // ... event config
        onError: async (error) => {
          if (error.message.includes('filter not found')) {
            // Filter expired, recreate it
            await this.fallbackManager.handleFilterExpiration(eventName);
          }
        }
      });
    } catch (error) {
      console.error('Event listener error:', error);
    }
  }
}
```

## API Reference

### Interfaces

#### `FilterState`
```typescript
interface FilterState {
  filterId: string | null;        // Current filter ID
  lastRecreated: number;          // Timestamp of last recreation
  recreationCount: number;        // Number of times filter was recreated
}
```

#### `HTTPFallbackManager`
```typescript
interface HTTPFallbackManager {
  initialize(publicClient: PublicClient): void;
  handleFilterExpiration(eventName: string): Promise<void>;
  recreateFilter(eventName: string): Promise<string>;
  startRestorationAttempts(callback: WebSocketRestoreCallback, intervalMs?: number): void;
  stopRestorationAttempts(): void;
  attemptWebSocketRestore(callback: WebSocketRestoreCallback): Promise<boolean>;
  cleanup(): void;
}
```

### Methods

#### `initialize(publicClient: PublicClient)`
Initializes the HTTP fallback mode with a public client for HTTP polling.

#### `handleFilterExpiration(eventName: string)`
Handles filter expiration by recreating the filter and updating state.

#### `recreateFilter(eventName: string)`
Creates a new filter for the specified event and returns the filter ID.

#### `startRestorationAttempts(callback, intervalMs?)`
Starts periodic WebSocket restoration attempts. Default interval is 60 seconds.

#### `stopRestorationAttempts()`
Stops periodic WebSocket restoration attempts.

#### `attemptWebSocketRestore(callback)`
Manually attempts to restore WebSocket connection using the provided callback.

#### `cleanup()`
Cleans up all filters, stops restoration attempts, and resets state.

## Requirements Satisfied

- ✅ **Requirement 4.2**: HTTP fallback with filter recreation
- ✅ **Requirement 4.3**: Filter expiration detection and handling
- ✅ **Requirement 4.4**: Filter recreation count tracking
- ✅ **Requirement 4.5**: Periodic WebSocket restoration attempts

## Best Practices

1. **Always initialize before use**: Call `initialize()` with a public client before using other methods
2. **Handle errors gracefully**: Wrap filter operations in try-catch blocks
3. **Clean up properly**: Call `cleanup()` when the manager is no longer needed
4. **Monitor metrics**: Use `getRestorationMetrics()` to track restoration attempts
5. **Proactive recreation**: Use `shouldRecreateFilter()` to recreate filters before they expire

## Troubleshooting

### Filter recreation fails
- Ensure the public client is initialized
- Check network connectivity
- Verify the event name is correct

### WebSocket restoration not working
- Verify the restoration callback is correct
- Check if WebSocket URL is configured
- Ensure the callback re-subscribes events after restoration

### Memory leaks
- Always call `cleanup()` when done
- Stop restoration attempts when switching back to WebSocket
- Clear filters periodically if not needed

## Testing

Run the verification script to test the implementation:

```bash
npx tsx lib/__tests__/verify-http-fallback-manager.ts
```

Run the test suite:

```bash
npm test -- http-fallback-manager.test.ts --run
```

## Related Components

- **TransportManager**: Manages transport selection and switching
- **ConnectionManager**: Handles WebSocket connection lifecycle
- **EventListenerManager**: Manages event subscriptions
- **MarketplaceService**: Main service that integrates all components
