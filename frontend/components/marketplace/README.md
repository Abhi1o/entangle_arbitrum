# NFT Marketplace Components

This directory contains all components related to the NFT marketplace functionality for trading meeting access NFTs.

## Trading Window Components

### TradingWindowDisplay

A visual countdown timer component that shows the remaining time in the trading window.

**Features:**
- Real-time countdown updates (updates every second)
- Color-coded urgency levels:
  - Green: > 2 hours remaining
  - Yellow: 1-2 hours remaining
  - Orange: 30 minutes - 1 hour remaining
  - Red: < 30 minutes or expired
- Different messages based on window status
- Responsive design for mobile and desktop
- Automatic expiration detection with callback

**Props:**
```typescript
interface TradingWindowDisplayProps {
  expiresAt: number;           // Unix timestamp in seconds
  meetingStartTime?: number;   // Unix timestamp in seconds
  reason?: 'meeting_start' | '24h_limit' | 'expired';
  onExpire?: () => void;       // Callback when window expires
}
```

**Example Usage:**
```tsx
import { TradingWindowDisplay } from '@/components/marketplace';

<TradingWindowDisplay
  expiresAt={1699999999}
  reason="24h_limit"
  onExpire={() => {
    console.log('Trading window expired!');
    // Disable trading actions, refresh data, etc.
  }}
/>
```

### MarketplaceTradingSection

A wrapper component that manages trading window state and automatically disables trading actions when the window expires.

**Features:**
- Automatic trading window data fetching
- Loading and error states
- Automatic action disabling on expiration
- Render props pattern for flexible UI
- Integration with useTradingWindow hook

**Props:**
```typescript
interface MarketplaceTradingSectionProps {
  tokenId: string;
  auctionContractAddress: Address;
  isOwner: boolean;
  onTradingExpired?: () => void;
  children?: (props: {
    isActive: boolean;
    isExpired: boolean;
    timeRemaining: number;
  }) => React.ReactNode;
}
```

**Example Usage:**
```tsx
import { MarketplaceTradingSection } from '@/components/marketplace';

<MarketplaceTradingSection
  tokenId="123"
  auctionContractAddress="0x..."
  isOwner={true}
  onTradingExpired={() => {
    toast.info('Trading window has closed');
  }}
>
  {({ isActive, isExpired, timeRemaining }) => (
    <div>
      {/* Your trading UI here */}
      <Button disabled={isExpired}>
        List for Sale
      </Button>
      <Button disabled={isExpired}>
        Make Offer
      </Button>
    </div>
  )}
</MarketplaceTradingSection>
```

## Hooks

### useTradingWindow

A custom hook for managing trading window state.

**Features:**
- Fetches trading window data from MeetingAuction contract
- Real-time countdown updates
- Automatic expiration detection
- Callback on expiration
- Error handling

**Usage:**
```tsx
import { useTradingWindow } from '@/hooks/use-trading-window';

function MyComponent() {
  const {
    tradingWindow,
    isLoading,
    error,
    isActive,
    isExpired,
    timeRemaining,
    expiresAt,
    reason,
    refresh
  } = useTradingWindow({
    tokenId: '123',
    auctionContractAddress: '0x...',
    enabled: true,
    onExpire: () => {
      console.log('Window expired!');
    }
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <p>Time remaining: {timeRemaining}ms</p>
      <p>Status: {isActive ? 'Active' : 'Expired'}</p>
      <p>Reason: {reason}</p>
    </div>
  );
}
```

## Integration Example

Here's a complete example of integrating the trading window into an event page:

```tsx
'use client';

import { useState } from 'react';
import { MarketplaceTradingSection } from '@/components/marketplace';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export default function EventMarketplace({ 
  tokenId, 
  auctionContractAddress,
  isOwner 
}) {
  const { toast } = useToast();
  const [tradingEnabled, setTradingEnabled] = useState(true);

  const handleTradingExpired = () => {
    setTradingEnabled(false);
    toast({
      title: 'Trading Closed',
      description: 'The trading window has expired.',
      variant: 'default'
    });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">NFT Marketplace</h2>
      
      <MarketplaceTradingSection
        tokenId={tokenId}
        auctionContractAddress={auctionContractAddress}
        isOwner={isOwner}
        onTradingExpired={handleTradingExpired}
      >
        {({ isActive, isExpired, timeRemaining }) => (
          <div className="space-y-4">
            {/* Owner Actions */}
            {isOwner && (
              <div className="flex gap-2">
                <Button 
                  disabled={isExpired}
                  onClick={() => {/* Open list modal */}}
                >
                  List for Sale
                </Button>
                <Button 
                  disabled={isExpired}
                  variant="outline"
                  onClick={() => {/* View offers */}}
                >
                  View Offers
                </Button>
              </div>
            )}

            {/* Buyer Actions */}
            {!isOwner && (
              <div className="flex gap-2">
                <Button 
                  disabled={isExpired}
                  onClick={() => {/* Open offer modal */}}
                >
                  Make Offer
                </Button>
                <Button 
                  disabled={isExpired}
                  variant="outline"
                  onClick={() => {/* Buy now */}}
                >
                  Buy Now
                </Button>
              </div>
            )}

            {/* Urgency Message */}
            {isActive && timeRemaining < 3600000 && (
              <p className="text-sm text-orange-500">
                ⚠️ Trading closes in less than 1 hour!
              </p>
            )}
          </div>
        )}
      </MarketplaceTradingSection>
    </div>
  );
}
```

## Trading Window Logic

The trading window is calculated by the MeetingAuction smart contract:

1. **Window Start**: When the NFT is minted (auction ends)
2. **Window End**: The earlier of:
   - Meeting start time
   - 24 hours after auction end

### Example Scenarios

**Scenario 1: Meeting starts in 12 hours**
- Auction ends at 10:00 AM
- Meeting starts at 10:00 PM (12 hours later)
- Trading window: 10:00 AM - 10:00 PM (12 hours)
- Reason: `meeting_start`

**Scenario 2: Meeting starts in 48 hours**
- Auction ends at 10:00 AM Monday
- Meeting starts at 10:00 AM Wednesday (48 hours later)
- Trading window: 10:00 AM Monday - 10:00 AM Tuesday (24 hours)
- Reason: `24h_limit`

**Scenario 3: Window expired**
- Current time is past the window end
- Trading window: Expired
- Reason: `expired`

## Requirements Satisfied

This implementation satisfies the following requirements:

- **Requirement 1.5**: Trading window display with countdown timer
- **Requirement 9.4**: Different messages based on window status
- **Requirement 9.5**: Disable all trading actions when window expires

## Smart Contract Integration

The components integrate with the MeetingAuction contract functions:

```solidity
// Get trading window end time
function getTradingWindowEnd(uint256 _tokenId) public view returns (uint256)

// Check if within trading window
function isWithinTradingWindow(uint256 _tokenId) public view returns (bool)
```

## Styling

All components use Tailwind CSS and shadcn/ui components for consistent styling:

- Color scheme adapts to urgency level
- Smooth transitions between states
- Responsive design for all screen sizes
- Dark mode support
- Accessibility features (ARIA labels, keyboard navigation)

## Testing

To test the trading window components:

1. **Manual Testing**:
   - Create an auction and win it
   - Observe the countdown timer
   - Wait for different urgency levels
   - Verify actions are disabled when expired

2. **Unit Testing**:
   - Test countdown calculations
   - Test urgency level logic
   - Test expiration callbacks
   - Test error handling

3. **Integration Testing**:
   - Test with real contract data
   - Test state updates
   - Test user interactions
   - Test edge cases (expired, just started, etc.)
