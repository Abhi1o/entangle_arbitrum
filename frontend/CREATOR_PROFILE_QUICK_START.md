# Creator Profile Page - Quick Start Guide

## 🚀 Getting Started

### 1. Navigate to a Creator Profile

```typescript
// In your code
import Link from 'next/link';

<Link href="/creator/elonmusk">
  View Elon's Profile
</Link>

// Or programmatically
router.push('/creator/elonmusk');
```

### 2. Cache Creator Data (Optional)

Store creator profiles in localStorage for faster loading:

```typescript
// Store a single creator
const creatorProfile = {
  id: 'user_123',
  username: 'elonmusk',
  name: 'Elon Musk',
  description: 'CEO of Tesla and SpaceX',
  profile_image_url: 'https://pbs.twimg.com/profile_images/...',
  verified: true,
  public_metrics: {
    followers_count: 150000000,
    following_count: 500,
    tweet_count: 25000
  }
};

// Get existing profiles or create new object
const cached = localStorage.getItem('cached_creator_profiles');
const profiles = cached ? JSON.parse(cached) : {};

// Add new profile
profiles['elonmusk'] = creatorProfile;

// Save back to localStorage
localStorage.setItem('cached_creator_profiles', JSON.stringify(profiles));
```

### 3. Test the Page

Visit: `http://localhost:3000/creator/elonmusk`

## 📋 Features Checklist

### Profile Header ✅
- [x] Displays Twitter profile picture
- [x] Shows name and username
- [x] Displays bio/description
- [x] Shows follower and post counts
- [x] Verification badge for verified users

### Token Chart ✅
- [x] Real-time price display
- [x] Interactive area chart
- [x] Multiple timeframes (1H, 24H, 7D, 30D)
- [x] 24h volume, market cap, holders
- [x] Auto-updates every 15 seconds

### Token Swap ✅
- [x] Buy/Sell toggle
- [x] Real-time price quotes
- [x] Slippage settings
- [x] Wallet connection
- [x] Transaction processing
- [x] Auto-updating amounts

### Upcoming Events ✅
- [x] Event cards with details
- [x] Date, time, duration
- [x] Highest bid display
- [x] Bid count
- [x] Place bid button
- [x] Click to view details

### Telegram Access ✅
- [x] Duration selection
- [x] Custom duration input
- [x] Cost calculator
- [x] USDC payment
- [x] Confirmation modal
- [x] Instant access delivery

## 🎨 Customization

### Change Colors

Edit the Tailwind classes in components:

```typescript
// Primary color (Gold)
className="bg-gradient-to-r from-[#FEDE9D] to-[#E5C784]"

// Change to blue
className="bg-gradient-to-r from-[#3B82F6] to-[#2563EB]"
```

### Adjust Pricing

In `CreatorTelegramAccess.tsx`:

```typescript
// Change from $1/min to $2/min
const pricePerMinute = 2;
```

### Modify Chart Timeframes

In `CreatorTokenChart.tsx`:

```typescript
// Add new timeframe
const timeframes = ['1H', '24H', '7D', '30D', '90D'];
```

## 🔧 Configuration

### Environment Variables

Add to `.env.local`:

```bash
# API endpoints
NEXT_PUBLIC_API_URL=https://api.yourapp.com

# Token contract addresses
NEXT_PUBLIC_TOKEN_FACTORY=0x...

# Telegram bot token
TELEGRAM_BOT_TOKEN=your_bot_token
```

### Mock Data vs Real Data

#### Development (Mock Data)
```typescript
// Uses generated mock data
const mockPrice = 0.05 + Math.random() * 0.1;
```

#### Production (Real Data)
```typescript
// Fetch from API
const response = await fetch(`/api/tokens/${address}/price`);
const { price } = await response.json();
```

## 📱 Mobile Testing

Test on different devices:

```bash
# iOS Safari
# Android Chrome
# Desktop Chrome
# Desktop Firefox
# Desktop Safari
```

Responsive breakpoints:
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

## 🐛 Common Issues

### Issue: Profile not loading
**Solution**: Check localStorage for cached profiles

```typescript
// Debug in browser console
console.log(localStorage.getItem('cached_creator_profiles'));
```

### Issue: Swap button disabled
**Solution**: Ensure wallet is connected

```typescript
// Check connection status
const { isConnected } = usePara();
console.log('Wallet connected:', isConnected);
```

### Issue: Chart not displaying
**Solution**: Verify recharts is installed

```bash
npm install recharts
```

### Issue: Price not updating
**Solution**: Check the update interval

```typescript
// In useEffect
const interval = setInterval(updatePrice, 15000); // 15 seconds
```

## 🚢 Deployment

### Build for Production

```bash
npm run build
```

### Test Production Build

```bash
npm run start
```

### Deploy to Vercel

```bash
vercel deploy
```

## 📊 Analytics

Track page views:

```typescript
// In page.tsx
useEffect(() => {
  // Track page view
  analytics.track('Creator Profile Viewed', {
    username: username,
    timestamp: new Date().toISOString()
  });
}, [username]);
```

## 🔐 Security

### Input Validation

```typescript
// Validate username
const isValidUsername = /^[a-zA-Z0-9_]{1,15}$/.test(username);

// Validate duration
const isValidDuration = duration >= 15 && duration <= 480;
```

### Rate Limiting

```typescript
// Limit API calls
const rateLimiter = new RateLimiter({
  maxRequests: 10,
  perMinutes: 1
});
```

## 📈 Performance

### Optimize Images

```typescript
import Image from 'next/image';

<Image
  src={creatorData.profile_image_url}
  alt={creatorData.name}
  width={128}
  height={128}
  priority
/>
```

### Lazy Load Components

```typescript
import dynamic from 'next/dynamic';

const CreatorTokenChart = dynamic(
  () => import('@/components/creator/CreatorTokenChart'),
  { loading: () => <LoadingSpinner /> }
);
```

## 🧪 Testing

### Manual Testing

1. Navigate to `/creator/testuser`
2. Check profile loads
3. Verify chart displays
4. Test swap interface
5. Check events display
6. Test Telegram purchase

### Automated Testing

```typescript
// Example test
describe('Creator Profile Page', () => {
  it('should load creator profile', async () => {
    const { getByText } = render(<CreatorProfilePage />);
    expect(getByText('Elon Musk')).toBeInTheDocument();
  });
});
```

## 📚 Resources

- [Full Documentation](./CREATOR_PROFILE_PAGE.md)
- [Component README](./components/creator/README.md)
- [API Documentation](./API_DOCUMENTATION.md)
- [Design System](./DESIGN_SYSTEM.md)

## 💡 Tips

1. **Cache profiles** for faster loading
2. **Use real data** in production
3. **Test on mobile** devices
4. **Monitor performance** with analytics
5. **Handle errors** gracefully
6. **Provide feedback** to users
7. **Keep it simple** and clean

## 🎯 Next Steps

1. ✅ Set up the page
2. ✅ Test all features
3. ⬜ Connect to real API
4. ⬜ Add analytics
5. ⬜ Deploy to production
6. ⬜ Monitor and optimize

## 🤝 Support

Need help? Check:
1. [Documentation](./CREATOR_PROFILE_PAGE.md)
2. Browser console for errors
3. Network tab for API calls
4. Contact development team

---

**Happy coding! 🚀**
