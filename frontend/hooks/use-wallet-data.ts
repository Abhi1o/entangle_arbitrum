import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAccount } from '@getpara/react-sdk';
import { ethers } from 'ethers';
import { avalancheRpcUrl } from '@/config';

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
    balanceSymbol: "AVAX",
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
      // Fetch data from Routescan API and AVAX price in parallel
      const [routescanResponse, priceResponse] = await Promise.all([
        fetch(`https://cdn.testnet.routescan.io/api/blockchain/all/address/${walletAddress}`),
        fetch('https://api.coingecko.com/api/v3/simple/price?ids=avalanche-2&vs_currencies=usd')
      ]);

      if (!routescanResponse.ok) {
        throw new Error(`Routescan API error: ${routescanResponse.status}`);
      }

      const routescanData = await routescanResponse.json();
      const priceData = await priceResponse.json();

      const avaxPriceUsd = priceData['avalanche-2']?.usd || 0;
      
      // Convert balance from wei to AVAX
      const balanceWei = routescanData.balance?.value || "0";
      const balanceAvax = parseFloat(ethers.utils.formatEther(balanceWei));
      const balanceUsdc = (balanceAvax * avaxPriceUsd).toFixed(2);

      const newWalletData: WalletData = {
        // Legacy fields for backward compatibility
        balance: balanceAvax.toFixed(4),
        balanceUSD: balanceUsdc,
        transactionCount: routescanData.txs || 0,
        lastTransaction: routescanData.activity?.last?.date,
        gasUsed: "0.000000", // Not available in Routescan API
        totalValue: balanceUsdc,
        
        // Routescan API data
        address: routescanData.address || walletAddress,
        balanceValue: routescanData.balance?.value || "0",
        balanceSymbol: routescanData.balance?.symbol || "AVAX",
        type: routescanData.type || "A",
        blockchainId: routescanData.blockchainid || "",
        isSmartContract: routescanData.isSmartContract || false,
        isBridge: routescanData.isBridge || false,
        contractChainsCheck: routescanData.contractChainsCheck || [],
        txs: routescanData.txs || 0,
        erc20Count: routescanData.erc20Count || 0,
        erc721Count: routescanData.erc721Count || 0,
        erc1155Count: routescanData.erc1155Count || 0,
        hasOperations: routescanData.hasOperations || false,
        hasErc20Transfers: routescanData.hasErc20Transfers || false,
        hasErc721Transfers: routescanData.hasErc721Transfers || false,
        hasErc1155Transfers: routescanData.hasErc1155Transfers || false,
        erc20TransfersCount: routescanData.erc20TransfersCount || 0,
        erc721TransfersCount: routescanData.erc721TransfersCount || 0,
        erc1155TransfersCount: routescanData.erc1155TransfersCount || 0,
        activity: routescanData.activity || {
          first: { blockNumber: 0, date: "" },
          last: { blockNumber: 0, date: "" }
        },
        detail: routescanData.detail || {
          type: "A",
          blacklist: false,
          isBridge: false,
          isContract: false,
          social_profile: {}
        },
        tags: routescanData.tags || []
      };

      setWalletData(newWalletData);
      cacheWalletData(walletAddress, newWalletData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Error fetching wallet data from Routescan API:', error);
      
      // Fallback to basic data if Routescan API fails
      try {
        const avaxRpcUrl = process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL || 'https://api.avax.network/ext/bc/C/rpc';
        const provider = new ethers.providers.JsonRpcProvider(avaxRpcUrl);
        const balanceBigNumber = await provider.getBalance(walletAddress);
        const balanceAvax = parseFloat(ethers.utils.formatEther(balanceBigNumber));
        
        const fallbackData: WalletData = {
          balance: balanceAvax.toFixed(4),
          balanceUSD: "0.00",
          transactionCount: 0,
          gasUsed: "0",
          totalValue: "0.00",
          address: walletAddress,
          balanceValue: balanceBigNumber.toString(),
          balanceSymbol: "AVAX",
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
