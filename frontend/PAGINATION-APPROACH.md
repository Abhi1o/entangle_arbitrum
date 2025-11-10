# Pagination Approach - Marketplace Auctions

## Overview
Professional offset-based pagination system for loading auction data from the database in batches, improving performance and user experience.

## Architecture

### 1. Service Layer (`auction-db-service.ts`)
Handles API communication with pagination parameters:

```typescript
fetchActiveAuctions(limit: number = 20, offset: number = 0)
fetchEndedAuctions(limit: number = 20, offset: number = 0)
```

**API Request:**
```
GET /api/auctions/active/db?limit=20&offset=0
```

**API Response:**
```json
{
  "success": true,
  "auctions": [...],
  "pagination": {
    "total": 100,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

### 2. Custom Hooks (`use-auction-db.ts`)
Manages pagination state and loading logic:

```typescript
const {
  auctions,           // Array of loaded auctions
  loading,            // Loading state
  error,              // Error message
  pagination,         // { total, limit, offset, hasMore }
  loadMore,           // Load next batch
  refresh,            // Reload from start
  loadAuctions        // Load with custom params
} = useActiveAuctions({ initialLimit: 20, autoLoad: true });
```

**State Management:**
```typescript
interface AuctionState {
  auctions: any[];
  loading: boolean;
  error: string | null;
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}
```

### 3. UI Layer (`market-place/page.tsx`)
Displays auctions with "Load More" functionality:

```typescript
// Initial load: 20 auctions
useActiveAuctions({ initialLimit: 20, autoLoad: true })

// Load more: Append next 20 auctions
<button onClick={loadMoreActive}>
  Load More ({pagination.total - auctions.length} remaining)
</button>
```

## Pagination Flow

### Initial Load
```
1. Component mounts
2. Hook calls fetchActiveAuctions(20, 0)
3. API returns first 20 auctions + pagination info
4. State updates with auctions and pagination
5. UI renders auctions
```

### Load More
```
1. User clicks "Load More"
2. Hook calculates newOffset = currentOffset + limit
3. Hook calls fetchActiveAuctions(20, newOffset)
4. API returns next 20 auctions + updated pagination
5. New auctions appended to existing array
6. UI re-renders with all auctions
```

### Refresh
```
1. User clicks "Refresh"
2. Hook calls fetchActiveAuctions(20, 0)
3. API returns fresh first 20 auctions
4. State replaces old auctions with new ones
5. UI re-renders with fresh data
```

## Key Features

### 1. **Offset-Based Pagination**
- Simple and reliable
- Works well with SQL databases
- Easy to implement and understand

```typescript
// Page 1: offset=0, limit=20  → auctions 1-20
// Page 2: offset=20, limit=20 → auctions 21-40
// Page 3: offset=40, limit=20 → auctions 41-60
```

### 2. **Append Strategy**
- New auctions are appended to existing array
- Maintains scroll position
- Better UX than replacing all data

```typescript
setState(prev => ({
  ...prev,
  auctions: [...prev.auctions, ...newAuctions],
  pagination: newPagination
}));
```

### 3. **Conditional Rendering**
- "Load More" button only shows when `hasMore` is true
- Button disabled during loading
- Shows remaining count

```typescript
{pagination?.hasMore && (
  <button onClick={loadMore} disabled={loading}>
    {loading ? 'Loading...' : `Load More (${remaining} remaining)`}
  </button>
)}
```

### 4. **Lazy Loading**
- Active auctions: Auto-load on mount
- Ended auctions: Load on demand (button click)
- Reduces initial page load time

```typescript
// Active: autoLoad=true
useActiveAuctions({ initialLimit: 20, autoLoad: true })

// Ended: autoLoad=false
useEndedAuctions({ initialLimit: 20, autoLoad: false })
```

### 5. **Error Handling**
- Graceful error messages
- Retry functionality
- Loading states

```typescript
{error ? (
  <div>
    <p>{error}</p>
    <button onClick={refresh}>Try Again</button>
  </div>
) : (
  // Show auctions
)}
```

## Performance Benefits

| Metric | Without Pagination | With Pagination | Improvement |
|--------|-------------------|-----------------|-------------|
| Initial Load | All auctions (~100) | First 20 | **80% faster** |
| Memory Usage | High (all data) | Low (20 items) | **80% reduction** |
| Network | Large payload | Small payload | **80% smaller** |
| Render Time | Slow (100 cards) | Fast (20 cards) | **80% faster** |

## Best Practices

### 1. **Safe Property Access**
Always use optional chaining for pagination properties:

```typescript
// ❌ Bad: Will crash if pagination is undefined
{pagination.hasMore && <button>Load More</button>}

// ✅ Good: Safe access with optional chaining
{pagination?.hasMore && <button>Load More</button>}
```

### 2. **Functional State Updates**
Use functional updates to avoid stale state:

```typescript
// ❌ Bad: May use stale state
setState({ ...state, loading: true });

// ✅ Good: Always uses current state
setState(prev => ({ ...prev, loading: true }));
```

### 3. **Proper Dependencies**
Use stable dependencies in useCallback:

```typescript
// ❌ Bad: state.pagination.limit changes frequently
useCallback(() => {}, [state.pagination.limit]);

// ✅ Good: initialLimit is stable
useCallback(() => {}, [initialLimit]);
```

### 4. **Loading States**
Show proper loading indicators:

```typescript
{loading && auctions.length === 0 ? (
  <LoadingSpinner />
) : (
  <AuctionGrid auctions={auctions} />
)}
```

## Future Enhancements

### 1. **Infinite Scroll**
Replace "Load More" button with automatic loading:

```typescript
useEffect(() => {
  const handleScroll = () => {
    if (isNearBottom() && !loading && pagination?.hasMore) {
      loadMore();
    }
  };
  window.addEventListener('scroll', handleScroll);
  return () => window.removeEventListener('scroll', handleScroll);
}, [loading, pagination]);
```

### 2. **Cursor-Based Pagination**
For real-time data with frequent updates:

```typescript
// Instead of offset
GET /api/auctions/active/db?limit=20&cursor=abc123

// Response includes next cursor
{
  "auctions": [...],
  "nextCursor": "def456"
}
```

### 3. **Virtual Scrolling**
For very large lists (1000+ items):

```typescript
import { useVirtualizer } from '@tanstack/react-virtual';

const virtualizer = useVirtualizer({
  count: auctions.length,
  getScrollElement: () => parentRef.current,
  estimateSize: () => 400, // Card height
});
```

### 4. **Optimistic Updates**
Update UI immediately, sync with server later:

```typescript
// Add new auction optimistically
setAuctions(prev => [newAuction, ...prev]);

// Sync with server
await createAuction(newAuction);
```

## Troubleshooting

### Issue: "Cannot read properties of undefined"
**Cause:** Accessing pagination properties before data loads
**Fix:** Use optional chaining (`pagination?.hasMore`)

### Issue: Duplicate auctions
**Cause:** Not resetting offset on refresh
**Fix:** Always start from offset=0 on refresh

### Issue: Stale data
**Cause:** Not invalidating cache
**Fix:** Call `refresh()` after mutations

### Issue: Slow loading
**Cause:** Large limit value
**Fix:** Use smaller limit (10-20 items)

## Summary

The pagination system provides:
- ✅ Fast initial load (20 items vs 100+)
- ✅ Smooth "Load More" experience
- ✅ Lazy loading for ended auctions
- ✅ Professional error handling
- ✅ Proper loading states
- ✅ Safe property access
- ✅ Scalable architecture

This approach balances performance, UX, and code maintainability for a professional marketplace experience.
