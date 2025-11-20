import { useState, useCallback, useRef } from 'react';
import type { TransactionReceipt } from 'viem';
import type { TransactionState, TransactionMetadata } from '@/components/marketplace/TransactionStateManager';
import { MarketplaceError } from '@/lib/marketplace-service';

/**
 * Transaction execution options
 */
export interface TransactionOptions {
  operationType?: string;
  maxRetries?: number;
  onSuccess?: (receipt: TransactionReceipt) => void;
  onError?: (error: Error) => void;
  onStateChange?: (state: TransactionState, metadata?: TransactionMetadata) => void;
}

/**
 * Transaction state hook return type
 */
export interface UseTransactionStateReturn {
  state: TransactionState;
  metadata: TransactionMetadata;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  execute: <T extends TransactionReceipt>(
    operation: () => Promise<T>,
    options?: TransactionOptions
  ) => Promise<T | null>;
  retry: () => Promise<void>;
  reset: () => void;
}

/**
 * Hook for managing transaction states with retry logic
 * 
 * Features:
 * - Automatic state transitions (preparing -> signing -> pending -> confirming -> success/error)
 * - Transaction hash tracking
 * - Block explorer integration
 * - Retry logic with exponential backoff
 * - Error handling and recovery
 */
export function useTransactionState(): UseTransactionStateReturn {
  const [state, setState] = useState<TransactionState>('idle');
  const [metadata, setMetadata] = useState<TransactionMetadata>({});
  
  // Store last operation for retry
  const lastOperationRef = useRef<{
    operation: () => Promise<any>;
    options?: TransactionOptions;
  } | null>(null);
  
  /**
   * Update state and metadata
   */
  const updateState = useCallback((
    newState: TransactionState,
    newMetadata?: Partial<TransactionMetadata>
  ) => {
    setState(newState);
    if (newMetadata) {
      setMetadata(prev => ({ ...prev, ...newMetadata }));
    }
  }, []);
  
  /**
   * Reset state to idle
   */
  const reset = useCallback(() => {
    setState('idle');
    setMetadata({});
    lastOperationRef.current = null;
  }, []);
  
  /**
   * Execute transaction with automatic state management
   */
  const execute = useCallback(async <T extends TransactionReceipt>(
    operation: () => Promise<T>,
    options: TransactionOptions = {}
  ): Promise<T | null> => {
    const {
      operationType = 'transaction',
      maxRetries = 3,
      onSuccess,
      onError,
      onStateChange
    } = options;
    
    // Store operation for retry
    lastOperationRef.current = { operation, options };
    
    // Reset metadata but keep retry count if retrying
    const currentRetryCount = metadata.retryCount || 0;
    setMetadata({ retryCount: currentRetryCount });
    
    try {
      // State: Preparing
      updateState('preparing', { retryCount: currentRetryCount });
      onStateChange?.('preparing', { retryCount: currentRetryCount });
      
      // Small delay to show preparing state
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // State: Signing
      updateState('signing', { retryCount: currentRetryCount });
      onStateChange?.('signing', { retryCount: currentRetryCount });
      
      // Execute the operation (this will prompt wallet signature)
      const receipt = await operation();
      
      // State: Pending (transaction submitted)
      updateState('pending', {
        hash: receipt.transactionHash || undefined,
        from: receipt.from || undefined,
        to: receipt.to || undefined,
        retryCount: currentRetryCount
      });
      onStateChange?.('pending', {
        hash: receipt.transactionHash || undefined,
        from: receipt.from || undefined,
        to: receipt.to || undefined,
        retryCount: currentRetryCount
      });
      
      // State: Confirming (waiting for confirmation)
      updateState('confirming', {
        hash: receipt.transactionHash || undefined,
        from: receipt.from || undefined,
        to: receipt.to || undefined,
        retryCount: currentRetryCount
      });
      onStateChange?.('confirming', {
        hash: receipt.transactionHash || undefined,
        from: receipt.from || undefined,
        to: receipt.to || undefined,
        retryCount: currentRetryCount
      });
      
      // Check if transaction was successful
      if (receipt.status === 'reverted') {
        throw new Error('Transaction was reverted by the contract');
      }
      
      // State: Success
      const successMetadata: TransactionMetadata = {
        hash: receipt.transactionHash || undefined,
        blockNumber: Number(receipt.blockNumber),
        from: receipt.from || undefined,
        to: receipt.to || undefined,
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: receipt.effectiveGasPrice?.toString(),
        retryCount: currentRetryCount
      };
      
      updateState('success', successMetadata);
      onStateChange?.('success', successMetadata);
      onSuccess?.(receipt);
      
      // Auto-reset after success (optional)
      setTimeout(() => {
        if (state === 'success') {
          reset();
        }
      }, 5000);
      
      return receipt;
      
    } catch (error: any) {
      console.error('Transaction error:', error);
      
      // Handle user rejection
      if (
        error.message?.toLowerCase().includes('user rejected') ||
        error.message?.toLowerCase().includes('user denied') ||
        error.code === 4001 ||
        error.code === 'ACTION_REJECTED'
      ) {
        const rejectedMetadata: TransactionMetadata = {
          error,
          errorMessage: 'You rejected the transaction',
          retryable: true,
          retryCount: currentRetryCount
        };
        updateState('rejected', rejectedMetadata);
        onStateChange?.('rejected', rejectedMetadata);
        onError?.(error);
        return null;
      }
      
      // Determine if error is retryable
      const isRetryable = (error as any).retryable !== undefined 
        ? (error as any).retryable 
        : true;
      
      // Check if we should retry
      const shouldRetry = isRetryable && currentRetryCount < maxRetries;
      
      const errorMetadata: TransactionMetadata = {
        error,
        errorMessage: (error as any).getUserMessage 
          ? (error as any).getUserMessage() 
          : error.message || 'Transaction failed',
        retryable: isRetryable,
        retryCount: currentRetryCount,
        hash: metadata.hash // Keep hash if we had one
      };
      
      updateState('error', errorMetadata);
      onStateChange?.('error', errorMetadata);
      onError?.(error);
      
      // Auto-retry if applicable
      if (shouldRetry) {
        console.log(`Auto-retrying transaction (attempt ${currentRetryCount + 1}/${maxRetries})...`);
        
        // Exponential backoff
        const delay = 1000 * Math.pow(2, currentRetryCount);
        await new Promise(resolve => setTimeout(resolve, delay));
        
        // Increment retry count and retry
        setMetadata(prev => ({ ...prev, retryCount: currentRetryCount + 1 }));
        return execute(operation, options);
      }
      
      return null;
    }
  }, [state, metadata, updateState, reset]);
  
  /**
   * Retry last operation
   */
  const retry = useCallback(async () => {
    if (!lastOperationRef.current) {
      console.warn('No operation to retry');
      return;
    }
    
    const { operation, options } = lastOperationRef.current;
    
    // Reset retry count for manual retry
    setMetadata(prev => ({ ...prev, retryCount: 0 }));
    
    await execute(operation, options);
  }, [execute]);
  
  // Computed states
  const isLoading = ['preparing', 'signing', 'pending', 'confirming'].includes(state);
  const isSuccess = state === 'success';
  const isError = state === 'error';
  
  return {
    state,
    metadata,
    isLoading,
    isSuccess,
    isError,
    execute,
    retry,
    reset
  };
}
