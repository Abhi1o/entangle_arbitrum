'use client';

import React from 'react';
import { Loader2, CheckCircle2, XCircle, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { env } from '@/lib/env-config';
import { getCurrentNetwork } from '@/lib/contract/config';

/**
 * Transaction state types
 */
export type TransactionState = 
  | 'idle'
  | 'preparing'
  | 'signing'
  | 'pending'
  | 'confirming'
  | 'success'
  | 'error'
  | 'rejected';

/**
 * Transaction metadata
 */
export interface TransactionMetadata {
  hash?: string;
  blockNumber?: number;
  from?: string;
  to?: string;
  gasUsed?: string;
  effectiveGasPrice?: string;
  error?: Error;
  errorMessage?: string;
  retryable?: boolean;
  retryCount?: number;
}

/**
 * Transaction state manager props
 */
export interface TransactionStateManagerProps {
  state: TransactionState;
  metadata?: TransactionMetadata;
  operationType?: string; // e.g., "listing", "offer", "trade"
  onRetry?: () => void;
  onDismiss?: () => void;
  showInline?: boolean; // Show inline vs modal
}

/**
 * Get explorer URL for transaction
 */
function getExplorerUrl(hash: string): string {
  const network = getCurrentNetwork();
  const explorerBase = network === 'ARBITRUM_SEPOLIA'
    ? env.getArbitrumSepoliaExplorerUrl()
    : env.getEthereumExplorerUrl();
  return `${explorerBase}/tx/${hash}`;
}

/**
 * Get explorer URL for address
 */
function getAddressExplorerUrl(address: string): string {
  const network = getCurrentNetwork();
  const explorerBase = network === 'ARBITRUM_SEPOLIA'
    ? env.getArbitrumSepoliaExplorerUrl()
    : env.getEthereumExplorerUrl();
  return `${explorerBase}/address/${address}`;
}

/**
 * Format address for display
 */
function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Get state-specific UI configuration
 */
function getStateConfig(state: TransactionState, operationType?: string) {
  const operation = operationType || 'transaction';
  
  switch (state) {
    case 'preparing':
      return {
        icon: Loader2,
        iconClass: 'text-blue-500 animate-spin',
        title: 'Preparing Transaction',
        message: `Preparing your ${operation}...`,
        bgClass: 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800',
      };
    case 'signing':
      return {
        icon: Loader2,
        iconClass: 'text-purple-500 animate-spin',
        title: 'Waiting for Signature',
        message: 'Please sign the transaction in your wallet',
        bgClass: 'bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800',
      };
    case 'pending':
      return {
        icon: Loader2,
        iconClass: 'text-yellow-500 animate-spin',
        title: 'Transaction Pending',
        message: 'Your transaction has been submitted to the blockchain',
        bgClass: 'bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800',
      };
    case 'confirming':
      return {
        icon: Loader2,
        iconClass: 'text-orange-500 animate-spin',
        title: 'Confirming Transaction',
        message: 'Waiting for blockchain confirmation...',
        bgClass: 'bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800',
      };
    case 'success':
      return {
        icon: CheckCircle2,
        iconClass: 'text-green-500',
        title: 'Transaction Successful',
        message: `Your ${operation} was completed successfully!`,
        bgClass: 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800',
      };
    case 'error':
      return {
        icon: XCircle,
        iconClass: 'text-red-500',
        title: 'Transaction Failed',
        message: 'The transaction failed. Please try again.',
        bgClass: 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800',
      };
    case 'rejected':
      return {
        icon: AlertTriangle,
        iconClass: 'text-orange-500',
        title: 'Transaction Rejected',
        message: 'You rejected the transaction',
        bgClass: 'bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800',
      };
    default:
      return null;
  }
}

/**
 * Transaction State Manager Component
 * 
 * Displays transaction state with loading indicators, explorer links,
 * transaction hashes, and retry functionality.
 */
export default function TransactionStateManager({
  state,
  metadata = {},
  operationType,
  onRetry,
  onDismiss,
  showInline = false
}: TransactionStateManagerProps) {
  const config = getStateConfig(state, operationType);
  
  // Don't render if idle
  if (state === 'idle' || !config) {
    return null;
  }
  
  const Icon = config.icon;
  const showRetry = state === 'error' && metadata.retryable && onRetry;
  const showDismiss = (state === 'success' || state === 'error' || state === 'rejected') && onDismiss;
  
  const content = (
    <div className={`rounded-lg border p-4 ${config.bgClass}`}>
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className="flex-shrink-0 mt-0.5">
          <Icon className={`w-5 h-5 ${config.iconClass}`} />
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h4 className="font-semibold text-sm mb-1">
            {config.title}
          </h4>
          
          {/* Message */}
          <p className="text-sm text-muted-foreground mb-3">
            {metadata.errorMessage || config.message}
          </p>
          
          {/* Transaction Details */}
          {metadata.hash && (
            <div className="space-y-2 mb-3">
              {/* Transaction Hash */}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground font-medium">Transaction:</span>
                <code className="font-mono bg-background/50 px-2 py-0.5 rounded">
                  {formatAddress(metadata.hash)}
                </code>
                <a
                  href={getExplorerUrl(metadata.hash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:text-primary/80 transition-colors"
                >
                  <span>View</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              
              {/* Block Number */}
              {metadata.blockNumber && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground font-medium">Block:</span>
                  <code className="font-mono bg-background/50 px-2 py-0.5 rounded">
                    {metadata.blockNumber.toLocaleString()}
                  </code>
                </div>
              )}
              
              {/* From Address */}
              {metadata.from && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground font-medium">From:</span>
                  <code className="font-mono bg-background/50 px-2 py-0.5 rounded">
                    {formatAddress(metadata.from)}
                  </code>
                  <a
                    href={getAddressExplorerUrl(metadata.from)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:text-primary/80 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
              
              {/* Gas Used */}
              {metadata.gasUsed && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground font-medium">Gas Used:</span>
                  <code className="font-mono bg-background/50 px-2 py-0.5 rounded">
                    {parseInt(metadata.gasUsed).toLocaleString()}
                  </code>
                </div>
              )}
            </div>
          )}
          
          {/* Retry Count */}
          {metadata.retryCount && metadata.retryCount > 0 && (
            <div className="text-xs text-muted-foreground mb-3">
              Retry attempt {metadata.retryCount} of 3
            </div>
          )}
          
          {/* Actions */}
          {(showRetry || showDismiss) && (
            <div className="flex items-center gap-2 mt-3">
              {showRetry && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onRetry}
                  className="h-8 text-xs"
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  Retry Transaction
                </Button>
              )}
              {showDismiss && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onDismiss}
                  className="h-8 text-xs"
                >
                  Dismiss
                </Button>
              )}
            </div>
          )}
          
          {/* Helpful Tips */}
          {state === 'pending' && (
            <div className="mt-3 text-xs text-muted-foreground bg-background/50 rounded p-2">
              💡 <strong>Tip:</strong> You can close this window. The transaction will continue processing on the blockchain.
            </div>
          )}
          
          {state === 'error' && metadata.retryable && (
            <div className="mt-3 text-xs text-muted-foreground bg-background/50 rounded p-2">
              💡 <strong>Tip:</strong> This error is temporary. Try again or check your wallet for more details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
  
  // Render inline or in card
  if (showInline) {
    return content;
  }
  
  return (
    <Card className="border-0 shadow-lg">
      <CardContent className="p-0">
        {content}
      </CardContent>
    </Card>
  );
}

/**
 * Compact transaction state indicator for buttons
 */
export function TransactionStateIndicator({
  state,
  operationType
}: {
  state: TransactionState;
  operationType?: string;
}) {
  if (state === 'idle') {
    return null;
  }
  
  const config = getStateConfig(state, operationType);
  if (!config) {
    return null;
  }
  
  const Icon = config.icon;
  
  return (
    <div className="inline-flex items-center gap-2">
      <Icon className={`w-4 h-4 ${config.iconClass}`} />
      <span className="text-sm">{config.title}</span>
    </div>
  );
}
