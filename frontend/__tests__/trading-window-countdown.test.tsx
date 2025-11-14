/**
 * Trading Window Countdown Display Test
 * 
 * This test verifies that the trading window countdown displays correctly
 * and updates in real-time.
 * 
 * Requirements: 1.5, 9.4, 9.5
 */

import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import TradingWindowDisplay from '@/components/marketplace/TradingWindowDisplay';

// Mock the UI components
jest.mock('@/components/ui/card', () => ({
  Card: ({ children, className, ...props }: any) => (
    <div className={className} {...props}>{children}</div>
  ),
  CardContent: ({ children, ...props }: any) => <div {...props}>{children}</div>,
}));

jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children, ...props }: any) => <span {...props}>{children}</span>,
}));

describe('TradingWindowDisplay Countdown', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('should display countdown timer correctly', () => {
    // Set expiration to 2 hours from now
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + (2 * 60 * 60); // 2 hours

    render(<TradingWindowDisplay expiresAt={expiresAt} />);

    // Should show 2 hours
    expect(screen.getByText(/2h 0m 0s/)).toBeInTheDocument();
  });

  it('should update countdown every second', async () => {
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + 10; // 10 seconds

    render(<TradingWindowDisplay expiresAt={expiresAt} />);

    // Initial state
    expect(screen.getByText(/0h 0m 10s/)).toBeInTheDocument();

    // Advance time by 1 second
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    // Should show 9 seconds
    await waitFor(() => {
      expect(screen.getByText(/0h 0m 9s/)).toBeInTheDocument();
    });

    // Advance time by 5 more seconds
    act(() => {
      jest.advanceTimersByTime(5000);
    });

    // Should show 4 seconds
    await waitFor(() => {
      expect(screen.getByText(/0h 0m 4s/)).toBeInTheDocument();
    });
  });

  it('should show correct urgency levels', () => {
    const now = Math.floor(Date.now() / 1000);

    // Test normal level (> 2 hours)
    const { rerender } = render(
      <TradingWindowDisplay expiresAt={now + (3 * 60 * 60)} />
    );
    expect(screen.getByText('Trading Active')).toBeInTheDocument();

    // Test caution level (< 2 hours)
    rerender(<TradingWindowDisplay expiresAt={now + (1.5 * 60 * 60)} />);
    expect(screen.getByText('Trading Window Closing')).toBeInTheDocument();

    // Test warning level (< 1 hour)
    rerender(<TradingWindowDisplay expiresAt={now + (45 * 60)} />);
    expect(screen.getByText('Trading Closes Soon!')).toBeInTheDocument();

    // Test critical level (< 30 minutes)
    rerender(<TradingWindowDisplay expiresAt={now + (20 * 60)} />);
    expect(screen.getByText('Trading Closes Very Soon!')).toBeInTheDocument();
  });

  it('should show expired state when time runs out', async () => {
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + 2; // 2 seconds

    const onExpire = jest.fn();
    render(<TradingWindowDisplay expiresAt={expiresAt} onExpire={onExpire} />);

    // Should show countdown
    expect(screen.getByText(/0h 0m 2s/)).toBeInTheDocument();

    // Advance time past expiration
    act(() => {
      jest.advanceTimersByTime(3000);
    });

    // Should show expired state
    await waitFor(() => {
      expect(screen.getByText('Trading Closed')).toBeInTheDocument();
      expect(screen.getByText(/Trading window has expired/)).toBeInTheDocument();
    });

    // Should call onExpire callback
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('should display meeting start reason correctly', () => {
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + (1 * 60 * 60); // 1 hour
    const meetingStartTime = expiresAt;

    render(
      <TradingWindowDisplay
        expiresAt={expiresAt}
        meetingStartTime={meetingStartTime}
        reason="meeting_start"
      />
    );

    expect(screen.getByText(/Trading closes when meeting starts/)).toBeInTheDocument();
  });

  it('should display meeting start reason correctly', () => {
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + (1 * 60 * 60); // 1 hour

    render(
      <TradingWindowDisplay
        expiresAt={expiresAt}
        reason="meeting_start"
      />
    );

    expect(screen.getByText(/Trading closes when meeting starts/)).toBeInTheDocument();
  });

  it('should format time correctly for different durations', () => {
    const now = Math.floor(Date.now() / 1000);

    // Test days
    const { rerender } = render(
      <TradingWindowDisplay expiresAt={now + (2 * 24 * 60 * 60)} />
    );
    expect(screen.getByText(/2d/)).toBeInTheDocument();

    // Test hours only
    rerender(<TradingWindowDisplay expiresAt={now + (5 * 60 * 60)} />);
    expect(screen.getByText(/5h 0m 0s/)).toBeInTheDocument();

    // Test minutes and seconds
    rerender(<TradingWindowDisplay expiresAt={now + (45 * 60 + 30)} />);
    expect(screen.getByText(/0h 45m 30s/)).toBeInTheDocument();
  });

  it('should show expiration date and time', () => {
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + (2 * 60 * 60); // 2 hours

    render(<TradingWindowDisplay expiresAt={expiresAt} />);

    // Should show "Closes:" text
    expect(screen.getByText(/Closes:/)).toBeInTheDocument();
  });

  it('should have proper accessibility attributes', () => {
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + (1 * 60 * 60);

    const { container } = render(<TradingWindowDisplay expiresAt={expiresAt} />);

    // Check for role="status" and aria-live
    const statusElement = container.querySelector('[role="status"]');
    expect(statusElement).toBeInTheDocument();
    expect(statusElement).toHaveAttribute('aria-live', 'polite');
    expect(statusElement).toHaveAttribute('aria-atomic', 'true');
  });
});
