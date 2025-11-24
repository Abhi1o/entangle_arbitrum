/**
 * OffersDisplay Component Tests
 * 
 * Tests for the offers display UI component.
 * Validates data display accuracy, order status indicators, and real-time updates.
 * 
 * Requirements: 6.1, 6.4
 * Task: 16. Test order display components
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OffersDisplay from '../OffersDisplay';
import type { Offer, CreatorTokenInfo } from '@/lib/marketplace-service';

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
  Button: ({ children, onClick, disabled, className, size, variant, ...props }: any) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
      data-size={size}
      data-variant={variant}
      {...props}
    >
      {children}
    </button>
  ),
}));

vi.mock('lucide-react', () => ({
  TrendingUp: () => <span data-testid="trending-up-icon">TrendingUp</span>,
  Check: () => <span data-testid="check-icon">Check</span>,
  X: () => <span data-testid="x-icon">X</span>,
  ChevronDown: () => <span data-testid="chevron-down-icon">ChevronDown</span>,
  ChevronUp: () => <span data-testid="chevron-up-icon">ChevronUp</span>,
  RefreshCw: () => <span data-testid="refresh-icon">RefreshCw</span>,
}));

describe('OffersDisplay - Order Display Component Tests', () => {
  const mockCreatorToken: CreatorTokenInfo = {
    name: 'Test Token',
    symbol: 'TEST',
    tokenAddress: '0x1234567890123456789012345678901234567890',
    hasToken: true,
  };

  const now = Math.floor(Date.now() / 1000);

  const mockActiveOffers: Offer[] = [
    {
      offerId: '0xoffer1',
      tokenId: '42',
      buyer: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
      amount: '150.00',
      creatorToken: '0x1234567890123456789012345678901234567890',
      expiresAt: now + 86400, // 24 hours from now
      active: true,
      timestamp: now - 3600, // 1 hour ago
    },
    {
      offerId: '0xoffer2',
      tokenId: '42',
      buyer: '0x8626f6940E2eb28930eFb4CeF49B2d1F2C9C1199',
      amount: '100.00',
      creatorToken: '0x1234567890123456789012345678901234567890',
      expiresAt: now + 86400,
      active: true,
      timestamp: now - 7200, // 2 hours ago
    },
    {
      offerId: '0xoffer3',
      tokenId: '42',
      buyer: '0xdD2FD4581271e230360230F9337D5c0430Bf44C0',
      amount: '75.50',
      creatorToken: '0x1234567890123456789012345678901234567890',
      expiresAt: now + 86400,
      active: true,
      timestamp: now - 10800, // 3 hours ago
    },
  ];

  const mockExpiredOffer: Offer = {
    offerId: '0xexpired',
    tokenId: '42',
    buyer: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
    amount: '200.00',
    creatorToken: '0x1234567890123456789012345678901234567890',
    expiresAt: now - 3600, // 1 hour ago
    active: true,
    timestamp: now - 90000,
  };

  const defaultProps = {
    offers: mockActiveOffers,
    creatorToken: mockCreatorToken,
    isOwner: false,
    userAddress: null,
    onAcceptOffer: vi.fn(),
    onMakeOffer: vi.fn(),
    onCancelOffer: vi.fn(),
    onWithdrawOffer: vi.fn(),
    isLoading: false,
    initialDisplayCount: 5,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ============================================================================
  // TEST 1: Display No Offers State
  // ============================================================================

  it('should display "No offers yet" when offers array is empty', () => {
    render(<OffersDisplay {...defaultProps} offers={[]} />);

    expect(screen.getByText('No offers yet')).toBeInTheDocument();
    // There are multiple trending-up icons (one in title, one in empty state)
    expect(screen.getAllByTestId('trending-up-icon').length).toBeGreaterThanOrEqual(1);
  });

  it('should show non-owner message when no offers', () => {
    render(<OffersDisplay {...defaultProps} offers={[]} isOwner={false} />);

    expect(screen.getByText('Be the first to make an offer!')).toBeInTheDocument();
  });

  it('should not show "Make Offer" button for owner', () => {
    render(<OffersDisplay {...defaultProps} offers={[]} isOwner={true} />);

    expect(screen.queryByRole('button', { name: /Make an offer/i })).not.toBeInTheDocument();
  });

  // ============================================================================
  // TEST 2: Display Offers Count
  // ============================================================================

  it('should display correct offers count in title', () => {
    render(<OffersDisplay {...defaultProps} />);

    expect(screen.getByText('Offers (3)')).toBeInTheDocument();
  });

  it('should update count when offers change', () => {
    const { rerender } = render(<OffersDisplay {...defaultProps} />);

    expect(screen.getByText('Offers (3)')).toBeInTheDocument();

    rerender(<OffersDisplay {...defaultProps} offers={[mockActiveOffers[0]]} />);

    expect(screen.getByText('Offers (1)')).toBeInTheDocument();
  });

  it('should show zero count when no offers', () => {
    render(<OffersDisplay {...defaultProps} offers={[]} />);

    expect(screen.getByText('Offers (0)')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 3: Display Offer Data Correctly
  // ============================================================================

  it('should display offer amounts correctly', () => {
    render(<OffersDisplay {...defaultProps} />);

    expect(screen.getByText('150.00')).toBeInTheDocument();
    expect(screen.getByText('100.00')).toBeInTheDocument();
    expect(screen.getByText('75.50')).toBeInTheDocument();
  });

  it('should display token symbol for each offer', () => {
    render(<OffersDisplay {...defaultProps} />);

    const symbols = screen.getAllByText('TEST');
    expect(symbols.length).toBeGreaterThanOrEqual(3);
  });

  it('should display buyer addresses in truncated format', () => {
    render(<OffersDisplay {...defaultProps} />);

    // Check for truncated addresses
    expect(screen.getByText(/0x742d/)).toBeInTheDocument();
    expect(screen.getByText(/0x8626/)).toBeInTheDocument();
    expect(screen.getByText(/0xdD2F/)).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 4: Order Status Indicators - Highest Offer
  // ============================================================================

  it('should mark first offer as "Highest"', () => {
    render(<OffersDisplay {...defaultProps} />);

    const highestBadge = screen.getByLabelText('Highest offer');
    expect(highestBadge).toBeInTheDocument();
    expect(highestBadge).toHaveTextContent('Highest');
  });

  it('should apply special styling to highest offer', () => {
    render(<OffersDisplay {...defaultProps} />);

    const offersList = screen.getByRole('list');
    const firstOffer = offersList.querySelector('[role="listitem"]');
    
    expect(firstOffer).toHaveClass('border-primary/30');
    expect(firstOffer).toHaveClass('bg-primary/5');
  });

  // ============================================================================
  // TEST 5: Order Status Indicators - Expired Offers
  // ============================================================================

  it('should mark expired offers with "Expired" badge', () => {
    render(<OffersDisplay {...defaultProps} offers={[mockExpiredOffer]} />);

    const expiredBadge = screen.getByLabelText('Expired offer');
    expect(expiredBadge).toBeInTheDocument();
    expect(expiredBadge).toHaveTextContent('Expired');
  });

  it('should apply destructive styling to expired offers', () => {
    render(<OffersDisplay {...defaultProps} offers={[mockExpiredOffer]} />);

    const offersList = screen.getByRole('list');
    const expiredOffer = offersList.querySelector('[role="listitem"]');
    
    expect(expiredOffer).toHaveClass('border-destructive/30');
    expect(expiredOffer).toHaveClass('bg-destructive/5');
  });

  it('should display expiration date for expired offers', () => {
    render(<OffersDisplay {...defaultProps} offers={[mockExpiredOffer]} />);

    expect(screen.getByText(/Expired on/i)).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 6: Action Buttons - Owner View (Accept Offer)
  // ============================================================================

  it('should show "Accept" button for owner on active offers', () => {
    render(<OffersDisplay {...defaultProps} isOwner={true} />);

    const acceptButtons = screen.getAllByRole('button', { name: /Accept offer/i });
    expect(acceptButtons.length).toBe(3); // One for each active offer
  });

  it('should call onAcceptOffer with correct offerId when clicked', async () => {
    const user = userEvent.setup();
    const mockOnAcceptOffer = vi.fn();
    
    render(
      <OffersDisplay
        {...defaultProps}
        isOwner={true}
        onAcceptOffer={mockOnAcceptOffer}
      />
    );

    const acceptButtons = screen.getAllByRole('button', { name: /Accept offer/i });
    await user.click(acceptButtons[0]);

    expect(mockOnAcceptOffer).toHaveBeenCalledWith('0xoffer1');
  });

  it('should not show accept button for expired offers', () => {
    render(
      <OffersDisplay
        {...defaultProps}
        offers={[mockExpiredOffer]}
        isOwner={true}
      />
    );

    expect(screen.queryByRole('button', { name: /Accept offer/i })).not.toBeInTheDocument();
  });

  it('should disable accept button when loading', () => {
    render(<OffersDisplay {...defaultProps} isOwner={true} isLoading={true} />);

    const acceptButtons = screen.getAllByRole('button', { name: /Accept offer/i });
    acceptButtons.forEach(button => {
      expect(button).toBeDisabled();
    });
  });

  // ============================================================================
  // TEST 7: Action Buttons - Offer Creator View (Cancel Offer)
  // ============================================================================

  it('should show "Cancel" button for offer creator on active offers', () => {
    const userAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb';
    render(
      <OffersDisplay
        {...defaultProps}
        userAddress={userAddress}
        isOwner={false}
      />
    );

    const cancelButton = screen.getByRole('button', { name: /Cancel your offer/i });
    expect(cancelButton).toBeInTheDocument();
  });

  it('should call onCancelOffer with correct offerId when clicked', async () => {
    const user = userEvent.setup();
    const mockOnCancelOffer = vi.fn();
    const userAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb';
    
    render(
      <OffersDisplay
        {...defaultProps}
        userAddress={userAddress}
        onCancelOffer={mockOnCancelOffer}
      />
    );

    const cancelButton = screen.getByRole('button', { name: /Cancel your offer/i });
    await user.click(cancelButton);

    expect(mockOnCancelOffer).toHaveBeenCalledWith('0xoffer1');
  });

  it('should show "Withdraw" button for expired offers from user', () => {
    const userAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb';
    render(
      <OffersDisplay
        {...defaultProps}
        offers={[mockExpiredOffer]}
        userAddress={userAddress}
      />
    );

    const withdrawButton = screen.getByRole('button', { name: /Withdraw expired offer/i });
    expect(withdrawButton).toBeInTheDocument();
  });

  it('should call onWithdrawOffer when withdraw button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnWithdrawOffer = vi.fn();
    const userAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb';
    
    render(
      <OffersDisplay
        {...defaultProps}
        offers={[mockExpiredOffer]}
        userAddress={userAddress}
        onWithdrawOffer={mockOnWithdrawOffer}
      />
    );

    const withdrawButton = screen.getByRole('button', { name: /Withdraw expired offer/i });
    await user.click(withdrawButton);

    expect(mockOnWithdrawOffer).toHaveBeenCalledWith('0xexpired');
  });

  // ============================================================================
  // TEST 8: Action Buttons - Make Offer Button
  // ============================================================================

  it('should show "Make Offer" button for non-owner', () => {
    render(<OffersDisplay {...defaultProps} isOwner={false} />);

    const makeOfferButton = screen.getByRole('button', { name: /Make an offer on this NFT/i });
    expect(makeOfferButton).toBeInTheDocument();
  });

  it('should call onMakeOffer when make offer button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnMakeOffer = vi.fn();
    
    render(
      <OffersDisplay
        {...defaultProps}
        isOwner={false}
        onMakeOffer={mockOnMakeOffer}
      />
    );

    const makeOfferButton = screen.getByRole('button', { name: /Make an offer on this NFT/i });
    await user.click(makeOfferButton);

    expect(mockOnMakeOffer).toHaveBeenCalledTimes(1);
  });

  it('should disable make offer button when loading', () => {
    render(<OffersDisplay {...defaultProps} isOwner={false} isLoading={true} />);

    const makeOfferButton = screen.getByRole('button', { name: /Make an offer on this NFT/i });
    expect(makeOfferButton).toBeDisabled();
  });

  // ============================================================================
  // TEST 9: Pagination - Show More/Less
  // ============================================================================

  it('should show "Show More" button when offers exceed initialDisplayCount', () => {
    const manyOffers = Array.from({ length: 10 }, (_, i) => ({
      ...mockActiveOffers[0],
      offerId: `0xoffer${i}`,
      amount: `${100 + i}.00`,
    }));

    render(<OffersDisplay {...defaultProps} offers={manyOffers} initialDisplayCount={5} />);

    const showMoreButton = screen.getByRole('button', { name: /Show 5 more offers/i });
    expect(showMoreButton).toBeInTheDocument();
  });

  it('should not show "Show More" button when offers are within limit', () => {
    render(<OffersDisplay {...defaultProps} offers={mockActiveOffers} initialDisplayCount={5} />);

    expect(screen.queryByRole('button', { name: /Show.*more offers/i })).not.toBeInTheDocument();
  });

  it('should expand to show all offers when "Show More" is clicked', async () => {
    const user = userEvent.setup();
    const manyOffers = Array.from({ length: 10 }, (_, i) => ({
      ...mockActiveOffers[0],
      offerId: `0xoffer${i}`,
      amount: `${100 + i}.00`,
    }));

    render(<OffersDisplay {...defaultProps} offers={manyOffers} initialDisplayCount={5} />);

    // Initially should show 5 offers
    let offerItems = screen.getAllByRole('listitem');
    expect(offerItems.length).toBe(5);

    const showMoreButton = screen.getByRole('button', { name: /Show 5 more offers/i });
    await user.click(showMoreButton);

    // Should now show all 10 offers
    offerItems = screen.getAllByRole('listitem');
    expect(offerItems.length).toBe(10);

    // Button should change to "Show fewer offers" (actual aria-label)
    expect(screen.getByRole('button', { name: /Show fewer offers/i })).toBeInTheDocument();
  });

  it('should collapse to initial count when "Show Less" is clicked', async () => {
    const user = userEvent.setup();
    const manyOffers = Array.from({ length: 10 }, (_, i) => ({
      ...mockActiveOffers[0],
      offerId: `0xoffer${i}`,
      amount: `${100 + i}.00`,
    }));

    render(<OffersDisplay {...defaultProps} offers={manyOffers} initialDisplayCount={5} />);

    // Expand first
    const showMoreButton = screen.getByRole('button', { name: /Show 5 more offers/i });
    await user.click(showMoreButton);

    let offerItems = screen.getAllByRole('listitem');
    expect(offerItems.length).toBe(10);

    // Then collapse
    const showLessButton = screen.getByRole('button', { name: /Show fewer offers/i });
    await user.click(showLessButton);

    offerItems = screen.getAllByRole('listitem');
    expect(offerItems.length).toBe(5);
  });

  // ============================================================================
  // TEST 10: Real-time Updates - New Offers
  // ============================================================================

  it('should update display when new offer is added', () => {
    const { rerender } = render(<OffersDisplay {...defaultProps} />);

    expect(screen.getByText('Offers (3)')).toBeInTheDocument();

    const newOffer: Offer = {
      offerId: '0xnew',
      tokenId: '42',
      buyer: '0xNewBuyer',
      amount: '200.00',
      creatorToken: '0x1234567890123456789012345678901234567890',
      expiresAt: now + 86400,
      active: true,
      timestamp: now,
    };

    rerender(<OffersDisplay {...defaultProps} offers={[...mockActiveOffers, newOffer]} />);

    expect(screen.getByText('Offers (4)')).toBeInTheDocument();
    expect(screen.getByText('200.00')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 11: Real-time Updates - Offer Removal
  // ============================================================================

  it('should update display when offer is removed', () => {
    const { rerender } = render(<OffersDisplay {...defaultProps} />);

    expect(screen.getByText('Offers (3)')).toBeInTheDocument();
    expect(screen.getByText('150.00')).toBeInTheDocument();

    rerender(<OffersDisplay {...defaultProps} offers={mockActiveOffers.slice(1)} />);

    expect(screen.getByText('Offers (2)')).toBeInTheDocument();
    expect(screen.queryByText('150.00')).not.toBeInTheDocument();
  });

  // ============================================================================
  // TEST 12: Real-time Updates - Offer Status Change
  // ============================================================================

  it('should update when offer becomes inactive', () => {
    const { rerender } = render(<OffersDisplay {...defaultProps} />);

    expect(screen.getByText('Offers (3)')).toBeInTheDocument();

    const inactiveOffers = mockActiveOffers.map((offer, i) => 
      i === 0 ? { ...offer, active: false } : offer
    );

    rerender(<OffersDisplay {...defaultProps} offers={inactiveOffers} />);

    // Should only show 2 active offers now
    expect(screen.getByText('Offers (2)')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 13: Real-time Updates - Amount Changes
  // ============================================================================

  it('should update displayed amounts when offers change', () => {
    const { rerender } = render(<OffersDisplay {...defaultProps} />);

    expect(screen.getByText('150.00')).toBeInTheDocument();

    const updatedOffers = mockActiveOffers.map((offer, i) => 
      i === 0 ? { ...offer, amount: '300.00' } : offer
    );

    rerender(<OffersDisplay {...defaultProps} offers={updatedOffers} />);

    expect(screen.queryByText('150.00')).not.toBeInTheDocument();
    expect(screen.getByText('300.00')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 14: Accessibility - ARIA Labels
  // ============================================================================

  it('should have proper ARIA labels for regions', () => {
    render(<OffersDisplay {...defaultProps} />);

    const region = screen.getByRole('region', { name: /NFT offers/i });
    expect(region).toBeInTheDocument();
  });

  it('should have proper ARIA label for offers list', () => {
    render(<OffersDisplay {...defaultProps} />);

    const list = screen.getByRole('list', { name: /List of offers/i });
    expect(list).toBeInTheDocument();
  });

  it('should have proper ARIA labels for each offer', () => {
    render(<OffersDisplay {...defaultProps} />);

    const firstOffer = screen.getByLabelText(/Offer 1: 150.00 TEST/i);
    expect(firstOffer).toBeInTheDocument();
  });

  it('should have proper ARIA label for accept button', () => {
    render(<OffersDisplay {...defaultProps} isOwner={true} />);

    const acceptButton = screen.getByLabelText(/Accept offer of 150.00 TEST/i);
    expect(acceptButton).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 15: Accessibility - Semantic HTML
  // ============================================================================

  it('should use time elements with datetime attributes', () => {
    render(<OffersDisplay {...defaultProps} />);

    const timeElements = screen.getAllByText((content, element) => {
      return element?.tagName.toLowerCase() === 'time';
    });
    
    expect(timeElements.length).toBeGreaterThan(0);
    timeElements.forEach(timeElement => {
      expect(timeElement).toHaveAttribute('dateTime');
    });
  });

  // ============================================================================
  // TEST 16: Filtering - Active vs Inactive Offers
  // ============================================================================

  it('should only display active offers', () => {
    const mixedOffers = [
      ...mockActiveOffers,
      { ...mockActiveOffers[0], offerId: '0xinactive', active: false },
    ];

    render(<OffersDisplay {...defaultProps} offers={mixedOffers} />);

    // Should still show count of 3 (only active)
    expect(screen.getByText('Offers (3)')).toBeInTheDocument();
    
    // Should have 3 list items
    const offerItems = screen.getAllByRole('listitem');
    expect(offerItems.length).toBe(3);
  });

  // ============================================================================
  // TEST 17: Timestamp Display
  // ============================================================================

  it('should display timestamp for offers with timestamp', () => {
    render(<OffersDisplay {...defaultProps} />);

    // Check that timestamps are rendered
    const timeElements = screen.getAllByText((content, element) => {
      return element?.tagName.toLowerCase() === 'time' && content.includes(':');
    });
    
    expect(timeElements.length).toBeGreaterThan(0);
  });

  it('should display "Recently" for offers without timestamp', () => {
    const offerWithoutTimestamp = {
      ...mockActiveOffers[0],
      timestamp: undefined,
    };

    render(<OffersDisplay {...defaultProps} offers={[offerWithoutTimestamp]} />);

    expect(screen.getByText('Recently')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 18: Edge Cases - Address Comparison
  // ============================================================================

  it('should handle case-insensitive address comparison for user offers', () => {
    const userAddress = '0x742D35CC6634C0532925A3B844BC9E7595F0BEB'; // Uppercase
    render(
      <OffersDisplay
        {...defaultProps}
        userAddress={userAddress}
      />
    );

    // Should still show cancel button even with different case
    const cancelButton = screen.getByRole('button', { name: /Cancel your offer/i });
    expect(cancelButton).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 19: Loading State Consistency
  // ============================================================================

  it('should maintain data display during loading state', () => {
    render(<OffersDisplay {...defaultProps} isLoading={true} />);

    // Data should still be visible
    expect(screen.getByText('150.00')).toBeInTheDocument();
    expect(screen.getByText('100.00')).toBeInTheDocument();
    expect(screen.getByText('Offers (3)')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 20: Multiple Price Formats
  // ============================================================================

  it('should correctly display different price formats', () => {
    const testOffers = [
      { ...mockActiveOffers[0], amount: '0.01' },
      { ...mockActiveOffers[1], amount: '1000' },
      { ...mockActiveOffers[2], amount: '999.999999' },
    ];

    render(<OffersDisplay {...defaultProps} offers={testOffers} />);

    expect(screen.getByText('0.01')).toBeInTheDocument();
    expect(screen.getByText('1000')).toBeInTheDocument();
    expect(screen.getByText('999.999999')).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 21: Hover and Transition Effects
  // ============================================================================

  it('should have transition classes on offer items', () => {
    render(<OffersDisplay {...defaultProps} />);

    const offerItems = screen.getAllByRole('listitem');
    offerItems.forEach(item => {
      expect(item).toHaveClass('transition-all');
      expect(item).toHaveClass('hover:shadow-sm');
    });
  });
});
