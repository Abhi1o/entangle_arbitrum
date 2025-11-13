'use client';

import { useState, useEffect, useCallback } from 'react';
import { MarketplaceService, type TradingWindow } from '@/lib/marketplace-service';
import type { Address } from 'viem';

interface UseTradingWindowOptions {
  tokenId: string;
  auctionContractAddress: Address;
  enabled?: boolean;
  onExpire?: () => void;
}

interface UseTradingWindowReturn {
  tradingWindow: TradingWindow | null;
  isLoading: boolean;
  error: Error | null;
  isActive: boolean;
  isExpired: boolean;
  timeRemaining: number;
  expiresAt: number;
  reason: 'meeting_start' | '24h_limit' | 'expired' | null;
  refresh: () => Promise<void>;
}

/**
 * Hook to manage trading window state for an NFT
 * 
 * Features:
 * - Fetches trading window data from contract
 * - Real-time countdown updates
 * - Automatic expiration detection
 * - Callback on expiration
 * 
 * Requirements: 1.5, 9.4, 9.5
 */
export function useTradingWindow({
  tokenId,
  auctionContractAddress,
  enabled = true,
  onExpire
}: UseTradingWindowOptions): UseTradingWindowReturn {
  const [tradingWindow, setTradingWindow] = useState<TradingWindow | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);

  // Fetch trading window data
  const fetchTradingWindow = useCallback(async () => {
    if (!enabled || !tokenId || !auctionContractAddress) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const marketplaceService = MarketplaceService.getInstance();
      
      // Initialize if not already initialized
      if (!marketplaceService.isInitialized()) {
        await marketplaceService.initialize();
      }

      const window = await marketplaceService.getTradingWindow(
        tokenId,
        auctionContractAddress
      );

      setTradingWindow(window);
      setTimeRemaining(window.timeRemaining);
    } catch (err) {
      console.error('Failed to fetch trading window:', err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [tokenId, auctionContractAddress, enabled]);

  // Initial fetch
  useEffect(() => {
    fetchTradingWindow();
  }, [fetchTradingWindow]);

  // Update countdown timer every second
  useEffect(() => {
    if (!tradingWindow || !tradingWindow.isActive) {
      return;
    }

    const interval = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const remainingSeconds = Math.max(0, tradingWindow.expiresAt - now);
      const remainingMs = remainingSeconds * 1000;
      
      setTimeRemaining(remainingMs);

      // Check if expired
      if (remainingSeconds === 0 && tradingWindow.isActive) {
        // Update trading window state
        setTradingWindow(prev => prev ? {
          ...prev,
          isActive: false,
          timeRemaining: 0,
          reason: 'expired'
        } : null);

        // Call expiration callback
        if (onExpire) {
          onExpire();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [tradingWindow, onExpire]);

  return {
    tradingWindow,
    isLoading,
    error,
    isActive: tradingWindow?.isActive ?? false,
    isExpired: tradingWindow ? !tradingWindow.isActive : false,
    timeRemaining,
    expiresAt: tradingWindow?.expiresAt ?? 0,
    reason: tradingWindow?.reason ?? null,
    refresh: fetchTradingWindow
  };
}
