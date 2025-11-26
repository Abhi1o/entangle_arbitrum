import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAccount } from '@getpara/react-sdk';
import { ethers } from 'ethers';
import { env } from '@/lib/env-config';

interface WalletData {
  balance: string;
  balanceUSD: string;
  transactionCount: number;
  lastTransaction?: string;
  gasUsed: string;
  totalValue: string;
  // Routescan API data
  address: string;
  balanceValue: string;
  balanceSymbol: string;
  type: string;
  blockchainId: string;
  isSmartContract: boolean;
  isBridge: boolean;
  contractChainsCheck: string[];
  txs: number;
  erc20Count: number;
  erc721Count: number;
  erc1155Count: number;
  hasOperations: boolean;
  hasErc20Transfers: boolean;
  hasErc721Transfers: boolean;
  hasErc1155Transfers: boolean;
  erc20TransfersCount: number;
  erc721TransfersCount: number;
  erc1155TransfersCount: number;
  activity: {
    first: {
      blockNumber: number;
      date: string;
    };
    last: {
      blockNumber: number;
      date: string;
    };
  };
  detail: {
    type: string;
    blacklist: boolean;
    isBridge: boolean;
    isContract: boolean;
    social_profile: Record<string, any>;
  };
  tags: string[];
}

// Cache for wallet data to prevent unnecessary API calls
const walletDataCache = new Map<string, { data: WalletData; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const useWalletData = () => {
  const account = useAccount();
  const [walletData, setWalletData] = useState<WalletData>({
    balance: "0.00",
    balanceUSD: "0.00",
    transactionCount: 0,
    gasUsed: "0",
    totalValue: "0.00",
    // Routescan API data defaults
    address: "",
    balanceValue: "0",
    balanceSymbol: "ARB",
    type: "A",
    blockchainId: "",
    isSmartContract: false,
    isBridge: false,
    contractChainsCheck: [],
    txs: 0,
    erc20Count: 0,
    erc721Count: 0,
    erc1155Count: 0,
    hasOperations: false,
    hasErc20Transfers: false,
    hasErc721Transfers: false,
    hasErc1155Transfers: false,
    erc20TransfersCount: 0,
    erc721TransfersCount: 0,
    erc1155TransfersCount: 0,
    activity: {
      first: {
        blockNumber: 0,
        date: ""
      },
      last: {
        blockNumber: 0,
        date: ""
      }
    },
    detail: {
      type: "A",
      blacklist: false,
      isBridge: false,
      isContract: false,
      social_profile: {}
    },
    tags: []
  });
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isClient, setIsClient] = useState(false);

  // Ensure we're on the client side to prevent hydration mismatch
  useEffect(() => {
    setIsClient(true);
    setLastUpdated(new Date());
  }, []);

  const isLoggedIn = useMemo(() => 
    account.isConnected && account.embedded.wallets?.length && account.embedded.wallets.length > 0,
    [account.isConnected, account.embedded.wallets]
  );

  const walletAddress = useMemo(() => 
    account.embedded.wallets?.[0]?.address,
    [account.embedded.wallets]
  );

  // Check if cached data is still valid
  const getCachedData = useCallback((address: string): WalletData | null => {
    if (!isClient) return null; // Don't access cache during SSR
    const cached = walletDataCache.get(address);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }, [isClient]);

  // Cache wallet data
  const cacheWalletData = useCallback((address: string, data: WalletData) => {
    if (!isClient) return; // Don't cache during SSR
    walletDataCache.set(address, { data, timestamp: Date.now() });
  }, [isClient]);

  // Fetch comprehensive wallet data from Routescan API with caching
  const fetchWalletData = useCallback(async (forceRefresh = false) => {
    if (!walletAddress || !isClient) return;

    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cachedData = getCachedData(walletAddress);
      if (cachedData) {
        setWalletData(cachedData);
        setLastUpdated(new Date());
        return;
      }
    }

    setIsLoading(true);
    try {
      // Fetch ETH price (Arbiscan API for Arbitrum Sepolia doesn't provide as comprehensive data as Routescan for Avalanche)
      // For Arbitrum Sepolia testnet, we'll primarily use RPC provider with price API
      const priceResponse = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd');
      const priceData = await priceResponse.json();
      const ethPriceUsd = priceData['ethereum']?.usd || 0;

      // Fetch balance directly from RPC provider
      const ethRpcUrl = env.getArbitrumSepoliaRpcUrl();
      const provider = new ethers.JsonRpcProvider(ethRpcUrl);
      const balanceBigNumber = await provider.getBalance(walletAddress);
      const transactionCount = await provider.getTransactionCount(walletAddress);

      // Convert balance from wei to ETH
      const balanceEth = parseFloat(ethers.formatEther(balanceBigNumber));
      const balanceUsdc = (balanceEth * ethPriceUsd).toFixed(2);

      const newWalletData: WalletData = {
        // Legacy fields for backward compatibility
        balance: balanceEth.toFixed(4),
        balanceUSD: balanceUsdc,
        transactionCount: transactionCount,
        lastTransaction: undefined,
        gasUsed: "0.000000", // Not available from basic RPC
        totalValue: balanceUsdc,

        // Basic data (Arbiscan API for Arbitrum Sepolia doesn't provide comprehensive data like Routescan)
        address: walletAddress,
        balanceValue: balanceBigNumber.toString(),
        balanceSymbol: "ETH",
        type: "A",
        blockchainId: "421614", // Arbitrum Sepolia chain ID
        isSmartContract: false,
        isBridge: false,
        contractChainsCheck: [],
        txs: transactionCount,
        erc20Count: 0,
        erc721Count: 0,
        erc1155Count: 0,
        hasOperations: transactionCount > 0,
        hasErc20Transfers: false,
        hasErc721Transfers: false,
        hasErc1155Transfers: false,
        erc20TransfersCount: 0,
        erc721TransfersCount: 0,
        erc1155TransfersCount: 0,
        activity: {
          first: { blockNumber: 0, date: "" },
          last: { blockNumber: 0, date: "" }
        },
        detail: {
          type: "A",
          blacklist: false,
          isBridge: false,
          isContract: false,
          social_profile: {}
        },
        tags: []
      };

      setWalletData(newWalletData);
      cacheWalletData(walletAddress, newWalletData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching wallet data:', error);

      // Fallback to basic data if price API fails
      try {
        const ethRpcUrl = env.getArbitrumSepoliaRpcUrl();
        const provider = new ethers.JsonRpcProvider(ethRpcUrl);
        const balanceBigNumber = await provider.getBalance(walletAddress);
        const transactionCount = await provider.getTransactionCount(walletAddress);
        const balanceEth = parseFloat(ethers.formatEther(balanceBigNumber));

        const fallbackData: WalletData = {
          balance: balanceEth.toFixed(4),
          balanceUSD: "0.00",
          transactionCount: transactionCount,
          gasUsed: "0",
          totalValue: "0.00",
          address: walletAddress,
          balanceValue: balanceBigNumber.toString(),
          balanceSymbol: "ETH",
          type: "A",
          blockchainId: "421614", // Arbitrum Sepolia chain ID
          isSmartContract: false,
          isBridge: false,
          contractChainsCheck: [],
          txs: transactionCount,
          erc20Count: 0,
          erc721Count: 0,
          erc1155Count: 0,
          hasOperations: transactionCount > 0,
          hasErc20Transfers: false,
          hasErc721Transfers: false,
          hasErc1155Transfers: false,
          erc20TransfersCount: 0,
          erc721TransfersCount: 0,
          erc1155TransfersCount: 0,
          activity: {
            first: { blockNumber: 0, date: "" },
            last: { blockNumber: 0, date: "" }
          },
          detail: {
            type: "A",
            blacklist: false,
            isBridge: false,
            isContract: false,
            social_profile: {}
          },
          tags: []
        };

        setWalletData(fallbackData);
      } catch (fallbackError) {
        console.error('Fallback wallet data fetch also failed:', fallbackError);
      }
    } finally {
      setIsLoading(false);
    }
  }, [walletAddress, getCachedData, cacheWalletData, isClient]);

  // Auto-refresh wallet data every 60 seconds
  useEffect(() => {
    if (isLoggedIn && walletAddress && isClient) {
      fetchWalletData();
      const interval = setInterval(() => fetchWalletData(), 60000); // 60 seconds
      return () => clearInterval(interval);
    }
  }, [isLoggedIn, walletAddress, fetchWalletData, isClient]);

  // Clear cache function
  const clearCache = useCallback(() => {
    if (isClient) {
      walletDataCache.clear();
    }
  }, [isClient]);

  return {
    walletData,
    isLoading,
    lastUpdated,
    isLoggedIn,
    walletAddress,
    fetchWalletData,
    clearCache,
    isClient
  };
};
