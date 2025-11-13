# MarketplaceService Documentation

## Overview

The `MarketplaceService` is a TypeScript service that handles all marketplace operations for trading meeting NFTs using creator tokens as the exclusive payment method. It provides a clean, type-safe API for listing NFTs, making offers, executing trades, and monitoring marketplace events.

## Features

- ✅ **Listing Management**: Create, cancel, and buy NFTs at fixed prices
- ✅ **Offer Management**: Make, cancel, and accept offers on NFTs
- ✅ **Trading Window Validation**: Automatic validation of time-restricted trading
- ✅ **Real-time Events**: Listen for marketplace events (listings, offers, trades)
- ✅ **Creator Token Integration**: Seamless integration with ERC20 creator tokens
- ✅ **Error Handling**: Comprehensive error handling with typed error codes
- ✅ **Singleton Pattern**: Single instance across the application

## Installation

The service is already included in the project. No additional installation required.

## Configuration

### Environment Variables

Add the following to your `.env.local` file:

```bash
# NFT Marketplace Contract Address
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0x...
```

### Network Configuration

The service uses the same network configuration as the MeetingAuction service:
- **Development**: Avalanche Fuji Testnet
- **Production**: Avalanche Mainnet

## Usage

### 1. Initialize the Service

```typescript
import MarketplaceService from '@/lib/marketplace-service';

const marketplaceService = MarketplaceService.getInstance();

// Initialize (call once on app startup)
await marketplaceService.initialize();
```

### 2. Create a Listing

```typescript
const tokenId = '1';
const price = '100'; // Price in creator tokens
const creatorToken = '0x...' as `0x${string}`;
const expiresAt = Math.floor(Date.now() / 1000) + 86400; // 24 hours

const receipt = await marketplaceService.createListing(
  tokenId,
  price,
  creatorToken,
  expiresAt
);
```

### 3. Make an Offer

```typescript
const tokenId = '1';
const amount = '50'; // Offer amount in creator tokens
const creatorToken = '0x...' as `0x${string}`;
const expiresAt = Math.floor(Date.now() / 1000) + 86400;

// Check balance first
const balance = await marketplaceService.checkCreatorTokenBalance(
  userAddress,
  creatorToken
);

if (parseFloat(balance) >= parseFloat(amount)) {
  const receipt = await marketplaceService.makeOffer(
    tokenId,
    amount,
    creatorToken,
    expiresAt
  );
}
```

### 4. Buy Now

```typescript
const listingId = '1';
const receipt = await marketplaceService.buyNow(listingId);
```

### 5. Accept an Offer

```typescript
const tokenId = '1';
const offerId = '1';
const receipt = await marketplaceService.acceptOffer(tokenId, offerId);
```

### 6. Query Marketplace Data

```typescript
// Get listing
const listing = await marketplaceService.getListing(tokenId);

// Get offers (sorted by amount descending)
const offers = await marketplaceService.getOffers(tokenId);

// Get trade history
const history = await marketplaceService.getTradeHistory(tokenId);

// Get trading window
const window = await marketplaceService.getTradingWindow(
  auctionEndTime,
  meetingStartTime
);
```

### 7. Listen for Events

```typescript
marketplaceService.setupEventListeners({
  onListingCreated: (listing) => {
    console.log('New listing:', listing);
  },
  onOfferCreated: (offer) => {
    console.log('New offer:', offer);
  },
  onTradeExecuted: (trade) => {
    console.log('Trade executed:', trade);
  },
  onListingCancelled: (listingId) => {
    console.log('Listing cancelled:', listingId);
  },
  onOfferCancelled: (offerId) => {
    console.log('Offer cancelled:', offerId);
  }
}, tokenId); // Optional: filter by tokenId

// Cleanup when done
marketplaceService.removeEventListeners();
```

## API Reference

### Core Methods

#### `initialize(): Promise<boolean>`
Initialize the marketplace service. Must be called before using other methods.

#### `isInitialized(): boolean`
Check if the service is initialized.

### Listing Methods

#### `createListing(tokenId, price, creatorToken, expiresAt): Promise<TransactionReceipt>`
Create a new listing for an NFT.

**Parameters:**
- `tokenId` (string): The NFT token ID
- `price` (string): Price in creator tokens (human-readable format)
- `creatorToken` (Address): Creator token contract address
- `expiresAt` (number): Unix timestamp when listing expires

**Returns:** Transaction receipt

#### `cancelListing(listingId): Promise<TransactionReceipt>`
Cancel an existing listing.

**Parameters:**
- `listingId` (string): The listing ID to cancel

**Returns:** Transaction receipt

#### `buyNow(listingId): Promise<TransactionReceipt>`
Buy an NFT instantly at the listing price.

**Parameters:**
- `listingId` (string): The listing ID to purchase

**Returns:** Transaction receipt

#### `getListing(tokenId): Promise<Listing | null>`
Get listing details for an NFT.

**Parameters:**
- `tokenId` (string): The NFT token ID

**Returns:** Listing object or null if no active listing

### Offer Methods

#### `makeOffer(tokenId, amount, creatorToken, expiresAt): Promise<TransactionReceipt>`
Make an offer on an NFT.

**Parameters:**
- `tokenId` (string): The NFT token ID
- `amount` (string): Offer amount in creator tokens
- `creatorToken` (Address): Creator token contract address
- `expiresAt` (number): Unix timestamp when offer expires

**Returns:** Transaction receipt

#### `cancelOffer(tokenId, offerId): Promise<TransactionReceipt>`
Cancel an existing offer.

**Parameters:**
- `tokenId` (string): The NFT token ID
- `offerId` (string): The offer ID to cancel

**Returns:** Transaction receipt

#### `acceptOffer(tokenId, offerId): Promise<TransactionReceipt>`
Accept an offer (NFT owner only).

**Parameters:**
- `tokenId` (string): The NFT token ID
- `offerId` (string): The offer ID to accept

**Returns:** Transaction receipt

#### `getOffers(tokenId): Promise<Offer[]>`
Get all active offers for an NFT, sorted by amount (descending).

**Parameters:**
- `tokenId` (string): The NFT token ID

**Returns:** Array of offer objects

### Query Methods

#### `getTradeHistory(tokenId): Promise<TradeHistory[]>`
Get trade history for an NFT.

**Parameters:**
- `tokenId` (string): The NFT token ID

**Returns:** Array of trade history objects

#### `getTradingWindow(auctionEndTime, meetingStartTime): Promise<TradingWindow>`
Get trading window information.

**Parameters:**
- `auctionEndTime` (number): Unix timestamp when auction ended
- `meetingStartTime` (number): Unix timestamp when meeting starts

**Returns:** Trading window object with expiration and status

#### `checkCreatorTokenBalance(userAddress, tokenAddress): Promise<string>`
Check user's creator token balance.

**Parameters:**
- `userAddress` (Address): User's wallet address
- `tokenAddress` (Address): Creator token contract address

**Returns:** Balance as string (human-readable format)

#### `approveCreatorTokens(tokenAddress, amount): Promise<TransactionReceipt>`
Approve creator tokens for marketplace spending.

**Parameters:**
- `tokenAddress` (Address): Creator token contract address
- `amount` (string): Amount to approve

**Returns:** Transaction receipt

### Event Methods

#### `setupEventListeners(handlers, tokenId?): void`
Set up event listeners for marketplace events.

**Parameters:**
- `handlers` (MarketplaceEventHandler): Object with event handler functions
- `tokenId` (string, optional): Filter events by token ID

#### `removeEventListeners(): void`
Remove all event listeners.

## Type Definitions

### Listing
```typescript
interface Listing {
  listingId: string;
  tokenId: string;
  seller: Address;
  creatorToken: Address;
  price: string;
  expiresAt: number;
  active: boolean;
}
```

### Offer
```typescript
interface Offer {
  offerId: string;
  tokenId: string;
  buyer: Address;
  creatorToken: Address;
  amount: string;
  expiresAt: number;
  active: boolean;
  timestamp?: number;
}
```

### TradeHistory
```typescript
interface TradeHistory {
  tokenId: string;
  seller: Address;
  buyer: Address;
  price: string;
  timestamp: number;
  transactionHash?: string;
}
```

### TradingWindow
```typescript
interface TradingWindow {
  expiresAt: number;
  isActive: boolean;
  timeRemaining: number; // milliseconds
  reason: 'meeting_start' | '24h_limit' | 'expired';
}
```

## Error Handling

The service uses typed errors with specific error codes:

```typescript
enum MarketplaceErrorCode {
  TRADING_WINDOW_EXPIRED = 'TRADING_WINDOW_EXPIRED',
  INSUFFICIENT_BALANCE = 'INSUFFICIENT_BALANCE',
  NOT_NFT_OWNER = 'NOT_NFT_OWNER',
  LISTING_NOT_ACTIVE = 'LISTING_NOT_ACTIVE',
  OFFER_NOT_ACTIVE = 'OFFER_NOT_ACTIVE',
  TRANSACTION_FAILED = 'TRANSACTION_FAILED',
  USER_REJECTED = 'USER_REJECTED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  NOT_INITIALIZED = 'NOT_INITIALIZED',
  INVALID_PARAMETERS = 'INVALID_PARAMETERS'
}
```

### Error Handling Example

```typescript
try {
  await marketplaceService.createListing(...);
} catch (error) {
  if (error instanceof MarketplaceError) {
    switch (error.code) {
      case MarketplaceErrorCode.NOT_NFT_OWNER:
        toast.error('You do not own this NFT');
        break;
      case MarketplaceErrorCode.TRADING_WINDOW_EXPIRED:
        toast.error('Trading window has expired');
        break;
      case MarketplaceErrorCode.USER_REJECTED:
        toast.info('Transaction cancelled');
        break;
      default:
        toast.error('Failed to create listing');
    }
  }
}
```

## Best Practices

1. **Always initialize the service** before using it
2. **Check balances** before making offers or buying
3. **Validate trading window** before allowing trades
4. **Handle errors gracefully** with user-friendly messages
5. **Use event listeners** for real-time updates
6. **Clean up event listeners** when components unmount
7. **Approve tokens** before making offers or buying

## Examples

See `marketplace-service.example.tsx` for complete working examples.

## Requirements Mapping

This service implements the following requirements from the spec:

- **Listing Management**: Requirements 3.1, 3.2, 3.3, 3.4, 3.5
- **Offer Management**: Requirements 4.1, 4.2, 4.3, 4.4, 4.5
- **Trade Execution**: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4
- **Token Integration**: Requirements 7.1, 7.2, 7.3, 7.4, 13.1, 13.2
- **Real-time Updates**: Requirements 8.5, 12.4
- **Market Data**: Requirements 12.1, 12.2, 12.3

## Support

For issues or questions, please refer to:
- Design document: `.kiro/specs/opensea-nft-marketplace-integration/design.md`
- Requirements: `.kiro/specs/opensea-nft-marketplace-integration/requirements.md`
- Tasks: `.kiro/specs/opensea-nft-marketplace-integration/tasks.md`
