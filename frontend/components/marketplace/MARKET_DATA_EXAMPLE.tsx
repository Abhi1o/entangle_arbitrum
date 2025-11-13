/**
 * Market Data Display - Example Usage
 * 
 * This file demonstrates how to use the MarketDataDisplay and enhanced
 * TradeHistoryTable components in your application.
 */

import React from 'react';
import MarketDataDisplay from './MarketDataDisplay';
import TradeHistoryTable from './TradeHistoryTable';
import type { TradeHistory, Offer, CreatorTokenInfo } from '@/lib/marketplace-service';

// Example data
const exampleCreatorToken: CreatorTokenInfo = {
  address: '0x1234567890123456789012345678901234567890' as `0x${string}`,
  name: 'Creator Token',
  symbol: 'CREATOR',
  decimals: 18
};

const exampleTradeHistory: TradeHistory[] = [
  {
    tokenId: '1',
    seller: '0xabcdef1234567890abcdef1234567890abcdef12' as `0x${string}`,
    buyer: '0x1234567890abcdef1234567890abcdef12345678' as `0x${string}`,
    price: '1250.50',
    timestamp: Math.floor(Date.now() / 1000) - 86400, // 1 day ago
    transactionHash: '0xabc123...'
  },
  {
    tokenId: '1',
    seller: '0x9876543210fedcba9876543210fedcba98765432' as `0x${string}`,
    buyer: '0xabcdef1234567890abcdef1234567890abcdef12' as `0x${string}`,
    price: '1100.00',
    timestamp: Math.floor(Date.now() / 1000) - 172800, // 2 days ago
    transactionHash: '0xdef456...'
  },
  {
    tokenId: '1',
    seller: '0x1111111111111111111111111111111111111111' as `0x${string}`,
    buyer: '0x9876543210fedcba9876543210fedcba98765432' as `0x${string}`,
    price: '1000.00',
    timestamp: Math.floor(Date.now() / 1000) - 259200, // 3 days ago
    transactionHash: '0x789ghi...'
  }
];

const exampleOffers: Offer[] = [
  {
    offerId: '1',
    tokenId: '1',
    buyer: '0x2222222222222222222222222222222222222222' as `0x${string}`,
    creatorToken: exampleCreatorToken.address,
    amount: '1500.00',
    expiresAt: Math.floor(Date.now() / 1000) + 86400,
    active: true,
    timestamp: Math.floor(Date.now() / 1000) - 3600
  },
  {
    offerId: '2',
    tokenId: '1',
    buyer: '0x3333333333333333333333333333333333333333' as `0x${string}`,
    creatorToken: exampleCreatorToken.address,
    amount: '1400.00',
    expiresAt: Math.floor(Date.now() / 1000) + 86400,
    active: true,
    timestamp: Math.floor(Date.now() / 1000) - 7200
  },
  {
    offerId: '3',
    tokenId: '1',
    buyer: '0x4444444444444444444444444444444444444444' as `0x${string}`,
    creatorToken: exampleCreatorToken.address,
    amount: '1300.00',
    expiresAt: Math.floor(Date.now() / 1000) + 86400,
    active: true,
    timestamp: Math.floor(Date.now() / 1000) - 10800
  }
];

/**
 * Example Component showing Market Data and Analytics
 */
export default function MarketDataExample() {
  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Market Data & Analytics Example</h1>
      
      {/* Market Data Display */}
      <section>
        <h2 className="text-xl font-semibold mb-4">Market Analytics Dashboard</h2>
        <MarketDataDisplay
          tradeHistory={exampleTradeHistory}
          offers={exampleOffers}
          creatorToken={exampleCreatorToken}
        />
      </section>

      {/* Trade History Table */}
      <section>
        <h2 className="text-xl font-semibold mb-4">Trade History with Pagination</h2>
        <TradeHistoryTable
          trades={exampleTradeHistory}
          creatorToken={exampleCreatorToken}
          itemsPerPage={2} // Show 2 items per page for demo
        />
      </section>

      {/* Usage Notes */}
      <section className="mt-8 p-6 bg-muted rounded-lg">
        <h3 className="text-lg font-semibold mb-3">Usage Notes</h3>
        <ul className="space-y-2 text-sm">
          <li>
            <strong>Market Data Display:</strong> Shows key metrics including last sale price,
            highest offer, active offers count, and average price with trend indicators.
          </li>
          <li>
            <strong>Price Trends:</strong> Automatically calculates percentage change between
            consecutive sales and displays with color-coded indicators.
          </li>
          <li>
            <strong>Trade History:</strong> Paginated table showing all historical trades with
            links to blockchain explorer.
          </li>
          <li>
            <strong>Real-time Updates:</strong> Both components update automatically when new
            trades or offers occur through the event listener system.
          </li>
          <li>
            <strong>Responsive Design:</strong> Grid layout adapts from 2 columns on mobile to
            4 columns on desktop for optimal viewing.
          </li>
        </ul>
      </section>

      {/* Data Scenarios */}
      <section className="mt-8 p-6 bg-muted rounded-lg">
        <h3 className="text-lg font-semibold mb-3">Data Scenarios</h3>
        <div className="space-y-4 text-sm">
          <div>
            <h4 className="font-medium mb-1">Scenario 1: No Activity</h4>
            <p className="text-muted-foreground">
              When tradeHistory and offers are empty arrays, the MarketDataDisplay won't render
              (conditional in MarketplaceSection), and TradeHistoryTable shows "No trades yet".
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-1">Scenario 2: First Trade</h4>
            <p className="text-muted-foreground">
              With only one trade, last sale price is shown but no trend indicator appears
              (requires 2+ trades for comparison).
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-1">Scenario 3: Active Market</h4>
            <p className="text-muted-foreground">
              Multiple trades and offers display full analytics: trends, averages, and
              comprehensive market insights.
            </p>
          </div>
        </div>
      </section>

      {/* Integration Example */}
      <section className="mt-8 p-6 bg-muted rounded-lg">
        <h3 className="text-lg font-semibold mb-3">Integration in MarketplaceSection</h3>
        <pre className="text-xs bg-background p-4 rounded overflow-x-auto">
{`// In your MarketplaceSection component
{(tradeHistory.length > 0 || offers.length > 0) && (
  <MarketDataDisplay
    tradeHistory={tradeHistory}
    offers={offers}
    creatorToken={creatorToken}
  />
)}

{tradeHistory.length > 0 && (
  <TradeHistoryTable
    trades={tradeHistory}
    creatorToken={creatorToken}
    itemsPerPage={5}
  />
)}`}
        </pre>
      </section>
    </div>
  );
}

/**
 * Example: Empty State
 */
export function EmptyStateExample() {
  return (
    <div className="space-y-6 p-6">
      <h2 className="text-xl font-semibold">Empty State Example</h2>
      <TradeHistoryTable
        trades={[]}
        creatorToken={exampleCreatorToken}
      />
    </div>
  );
}

/**
 * Example: Single Trade (No Trend)
 */
export function SingleTradeExample() {
  const singleTrade: TradeHistory[] = [exampleTradeHistory[0]];
  const noOffers: Offer[] = [];

  return (
    <div className="space-y-6 p-6">
      <h2 className="text-xl font-semibold">Single Trade Example (No Trend)</h2>
      <MarketDataDisplay
        tradeHistory={singleTrade}
        offers={noOffers}
        creatorToken={exampleCreatorToken}
      />
    </div>
  );
}

/**
 * Example: Price Increase Trend
 */
export function PriceIncreaseTrendExample() {
  return (
    <div className="space-y-6 p-6">
      <h2 className="text-xl font-semibold">Price Increase Trend Example</h2>
      <MarketDataDisplay
        tradeHistory={exampleTradeHistory}
        offers={exampleOffers}
        creatorToken={exampleCreatorToken}
      />
      <p className="text-sm text-muted-foreground">
        Notice the green upward trend indicator showing 13.7% increase from 1100 to 1250.50
      </p>
    </div>
  );
}

/**
 * Example: Many Trades (Pagination)
 */
export function ManyTradesExample() {
  // Generate 15 trades for pagination demo
  const manyTrades: TradeHistory[] = Array.from({ length: 15 }, (_, i) => ({
    tokenId: '1',
    seller: `0x${i.toString().padStart(40, '0')}` as `0x${string}`,
    buyer: `0x${(i + 1).toString().padStart(40, '0')}` as `0x${string}`,
    price: (1000 + i * 50).toString(),
    timestamp: Math.floor(Date.now() / 1000) - (i * 86400),
    transactionHash: `0x${i.toString().padStart(64, '0')}`
  }));

  return (
    <div className="space-y-6 p-6">
      <h2 className="text-xl font-semibold">Many Trades Example (Pagination)</h2>
      <TradeHistoryTable
        trades={manyTrades}
        creatorToken={exampleCreatorToken}
        itemsPerPage={5}
      />
      <p className="text-sm text-muted-foreground">
        15 trades displayed across 3 pages with 5 items per page
      </p>
    </div>
  );
}
