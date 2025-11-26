# Auction Timing Fix - Negative Duration Issue

## Problem Summary

When creating an auction, the backend was failing with this error:
```
error: Record auction error: invalid input syntax for type integer: "-52194148.75"
```

This indicated that:
1. The auction's time remaining was **negative** (auction already ended)
2. A decimal value was being inserted into an INTEGER column
3. The auction duration was incorrectly calculated as **-604 days** in the past

## Root Causes Identified

### Issue 1: Data Type Mismatch
**Location:** `backend/src/routes/auctions.js:129`

The calculation `blocksRemaining * blockTime` produces a decimal:
```javascript
const timeRemainingSeconds = blocksRemaining * blockTime;
// Example: -208776595 blocks × 0.25 = -52194148.75 seconds (DECIMAL)
```

But the database column `time_remaining_seconds` is defined as `INTEGER`, causing PostgreSQL to reject it.

**Fix:** Convert to integer using `Math.floor()`:
```javascript
const timeRemainingSeconds = Math.floor(blocksRemaining * blockTime);
```

### Issue 2: Frontend Sending Wrong Duration Unit
**Location:** `frontend/components/shared/event-posting-modal.tsx:942`

The frontend was sending duration in **MINUTES** to the backend instead of **BLOCKS**:

**Before:**
```typescript
duration: durationInMinutes, // ❌ Wrong: 20 minutes
```

**After:**
```typescript
duration: durationInBlocks,  // ✅ Correct: 4948 blocks
```

### Issue 3: Backend Validation Incorrect
**Location:** `backend/src/routes/auctions.js:17`

The backend validation was expecting minutes (1-1440) instead of blocks (720-345600):

**Before:**
```javascript
duration: Joi.number().min(1).max(1440).required(), // Minutes
```

**After:**
```javascript
duration: Joi.number().integer().min(720).max(345600).required(), // Blocks
```

For Arbitrum Sepolia (0.25s per block):
- **Minimum:** 720 blocks = 3 minutes
- **Maximum:** 345600 blocks = 24 hours

## Changes Made

### Backend (`entagledBackend_Arbitrum/src/routes/auctions.js`)

1. **Line 130:** Convert `timeRemainingSeconds` to integer
2. **Lines 133-151:** Add detailed timing logs and warnings
3. **Line 17:** Update validation to accept blocks (720-345600)

### Frontend (`frontend/components/shared/event-posting-modal.tsx`)

1. **Line 942:** Send `durationInBlocks` instead of `durationInMinutes`
2. **Lines 934-937:** Add comments explaining the fix

## Expected Behavior After Fix

### Before:
```
duration: 20 (minutes) → Backend stores 20 in duration_blocks → Mismatch
timeRemainingSeconds: -52194148.75 → PostgreSQL ERROR
```

### After:
```
duration: 4948 (blocks) → Backend stores 4948 in duration_blocks → Correct
timeRemainingSeconds: 1237 (integer) → PostgreSQL SUCCESS
```

## Testing Instructions

1. **Create a new auction:**
   - Set closing time 20 minutes in the future
   - Expected duration: ~4800 blocks

2. **Check backend logs:**
   - Look for "🕐 Auction timing details"
   - Verify `blocksRemaining` is POSITIVE
   - Verify `durationBlocks` matches your expected duration

3. **Verify database:**
   ```sql
   SELECT id, duration_blocks, blocks_remaining, time_remaining_seconds, ended
   FROM auctions
   ORDER BY created_at DESC
   LIMIT 1;
   ```
   - `duration_blocks` should be ~4800 (for 20 minutes)
   - `blocks_remaining` should be POSITIVE
   - `time_remaining_seconds` should be POSITIVE

## Debugging

If you still see negative values, check the logs for:

```
🕐 Auction timing details: {
  startBlock: 218475388,
  endBlock: 218480336,
  currentBlock: 218475439,
  blocksRemaining: 4897,           // ← Should be POSITIVE
  timeRemainingSeconds: 1224,      // ← Should be POSITIVE
  durationBlocks: 4948             // ← Should match your input
}
```

If `blocksRemaining` is negative, it means:
- The auction was created with a closing time in the past
- There's a timezone issue in the frontend date/time handling
- The blockchain accepted a negative or very small duration

## Block Duration Reference (Arbitrum Sepolia)

| Duration | Blocks | Calculation |
|----------|--------|-------------|
| 3 minutes | 720 | 180s ÷ 0.25s |
| 5 minutes | 1,200 | 300s ÷ 0.25s |
| 10 minutes | 2,400 | 600s ÷ 0.25s |
| 20 minutes | 4,800 | 1,200s ÷ 0.25s |
| 1 hour | 14,400 | 3,600s ÷ 0.25s |
| 24 hours | 345,600 | 86,400s ÷ 0.25s |

## Next Steps

If the issue persists after these fixes:

1. Check frontend date/time parsing
2. Verify user's browser timezone handling
3. Add validation to prevent creating auctions with past closing times
4. Consider adding a buffer time (e.g., minimum 5 minutes in the future)
