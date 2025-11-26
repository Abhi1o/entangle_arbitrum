/**
 * Timezone Utilities
 * 
 * Centralized timezone handling for the application.
 * 
 * RULES:
 * 1. Database stores UTC timestamps (Unix seconds)
 * 2. User inputs are in their local timezone
 * 3. Display converts UTC to user's local timezone
 * 4. Always use these utilities for consistency
 */

// ============================================================================
// CONSTANTS
// ============================================================================

export const SECONDS_PER_BLOCK = 12; // Block time: 12 seconds per block
export const BLOCKS_PER_HOUR = 300; // 3600 seconds / 12 seconds per block
export const BLOCKS_PER_DAY = 7200; // 24 hours * 300 blocks

// ============================================================================
// INPUT: User Local Time → UTC Timestamp
// ============================================================================

/**
 * Convert user's local date and time to UTC timestamp
 * 
 * @param date - Date string in YYYY-MM-DD format (user's local date)
 * @param time - Time string in HH:MM format (user's local time)
 * @returns Unix timestamp in seconds (UTC)
 * 
 * @example
 * // User in IST (UTC+5:30) selects:
 * // Date: 2025-11-13, Time: 22:00 (10:00 PM IST)
 * const timestamp = localDateTimeToUTC('2025-11-13', '22:00');
 * // Returns: 1731516600 (Nov 13, 2025, 4:30 PM UTC)
 */
export function localDateTimeToUTC(date: string, time: string): number {
  // Create date object in user's local timezone
  const dateTime = new Date(`${date}T${time}:00`);
  
  // Convert to UTC timestamp (seconds)
  return Math.floor(dateTime.getTime() / 1000);
}

/**
 * Convert user's local date to UTC timestamp (midnight local time)
 * 
 * @param date - Date string in YYYY-MM-DD format
 * @returns Unix timestamp in seconds (UTC)
 */
export function localDateToUTC(date: string): number {
  const dateTime = new Date(`${date}T00:00:00`);
  return Math.floor(dateTime.getTime() / 1000);
}

// ============================================================================
// OUTPUT: UTC Timestamp → User Local Time
// ============================================================================

/**
 * Format UTC timestamp to user's local date and time
 * 
 * @param timestamp - Unix timestamp in seconds (UTC)
 * @param options - Intl.DateTimeFormatOptions
 * @returns Formatted date/time string in user's timezone
 * 
 * @example
 * // UTC timestamp: 1731516600 (Nov 13, 2025, 4:30 PM UTC)
 * // User in IST (UTC+5:30):
 * formatUTCToLocal(1731516600);
 * // Returns: "11/13/2025, 10:00:00 PM" (IST)
 * 
 * // User in PST (UTC-8):
 * formatUTCToLocal(1731516600);
 * // Returns: "11/13/2025, 8:30:00 AM" (PST)
 */
export function formatUTCToLocal(
  timestamp: number,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = new Date(timestamp * 1000);
  
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    ...options
  };
  
  return date.toLocaleString(undefined, defaultOptions);
}

/**
 * Format UTC timestamp to user's local date only
 */
export function formatUTCToLocalDate(
  timestamp: number,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = new Date(timestamp * 1000);
  
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options
  };
  
  return date.toLocaleDateString(undefined, defaultOptions);
}

/**
 * Format UTC timestamp to user's local time only
 */
export function formatUTCToLocalTime(
  timestamp: number,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = new Date(timestamp * 1000);
  
  const defaultOptions: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    ...options
  };
  
  return date.toLocaleTimeString(undefined, defaultOptions);
}

/**
 * Format UTC timestamp to user's local date and time (separate)
 */
export function formatUTCToLocalDateTime(timestamp: number): {
  date: string;
  time: string;
  full: string;
} {
  return {
    date: formatUTCToLocalDate(timestamp),
    time: formatUTCToLocalTime(timestamp),
    full: formatUTCToLocal(timestamp)
  };
}

// ============================================================================
// TIMEZONE INFO
// ============================================================================

/**
 * Get user's timezone information
 */
export function getUserTimezone(): {
  name: string;
  offset: string;
  offsetMinutes: number;
} {
  const date = new Date();
  const offsetMinutes = -date.getTimezoneOffset();
  const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60);
  const offsetMins = Math.abs(offsetMinutes) % 60;
  const offsetSign = offsetMinutes >= 0 ? '+' : '-';
  
  return {
    name: Intl.DateTimeFormat().resolvedOptions().timeZone,
    offset: `UTC${offsetSign}${offsetHours.toString().padStart(2, '0')}:${offsetMins.toString().padStart(2, '0')}`,
    offsetMinutes
  };
}

/**
 * Display timezone info to user
 */
export function getTimezoneDisplay(): string {
  const tz = getUserTimezone();
  return `${tz.name} (${tz.offset})`;
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Check if a date/time is in the future
 */
export function isInFuture(timestamp: number): boolean {
  const now = Math.floor(Date.now() / 1000);
  return timestamp > now;
}

/**
 * Check if timestamp1 is after timestamp2
 */
export function isAfter(timestamp1: number, timestamp2: number): boolean {
  return timestamp1 > timestamp2;
}

/**
 * Get time remaining in human-readable format
 */
export function getTimeRemaining(timestamp: number): {
  total: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
} {
  const now = Math.floor(Date.now() / 1000);
  const total = Math.max(0, timestamp - now);
  
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  
  let formatted = '';
  if (days > 0) formatted += `${days}d `;
  if (hours > 0) formatted += `${hours}h `;
  if (minutes > 0) formatted += `${minutes}m `;
  if (seconds > 0 && days === 0) formatted += `${seconds}s`;
  
  return {
    total,
    days,
    hours,
    minutes,
    seconds,
    formatted: formatted.trim() || '0s'
  };
}

// ============================================================================
// BLOCKCHAIN CONVERSIONS
// ============================================================================

/**
 * Convert seconds to blocks
 */
export function secondsToBlocks(seconds: number): number {
  return Math.floor(seconds / SECONDS_PER_BLOCK);
}

/**
 * Convert blocks to seconds
 */
export function blocksToSeconds(blocks: number): number {
  return blocks * SECONDS_PER_BLOCK;
}

/**
 * Convert blocks to minutes
 */
export function blocksToMinutes(blocks: number): number {
  return Math.floor(blocksToSeconds(blocks) / 60);
}

/**
 * Convert minutes to blocks
 */
export function minutesToBlocks(minutes: number): number {
  return secondsToBlocks(minutes * 60);
}

// ============================================================================
// DISPLAY HELPERS
// ============================================================================

/**
 * Format a date range
 */
export function formatDateRange(startTimestamp: number, endTimestamp: number): string {
  const start = formatUTCToLocal(startTimestamp);
  const end = formatUTCToLocalTime(endTimestamp);
  
  return `${start} - ${end}`;
}

/**
 * Format relative time (e.g., "2 hours ago", "in 3 days")
 */
export function formatRelativeTime(timestamp: number): string {
  const now = Math.floor(Date.now() / 1000);
  const diff = timestamp - now;
  const absDiff = Math.abs(diff);
  
  const minutes = Math.floor(absDiff / 60);
  const hours = Math.floor(absDiff / 3600);
  const days = Math.floor(absDiff / 86400);
  
  let timeStr = '';
  if (days > 0) {
    timeStr = `${days} day${days > 1 ? 's' : ''}`;
  } else if (hours > 0) {
    timeStr = `${hours} hour${hours > 1 ? 's' : ''}`;
  } else if (minutes > 0) {
    timeStr = `${minutes} minute${minutes > 1 ? 's' : ''}`;
  } else {
    timeStr = 'less than a minute';
  }
  
  return diff < 0 ? `${timeStr} ago` : `in ${timeStr}`;
}

// ============================================================================
// DEBUGGING
// ============================================================================

/**
 * Debug timezone conversion
 * Useful for troubleshooting timezone issues
 */
export function debugTimezone(timestamp: number): void {
  const date = new Date(timestamp * 1000);
  const tz = getUserTimezone();
  
  console.group('🌍 Timezone Debug');
  console.log('UTC Timestamp:', timestamp);
  console.log('UTC Date:', date.toUTCString());
  console.log('Local Date:', date.toLocaleString());
  console.log('User Timezone:', tz.name);
  console.log('UTC Offset:', tz.offset);
  console.log('ISO String:', date.toISOString());
  console.groupEnd();
}

/**
 * Compare two timestamps with timezone info
 */
export function compareTimestamps(timestamp1: number, timestamp2: number, label1: string = 'Time 1', label2: string = 'Time 2'): void {
  console.group('⏰ Timestamp Comparison');
  console.log(`${label1}:`, formatUTCToLocal(timestamp1));
  console.log(`${label2}:`, formatUTCToLocal(timestamp2));
  console.log('Difference:', Math.abs(timestamp1 - timestamp2), 'seconds');
  console.log(`${label1} is`, timestamp1 > timestamp2 ? 'after' : 'before', label2);
  console.groupEnd();
}
