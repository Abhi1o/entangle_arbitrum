# Marketplace Real-Time Updates

## Overview

The marketplace now supports real-time updates when other users perform trading actions. This ensures that all users see the latest marketplace state without needing to manually refresh the page.

## How It Works

### 1. Event Listening Architecture

The marketplace service uses Viem's `watchContractEvent` to listen for blockchain events in real-time:

```typescript
// MarketplaceService sets up event listeners
service.setupEventListeners({
  onListingCreated: (listing) => {
    // Handle new listing
  },
  onOfferCreated: (offer) => {
    // Handle new offer
  },
  onTradeExecuted: (trade) => {
    // Handle completed trade
  },
  onListingCancelled: (listingId) => {
    // Handle cancelled listing
  },
  onOfferCancelled: (offerId) => {
    // Handle cancelled offer
  }
}, tokenId);
```

### 2. Supported Events

The following blockchain events are monitored:

#### ListingCreated
- **Triggered when**: A user lists an NFT for sale
- **Data provided**: listingId, tokenId, seller, price, expiresAt
- **UI update**: New listing appears immediately

#### OfferCreated
- **Triggered when**: A user makes an offer on an NFT
- **Data provided**: offerId, tokenId, buyer, amount, expiresAt
- **UI update**: New offer appears in offers table

#### TradeExecuted
- **Triggered when**: A trade is completed (buy now or accept offer)
- **Data provided**: tokenId, seller, buyer, price, timestamp
- **UI update**: Trade history updated, listing/offers cleared

#### ListingCancelled
- **Triggered when**: A seller cancels their listing
- **Data provided**: tokenId, listingId, seller
- **UI update**: Listing removed from display

#### OfferCancelled
- **Triggered when**: A buyer cancels their offer
- **Data provided**: tokenId, offerId, buyer
- **UI update**: Offer removed from offers table

### 3. Integration with React Hook

The `useMarketplaceData` hook automatically sets up event listeners:

```typescript
const {
  listing,
  offers,
  tradeHistory,
  // ... other data
} = useMarketplaceData({
  tokenId,
  enableRealtime: true, // Enable real-time updates
  // ... other options
});
```

When an event is received:
1. Cache is cleared for affected data
2. Data is refetched from blockchain
3. UI updates automatically via React state

### 4. Performance Optimizations

#### Debouncing
- Updates are debounced by 2 seconds to prevent excessive re-renders
- Multiple rapid events are batched into a single update

#### Selective Listening
- Events are filtered by tokenId when provided
- Only relevant events trigger updates

#### Automatic Cleanup
- Event listeners are removed when component unmounts
- Prevents memory leaks and unnecessary network traffic

## Usage Examples

### Basic Usage (Automatic)

The MarketplaceSection component automatically enables real-time updates:

```tsx
<MarketplaceSection
  tokenId={tokenId}
  // ... other props
/>
```

No additional configuration needed!

### Manual Control

For custom implementations:

```typescript
import MarketplaceService from '@/lib/marketplace-service';

// Initialize service
const service = MarketplaceService.getInstance();
await service.initialize();

// Set up listeners
service.setupEventListeners({
  onListingCreated: (listing) => {
    console.log('New listing:', listing);
    // Update your UI
  },
  onTradeExecuted: (trade) => {
    console.log('Trade completed:', trade);
    // Update your UI
  }
}, tokenId);

// Clean up when done
service.removeEventListeners();
```

### Disabling Real-Time Updates

If you want to disable real-time updates:

```typescript
const data = useMarketplaceData({
  tokenId,
  enableRealtime: false, // Disable real-time updates
  autoRefresh: true,     // Use polling instead
  refreshInterval: 30000 // Refresh every 30 seconds
});
```

## Testing Real-Time Updates

### Manual Testing

1. Open the event page in two different browsers/wallets
2. In Browser A: Create a listing or make an offer
3. In Browser B: Observe the update appear automatically
4. Verify the update happens within 2-3 seconds

### Automated Testing

Run the verification script:

```bash
cd frontend
npx ts-node __tests__/marketplace-realtime-verification.ts
```

### What to Expect

When another user performs an action:
- ✅ New listings appear immediately
- ✅ New offers appear in the offers table
- ✅ Completed trades update the history
- ✅ Cancelled listings/offers are removed
- ✅ No page refresh required

## Troubleshooting

### Events Not Appearing

**Problem**: Real-time updates not working

**Solutions**:
1. Check browser console for errors
2. Verify `enableRealtime: true` in hook options
3. Ensure marketplace service is initialized
4. Check network connection to RPC endpoint

### Delayed Updates

**Problem**: Updates take too long to appear

**Possible causes**:
1. Network latency to RPC endpoint
2. Blockchain confirmation time
3. Debounce delay (intentional, 2 seconds)

**Solutions**:
1. Use a faster RPC endpoint
2. Reduce debounce delay (not recommended)
3. This is normal behavior for blockchain events

### Multiple Updates

**Problem**: Same event triggers multiple updates

**Solution**: This is prevented by debouncing. If it still occurs:
1. Check for duplicate event listeners
2. Ensure cleanup is called properly
3. Verify component isn't mounting multiple times

## Technical Details

### Event Filtering

Events are filtered by tokenId when provided:

```typescript
// Listen only for events related to specific token
watchContractEvent({
  args: { tokenId: BigInt(tokenId) }
});
```

### Error Handling

Event listeners include error handling:

```typescript
onError: (error) => {
  console.error('Event listener error:', error);
  // Listener continues running despite errors
}
```

### Memory Management

Listeners are automatically cleaned up:
- On component unmount
- When new listeners are set up
- When service is reset

## Requirements Satisfied

This implementation satisfies the following requirements:

- **Requirement 8.5**: Real-time marketplace data updates
- **Requirement 12.4**: Event-driven UI updates
- **Task 6.2**: Real-time data updates implementation

## Future Enhancements

Potential improvements for future versions:

1. **WebSocket Support**: Use WebSocket for even faster updates
2. **Optimistic Updates**: Show changes immediately before blockchain confirmation
3. **Event History**: Store and replay missed events
4. **Notification System**: Alert users of important events
5. **Multi-Token Listening**: Monitor multiple NFTs simultaneously

## Related Files

- `frontend/lib/marketplace-service.ts` - Event listener implementation
- `frontend/hooks/use-marketplace-data.ts` - React hook integration
- `frontend/components/marketplace/MarketplaceSection.tsx` - UI component
- `frontend/__tests__/marketplace-realtime-verification.ts` - Verification script

## Support

For issues or questions about real-time updates:
1. Check browser console for errors
2. Review this documentation
3. Run the verification script
4. Check the marketplace service logs
