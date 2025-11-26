/**
 * 🚀 METADATA SERVICE
 *
 * Centralized service for fetching and caching user metadata including:
 * - Twitter profile data from Para linked accounts
 * - Wallet balance from Ethereum RPC
 * - Intelligent caching with TTL management
 * - Retry logic for failed fetches
 * - Graceful degradation
 *
 * Requirements: 1.1, 1.2, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.5, 7.1
 */

import { ethers } from 'ethers';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface TwitterUserData {
  username: string;
  displayName: string;
  profileImageUrl: string;
  followersCount: number;
  followingCount: number;
  tweetCount: number;
  bio: string;
  verified: boolean;
  twitterId: string;
  source: 'api' | 'cache';
  timestamp: string;
  rawJson: any;
}

export interface WalletData {
  balance: string; // ETH balance
  balanceUSD: string; // USD equivalent
  transactionCount: number;
  lastTransaction: string | null;
  gasUsed: string;
}

export interface CachedUserData {
  linkedAccounts: any[];
  twitterData?: TwitterUserData | null;
  lastUpdated: number;
  userId?: string;
}

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

// ============================================================================
// METADATA SERVICE CLASS
// ============================================================================

class MetadataService {
  private static instance: MetadataService;
  
  // Cache keys
  private readonly TWITTER_CACHE_KEY = 'para_user_metadata';
  private readonly WALLET_CACHE_KEY = 'wallet_data_cache';
  
  // Cache TTLs
  private readonly TWITTER_CACHE_TTL = 30 * 60 * 1000; // 30 minutes
  private readonly WALLET_CACHE_TTL = 30 * 1000; // 30 seconds
  
  // Retry configuration
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY = 1000; // 1 second
  
  // Twitter API endpoint
  private readonly TWITTER_API_URL = 'https://entangle-twitter.vercel.app/api/twitter/user';

  // Ethereum RPC URL
  private readonly ETH_RPC_URL: string;

  private constructor() {
    // Import here to avoid circular dependencies
    const { env } = require('./env-config');
    this.ETH_RPC_URL = env.getArbitrumSepoliaRpcUrl();
  }
  
  public static getInstance(): MetadataService {
    if (!MetadataService.instance) {
      MetadataService.instance = new MetadataService();
    }
    return MetadataService.instance;
  }
  
  // ============================================================================
  // TWITTER METADATA METHODS
  // ============================================================================
  
  /**
   * Fetch Twitter metadata from Para linked accounts with retry logic
   * Requirements: 4.1, 4.2, 4.3, 4.4
   */
  public async fetchTwitterMetadata(paraClient: any): Promise<TwitterUserData | null> {
    if (!paraClient) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ MetadataService: No Para client provided');
      }
      return null;
    }
    
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('🐦 MetadataService: Fetching Twitter profile...');
      }
      
      // Get linked accounts from Para
      const linkedAccountsData = await paraClient.getLinkedAccounts({ withMetadata: true });
      
      if (!linkedAccountsData) {
        if (process.env.NODE_ENV === 'development') {
          console.log('⚠️ MetadataService: No linked accounts data');
        }
        return null;
      }
      
      // Extract Twitter username from linked accounts
      const twitterUsername = this.extractTwitterUsername(linkedAccountsData);
      
      if (!twitterUsername) {
        if (process.env.NODE_ENV === 'development') {
          console.log('⚠️ MetadataService: No Twitter account linked');
        }
        return null;
      }
      
      // Fetch Twitter data from API with retry logic
      const twitterData = await this.fetchTwitterDataWithRetry(twitterUsername);
      
      if (twitterData) {
        // Cache the data
        this.setCachedTwitterData(twitterData, linkedAccountsData);
        
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ MetadataService: Twitter profile fetched and cached');
        }
      }
      
      return twitterData;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Failed to fetch Twitter metadata:', error);
      }
      return null;
    }
  }
  
  /**
   * Extract Twitter username from Para linked accounts data
   */
  private extractTwitterUsername(linkedAccountsData: any): string | null {
    try {
      const linkedData = linkedAccountsData as any;
      
      if (!linkedData || typeof linkedData !== 'object') {
        return null;
      }
      
      // Check linked array
      if (linkedData.linked && Array.isArray(linkedData.linked)) {
        const twitterAccount = linkedData.linked.find((acc: any) => 
          acc.type === 'TWITTER' || acc.provider === 'TWITTER'
        );
        if (twitterAccount) {
          return twitterAccount.username || twitterAccount.displayName || twitterAccount.name;
        }
      }
      
      // Check accounts array
      if (linkedData.accounts && Array.isArray(linkedData.accounts)) {
        const twitterAccount = linkedData.accounts.find((acc: any) => 
          acc.type === 'TWITTER' || acc.provider === 'TWITTER'
        );
        if (twitterAccount) {
          return twitterAccount.username || twitterAccount.displayName || twitterAccount.name;
        }
      }
      
      // Check direct twitter property
      if (linkedData.twitter) {
        return linkedData.twitter.username || linkedData.twitter.displayName;
      }
      
      return null;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Error extracting Twitter username:', error);
      }
      return null;
    }
  }
  
  /**
   * Fetch Twitter data from API with retry logic
   * Requirements: 4.1, 4.2
   */
  private async fetchTwitterDataWithRetry(username: string, retryCount = 0): Promise<TwitterUserData | null> {
    try {
      const cleanUsername = username.replace('@', '');
      const response = await fetch(`${this.TWITTER_API_URL}/${cleanUsername}`);
      
      if (!response.ok) {
        throw new Error(`Twitter API error: ${response.status}`);
      }
      
      const apiResponse = await response.json();
      
      if (apiResponse.success && apiResponse.user) {
        const twitterApiData = apiResponse.user;
        const profileImageUrl = twitterApiData.profileImageUrl?.replace('_normal', '_400x400') || twitterApiData.profileImageUrl;
        
        return {
          username: cleanUsername,
          displayName: twitterApiData.name || cleanUsername,
          profileImageUrl: profileImageUrl || '',
          followersCount: twitterApiData.followersCount || 0,
          followingCount: twitterApiData.followingCount || 0,
          tweetCount: twitterApiData.tweetCount || 0,
          bio: twitterApiData.bio || '',
          verified: twitterApiData.verified || false,
          twitterId: twitterApiData.id || '',
          source: 'api',
          timestamp: apiResponse.timestamp || new Date().toISOString(),
          rawJson: apiResponse
        };
      }
      
      return null;
    } catch (error) {
      // Retry logic
      if (retryCount < this.MAX_RETRIES) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`🔄 MetadataService: Retrying Twitter fetch (${retryCount + 1}/${this.MAX_RETRIES})...`);
        }
        
        await this.delay(this.RETRY_DELAY * (retryCount + 1));
        return this.fetchTwitterDataWithRetry(username, retryCount + 1);
      }
      
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Twitter fetch failed after retries:', error);
      }
      return null;
    }
  }
  
  /**
   * Get cached Twitter data
   * Requirements: 4.2, 4.3, 7.1
   */
  public getCachedTwitterData(): TwitterUserData | null {
    if (typeof window === 'undefined') {
      return null;
    }
    
    try {
      const cached = localStorage.getItem(this.TWITTER_CACHE_KEY);
      if (!cached) {
        return null;
      }
      
      const data: CachedUserData = JSON.parse(cached);
      
      // Return data even if cache is expired (stale-while-revalidate pattern)
      return data.twitterData || null;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Error reading Twitter cache:', error);
      }
      return null;
    }
  }
  
  /**
   * Set cached Twitter data
   * Requirements: 4.2, 4.3, 7.1
   */
  public setCachedTwitterData(twitterData: TwitterUserData, linkedAccountsData?: any): void {
    if (typeof window === 'undefined') {
      return;
    }
    
    try {
      const userData: CachedUserData = {
        linkedAccounts: linkedAccountsData ? [{
          type: 'linked_accounts',
          metadata: linkedAccountsData,
          timestamp: Date.now()
        }] : [],
        twitterData,
        lastUpdated: Date.now()
      };
      
      localStorage.setItem(this.TWITTER_CACHE_KEY, JSON.stringify(userData));
      
      // Dispatch custom event for components to listen to
      window.dispatchEvent(new CustomEvent('para_user_metadata_updated', {
        detail: { success: true, data: userData }
      }));
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ MetadataService: Twitter data cached');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Error caching Twitter data:', error);
      }
    }
  }
  
  /**
   * Check if Twitter cache is valid
   * Requirements: 4.3, 4.4, 7.1
   */
  public isTwitterCacheValid(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    
    try {
      const cached = localStorage.getItem(this.TWITTER_CACHE_KEY);
      if (!cached) {
        return false;
      }
      
      const data: CachedUserData = JSON.parse(cached);
      const age = Date.now() - data.lastUpdated;
      
      return age < this.TWITTER_CACHE_TTL;
    } catch (error) {
      return false;
    }
  }
  
  // ============================================================================
  // WALLET BALANCE METHODS
  // ============================================================================

  /**
   * Fetch wallet balance from Ethereum RPC
   * Requirements: 5.1, 5.2, 5.3, 5.5, 7.1
   */
  public async fetchWalletBalance(address: string): Promise<WalletData> {
    if (!address) {
      return this.getEmptyWalletData();
    }
    
    // Check cache first
    const cachedData = this.getCachedWalletData(address);
    if (cachedData) {
      if (process.env.NODE_ENV === 'development') {
        console.log('📦 MetadataService: Using cached wallet data');
      }
      return cachedData;
    }
    
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('💰 MetadataService: Fetching wallet balance...');
      }
      
      // Fetch from Routescan API (more comprehensive data)
      const walletData = await this.fetchFromRoutescan(address);
      
      // Cache the data
      this.setCachedWalletData(address, walletData);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ MetadataService: Wallet balance fetched and cached');
      }
      
      return walletData;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Failed to fetch wallet balance:', error);
      }
      
      // Fallback to basic RPC call
      return this.fetchFromRPC(address);
    }
  }
  
  /**
   * Fetch wallet data from Etherscan API
   * Requirements: 5.1, 5.2, 5.3
   *
   * Note: Removed CoinGecko API call due to CORS and rate limiting issues.
   * USD price is now fetched from a CORS-friendly alternative or uses a cached value.
   */
  private async fetchFromRoutescan(address: string): Promise<WalletData> {
    try {
      // Fetch wallet data from Etherscan (Sepolia testnet)
      // Note: For Sepolia testnet, we'll primarily use RPC with price API fallback
      const ethPriceUsd = await this.getEthPrice();

      // Fetch balance from RPC
      const provider = new ethers.JsonRpcProvider(this.ETH_RPC_URL);
      const balanceBigNumber = await provider.getBalance(address);
      const balanceEth = parseFloat(ethers.formatEther(balanceBigNumber));
      const balanceUsdc = (balanceEth * ethPriceUsd).toFixed(2);

      // Get transaction count
      const transactionCount = await provider.getTransactionCount(address);

      return {
        balance: balanceEth.toFixed(4),
        balanceUSD: balanceUsdc,
        transactionCount: transactionCount,
        lastTransaction: null, // Not easily available without additional API calls
        gasUsed: "0.000000" // Not available without transaction history
      };
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ MetadataService: Etherscan fetch failed, falling back to RPC:', error);
      }
      throw error;
    }
  }

  /**
   * Get ETH price in USD from a CORS-friendly source
   * Uses multiple fallback strategies to ensure reliability
   */
  private async getEthPrice(): Promise<number> {
    // Strategy 1: Try CryptoCompare API (CORS-friendly)
    try {
      const response = await fetch(
        'https://min-api.cryptocompare.com/data/price?fsym=ETH&tsyms=USD',
        {
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.USD && data.USD > 0) {
          if (process.env.NODE_ENV === 'development') {
            console.log('💰 ETH Price from CryptoCompare:', data.USD);
          }
          return data.USD;
        }
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ CryptoCompare API failed:', error);
      }
    }

    // Strategy 2: Try Binance API (CORS-friendly, no auth required)
    try {
      const response = await fetch(
        'https://api.binance.com/api/v3/ticker/price?symbol=ETHUSDT',
        {
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.price && parseFloat(data.price) > 0) {
          const price = parseFloat(data.price);
          if (process.env.NODE_ENV === 'development') {
            console.log('💰 ETH Price from Binance:', price);
          }
          return price;
        }
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ Binance API failed:', error);
      }
    }

    // Strategy 3: Fallback to reasonable default price
    // This ensures the UI doesn't break even if all APIs fail
    const fallbackPrice = 2500.0; // Approximate ETH price as fallback
    if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️ Using fallback ETH price:', fallbackPrice);
    }
    return fallbackPrice;
  }
  
  /**
   * Fallback: Fetch wallet balance from RPC
   * Requirements: 5.1, 5.2
   */
  private async fetchFromRPC(address: string): Promise<WalletData> {
    try {
      const provider = new ethers.JsonRpcProvider(this.ETH_RPC_URL);
      const balanceBigNumber = await provider.getBalance(address);
      const balanceEth = parseFloat(ethers.formatEther(balanceBigNumber));

      return {
        balance: balanceEth.toFixed(4),
        balanceUSD: "0.00",
        transactionCount: 0,
        lastTransaction: null,
        gasUsed: "0"
      };
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: RPC fallback failed:', error);
      }
      return this.getEmptyWalletData();
    }
  }
  
  /**
   * Get cached wallet data
   * Requirements: 5.5, 7.1
   */
  private getCachedWalletData(address: string): WalletData | null {
    if (typeof window === 'undefined') {
      return null;
    }
    
    try {
      const cacheKey = `${this.WALLET_CACHE_KEY}_${address}`;
      const cached = localStorage.getItem(cacheKey);
      
      if (!cached) {
        return null;
      }
      
      const entry: CacheEntry<WalletData> = JSON.parse(cached);
      const age = Date.now() - entry.timestamp;
      
      if (age < entry.ttl) {
        return entry.data;
      }
      
      // Cache expired, remove it
      localStorage.removeItem(cacheKey);
      return null;
    } catch (error) {
      return null;
    }
  }
  
  /**
   * Set cached wallet data
   * Requirements: 5.5, 7.1
   */
  private setCachedWalletData(address: string, data: WalletData): void {
    if (typeof window === 'undefined') {
      return;
    }
    
    try {
      const cacheKey = `${this.WALLET_CACHE_KEY}_${address}`;
      const entry: CacheEntry<WalletData> = {
        data,
        timestamp: Date.now(),
        ttl: this.WALLET_CACHE_TTL
      };
      
      localStorage.setItem(cacheKey, JSON.stringify(entry));
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Error caching wallet data:', error);
      }
    }
  }
  
  /**
   * Get empty wallet data
   */
  private getEmptyWalletData(): WalletData {
    return {
      balance: "0.00",
      balanceUSD: "0.00",
      transactionCount: 0,
      lastTransaction: null,
      gasUsed: "0"
    };
  }
  
  // ============================================================================
  // CACHE MANAGEMENT METHODS
  // ============================================================================
  
  /**
   * Check if cache is valid for a given key
   * Requirements: 7.1
   */
  public isCacheValid(key: string, ttl: number = this.TWITTER_CACHE_TTL): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    
    try {
      const cached = localStorage.getItem(key);
      if (!cached) {
        return false;
      }
      
      const data = JSON.parse(cached);
      const age = Date.now() - (data.lastUpdated || data.timestamp || 0);
      
      return age < ttl;
    } catch (error) {
      return false;
    }
  }
  
  /**
   * Clear all metadata cache
   * Requirements: 7.1
   */
  public clearCache(): void {
    if (typeof window === 'undefined') {
      return;
    }
    
    try {
      // Clear Twitter cache
      localStorage.removeItem(this.TWITTER_CACHE_KEY);
      
      // Clear all wallet caches
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.WALLET_CACHE_KEY)) {
          localStorage.removeItem(key);
        }
      });
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ MetadataService: Cache cleared');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Error clearing cache:', error);
      }
    }
  }
  
  /**
   * Refresh all metadata
   * Requirements: 4.4, 5.4
   */
  public async refreshMetadata(paraClient: any, walletAddress?: string): Promise<void> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 MetadataService: Refreshing metadata...');
      }
      
      // Refresh Twitter data
      if (paraClient) {
        await this.fetchTwitterMetadata(paraClient);
      }
      
      // Refresh wallet data
      if (walletAddress) {
        await this.fetchWalletBalance(walletAddress);
      }
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ MetadataService: Metadata refreshed');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ MetadataService: Error refreshing metadata:', error);
      }
    }
  }
  
  // ============================================================================
  // UTILITY METHODS
  // ============================================================================
  
  /**
   * Delay utility for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export const metadataService = MetadataService.getInstance();
export default MetadataService;
