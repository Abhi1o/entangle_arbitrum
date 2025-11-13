'use client';

import React, { useState } from 'react';
import { Tag, AlertCircle, TrendingUp } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Offer, CreatorTokenInfo } from '@/lib/marketplace-service';
import { validateListingPrice, debounce } from '@/lib/marketplace-validation';

interface ListForSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokenId: string;
  creatorToken: CreatorTokenInfo;
  currentOffers: Offer[];
  tradingWindowExpiresAt?: number;
  onSubmit: (price: string) => Promise<void>;
  isSubmitting?: boolean;
}

export default function ListForSaleModal({
  isOpen,
  onClose,
  tokenId,
  creatorToken,
  currentOffers,
  tradingWindowExpiresAt,
  onSubmit,
  isSubmitting: externalIsSubmitting = false
}: ListForSaleModalProps) {
  const [price, setPrice] = useState<string>('');
  const [internalIsSubmitting, setInternalIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [warning, setWarning] = useState<string>('');
  
  const isSubmitting = externalIsSubmitting || internalIsSubmitting;

  const highestOffer = currentOffers.length > 0 
    ? Math.max(...currentOffers.map(o => parseFloat(o.amount)))
    : 0;

  // Real-time validation with debounce
  const validatePriceRealTime = debounce((value: string) => {
    if (!value) {
      setError('');
      setWarning('');
      return;
    }

    const result = validateListingPrice(value, creatorToken.symbol);
    
    if (!result.isValid) {
      setError(result.error || '');
      setWarning('');
    } else {
      setError('');
      // Check if price is below highest offer
      const numValue = parseFloat(value);
      if (highestOffer > 0 && numValue < highestOffer) {
        setWarning(`Price is below the highest offer of ${highestOffer.toFixed(2)} ${creatorToken.symbol}`);
      } else {
        setWarning('');
      }
    }
  }, 300);

  const validatePrice = (value: string): boolean => {
    setError('');
    setWarning('');

    const result = validateListingPrice(value, creatorToken.symbol);
    
    if (!result.isValid) {
      setError(result.error || '');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validatePrice(price)) {
      return;
    }

    setInternalIsSubmitting(true);
    setError('');

    try {
      await onSubmit(price);
      // Reset form on success (only if not using external state)
      if (!externalIsSubmitting) {
        setPrice('');
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create listing');
    } finally {
      setInternalIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setPrice('');
      setError('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5" />
            List NFT for Sale
          </DialogTitle>
          <DialogDescription>
            Set a fixed price for your NFT. Buyers can purchase it instantly at this price.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* NFT Info */}
          <div className="bg-muted/50 rounded-lg p-3 border">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Token ID</span>
              <span className="font-mono font-semibold">#{tokenId}</span>
            </div>
          </div>

          {/* Highest Offer Reference */}
          {highestOffer > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">Highest Current Offer</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold">{highestOffer}</span>
                <span className="text-sm text-muted-foreground">{creatorToken.symbol}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Consider pricing above this to maximize value
              </p>
            </div>
          )}

          {/* Price Input */}
          <div className="space-y-2">
            <Label htmlFor="price" className="text-base">
              Listing Price <span className="text-destructive" aria-label="required">*</span>
            </Label>
            <div className="relative">
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                placeholder="Enter price"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  validatePriceRealTime(e.target.value);
                }}
                onBlur={(e) => validatePrice(e.target.value)}
                disabled={isSubmitting}
                className={`min-h-[44px] text-base pr-20 ${error ? 'border-destructive' : warning ? 'border-yellow-500' : ''}`}
                aria-invalid={!!error}
                aria-describedby={error ? 'price-error' : warning ? 'price-warning' : 'price-help'}
                required
              />
              <div 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none font-medium"
                aria-hidden="true"
              >
                {creatorToken.symbol}
              </div>
            </div>
            {error && (
              <div id="price-error" className="flex items-center gap-1 text-sm text-destructive" role="alert">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {!error && warning && (
              <div id="price-warning" className="flex items-center gap-1 text-sm text-yellow-600" role="alert">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                <span>{warning}</span>
              </div>
            )}
            <p id="price-help" className="text-xs text-muted-foreground">
              Payment will be in {creatorToken.name} ({creatorToken.symbol}) tokens
            </p>
          </div>

          {/* Price Suggestion */}
          {highestOffer > 0 && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Quick price suggestions">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPrice((highestOffer * 1.1).toFixed(2))}
                disabled={isSubmitting}
                aria-label={`Set price to 10% above highest offer: ${(highestOffer * 1.1).toFixed(2)} ${creatorToken.symbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                +10% ({(highestOffer * 1.1).toFixed(2)})
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPrice((highestOffer * 1.2).toFixed(2))}
                disabled={isSubmitting}
                aria-label={`Set price to 20% above highest offer: ${(highestOffer * 1.2).toFixed(2)} ${creatorToken.symbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                +20% ({(highestOffer * 1.2).toFixed(2)})
              </Button>
            </div>
          )}

          {/* Fee Notice */}
          <div className="bg-muted/30 rounded-lg p-3 border">
            <p className="text-xs text-muted-foreground">
              <strong>Note:</strong> A 2.5% platform fee will be deducted from the sale price.
              {price && !isNaN(parseFloat(price)) && (
                <span className="block mt-1">
                  You will receive: <strong>{(parseFloat(price) * 0.975).toFixed(2)} {creatorToken.symbol}</strong>
                </span>
              )}
            </p>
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
            disabled={isSubmitting || !price}
            aria-label={isSubmitting ? 'Creating listing, please wait' : 'Create listing for sale'}
            className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <div 
                  className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" 
                  aria-hidden="true"
                />
                <span>Creating Listing...</span>
              </>
            ) : (
              'List for Sale'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
