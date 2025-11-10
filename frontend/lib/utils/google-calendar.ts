/**
 * Google Calendar Integration Utility
 * Generates Google Calendar URLs to pre-fill event details
 * No API required - uses Google Calendar's URL scheme
 */

export interface CalendarEventData {
  title: string;
  description?: string;
  location?: string;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endDate: string;   // YYYY-MM-DD
  endTime: string;   // HH:mm
  guests?: string[]; // Email addresses
}

/**
 * Format date and time to Google Calendar format (YYYYMMDDTHHmmss)
 * Note: We use local time format (without Z) so Google Calendar interprets it in user's timezone
 * @param date - Date string in YYYY-MM-DD format
 * @param time - Time string in HH:mm format
 * @returns Formatted datetime string for Google Calendar
 */
function formatGoogleCalendarDateTime(date: string, time: string): string {
  // Parse date and time
  const [year, month, day] = date.split('-');
  const [hours, minutes] = time.split(':');
  
  // Pad with zeros if needed
  const paddedMonth = month.padStart(2, '0');
  const paddedDay = day.padStart(2, '0');
  const paddedHours = hours.padStart(2, '0');
  const paddedMinutes = minutes.padStart(2, '0');
  
  // Format as YYYYMMDDTHHmmss (local time, no Z suffix)
  // Google Calendar will interpret this in the user's local timezone
  const formatted = `${year}${paddedMonth}${paddedDay}T${paddedHours}${paddedMinutes}00`;
  return formatted;
}

/**
 * Generate Google Calendar URL with pre-filled event details
 * Opens in user's browser with their Google account
 * 
 * @param eventData - Event details to pre-fill
 * @returns Google Calendar URL
 * 
 * @example
 * const url = generateGoogleCalendarUrl({
 *   title: "Meeting with John",
 *   description: "Discuss project updates",
 *   location: "Virtual Meeting",
 *   startDate: "2025-11-10",
 *   startTime: "14:00",
 *   endDate: "2025-11-10",
 *   endTime: "15:00"
 * });
 * window.open(url, '_blank');
 */
export function generateGoogleCalendarUrl(eventData: CalendarEventData): string {
  const {
    title,
    description,
    location,
    startDate,
    startTime,
    endDate,
    endTime,
    guests = []
  } = eventData;

  // Format start and end times
  const startDateTime = formatGoogleCalendarDateTime(startDate, startTime);
  const endDateTime = formatGoogleCalendarDateTime(endDate, endTime);

  // Build URL parameters
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${startDateTime}/${endDateTime}`,
  });

  // Add optional parameters
  if (description) {
    params.append('details', description);
  }

  if (location) {
    params.append('location', location);
  }

  if (guests.length > 0) {
    params.append('add', guests.join(','));
  }

  // Generate full URL
  const baseUrl = 'https://calendar.google.com/calendar/render';
  return `${baseUrl}?${params.toString()}`;
}

/**
 * Open Google Calendar in a new window with pre-filled event
 * 
 * @param eventData - Event details to pre-fill
 * @param windowFeatures - Optional window features (size, position, etc.)
 * @returns Window reference or null
 * 
 * @example
 * openGoogleCalendar({
 *   title: "Team Meeting",
 *   startDate: "2025-11-10",
 *   startTime: "10:00",
 *   endDate: "2025-11-10",
 *   endTime: "11:00"
 * });
 */
export function openGoogleCalendar(
  eventData: CalendarEventData,
  windowFeatures: string = 'width=800,height=600,left=200,top=100'
): Window | null {
  const url = generateGoogleCalendarUrl(eventData);
  return window.open(url, '_blank', windowFeatures);
}

/**
 * Check if user is on mobile device
 * Mobile devices should open calendar in same tab
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

/**
 * Smart calendar opener - opens in new tab on desktop, same tab on mobile
 * 
 * @param eventData - Event details to pre-fill
 */
export function smartOpenGoogleCalendar(eventData: CalendarEventData): void {
  const url = generateGoogleCalendarUrl(eventData);
  
  if (isMobileDevice()) {
    // Mobile: Open in same tab
    window.location.href = url;
  } else {
    // Desktop: Open in new tab
    window.open(url, '_blank');
  }
}
