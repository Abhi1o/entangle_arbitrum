'use client';

import React, { useState, useEffect } from 'react';
import { TrendingUp, AlertCircle, Wallet, Clock, CheckCircle2, Loader2 } from 'lucide-react';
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
import type { SeaportOrder } from '@/lib/seaport-service';

interface MakeOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokenId: string;
  creatorTokenSymbol: string;
  userBalance: string;
  currentHighestOffer?: SeaportOrder | null;
  tradingWindowExpiresAt: number;
  onSubmit: (amount: string, expirationTime: number) => Promise<void>;
  isSubmitting?: boolean;
  needsApproval?: boolean;
  onApprove?: (amount: string) => Promise<void>;
}

/**
 * MakeOfferModal Component
 * 
 * Modal for creating a Seaport offer with:
 * - Offer amount input with balance check
 * - Display of current highest offer
 * - Token approval flow if needed
 * - Expiration time selector
 * - Transaction status display
 * 
 * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 14.1, 14.5
 */
export default function MakeOfferModal({
  isOpen,
  onClose,
  tokenId,
  creatorTokenSymbol,
  userBalance,
  currentHighestOffer,
  tradingWindowExpiresAt,
  onSubmit,
  isSubmitting: externalIsSubmitting = false,
  needsApproval = false,
  onApprove
}: MakeOfferModalProps) {
  const [amount, setAmount] = useState<string>('');
  const [expirationHours, setExpirationHours] = useState<string>('24');
  const [internalIsSubmitting, setInternalIsSubmitting] = useState<boolean>(false);
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [warning, setWarning] = useState<string>('');
  const [approved, setApproved] = useState<boolean>(!needsApproval);
  
  const isSubmitting = externalIsSubmitting || internalIsSubmitting;
  const balance = parseFloat(userBalance) || 0;

  // Reset approved state when needsApproval changes
  useEffect(() => {
    setApproved(!needsApproval);
  }, [needsApproval]);

  // Check if user has sufficient balance
  const hasSufficientBalance = (): boolean => {
    if (!amount) return true;
    const offerAmount = parseFloat(amount);
    return !isNaN(offerAmount) && offerAmount <= balance;
  };

  // Calculate expiration timestamp
  const calculateExpirationTime = (): number => {
    const hours = parseFloat(expirationHours) || 24;
    const now = Math.floor(Date.now() / 1000);
    const expiration = now + (hours * 3600);
    
    // Cap at trading window expiration
    return Math.min(expiration, tradingWindowExpiresAt);
  };

  // Validate offer amount
  const validateAmount = (value: string): boolean => {
    setError('');
    setWarning('');

    if (!value || value.trim() === '') {
      setError('Offer amount is required');
      return false;
    }

    const offerAmount = parseFloat(value);

    if (isNaN(offerAmount)) {
      setError('Please enter a valid number');
      return false;
    }

    if (offerAmount <= 0) {
      setError('Offer amount must be greater than 0');
      return false;
    }

    if (offerAmount > balance) {
      setError(`Insufficient balance. You have ${balance.toFixed(2)} ${creatorTokenSymbol}`);
      return false;
    }

    // Check if offer is lower than current highest
    if (currentHighestOffer && !currentHighestOffer.isFulfilled && !currentHighestOffer.isCancelled) {
      const highestAmount = parseFloat(currentHighestOffer.price);
      if (offerAmount <= highestAmount) {
        setWarning(`Your offer is lower than the current highest offer of ${highestAmount.toFixed(2)} ${creatorTokenSymbol}`);
      }
    }

    // Check if trading window is closing soon
    const now = Math.floor(Date.now() / 1000);
    const timeRemaining = tradingWindowExpiresAt - now;
    if (timeRemaining < 3600 && timeRemaining > 0) {
      const minutesRemaining = Math.floor(timeRemaining / 60);
      setWarning(`Trading window closes in ${minutesRemaining} minutes`);
    }

    return true;
  };

  // Handle token approval
  const handleApprove = async () => {
    if (!onApprove || !amount) return;

    if (!validateAmount(amount)) {
      return;
    }

    setIsApproving(true);
    setError('');

    try {
      await onApprove(amount);
      setApproved(true);
    } catch (err: any) {
      setError(err.message || 'Failed to approve tokens');
    } finally {
      setIsApproving(false);
    }
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!validateAmount(amount)) {
      return;
    }

    if (!approved) {
      setError('Please approve token transfer first');
      return;
    }

    const expirationTime = calculateExpirationTime();

    setInternalIsSubmitting(true);
    setError('');

    try {
      await onSubmit(amount, expirationTime);
      
      // Reset form on success (only if not using external state)
      if (!externalIsSubmitting) {
        setAmount('');
        setExpirationHours('24');
        setApproved(!needsApproval);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to make offer');
    } finally {
      setInternalIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting && !isApproving) {
      setAmount('');
      setExpirationHours('24');
      setError('');
      setWarning('');
      setApproved(!needsApproval);
      onClose();
    }
  };

  const sufficientBalance = hasSufficientBalance();

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Make an Offer
          </DialogTitle>
          <DialogDescription>
            Make an offer on this NFT. The seller can accept your offer at any time.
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

          {/* Current Highest Offer */}
          {currentHighestOffer && !currentHighestOffer.isFulfilled && !currentHighestOffer.isCancelled && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">Current Highest Offer</span>
                <span className="text-lg font-bold text-primary">
                  {parseFloat(currentHighestOffer.price).toFixed(2)} {creatorTokenSymbol}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Your offer should be higher to be competitive
              </p>
            </div>
          )}

          {/* Balance Display */}
          <div className={`rounded-lg p-3 border ${
            sufficientBalance 
              ? 'bg-primary/5 border-primary/20' 
              : 'bg-destructive/5 border-destructive/20'
          }`}>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Wallet className={`w-4 h-4 ${
                  sufficientBalance ? 'text-primary' : 'text-destructive'
                }`} />
                <span className="text-sm font-medium">Your Balance</span>
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold">{balance.toFixed(2)}</span>
              <span className="text-sm text-muted-foreground">{creatorTokenSymbol}</span>
            </div>
          </div>

          {/* Amount Input */}
          <div className="space-y-2">
            <Label htmlFor="amount" className="text-base">
              Offer Amount <span className="text-destructive" aria-label="required">*</span>
            </Label>
            <div className="relative">
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                max={balance}
                placeholder="Enter offer amount"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                  if (warning) setWarning('');
                }}
                onBlur={(e) => validateAmount(e.target.value)}
                disabled={isSubmitting || isApproving}
                className={`min-h-[44px] text-base pr-20 ${error ? 'border-destructive' : warning ? 'border-yellow-500' : ''}`}
                aria-invalid={!!error}
                aria-describedby={error ? 'amount-error' : warning ? 'amount-warning' : undefined}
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
              <div id="amount-error" className="flex items-center gap-1 text-sm text-destructive" role="alert">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {!error && warning && (
              <div id="amount-warning" className="flex items-center gap-1 text-sm text-yellow-600" role="alert">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                <span>{warning}</span>
              </div>
            )}
          </div>

          {/* Quick Amount Buttons */}
          {balance > 0 && (
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="Quick amount selections">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount((balance * 0.25).toFixed(2))}
                disabled={isSubmitting || isApproving}
                aria-label={`Set amount to 25% of balance: ${(balance * 0.25).toFixed(2)} ${creatorTokenSymbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                25%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount((balance * 0.5).toFixed(2))}
                disabled={isSubmitting || isApproving}
                aria-label={`Set amount to 50% of balance: ${(balance * 0.5).toFixed(2)} ${creatorTokenSymbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                50%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount((balance * 0.75).toFixed(2))}
                disabled={isSubmitting || isApproving}
                aria-label={`Set amount to 75% of balance: ${(balance * 0.75).toFixed(2)} ${creatorTokenSymbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                75%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount(balance.toFixed(2))}
                disabled={isSubmitting || isApproving}
                aria-label={`Set amount to maximum balance: ${balance.toFixed(2)} ${creatorTokenSymbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                Max
              </Button>
            </div>
          )}

          {/* Expiration Time Selector */}
          <div className="space-y-2">
            <Label htmlFor="expiration" className="text-base flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Offer Expires In
            </Label>
            <div className="relative">
              <Input
                id="expiration"
                type="number"
                step="1"
                min="1"
                max="168"
                placeholder="24"
                value={expirationHours}
                onChange={(e) => setExpirationHours(e.target.value)}
                disabled={isSubmitting || isApproving}
                className="min-h-[44px] text-base pr-20"
              />
              <div 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none font-medium"
                aria-hidden="true"
              >
                hours
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Your offer will automatically expire after this time or when the trading window closes, whichever comes first.
            </p>
          </div>

          {/* Token Approval Section */}
          {needsApproval && !approved && amount && parseFloat(amount) > 0 && (
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
              <div className="flex items-start gap-2 mb-3">
                <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-1">
                    Token Approval Required
                  </p>
                  <p className="text-xs text-muted-foreground mb-3">
                    You need to approve Seaport to transfer {amount} {creatorTokenSymbol} tokens for this offer.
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
                        <span>Approve Tokens</span>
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
                  Tokens Approved Successfully
                </span>
              </div>
            </div>
          )}

          {/* Escrow Notice */}
          <div className="bg-muted/30 rounded-lg p-3 border">
            <p className="text-xs text-muted-foreground">
              <strong>Note:</strong> Your tokens will be held in escrow until the offer is accepted or cancelled.
              You can cancel your offer at any time to get your tokens back.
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
            disabled={isSubmitting || isApproving || !amount || !sufficientBalance || !approved}
            aria-label={isSubmitting ? 'Making offer, please wait' : 'Submit offer'}
            className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                <span>Making Offer...</span>
              </>
            ) : (
              <>
                <TrendingUp className="w-4 h-4 mr-2" aria-hidden="true" />
                <span>Make Offer</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
