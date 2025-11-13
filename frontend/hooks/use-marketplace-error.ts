/**
 * Marketplace Error Handling Hook
 * 
 * Provides utilities for handling marketplace errors with user-friendly feedback
 */

import { useCallback } from 'react';
import { toast } from 'sonner';
import { MarketplaceError, MarketplaceErrorCode } from '@/lib/marketplace-service';

export interface UseMarketplaceErrorOptions {
  onGetTokens?: () => void;
  onRetry?: () => void;
}

export function useMarketplaceError(options: UseMarketplaceErrorOptions = {}) {
  const { onGetTokens, onRetry } = options;

  /**
   * Handle marketplace error with appropriate user feedback
   */
  const handleError = useCallback((error: any) => {
    console.error('Marketplace error:', error);

    // Convert to MarketplaceError if needed
    let marketplaceError: MarketplaceError;
    if (error instanceof MarketplaceError) {
      marketplaceError = error;
    } else if (error instanceof Error) {
      marketplaceError = new MarketplaceError(
        MarketplaceErrorCode.TRANSACTION_FAILED,
        error.message,
        error
      );
    } else {
      marketplaceError = new MarketplaceError(
        MarketplaceErrorCode.TRANSACTION_FAILED,
        String(error)
      );
    }

    const userMessage = marketplaceError.getUserMessage();
    const suggestedAction = marketplaceError.getSuggestedAction();

    // Show appropriate toast based on error type
    switch (marketplaceError.code) {
      case MarketplaceErrorCode.USER_REJECTED:
        toast.info('Transaction Cancelled', {
          description: userMessage
        });
        break;

      case MarketplaceErrorCode.INSUFFICIENT_BALANCE:
        toast.error('Insufficient Balance', {
          description: userMessage,
          action: onGetTokens ? {
            label: 'Get Tokens',
            onClick: onGetTokens
          } : undefined
        });
        break;

      case MarketplaceErrorCode.NETWORK_ERROR:
      case MarketplaceErrorCode.TIMEOUT:
        toast.error('Network Error', {
          description: userMessage,
          action: onRetry ? {
            label: 'Retry',
            onClick: onRetry
          } : undefined
        });
        break;

      case MarketplaceErrorCode.TRADING_WINDOW_EXPIRED:
        toast.error('Trading Closed', {
          description: userMessage
        });
        break;

      case MarketplaceErrorCode.GAS_ESTIMATION_FAILED:
        toast.warning('Gas Estimation Failed', {
          description: userMessage + (suggestedAction ? ` ${suggestedAction}` : '')
        });
        break;

      default:
        toast.error('Transaction Failed', {
          description: userMessage,
          action: marketplaceError.retryable && onRetry ? {
            label: 'Retry',
            onClick: onRetry
          } : undefined
        });
    }

    return marketplaceError;
  }, [onGetTokens, onRetry]);

  /**
   * Show success toast
   */
  const showSuccess = useCallback((title: string, description?: string) => {
    toast.success(title, {
      description
    });
  }, []);

  /**
   * Show loading toast
   */
  const showLoading = useCallback((title: string, description?: string) => {
    return toast.loading(title, {
      description
    });
  }, []);

  /**
   * Dismiss toast
   */
  const dismissToast = useCallback((toastId: string | number) => {
    toast.dismiss(toastId);
  }, []);

  return {
    handleError,
    showSuccess,
    showLoading,
    dismissToast
  };
}
