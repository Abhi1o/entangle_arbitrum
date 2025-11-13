'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import MarketplaceService, { MarketplaceError } from '@/lib/marketplace-service';
import type { Address } from 'viem';

interface BatchWithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  userAddress: Address | null;
  onSuccess?: () => void;
}

interface ExpiredOffer {
  tokenId: string;
  offerId: string;
  amount: string;
}

export default function BatchWithdrawModal({
  isOpen,
  onClose,
  userAddress,
  onSuccess
}: BatchWithdrawModalProps) {
  const [expiredOffers, setExpiredOffers] = useState<ExpiredOffer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch expired offers when modal opens
  useEffect(() => {
    if (isOpen && userAddress) {
      fetchExpiredOffers();
    }
  }, [isOpen, userAddress]);

  const fetchExpiredOffers = async () => {
    if (!userAddress) return;

    setIsLoading(true);
    setError(null);

    try {
      const service = MarketplaceService.getInstance();
      if (!service.isInitialized()) {
        await service.initialize();
      }

      const result = await service.getExpiredOffersForUser(userAddress);
      
      const offers: ExpiredOffer[] = result.tokenIds.map((tokenId, index) => ({
        tokenId,
        offerId: result.offerIds[index],
        amount: result.amounts[index]
      }));

      setExpiredOffers(offers);

      if (offers.length === 0) {
        toast.info('No expired offers found');
      }
    } catch (error: any) {
      console.error('Failed to fetch expired offers:', error);
      setError('Failed to load expired offers. Please try again.');
      toast.error('Failed to load expired offers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBatchWithdraw = async () => {
    if (expiredOffers.length === 0) return;

    setIsWithdrawing(true);

    try {
      const service = MarketplaceService.getInstance();
      
      const tokenIds = expiredOffers.map(offer => offer.tokenId);
      const offerIds = expiredOffers.map(offer => offer.offerId);

      await service.batchWithdrawExpiredOffers(tokenIds, offerIds);

      const totalAmount = expiredOffers.reduce(
        (sum, offer) => sum + parseFloat(offer.amount),
        0
      );

      toast.success(
        `Successfully withdrawn ${expiredOffers.length} expired offer${expiredOffers.length > 1 ? 's' : ''}! ` +
        `Total refunded: ${totalAmount.toFixed(2)} tokens`
      );

      onSuccess?.();
      onClose();
    } catch (error: any) {
      console.error('Failed to batch withdraw:', error);
      if (error instanceof MarketplaceError) {
        toast.error(error.getUserMessage());
        const suggestedAction = error.getSuggestedAction();
        if (suggestedAction) {
          toast.info(suggestedAction);
        }
      } else {
        toast.error('Failed to withdraw expired offers');
      }
    } finally {
      setIsWithdrawing(false);
    }
  };

  const totalRefundAmount = expiredOffers.reduce(
    (sum, offer) => sum + parseFloat(offer.amount),
    0
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5" aria-hidden="true" />
            Batch Withdraw Expired Offers
          </DialogTitle>
          <DialogDescription>
            Withdraw all your expired offers and get your tokens refunded in a single transaction.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8" role="status" aria-live="polite">
              <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden="true" />
              <span className="ml-3 text-sm text-muted-foreground">
                Loading expired offers...
              </span>
            </div>
          ) : error ? (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/30" role="alert">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" aria-hidden="true" />
              <div className="flex-1">
                <p className="text-sm text-destructive">{error}</p>
                <Button
                  variant="link"
                  size="sm"
                  onClick={fetchExpiredOffers}
                  className="h-auto p-0 text-destructive hover:text-destructive/80"
                  aria-label="Retry loading expired offers"
                >
                  Try again
                </Button>
              </div>
            </div>
          ) : expiredOffers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center" role="status">
              <CheckCircle2 className="w-12 h-12 text-muted-foreground mb-3" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                You have no expired offers to withdraw
              </p>
            </div>
          ) : (
            <>
              {/* Summary Card */}
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Expired Offers</span>
                  <span className="text-lg font-bold">{expiredOffers.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total Refund</span>
                  <span className="text-lg font-bold text-primary">
                    {totalRefundAmount.toFixed(2)} tokens
                  </span>
                </div>
              </div>

              {/* Offers List */}
              <div className="max-h-[300px] overflow-y-auto space-y-2">
                {expiredOffers.map((offer, index) => (
                  <div
                    key={`${offer.tokenId}-${offer.offerId}`}
                    className="p-3 rounded-lg border border-border bg-card"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold">
                            {parseFloat(offer.amount).toFixed(2)} tokens
                          </span>
                          <span className="text-xs text-muted-foreground">
                            NFT #{offer.tokenId}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Offer ID: {offer.offerId}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Warning */}
              <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border">
                <AlertCircle className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-xs text-muted-foreground">
                  This will withdraw all expired offers in a single transaction. 
                  You will receive the total refund amount in your wallet.
                </p>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isWithdrawing}
            aria-label="Cancel and close dialog"
            className="min-h-[44px]"
          >
            Cancel
          </Button>
          <Button
            onClick={handleBatchWithdraw}
            disabled={isLoading || isWithdrawing || expiredOffers.length === 0}
            aria-label={isWithdrawing ? 'Withdrawing expired offers, please wait' : `Withdraw all ${expiredOffers.length} expired offers`}
            className="min-h-[44px]"
          >
            {isWithdrawing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                Withdrawing...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
                Withdraw All ({expiredOffers.length})
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
