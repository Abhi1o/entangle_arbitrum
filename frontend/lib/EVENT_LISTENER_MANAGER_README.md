# Event Listener Manager

## Overview

The Event Listener Manager is a core component of the WebSocket event listening system for the Entangle marketplace. It manages event subscriptions and ensures they persist across WebSocket reconnections.

## Features

- **Subscription Management**: Register and unregister event listeners with unique IDs
- **State Tracking**: Monitor subscription status, event counts, and activity
- **Reconnection Persistence**: Automatically re-subscribe all listeners after WebSocket reconnection
- **Error Handling**: Gracefully handle subscription errors and track inactive subscriptions
- **Memory Efficient**: Clean up resources properly to prevent memory leaks

## Architecture

The Event Listener Manager consists of three main interfaces:

1. **EventSubscription**: Defines the structure of an event subscription
2. **SubscriptionState**: Tracks the state and metrics of each subscription
3. **EventListenerManager**: Provides methods for managing subscriptions

## Usage

### Basic Usage

```typescript
import { EventListenerManagerImpl } from '@/lib/event-listener-manager';

// Create manager instance
const manager = new EventListenerManagerImpl();

// Register an event listener
const subscriptionId = manager.register({
  eventName: 'ListingCreated',
  tokenId: '123',
  handler: (data) => {
    console.log('Listing created:', data);
  },
});

// Get all active subscriptions
const subscriptions = manager.getActiveSubscriptions();

// Unregister a specific listener
manager.unregister(subscriptionId);

// Clear all subscriptions
manager.clearAll();
```

### Reconnection Handling

```typescript
import { createPublicClient, http } from 'viem';
import NFT_MARKETPLACE_ABI from '@/contracts/contracts/NFTMarketplace.abi.json';

// After WebSocket reconnection, re-subscribe all listeners
const publicClient = createPublicClient({
  chain: avalancheFuji,
  transport: http('https://api.avax-test.network/ext/bc/C/rpc'),
});

await manager.resubscribeAll(
  publicClient,
  '0x...' as Address, // Marketplace contract address
  NFT_MARKETPLACE_ABI as readonly unknown[]
);
```

### Monitoring Subscription State

```typescript
// Get subscription states for monitoring
const states = manager.getSubscriptionStates();

states.forEach((state) => {
  console.log(`Subscription ${state.id}:`);
  console.log(`  Event: ${state.eventName}`);
  console.log(`  Active: ${state.isActive}`);
  console.log(`  Events received: ${state.eventCount}`);
  console.log(`  Last event: ${state.lastEventAt ? new Date(state.lastEventAt) : 'Never'}`);
});
```

## API Reference

### EventSubscription Interface

```typescript
interface EventSubscription {
  eventName: string;           // Name of the contract event
  tokenId?: string;            // Optional token ID filter
  handler: (data: any) => void; // Event handler function
  unsubscribe?: () => void;    // Unsubscribe function (set by manager)
}
```

### SubscriptionState Interface

```typescript
interface SubscriptionState {
  id: string;              // Unique subscription ID
  eventName: string;       // Event name
  tokenId?: string;        // Token ID filter (if any)
  createdAt: number;       // Timestamp when subscription was created
  lastEventAt: number | null; // Timestamp of last received event
  eventCount: number;      // Total number of events received
  isActive: boolean;       // Whether subscription is currently active
}
```

### EventListenerManager Methods

#### `register(subscription: EventSubscription): string`

Registers a new event listener and returns a unique subscription ID.

**Parameters:**
- `subscription`: Event subscription configuration

**Returns:**
- Unique subscription ID (format: `sub_N`)

**Example:**
```typescript
const id = manager.register({
  eventName: 'ListingCreated',
  handler: (data) => console.log(data),
});
```

#### `unregister(subscriptionId: string): void`

Unregisters an event listener by its ID.

**Parameters:**
- `subscriptionId`: ID of the subscription to remove

**Example:**
```typescript
manager.unregister('sub_1');
```

#### `resubscribeAll(publicClient, marketplaceAddress, abi): Promise<void>`

Re-subscribes all active listeners after a reconnection.

**Parameters:**
- `publicClient`: Viem PublicClient instance
- `marketplaceAddress`: Marketplace contract address
- `abi`: Contract ABI

**Returns:**
- Promise that resolves when all re-subscriptions complete

**Example:**
```typescript
await manager.resubscribeAll(
  publicClient,
  marketplaceAddress,
  NFT_MARKETPLACE_ABI
);
```

#### `getActiveSubscriptions(): EventSubscription[]`

Returns all active event subscriptions.

**Returns:**
- Array of active subscriptions

**Example:**
```typescript
const subscriptions = manager.getActiveSubscriptions();
console.log(`Active subscriptions: ${subscriptions.length}`);
```

#### `getSubscriptionStates(): SubscriptionState[]`

Returns subscription states for monitoring.

**Returns:**
- Array of subscription states

**Example:**
```typescript
const states = manager.getSubscriptionStates();
states.forEach(state => {
  console.log(`${state.eventName}: ${state.eventCount} events`);
});
```

#### `clearAll(): void`

Clears all subscriptions and unsubscribes all listeners.

**Example:**
```typescript
manager.clearAll();
```

## Integration with MarketplaceService

The Event Listener Manager is designed to integrate with the MarketplaceService:

```typescript
class MarketplaceService {
  private eventListenerManager: EventListenerManager;

  constructor() {
    this.eventListenerManager = new EventListenerManagerImpl();
  }

  setupEventListeners(handlers: MarketplaceEventHandler, tokenId?: string): void {
    // Register listeners with the manager
    if (handlers.onListingCreated) {
      const id = this.eventListenerManager.register({
        eventName: 'ListingCreated',
        tokenId,
        handler: handlers.onListingCreated,
      });
    }
    // ... register other handlers
  }

  async handleReconnection(): Promise<void> {
    // Re-subscribe all listeners after reconnection
    await this.eventListenerManager.resubscribeAll(
      this.publicClient,
      this.marketplaceAddress,
      NFT_MARKETPLACE_ABI
    );
  }
}
```

## Requirements Satisfied

This implementation satisfies the following requirements from the specification:

### Requirement 7.1
✅ THE System SHALL store active event listener configurations in memory

### Requirement 7.2
✅ WHEN WebSocket reconnects, THE System SHALL automatically re-subscribe to all stored event listeners

### Requirement 7.3
✅ THE System SHALL preserve event handler callbacks across reconnections

### Requirement 7.4
✅ THE System SHALL prevent duplicate event subscriptions during reconnection

### Requirement 7.5
✅ WHEN event listener is removed, THE System SHALL remove it from stored configurations

## Testing

### Manual Verification

Run the verification script to test core functionality:

```bash
npx tsx frontend/lib/__tests__/verify-event-listener-manager.ts
```

### Unit Tests

Unit tests are available in `frontend/lib/__tests__/event-listener-manager.test.ts`. These tests verify:

- Subscription registration
- Unique ID generation
- Subscription state tracking
- Unregister functionality
- Clear all functionality
- Subscription preservation

## Error Handling

The Event Listener Manager handles errors gracefully:

1. **Unsubscribe Errors**: Caught and logged, don't prevent cleanup
2. **Re-subscription Errors**: Tracked per subscription, marked as inactive
3. **Handler Errors**: Caught and logged, don't affect other subscriptions

## Performance Considerations

- **Memory Efficient**: Uses Map for O(1) lookups
- **No Memory Leaks**: Properly cleans up all subscriptions
- **Batch Operations**: Re-subscribes all listeners in parallel
- **State Tracking**: Minimal overhead for monitoring

## Future Enhancements

Potential improvements for future versions:

1. **Subscription Limits**: Enforce maximum number of subscriptions (Requirement 8.5)
2. **Subscription Priorities**: Allow prioritization of critical subscriptions
3. **Retry Logic**: Add retry mechanism for failed re-subscriptions
4. **Metrics Export**: Export subscription metrics for monitoring dashboards
5. **Subscription Filters**: Advanced filtering options for events

## Related Components

- **ConnectionManager**: Manages WebSocket connection lifecycle
- **TransportManager**: Handles transport selection (WebSocket/HTTP)
- **MarketplaceService**: Main service that uses the Event Listener Manager
- **HTTPFallbackManager**: Handles HTTP polling when WebSocket is unavailable

## License

Part of the Entangle marketplace system.
