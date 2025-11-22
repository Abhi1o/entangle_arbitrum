# Bidding Duration Validation Fix

## Problem

The bidding duration validation was incorrectly calculating the duration from the **current time** to the auction closing time, instead of calculating from the **auction closing time** to the **meeting start time**.

This caused the validation to fail even when the user selected a valid duration (e.g., 15 minutes between closing time and meeting start time), because it was comparing against the current time instead.

### Example of the Bug:
- User selects: Meeting at 09:00 AM on 21/11/2025
- User selects: Closing time 15 minutes before (08:45 AM on 21/11/2025)
- Expected: 15 minutes = 75 blocks (valid, > 100 blocks minimum)
- Actual behavior: Validation calculated from NOW to 08:45 AM, which could be days/hours away
- Result: Error message "Bidding duration must be at least 100 blocks (~3.3 minutes)"

## Solution

Changed the validation logic to calculate the duration between:
- **Auction closing time** (when bidding ends)
- **Meeting start time** (when the event begins)

This ensures the validation checks the actual bidding window duration, not the time until the auction starts.

### Code Changes

**Before:**
```typescript
// Validate bidding duration (closing date/time vs current time)
if (eventData.closingDate && eventData.closingTime) {
    const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
    const now = new Date();
    const durationInSeconds = Math.floor((auctionEndDate.getTime() - now.getTime()) / 1000);
    const durationInBlocks = Math.floor(durationInSeconds / 12);
    
    if (durationInBlocks < 100) {
        newErrors.closingTime = "Bidding duration must be at least 100 blocks (~3.3 minutes)";
    }
}
```

**After:**
```typescript
// Validate bidding duration (meeting start time vs closing time)
// The auction should close BEFORE the meeting starts
if (eventData.closingDate && eventData.closingTime && eventData.dateOfEvent && eventData.startTime) {
    const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
    const meetingStartDate = new Date(`${eventData.dateOfEvent}T${eventData.startTime}`);
    
    // Calculate duration from auction end to meeting start
    const durationInSeconds = Math.floor((meetingStartDate.getTime() - auctionEndDate.getTime()) / 1000);
    const durationInBlocks = Math.floor(durationInSeconds / 12);
    const durationInMinutes = Math.floor(durationInSeconds / 60);
    
    if (durationInBlocks < 100) {
        newErrors.closingTime = `Bidding duration must be at least 100 blocks (~20 minutes). Currently: ${durationInBlocks} blocks (~${durationInMinutes} minutes)`;
    }
}
```

## Improvements

1. **Correct calculation**: Now calculates the gap between auction closing and meeting start
2. **Better error messages**: Shows the actual duration in both blocks and minutes
3. **More accurate minimum**: Updated from ~3.3 minutes to ~20 minutes (100 blocks × 12 seconds ÷ 60 = 20 minutes)
4. **Proper validation**: Ensures the auction closes before the meeting starts

## Testing

To test the fix:
1. Select a meeting date/time (e.g., 09:00 AM on 21/11/2025)
2. Select a closing time at least 20 minutes before the meeting (e.g., 08:40 AM)
3. The validation should now pass correctly
4. Try selecting a closing time less than 20 minutes before - should show proper error with actual duration

## Files Modified

- `frontend/components/shared/event-posting-modal.tsx` - Updated `validateCreateEvent()` function
