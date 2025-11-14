/**
 * Marketplace Trading Window Expiration Test
 * 
 * This test verifies that the marketplace section is properly hidden
 * when the trading window expires.
 * 
 * Requirements: 9.4, 9.5
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import MarketplaceSection from '@/components/marketplace/MarketplaceSection';

// Mock all the dependencies
jest.mock('@/lib/marketplace-service', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    getInstance: jest.fn(),
    initialize: jest.fn(),
    isInitialized: jest.fn(() => true),
  })),
  MarketplaceError: class MarketplaceError extends Error {},
}));

jest.mock('@/lib/contract/creator-token-service', () => ({
  CreatorTokenService: {
    getInstance: jest.fn(() => ({
      initializeReadOnly: jest.fn(),
      getCompleteCreatorInfo: jest.fn(() => Promise.resolve({
        hasToken: true,
        name: 'Test Token',
        symbol: 'TEST',
        tokenAddress: '0x1234567890123456789012345678901234567890',
        hasPool: true,
        pool: {
          priceFormatted: '0.001',
          tokenReserve: '1000',
          nativeReserve: '1',
        }
      }))
    }))
  }
}));

jest.mock('@/hooks/use-marketplace-data', () => ({
  useMarketplaceData: jest.fn((options) => {
    const now = Math.floor(Date.now() / 1000);
    const isActive = now < options.auctionEndTime;
    
    return {
      listing: null,
      offers: [],
      tradeHistory: [],
      tradingWindow: {
        expiresAt: options.auctionEndTime,
        isActive: isActive,
        timeRemaining: Math.max(0, (options.auctionEndTime - now) * 1000),
        reason: isActive ? 'meeting_start' : 'expired'
      },
      userTokenBalance: '100',
      isLoading: false,
      isRefreshing: false,
      error: null,
      refresh: jest.fn(),
      refreshListing: jest.fn(),
      refreshOffers: jest.fn(),
      refreshHistory: jest.fn(),
      refreshBalance: jest.fn(),
      clearCache: jest.fn(),
      loadMoreHistory: jest.fn(),
      hasMoreHistory: false
    };
  })
}));

jest.mock('@/hooks/use-transaction-state', () => ({
  useTransactionState: jest.fn(() => ({
    state: 'idle',
    metadata: {},
    isLoading: false,
    execute: jest.fn(),
    retry: jest.fn(),
    reset: jest.fn()
  }))
}));

// Mock UI components
jest.mock('@/components/ui/card', () => ({
  Card: ({ children, className, ...props }: any) => (
    <div className={className} data-testid="card" {...props}>{children}</div>
  ),
  CardContent: ({ children, ...props }: any) => <div data-testid="card-content" {...props}>{children}</div>,
  CardHeader: ({ children, ...props }: any) => <div data-testid="card-header" {...props}>{children}</div>,
  CardTitle: ({ children, ...props }: any) => <h3 data-testid="card-title" {...props}>{children}</h3>,
}));

jest.mock('@/components/ui/button', () => ({
  Button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
}));

jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children, ...props }: any) => <span {...props}>{children}</span>,
}));

// Mock all marketplace sub-components
jest.mock('@/components/marketplace/TradingWindowDisplay', () => ({
  __esModule: true,
  default: () => <div data-testid="trading-window-display">Trading Window</div>
}));

jest.mock('@/components/marketplace/ListingDisplay', () => ({
  __esModule: true,
  default: () => <div data-testid="listing-display">Listing</div>
}));

jest.mock('@/components/marketplace/OffersDisplay', () => ({
  __esModule: true,
  default: () => <div data-testid="offers-display">Offers</div>
}));

jest.mock('@/components/marketplace/MarketDataDisplay', () => ({
  __esModule: true,
  default: () => <div data-testid="market-data-display">Market Data</div>
}));

jest.mock('@/components/marketplace/TradeHistoryTable', () => ({
  __esModule: true,
  default: () => <div data-testid="trade-history-table">Trade History</div>
}));

jest.mock('@/components/marketplace/TransactionStateManager', () => ({
  __esModule: true,
  default: () => <div data-testid="transaction-state-manager">Transaction State</div>
}));

jest.mock('@/components/marketplace/ListForSaleModal', () => ({
  __esModule: true,
  default: () => <div data-testid="list-for-sale-modal">List For Sale Modal</div>
}));

jest.mock('@/components/marketplace/MakeOfferModal', () => ({
  __esModule: true,
  default: () => <div data-testid="make-offer-modal">Make Offer Modal</div>
}));

jest.mock('@/components/marketplace/BuyNowModal', () => ({
  __esModule: true,
  default: () => <div data-testid="buy-now-modal">Buy Now Modal</div>
}));

jest.mock('@/components/marketplace/AcceptOfferModal', () => ({
  __esModule: true,
  default: () => <div data-testid="accept-offer-modal">Accept Offer Modal</div>
}));

jest.mock('@/components/marketplace/BatchWithdrawModal', () => ({
  __esModule: true,
  default: () => <div data-testid="batch-withdraw-modal">Batch Withdraw Modal</div>
}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  }
}));

describe('MarketplaceSection - Trading Window Expiration', () => {
  const mockProps = {
    tokenId: '1',
    auctionId: '1',
    creatorToken: {
      address: '0x1234567890123456789012345678901234567890' as `0x${string}`,
      name: 'Test Token',
      symbol: 'TEST',
      decimals: 18
    },
    creatorAddress: '0x1234567890123456789012345678901234567890',
    userAddress: '0x9876543210987654321098765432109876543210',
    nftOwnerAddress: '0x9876543210987654321098765432109876543210',
    isConnected: true
  };

  it('should show marketplace when trading window is active', () => {
    const now = Math.floor(Date.now() / 1000);
    const futureTime = now + (2 * 60 * 60); // 2 hours in the future

    render(
      <MarketplaceSection
        {...mockProps}
        auctionEndTime={futureTime}
        meetingStartTime={futureTime + (24 * 60 * 60)}
      />
    );

    // Should show marketplace components
    expect(screen.getByText('NFT Marketplace')).toBeInTheDocument();
    expect(screen.queryByText('Trading Closed')).not.toBeInTheDocument();
  });

  it('should hide marketplace and show "Trading Closed" message when trading window expires', () => {
    const now = Math.floor(Date.now() / 1000);
    const pastTime = now - (1 * 60 * 60); // 1 hour in the past

    render(
      <MarketplaceSection
        {...mockProps}
        auctionEndTime={pastTime}
        meetingStartTime={pastTime}
      />
    );

    // Should show "Trading Closed" message
    expect(screen.getByText('Trading Closed')).toBeInTheDocument();
    expect(screen.getByText(/The trading window for this NFT has expired/)).toBeInTheDocument();
    
    // Should NOT show marketplace components
    expect(screen.queryByTestId('listing-display')).not.toBeInTheDocument();
    expect(screen.queryByTestId('offers-display')).not.toBeInTheDocument();
  });

  it('should show appropriate message when meeting has started', () => {
    const now = Math.floor(Date.now() / 1000);
    const pastTime = now - (30 * 60); // 30 minutes in the past

    render(
      <MarketplaceSection
        {...mockProps}
        auctionEndTime={pastTime}
        meetingStartTime={pastTime}
      />
    );

    // Should show expired message
    expect(screen.getByText('Trading Closed')).toBeInTheDocument();
    expect(screen.getByText(/The trading window for this NFT has expired/)).toBeInTheDocument();
  });

  it('should show trading active when auction ended more than 24 hours ago but meeting not started', () => {
    const now = Math.floor(Date.now() / 1000);
    const auctionEndTime = now - (25 * 60 * 60); // 25 hours ago
    const meetingStartTime = now + (24 * 60 * 60); // Meeting is tomorrow

    render(
      <MarketplaceSection
        {...mockProps}
        auctionEndTime={auctionEndTime}
        meetingStartTime={meetingStartTime}
      />
    );

    // Should show trading active (no 24-hour limit, only meeting start matters)
    expect(screen.queryByText('Trading Closed')).not.toBeInTheDocument();
  });

  it('should not show marketplace when user is not connected', () => {
    const now = Math.floor(Date.now() / 1000);
    const futureTime = now + (2 * 60 * 60);

    render(
      <MarketplaceSection
        {...mockProps}
        auctionEndTime={futureTime}
        meetingStartTime={futureTime + (24 * 60 * 60)}
        isConnected={false}
      />
    );

    // Should show connection message
    expect(screen.getByText(/Connect your wallet to access the marketplace/)).toBeInTheDocument();
  });
});
