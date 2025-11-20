'use client';

import React, { useState, useEffect } from 'react';
import { ShoppingCart, AlertCircle, User, Wallet, ExternalLink, DollarSign, RefreshCw } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Listing, CreatorTokenInfo } from '@/lib/marketplace-service';
import { MarketplaceError } from '@/lib/marketplace-service';

interface BuyNowModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing | null;
  creatorToken: CreatorTokenInfo;
  userBalance: string;
  onSubmit: () => Promise<void>;
  onGetTokens: () => void;
  isSubmitting?: boolean;
}

export default function BuyNowModal({
  isOpen,
  onClose,
  listing,
  creatorToken,
  userBalance,
  onSubmit,
  onGetTokens,
  isSubmitting: externalIsSubmitting = false
}: BuyNowModalProps) {
  const [internalIsSubmitting, setInternalIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<MarketplaceError | null>(null);
  const [confirmed, setConfirmed] = useState<boolean>(false);
  const [hasSufficientBalance, setHasSufficientBalance] = useState<boolean>(true);
  
  const isSubmitting = externalIsSubmitting || internalIsSubmitting;

  const balance = parseFloat(userBalance) || 0;
  const price = listing ? parseFloat(listing.price) : 0;

  useEffect(() => {
    setHasSufficientBalance(balance >= price);
  }, [balance, price]);

  if (!listing) return null;

  const handleSubmit = async () => {
    if (!confirmed) {
      setError(new MarketplaceError(
        'INVALID_AMOUNT' as any,
        'Please confirm you want to purchase this NFT',
        undefined,
        false,
        false
      ));
      return;
    }

    if (!hasSufficientBalance) {
      setError(new MarketplaceError(
        'INSUFFICIENT_BALANCE' as any,
        'Insufficient balance to complete purchase',
        undefined,
        false,
        false,
        'Get more tokens from the marketplace'
      ));
      return;
    }

    setInternalIsSubmitting(true);
    setError(null);

    try {
      await onSubmit();
      // Reset form on success (only if not using external state)
      if (!externalIsSubmitting) {
        setConfirmed(false);
        onClose();
      }
    } catch (err: any) {
      // Convert error to MarketplaceError if it isn't already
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

  const handleGetTokens = () => {
    onGetTokens();
    handleClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            Buy NFT Now
          </DialogTitle>
          <DialogDescription>
            Review the purchase details before completing the transaction.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Purchase Price */}
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">Purchase Price</p>
              <div className="flex items-baseline justify-center gap-2">
                <span className="text-4xl font-bold">{price.toFixed(2)}</span>
                <span className="text-lg text-muted-foreground">{creatorToken.symbol}</span>
              </div>
            </div>
          </div>

          {/* Seller Information */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Seller</span>
              </div>
              <span className="font-mono text-sm">
                {listing.seller.slice(0, 6)}...{listing.seller.slice(-4)}
              </span>
            </div>
          </div>

          {/* Balance Check */}
          <div className={`rounded-lg p-4 border ${
            hasSufficientBalance 
              ? 'bg-primary/5 border-primary/20' 
              : 'bg-destructive/5 border-destructive/20'
          }`}>
            <div className="flex items-center gap-2 mb-3">
              <Wallet className={`w-4 h-4 ${
                hasSufficientBalance ? 'text-primary' : 'text-destructive'
              }`} />
              <span className="text-sm font-medium">Balance Check</span>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Required</span>
                <span className="font-medium">{price.toFixed(2)} {creatorToken.symbol}</span>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Your Balance</span>
                <span className="font-medium">{balance.toFixed(2)} {creatorToken.symbol}</span>
              </div>
              
              <div className="pt-2 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">After Purchase</span>
                  <span className={`text-lg font-bold ${
                    balance - price >= 0 ? 'text-green-600' : 'text-destructive'
                  }`}>
                    {(balance - price).toFixed(2)} {creatorToken.symbol}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Insufficient Balance Warning */}
          {!hasSufficientBalance && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-destructive mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-destructive mb-1">
                    Insufficient Balance
                  </p>
                  <p className="text-xs text-muted-foreground mb-2">
                    You need {price.toFixed(2)} {creatorToken.symbol} but only have {balance.toFixed(2)} {creatorToken.symbol}.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGetTokens}
                    className="h-7 text-xs"
                  >
                    Get {creatorToken.symbol} Tokens
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Confirmation Checkbox */}
          {hasSufficientBalance && (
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
                I confirm that I want to purchase this NFT for {price.toFixed(2)} {creatorToken.symbol} tokens. This action cannot be undone.
              </label>
            </div>
          )}

          {/* Enhanced Error Display with Suggested Actions and Retry */}
          {error && (
            <div className="space-y-3">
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
            </div>
          )}

          {/* Important Notice */}
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-1">
                  Instant Purchase
                </p>
                <p className="text-xs text-muted-foreground">
                  This is an instant purchase. The NFT will be transferred to you immediately after the transaction is confirmed on the blockchain.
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
            disabled={isSubmitting || !confirmed || !hasSufficientBalance}
            className="bg-green-600 hover:bg-green-700 transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
            aria-label={isSubmitting ? 'Processing purchase, please wait' : `Buy NFT now for ${price.toFixed(2)} ${creatorToken.symbol}`}
          >
            {isSubmitting ? (
              <>
                <div 
                  className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" 
                  aria-hidden="true"
                />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4 mr-2" aria-hidden="true" />
                <span>Buy Now</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
