import { useState, useEffect, useCallback } from 'react';
import { MeetingAuctionService } from './meeting-auction-service';
import { usePara } from '@/components/providers/para-provider';
import type { 
  CreateAuctionParams, 
  ValidationResult, 
  TestResults, 
  ServiceStatus,
  PendingReturnsData
} from './types';
import type { TransactionReceipt } from 'viem';
import { ErrorFactory } from './errors';

/**
 * Hook for managing contract service
 */
export function useContractService() {
  const [service, setService] = useState<MeetingAuctionService | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { address, signer, provider, paraClient, walletId } = usePara();

  const initializeService = useCallback(async () => {
    try {
      if (!address || !signer) {
        throw new Error('Para wallet not connected');
      }

      // Create account data from Para provider with real wallet ID
      const accountData = {
        isConnected: true,
        embedded: {
          wallets: [{
            id: walletId || 'fallback-wallet-id',
            address: address,
            type: 'EVM'
          }]
        }
      };

      const contractService = new MeetingAuctionService();
      await contractService.initialize({
        accountData,
        paraClient: paraClient, // Use raw Para client instead of signer
        signTransactionHook: null
      });

      setService(contractService);
      setIsInitialized(true);
      setError(null);
    } catch (err) {
      const errorMessage = ErrorFactory.getUserFriendlyMessage(err as Error);
      setError(errorMessage);
      setIsInitialized(false);
    }
  }, [address, signer, paraClient, walletId]);

  useEffect(() => {
    if (address && signer && !isInitialized) {
      initializeService();
    }
  }, [address, signer, isInitialized, initializeService]);

  return {
    service,
    isInitialized,
    error,
    initializeService
  };
}

/**
 * Hook for auction operations
 */
export function useAuctionOperations() {
  const { service, isInitialized, error } = useContractService();
  const [isLoading, setIsLoading] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<TransactionReceipt | null>(null);

  const createAuction = useCallback(async (params: CreateAuctionParams): Promise<TransactionReceipt> => {
    if (!service || !isInitialized) {
      throw new Error('Service not initialized');
    }

    setIsLoading(true);
    try {
      const receipt = await service.createAuction(params);
      setLastTransaction(receipt);
      return receipt;
    } finally {
      setIsLoading(false);
    }
  }, [service, isInitialized]);

  const validateAuction = useCallback(async (twitterId: string): Promise<ValidationResult> => {
    if (!service || !isInitialized) {
      throw new Error('Service not initialized');
    }

    return await service.validateAuctionCreation(twitterId);
  }, [service, isInitialized]);

  const testContract = useCallback(async (): Promise<TestResults> => {
    if (!service || !isInitialized) {
      throw new Error('Service not initialized');
    }

    setIsLoading(true);
    try {
      return await service.testAllContractFunctions();
    } finally {
      setIsLoading(false);
    }
  }, [service, isInitialized]);

  return {
    createAuction,
    validateAuction,
    testContract,
    isLoading,
    lastTransaction,
    error,
    isReady: isInitialized && !error
  };
}

/**
 * Hook for service status monitoring
 */
export function useServiceStatus() {
  const { service, isInitialized } = useContractService();
  const [status, setStatus] = useState<ServiceStatus | null>(null);

  useEffect(() => {
    if (service && isInitialized) {
      setStatus(service.getStatus());
    }
  }, [service, isInitialized]);

  return status;
}

/**
 * Hook for wallet connection status
 */
export function useWalletStatus() {
  const { service, isInitialized } = useContractService();
  const [isConnected, setIsConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  useEffect(() => {
    if (service && isInitialized) {
      setIsConnected(service.isWalletConnected());
      setWalletAddress(service.getWalletAddress());
    }
  }, [service, isInitialized]);

  return {
    isConnected,
    walletAddress
  };
}

/**
 * Hook for managing expired auctions
 */
export function useExpiredAuctions() {
  const { service } = useContractService();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processExpiredAuctions = useCallback(async (auctionIds: number[]) => {
    if (!service) {
      setError('Service not initialized');
      return null;
    }

    try {
      setIsProcessing(true);
      setError(null);
      const receipt = await service.checkAndEndExpiredAuctions(auctionIds);
      return receipt;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process expired auctions';
      setError(errorMessage);
      throw err;
    } finally {
      setIsProcessing(false);
    }
  }, [service]);

  return {
    processExpiredAuctions,
    isProcessing,
    error
  };
}

/**
 * Hook for managing pending returns
 */
export function usePendingReturns() {
  const { service } = useContractService();
  const [pendingReturns, setPendingReturns] = useState<PendingReturnsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPendingReturns = useCallback(async (userAddress: string) => {
    if (!service) {
      setError('Service not initialized');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const data = await service.getAllPendingReturns(userAddress);
      setPendingReturns(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch pending returns';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [service]);

  const withdrawAllReturns = useCallback(async () => {
    if (!service) {
      setError('Service not initialized');
      return null;
    }

    try {
      setIsWithdrawing(true);
      setError(null);
      const receipt = await service.withdrawAllPendingReturns();
      // Refresh pending returns after withdrawal
      if (service.getWalletAddress()) {
        await fetchPendingReturns(service.getWalletAddress()!);
      }
      return receipt;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to withdraw returns';
      setError(errorMessage);
      throw err;
    } finally {
      setIsWithdrawing(false);
    }
  }, [service, fetchPendingReturns]);

  return {
    pendingReturns,
    fetchPendingReturns,
    withdrawAllReturns,
    isLoading,
    isWithdrawing,
    error
  };
}

/**
 * Hook for auction validation
 */
export function useAuctionValidation() {
  const { service } = useContractService();
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAuction = useCallback(async (twitterId: string) => {
    if (!service) {
      setError('Service not initialized');
      return;
    }

    try {
      setIsValidating(true);
      setError(null);
      const result = await service.validateAuctionCreation(twitterId);
      setValidation(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to validate auction';
      setError(errorMessage);
    } finally {
      setIsValidating(false);
    }
  }, [service]);

  return {
    validation,
    validateAuction,
    isValidating,
    error
  };
}
