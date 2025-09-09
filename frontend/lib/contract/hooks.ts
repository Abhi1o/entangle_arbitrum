import { useState, useEffect, useCallback } from 'react';
import { MeetingAuctionService } from './meeting-auction-service';
import { usePara } from '@/components/providers/para-provider';
import type { 
  CreateAuctionParams, 
  ValidationResult, 
  TestResults, 
  ServiceStatus 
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
  const { address, signer, provider } = usePara();

  const initializeService = useCallback(async () => {
    try {
      if (!address || !signer) {
        throw new Error('Para wallet not connected');
      }

      // Create mock account data from Para provider
      const accountData = {
        isConnected: true,
        embedded: {
          wallets: [{
            id: 'mock-wallet-id',
            address: address,
            type: 'EVM'
          }]
        }
      };

      const contractService = new MeetingAuctionService();
      await contractService.initialize({
        accountData,
        paraClient: signer as any, // Type assertion to bypass ParaClient interface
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
  }, [address, signer]);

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
