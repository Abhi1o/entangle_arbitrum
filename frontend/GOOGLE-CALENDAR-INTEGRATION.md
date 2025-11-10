# Google Calendar Integration

## Overview
Simple, no-API Google Calendar integration that allows users to add events to their Google Calendar with pre-filled details.

## How It Works

### No API Required! 🎉
This integration uses **Google Calendar's URL scheme** - no OAuth, no API keys, no backend required. It simply opens a URL in the user's browser with pre-filled event details.

### URL Scheme
```
https://calendar.google.com/calendar/render?action=TEMPLATE&text=Event+Title&dates=20251110T140000Z/20251110T150000Z&details=Description&location=Location
```

### Parameters
- `action=TEMPLATE` - Opens the "Add Event" form
- `text` - Event title
- `dates` - Start/End time in format `YYYYMMDDTHHmmssZ/YYYYMMDDTHHmmssZ`
- `details` - Event description
- `location` - Event location
- `add` - Guest emails (comma-separated)

## Implementation

### 1. Utility Function (`google-calendar.ts`)

```typescript
import { smartOpenGoogleCalendar } from '@/lib/utils/google-calendar';

smartOpenGoogleCalendar({
  title: "Team Meeting",
  description: "Discuss Q4 goals",
  location: "Virtual Meeting",
  startDate: "2025-11-10",
  startTime: "14:00",
  endDate: "2025-11-10",
  endTime: "15:00",
  guests: ["john@example.com"]
});
```

### 2. Button in Event Preview

Added to `event-posting-modal.tsx` in the preview step:

```tsx
<button onClick={() => {
  smartOpenGoogleCalendar({
    title: eventData.eventName,
    description: `${eventData.eventName} - Hosted by ${eventData.sellerName}`,
    location: 'Virtual Meeting',
    startDate: eventData.dateOfEvent,
    startTime: eventData.startTime,
    endDate: eventData.dateOfEvent,
    endTime: eventData.endTime,
  });
}}>
  Add to Google Calendar
</button>
```

## Features

### ✅ Smart Device Detection
- **Desktop**: Opens in new tab
- **Mobile**: Opens in same tab (better UX on mobile)

```typescript
if (isMobileDevice()) {
  window.location.href = url; // Same tab
} else {
  window.open(url, '_blank'); // New tab
}
```

### ✅ Pre-filled Event Details
All event information is automatically filled:
- Event title
- Description (includes host, floor price, bidding info)
- Location (Virtual Meeting)
- Start date & time
- End date & time

### ✅ User Experience
1. User creates event in modal
2. Reviews event in preview step
3. Clicks "Add to Google Calendar"
4. Google Calendar opens with event pre-filled
5. User confirms and saves to their calendar

### ✅ No Authentication Required
- No OAuth flow
- No API keys
- No backend integration
- Works immediately

## Google Calendar Fields

### Required Fields
- ✅ **Title** (`text`) - Event name
- ✅ **Start/End Time** (`dates`) - When the event happens

### Optional Fields
- ✅ **Description** (`details`) - Event details, host info, pricing
- ✅ **Location** (`location`) - Virtual Meeting or physical address
- ✅ **Guests** (`add`) - Email addresses to invite

### Not Supported via URL
- ❌ Reminders (user sets manually)
- ❌ Recurrence (user sets manually)
- ❌ Attachments (user adds manually)
- ❌ Video conferencing link (user adds manually)

## Date/Time Format

### Input Format
```typescript
startDate: "2025-11-10"  // YYYY-MM-DD
startTime: "14:00"       // HH:mm (24-hour)
```

### Google Calendar Format
```
20251110T140000  // YYYYMMDDTHHmmss (local time, no Z suffix)
```

**Important:** We use local time format (without 'Z' suffix) so Google Calendar interprets the time in the user's local timezone. If we used UTC format (with 'Z'), the time would be converted and appear incorrect for users in different timezones.

### Conversion Function
```typescript
function formatGoogleCalendarDateTime(date: string, time: string): string {
  const [year, month, day] = date.split('-');
  const [hours, minutes] = time.split(':');
  
  // Pad with zeros if needed
  const paddedMonth = month.padStart(2, '0');
  const paddedDay = day.padStart(2, '0');
  const paddedHours = hours.padStart(2, '0');
  const paddedMinutes = minutes.padStart(2, '0');
  
  // Format as YYYYMMDDTHHmmss (local time, no Z suffix)
  return `${year}${paddedMonth}${paddedDay}T${paddedHours}${paddedMinutes}00`;
}
```

## Browser Behavior

### Desktop Browsers
- Opens Google Calendar in **new tab**
- User stays on your site
- Can switch between tabs

### Mobile Browsers
- Opens Google Calendar in **same tab**
- Better mobile UX
- User can use back button to return

### Popup Blockers
- Some browsers may block popups
- User needs to allow popups for your site
- Fallback: Show message to manually open link

## Security & Privacy

### ✅ Safe
- No sensitive data transmitted
- No authentication required
- No API keys exposed
- User controls what gets saved

### ✅ Privacy-Friendly
- No tracking
- No data collection
- No third-party cookies
- User's Google account stays private

## Testing

### Test Cases
1. **Valid Event**: All fields filled correctly
2. **Minimal Event**: Only title and times
3. **Long Description**: Test URL encoding
4. **Special Characters**: Test title with emojis, symbols
5. **Mobile Device**: Test on phone/tablet
6. **Desktop**: Test in Chrome, Firefox, Safari
7. **Popup Blocker**: Test with blocker enabled

### Example Test
```typescript
// Test valid event
smartOpenGoogleCalendar({
  title: "Test Event 🎉",
  description: "This is a test event with special chars: & < > \"",
  location: "Virtual Meeting",
  startDate: "2025-11-10",
  startTime: "14:00",
  endDate: "2025-11-10",
  endTime: "15:00"
});

// Should open Google Calendar with all fields pre-filled
```

## Troubleshooting

### Issue: Calendar doesn't open
**Cause:** Popup blocker
**Fix:** Ask user to allow popups or click link manually

### Issue: Wrong timezone
**Cause:** Using UTC format instead of local time
**Fix:** Use local time format (without 'Z' suffix) so Google Calendar interprets it in user's timezone

### Issue: Special characters broken
**Cause:** URL encoding issue
**Fix:** Use `URLSearchParams` for proper encoding

### Issue: Mobile opens in new tab
**Cause:** Device detection failed
**Fix:** Check `isMobileDevice()` function

## Future Enhancements

### 1. **Other Calendar Services**
Add support for:
- Outlook Calendar
- Apple Calendar (iCal)
- Yahoo Calendar

```typescript
export function generateOutlookCalendarUrl(eventData: CalendarEventData): string {
  // Similar URL scheme for Outlook
}
```

### 2. **Download .ics File**
Generate downloadable calendar file:

```typescript
export function generateICSFile(eventData: CalendarEventData): string {
  return `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
SUMMARY:${eventData.title}
DTSTART:${formatICSDateTime(eventData.startDate, eventData.startTime)}
DTEND:${formatICSDateTime(eventData.endDate, eventData.endTime)}
DESCRIPTION:${eventData.description}
LOCATION:${eventData.location}
END:VEVENT
END:VCALENDAR`;
}
```

### 3. **Calendar Dropdown**
Let user choose calendar service:

```tsx
<Dropdown>
  <DropdownItem onClick={() => openGoogleCalendar(event)}>
    Google Calendar
  </DropdownItem>
  <DropdownItem onClick={() => openOutlookCalendar(event)}>
    Outlook Calendar
  </DropdownItem>
  <DropdownItem onClick={() => downloadICS(event)}>
    Download .ics
  </DropdownItem>
</Dropdown>
```

### 4. **Reminder Presets**
Add common reminder times:

```typescript
// Add to URL: &reminder=15 (15 minutes before)
params.append('reminder', '15');
```

## Summary

### ✅ Advantages
- **No API required** - Simple URL scheme
- **No authentication** - Works immediately
- **No backend** - Pure frontend solution
- **Universal** - Works on all devices
- **Fast** - Opens instantly
- **Secure** - No data transmitted to your server

### ❌ Limitations
- User must have Google account
- Can't auto-save (user must confirm)
- Can't set reminders via URL
- Can't add video conferencing link
- Limited customization

### 🎯 Perfect For
- Event creation flows
- Meeting scheduling
- Appointment booking
- Conference registration
- Webinar signups

This integration provides a professional, user-friendly way to help users add events to their calendar without any complex API integration!
