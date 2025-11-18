'use client';

import React, { useState } from 'react';
import { History, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TradeSourceBadge } from './TradeSourceBadge';
import type { TradeHistory, CreatorTokenInfo } from '@/lib/marketplace-service';

interface TradeHistoryTableProps {
  trades: (TradeHistory & { source?: 'legacy' | 'seaport' })[];
  creatorToken: CreatorTokenInfo;
  itemsPerPage?: number;
  onLoadMore?: () => Promise<void>;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  showSourceBadge?: boolean;
}

export default function TradeHistoryTable({
  trades,
  creatorToken,
  itemsPerPage = 5,
  onLoadMore,
  hasMore = false,
  isLoadingMore = false,
  showSourceBadge = true
}: TradeHistoryTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  
  // Calculate pagination
  const totalPages = Math.ceil(trades.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentTrades = trades.slice(startIndex, endIndex);
  
  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };
  
  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };
  
  const handleLoadMore = async () => {
    if (onLoadMore && !isLoadingMore) {
      await onLoadMore();
    }
  };

  if (trades.length === 0) {
    return (
      <Card role="region" aria-label="Trade history">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <History className="w-5 h-5" aria-hidden="true" />
            Trade History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground" role="status">
            <History className="w-8 h-8 mx-auto mb-2 opacity-50" aria-hidden="true" />
            <p className="text-sm">No trades yet</p>
            <p className="text-xs mt-1">Trade history will appear here</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      className="transition-shadow hover:shadow-md"
      role="region" 
      aria-label="Trade history"
    >
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <History className="w-5 h-5" aria-hidden="true" />
            <span>Trade History ({trades.length})</span>
          </CardTitle>
          {totalPages > 1 && (
            <div 
              className="flex items-center gap-2 text-sm text-muted-foreground"
              aria-live="polite"
              aria-atomic="true"
            >
              <span>
                Page {currentPage} of {totalPages}
              </span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full" role="table" aria-label="Trade history table">
            <thead>
              <tr className="border-b text-sm text-muted-foreground">
                <th scope="col" className="text-left py-2 px-2">Price</th>
                <th scope="col" className="text-left py-2 px-2">From</th>
                <th scope="col" className="text-left py-2 px-2">To</th>
                <th scope="col" className="text-left py-2 px-2">Date</th>
                {showSourceBadge && <th scope="col" className="text-left py-2 px-2">Source</th>}
                <th scope="col" className="text-right py-2 px-2">Tx</th>
              </tr>
            </thead>
            <tbody>
              {currentTrades.map((trade, index) => (
                <tr
                  key={`${trade.transactionHash || index}`}
                  className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                >
                  <td className="py-3 px-2">
                    <div className="flex items-baseline gap-1">
                      <span className="font-semibold">{parseFloat(trade.price).toFixed(2)}</span>
                      <span className="text-xs text-muted-foreground">
                        {creatorToken.symbol}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <span 
                      className="font-mono text-xs"
                      aria-label={`Seller address: ${trade.seller}`}
                    >
                      {trade.seller.slice(0, 6)}...{trade.seller.slice(-4)}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    <span 
                      className="font-mono text-xs"
                      aria-label={`Buyer address: ${trade.buyer}`}
                    >
                      {trade.buyer.slice(0, 6)}...{trade.buyer.slice(-4)}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-xs text-muted-foreground">
                    <time dateTime={new Date(trade.timestamp * 1000).toISOString()}>
                      {new Date(trade.timestamp * 1000).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </time>
                  </td>
                  {showSourceBadge && (
                    <td className="py-3 px-2">
                      {trade.source && <TradeSourceBadge source={trade.source} />}
                    </td>
                  )}
                  <td className="py-3 px-2 text-right">
                    {trade.transactionHash && (
                      <a
                        href={`https://snowtrace.io/tx/${trade.transactionHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded transition-all"
                        aria-label={`View transaction ${trade.transactionHash} on Snowtrace`}
                      >
                        View
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3" role="list" aria-label="Trade history list">
          {currentTrades.map((trade, index) => (
            <div
              key={`${trade.transactionHash || index}`}
              role="listitem"
              className="p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors space-y-3"
            >
              {/* Price - Most prominent */}
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Price</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-bold">{parseFloat(trade.price).toFixed(2)}</span>
                  <span className="text-sm text-muted-foreground">{creatorToken.symbol}</span>
                </div>
              </div>

              {/* Source Badge */}
              {showSourceBadge && trade.source && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Source</span>
                  <TradeSourceBadge source={trade.source} />
                </div>
              )}

              {/* From/To */}
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">From</span>
                  <span 
                    className="font-mono text-xs"
                    aria-label={`Seller address: ${trade.seller}`}
                  >
                    {trade.seller.slice(0, 8)}...{trade.seller.slice(-6)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">To</span>
                  <span 
                    className="font-mono text-xs"
                    aria-label={`Buyer address: ${trade.buyer}`}
                  >
                    {trade.buyer.slice(0, 8)}...{trade.buyer.slice(-6)}
                  </span>
                </div>
              </div>

              {/* Date and Transaction Link */}
              <div className="flex items-center justify-between pt-2 border-t">
                <time 
                  className="text-xs text-muted-foreground"
                  dateTime={new Date(trade.timestamp * 1000).toISOString()}
                >
                  {new Date(trade.timestamp * 1000).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </time>
                {trade.transactionHash && (
                  <a
                    href={`https://snowtrace.io/tx/${trade.transactionHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded transition-all min-h-[44px]"
                    aria-label={`View transaction ${trade.transactionHash} on Snowtrace`}
                  >
                    View Tx
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <nav 
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4 pt-4 border-t"
            aria-label="Trade history pagination"
          >
            <div className="text-sm text-muted-foreground text-center sm:text-left">
              Showing {startIndex + 1}-{Math.min(endIndex, trades.length)} of {trades.length} trades
              {hasMore && ' (more available)'}
            </div>
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
                aria-label="Go to previous page"
                className="transition-all hover:scale-105 min-h-[44px] flex-1 sm:flex-none"
              >
                <ChevronLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
                aria-label="Go to next page"
                className="transition-all hover:scale-105 min-h-[44px] flex-1 sm:flex-none"
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
              </Button>
            </div>
          </nav>
        )}
        
        {/* Load More Button for Lazy Loading */}
        {hasMore && onLoadMore && (
          <div className="mt-4 pt-4 border-t text-center">
            <Button
              variant="outline"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              aria-label="Load more trade history"
              className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
            >
              {isLoadingMore ? (
                <>
                  <div 
                    className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" 
                    aria-hidden="true"
                  />
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <span>Load More Trades</span>
                  <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
