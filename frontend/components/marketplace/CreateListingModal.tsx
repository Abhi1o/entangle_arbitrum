'use client';

import React, { useState, useEffect } from 'react';
import { Tag, AlertCircle, Clock, DollarSign, CheckCircle2, Loader2 } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';

interface CreateListingModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokenId: string;
  creatorTokenSymbol: string;
  tradingWindowExpiresAt: number;
  platformFeeBps: number; // Platform fee in basis points (e.g., 250 = 2.5%)
  onSubmit: (price: string) => Promise<void>;
  isSubmitting?: boolean;
  needsApproval?: boolean;
  onApprove?: () => Promise<void>;
}

/**
 * CreateListingModal Component
 * 
 * Modal for creating a Seaport listing with:
 * - Price input field with creator token symbol
 * - Trading window end time display
 * - Platform fee calculation (2.5%)
 * - NFT approval flow if needed
 * - Transaction status and confirmation
 * 
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 14.1, 14.5, 15.4
 */
export default function CreateListingModal({
  isOpen,
  onClose,
  tokenId,
  creatorTokenSymbol,
  tradingWindowExpiresAt,
  platformFeeBps,
  onSubmit,
  isSubmitting: externalIsSubmitting = false,
  needsApproval = false,
  onApprove
}: CreateListingModalProps) {
  const [price, setPrice] = useState<string>('');
  const [internalIsSubmitting, setInternalIsSubmitting] = useState<boolean>(false);
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [approved, setApproved] = useState<boolean>(!needsApproval);
  
  const isSubmitting = externalIsSubmitting || internalIsSubmitting;

  // Reset approved state when needsApproval changes
  useEffect(() => {
    setApproved(!needsApproval);
  }, [needsApproval]);

  // Calculate platform fee
  const calculatePlatformFee = (priceValue: string): string => {
    if (!priceValue || isNaN(parseFloat(priceValue))) return '0';
    const priceNum = parseFloat(priceValue);
    const fee = (priceNum * platformFeeBps) / 10000;
    return fee.toFixed(2);
  };

  // Calculate net amount seller receives
  const calculateNetAmount = (priceValue: string): string => {
    if (!priceValue || isNaN(parseFloat(priceValue))) return '0';
    const priceNum = parseFloat(priceValue);
    const fee = (priceNum * platformFeeBps) / 10000;
    const net = priceNum - fee;
    return net.toFixed(2);
  };

  // Get trading window time remaining
  const getTimeRemaining = (): string => {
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

  // Validate price
  const validatePrice = (value: string): boolean => {
    setError('');

    if (!value || value.trim() === '') {
      setError('Price is required');
      return false;
    }

    const priceNum = parseFloat(value);

    if (isNaN(priceNum)) {
      setError('Please enter a valid number');
      return false;
    }

    if (priceNum <= 0) {
      setError('Price must be greater than 0');
      return false;
    }

    // Check if trading window has expired
    const now = Math.floor(Date.now() / 1000);
    if (now >= tradingWindowExpiresAt) {
      setError('Trading window has expired');
      return false;
    }

    return true;
  };

  // Handle NFT approval
  const handleApprove = async () => {
    if (!onApprove) return;

    setIsApproving(true);
    setError('');

    try {
      await onApprove();
      setApproved(true);
    } catch (err: any) {
      setError(err.message || 'Failed to approve NFT');
    } finally {
      setIsApproving(false);
    }
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!validatePrice(price)) {
      return;
    }

    if (!approved) {
      setError('Please approve NFT transfer first');
      return;
    }

    setInternalIsSubmitting(true);
    setError('');

    try {
      await onSubmit(price);
      
      // Reset form on success (only if not using external state)
      if (!externalIsSubmitting) {
        setPrice('');
        setApproved(!needsApproval);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create listing');
    } finally {
      setInternalIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting && !isApproving) {
      setPrice('');
      setError('');
      setApproved(!needsApproval);
      onClose();
    }
  };

  const platformFee = calculatePlatformFee(price);
  const netAmount = calculateNetAmount(price);
  const timeRemaining = getTimeRemaining();

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5" />
            List NFT for Sale
          </DialogTitle>
          <DialogDescription>
            Create a listing for your NFT. Buyers can purchase it instantly at your asking price.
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

          {/* Trading Window */}
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">Trading Window</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Expires in</span>
              <span className="font-mono font-bold text-primary">{timeRemaining}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
              <span>Closes on</span>
              <time dateTime={new Date(tradingWindowExpiresAt * 1000).toISOString()}>
                {new Date(tradingWindowExpiresAt * 1000).toLocaleString()}
              </time>
            </div>
          </div>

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
                placeholder="Enter listing price"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (error) setError('');
                }}
                onBlur={(e) => validatePrice(e.target.value)}
                disabled={isSubmitting || isApproving}
                className={`min-h-[44px] text-base pr-20 ${error ? 'border-destructive' : ''}`}
                aria-invalid={!!error}
                aria-describedby={error ? 'price-error' : undefined}
                required
              />
              <div 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none font-medium"
                aria-hidden="true"
              >
                {creatorTokenSymbol}
              </div>
            </div>
            {error && (
              <div id="price-error" className="flex items-center gap-1 text-sm text-destructive" role="alert">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Fee Breakdown */}
          {price && !isNaN(parseFloat(price)) && parseFloat(price) > 0 && (
            <div className="bg-muted/30 rounded-lg p-3 border space-y-2">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Fee Breakdown</span>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Listing Price</span>
                <span className="font-semibold">{parseFloat(price).toFixed(2)} {creatorTokenSymbol}</span>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Platform Fee ({(platformFeeBps / 100).toFixed(1)}%)</span>
                <span className="text-destructive">-{platformFee} {creatorTokenSymbol}</span>
              </div>
              
              <div className="pt-2 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">You Receive</span>
                  <span className="text-lg font-bold text-green-600 dark:text-green-400">
                    {netAmount} {creatorTokenSymbol}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* NFT Approval Section */}
          {needsApproval && !approved && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
              <div className="flex items-start gap-2 mb-3">
                <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-1">
                    NFT Approval Required
                  </p>
                  <p className="text-xs text-muted-foreground mb-3">
                    You need to approve Seaport to transfer your NFT. This is a one-time approval per NFT.
                  </p>
                  <Button
                    size="sm"
                    onClick={handleApprove}
                    disabled={isApproving || isSubmitting}
                    className="w-full min-h-[44px]"
                  >
                    {isApproving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                        <span>Approving...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 mr-2" aria-hidden="true" />
                        <span>Approve NFT</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Approval Success */}
          {approved && needsApproval && (
            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium text-green-700 dark:text-green-400">
                  NFT Approved Successfully
                </span>
              </div>
            </div>
          )}

          {/* Important Notice */}
          <div className="bg-muted/30 rounded-lg p-3 border">
            <p className="text-xs text-muted-foreground">
              <strong>Note:</strong> Your NFT will be available for instant purchase at the listed price. 
              The listing will automatically expire when the trading window closes.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting || isApproving}
            aria-label="Cancel and close dialog"
            className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || isApproving || !price || !approved}
            aria-label={isSubmitting ? 'Creating listing, please wait' : 'Create listing'}
            className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                <span>Creating Listing...</span>
              </>
            ) : (
              <>
                <Tag className="w-4 h-4 mr-2" aria-hidden="true" />
                <span>Create Listing</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
