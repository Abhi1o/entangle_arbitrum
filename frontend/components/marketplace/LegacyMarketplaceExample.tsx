/**
 * LegacyMarketplaceExample Component
 * 
 * Example component demonstrating how to use the legacy marketplace integration
 * with combined trade history from both legacy and Seaport sources.
 * 
 * This is a reference implementation showing best practices for:
 * - Fetching combined trade history
 * - Displaying source badges
 * - Filtering by trade source
 * - Handling pagination
 * 
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */

'use client';

import React from 'react';
import { EnhancedTradeHistory } from './EnhancedTradeHistory';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Info } from 'lucide-react';
import type { TradeWithSource } from '@/lib/utils/marketplace-trade-filter';
import type { CreatorTokenInfo } from '@/lib/marketplace-service';

export interface LegacyMarketplaceExampleProps {
  tokenId: string;
  trades: TradeWithSource[];
  creatorToken: CreatorTokenInfo;
  onLoadMore?: () => Promise<void>;
  hasMore?: boolean;
  isLoadingMore?: boolean;
}

/**
 * Example component showing how to integrate legacy marketplace with Seaport
 */
export function LegacyMarketplaceExample({
  tokenId,
  trades,
  creatorToken,
  onLoadMore,
  hasMore = false,
  isLoadingMore = false
}: LegacyMarketplaceExampleProps) {
  // Calculate statistics
  const legacyCount = trades.filter(t => t.source === 'legacy').length;
  const seaportCount = trades.filter(t => t.source === 'seaport').length;

  return (
    <div className="space-y-6">
      {/* Information Alert */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Combined Trade History</AlertTitle>
        <AlertDescription>
          This view shows trades from both the legacy marketplace and Seaport.
          Use the filter to view trades from a specific source.
        </AlertDescription>
      </Alert>

      {/* Statistics Card */}
      <Card>
        <CardHeader>
          <CardTitle>Trade Statistics</CardTitle>
          <CardDescription>
            Overview of trades for NFT #{tokenId}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-muted">
              <div className="text-2xl font-bold">{trades.length}</div>
              <div className="text-sm text-muted-foreground">Total Trades</div>
            </div>
            <div className="p-4 rounded-lg bg-muted">
              <div className="text-2xl font-bold">{legacyCount}</div>
              <div className="text-sm text-muted-foreground">🏛️ Legacy Trades</div>
            </div>
            <div className="p-4 rounded-lg bg-muted">
              <div className="text-2xl font-bold">{seaportCount}</div>
              <div className="text-sm text-muted-foreground">🌊 Seaport Trades</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Enhanced Trade History with Filtering */}
      <EnhancedTradeHistory
        trades={trades}
        creatorToken={creatorToken}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        showFilter={true}
        defaultFilter="all"
      />
    </div>
  );
}

export default LegacyMarketplaceExample;
