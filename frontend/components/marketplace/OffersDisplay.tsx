'use client';

import React, { useState, useMemo } from 'react';
import { TrendingUp, Check, X, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Offer, CreatorTokenInfo } from '@/lib/marketplace-service';

interface OffersDisplayProps {
  offers: Offer[];
  creatorToken: CreatorTokenInfo;
  isOwner: boolean;
  userAddress: string | null;
  onAcceptOffer: (offerId: string) => void;
  onMakeOffer: () => void;
  onCancelOffer?: (offerId: string) => void;
  onWithdrawOffer?: (offerId: string) => void;
  isLoading?: boolean;
  initialDisplayCount?: number;
}

export default function OffersDisplay({
  offers,
  creatorToken,
  isOwner,
  userAddress,
  onAcceptOffer,
  onMakeOffer,
  onCancelOffer,
  onWithdrawOffer,
  isLoading = false,
  initialDisplayCount = 5
}: OffersDisplayProps) {
  const [showAll, setShowAll] = useState(false);
  
  const activeOffers = useMemo(() => 
    offers.filter(offer => offer.active),
    [offers]
  );
  
  const displayedOffers = useMemo(() => 
    showAll ? activeOffers : activeOffers.slice(0, initialDisplayCount),
    [activeOffers, showAll, initialDisplayCount]
  );
  
  const hasMoreOffers = activeOffers.length > initialDisplayCount;

  // Check if an offer is expired
  const isOfferExpired = (offer: Offer): boolean => {
    const now = Math.floor(Date.now() / 1000);
    return now >= offer.expiresAt;
  };

  // Check if user is the offer creator
  const isUserOfferCreator = (offer: Offer): boolean => {
    if (!userAddress) return false;
    return offer.buyer.toLowerCase() === userAddress.toLowerCase();
  };

  return (
    <Card 
      className="transition-shadow hover:shadow-md"
      role="region" 
      aria-label="NFT offers"
    >
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5" aria-hidden="true" />
            <span>Offers ({activeOffers.length})</span>
          </CardTitle>
          {!isOwner && (
            <Button
              size="sm"
              onClick={onMakeOffer}
              disabled={isLoading}
              aria-label="Make an offer on this NFT"
              className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
            >
              Make Offer
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {activeOffers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground" role="status">
            <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" aria-hidden="true" />
            <p className="text-sm">No offers yet</p>
            {!isOwner && (
              <p className="text-xs mt-1">Be the first to make an offer!</p>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-3" role="list" aria-label="List of offers">
              {displayedOffers.map((offer, index) => {
                const expired = isOfferExpired(offer);
                const isCreator = isUserOfferCreator(offer);
                
                return (
                  <div
                    key={offer.offerId}
                    role="listitem"
                    className={`p-4 rounded-lg border ${
                      expired 
                        ? 'border-destructive/30 bg-destructive/5' 
                        : index === 0 
                          ? 'border-primary/30 bg-primary/5' 
                          : 'border-border'
                    } transition-all hover:shadow-sm`}
                    aria-label={`Offer ${index + 1}: ${offer.amount} ${creatorToken.symbol} from ${offer.buyer.slice(0, 6)}...${offer.buyer.slice(-4)}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                          <span className="text-xl font-bold">{offer.amount}</span>
                          <span className="text-sm text-muted-foreground">
                            {creatorToken.symbol}
                          </span>
                          {!expired && index === 0 && (
                            <span 
                              className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full"
                              aria-label="Highest offer"
                            >
                              Highest
                            </span>
                          )}
                          {expired && (
                            <span 
                              className="text-xs bg-destructive/20 text-destructive px-2 py-0.5 rounded-full"
                              aria-label="Expired offer"
                            >
                              Expired
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-muted-foreground">
                          <span className="font-mono" aria-label={`Buyer address: ${offer.buyer}`}>
                            {offer.buyer.slice(0, 6)}...{offer.buyer.slice(-4)}
                          </span>
                          <time 
                            dateTime={offer.timestamp ? new Date(offer.timestamp * 1000).toISOString() : undefined}
                          >
                            {offer.timestamp 
                              ? new Date(offer.timestamp * 1000).toLocaleString()
                              : 'Recently'}
                          </time>
                        </div>
                        {expired && (
                          <div className="mt-2 text-xs text-destructive">
                            <time dateTime={new Date(offer.expiresAt * 1000).toISOString()}>
                              Expired on {new Date(offer.expiresAt * 1000).toLocaleString()}
                            </time>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 sm:ml-4 w-full sm:w-auto">
                        {isOwner && !expired && (
                          <Button
                            size="sm"
                            onClick={() => onAcceptOffer(offer.offerId)}
                            disabled={isLoading}
                            aria-label={`Accept offer of ${offer.amount} ${creatorToken.symbol}`}
                            className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
                          >
                            <Check className="w-4 h-4 mr-1" aria-hidden="true" />
                            Accept
                          </Button>
                        )}
                        {isCreator && !expired && onCancelOffer && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onCancelOffer(offer.offerId)}
                            disabled={isLoading}
                            className="border-muted-foreground/30 hover:bg-muted transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
                            aria-label="Cancel your offer and reclaim tokens"
                          >
                            <X className="w-4 h-4 mr-1" aria-hidden="true" />
                            Cancel
                          </Button>
                        )}
                        {isCreator && expired && onWithdrawOffer && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onWithdrawOffer(offer.offerId)}
                            disabled={isLoading}
                            className="border-destructive/30 text-destructive hover:bg-destructive/10 transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
                            aria-label="Withdraw expired offer and reclaim tokens"
                          >
                            <RefreshCw className="w-4 h-4 mr-1" aria-hidden="true" />
                            Withdraw
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Show More/Less Button */}
            {hasMoreOffers && (
              <div className="mt-4 text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAll(!showAll)}
                  className="w-full transition-all hover:bg-muted min-h-[44px]"
                  aria-expanded={showAll}
                  aria-controls="offers-list"
                  aria-label={showAll ? 'Show fewer offers' : `Show ${activeOffers.length - initialDisplayCount} more offers`}
                >
                  {showAll ? (
                    <>
                      <ChevronUp className="w-4 h-4 mr-2" aria-hidden="true" />
                      Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 mr-2" aria-hidden="true" />
                      Show {activeOffers.length - initialDisplayCount} More Offers
                    </>
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
