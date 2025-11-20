'use client';

import React from 'react';
import { Tag, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Listing, CreatorTokenInfo } from '@/lib/marketplace-service';

interface ListingDisplayProps {
  listing: Listing | null;
  creatorToken: CreatorTokenInfo;
  isOwner: boolean;
  onBuyNow: () => void;
  onCancelListing: () => void;
  isLoading?: boolean;
}

export default function ListingDisplay({
  listing,
  creatorToken,
  isOwner,
  onBuyNow,
  onCancelListing,
  isLoading = false
}: ListingDisplayProps) {
  if (!listing || !listing.isActive) {
    return (
      <Card className="border-dashed" role="region" aria-label="NFT listing status">
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            <Tag className="w-8 h-8 mx-auto mb-2 opacity-50" aria-hidden="true" />
            <p className="text-sm">No active listing</p>
            {isOwner && (
              <p className="text-xs mt-1">List your NFT to start receiving offers</p>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      className="border-primary/20 bg-primary/5 transition-shadow hover:shadow-md"
      role="region" 
      aria-label="Active NFT listing"
    >
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Tag className="w-5 h-5" aria-hidden="true" />
          Listed for Sale
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Price Display */}
        <div className="bg-background/50 rounded-lg p-4 border">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground mb-1" id="listing-price-label">
                Listing Price
              </p>
              <div className="flex items-baseline gap-2" aria-labelledby="listing-price-label">
                <span className="text-3xl font-bold">{listing.price}</span>
                <span className="text-lg text-muted-foreground">{creatorToken.symbol}</span>
              </div>
            </div>
            {!isOwner && (
              <div className="text-left sm:text-right">
                <p className="text-xs text-muted-foreground">Instant Purchase</p>
                <p className="text-sm font-medium text-green-600 dark:text-green-400">Available Now</p>
              </div>
            )}
          </div>
        </div>

        {/* Seller Info */}
        <div className="flex items-center justify-between text-sm p-3 bg-muted/30 rounded-lg">
          <span className="text-muted-foreground">Seller</span>
          <span className="font-mono text-xs" aria-label={`Seller address: ${listing.seller}`}>
            {listing.seller.slice(0, 6)}...{listing.seller.slice(-4)}
          </span>
        </div>

        {/* Expiration */}
        <div className="flex items-center justify-between text-sm p-3 bg-muted/30 rounded-lg">
          <span className="text-muted-foreground">Expires</span>
          <time 
            className="text-xs"
            dateTime={new Date(listing.expiresAt * 1000).toISOString()}
          >
            {new Date(listing.expiresAt * 1000).toLocaleString()}
          </time>
        </div>

        {/* Action Buttons */}
        <div className="pt-2">
          {isOwner ? (
            <Button
              variant="destructive"
              className="w-full transition-all hover:scale-[1.02] min-h-[44px]"
              onClick={onCancelListing}
              disabled={isLoading}
              aria-label="Cancel NFT listing"
            >
              <X className="w-4 h-4 mr-2" aria-hidden="true" />
              {isLoading ? 'Cancelling...' : 'Cancel Listing'}
            </Button>
          ) : (
            <Button
              className="w-full transition-all hover:scale-[1.02] bg-green-600 hover:bg-green-700 min-h-[44px]"
              onClick={onBuyNow}
              disabled={isLoading}
              aria-label={`Buy NFT now for ${listing.price} ${creatorToken.symbol}`}
            >
              <span className="truncate">{isLoading ? 'Processing...' : `Buy Now for ${listing.price} ${creatorToken.symbol}`}</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
