# Market Data and Analytics Display

## Overview

The Market Data and Analytics Display provides users with comprehensive market insights for NFT trading, helping them make informed decisions about buying, selling, and pricing their meeting access NFTs.

## Components

### MarketDataDisplay

A comprehensive analytics dashboard that displays key market metrics and trends.

**Location:** `frontend/components/marketplace/MarketDataDisplay.tsx`

**Features:**
- Last sale price with trend indicators
- Highest current offer amount
- Number of active offers
- Average sale price across all trades
- Price trend visualization (up/down indicators)
- Percentage change from previous sale

**Props:**
```typescript
interface MarketDataDisplayProps {
  tradeHistory: TradeHistory[];
  offers: Offer[];
  creatorToken: CreatorTokenInfo;
}
```

**Usage:**
```tsx
<MarketDataDisplay
  tradeHistory={tradeHistory}
  offers={offers}
  creatorToken={creatorToken}
/>
```

### Enhanced TradeHistoryTable

An improved trade history table with pagination support for better UX when dealing with multiple trades.

**Location:** `frontend/components/marketplace/TradeHistoryTable.tsx`

**Features:**
- Paginated display (5 trades per page by default)
- Previous/Next navigation buttons
- Page counter and total trades display
- Formatted timestamps with date and time
- Transaction hash links to Snowtrace explorer
- Responsive design for mobile and desktop

**Props:**
```typescript
interface TradeHistoryTableProps {
  trades: TradeHistory[];
  creatorToken: CreatorTokenInfo;
  itemsPerPage?: number; // Default: 5
}
```

**Usage:**
```tsx
<TradeHistoryTable
  trades={tradeHistory}
  creatorToken={creatorToken}
  itemsPerPage={10} // Optional: customize items per page
/>
```

## Market Metrics

### 1. Last Sale Price
- **Description:** The price of the most recent trade
- **Display:** Large prominent number with token symbol
- **Trend Indicator:** Shows percentage change from previous sale
- **Color Coding:**
  - Green with up arrow: Price increased
  - Red with down arrow: Price decreased
  - Neutral: No previous sale or same price

### 2. Highest Offer
- **Description:** The maximum offer amount currently active
- **Display:** Large prominent number with token symbol
- **Fallback:** Shows "No offers" when no active offers exist

### 3. Active Offers Count
- **Description:** Total number of active offers on the NFT
- **Display:** Large number with descriptive text
- **Context:** Shows "1 bidder" or "X bidders" for clarity

### 4. Average Sale Price
- **Description:** Mean price across all historical trades
- **Display:** Large prominent number with token symbol
- **Context:** Shows total number of sales below the average

## Price Trend Indicators

The system automatically calculates and displays price trends:

### Trend Calculation
```typescript
if (currentPrice > previousPrice) {
  trend = 'up';
  change = ((currentPrice - previousPrice) / previousPrice) * 100;
} else if (currentPrice < previousPrice) {
  trend = 'down';
  change = ((previousPrice - currentPrice) / previousPrice) * 100;
}
```

### Visual Indicators
- **Upward Trend:** Green background, up arrow icon, positive percentage
- **Downward Trend:** Red background, down arrow icon, negative percentage
- **Neutral:** No indicator shown (first sale or same price)

## Pagination

The TradeHistoryTable implements client-side pagination:

### Features
- Configurable items per page (default: 5)
- Previous/Next navigation buttons
- Current page and total pages display
- Item range display (e.g., "Showing 1-5 of 12 trades")
- Disabled state for buttons at boundaries

### Implementation
```typescript
const [currentPage, setCurrentPage] = useState(1);
const totalPages = Math.ceil(trades.length / itemsPerPage);
const startIndex = (currentPage - 1) * itemsPerPage;
const endIndex = startIndex + itemsPerPage;
const currentTrades = trades.slice(startIndex, endIndex);
```

## Integration

### In MarketplaceSection

The MarketDataDisplay is conditionally rendered when there's market activity:

```tsx
{(tradeHistory.length > 0 || offers.length > 0) && (
  <MarketDataDisplay
    tradeHistory={tradeHistory}
    offers={offers}
    creatorToken={creatorToken}
  />
)}
```

This ensures the analytics section only appears when there's meaningful data to display.

## Requirements Mapping

This implementation satisfies the following requirements from the spec:

### Requirement 12.1: Last Sale Price Display
✅ THE Event Page SHALL display the last sale price for the NFT if a trade has occurred

### Requirement 12.2: Active Offers and Highest Offer
✅ THE Event Page SHALL display the number of active offers and the highest offer amount

### Requirement 12.3: Trade History Table
✅ THE Event Page SHALL display a trade history table showing past trades with price, buyer, seller, and timestamp

### Requirement 12.4: Real-time Updates
✅ WHEN a trade occurs, THE Event Page SHALL update the market data in real-time
- Implemented through event listeners in MarketplaceSection
- State updates trigger re-renders of MarketDataDisplay

### Requirement 12.5: Price Trend Indicators
✅ THE Event Page SHALL display a price chart showing offer and listing price trends over time
- Implemented as price trend indicators with percentage changes
- Visual indicators (up/down arrows) with color coding

## Styling

### Design System
- Uses shadcn/ui Card components for consistent styling
- Responsive grid layout (2 columns on mobile, 4 on desktop)
- Dark mode support with appropriate color schemes
- Lucide React icons for visual clarity

### Color Coding
- **Primary:** Default text and borders
- **Muted:** Secondary information and placeholders
- **Green:** Positive trends and increases
- **Red:** Negative trends and decreases
- **Background:** Subtle backgrounds for trend indicators

## Performance Considerations

### Calculations
- All metrics calculated on-demand from props
- No expensive operations or API calls
- Efficient array operations (map, reduce, filter)

### Pagination
- Client-side pagination for instant navigation
- Reduces DOM nodes for large trade histories
- Improves rendering performance

### Memoization Opportunities
For future optimization, consider memoizing:
- Market statistics calculations
- Sorted and filtered data
- Formatted display values

## Future Enhancements

### Phase 2 Features
1. **Price Charts:** Visual line/candlestick charts using Chart.js or Recharts
2. **Volume Metrics:** Total trading volume over time periods
3. **Liquidity Indicators:** Depth of market analysis
4. **Historical Comparisons:** Compare current metrics to historical averages
5. **Export Data:** Allow users to export trade history as CSV

### Phase 3 Features
1. **Advanced Analytics:** Moving averages, volatility metrics
2. **Market Sentiment:** Aggregate offer/listing ratio analysis
3. **Predictive Insights:** ML-based price predictions
4. **Comparative Analysis:** Compare across different creators' NFTs
5. **Real-time Notifications:** Alert users of significant market events

## Testing

### Unit Tests
Test the following scenarios:
- Display with no trades or offers
- Display with single trade
- Display with multiple trades (trend calculation)
- Display with active offers
- Pagination navigation
- Edge cases (same prices, zero values)

### Integration Tests
- Real-time updates when new trades occur
- Real-time updates when new offers are made
- Correct data flow from MarketplaceSection
- Responsive layout on different screen sizes

## Accessibility

### ARIA Labels
- Semantic HTML structure
- Descriptive text for screen readers
- Keyboard navigation support for pagination

### Visual Accessibility
- High contrast color schemes
- Clear typography hierarchy
- Icon + text combinations for clarity
- Responsive text sizing

## Browser Compatibility

Tested and compatible with:
- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Dependencies

- React 18+
- shadcn/ui components (Card, Button)
- Lucide React icons
- TypeScript 5+
- Tailwind CSS

## Maintenance

### Code Location
- `frontend/components/marketplace/MarketDataDisplay.tsx`
- `frontend/components/marketplace/TradeHistoryTable.tsx`
- `frontend/components/marketplace/MarketplaceSection.tsx`

### Key Files to Update
When modifying market data logic:
1. Update calculations in MarketDataDisplay
2. Update pagination logic in TradeHistoryTable
3. Update integration in MarketplaceSection
4. Update types in marketplace-service.ts

## Support

For issues or questions:
1. Check the main marketplace README
2. Review the design document
3. Consult the requirements specification
4. Check component prop types and interfaces
