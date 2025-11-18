'use client';

import React from 'react';
import { Check, X, Clock, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { SeaportOrder } from '@/lib/seaport-service';

interface OfferCardProps {
  offer: SeaportOrder;
  creatorTokenSymbol: string;
  isOwner: boolean;
  userAddress: string | null;
  onAcceptOffer: () => void;
  onCancelOffer: () => void;
  isLoading?: boolean;
  isHighestOffer?: boolean;
}

/**
 * OfferCard Component
 * 
 * Displays a single Seaport offer with:
 * - Offer amount in creator tokens
 * - Buyer address
 * - Expiration time
 * - Accept Offer button for NFT owners
 * - Cancel Offer button for offer creators
 * - Offer status indicators (active, expired, accepted)
 * 
 * Requirements: 14.1, 14.2, 14.3
 */
export default function OfferCard({
  offer,
  creatorTokenSymbol,
  isOwner,
  userAddress,
  onAcceptOffer,
  onCancelOffer,
  isLoading = false,
  isHighestOffer = false
}: OfferCardProps) {
  // Check if offer is expired
  const isExpired = (): boolean => {
    const now = Math.floor(Date.now() / 1000);
    return now >= offer.expirationTime;
  };

  // Check if user is the offer creator
  const isOfferCreator = (): boolean => {
    if (!userAddress) return false;
    return offer.maker.toLowerCase() === userAddress.toLowerCase();
  };

  // Get time remaining until expiration
  const getTimeRemaining = (): string => {
    const now = Math.floor(Date.now() / 1000);
    const remaining = offer.expirationTime - now;
    
    if (remaining <= 0) return 'Expired';
    
    const hours = Math.floor(remaining / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    
    return `${hours}h ${minutes}m`;
  };

  // Check if offer is expiring soon (< 1 hour)
  const isExpiringSoon = (): boolean => {
    const now = Math.floor(Date.now() / 1000);
    const remaining = offer.expirationTime - now;
    return remaining > 0 && remaining < 3600;
  };

  const expired = isExpired();
  const isCreator = isOfferCreator();
  const timeRemaining = getTimeRemaining();
  const expiringSoon = isExpiringSoon();

  // Determine offer status
  const getOfferStatus = (): { label: string; variant: 'default' | 'destructive' | 'outline' | 'secondary' } => {
    if (offer.isFulfilled) {
      return { label: 'Accepted', variant: 'default' };
    }
    if (offer.isCancelled) {
      return { label: 'Cancelled', variant: 'secondary' };
    }
    if (expired) {
      return { label: 'Expired', variant: 'destructive' };
    }
    if (isHighestOffer) {
      return { label: 'Highest', variant: 'default' };
    }
    return { label: 'Active', variant: 'outline' };
  };

  const status = getOfferStatus();

  return (
    <Card
      className={`transition-all hover:shadow-sm ${
        expired 
          ? 'border-destructive/30 bg-destructive/5' 
          : isHighestOffer 
            ? 'border-primary/30 bg-primary/5' 
            : 'border-border'
      }`}
      role="article"
      aria-label={`Offer: ${offer.price} ${creatorTokenSymbol} from ${offer.maker.slice(0, 6)}...${offer.maker.slice(-4)}`}
    >
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Offer Amount */}
            <div className="flex items-baseline gap-2 mb-2 flex-wrap">
              <span className="text-2xl font-bold">{offer.price}</span>
              <span className="text-sm text-muted-foreground">
                {creatorTokenSymbol}
              </span>
              <Badge 
                variant={status.variant}
                className="text-xs"
                aria-label={`Offer status: ${status.label}`}
              >
                {status.label}
              </Badge>
            </div>

            {/* Buyer Address */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <span>From:</span>
              <span className="font-mono" aria-label={`Buyer address: ${offer.maker}`}>
                {offer.maker.slice(0, 6)}...{offer.maker.slice(-4)}
              </span>
              {isCreator && (
                <Badge variant="outline" className="text-xs">
                  You
                </Badge>
              )}
            </div>

            {/* Expiration Time */}
            <div className={`flex items-center gap-2 text-xs ${
              expiringSoon && !expired ? 'text-orange-500' : 'text-muted-foreground'
            }`}>
              <Clock className={`w-3 h-3 ${expiringSoon && !expired ? 'animate-pulse' : ''}`} aria-hidden="true" />
              <span>
                {expired ? 'Expired' : 'Expires in'}: {timeRemaining}
              </span>
            </div>

            {/* Created Time */}
            {offer.createdAt > 0 && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <time dateTime={new Date(offer.createdAt * 1000).toISOString()}>
                  Created {new Date(offer.createdAt * 1000).toLocaleString()}
                </time>
              </div>
            )}

            {/* Expired Warning */}
            {expired && !offer.isCancelled && !offer.isFulfilled && (
              <div className="flex items-center gap-1 mt-2 text-xs text-destructive">
                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                <span>This offer has expired and can no longer be accepted</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2 sm:ml-4 w-full sm:w-auto">
            {/* Accept Offer Button (for NFT owner) */}
            {isOwner && !expired && !offer.isFulfilled && !offer.isCancelled && (
              <Button
                size="sm"
                onClick={onAcceptOffer}
                disabled={isLoading}
                aria-label={`Accept offer of ${offer.price} ${creatorTokenSymbol}`}
                className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto bg-green-600 hover:bg-green-700"
              >
                <Check className="w-4 h-4 mr-1" aria-hidden="true" />
                Accept
              </Button>
            )}

            {/* Cancel Offer Button (for offer creator) */}
            {isCreator && !expired && !offer.isFulfilled && !offer.isCancelled && (
              <Button
                size="sm"
                variant="outline"
                onClick={onCancelOffer}
                disabled={isLoading}
                className="border-muted-foreground/30 hover:bg-muted transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
                aria-label="Cancel your offer"
              >
                <X className="w-4 h-4 mr-1" aria-hidden="true" />
                Cancel
              </Button>
            )}

            {/* Withdraw Expired Offer Button (for offer creator) */}
            {isCreator && expired && !offer.isCancelled && !offer.isFulfilled && (
              <Button
                size="sm"
                variant="outline"
                onClick={onCancelOffer}
                disabled={isLoading}
                className="border-destructive/30 text-destructive hover:bg-destructive/10 transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
                aria-label="Withdraw expired offer"
              >
                <X className="w-4 h-4 mr-1" aria-hidden="true" />
                Withdraw
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
