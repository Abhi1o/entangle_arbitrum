'use client';

import React from 'react';
import { useTradingWindow } from '@/hooks/use-trading-window';
import TradingWindowDisplay from './TradingWindowDisplay';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { Address } from 'viem';

interface MarketplaceTradingSectionProps {
  tokenId: string;
  auctionContractAddress: Address;
  isOwner: boolean;
  onTradingExpired?: () => void;
  children?: (props: {
    isActive: boolean;
    isExpired: boolean;
    timeRemaining: number;
  }) => React.ReactNode;
}

/**
 * Marketplace Trading Section Component
 * 
 * Wraps marketplace trading UI with trading window logic.
 * Automatically disables trading actions when window expires.
 * 
 * Features:
 * - Trading window display
 * - Automatic action disabling on expiration
 * - Loading and error states
 * - Render props pattern for flexible UI
 * 
 * Requirements: 1.5, 9.4, 9.5
 */
export default function MarketplaceTradingSection({
  tokenId,
  auctionContractAddress,
  isOwner,
  onTradingExpired,
  children
}: MarketplaceTradingSectionProps) {
  const {
    tradingWindow,
    isLoading,
    error,
    isActive,
    isExpired,
    timeRemaining,
    expiresAt,
    reason,
    refresh
  } = useTradingWindow({
    tokenId,
    auctionContractAddress,
    enabled: true,
    onExpire: onTradingExpired
  });

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Trading Window</AlertTitle>
        <AlertDescription>
          Failed to load trading window information. Please try again.
          <Button 
            variant="outline" 
            size="sm" 
            onClick={refresh}
            className="mt-2"
          >
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  // No trading window data
  if (!tradingWindow) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Trading Not Available</AlertTitle>
        <AlertDescription>
          Trading window information is not available for this NFT.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Trading Window Display */}
      <TradingWindowDisplay
        expiresAt={expiresAt}
        reason={reason ?? undefined}
        onExpire={onTradingExpired}
      />

      {/* Trading Closed Message */}
      {isExpired && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Trading Closed</AlertTitle>
          <AlertDescription>
            {reason === 'meeting_start' 
              ? 'The meeting has started. Trading is no longer available for this NFT.'
              : 'The 24-hour trading window has expired. Trading is no longer available for this NFT.'}
          </AlertDescription>
        </Alert>
      )}

      {/* Trading Actions - Disabled when expired */}
      {!isExpired && children && (
        <div className={isExpired ? 'opacity-50 pointer-events-none' : ''}>
          {children({ isActive, isExpired, timeRemaining })}
        </div>
      )}

      {/* Owner-specific message when expired */}
      {isExpired && isOwner && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>NFT Transfer Available</AlertTitle>
          <AlertDescription>
            The trading window has closed. You can now freely transfer this NFT to any address.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
