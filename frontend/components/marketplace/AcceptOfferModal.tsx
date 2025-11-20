'use client';

import React, { useState } from 'react';
import { Check, AlertCircle, User, Clock, DollarSign, RefreshCw } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Offer, CreatorTokenInfo } from '@/lib/marketplace-service';
import { MarketplaceError } from '@/lib/marketplace-service';

interface AcceptOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  offer: Offer | null;
  creatorToken: CreatorTokenInfo;
  onSubmit: (offerId: string) => Promise<void>;
  isSubmitting?: boolean;
}

const PLATFORM_FEE_PERCENTAGE = 2.5;

export default function AcceptOfferModal({
  isOpen,
  onClose,
  offer,
  creatorToken,
  onSubmit,
  isSubmitting: externalIsSubmitting = false
}: AcceptOfferModalProps) {
  const [internalIsSubmitting, setInternalIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<MarketplaceError | null>(null);
  const [confirmed, setConfirmed] = useState<boolean>(false);
  
  const isSubmitting = externalIsSubmitting || internalIsSubmitting;

  if (!offer) return null;

  const offerAmount = parseFloat(offer.amount);
  const platformFee = offerAmount * (PLATFORM_FEE_PERCENTAGE / 100);
  const netProceeds = offerAmount - platformFee;

  const handleSubmit = async () => {
    if (!confirmed) {
      setError(new MarketplaceError(
        'INVALID_AMOUNT' as any,
        'Please confirm you want to accept this offer',
        undefined,
        false,
        false
      ));
      return;
    }

    setInternalIsSubmitting(true);
    setError(null);

    try {
      await onSubmit(offer.offerId);
      // Reset form on success (only if not using external state)
      if (!externalIsSubmitting) {
        setConfirmed(false);
        onClose();
      }
    } catch (err: any) {
      const marketplaceError = err instanceof MarketplaceError 
        ? err 
        : MarketplaceError.fromError(err);
      setError(marketplaceError);
    } finally {
      setInternalIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setConfirmed(false);
      setError(null);
      onClose();
    }
  };

  const handleRetry = () => {
    setError(null);
    handleSubmit();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Check className="w-5 h-5" />
            Accept Offer
          </DialogTitle>
          <DialogDescription>
            Review the offer details before accepting. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Offer Amount */}
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">Offer Amount</p>
              <div className="flex items-baseline justify-center gap-2">
                <span className="text-4xl font-bold">{offerAmount.toFixed(2)}</span>
                <span className="text-lg text-muted-foreground">{creatorToken.symbol}</span>
              </div>
            </div>
          </div>

          {/* Buyer Information */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Buyer</span>
              </div>
              <span className="font-mono text-sm">
                {offer.buyer.slice(0, 6)}...{offer.buyer.slice(-4)}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Offer Made</span>
              </div>
              <span className="text-sm">
                {offer.timestamp 
                  ? new Date(offer.timestamp * 1000).toLocaleString()
                  : 'Recently'}
              </span>
            </div>
          </div>

          {/* Fee Breakdown */}
          <div className="bg-muted/30 rounded-lg p-4 border space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Payment Breakdown</span>
            </div>
            
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Offer Amount</span>
              <span className="font-medium">{offerAmount.toFixed(2)} {creatorToken.symbol}</span>
            </div>
            
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Platform Fee ({PLATFORM_FEE_PERCENTAGE}%)</span>
              <span className="font-medium text-destructive">-{platformFee.toFixed(2)} {creatorToken.symbol}</span>
            </div>
            
            <div className="pt-2 border-t">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">You Receive</span>
                <span className="text-lg font-bold text-green-600">
                  {netProceeds.toFixed(2)} {creatorToken.symbol}
                </span>
              </div>
            </div>
          </div>

          {/* Confirmation Checkbox */}
          <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg border">
            <input
              type="checkbox"
              id="confirm"
              checked={confirmed}
              onChange={(e) => {
                setConfirmed(e.target.checked);
                if (error) setError(null);
              }}
              disabled={isSubmitting}
              className="mt-1 w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary focus:ring-offset-2"
              aria-describedby="confirm-label"
            />
            <label id="confirm-label" htmlFor="confirm" className="text-sm cursor-pointer">
              I understand that accepting this offer will transfer my NFT to the buyer and I will receive {netProceeds.toFixed(2)} {creatorToken.symbol} tokens. This action cannot be undone.
            </label>
          </div>

          {/* Enhanced Error Display with Suggested Actions and Retry */}
          {error && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <p className="text-sm font-medium text-destructive">
                  {error.getUserMessage()}
                </p>
                
                {/* Suggested Action */}
                {error.getSuggestedAction() && (
                  <p className="text-xs text-muted-foreground">
                    💡 {error.getSuggestedAction()}
                  </p>
                )}
                
                {/* Action Buttons */}
                <div className="flex gap-2 mt-2">
                  {/* Retry Button for retryable errors */}
                  {error.retryable && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRetry}
                      disabled={isSubmitting}
                      className="h-8 text-xs"
                    >
                      <RefreshCw className="w-3 h-3 mr-1" />
                      Retry
                    </Button>
                  )}
                  
                  {/* Dismiss Button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setError(null)}
                    disabled={isSubmitting}
                    className="h-8 text-xs"
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Important Notice */}
          <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-orange-700 dark:text-orange-400 mb-1">
                  Important
                </p>
                <p className="text-xs text-muted-foreground">
                  Once you accept this offer, the NFT will be immediately transferred to the buyer and all other pending offers will be cancelled.
                </p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Cancel and close dialog"
            className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !confirmed}
            className="bg-green-600 hover:bg-green-700 transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
            aria-label={isSubmitting ? 'Accepting offer, please wait' : `Accept offer of ${offerAmount.toFixed(2)} ${creatorToken.symbol}`}
          >
            {isSubmitting ? (
              <>
                <div 
                  className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" 
                  aria-hidden="true"
                />
                <span>Accepting Offer...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" aria-hidden="true" />
                <span>Accept Offer</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
