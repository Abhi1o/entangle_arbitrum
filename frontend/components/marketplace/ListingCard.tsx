'use client';

import React from 'react';
import { Tag, X, ShoppingCart, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import type { SeaportOrder } from '@/lib/seaport-service';

interface ListingCardProps {
  listing: SeaportOrder | null;
  nftImage?: string;
  nftName?: string;
  creatorTokenSymbol: string;
  isOwner: boolean;
  userAddress: string | null;
  onBuyNow: () => void;
  onCancelListing: () => void;
  isLoading?: boolean;
  tradingWindowExpiresAt?: number;
}

/**
 * ListingCard Component
 * 
 * Displays an active Seaport listing for an NFT with:
 * - NFT image and details
 * - Price in creator tokens
 * - Seller information
 * - Trading window countdown
 * - Buy Now button for non-owners
 * - Cancel Listing button for owners
 * 
 * Requirements: 14.1, 14.2, 14.4
 */
export default function ListingCard({
  listing,
  nftImage,
  nftName,
  creatorTokenSymbol,
  isOwner,
  userAddress,
  onBuyNow,
  onCancelListing,
  isLoading = false,
  tradingWindowExpiresAt
}: ListingCardProps) {
  // Calculate time remaining for trading window
  const getTimeRemaining = (): string => {
    if (!tradingWindowExpiresAt) return '';
    
    const now = Math.floor(Date.now() / 1000);
    const remaining = tradingWindowExpiresAt - now;
    
    if (remaining <= 0) return 'Expired';
    
    const hours = Math.floor(remaining / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    
    return `${hours}h ${minutes}m`;
  };

  // Check if trading window is closing soon (< 1 hour)
  const isClosingSoon = (): boolean => {
    if (!tradingWindowExpiresAt) return false;
    const now = Math.floor(Date.now() / 1000);
    const remaining = tradingWindowExpiresAt - now;
    return remaining > 0 && remaining < 3600;
  };

  if (!listing || !listing.isActive) {
    return (
      <Card className="border-dashed" role="region" aria-label="NFT listing status">
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            <Tag className="w-8 h-8 mx-auto mb-2 opacity-50" aria-hidden="true" />
            <p className="text-sm">No active listing</p>
            {isOwner && (
              <p className="text-xs mt-1">List your NFT to enable instant purchases</p>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  const timeRemaining = getTimeRemaining();
  const closingSoon = isClosingSoon();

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
        {/* NFT Image */}
        {nftImage && (
          <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-muted">
            <Image
              src={nftImage}
              alt={nftName || `NFT #${listing.tokenId}`}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          </div>
        )}

        {/* NFT Name */}
        {nftName && (
          <div className="text-center">
            <h3 className="font-semibold text-lg">{nftName}</h3>
            <p className="text-sm text-muted-foreground">Token #{listing.tokenId}</p>
          </div>
        )}

        {/* Price Display */}
        <div className="bg-background/50 rounded-lg p-4 border">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground mb-1" id="listing-price-label">
                Listing Price
              </p>
              <div className="flex items-baseline gap-2" aria-labelledby="listing-price-label">
                <span className="text-3xl font-bold">{listing.price}</span>
                <span className="text-lg text-muted-foreground">{creatorTokenSymbol}</span>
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
          <span className="font-mono text-xs" aria-label={`Seller address: ${listing.maker}`}>
            {listing.maker.slice(0, 6)}...{listing.maker.slice(-4)}
          </span>
        </div>

        {/* Trading Window Countdown */}
        {tradingWindowExpiresAt && (
          <div className={`flex items-center justify-between text-sm p-3 rounded-lg ${
            closingSoon 
              ? 'bg-orange-500/10 border border-orange-500/30' 
              : 'bg-muted/30'
          }`}>
            <div className="flex items-center gap-2">
              <Clock className={`w-4 h-4 ${closingSoon ? 'text-orange-500 animate-pulse' : 'text-muted-foreground'}`} aria-hidden="true" />
              <span className={closingSoon ? 'text-orange-500 font-medium' : 'text-muted-foreground'}>
                Trading Window
              </span>
            </div>
            <time 
              className={`text-xs font-mono ${closingSoon ? 'text-orange-500 font-bold' : ''}`}
              aria-label={`Time remaining: ${timeRemaining}`}
            >
              {timeRemaining}
            </time>
          </div>
        )}

        {/* Expiration */}
        <div className="flex items-center justify-between text-sm p-3 bg-muted/30 rounded-lg">
          <span className="text-muted-foreground">Expires</span>
          <time 
            className="text-xs"
            dateTime={new Date(listing.expirationTime * 1000).toISOString()}
          >
            {new Date(listing.expirationTime * 1000).toLocaleString()}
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
              aria-label={`Buy NFT now for ${listing.price} ${creatorTokenSymbol}`}
            >
              <ShoppingCart className="w-4 h-4 mr-2" aria-hidden="true" />
              <span className="truncate">{isLoading ? 'Processing...' : `Buy Now for ${listing.price} ${creatorTokenSymbol}`}</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
