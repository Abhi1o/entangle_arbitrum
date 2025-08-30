import { useState, useEffect } from 'react';
import { MeetingAuctionService, ParaWalletNotConnectedError } from '@/lib/contract';
import { useAuth } from './use-auth';
import { useAccount } from '@getpara/react-sdk';

export const useMeetingAuction = (network: 'FUJI' | 'AVALANCHE' = 'FUJI') => {
  const [service, setService] = useState<MeetingAuctionService | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isLoggedIn } = useAuth();
  const account = useAccount(); // Get Para account data directly

  useEffect(() => {
    const initService = async () => {
      try {
        const newService = new MeetingAuctionService(network);
        
        // Only initialize if user is logged in and has account data
        if (isLoggedIn && account.isConnected && account.embedded?.wallets && account.embedded.wallets.length > 0) {
          const initialized = await newService.initialize(account);
          setIsInitialized(initialized);
          setError(null);
          
          if (initialized) {
            console.log('✅ MeetingAuction service initialized successfully');
          } else {
            setError('Failed to initialize contract service');
          }
        } else {
          console.log('⏳ Waiting for user login before initializing contract service');
        }
        
        setService(newService);
      } catch (err) {
        if (err instanceof ParaWalletNotConnectedError) {
          console.log('⏳ Para wallet not connected, waiting for login');
          setError('Para wallet not connected');
        } else {
          const errorMessage = err instanceof Error ? err.message : 'Failed to initialize contract service';
          setError(errorMessage);
        }
        setIsInitialized(false);
      }
    };

    initService();
  }, [network, isLoggedIn, account.isConnected, account.embedded?.wallets]);

  return {
    service,
    isInitialized,
    error,
    isLoggedIn,
    account // Return account data for components that need it
  };
};
