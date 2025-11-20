/**
 * Seaport Notification Service
 * 
 * User-friendly error messages and success notifications for Seaport marketplace operations.
 * Integrates with existing toast notification system and error logging infrastructure.
 * 
 * Requirements: 13.1, 13.2, 13.3, 13.4, 13.5
 */

import React from 'react';
import { toast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { 
  SeaportError,
  WalletNotConnectedError,
  InsufficientBalanceError,
  TradingWindowExpiredError,
  InvalidOrderParametersError,
  TransactionFailedError,
  ApprovalRequiredError,
  OrderNotFoundError,
  OrderExpiredError,
  NotNFTOwnerError,
  UnauthorizedError,
  InitializationError,
  NetworkError,
  parseSeaportError,
  getUserErrorMessage,
  type ParsedError,
  type ErrorContext,
} from './seaport-errors';
import { logError, logWarning, logInfo } from './error-logger';

// ============================================================================
// TYPES
// ============================================================================

export interface NotificationOptions {
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive';
  duration?: number;
  actionLabel?: string;
  actionOnClick?: () => void;
}

export interface SuccessNotificationOptions {
  operation: string;
  txHash?: string;
  details?: string;
  duration?: number;
}

// ============================================================================
// NOTIFICATION SERVICE
// ============================================================================

export class SeaportNotificationService {
  private static instance: SeaportNotificationService;
  private notificationQueue: Map<string, number> = new Map();
  private readonly THROTTLE_MS = 3000; // Don't show same error more than once per 3 seconds

  private constructor() {}

  /**
   * Get singleton instance
   */
  public static getInstance(): SeaportNotificationService {
    if (!SeaportNotificationService.instance) {
      SeaportNotificationService.instance = new SeaportNotificationService();
    }
    return SeaportNotificationService.instance;
  }

  /**
   * Display error notification
   * Requirement: 13.1, 13.2, 13.3, 13.4 - User-friendly error messages
   */
  public notifyError(error: any, context?: ErrorContext): void {
    // Parse the error
    const parsedError = parseSeaportError(error, context);

    // Log the error
    logError(error, 'SeaportNotificationService', context);

    // Check if we should throttle this notification
    if (this.shouldThrottle(parsedError.type)) {
      console.log('Throttling notification for error type:', parsedError.type);
      return;
    }

    // Get notification options based on error type
    const options = this.getErrorNotificationOptions(parsedError);

    // Show toast notification
    toast({
      title: options.title,
      description: options.description,
      variant: options.variant || 'destructive',
      duration: options.duration || 5000,
      action: options.actionLabel && options.actionOnClick ? (
        React.createElement(ToastAction, {
          altText: options.actionLabel,
          onClick: options.actionOnClick
        }, options.actionLabel) as any
      ) : undefined,
    });

    // Update throttle timestamp
    this.updateThrottle(parsedError.type);
  }

  /**
   * Display success notification
   * Requirement: 13.5 - Success notifications with transaction links
   */
  public notifySuccess(options: SuccessNotificationOptions): void {
    const { operation, txHash, details, duration = 5000 } = options;

    // Log success
    logInfo(`${operation} succeeded`, 'SeaportNotificationService', {
      txHash,
      details,
    });

    // Build description with transaction link
    let description = `${operation} completed successfully.`;
    if (details) {
      description += ` ${details}`;
    }

    // Show toast notification
    toast({
      title: '✅ Success',
      description,
      variant: 'default',
      duration,
      action: txHash ? (
        React.createElement(ToastAction, {
          altText: 'View Transaction',
          onClick: () => {
            window.open(this.getExplorerUrl(txHash), '_blank');
          }
        }, 'View Transaction') as any
      ) : undefined,
    });
  }

  /**
   * Display wallet connection error
   * Requirement: 13.1 - Clear messages for wallet connection issues
   */
  public notifyWalletError(error: WalletNotConnectedError): void {
    toast({
      title: '🔌 Wallet Not Connected',
      description: error.getUserMessage(),
      variant: 'destructive',
      duration: 5000,
      action: React.createElement(ToastAction, {
        altText: 'Connect Wallet',
        onClick: () => {
          // Trigger wallet connection modal
          window.dispatchEvent(new CustomEvent('open-wallet-modal'));
        }
      }, 'Connect Wallet') as any,
    });
  }

  /**
   * Display insufficient balance error
   * Requirement: 13.2 - Show balance requirements when insufficient funds
   */
  public notifyInsufficientBalance(error: InsufficientBalanceError): void {
    toast({
      title: '💰 Insufficient Balance',
      description: error.getUserMessage(),
      variant: 'destructive',
      duration: 7000,
      action: React.createElement(ToastAction, {
        altText: 'Get Tokens',
        onClick: () => {
          // Navigate to token acquisition page
          window.location.href = '/market-place';
        }
      }, 'Get Tokens') as any,
    });
  }

  /**
   * Display trading window error
   * Requirement: 13.3 - Explain trading window restrictions
   */
  public notifyTradingWindowError(error: TradingWindowExpiredError): void {
    toast({
      title: '⏰ Trading Window Expired',
      description: error.getUserMessage(),
      variant: 'destructive',
      duration: 7000,
    });
  }

  /**
   * Display approval required notification
   * Requirement: 13.1 - Clear approval requirement messages
   */
  public notifyApprovalRequired(error: ApprovalRequiredError): void {
    toast({
      title: '✋ Approval Required',
      description: error.getUserMessage(),
      variant: 'default',
      duration: 7000,
      action: React.createElement(ToastAction, {
        altText: 'Approve',
        onClick: () => {
          // Trigger approval flow
          window.dispatchEvent(new CustomEvent('request-approval', {
            detail: { tokenType: error.tokenType, address: error.address }
          }));
        }
      }, 'Approve') as any,
    });
  }

  /**
   * Display network error with retry option
   * Requirement: 13.4 - Retry mechanisms for network errors
   */
  public notifyNetworkError(error: NetworkError, retryFn?: () => void): void {
    toast({
      title: '🌐 Network Error',
      description: error.getUserMessage(),
      variant: 'destructive',
      duration: 7000,
      action: retryFn ? React.createElement(ToastAction, {
        altText: 'Retry',
        onClick: retryFn
      }, 'Retry') as any : undefined,
    });
  }

  /**
   * Display transaction pending notification
   */
  public notifyTransactionPending(operation: string, txHash?: string): void {
    toast({
      title: '⏳ Transaction Pending',
      description: `${operation} is being processed. Please wait...`,
      variant: 'default',
      duration: 10000,
      action: txHash ? React.createElement(ToastAction, {
        altText: 'View Transaction',
        onClick: () => {
          window.open(this.getExplorerUrl(txHash), '_blank');
        }
      }, 'View Transaction') as any : undefined,
    });
  }

  /**
   * Display transaction confirmed notification
   */
  public notifyTransactionConfirmed(operation: string, txHash: string): void {
    this.notifySuccess({
      operation,
      txHash,
      duration: 7000,
    });
  }

  /**
   * Display listing created notification
   */
  public notifyListingCreated(tokenId: string, price: string, token: string, txHash: string): void {
    this.notifySuccess({
      operation: 'Listing Created',
      txHash,
      details: `NFT #${tokenId} listed for ${price} ${token}.`,
      duration: 7000,
    });
  }

  /**
   * Display offer created notification
   */
  public notifyOfferCreated(tokenId: string, amount: string, token: string, txHash: string): void {
    this.notifySuccess({
      operation: 'Offer Created',
      txHash,
      details: `Offer of ${amount} ${token} placed on NFT #${tokenId}.`,
      duration: 7000,
    });
  }

  /**
   * Display trade executed notification
   */
  public notifyTradeExecuted(tokenId: string, price: string, token: string, txHash: string): void {
    this.notifySuccess({
      operation: 'Trade Executed',
      txHash,
      details: `NFT #${tokenId} traded for ${price} ${token}.`,
      duration: 7000,
    });
  }

  /**
   * Display order cancelled notification
   */
  public notifyOrderCancelled(orderType: 'listing' | 'offer', txHash: string): void {
    this.notifySuccess({
      operation: `${orderType === 'listing' ? 'Listing' : 'Offer'} Cancelled`,
      txHash,
      duration: 5000,
    });
  }

  /**
   * Display approval granted notification
   */
  public notifyApprovalGranted(tokenType: 'NFT' | 'Token', txHash: string): void {
    this.notifySuccess({
      operation: `${tokenType} Approval Granted`,
      txHash,
      details: 'You can now proceed with your marketplace operation.',
      duration: 5000,
    });
  }

  /**
   * Display retry attempt notification
   * Requirement: 13.4 - Retry mechanisms for network errors
   */
  public notifyRetryAttempt(operation: string, attempt: number, maxAttempts: number): void {
    // Only show for first few attempts to avoid spam
    if (attempt <= 2) {
      toast({
        title: '🔄 Retrying...',
        description: `Retrying ${operation} (attempt ${attempt}/${maxAttempts})`,
        variant: 'default',
        duration: 2000,
      });
    }
  }

  /**
   * Display max retries exceeded notification
   */
  public notifyMaxRetriesExceeded(operation: string): void {
    toast({
      title: '❌ Operation Failed',
      description: `${operation} failed after multiple attempts. Please try again later.`,
      variant: 'destructive',
      duration: 7000,
    });
  }

  /**
   * Get notification options based on parsed error
   */
  private getErrorNotificationOptions(parsedError: ParsedError): NotificationOptions {
    const baseOptions: NotificationOptions = {
      description: parsedError.userMessage,
      variant: 'destructive',
      duration: 5000,
    };

    switch (parsedError.type) {
      case 'wallet':
        return {
          ...baseOptions,
          title: '🔌 Wallet Error',
          actionLabel: 'Connect Wallet',
          actionOnClick: () => window.dispatchEvent(new CustomEvent('open-wallet-modal')),
        };

      case 'balance':
        return {
          ...baseOptions,
          title: '💰 Insufficient Balance',
          duration: 7000,
          actionLabel: 'Get Tokens',
          actionOnClick: () => window.location.href = '/market-place',
        };

      case 'trading_window':
        return {
          ...baseOptions,
          title: '⏰ Trading Window Expired',
          duration: 7000,
        };

      case 'order':
        return {
          ...baseOptions,
          title: '📋 Order Error',
          duration: 5000,
        };

      case 'transaction':
        return {
          ...baseOptions,
          title: '❌ Transaction Failed',
          duration: 7000,
          actionLabel: parsedError.context?.txHash ? 'View Transaction' : undefined,
          actionOnClick: parsedError.context?.txHash ? () => window.open(this.getExplorerUrl(parsedError.context!.txHash!), '_blank') : undefined,
        };

      case 'approval':
        return {
          ...baseOptions,
          title: '✋ Approval Required',
          variant: 'default',
          duration: 7000,
        };

      case 'network':
        return {
          ...baseOptions,
          title: '🌐 Network Error',
          duration: 7000,
        };

      default:
        return {
          ...baseOptions,
          title: '⚠️ Error',
          duration: 5000,
        };
    }
  }

  /**
   * Check if notification should be throttled
   */
  private shouldThrottle(errorType: string): boolean {
    const lastNotified = this.notificationQueue.get(errorType);
    if (!lastNotified) return false;

    const now = Date.now();
    return (now - lastNotified) < this.THROTTLE_MS;
  }

  /**
   * Update throttle timestamp
   */
  private updateThrottle(errorType: string): void {
    this.notificationQueue.set(errorType, Date.now());
  }

  /**
   * Get Snowtrace explorer URL for transaction
   * Requirement: 13.5 - Transaction links to Snowtrace
   */
  private getExplorerUrl(txHash: string): string {
    // Check if we're on testnet or mainnet
    const isTestnet = process.env.NEXT_PUBLIC_NETWORK === 'fuji' || 
                      process.env.NEXT_PUBLIC_CHAIN_ID === '43113';
    
    const baseUrl = isTestnet 
      ? 'https://testnet.snowtrace.io'
      : 'https://snowtrace.io';
    
    return `${baseUrl}/tx/${txHash}`;
  }

  /**
   * Clear notification throttle (for testing)
   */
  public clearThrottle(): void {
    this.notificationQueue.clear();
  }
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Get singleton instance
 */
export function getNotificationService(): SeaportNotificationService {
  return SeaportNotificationService.getInstance();
}

/**
 * Notify error (convenience function)
 */
export function notifySeaportError(error: any, context?: ErrorContext): void {
  SeaportNotificationService.getInstance().notifyError(error, context);
}

/**
 * Notify success (convenience function)
 */
export function notifySeaportSuccess(options: SuccessNotificationOptions): void {
  SeaportNotificationService.getInstance().notifySuccess(options);
}

/**
 * Notify wallet error (convenience function)
 */
export function notifyWalletError(error: WalletNotConnectedError): void {
  SeaportNotificationService.getInstance().notifyWalletError(error);
}

/**
 * Notify insufficient balance (convenience function)
 */
export function notifyInsufficientBalance(error: InsufficientBalanceError): void {
  SeaportNotificationService.getInstance().notifyInsufficientBalance(error);
}

/**
 * Notify trading window error (convenience function)
 */
export function notifyTradingWindowError(error: TradingWindowExpiredError): void {
  SeaportNotificationService.getInstance().notifyTradingWindowError(error);
}

/**
 * Notify approval required (convenience function)
 */
export function notifyApprovalRequired(error: ApprovalRequiredError): void {
  SeaportNotificationService.getInstance().notifyApprovalRequired(error);
}

/**
 * Notify network error (convenience function)
 */
export function notifyNetworkError(error: NetworkError, retryFn?: () => void): void {
  SeaportNotificationService.getInstance().notifyNetworkError(error, retryFn);
}

/**
 * Notify transaction pending (convenience function)
 */
export function notifyTransactionPending(operation: string, txHash?: string): void {
  SeaportNotificationService.getInstance().notifyTransactionPending(operation, txHash);
}

/**
 * Notify transaction confirmed (convenience function)
 */
export function notifyTransactionConfirmed(operation: string, txHash: string): void {
  SeaportNotificationService.getInstance().notifyTransactionConfirmed(operation, txHash);
}

/**
 * Notify listing created (convenience function)
 */
export function notifyListingCreated(tokenId: string, price: string, token: string, txHash: string): void {
  SeaportNotificationService.getInstance().notifyListingCreated(tokenId, price, token, txHash);
}

/**
 * Notify offer created (convenience function)
 */
export function notifyOfferCreated(tokenId: string, amount: string, token: string, txHash: string): void {
  SeaportNotificationService.getInstance().notifyOfferCreated(tokenId, amount, token, txHash);
}

/**
 * Notify trade executed (convenience function)
 */
export function notifyTradeExecuted(tokenId: string, price: string, token: string, txHash: string): void {
  SeaportNotificationService.getInstance().notifyTradeExecuted(tokenId, price, token, txHash);
}

/**
 * Notify order cancelled (convenience function)
 */
export function notifyOrderCancelled(orderType: 'listing' | 'offer', txHash: string): void {
  SeaportNotificationService.getInstance().notifyOrderCancelled(orderType, txHash);
}

/**
 * Notify approval granted (convenience function)
 */
export function notifyApprovalGranted(tokenType: 'NFT' | 'Token', txHash: string): void {
  SeaportNotificationService.getInstance().notifyApprovalGranted(tokenType, txHash);
}

/**
 * Notify retry attempt (convenience function)
 */
export function notifyRetryAttempt(operation: string, attempt: number, maxAttempts: number): void {
  SeaportNotificationService.getInstance().notifyRetryAttempt(operation, attempt, maxAttempts);
}

/**
 * Notify max retries exceeded (convenience function)
 */
export function notifyMaxRetriesExceeded(operation: string): void {
  SeaportNotificationService.getInstance().notifyMaxRetriesExceeded(operation);
}

// Export singleton instance
export const seaportNotificationService = SeaportNotificationService.getInstance();
