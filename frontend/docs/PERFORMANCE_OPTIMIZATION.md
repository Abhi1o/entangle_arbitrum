# Performance Optimization Guide

This document outlines the performance optimizations implemented in the authentication architecture enhancement.

## Overview

The following optimizations have been implemented to improve application performance:

1. **React.memo for Expensive Components** - Prevents unnecessary re-renders
2. **Optimized useMemo and useCallback** - Reduces computation overhead
3. **Lazy Loading** - Code-splits non-critical components
4. **Bundle Size Analysis** - Monitors and optimizes bundle size
5. **Dependency Array Optimization** - Prevents unnecessary effect executions

## Requirements Addressed

- **7.1**: Cache API responses for 30 seconds
- **7.2**: Use React.memo and useMemo for expensive computations
- **7.3**: Lazy load non-critical components
- **7.4**: Minimize re-renders through proper dependency management
- **7.5**: Reduce authentication checks by 70% through caching

## Implementation Details

### 1. React.memo for Expensive Components

Components wrapped with `React.memo` to prevent unnecessary re-renders:

- `Trending` - Home page trending auctions section
- `AuctionGrid` - Marketplace auction grid
- `TrendingCard` - Individual auction cards
- `AuctionCard` - Auction display cards

**Usage Example:**
```typescript
const MyComponent = memo(({ data }) => {
  // Component logic
  return <div>{data}</div>;
});

MyComponent.displayName = 'MyComponent';
```

### 2. Optimized useMemo and useCallback

All expensive computations and callbacks are properly memoized:

**useMemo for Computed Values:**
```typescript
const isAccountConnected = useMemo(() => 
  account.isConnected && account.embedded?.wallets?.length > 0,
  [account.isConnected, account.embedded?.wallets?.length]
);
```

**useCallback for Event Handlers:**
```typescript
const handleRefresh = useCallback(async () => {
  setRefreshing(true);
  await fetchAuctions();
}, [fetchAuctions]);
```

### 3. Lazy Loading Configuration

Non-critical components are lazy-loaded using Next.js dynamic imports:

**File:** `frontend/lib/lazy-components.ts`

**Lazy-Loaded Components:**
- Marketplace components (AuctionGrid, TradingDashboard, etc.)
- Modal components (NFTBurnModal, ShareModal, etc.)
- Meeting components (MeetingRoom)
- Test components (NFTBurnTest, MeetingAccessTest)

**Usage Example:**
```typescript
import { LazyAuctionGrid } from '@/lib/lazy-components';

function MarketplacePage() {
  return <LazyAuctionGrid />;
}
```

### 4. Bundle Size Analysis

**Configuration:** Already set up in `next.config.mjs`

**Run Analysis:**
```bash
npm run build:analyze
```

This generates an interactive bundle analysis report showing:
- Chunk sizes
- Module dependencies
- Optimization opportunities

**Webpack Optimizations:**
- Aggressive code splitting by vendor
- Separate chunks for Para SDK, Ethers, React Query, Radix UI
- Tree shaking enabled
- Maximum chunk size: 200KB

### 5. Dependency Array Optimization

All `useEffect`, `useMemo`, and `useCallback` hooks have optimized dependency arrays:

**Before:**
```typescript
useEffect(() => {
  fetchData();
}, [account.isConnected, account.embedded?.wallets?.length]);
```

**After:**
```typescript
const isAccountConnected = useMemo(() => 
  account.isConnected && account.embedded?.wallets?.length > 0,
  [account.isConnected, account.embedded?.wallets?.length]
);

useEffect(() => {
  fetchData();
}, [isAccountConnected, fetchData]);
```

## Performance Monitoring

### Using the Performance Monitor

**File:** `frontend/lib/performance-monitor.ts`

**Track Component Renders:**
```typescript
import { useRenderTracking } from '@/lib/performance-monitor';

function MyComponent() {
  useRenderTracking('MyComponent');
  // Component logic
}
```

**Measure Operations:**
```typescript
import { performanceMonitor } from '@/lib/performance-monitor';

const result = await performanceMonitor.measure(
  'fetchAuctions',
  async () => await fetchAuctions(),
  'api'
);
```

**View Performance Report:**
```typescript
// In browser console
performanceMonitor.logReport();
```

## Performance Metrics

### Expected Improvements

1. **Initial Load Time**: 20-30% faster
2. **Re-render Count**: 70% reduction
3. **Bundle Size**: 15-20% smaller with code splitting
4. **Time to Interactive**: 25-35% improvement
5. **API Calls**: 70% reduction through caching

### Monitoring Tools

1. **Next.js Bundle Analyzer**: `npm run build:analyze`
2. **Performance Monitor**: Built-in utility
3. **React DevTools Profiler**: For component render analysis
4. **Chrome DevTools**: Network and performance tabs

## Best Practices

### When to Use React.memo

✅ **Use for:**
- Components that render frequently
- Components with expensive render logic
- List items in large lists
- Components receiving stable props

❌ **Don't use for:**
- Simple components with cheap renders
- Components that always receive new props
- Components that rarely re-render

### When to Use useMemo

✅ **Use for:**
- Expensive computations
- Creating objects/arrays passed as props
- Filtering/sorting large datasets
- Complex calculations

❌ **Don't use for:**
- Simple calculations
- Primitive values
- Operations faster than memoization overhead

### When to Use useCallback

✅ **Use for:**
- Functions passed to memoized child components
- Functions used in dependency arrays
- Event handlers in lists
- Debounced/throttled functions

❌ **Don't use for:**
- Functions not passed as props
- Functions in components without memo
- Simple inline functions

## Troubleshooting

### Component Re-rendering Too Much

1. Check dependency arrays in useEffect/useMemo/useCallback
2. Use React DevTools Profiler to identify cause
3. Verify props are stable (not recreated on each render)
4. Consider wrapping with React.memo

### Bundle Size Too Large

1. Run `npm run build:analyze`
2. Identify large dependencies
3. Consider lazy loading or alternatives
4. Check for duplicate dependencies

### Performance Degradation

1. Check Performance Monitor report
2. Profile with React DevTools
3. Review recent changes
4. Check for memory leaks

## Additional Resources

- [React Performance Optimization](https://react.dev/learn/render-and-commit)
- [Next.js Performance](https://nextjs.org/docs/app/building-your-application/optimizing)
- [Web Vitals](https://web.dev/vitals/)
- [Bundle Analysis](https://github.com/vercel/next.js/tree/canary/packages/next-bundle-analyzer)

## Maintenance

### Regular Tasks

1. **Weekly**: Review Performance Monitor reports
2. **Monthly**: Run bundle analysis
3. **Quarterly**: Audit dependencies for updates
4. **Per Release**: Profile critical user flows

### Performance Budget

- **Initial Load**: < 3 seconds
- **Time to Interactive**: < 5 seconds
- **First Contentful Paint**: < 1.5 seconds
- **Largest Contentful Paint**: < 2.5 seconds
- **Cumulative Layout Shift**: < 0.1
- **First Input Delay**: < 100ms

## Conclusion

These optimizations significantly improve the application's performance while maintaining all functionality. Continue monitoring and optimizing as the application grows.
