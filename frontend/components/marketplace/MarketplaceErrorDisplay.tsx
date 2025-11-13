'use client';

import React from 'react';
import { AlertCircle, AlertTriangle, RefreshCw, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MarketplaceError, MarketplaceErrorCode } from '@/lib/marketplace-service';

interface MarketplaceErrorDisplayProps {
  error: MarketplaceError | Error | string | null;
  onRetry?: () => void;
  onGetTokens?: () => void;
  onDismiss?: () => void;
  className?: string;
}

export default function MarketplaceErrorDisplay({
  error,
  onRetry,
  onGetTokens,
  onDismiss,
  className = ''
}: MarketplaceErrorDisplayProps) {
  if (!error) return null;

  // Convert to MarketplaceError if needed
  let marketplaceError: MarketplaceError;
  if (error instanceof MarketplaceError) {
    marketplaceError = error;
  } else if (error instanceof Error) {
    marketplaceError = new MarketplaceError(
      MarketplaceErrorCode.TRANSACTION_FAILED,
      error.message
    );
  } else {
    marketplaceError = new MarketplaceError(
      MarketplaceErrorCode.TRANSACTION_FAILED,
      String(error)
    );
  }

  const userMessage = marketplaceError.getUserMessage();
  const suggestedAction = marketplaceError.getSuggestedAction();
  const isRecoverable = marketplaceError.recoverable;
  const isRetryable = marketplaceError.retryable;

  // Determine severity
  const isWarning = marketplaceError.code === MarketplaceErrorCode.USER_REJECTED;
  const isError = !isWarning;

  // Get appropriate icon and colors
  const Icon = isWarning ? AlertTriangle : AlertCircle;
  const bgColor = isWarning 
    ? 'bg-yellow-500/10 border-yellow-500/20' 
    : 'bg-destructive/10 border-destructive/20';
  const iconColor = isWarning ? 'text-yellow-500' : 'text-destructive';
  const textColor = isWarning 
    ? 'text-yellow-700 dark:text-yellow-400' 
    : 'text-destructive';

  return (
    <div className={`rounded-lg p-4 border ${bgColor} ${className}`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 ${iconColor} mt-0.5 flex-shrink-0`} />
        
        <div className="flex-1 min-w-0">
          {/* Error Title */}
          <p className={`text-sm font-medium ${textColor} mb-1`}>
            {getErrorTitle(marketplaceError.code)}
          </p>
          
          {/* Error Message */}
          <p className="text-sm text-muted-foreground mb-2">
            {userMessage}
          </p>

          {/* Suggested Action */}
          {suggestedAction && (
            <p className="text-xs text-muted-foreground mb-3">
              💡 {suggestedAction}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            {/* Retry Button */}
            {isRetryable && onRetry && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="h-7 text-xs"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Try Again
              </Button>
            )}

            {/* Get Tokens Button */}
            {marketplaceError.code === MarketplaceErrorCode.INSUFFICIENT_BALANCE && onGetTokens && (
              <Button
                variant="outline"
                size="sm"
                onClick={onGetTokens}
                className="h-7 text-xs"
              >
                Get Tokens
                <ExternalLink className="w-3 h-3 ml-1" />
              </Button>
            )}

            {/* Dismiss Button */}
            {onDismiss && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onDismiss}
                className="h-7 text-xs"
              >
                Dismiss
              </Button>
            )}
          </div>

          {/* Technical Details (for debugging) */}
          {process.env.NODE_ENV === 'development' && marketplaceError.details && (
            <details className="mt-3">
              <summary className="text-xs text-muted-foreground cursor-pointer hover:underline">
                Technical Details
              </summary>
              <pre className="mt-2 text-xs bg-muted/50 p-2 rounded overflow-auto max-h-32">
                {JSON.stringify(marketplaceError.details, null, 2)}
              </pre>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Get user-friendly error title
 */
function getErrorTitle(code: MarketplaceErrorCode): string {
  switch (code) {
    case MarketplaceErrorCode.TRADING_WINDOW_EXPIRED:
      return 'Trading Window Closed';
    case MarketplaceErrorCode.INSUFFICIENT_BALANCE:
      return 'Insufficient Balance';
    case MarketplaceErrorCode.NOT_NFT_OWNER:
      return 'Not NFT Owner';
    case MarketplaceErrorCode.LISTING_NOT_ACTIVE:
      return 'Listing Not Available';
    case MarketplaceErrorCode.OFFER_NOT_ACTIVE:
      return 'Offer Not Available';
    case MarketplaceErrorCode.USER_REJECTED:
      return 'Transaction Cancelled';
    case MarketplaceErrorCode.NETWORK_ERROR:
      return 'Network Error';
    case MarketplaceErrorCode.INVALID_PRICE:
      return 'Invalid Price';
    case MarketplaceErrorCode.INVALID_AMOUNT:
      return 'Invalid Amount';
    case MarketplaceErrorCode.APPROVAL_FAILED:
      return 'Approval Failed';
    case MarketplaceErrorCode.GAS_ESTIMATION_FAILED:
      return 'Gas Estimation Failed';
    case MarketplaceErrorCode.TIMEOUT:
      return 'Transaction Timeout';
    case MarketplaceErrorCode.TRANSACTION_FAILED:
      return 'Transaction Failed';
    default:
      return 'Error';
  }
}
