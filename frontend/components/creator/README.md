# Creator Profile Components

Beautiful, minimalistic components for displaying creator profiles with token trading, events, and Telegram access.

## Components

### CreatorProfileHeader
Displays creator's Twitter profile information with stats.

```tsx
import CreatorProfileHeader from '@/components/creator/CreatorProfileHeader';

<CreatorProfileHeader creatorData={twitterData} />
```

**Props:**
- `creatorData`: TwitterUserData object from localStorage

**Features:**
- Profile picture with verification badge
- Name and username
- Bio/description
- Follower and post counts
- Responsive design

---

### CreatorTokenChart
Interactive price chart with multiple timeframes and statistics.

```tsx
import CreatorTokenChart from '@/components/creator/CreatorTokenChart';

<CreatorTokenChart username="elonmusk" />
```

**Props:**
- `username`: Creator's username

**Features:**
- Real-time price updates (every 15s)
- Multiple timeframes (1H, 24H, 7D, 30D)
- Beautiful area chart with gradient
- 24h volume, market cap, holders
- Price change indicators

---

### CreatorTokenSwap
Full-featured token swap interface with real blockchain integration.

```tsx
import CreatorTokenSwap from '@/components/creator/CreatorTokenSwap';

<CreatorTokenSwap 
  username="elonmusk" 
  creatorData={twitterData} 
/>
```

**Props:**
- `username`: Creator's username
- `creatorData`: TwitterUserData object

**Features:**
- Buy/Sell toggle
- Real-time price quotes
- Slippage settings
- Wallet integration
- Auto-updating amounts
- Transaction processing

---

### CreatorUpcomingEvents
Displays all upcoming events for the creator.

```tsx
import CreatorUpcomingEvents from '@/components/creator/CreatorUpcomingEvents';

<CreatorUpcomingEvents username="elonmusk" />
```

**Props:**
- `username`: Creator's username

**Features:**
- Event cards with full details
- Date, time, and duration
- Highest bid and bid count
- Reserve price
- Click to view event details
- Place bid button

---

### CreatorTelegramAccess
Purchase time-based access to creator's Telegram room.

```tsx
import CreatorTelegramAccess from '@/components/creator/CreatorTelegramAccess';

<CreatorTelegramAccess 
  username="elonmusk" 
  creatorData={twitterData} 
/>
```

**Props:**
- `username`: Creator's username
- `creatorData`: TwitterUserData object

**Features:**
- Flexible duration selection
- Custom duration input
- $1/minute pricing in USDC
- Cost calculator
- Confirmation modal
- Instant access delivery

---

### CreatorProfileLink
Helper component for linking to creator profiles.

```tsx
import CreatorProfileLink from '@/components/creator/CreatorProfileLink';

<CreatorProfileLink username="elonmusk">
  View Profile
</CreatorProfileLink>
```

**Props:**
- `username`: Creator's username
- `children`: Optional custom content
- `className`: Optional CSS classes

---

## Full Page Example

```tsx
import CreatorProfileHeader from '@/components/creator/CreatorProfileHeader';
import CreatorTokenChart from '@/components/creator/CreatorTokenChart';
import CreatorTokenSwap from '@/components/creator/CreatorTokenSwap';
import CreatorUpcomingEvents from '@/components/creator/CreatorUpcomingEvents';
import CreatorTelegramAccess from '@/components/creator/CreatorTelegramAccess';

export default function CreatorPage() {
  const creatorData = {
    username: 'elonmusk',
    name: 'Elon Musk',
    description: 'CEO of Tesla and SpaceX',
    profile_image_url: 'https://...',
    verified: true,
    public_metrics: {
      followers_count: 150000000,
      following_count: 500,
      tweet_count: 25000
    }
  };

  return (
    <div className="space-y-8">
      <CreatorProfileHeader creatorData={creatorData} />
      <CreatorTokenChart username="elonmusk" />
      <CreatorTokenSwap username="elonmusk" creatorData={creatorData} />
      <CreatorUpcomingEvents username="elonmusk" />
      <CreatorTelegramAccess username="elonmusk" creatorData={creatorData} />
    </div>
  );
}
```

## Styling

All components use:
- **Tailwind CSS** for styling
- **Glass morphism** design pattern
- **Dark theme** with gold accents
- **Responsive** breakpoints
- **Smooth animations**

### Color Scheme

```css
Primary: #FEDE9D (Gold)
Secondary: #E5C784 (Dark Gold)
Background: #000000 (Black)
Glass: rgba(255, 255, 255, 0.08)
Border: rgba(255, 255, 255, 0.1)
```

## Data Flow

### Twitter Data
```typescript
// Load from localStorage
const twitterData = JSON.parse(
  localStorage.getItem('twitter_user_data') || '{}'
);

// Or from cached profiles
const cachedProfiles = JSON.parse(
  localStorage.getItem('cached_creator_profiles') || '{}'
);
const creatorData = cachedProfiles[username];
```

### Token Data
```typescript
// Real-time from blockchain
const { getQuote, buyTokens, sellTokens } = useCreatorTrading();

// Mock for development
const mockPrice = 0.05 + Math.random() * 0.1;
```

### Events Data
```typescript
// From API (production)
const response = await fetch(`/api/creators/${username}/events`);
const { events } = await response.json();

// Mock for development
const mockEvents = [...];
```

## Hooks Used

- `useAuth()` - Authentication state
- `useCreatorTrading()` - Token trading
- `usePara()` - Wallet connection
- `useState()` - Component state
- `useEffect()` - Side effects
- `useParams()` - URL parameters

## Dependencies

```json
{
  "recharts": "^2.x",
  "lucide-react": "^0.x",
  "sonner": "^1.x",
  "viem": "^2.x"
}
```

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS 14+, Android 10+)

## Accessibility

- Keyboard navigation
- Screen reader support
- ARIA labels
- Focus indicators
- Color contrast (WCAG AA)

## Performance

- Lazy loading
- Memoization
- Debouncing
- Code splitting
- Image optimization

## Testing

```bash
# Run tests
npm test

# Test specific component
npm test CreatorProfileHeader
```

## Troubleshooting

### Component not rendering
- Check props are passed correctly
- Verify data format matches TypeScript types
- Check browser console for errors

### Swap not working
- Ensure wallet is connected
- Check token address is valid
- Verify network connection

### Chart not displaying
- Verify recharts is installed
- Check container has height
- Ensure data array is not empty

## Contributing

1. Follow existing code style
2. Add TypeScript types
3. Test on multiple devices
4. Update documentation
5. Submit pull request

## License

Proprietary - All rights reserved
