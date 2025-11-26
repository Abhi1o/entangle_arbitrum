import { useState, useEffect } from 'react';
import { MeetingAuctionService, ParaWalletError, ViemAuctionError, TransactionError } from '@/lib/contract';
import { useAuth } from './use-auth';
import { useAccount, useSignTransaction } from '@getpara/react-sdk';

export const useMeetingAuction = (network: 'ARBITRUM_SEPOLIA' | 'MAINNET' | 'ETHEREUM' = 'ARBITRUM_SEPOLIA') => {
  const [service, setService] = useState<MeetingAuctionService | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isLoggedIn } = useAuth();
  const account = useAccount();
  const { signTransactionAsync, isPending, error: signError } = useSignTransaction();

  useEffect(() => {
    const initService = async () => {
      try {
        const newService = MeetingAuctionService.getInstance(network);
        
        // Only initialize if user is logged in and has account data
        if (isLoggedIn && account.isConnected && account.embedded?.wallets && account.embedded.wallets.length > 0) {
          // Pass the signTransaction hook to the service
          const signHook = { signTransactionAsync, isPending, error: signError };
          
          const initialized = await newService.initialize({
            accountData: account,
            signTransactionHook: signHook
          });
          setIsInitialized(initialized);
          setError(null);
          
          if (initialized) {
            console.log('✅ MeetingAuction service initialized successfully with viem');
          } else {
            setError('Failed to initialize contract service');
          }
        } else {
          console.log('⏳ Waiting for user login before initializing contract service');
        }
        
        setService(newService);
      } catch (err) {
        if (err instanceof ParaWalletError) {
          console.log('⏳ Para wallet not connected, waiting for login');
          setError('Para wallet not connected');
        } else if (err instanceof ViemAuctionError) {
          console.error('❌ Viem auction error:', (err as Error).message);
          setError((err as Error).message);
        } else if (err instanceof TransactionError) {
          console.error('❌ Transaction error:', (err as Error).message);
          setError((err as Error).message);
        } else {
          const errorMessage = err instanceof Error ? err.message : 'Failed to initialize contract service';
          setError(errorMessage);
        }
        setIsInitialized(false);
      }
    };

    initService();
  }, [network, isLoggedIn, account.isConnected, account.embedded?.wallets, signTransactionAsync, isPending, signError]);

  return {
    service,
    isInitialized,
    error,
    isLoggedIn,
    account, // Return account data for components that need it
    isPending // Return transaction pending state
  };
};
