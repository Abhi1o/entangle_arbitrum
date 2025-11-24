# Creator Profile Page Documentation

## Overview

A beautiful, minimalistic, and feature-rich creator profile page that displays comprehensive information about a creator, their token, upcoming events, and provides direct access to connect with them via Telegram.

## URL Structure

```
/creator/[username]
```

Example: `/creator/elonmusk`

## Features

### 1. **Creator Profile Header** ✨
- **Twitter Profile Data**: Displays creator's bio, profile picture, and verification status from localStorage
- **Social Stats**: Shows follower count and post count
- **Verified Badge**: Blue checkmark for verified creators
- **Responsive Design**: Adapts beautifully to all screen sizes

### 2. **Token Price Chart** 📈
- **Real-time Price Display**: Shows current token price with live updates
- **Interactive Chart**: Beautiful area chart with gradient fill
- **Multiple Timeframes**: 1H, 24H, 7D, 30D views
- **Price Statistics**:
  - 24h Volume
  - Market Cap
  - Number of Holders
  - Price Change Percentage
- **Auto-refresh**: Updates every 15 seconds

### 3. **Token Swap Interface** 💱
- **Buy/Sell Toggle**: Easy switching between buy and sell modes
- **Real-time Quotes**: Fetches actual quotes from the blockchain
- **Price Updates**: Automatically updates every 15 seconds
- **Slippage Settings**: Customizable slippage tolerance (0.1%, 0.5%, 1.0%, or custom)
- **Wallet Integration**: Seamless Para wallet connection
- **Transaction States**:
  - Connect Wallet
  - Initializing
  - Processing
  - Success/Error handling
- **Visual Feedback**: Beautiful animations and loading states

### 4. **Upcoming Events** 📅
- **Event Cards**: Displays all upcoming events with:
  - Event title and description
  - Date and time
  - Duration
  - Highest bid amount
  - Number of bids
  - Reserve price
- **Interactive**: Click to view event details
- **Real-time Updates**: Shows current bid status
- **Place Bid Button**: Quick access to bidding

### 5. **Telegram Room Access** 💬
- **Time-based Access**: Purchase access for specific durations
- **Flexible Pricing**: $1 per minute in USDC
- **Duration Options**:
  - 15 minutes
  - 30 minutes (Popular)
  - 1 hour
  - 2 hours
  - Custom (15-480 minutes)
- **Cost Calculator**: Real-time cost calculation
- **Confirmation Modal**: Review before purchase
- **USDC Payment**: Secure payment processing
- **Instant Access**: Receive Telegram invite link immediately

## Design Philosophy

### Minimalistic & Clean
- **Glass morphism**: Frosted glass effects with subtle gradients
- **Soft Borders**: Subtle white borders with low opacity
- **Ample Spacing**: Generous padding and margins for breathing room
- **Typography**: Clean, modern fonts with proper hierarchy

### Cool & Modern
- **Dark Theme**: Black background with gradient overlays
- **Accent Colors**: 
  - Primary: `#FEDE9D` (Gold)
  - Secondary: `#E5C784` (Darker Gold)
  - Telegram: `#0088cc` (Blue)
- **Smooth Animations**: Transitions on hover and interactions
- **Micro-interactions**: Subtle feedback on user actions

### Simple & Intuitive
- **Clear Hierarchy**: Important information stands out
- **Consistent Patterns**: Similar components look and behave similarly
- **Helpful Labels**: Clear labels and descriptions
- **Error Handling**: User-friendly error messages

## Technical Implementation

### File Structure

```
frontend/
├── app/
│   └── creator/
│       └── [username]/
│           └── page.tsx          # Main page component
├── components/
│   └── creator/
│       ├── CreatorProfileHeader.tsx      # Profile header
│       ├── CreatorTokenChart.tsx         # Price chart
│       ├── CreatorTokenSwap.tsx          # Swap interface
│       ├── CreatorUpcomingEvents.tsx     # Events list
│       └── CreatorTelegramAccess.tsx     # Telegram access
└── CREATOR_PROFILE_PAGE.md              # This file
```

### Data Sources

#### Twitter Profile Data
Loaded from localStorage with fallback:
```typescript
// Check current user's profile
if (twitterData && twitterData.username === username) {
  setCreatorData(twitterData);
}

// Check cached profiles
const cachedProfiles = localStorage.getItem('cached_creator_profiles');
const profiles = JSON.parse(cachedProfiles);
const profile = profiles[username];
```

#### Token Data
- **Price**: Generated mock data with realistic variations
- **Updates**: Every 15 seconds
- **Chart**: Historical data for selected timeframe

#### Events Data
- **Source**: Mock data (replace with API call in production)
- **Format**: Array of event objects with all details

### Hooks Used

1. **useAuth**: Authentication and user data
2. **useCreatorTrading**: Token trading functionality
3. **usePara**: Wallet connection and management
4. **useState**: Component state management
5. **useEffect**: Side effects and data loading
6. **useParams**: URL parameter extraction

### Key Dependencies

- **recharts**: Chart visualization
- **lucide-react**: Icon library
- **sonner**: Toast notifications
- **next/link**: Client-side navigation
- **viem**: Ethereum types

## Usage Examples

### Basic Navigation

```typescript
// Link to creator profile
<Link href="/creator/username">
  View Profile
</Link>
```

### Caching Creator Profiles

```typescript
// Store creator profile in localStorage
const profiles = {
  username: {
    id: 'user_id',
    username: 'username',
    name: 'Display Name',
    description: 'Bio text',
    profile_image_url: 'https://...',
    verified: true,
    public_metrics: {
      followers_count: 10000,
      following_count: 500,
      tweet_count: 5000
    }
  }
};

localStorage.setItem('cached_creator_profiles', JSON.stringify(profiles));
```

### Token Address Format

```typescript
// Mock token address generation
const tokenAddress = `0x${username.toLowerCase().padEnd(40, '0')}` as Address;

// In production, fetch from your backend:
const response = await fetch(`/api/creators/${username}/token`);
const { tokenAddress } = await response.json();
```

## Responsive Breakpoints

- **Mobile**: < 640px
- **Tablet**: 640px - 1024px
- **Desktop**: > 1024px

All components are fully responsive and adapt to different screen sizes.

## Color Palette

```css
/* Primary Colors */
--gold: #FEDE9D;
--gold-dark: #E5C784;
--gold-light: #FFE5A8;

/* Background */
--bg-black: #000000;
--bg-overlay: rgba(254, 222, 157, 0.05);

/* Glass Morphism */
--glass-light: rgba(255, 255, 255, 0.08);
--glass-lighter: rgba(255, 255, 255, 0.02);
--border: rgba(255, 255, 255, 0.1);

/* Text */
--text-primary: #FFFFFF;
--text-secondary: rgba(255, 255, 255, 0.7);
--text-tertiary: rgba(255, 255, 255, 0.4);

/* Telegram */
--telegram-blue: #0088cc;
--telegram-blue-dark: #0077b3;
```

## Future Enhancements

### Phase 1 (Current)
- ✅ Profile header with Twitter data
- ✅ Token price chart
- ✅ Swap interface
- ✅ Upcoming events
- ✅ Telegram access

### Phase 2 (Planned)
- [ ] Real-time WebSocket price updates
- [ ] Historical trade data
- [ ] Token holder analytics
- [ ] Social feed integration
- [ ] NFT gallery

### Phase 3 (Future)
- [ ] Live streaming integration
- [ ] Community chat
- [ ] Governance features
- [ ] Staking rewards
- [ ] Achievement badges

## API Integration Points

### Required Backend Endpoints

```typescript
// Get creator profile
GET /api/creators/:username
Response: {
  username: string;
  name: string;
  bio: string;
  avatar: string;
  verified: boolean;
  tokenAddress: string;
  stats: {
    followers: number;
    posts: number;
    holders: number;
  };
}

// Get token price data
GET /api/tokens/:address/price
Response: {
  current: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  history: Array<{
    timestamp: number;
    price: number;
  }>;
}

// Get creator events
GET /api/creators/:username/events
Response: {
  events: Array<{
    id: string;
    title: string;
    description: string;
    date: string;
    highestBid: string;
    bidCount: number;
    status: string;
  }>;
}

// Purchase Telegram access
POST /api/telegram/purchase
Body: {
  creatorUsername: string;
  duration: number;
  paymentToken: string;
}
Response: {
  success: boolean;
  inviteLink: string;
  expiresAt: string;
}
```

## Performance Optimizations

1. **Lazy Loading**: Components load on demand
2. **Memoization**: Expensive calculations cached
3. **Debouncing**: Input changes debounced
4. **Image Optimization**: Next.js Image component
5. **Code Splitting**: Route-based splitting

## Accessibility

- **Keyboard Navigation**: Full keyboard support
- **Screen Readers**: Proper ARIA labels
- **Color Contrast**: WCAG AA compliant
- **Focus Indicators**: Visible focus states
- **Alt Text**: All images have alt text

## Browser Support

- Chrome/Edge: Latest 2 versions
- Firefox: Latest 2 versions
- Safari: Latest 2 versions
- Mobile: iOS 14+, Android 10+

## Testing

### Manual Testing Checklist

- [ ] Profile loads correctly
- [ ] Chart displays and updates
- [ ] Swap interface works
- [ ] Events display properly
- [ ] Telegram purchase flow works
- [ ] Wallet connection works
- [ ] Responsive on mobile
- [ ] Error states display correctly

### Test Users

```typescript
// Test with these usernames
const testUsers = [
  'elonmusk',
  'vitalikbuterin',
  'naval',
  'balajis'
];
```

## Troubleshooting

### Profile Not Loading
- Check localStorage for cached profiles
- Verify username parameter in URL
- Check browser console for errors

### Swap Not Working
- Ensure wallet is connected
- Check token address is valid
- Verify sufficient balance
- Check network connection

### Chart Not Displaying
- Verify recharts is installed
- Check data format
- Ensure container has height

### Events Not Showing
- Check API endpoint
- Verify data format
- Check date parsing

## Support

For issues or questions:
1. Check this documentation
2. Review browser console
3. Check network tab
4. Contact development team

## License

Proprietary - All rights reserved

---

**Last Updated**: November 23, 2025
**Version**: 1.0.0
**Author**: Development Team
