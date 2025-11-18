'use client';

import React from 'react';
import { RefreshCw, ChevronDown, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLazyTradeHistory } from '@/hooks/use-batch-marketplace-data';

interface LazyTradeHistoryProps {
  tokenId: string;
  creatorTokenSymbol: string;
  explorerUrl?: string;
  pageSize?: number;
}

/**
 * LazyTradeHistory Component
 * 
 * Displays trade history with lazy loading for efficient handling of large datasets.
 * Loads more trades on demand rather than all at once.
 * 
 * Features:
 * - Lazy loading (load more on button click)
 * - Initial page load
 * - Refresh functionality
 * - Transaction links to block explorer
 * - Loading states
 * - Empty state handling
 * 
 * Requirements: 20.5
 */
export default function LazyTradeHistory({
  tokenId,
  creatorTokenSymbol,
  explorerUrl = 'https://testnet.snowtrace.io',
  pageSize = 10
}: LazyTradeHistoryProps) {
  const {
    trades,
    page,
    totalCount,
    hasMore,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    refresh
  } = useLazyTradeHistory({
    tokenId,
    pageSize,
    enabled: true
  });

  /**
   * Format timestamp to readable date
   */
  const formatDate = (timestamp: number): string => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  /**
   * Format address for display
   */
  const formatAddress = (address: string): string => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  /**
   * Get transaction explorer URL
   */
  const getTxUrl = (txHash: string): string => {
    return `${explorerUrl}/tx/${txHash}`;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">
          Trade History {totalCount > 0 && `(${totalCount})`}
        </CardTitle>
        <Button
          size="sm"
          variant="outline"
          onClick={refresh}
          disabled={isLoading}
          aria-label="Refresh trade history"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>

      <CardContent>
        {/* Error State */}
        {error && (
          <div className="text-center py-8 text-destructive">
            <p>Failed to load trade history</p>
            <p className="text-sm text-muted-foreground mt-2">{error.message}</p>
            <Button
              size="sm"
              variant="outline"
              onClick={refresh}
              className="mt-4"
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Loading State (Initial) */}
        {isLoading && !error && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="text-sm text-muted-foreground mt-2">Loading trade history...</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && trades.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p>No trades yet</p>
            <p className="text-sm mt-2">This NFT hasn't been traded on the marketplace</p>
          </div>
        )}

        {/* Trade List */}
        {!isLoading && !error && trades.length > 0 && (
          <div className="space-y-3">
            {trades.map((trade, index) => (
              <div
                key={`${trade.orderHash}-${index}`}
                className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                role="article"
                aria-label={`Trade: ${trade.price} ${creatorTokenSymbol}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {/* Price */}
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="text-xl font-bold">{trade.price}</span>
                      <span className="text-sm text-muted-foreground">
                        {creatorTokenSymbol}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        Sale
                      </Badge>
                    </div>

                    {/* Buyer and Seller */}
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-2">
                      <div>
                        <span className="font-medium">From:</span>{' '}
                        <span className="font-mono">{formatAddress(trade.seller)}</span>
                      </div>
                      <div>
                        <span className="font-medium">To:</span>{' '}
                        <span className="font-mono">{formatAddress(trade.buyer)}</span>
                      </div>
                    </div>

                    {/* Timestamp */}
                    <div className="text-xs text-muted-foreground">
                      <time dateTime={new Date(trade.timestamp * 1000).toISOString()}>
                        {formatDate(trade.timestamp)}
                      </time>
                    </div>
                  </div>

                  {/* Transaction Link */}
                  <div>
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                      className="min-h-[44px]"
                    >
                      <a
                        href={getTxUrl(trade.transactionHash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="View transaction on block explorer"
                      >
                        <ExternalLink className="w-4 h-4 mr-1" />
                        View Tx
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {/* Load More Button */}
            {hasMore && (
              <div className="text-center pt-4">
                <Button
                  variant="outline"
                  onClick={loadMore}
                  disabled={isLoadingMore}
                  className="min-h-[44px]"
                  aria-label="Load more trades"
                >
                  {isLoadingMore ? (
                    <>
                      <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
                      Loading...
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 mr-1" />
                      Load More
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground mt-2">
                  Showing {trades.length} of {totalCount} trades
                </p>
              </div>
            )}

            {/* All Loaded Message */}
            {!hasMore && trades.length > 0 && (
              <div className="text-center pt-4 text-sm text-muted-foreground">
                All trades loaded ({trades.length} total)
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
