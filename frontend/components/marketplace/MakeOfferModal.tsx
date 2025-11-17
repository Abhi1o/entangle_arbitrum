'use client';

import React, { useState, useEffect } from 'react';
import { TrendingUp, AlertCircle, Wallet, ExternalLink } from 'lucide-react';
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
import type { CreatorTokenInfo } from '@/lib/marketplace-service';
import { validateOfferAmount, debounce } from '@/lib/marketplace-validation';

interface MakeOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokenId: string;
  creatorToken: CreatorTokenInfo;
  userBalance: string;
  tradingWindowExpiresAt?: number;
  onSubmit: (amount: string) => Promise<void>;
  onGetTokens: () => void;
  isSubmitting?: boolean;
}

export default function MakeOfferModal({
  isOpen,
  onClose,
  tokenId,
  creatorToken,
  userBalance,
  tradingWindowExpiresAt,
  onSubmit,
  onGetTokens,
  isSubmitting: externalIsSubmitting = false
}: MakeOfferModalProps) {
  const [amount, setAmount] = useState<string>('');
  const [internalIsSubmitting, setInternalIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [warning, setWarning] = useState<string>('');
  const [hasSufficientBalance, setHasSufficientBalance] = useState<boolean>(true);
  
  const isSubmitting = externalIsSubmitting || internalIsSubmitting;

  const balance = parseFloat(userBalance) || 0;

  useEffect(() => {
    if (amount) {
      const offerAmount = parseFloat(amount);
      setHasSufficientBalance(!isNaN(offerAmount) && offerAmount <= balance);
    }
  }, [amount, balance]);

  // Real-time validation with debounce
  const validateAmountRealTime = debounce((value: string) => {
    if (!value) {
      setError('');
      setWarning('');
      return;
    }

    const result = validateOfferAmount(value, userBalance, creatorToken.symbol);
    
    if (!result.isValid) {
      setError(result.error || '');
      setWarning('');
    } else {
      setError('');
      // Check for warnings (e.g., trading window closing soon)
      if (tradingWindowExpiresAt) {
        const timeRemaining = tradingWindowExpiresAt * 1000 - Date.now();
        const oneHour = 60 * 60 * 1000;
        if (timeRemaining < oneHour && timeRemaining > 0) {
          const minutesRemaining = Math.floor(timeRemaining / (60 * 1000));
          setWarning(`Trading window closes in ${minutesRemaining} minutes`);
        }
      }
    }
  }, 300);

  const validateAmount = (value: string): boolean => {
    setError('');
    setWarning('');

    const result = validateOfferAmount(value, userBalance, creatorToken.symbol);
    
    if (!result.isValid) {
      setError(result.error || '');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    console.log('🔵 [MakeOfferModal] handleSubmit CALLED');
    console.log('🔵 [MakeOfferModal] Amount:', amount);
    console.log('🔵 [MakeOfferModal] Token ID:', tokenId);
    console.log('🔵 [MakeOfferModal] Creator Token:', creatorToken);
    
    if (!validateAmount(amount)) {
      console.error('❌ [MakeOfferModal] Amount validation failed');
      return;
    }
    
    console.log('✅ [MakeOfferModal] Amount validated, submitting...');

    setInternalIsSubmitting(true);
    setError('');

    try {
      console.log('🚀 [MakeOfferModal] Calling onSubmit with amount:', amount);
      await onSubmit(amount);
      console.log('✅ [MakeOfferModal] onSubmit completed successfully');
      
      // Reset form on success (only if not using external state)
      if (!externalIsSubmitting) {
        setAmount('');
        onClose();
      }
    } catch (err: any) {
      console.error('❌ [MakeOfferModal] onSubmit failed:', err);
      console.error('❌ [MakeOfferModal] Error message:', err.message);
      setError(err.message || 'Failed to make offer');
    } finally {
      setInternalIsSubmitting(false);
      console.log('🔵 [MakeOfferModal] handleSubmit completed');
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setAmount('');
      setError('');
      onClose();
    }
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

          {/* Balance Display */}
          <div className={`rounded-lg p-3 border ${
            hasSufficientBalance 
              ? 'bg-primary/5 border-primary/20' 
              : 'bg-destructive/5 border-destructive/20'
          }`}>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Wallet className={`w-4 h-4 ${
                  hasSufficientBalance ? 'text-primary' : 'text-destructive'
                }`} />
                <span className="text-sm font-medium">Your Balance</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleGetTokens}
                className="h-6 text-xs"
              >
                Get Tokens
                <ExternalLink className="w-3 h-3 ml-1" />
              </Button>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold">{balance.toFixed(2)}</span>
              <span className="text-sm text-muted-foreground">{creatorToken.symbol}</span>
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
                  validateAmountRealTime(e.target.value);
                }}
                onBlur={(e) => validateAmount(e.target.value)}
                disabled={isSubmitting}
                className={`min-h-[44px] text-base pr-20 ${error ? 'border-destructive' : warning ? 'border-yellow-500' : ''}`}
                aria-invalid={!!error}
                aria-describedby={error ? 'amount-error' : warning ? 'amount-warning' : undefined}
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

          {/* Balance Comparison */}
          {amount && !isNaN(parseFloat(amount)) && (
            <div className="bg-muted/30 rounded-lg p-3 border">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Required</span>
                <span className="font-semibold">{parseFloat(amount).toFixed(2)} {creatorToken.symbol}</span>
              </div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Available</span>
                <span className="font-semibold">{balance.toFixed(2)} {creatorToken.symbol}</span>
              </div>
              <div className="flex items-center justify-between text-sm pt-2 border-t">
                <span className="text-muted-foreground">Remaining</span>
                <span className={`font-semibold ${
                  balance - parseFloat(amount) >= 0 ? 'text-green-600' : 'text-destructive'
                }`}>
                  {(balance - parseFloat(amount)).toFixed(2)} {creatorToken.symbol}
                </span>
              </div>
            </div>
          )}

          {/* Quick Amount Buttons */}
          {balance > 0 && (
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="Quick amount selections">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount((balance * 0.25).toFixed(2))}
                disabled={isSubmitting}
                aria-label={`Set amount to 25% of balance: ${(balance * 0.25).toFixed(2)} ${creatorToken.symbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                25%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount((balance * 0.5).toFixed(2))}
                disabled={isSubmitting}
                aria-label={`Set amount to 50% of balance: ${(balance * 0.5).toFixed(2)} ${creatorToken.symbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                50%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount((balance * 0.75).toFixed(2))}
                disabled={isSubmitting}
                aria-label={`Set amount to 75% of balance: ${(balance * 0.75).toFixed(2)} ${creatorToken.symbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                75%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount(balance.toFixed(2))}
                disabled={isSubmitting}
                aria-label={`Set amount to maximum balance: ${balance.toFixed(2)} ${creatorToken.symbol}`}
                className="transition-all hover:scale-105 min-h-[44px]"
              >
                Max
              </Button>
            </div>
          )}

          {/* Escrow Notice */}
          <div className="bg-muted/30 rounded-lg p-3 border">
            <p className="text-xs text-muted-foreground">
              <strong>Note:</strong> Your tokens will be held in escrow until the offer is accepted or cancelled.
              You can cancel your offer at any time to get your tokens back.
            </p>
          </div>

          {/* Insufficient Balance Warning */}
          {!hasSufficientBalance && amount && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-destructive mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-destructive mb-1">
                    Insufficient Balance
                  </p>
                  <p className="text-xs text-muted-foreground mb-2">
                    You need {parseFloat(amount).toFixed(2)} {creatorToken.symbol} but only have {balance.toFixed(2)} {creatorToken.symbol}.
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
            disabled={isSubmitting || !amount || !hasSufficientBalance}
            aria-label={isSubmitting ? 'Making offer, please wait' : 'Submit offer'}
            className="transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <div 
                  className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" 
                  aria-hidden="true"
                />
                <span>Making Offer...</span>
              </>
            ) : (
              'Make Offer'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
