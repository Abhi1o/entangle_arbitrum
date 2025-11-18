'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import OfferCard from './OfferCard';
import { usePaginatedOffers } from '@/hooks/use-batch-marketplace-data';

interface PaginatedOfferListProps {
  tokenId: string;
  creatorTokenSymbol: string;
  isOwner: boolean;
  userAddress: string | null;
  onAcceptOffer: (orderHash: string) => void;
  onCancelOffer: (orderHash: string) => void;
  pageSize?: number;
}

/**
 * PaginatedOfferList Component
 * 
 * Displays offers with pagination for efficient loading of large offer lists.
 * Uses batch operations to optimize performance.
 * 
 * Features:
 * - Paginated offer display (10 per page by default)
 * - Previous/Next navigation
 * - Page number display
 * - Refresh functionality
 * - Loading states
 * - Empty state handling
 * 
 * Requirements: 20.5
 */
export default function PaginatedOfferList({
  tokenId,
  creatorTokenSymbol,
  isOwner,
  userAddress,
  onAcceptOffer,
  onCancelOffer,
  pageSize = 10
}: PaginatedOfferListProps) {
  const {
    offers,
    page,
    totalCount,
    totalPages,
    hasNextPage,
    hasPreviousPage,
    isLoading,
    error,
    nextPage,
    previousPage,
    goToPage,
    refresh
  } = usePaginatedOffers({
    tokenId,
    pageSize,
    enabled: true
  });

  // Find highest offer
  const highestOfferPrice = offers.length > 0
    ? Math.max(...offers.map(o => parseFloat(o.price)))
    : 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">
          Offers {totalCount > 0 && `(${totalCount})`}
        </CardTitle>
        <Button
          size="sm"
          variant="outline"
          onClick={refresh}
          disabled={isLoading}
          aria-label="Refresh offers"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>

      <CardContent>
        {/* Error State */}
        {error && (
          <div className="text-center py-8 text-destructive">
            <p>Failed to load offers</p>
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

        {/* Loading State */}
        {isLoading && !error && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="text-sm text-muted-foreground mt-2">Loading offers...</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && offers.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p>No offers yet</p>
            <p className="text-sm mt-2">Be the first to make an offer!</p>
          </div>
        )}

        {/* Offers List */}
        {!isLoading && !error && offers.length > 0 && (
          <div className="space-y-3">
            {offers.map((offer) => (
              <OfferCard
                key={offer.orderHash}
                offer={offer}
                creatorTokenSymbol={creatorTokenSymbol}
                isOwner={isOwner}
                userAddress={userAddress}
                onAcceptOffer={() => onAcceptOffer(offer.orderHash)}
                onCancelOffer={() => onCancelOffer(offer.orderHash)}
                isHighestOffer={parseFloat(offer.price) === highestOfferPrice}
              />
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {!isLoading && !error && totalPages > 1 && (
          <div className="flex items-center justify-between mt-6 pt-4 border-t">
            <Button
              size="sm"
              variant="outline"
              onClick={previousPage}
              disabled={!hasPreviousPage}
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              
              {/* Page number buttons for quick navigation */}
              {totalPages <= 5 ? (
                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <Button
                      key={pageNum}
                      size="sm"
                      variant={pageNum === page ? 'default' : 'outline'}
                      onClick={() => goToPage(pageNum)}
                      className="w-8 h-8 p-0"
                      aria-label={`Go to page ${pageNum}`}
                      aria-current={pageNum === page ? 'page' : undefined}
                    >
                      {pageNum}
                    </Button>
                  ))}
                </div>
              ) : (
                // Show ellipsis for many pages
                <div className="flex gap-1">
                  {page > 2 && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => goToPage(1)}
                        className="w-8 h-8 p-0"
                      >
                        1
                      </Button>
                      {page > 3 && <span className="px-2">...</span>}
                    </>
                  )}
                  
                  {page > 1 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => goToPage(page - 1)}
                      className="w-8 h-8 p-0"
                    >
                      {page - 1}
                    </Button>
                  )}
                  
                  <Button
                    size="sm"
                    variant="default"
                    className="w-8 h-8 p-0"
                    aria-current="page"
                  >
                    {page}
                  </Button>
                  
                  {page < totalPages && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => goToPage(page + 1)}
                      className="w-8 h-8 p-0"
                    >
                      {page + 1}
                    </Button>
                  )}
                  
                  {page < totalPages - 1 && (
                    <>
                      {page < totalPages - 2 && <span className="px-2">...</span>}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => goToPage(totalPages)}
                        className="w-8 h-8 p-0"
                      >
                        {totalPages}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={nextPage}
              disabled={!hasNextPage}
              aria-label="Next page"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
