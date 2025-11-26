import { useState, useEffect, useCallback } from 'react';
import { useAccount } from '@getpara/react-sdk';
import { 
  MeetingAuctionService, 
  ViemAuctionError,
  ParaWalletError,
  TransactionError
} from '@/lib/contract';
import { toast } from 'sonner';

export interface AuctionData {
  id: bigint;
  host: string;
  startBlock: bigint;
  endBlock: bigint;
  reservePrice: bigint;
  highestBid: bigint;
  highestBidder: string;
  meetingMetadataIPFS: string;
  hostTwitterId: string;
  ended: boolean;
  meetingScheduled: boolean;
  duration: bigint;
  nftTokenId: bigint;
}

export interface CreateAuctionParams {
  host: string;
  twitterId: string;
  duration: number; // in blocks
  reservePrice: string; // in ETH
  metadataIPFS: string;
  meetingDuration: number; // in minutes
}

export interface BidParams {
  auctionId: number;
  bidAmount: string; // in ETH
}

export interface TransactionResult {
  success: boolean;
  transactionHash?: string;
  blockNumber?: bigint;
  gasUsed?: bigint;
  error?: string;
}

export const useViemAuction = (network: 'ARBITRUM_SEPOLIA' | 'MAINNET' | 'ETHEREUM' = 'ARBITRUM_SEPOLIA') => {
  const [service, setService] = useState<MeetingAuctionService | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const account = useAccount();

  // Initialize service when account changes
  useEffect(() => {
    const initService = async () => {
      if (!account.isConnected || !account.embedded?.wallets?.length) {
        setIsInitialized(false);
        setService(null);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const newService = MeetingAuctionService.getInstance(network);
        const initialized = await newService.initialize({
          accountData: account,
          paraClient: undefined // This hook doesn't have Para client
        });
        
        if (initialized) {
          setService(newService);
          setIsInitialized(true);
          console.log('✅ MeetingAuctionService initialized successfully');
        } else {
          setError('Failed to initialize auction service');
          setIsInitialized(false);
        }
      } catch (err) {
        console.error('❌ Failed to initialize MeetingAuctionService:', err);
        if (err instanceof ParaWalletError) {
          setError('Para wallet not connected');
        } else if (err instanceof TransactionError) {
          setError('Transaction error occurred');
        } else if (err instanceof ViemAuctionError) {
          setError('Auction service error');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to initialize auction service');
        }
        setIsInitialized(false);
      } finally {
        setIsLoading(false);
      }
    };

    initService();
  }, [account.isConnected, account.embedded?.wallets, network]);

  // Create auction
  const createAuction = useCallback(async (params: CreateAuctionParams): Promise<TransactionResult> => {
    if (!service || !isInitialized) {
      return { success: false, error: 'Service not initialized' };
    }

    try {
      setIsLoading(true);
      setError(null);

      const result = await service.createAuction({
        host: params.host as `0x${string}`,
        twitterId: params.twitterId,
        duration: BigInt(params.duration),
        reservePrice: params.reservePrice,
        metadataIPFS: params.metadataIPFS,
        meetingDuration: BigInt(params.meetingDuration)
      });

      toast.success('Auction created successfully!');
      return { success: true, transactionHash: result.transactionHash, blockNumber: result.blockNumber, gasUsed: result.gasUsed };
    } catch (err) {
      console.error('❌ Failed to create auction:', err);
      if (err instanceof ParaWalletError) {
        toast.error('Para wallet error: ' + (err as Error).message);
      } else if (err instanceof TransactionError) {
        toast.error('Transaction failed: ' + (err as Error).message);
      } else if (err instanceof ViemAuctionError) {
        toast.error('Auction error: ' + (err as Error).message);
      } else {
        toast.error('Failed to create auction');
      }
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    } finally {
      setIsLoading(false);
    }
  }, [service, isInitialized]);

  // Place bid
  const placeBid = useCallback(async (params: BidParams): Promise<TransactionResult> => {
    if (!service || !isInitialized) {
      return { success: false, error: 'Service not initialized' };
    }

    try {
      setIsLoading(true);
      setError(null);

      const result = await service.placeBid(BigInt(params.auctionId), params.bidAmount);

      toast.success('Bid placed successfully!');
      return { success: true, transactionHash: result.transactionHash, blockNumber: result.blockNumber, gasUsed: result.gasUsed };
    } catch (err) {
      console.error('❌ Failed to place bid:', err);
      if (err instanceof ParaWalletError) {
        toast.error('Para wallet error: ' + (err as Error).message);
      } else if (err instanceof TransactionError) {
        toast.error('Transaction failed: ' + (err as Error).message);
      } else if (err instanceof ViemAuctionError) {
        toast.error('Auction error: ' + (err as Error).message);
      } else {
        toast.error('Failed to place bid');
      }
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    } finally {
      setIsLoading(false);
    }
  }, [service, isInitialized]);

  // End auction
  const endAuction = useCallback(async (auctionId: number): Promise<TransactionResult> => {
    if (!service || !isInitialized) {
      return { success: false, error: 'Service not initialized' };
    }

    try {
      setIsLoading(true);
      setError(null);

      const result = await service.endAuction(BigInt(auctionId));

      toast.success('Auction ended successfully!');
      return { success: true, transactionHash: result.transactionHash, blockNumber: result.blockNumber, gasUsed: result.gasUsed };
    } catch (err) {
      console.error('❌ Failed to end auction:', err);
      if (err instanceof ParaWalletError) {
        toast.error('Para wallet error: ' + (err as Error).message);
      } else if (err instanceof TransactionError) {
        toast.error('Transaction failed: ' + (err as Error).message);
      } else if (err instanceof ViemAuctionError) {
        toast.error('Auction error: ' + (err as Error).message);
      } else {
        toast.error('Failed to end auction');
      }
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    } finally {
      setIsLoading(false);
    }
  }, [service, isInitialized]);

  // Withdraw bid
  const withdrawBid = useCallback(async (auctionId: number): Promise<TransactionResult> => {
    if (!service || !isInitialized) {
      return { success: false, error: 'Service not initialized' };
    }

    try {
      setIsLoading(true);
      setError(null);

      const result = await service.withdrawBid(BigInt(auctionId));

      toast.success('Bid withdrawn successfully!');
      return { success: true, transactionHash: result.transactionHash, blockNumber: result.blockNumber, gasUsed: result.gasUsed };
    } catch (err) {
      console.error('❌ Failed to withdraw bid:', err);
      if (err instanceof ParaWalletError) {
        toast.error('Para wallet error: ' + (err as Error).message);
      } else if (err instanceof TransactionError) {
        toast.error('Transaction failed: ' + (err as Error).message);
      } else if (err instanceof ViemAuctionError) {
        toast.error('Auction error: ' + (err as Error).message);
      } else {
        toast.error('Failed to withdraw bid');
      }
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    } finally {
      setIsLoading(false);
    }
  }, [service, isInitialized]);

  // Get auction
  const getAuction = useCallback(async (auctionId: number): Promise<AuctionData | null> => {
    if (!service || !isInitialized) {
      return null;
    }

    try {
      const auction = await service.getAuction(BigInt(auctionId));
      return auction as AuctionData;
    } catch (err) {
      console.error('❌ Failed to get auction:', err);
      return null;
    }
  }, [service, isInitialized]);

  // Get active auctions
  const getActiveAuctions = useCallback(async (limit: number = 0): Promise<bigint[]> => {
    if (!service || !isInitialized) {
      return [];
    }

    try {
      const auctions = await service.getActiveAuctions(BigInt(0), BigInt(limit));
      return auctions as bigint[];
    } catch (err) {
      console.error('❌ Failed to get active auctions:', err);
      return [];
    }
  }, [service, isInitialized]);

  // Get auction counter
  const getAuctionCounter = useCallback(async (): Promise<bigint | null> => {
    if (!service || !isInitialized) {
      return null;
    }

    try {
      const counter = await service.getAuctionCounter();
      return counter as bigint;
    } catch (err) {
      console.error('❌ Failed to get auction counter:', err);
      return null;
    }
  }, [service, isInitialized]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Helper functions
  const isWalletConnected = useCallback(() => {
    return service?.isWalletConnected() || false;
  }, [service]);

  const getWalletAddress = useCallback(() => {
    return service?.getWalletAddress() || null;
  }, [service]);

  return {
    service,
    isInitialized,
    isLoading,
    error,
    networkConfig: service?.getNetworkConfig(),
    isWalletConnected: isWalletConnected(),
    walletAddress: getWalletAddress(),
    createAuction,
    placeBid,
    endAuction,
    withdrawBid,
    getAuction,
    getActiveAuctions,
    getAuctionCounter,
    clearError,
    account
  };
};
