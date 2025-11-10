/**
 * Google Calendar Utility Tests
 * Verify date/time formatting works correctly
 */

import { generateGoogleCalendarUrl } from '../google-calendar';

describe('Google Calendar Integration', () => {
  test('formats date and time correctly for local timezone', () => {
    const url = generateGoogleCalendarUrl({
      title: 'Test Event',
      startDate: '2025-11-10',
      startTime: '14:00',
      endDate: '2025-11-10',
      endTime: '15:00',
    });

    // Should use local time format (no Z suffix)
    expect(url).toContain('dates=20251110T140000/20251110T150000');
    expect(url).not.toContain('Z'); // Should NOT have Z suffix
  });

  test('handles single-digit months and days', () => {
    const url = generateGoogleCalendarUrl({
      title: 'Test Event',
      startDate: '2025-01-05',
      startTime: '09:30',
      endDate: '2025-01-05',
      endTime: '10:30',
    });

    // Should pad with zeros
    expect(url).toContain('dates=20250105T093000/20250105T103000');
  });

  test('includes all optional parameters', () => {
    const url = generateGoogleCalendarUrl({
      title: 'Team Meeting',
      description: 'Discuss Q4 goals',
      location: 'Conference Room A',
      startDate: '2025-11-10',
      startTime: '14:00',
      endDate: '2025-11-10',
      endTime: '15:00',
      guests: ['john@example.com', 'jane@example.com'],
    });

    expect(url).toContain('text=Team+Meeting');
    expect(url).toContain('details=Discuss+Q4+goals');
    expect(url).toContain('location=Conference+Room+A');
    expect(url).toContain('add=john%40example.com%2Cjane%40example.com');
  });

  test('handles special characters in title', () => {
    const url = generateGoogleCalendarUrl({
      title: 'Meeting & Discussion',
      startDate: '2025-11-10',
      startTime: '14:00',
      endDate: '2025-11-10',
      endTime: '15:00',
    });

    // URLSearchParams should properly encode special characters
    expect(url).toContain('text=Meeting+%26+Discussion');
  });

  test('generates correct base URL', () => {
    const url = generateGoogleCalendarUrl({
      title: 'Test',
      startDate: '2025-11-10',
      startTime: '14:00',
      endDate: '2025-11-10',
      endTime: '15:00',
    });

    expect(url).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render\?/);
    expect(url).toContain('action=TEMPLATE');
  });
});

/**
 * Manual Test Examples
 * Copy these to browser console to test
 */

// Example 1: Basic event
// const url1 = generateGoogleCalendarUrl({
//   title: 'Team Meeting',
//   startDate: '2025-11-10',
//   startTime: '14:00',
//   endDate: '2025-11-10',
//   endTime: '15:00',
// });
// window.open(url1, '_blank');

// Example 2: Event with all details
// const url2 = generateGoogleCalendarUrl({
//   title: 'Project Review',
//   description: 'Review Q4 project progress and discuss next steps',
//   location: 'Virtual Meeting',
//   startDate: '2025-11-10',
//   startTime: '10:00',
//   endDate: '2025-11-10',
//   endTime: '11:00',
//   guests: ['team@example.com'],
// });
// window.open(url2, '_blank');

// Example 3: All-day event (same start and end time)
// const url3 = generateGoogleCalendarUrl({
//   title: 'Conference Day',
//   startDate: '2025-11-10',
//   startTime: '00:00',
//   endDate: '2025-11-10',
//   endTime: '23:59',
// });
// window.open(url3, '_blank');
