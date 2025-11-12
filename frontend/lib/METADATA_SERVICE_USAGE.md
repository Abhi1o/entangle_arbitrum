# MetadataService Usage Guide

## Overview

The `MetadataService` is a singleton service that centralizes user metadata fetching and caching, including Twitter profile data and wallet balance information.

## Features

- ✅ Singleton pattern for consistent state management
- ✅ Twitter metadata fetching with retry logic (3 retries with exponential backoff)
- ✅ Wallet balance fetching from Avalanche RPC with Routescan API fallback
- ✅ Intelligent caching with TTL management (30 min for Twitter, 30 sec for wallet)
- ✅ Cache validation and refresh methods
- ✅ Graceful degradation on API failures
- ✅ Development-only logging
- ✅ Custom event dispatching for UI updates

## Installation

The service is already created at `frontend/lib/metadata-service.ts` and can be imported:

```typescript
import { metadataService } from '@/lib/metadata-service';
// or
import MetadataService from '@/lib/metadata-service';
```

## API Reference

### Twitter Metadata Methods

#### `fetchTwitterMetadata(paraClient: any): Promise<TwitterUserData | null>`
Fetches Twitter profile data from Para linked accounts with automatic retry logic.

```typescript
const twitterData = await metadataService.fetchTwitterMetadata(paraClient);
if (twitterData) {
  console.log('Username:', twitterData.username);
  console.log('Followers:', twitterData.followersCount);
}
```

#### `getCachedTwitterData(): TwitterUserData | null`
Retrieves cached Twitter data from localStorage.

```typescript
const cachedTwitter = metadataService.getCachedTwitterData();
```

#### `setCachedTwitterData(twitterData: TwitterUserData, linkedAccountsData?: any): void`
Manually cache Twitter data.

```typescript
metadataService.setCachedTwitterData(twitterData);
```

#### `isTwitterCacheValid(): boolean`
Check if Twitter cache is still valid (< 30 minutes old).

```typescript
if (!metadataService.isTwitterCacheValid()) {
  await metadataService.fetchTwitterMetadata(paraClient);
}
```

### Wallet Balance Methods

#### `fetchWalletBalance(address: string): Promise<WalletData>`
Fetches wallet balance from Avalanche RPC with automatic caching.

```typescript
const walletData = await metadataService.fetchWalletBalance(walletAddress);
console.log('Balance:', walletData.balance, 'AVAX');
console.log('USD Value:', walletData.balanceUSD);
```

### Cache Management Methods

#### `isCacheValid(key: string, ttl?: number): boolean`
Check if a cache entry is valid.

```typescript
const isValid = metadataService.isCacheValid('para_user_metadata');
```

#### `clearCache(): void`
Clear all metadata cache (Twitter and wallet).

```typescript
metadataService.clearCache();
```

#### `refreshMetadata(paraClient: any, walletAddress?: string): Promise<void>`
Refresh all metadata (Twitter and wallet).

```typescript
await metadataService.refreshMetadata(paraClient, walletAddress);
```

## Integration Examples

### Example 1: Integrate with AuthManager

```typescript
// In auth-manager.ts
import { metadataService } from './metadata-service';

private async fetchUserMetadata(paraClient: any): Promise<void> {
  try {
    const twitterData = await metadataService.fetchTwitterMetadata(paraClient);
    
    if (twitterData) {
      this.updateState({ twitterData });
    }
  } catch (error) {
    console.error('Failed to fetch metadata:', error);
  }
}
```

### Example 2: Use in React Components

```typescript
// In a React component
import { metadataService } from '@/lib/metadata-service';
import { useEffect, useState } from 'react';

function UserProfile() {
  const [twitterData, setTwitterData] = useState(null);
  const [walletData, setWalletData] = useState(null);
  
  useEffect(() => {
    // Get cached data immediately
    const cached = metadataService.getCachedTwitterData();
    if (cached) {
      setTwitterData(cached);
    }
    
    // Fetch fresh data if cache is invalid
    if (!metadataService.isTwitterCacheValid()) {
      metadataService.fetchTwitterMetadata(paraClient).then(setTwitterData);
    }
    
    // Fetch wallet balance
    metadataService.fetchWalletBalance(address).then(setWalletData);
  }, []);
  
  return (
    <div>
      {twitterData && <p>@{twitterData.username}</p>}
      {walletData && <p>{walletData.balance} AVAX</p>}
    </div>
  );
}
```

### Example 3: Manual Refresh

```typescript
// Add a refresh button
const handleRefresh = async () => {
  await metadataService.refreshMetadata(paraClient, walletAddress);
  toast.success('Metadata refreshed!');
};
```

## Type Definitions

### TwitterUserData
```typescript
interface TwitterUserData {
  username: string;
  displayName: string;
  profileImageUrl: string;
  followersCount: number;
  followingCount: number;
  tweetCount: number;
  bio: string;
  verified: boolean;
  twitterId: string;
  source: 'api' | 'cache';
  timestamp: string;
  rawJson: any;
}
```

### WalletData
```typescript
interface WalletData {
  balance: string;        // AVAX balance
  balanceUSD: string;     // USD equivalent
  transactionCount: number;
  lastTransaction: string | null;
  gasUsed: string;
}
```

### CachedUserData
```typescript
interface CachedUserData {
  linkedAccounts: any[];
  twitterData?: TwitterUserData | null;
  lastUpdated: number;
  userId?: string;
}
```

## Cache Configuration

- **Twitter Cache TTL**: 30 minutes
- **Wallet Cache TTL**: 30 seconds
- **Max Retries**: 3 attempts
- **Retry Delay**: 1 second (exponential backoff)

## Events

The service dispatches custom events that components can listen to:

```typescript
window.addEventListener('para_user_metadata_updated', (event) => {
  console.log('Metadata updated:', event.detail.data);
});
```

## Requirements Coverage

This implementation satisfies the following requirements:

- **1.1, 1.2**: Streamlined authentication flow with fast data fetching
- **4.1, 4.2, 4.3, 4.4**: Twitter profile integration with caching and refresh
- **5.1, 5.2, 5.3, 5.5**: Wallet balance and transaction data with caching
- **7.1**: Performance optimization through intelligent caching

## Next Steps

To fully integrate this service:

1. Update `AuthManager` to use `metadataService.fetchTwitterMetadata()` instead of inline implementation
2. Update `UserAccountMenu` to use `metadataService.fetchWalletBalance()` for wallet data
3. Update `useWalletData` hook to leverage the service's caching
4. Remove duplicate caching logic from existing components

## Notes

- The service uses localStorage for caching, which persists across page reloads
- All logging is development-only and won't appear in production builds
- The service gracefully handles API failures with fallback mechanisms
- Cache is automatically invalidated based on TTL settings
