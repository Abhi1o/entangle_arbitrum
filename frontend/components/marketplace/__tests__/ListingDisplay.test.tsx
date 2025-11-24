/**
 * ListingDisplay Component Tests
 * 
 * Tests for the listing display UI component.
 * Validates data display accuracy, order status indicators, and real-time updates.
 * 
 * Requirements: 6.1, 6.4
 * Task: 16. Test order display components
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ListingDisplay from '../ListingDisplay';
import type { Listing, CreatorTokenInfo } from '@/lib/marketplace-service';

// Mock the UI components
vi.mock('@/components/ui/card', () => ({
  Card: ({ children, className, ...props }: any) => (
    <div data-testid="card" className={className} {...props}>
      {children}
    </div>
  ),
  CardContent: ({ children, className }: any) => (
    <div data-testid="card-content" className={className}>
      {children}
    </div>
  ),
  CardHeader: ({ children }: any) => <div data-testid="card-header">{children}</div>,
  CardTitle: ({ children, className }: any) => (
    <h3 data-testid="card-title" className={className}>
      {children}
    </h3>
  ),
}));

vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, disabled, className, ...props }: any) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
      {...props}
    >
      {children}
    </button>
  ),
}));

vi.mock('lucide-react', () => ({
  Tag: () => <span data-testid="tag-icon">Tag</span>,
  X: () => <span data-testid="x-icon">X</span>,
}));

describe('ListingDisplay - Order Display Component Tests', () => {
  const mockCreatorToken: CreatorTokenInfo = {
    name: 'Test Token',
    symbol: 'TEST',
    tokenAddress: '0x1234567890123456789012345678901234567890',
    hasToken: true,
  };

  const mockActiveListing: Listing = {
    listingId: '0xabc123',
    tokenId: '42',
    seller: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
    price: '100.50',
    creatorToken: '0x1234567890123456789012345678901234567890',
    expiresAt: Math.floor(Date.now() / 1000) + 86400, // 24 hours from now
    isActive: true,
  };

  const mockExpiredListing: Listing = {
    ...mockActiveListing,
    expiresAt: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
  };

  const mockInactiveListing: Listing = {
    ...mockActiveListing,
    isActive: false,
  };

  const defaultProps = {
    listing: mockActiveListing,
    creatorToken: mockCreatorToken,
    isOwner: false,
    onBuyNow: vi.fn(),
    onCancelListing: vi.fn(),
    isLoading: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ============================================================================
  // TEST 1: Display No Active Listing State
  // ============================================================================

  it('should display "No active listing" when listing is null', () => {
    render(<ListingDisplay {...defaultProps} listing={null} />);

    expect(screen.getByText('No active listing')).toBeInTheDocument();
    expect(screen.getByTestId('tag-icon')).toBeInTheDocument();
  });

  it('should display "No active listing" when listing is inactive', () => {
    render(<ListingDisplay {...defaultProps} listing={mockInactiveListing} />);

    expect(screen.getByText('No active listing')).toBeInTheDocument();
  });

  it('should show owner-specific message when no listing and user is owner', () => {
    render(<ListingDisplay {...defaultProps} listing={null} isOwner={true} />);

    expect(screen.getByText('No active listing')).toBeInTheDocument();
    expect(screen.getByText('List your NFT to start receiving offers')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 2: Display Active Listing Data Correctly
  // ============================================================================

  it('should display listing price correctly', () => {
    render(<ListingDisplay {...defaultProps} />);

    expect(screen.getByText('100.50')).toBeInTheDocument();
    expect(screen.getByText('TEST')).toBeInTheDocument();
    expect(screen.getByText('Listing Price')).toBeInTheDocument();
  });

  it('should display seller address correctly', () => {
    render(<ListingDisplay {...defaultProps} />);

    expect(screen.getByText('Seller')).toBeInTheDocument();
    // Check for truncated address format
    expect(screen.getByText(/0x742d/)).toBeInTheDocument();
    expect(screen.getByText(/0bEb/)).toBeInTheDocument();
  });

  it('should display expiration time correctly', () => {
    render(<ListingDisplay {...defaultProps} />);

    expect(screen.getByText('Expires')).toBeInTheDocument();
    
    // Check that the time element exists with proper datetime attribute
    const timeElement = screen.getByText((content, element) => {
      return element?.tagName.toLowerCase() === 'time';
    });
    expect(timeElement).toBeInTheDocument();
    expect(timeElement).toHaveAttribute('dateTime');
  });

  it('should display "Listed for Sale" title', () => {
    render(<ListingDisplay {...defaultProps} />);

    expect(screen.getByText('Listed for Sale')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 3: Order Status Indicators
  // ============================================================================

  it('should show "Available Now" status for non-owner', () => {
    render(<ListingDisplay {...defaultProps} isOwner={false} />);

    expect(screen.getByText('Available Now')).toBeInTheDocument();
    expect(screen.getByText('Instant Purchase')).toBeInTheDocument();
  });

  it('should not show "Available Now" status for owner', () => {
    render(<ListingDisplay {...defaultProps} isOwner={true} />);

    expect(screen.queryByText('Available Now')).not.toBeInTheDocument();
    expect(screen.queryByText('Instant Purchase')).not.toBeInTheDocument();
  });

  it('should apply correct styling for active listing', () => {
    render(<ListingDisplay {...defaultProps} />);

    const card = screen.getByTestId('card');
    expect(card).toHaveClass('border-primary/20');
    expect(card).toHaveClass('bg-primary/5');
  });

  it('should apply dashed border for no listing state', () => {
    render(<ListingDisplay {...defaultProps} listing={null} />);

    const card = screen.getByTestId('card');
    expect(card).toHaveClass('border-dashed');
  });

  // ============================================================================
  // TEST 4: Action Buttons - Owner View
  // ============================================================================

  it('should show "Cancel Listing" button for owner', () => {
    render(<ListingDisplay {...defaultProps} isOwner={true} />);

    const cancelButton = screen.getByRole('button', { name: /Cancel NFT listing/i });
    expect(cancelButton).toBeInTheDocument();
    expect(cancelButton).toHaveTextContent('Cancel Listing');
  });

  it('should call onCancelListing when cancel button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnCancelListing = vi.fn();
    
    render(
      <ListingDisplay
        {...defaultProps}
        isOwner={true}
        onCancelListing={mockOnCancelListing}
      />
    );

    const cancelButton = screen.getByRole('button', { name: /Cancel NFT listing/i });
    await user.click(cancelButton);

    expect(mockOnCancelListing).toHaveBeenCalledTimes(1);
  });

  it('should disable cancel button when loading', () => {
    render(<ListingDisplay {...defaultProps} isOwner={true} isLoading={true} />);

    const cancelButton = screen.getByRole('button', { name: /Cancel NFT listing/i });
    expect(cancelButton).toBeDisabled();
    expect(cancelButton).toHaveTextContent('Cancelling...');
  });

  // ============================================================================
  // TEST 5: Action Buttons - Buyer View
  // ============================================================================

  it('should show "Buy Now" button for non-owner', () => {
    render(<ListingDisplay {...defaultProps} isOwner={false} />);

    const buyButton = screen.getByRole('button', { name: /Buy NFT now for 100.50 TEST/i });
    expect(buyButton).toBeInTheDocument();
    expect(buyButton).toHaveTextContent('Buy Now for 100.50 TEST');
  });

  it('should call onBuyNow when buy button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnBuyNow = vi.fn();
    
    render(
      <ListingDisplay
        {...defaultProps}
        isOwner={false}
        onBuyNow={mockOnBuyNow}
      />
    );

    const buyButton = screen.getByRole('button', { name: /Buy NFT now/i });
    await user.click(buyButton);

    expect(mockOnBuyNow).toHaveBeenCalledTimes(1);
  });

  it('should disable buy button when loading', () => {
    render(<ListingDisplay {...defaultProps} isOwner={false} isLoading={true} />);

    const buyButton = screen.getByRole('button', { name: /Buy NFT now/i });
    expect(buyButton).toBeDisabled();
    expect(buyButton).toHaveTextContent('Processing...');
  });

  // ============================================================================
  // TEST 6: Real-time Updates - Price Changes
  // ============================================================================

  it('should update displayed price when listing prop changes', () => {
    const { rerender } = render(<ListingDisplay {...defaultProps} />);

    expect(screen.getByText('100.50')).toBeInTheDocument();

    const updatedListing = { ...mockActiveListing, price: '250.75' };
    rerender(<ListingDisplay {...defaultProps} listing={updatedListing} />);

    expect(screen.queryByText('100.50')).not.toBeInTheDocument();
    expect(screen.getByText('250.75')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 7: Real-time Updates - Status Changes
  // ============================================================================

  it('should update display when listing becomes inactive', () => {
    const { rerender } = render(<ListingDisplay {...defaultProps} />);

    expect(screen.getByText('Listed for Sale')).toBeInTheDocument();
    expect(screen.getByText('100.50')).toBeInTheDocument();

    rerender(<ListingDisplay {...defaultProps} listing={mockInactiveListing} />);

    expect(screen.queryByText('Listed for Sale')).not.toBeInTheDocument();
    expect(screen.getByText('No active listing')).toBeInTheDocument();
  });

  it('should update display when listing changes from null to active', () => {
    const { rerender } = render(<ListingDisplay {...defaultProps} listing={null} />);

    expect(screen.getByText('No active listing')).toBeInTheDocument();

    rerender(<ListingDisplay {...defaultProps} listing={mockActiveListing} />);

    expect(screen.queryByText('No active listing')).not.toBeInTheDocument();
    expect(screen.getByText('Listed for Sale')).toBeInTheDocument();
    expect(screen.getByText('100.50')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 8: Real-time Updates - Expiration Time
  // ============================================================================

  it('should update expiration time when listing prop changes', () => {
    const { rerender } = render(<ListingDisplay {...defaultProps} />);

    const initialTime = screen.getByText((content, element) => {
      return element?.tagName.toLowerCase() === 'time';
    });
    const initialDateTime = initialTime.getAttribute('dateTime');

    const newExpiresAt = Math.floor(Date.now() / 1000) + 172800; // 48 hours from now
    const updatedListing = { ...mockActiveListing, expiresAt: newExpiresAt };
    rerender(<ListingDisplay {...defaultProps} listing={updatedListing} />);

    const updatedTime = screen.getByText((content, element) => {
      return element?.tagName.toLowerCase() === 'time';
    });
    const updatedDateTime = updatedTime.getAttribute('dateTime');

    expect(updatedDateTime).not.toBe(initialDateTime);
  });

  // ============================================================================
  // TEST 9: Accessibility - ARIA Labels
  // ============================================================================

  it('should have proper ARIA labels for regions', () => {
    render(<ListingDisplay {...defaultProps} />);

    const region = screen.getByRole('region', { name: /Active NFT listing/i });
    expect(region).toBeInTheDocument();
  });

  it('should have proper ARIA label for no listing state', () => {
    render(<ListingDisplay {...defaultProps} listing={null} />);

    const region = screen.getByRole('region', { name: /NFT listing status/i });
    expect(region).toBeInTheDocument();
  });

  it('should have proper ARIA label for seller address', () => {
    render(<ListingDisplay {...defaultProps} />);

    const sellerAddress = screen.getByLabelText(/Seller address:/i);
    expect(sellerAddress).toBeInTheDocument();
  });

  it('should have proper ARIA label for buy button', () => {
    render(<ListingDisplay {...defaultProps} isOwner={false} />);

    const buyButton = screen.getByLabelText(/Buy NFT now for 100.50 TEST/i);
    expect(buyButton).toBeInTheDocument();
  });

  it('should have proper ARIA label for cancel button', () => {
    render(<ListingDisplay {...defaultProps} isOwner={true} />);

    const cancelButton = screen.getByLabelText(/Cancel NFT listing/i);
    expect(cancelButton).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 10: Accessibility - Semantic HTML
  // ============================================================================

  it('should use time element with datetime attribute for expiration', () => {
    render(<ListingDisplay {...defaultProps} />);

    const timeElement = screen.getByText((content, element) => {
      return element?.tagName.toLowerCase() === 'time';
    });
    
    expect(timeElement).toBeInTheDocument();
    expect(timeElement).toHaveAttribute('dateTime');
    
    const dateTimeValue = timeElement.getAttribute('dateTime');
    expect(dateTimeValue).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/); // ISO format
  });

  // ============================================================================
  // TEST 11: Token Symbol Display
  // ============================================================================

  it('should display correct token symbol from creatorToken prop', () => {
    render(<ListingDisplay {...defaultProps} />);

    expect(screen.getByText('TEST')).toBeInTheDocument();
  });

  it('should update token symbol when creatorToken prop changes', () => {
    const { rerender } = render(<ListingDisplay {...defaultProps} />);

    expect(screen.getByText('TEST')).toBeInTheDocument();

    const newCreatorToken = { ...mockCreatorToken, symbol: 'NEW' };
    rerender(<ListingDisplay {...defaultProps} creatorToken={newCreatorToken} />);

    expect(screen.queryByText('TEST')).not.toBeInTheDocument();
    expect(screen.getByText('NEW')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 12: Loading State Consistency
  // ============================================================================

  it('should maintain data display during loading state', () => {
    render(<ListingDisplay {...defaultProps} isLoading={true} />);

    // Data should still be visible
    expect(screen.getByText('100.50')).toBeInTheDocument();
    expect(screen.getByText('TEST')).toBeInTheDocument();
    expect(screen.getByText('Listed for Sale')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 13: Multiple Listings - Different Prices
  // ============================================================================

  it('should correctly display different price formats', () => {
    const testCases = [
      { price: '0.01', expected: '0.01' },
      { price: '1000', expected: '1000' },
      { price: '999.999999', expected: '999.999999' },
      { price: '1.5', expected: '1.5' },
    ];

    testCases.forEach(({ price, expected }) => {
      const listing = { ...mockActiveListing, price };
      const { unmount } = render(<ListingDisplay {...defaultProps} listing={listing} />);
      
      expect(screen.getByText(expected)).toBeInTheDocument();
      
      unmount();
    });
  });

  // ============================================================================
  // TEST 14: Edge Cases - Very Long Addresses
  // ============================================================================

  it('should truncate seller address correctly', () => {
    const longAddress = '0x1234567890123456789012345678901234567890';
    const listing = { ...mockActiveListing, seller: longAddress };
    
    render(<ListingDisplay {...defaultProps} listing={listing} />);

    // Should show first 6 and last 4 characters
    expect(screen.getByText(/0x1234/)).toBeInTheDocument();
    expect(screen.getByText(/7890/)).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 15: Hover and Transition Effects
  // ============================================================================

  it('should have hover and transition classes on card', () => {
    render(<ListingDisplay {...defaultProps} />);

    const card = screen.getByTestId('card');
    expect(card).toHaveClass('transition-shadow');
    expect(card).toHaveClass('hover:shadow-md');
  });

  it('should have transition classes on buttons', () => {
    render(<ListingDisplay {...defaultProps} isOwner={false} />);

    const buyButton = screen.getByRole('button', { name: /Buy NFT now/i });
    expect(buyButton).toHaveClass('transition-all');
    expect(buyButton).toHaveClass('hover:scale-[1.02]');
  });
});
