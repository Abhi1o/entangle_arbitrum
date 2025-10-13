"use client"
import { useState, useEffect, useCallback } from 'react';
import { CreatorTokenService } from '@/lib/contract/creator-token-service';
import { usePara } from '@/components/providers/para-provider';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';
import type { Address } from 'viem';

interface CreatorToken {
  id: string;
  name: string;
  symbol: string;
  price: string;
  change: number;
  changePercent: string;
  avatar: string;
  verified: boolean;
  tokenAddress?: string;
  hasPool?: boolean;
}

interface TradingState {
  isLoading: boolean;
  isInitializing: boolean;
  error: string | null;
  tokenService: CreatorTokenService | null;
  hasWriteCapabilities: boolean;
}

interface TradingActions {
  buyTokens: (tokenAddress: Address, amount: string) => Promise<any>;
  sellTokens: (tokenAddress: Address, amount: string) => Promise<any>;
  getQuote: (tokenAddress: Address, amount: string, direction: 'buy' | 'sell') => Promise<string>;
  getUserBalance: (tokenAddress: Address, userAddress: Address) => Promise<string>;
  refreshService: () => Promise<void>;
}

interface UseCreatorTradingReturn extends TradingState, TradingActions {
  // Additional state
  isConnected: boolean;
  userAddress: string | null;
}

export const useCreatorTrading = (): UseCreatorTradingReturn => {
  const [state, setState] = useState<TradingState>({
    isLoading: false,
    isInitializing: false,
    error: null,
    tokenService: null,
    hasWriteCapabilities: false,
  });

  const { isConnected, address, paraClient, walletId } = usePara();
  const { isLoggedIn } = useAuth();

  // Initialize the creator token service
  const initializeService = useCallback(async () => {
    setState(prev => ({ ...prev, isInitializing: true, error: null }));
    
    try {
      console.log('🔧 Initializing CreatorTokenService for trading...');
      const service = CreatorTokenService.getInstance();
      
      if (isConnected && paraClient && address && walletId) {
        // Create account data structure for the service
        const accountData = {
          embedded: {
            wallets: [{
              id: walletId,
              address: address,
              type: 'embedded'
            }]
          }
        };
        
        await service.reinitializeWithWallet(paraClient, accountData);
        console.log('✅ CreatorTokenService initialized with wallet for trading');
        
        setState(prev => ({
          ...prev,
          tokenService: service,
          hasWriteCapabilities: service.hasWriteCapabilities,
          isInitializing: false
        }));
      } else {
        // Initialize in read-only mode
        await service.initializeReadOnly();
        console.log('✅ CreatorTokenService initialized in read-only mode');
        
        setState(prev => ({
          ...prev,
          tokenService: service,
          hasWriteCapabilities: false,
          isInitializing: false
        }));
      }
    } catch (error) {
      console.error('❌ Failed to initialize CreatorTokenService:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to initialize trading service',
        isInitializing: false
      }));
    }
  }, [isConnected, paraClient, address, walletId]);

  // Initialize service when dependencies change
  useEffect(() => {
    initializeService();
  }, [initializeService]);

  // Buy tokens function
  const buyTokens = useCallback(async (tokenAddress: Address, amount: string): Promise<any> => {
    if (!state.tokenService || !state.hasWriteCapabilities) {
      throw new Error('Trading service not available or wallet not connected');
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      console.log(`💰 Buying tokens: ${amount} AVAX for token ${tokenAddress}`);
      const result = await state.tokenService.buyTokens(tokenAddress, amount);
      
      toast.success(`Successfully bought tokens!`);
      console.log('✅ Buy successful:', result);
      
      return result;
    } catch (error) {
      console.error('❌ Buy failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Buy transaction failed';
      setState(prev => ({ ...prev, error: errorMessage }));
      throw error;
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [state.tokenService, state.hasWriteCapabilities]);

  // Sell tokens function
  const sellTokens = useCallback(async (tokenAddress: Address, amount: string): Promise<any> => {
    if (!state.tokenService || !state.hasWriteCapabilities) {
      throw new Error('Trading service not available or wallet not connected');
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      console.log(`💸 Selling tokens: ${amount} tokens for ${tokenAddress}`);
      const result = await state.tokenService.sellTokens(tokenAddress, amount);
      
      toast.success(`Successfully sold tokens!`);
      console.log('✅ Sell successful:', result);
      
      return result;
    } catch (error) {
      console.error('❌ Sell failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Sell transaction failed';
      setState(prev => ({ ...prev, error: errorMessage }));
      throw error;
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [state.tokenService, state.hasWriteCapabilities]);

  // Get quote for trading
  const getQuote = useCallback(async (tokenAddress: Address, amount: string, direction: 'buy' | 'sell'): Promise<string> => {
    if (!state.tokenService) {
      throw new Error('Trading service not available');
    }

    try {
      if (direction === 'buy') {
        return await state.tokenService.quoteNativeToToken(tokenAddress, amount);
      } else {
        return await state.tokenService.quoteTokenToNative(tokenAddress, amount);
      }
    } catch (error) {
      console.error('❌ Quote failed:', error);
      throw error;
    }
  }, [state.tokenService]);

  // Get user's token balance
  const getUserBalance = useCallback(async (tokenAddress: Address, userAddress: Address): Promise<string> => {
    if (!state.tokenService) {
      throw new Error('Trading service not available');
    }

    try {
      return await state.tokenService.getUserTokenBalance(tokenAddress, userAddress);
    } catch (error) {
      console.error('❌ Get balance failed:', error);
      throw error;
    }
  }, [state.tokenService]);

  // Refresh service
  const refreshService = useCallback(async () => {
    await initializeService();
  }, [initializeService]);

  return {
    // State
    isLoading: state.isLoading,
    isInitializing: state.isInitializing,
    error: state.error,
    tokenService: state.tokenService,
    hasWriteCapabilities: state.hasWriteCapabilities,
    isConnected,
    userAddress: address || null,
    
    // Actions
    buyTokens,
    sellTokens,
    getQuote,
    getUserBalance,
    refreshService,
  };
};

