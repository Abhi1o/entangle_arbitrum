/**
 * NFT Marketplace Service
 * 
 * This service handles all marketplace operations for trading meeting NFTs
 * using creator tokens as the exclusive payment method.
 * 
 * Features:
 * - Listing management (create, cancel, buy now)
 * - Offer management (make, cancel, accept)
 * - Trading window validation
 * - Real-time event listening
 * - Creator token integration
 */

import {
  createPublicClient,
  createWalletClient,
  http,
  custom,
  parseUnits,
  formatUnits,
  encodeFunctionData,
  getContract,
  type Address,
  type PublicClient,
  type WalletClient,
  type TransactionReceipt,
  type Log
} from 'viem';
import { ethers } from 'ethers';
import { ParaEthersSigner } from '@getpara/ethers-v6-integration';
import { env } from './env-config';
import NFT_MARKETPLACE_ABI from '@/contracts/contracts/NFTMarketplace.abi.json';
import { getNetworkConfig, getCurrentNetwork, type SupportedNetwork } from './contract/config';
import { getMonitoringService } from './marketplace-monitoring';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface Listing {
  listingId: string;
  tokenId: string;
  seller: Address;
  creatorToken: Address;
  price: string;
  expiresAt: number;
  active: boolean;
}

export interface Offer {
  offerId: string;
  tokenId: string;
  buyer: Address;
  creatorToken: Address;
  amount: string;
  expiresAt: number;
  active: boolean;
  timestamp?: number;
}

export interface TradeHistory {
  tokenId: string;
  seller: Address;
  buyer: Address;
  price: string;
  timestamp: number;
  transactionHash?: string;
}

export interface TradingWindow {
  expiresAt: number;
  isActive: boolean;
  timeRemaining: number;
  reason: 'meeting_start' | '24h_limit' | 'expired';
}

export interface CreatorTokenInfo {
  address: Address;
  name: string;
  symbol: string;
  decimals: number;
}

export interface MarketplaceEventHandler {
  onListingCreated?: (listing: Listing) => void;
  onOfferCreated?: (offer: Offer) => void;
  onTradeExecuted?: (trade: TradeHistory) => void;
  onListingCancelled?: (listingId: string) => void;
  onOfferCancelled?: (offerId: string) => void;
}

// ============================================================================
// ERROR CLASSES
// ============================================================================

export enum MarketplaceErrorCode {
  TRADING_WINDOW_EXPIRED = 'TRADING_WINDOW_EXPIRED',
  INSUFFICIENT_BALANCE = 'INSUFFICIENT_BALANCE',
  NOT_NFT_OWNER = 'NOT_NFT_OWNER',
  LISTING_NOT_ACTIVE = 'LISTING_NOT_ACTIVE',
  OFFER_NOT_ACTIVE = 'OFFER_NOT_ACTIVE',
  TRANSACTION_FAILED = 'TRANSACTION_FAILED',
  USER_REJECTED = 'USER_REJECTED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  NOT_INITIALIZED = 'NOT_INITIALIZED',
  INVALID_PARAMETERS = 'INVALID_PARAMETERS',
  INVALID_PRICE = 'INVALID_PRICE',
  INVALID_AMOUNT = 'INVALID_AMOUNT',
  APPROVAL_FAILED = 'APPROVAL_FAILED',
  CONTRACT_ERROR = 'CONTRACT_ERROR',
  TIMEOUT = 'TIMEOUT',
  GAS_ESTIMATION_FAILED = 'GAS_ESTIMATION_FAILED'
}

export class MarketplaceError extends Error {
  code: MarketplaceErrorCode;
  details?: any;
  recoverable: boolean;
  retryable: boolean;

  constructor(
    code: MarketplaceErrorCode,
    message: string,
    details?: any,
    recoverable: boolean = false,
    retryable: boolean = false
  ) {
    super(message);
    this.name = 'MarketplaceError';
    this.code = code;
    this.details = details;
    this.recoverable = recoverable;
    this.retryable = retryable;
  }

  /**
   * Get user-friendly error message
   */
  getUserMessage(): string {
    switch (this.code) {
      case MarketplaceErrorCode.TRADING_WINDOW_EXPIRED:
        return 'The trading window for this NFT has expired. No more trades can be made.';
      case MarketplaceErrorCode.INSUFFICIENT_BALANCE:
        return 'You do not have enough tokens to complete this transaction.';
      case MarketplaceErrorCode.NOT_NFT_OWNER:
        return 'You must own this NFT to perform this action.';
      case MarketplaceErrorCode.LISTING_NOT_ACTIVE:
        return 'This listing is no longer active.';
      case MarketplaceErrorCode.OFFER_NOT_ACTIVE:
        return 'This offer is no longer active.';
      case MarketplaceErrorCode.USER_REJECTED:
        return 'Transaction was cancelled.';
      case MarketplaceErrorCode.NETWORK_ERROR:
        return 'Network error. Please check your connection and try again.';
      case MarketplaceErrorCode.INVALID_PRICE:
        return 'Invalid price. Please enter a valid amount.';
      case MarketplaceErrorCode.INVALID_AMOUNT:
        return 'Invalid amount. Please enter a valid amount.';
      case MarketplaceErrorCode.APPROVAL_FAILED:
        return 'Token approval failed. Please try again.';
      case MarketplaceErrorCode.GAS_ESTIMATION_FAILED:
        return 'Unable to estimate gas. The transaction may fail.';
      case MarketplaceErrorCode.TIMEOUT:
        return 'Transaction timed out. Please try again.';
      default:
        return this.message || 'An error occurred. Please try again.';
    }
  }

  /**
   * Get suggested action for user
   */
  getSuggestedAction(): string | null {
    switch (this.code) {
      case MarketplaceErrorCode.INSUFFICIENT_BALANCE:
        return 'Get more tokens to complete this transaction.';
      case MarketplaceErrorCode.NETWORK_ERROR:
        return 'Check your internet connection and try again.';
      case MarketplaceErrorCode.TIMEOUT:
        return 'The transaction may still be processing. Check your wallet or try again.';
      case MarketplaceErrorCode.GAS_ESTIMATION_FAILED:
        return 'Try increasing the gas limit or check if you have enough AVAX for gas.';
      default:
        return this.retryable ? 'Please try again.' : null;
    }
  }
}

// ============================================================================
// MARKETPLACE SERVICE
// ============================================================================

export class MarketplaceService {
  private static instance: MarketplaceService | null = null;
  private network: SupportedNetwork;
  private publicClient: PublicClient | null = null;
  private walletClient: WalletClient | null = null;
  private contract: ReturnType<typeof getContract> | null = null;
  private _isInitialized: boolean = false;
  private marketplaceAddress: Address | null = null;
  private eventHandlers: MarketplaceEventHandler = {};
  private eventUnsubscribe: (() => void) | null = null;
  
  // Para wallet integration
  private paraClient: any = null;
  private accountData: any = null;
  private paraEthersSigner: ParaEthersSigner | null = null;

  private constructor(network: SupportedNetwork = getCurrentNetwork()) {
    this.network = network;
  }

  /**
   * Get singleton instance
   */
  public static getInstance(network: SupportedNetwork = getCurrentNetwork()): MarketplaceService {
    if (!MarketplaceService.instance) {
      MarketplaceService.instance = new MarketplaceService(network);
    }
    return MarketplaceService.instance;
  }

  /**
   * Reset singleton instance (for testing)
   */
  public static resetInstance(): void {
    MarketplaceService.instance?.cleanup();
    MarketplaceService.instance = null;
  }

  /**
   * Initialize the service with Para wallet support
   * @param paraClient - Para client instance from usePara hook
   * @param accountData - Account data from Para SDK
   */
  async initialize(paraClient?: any, accountData?: any): Promise<boolean> {
    try {
      console.log('🔧 MarketplaceService.initialize() called');

      // Store Para wallet data if provided
      if (paraClient && accountData) {
        console.log('🔧 Para wallet data provided');
        this.paraClient = paraClient;
        this.accountData = accountData;
        
        // Validate Para wallet connection
        if (accountData.isConnected && accountData.embedded?.wallets?.length > 0) {
          const walletId = accountData.embedded.wallets[0].id;
          console.log('🔧 Para wallet connected with ID:', walletId);
          
          // Create Para ethers signer for transactions
          const config = getNetworkConfig(this.network);
          const ethersProvider = new ethers.JsonRpcProvider(config.rpcUrl);
          this.paraEthersSigner = new ParaEthersSigner(paraClient, ethersProvider, walletId);
          console.log('✅ ParaEthersSigner created successfully');
        } else {
          console.log('⚠️ Para wallet not connected, transactions will not be available');
        }
      } else {
        console.log('⚠️ No Para wallet data provided, transactions will not be available');
      }

      // Get marketplace address from environment
      const marketplaceAddressEnv = process.env.NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS;
      if (!marketplaceAddressEnv) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'NFT_MARKETPLACE_ADDRESS not configured in environment variables'
        );
      }
      this.marketplaceAddress = marketplaceAddressEnv as Address;

      const config = getNetworkConfig(this.network);
      console.log('🔧 Network config:', {
        network: this.network,
        marketplaceAddress: this.marketplaceAddress,
        rpcUrl: config.rpcUrl
      });

      // Create public client
      console.log('🔧 Creating public client...');
      this.publicClient = createPublicClient({
        chain: config.chain,
        transport: http(config.rpcUrl)
      });
      console.log('✅ Public client created');

      // Create wallet client if ethereum provider exists (fallback)
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        console.log('🔧 Creating wallet client...');
        this.walletClient = createWalletClient({
          chain: config.chain,
          transport: custom((window as any).ethereum)
        });
        console.log('✅ Wallet client created');
      } else {
        console.log('⚠️ No ethereum provider found, skipping wallet client');
      }

      // Create contract instance
      console.log('🔧 Creating contract instance...');
      this.contract = getContract({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        client: this.publicClient
      });
      console.log('✅ Contract instance created');

      this._isInitialized = true;
      console.log('✅ MarketplaceService initialized');

      return true;
    } catch (error) {
      console.error('❌ Failed to initialize MarketplaceService:', error);
      throw error;
    }
  }

  /**
   * Check if service is initialized
   */
  isInitialized(): boolean {
    return this._isInitialized;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.eventUnsubscribe) {
      this.eventUnsubscribe();
      this.eventUnsubscribe = null;
    }
  }

  // ============================================================================
  // LISTING METHODS (Subtask 4.1)
  // ============================================================================

  /**
   * Create a listing for an NFT
   * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
   */
  async createListing(
    tokenId: string,
    price: string,
    creatorToken: Address,
    expiresAt: number
  ): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('📝 Creating listing...', { tokenId, price, creatorToken, expiresAt });

      // Parse price to wei (assuming 18 decimals for creator tokens)
      const priceWei = parseUnits(price, 18);

      // Encode function data
      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'createListing',
        args: [BigInt(tokenId), priceWei, creatorToken, BigInt(expiresAt)]
      });

      // Send transaction with monitoring
      const monitoring = getMonitoringService();
      const receipt = await monitoring.trackTransaction('listing', async () => {
        return await this.sendTransaction({
          to: this.marketplaceAddress!,
          data,
          value: BigInt(0)
        });
      }, { tokenId, price, creatorToken });

      console.log('✅ Listing created successfully!');
      
      // Track event
      monitoring.trackEvent('ListingCreated', tokenId, Number(receipt.blockNumber), {
        price,
        seller: receipt.from,
      });
      
      return receipt;
    } catch (error) {
      console.error('❌ Failed to create listing:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Cancel a listing
   * Requirements: 3.2, 3.4
   */
  async cancelListing(listingId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('❌ Cancelling listing...', { listingId });

      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'cancelListing',
        args: [BigInt(listingId)]
      });

      const receipt = await this.sendTransaction({
        to: this.marketplaceAddress!,
        data,
        value: BigInt(0)
      });

      console.log('✅ Listing cancelled successfully!');
      return receipt;
    } catch (error) {
      console.error('❌ Failed to cancel listing:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Buy an NFT instantly at listing price
   * Requirements: 6.1, 6.2, 6.3, 6.4
   */
  async buyNow(listingId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('💰 Buying NFT...', { listingId });

      // Get listing details to check price and token
      const listing = await this.getListing(listingId);
      if (!listing || !listing.active) {
        throw new MarketplaceError(
          MarketplaceErrorCode.LISTING_NOT_ACTIVE,
          'Listing is not active'
        );
      }

      // Approve tokens first
      await this.approveCreatorTokens(listing.creatorToken, listing.price);

      // Execute buy now with monitoring
      const monitoring = getMonitoringService();
      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'buyNow',
        args: [BigInt(listingId)]
      });

      const receipt = await monitoring.trackTransaction('trade', async () => {
        return await this.sendTransaction({
          to: this.marketplaceAddress!,
          data,
          value: BigInt(0)
        });
      }, { listingId, tokenId: listing.tokenId, price: listing.price });

      console.log('✅ NFT purchased successfully!');
      
      // Track event
      monitoring.trackEvent('TradeExecuted', listing.tokenId, Number(receipt.blockNumber), {
        price: listing.price,
        buyer: receipt.from,
        seller: listing.seller,
      });
      
      return receipt;
    } catch (error) {
      console.error('❌ Failed to buy NFT:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get listing details
   * Requirements: 3.5
   */
  async getListing(tokenId: string): Promise<Listing | null> {
    this.ensureInitialized();

    try {
      const result = await this.publicClient!.readContract({
        address: this.marketplaceAddress!,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'getListing',
        args: [BigInt(tokenId)]
      });

      const listing = result as any;

      // Check if listing exists and is active
      if (!listing || !listing.active) {
        return null;
      }

      return {
        listingId: listing.listingId.toString(),
        tokenId: listing.tokenId.toString(),
        seller: listing.seller as Address,
        creatorToken: listing.creatorToken as Address,
        price: formatUnits(listing.price, 18),
        expiresAt: Number(listing.expiresAt),
        active: listing.active
      };
    } catch (error) {
      console.error('❌ Failed to get listing:', error);
      return null;
    }
  }

  // ============================================================================
  // OFFER METHODS (Subtask 4.2)
  // ============================================================================

  /**
   * Make an offer on an NFT
   * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
   */
  async makeOffer(
    tokenId: string,
    amount: string,
    creatorToken: Address,
    expiresAt: number
  ): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('💵 Making offer...', { tokenId, amount, creatorToken, expiresAt });

      // Parse amount to wei
      const amountWei = parseUnits(amount, 18);

      // Approve tokens first
      await this.approveCreatorTokens(creatorToken, amount);

      // Make offer with monitoring
      const monitoring = getMonitoringService();
      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'makeOffer',
        args: [BigInt(tokenId), amountWei, creatorToken, BigInt(expiresAt)]
      });

      const receipt = await monitoring.trackTransaction('offer', async () => {
        return await this.sendTransaction({
          to: this.marketplaceAddress!,
          data,
          value: BigInt(0)
        });
      }, { tokenId, amount, creatorToken });

      console.log('✅ Offer made successfully!');
      
      // Track event
      monitoring.trackEvent('OfferCreated', tokenId, Number(receipt.blockNumber), {
        amount,
        buyer: receipt.from,
      });
      
      return receipt;
    } catch (error) {
      console.error('❌ Failed to make offer:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Cancel an offer
   * Requirements: 4.3, 4.4
   */
  async cancelOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('❌ Cancelling offer...', { tokenId, offerId });

      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'cancelOffer',
        args: [BigInt(tokenId), BigInt(offerId)]
      });

      const receipt = await this.sendTransaction({
        to: this.marketplaceAddress!,
        data,
        value: BigInt(0)
      });

      console.log('✅ Offer cancelled successfully!');
      return receipt;
    } catch (error) {
      console.error('❌ Failed to cancel offer:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Accept an offer
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
   */
  async acceptOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('✅ Accepting offer...', { tokenId, offerId });

      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'acceptOffer',
        args: [BigInt(tokenId), BigInt(offerId)]
      });

      const receipt = await this.sendTransaction({
        to: this.marketplaceAddress!,
        data,
        value: BigInt(0)
      });

      console.log('✅ Offer accepted successfully!');
      return receipt;
    } catch (error) {
      console.error('❌ Failed to accept offer:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get all offers for an NFT
   * Requirements: 4.5
   */
  async getOffers(tokenId: string): Promise<Offer[]> {
    this.ensureInitialized();

    try {
      const result = await this.publicClient!.readContract({
        address: this.marketplaceAddress!,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'getOffers',
        args: [BigInt(tokenId)]
      });

      const offers = result as any[];

      // Convert and sort offers by amount (descending)
      return offers
        .filter(offer => offer.active)
        .map(offer => ({
          offerId: offer.offerId.toString(),
          tokenId: offer.tokenId.toString(),
          buyer: offer.buyer as Address,
          creatorToken: offer.creatorToken as Address,
          amount: formatUnits(offer.amount, 18),
          expiresAt: Number(offer.expiresAt),
          active: offer.active
        }))
        .sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));
    } catch (error) {
      console.error('❌ Failed to get offers:', error);
      return [];
    }
  }

  /**
   * Withdraw an expired offer and get refund
   * Requirements: 10.1, 10.2, 10.3
   */
  async withdrawExpiredOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('💸 Withdrawing expired offer...', { tokenId, offerId });

      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'withdrawExpiredOffer',
        args: [BigInt(tokenId), BigInt(offerId)]
      });

      const receipt = await this.sendTransaction({
        to: this.marketplaceAddress!,
        data,
        value: BigInt(0)
      });

      console.log('✅ Expired offer withdrawn successfully!');
      return receipt;
    } catch (error) {
      console.error('❌ Failed to withdraw expired offer:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Batch withdraw multiple expired offers
   * Requirements: 10.4, 10.5
   */
  async batchWithdrawExpiredOffers(
    tokenIds: string[],
    offerIds: string[]
  ): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('💸 Batch withdrawing expired offers...', { count: tokenIds.length });

      if (tokenIds.length !== offerIds.length) {
        throw new MarketplaceError(
          MarketplaceErrorCode.INVALID_PARAMETERS,
          'Token IDs and Offer IDs arrays must have the same length'
        );
      }

      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'batchWithdrawExpiredOffers',
        args: [
          tokenIds.map(id => BigInt(id)),
          offerIds.map(id => BigInt(id))
        ]
      });

      const receipt = await this.sendTransaction({
        to: this.marketplaceAddress!,
        data,
        value: BigInt(0)
      });

      console.log('✅ Batch withdrawal completed successfully!');
      return receipt;
    } catch (error) {
      console.error('❌ Failed to batch withdraw expired offers:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get all expired offers for a user
   * Requirements: 10.4
   */
  async getExpiredOffersForUser(userAddress: Address): Promise<{
    tokenIds: string[];
    offerIds: string[];
    amounts: string[];
  }> {
    this.ensureInitialized();

    try {
      const result = await this.publicClient!.readContract({
        address: this.marketplaceAddress!,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'getExpiredOffersForUser',
        args: [userAddress]
      });

      const [tokenIds, offerIds, amounts] = result as [bigint[], bigint[], bigint[]];

      return {
        tokenIds: tokenIds.map(id => id.toString()),
        offerIds: offerIds.map(id => id.toString()),
        amounts: amounts.map(amount => formatUnits(amount, 18))
      };
    } catch (error) {
      console.error('❌ Failed to get expired offers for user:', error);
      return {
        tokenIds: [],
        offerIds: [],
        amounts: []
      };
    }
  }

  // ============================================================================
  // QUERY AND HELPER METHODS (Subtask 4.3)
  // ============================================================================

  /**
   * Get trade history for an NFT
   * Requirements: 12.1, 12.2, 12.3
   */
  async getTradeHistory(tokenId: string): Promise<TradeHistory[]> {
    this.ensureInitialized();

    try {
      const result = await this.publicClient!.readContract({
        address: this.marketplaceAddress!,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        functionName: 'getTradeHistory',
        args: [BigInt(tokenId)]
      });

      const trades = result as any[];

      return trades.map(trade => ({
        tokenId: trade.tokenId.toString(),
        seller: trade.seller as Address,
        buyer: trade.buyer as Address,
        price: formatUnits(trade.price, 18),
        timestamp: Number(trade.timestamp)
      }));
    } catch (error) {
      console.error('❌ Failed to get trade history:', error);
      return [];
    }
  }

  /**
   * Get trading window information from MeetingAuction contract
   * Requirements: 1.5, 9.4, 9.5
   */
  async getTradingWindow(
    tokenId: string,
    auctionContractAddress: Address
  ): Promise<TradingWindow> {
    this.ensureInitialized();

    try {
      // Import MeetingAuction ABI
      const MEETING_AUCTION_ABI = await import('@/contracts/contracts/MeetingAuction.abi.json');

      // Get trading window end from MeetingAuction contract
      const result = await this.publicClient!.readContract({
        address: auctionContractAddress,
        abi: MEETING_AUCTION_ABI.default as readonly unknown[],
        functionName: 'getTradingWindowEnd',
        args: [BigInt(tokenId)]
      });

      const expiresAt = Number(result);
      const now = Math.floor(Date.now() / 1000);
      const isActive = now < expiresAt;
      const timeRemaining = Math.max(0, expiresAt - now) * 1000; // Convert to milliseconds

      // Get NFT metadata to determine reason
      const metadata = await this.publicClient!.readContract({
        address: auctionContractAddress,
        abi: MEETING_AUCTION_ABI.default as readonly unknown[],
        functionName: 'getNFTMetadata',
        args: [BigInt(tokenId)]
      }) as any;

      const auction = await this.publicClient!.readContract({
        address: auctionContractAddress,
        abi: MEETING_AUCTION_ABI.default as readonly unknown[],
        functionName: 'getAuction',
        args: [metadata.auctionId]
      }) as any;

      const meetingStartTime = Number(auction.eventStartTime);
      const auctionEndTime = Number(metadata.mintTimestamp);
      const tradingWindowFromAuction = auctionEndTime + (24 * 60 * 60); // 24 hours

      // Determine reason
      let reason: 'meeting_start' | '24h_limit' | 'expired';
      if (!isActive) {
        reason = 'expired';
      } else if (meetingStartTime > 0 && expiresAt === meetingStartTime) {
        reason = 'meeting_start';
      } else {
        reason = '24h_limit';
      }

      return {
        expiresAt,
        isActive,
        timeRemaining,
        reason
      };
    } catch (error) {
      console.error('❌ Failed to get trading window:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Check if NFT is within trading window
   * Requirements: 1.5, 9.4, 9.5
   */
  async isWithinTradingWindow(
    tokenId: string,
    auctionContractAddress: Address
  ): Promise<boolean> {
    this.ensureInitialized();

    try {
      const MEETING_AUCTION_ABI = await import('@/contracts/contracts/MeetingAuction.abi.json');

      const result = await this.publicClient!.readContract({
        address: auctionContractAddress,
        abi: MEETING_AUCTION_ABI.default as readonly unknown[],
        functionName: 'isWithinTradingWindow',
        args: [BigInt(tokenId)]
      });

      return result as boolean;
    } catch (error) {
      console.error('❌ Failed to check trading window:', error);
      return false;
    }
  }

  /**
   * Check creator token balance
   * Requirements: 13.1, 13.2
   */
  async checkCreatorTokenBalance(
    userAddress: Address,
    tokenAddress: Address
  ): Promise<string> {
    this.ensureInitialized();

    try {
      // ERC20 balanceOf ABI
      const ERC20_ABI = [
        {
          constant: true,
          inputs: [{ name: '_owner', type: 'address' }],
          name: 'balanceOf',
          outputs: [{ name: 'balance', type: 'uint256' }],
          type: 'function'
        }
      ];

      const balance = await this.publicClient!.readContract({
        address: tokenAddress,
        abi: ERC20_ABI as readonly unknown[],
        functionName: 'balanceOf',
        args: [userAddress]
      });

      return formatUnits(balance as bigint, 18);
    } catch (error) {
      console.error('❌ Failed to check token balance:', error);
      return '0';
    }
  }

  /**
   * Approve creator tokens for marketplace
   * Requirements: 13.1, 13.2
   */
  async approveCreatorTokens(
    tokenAddress: Address,
    amount: string
  ): Promise<TransactionReceipt> {
    this.ensureInitialized();

    try {
      console.log('✅ Approving tokens...', { tokenAddress, amount });

      const amountWei = parseUnits(amount, 18);

      // ERC20 approve ABI
      const ERC20_ABI = [
        {
          constant: false,
          inputs: [
            { name: '_spender', type: 'address' },
            { name: '_value', type: 'uint256' }
          ],
          name: 'approve',
          outputs: [{ name: '', type: 'bool' }],
          type: 'function'
        }
      ];

      const data = encodeFunctionData({
        abi: ERC20_ABI as readonly unknown[],
        functionName: 'approve',
        args: [this.marketplaceAddress!, amountWei]
      });

      const receipt = await this.sendTransaction({
        to: tokenAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Tokens approved successfully!');
      return receipt;
    } catch (error) {
      console.error('❌ Failed to approve tokens:', error);
      throw this.handleError(error);
    }
  }

  // ============================================================================
  // REAL-TIME EVENT LISTENING (Subtask 4.4)
  // ============================================================================

  /**
   * Set up event listeners for marketplace events
   * Requirements: 8.5, 12.4
   */
  setupEventListeners(handlers: MarketplaceEventHandler, tokenId?: string): void {
    this.ensureInitialized();

    // Remove existing listeners first
    this.removeEventListeners();

    this.eventHandlers = handlers;

    console.log('🔔 Setting up marketplace event listeners...', { tokenId });

    const unsubscribeFunctions: (() => void)[] = [];

    // Listen for ListingCreated events
    if (handlers.onListingCreated) {
      const unsubscribe = this.listenForListingCreated(handlers.onListingCreated, tokenId);
      if (unsubscribe) unsubscribeFunctions.push(unsubscribe);
    }

    // Listen for OfferCreated events
    if (handlers.onOfferCreated) {
      const unsubscribe = this.listenForOfferCreated(handlers.onOfferCreated, tokenId);
      if (unsubscribe) unsubscribeFunctions.push(unsubscribe);
    }

    // Listen for TradeExecuted events
    if (handlers.onTradeExecuted) {
      const unsubscribe = this.listenForTradeExecuted(handlers.onTradeExecuted, tokenId);
      if (unsubscribe) unsubscribeFunctions.push(unsubscribe);
    }

    // Listen for ListingCancelled events
    if (handlers.onListingCancelled) {
      const unsubscribe = this.listenForListingCancelled(handlers.onListingCancelled, tokenId);
      if (unsubscribe) unsubscribeFunctions.push(unsubscribe);
    }

    // Listen for OfferCancelled events
    if (handlers.onOfferCancelled) {
      const unsubscribe = this.listenForOfferCancelled(handlers.onOfferCancelled, tokenId);
      if (unsubscribe) unsubscribeFunctions.push(unsubscribe);
    }

    // Store combined unsubscribe function
    this.eventUnsubscribe = () => {
      unsubscribeFunctions.forEach(fn => fn());
    };

    console.log('✅ Event listeners set up successfully');
  }

  /**
   * Listen for ListingCreated events
   */
  private listenForListingCreated(
    handler: (listing: Listing) => void,
    tokenId?: string
  ): (() => void) | null {
    if (!this.publicClient || !this.marketplaceAddress) return null;

    console.log('🔔 Listening for ListingCreated events...', { tokenId });

    try {
      const unwatch = this.publicClient.watchContractEvent({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        eventName: 'ListingCreated',
        args: tokenId ? { tokenId: BigInt(tokenId) } : undefined,
        onLogs: (logs) => {
          logs.forEach((log: any) => {
            console.log('🔔 ListingCreated event received:', log);
            
            const listing: Listing = {
              listingId: log.args.listingId?.toString() || '0',
              tokenId: log.args.tokenId?.toString() || tokenId || '0',
              seller: log.args.seller as Address,
              creatorToken: log.args.creatorToken as Address,
              price: formatUnits(log.args.price || BigInt(0), 18),
              expiresAt: Number(log.args.expiresAt || 0),
              active: true
            };

            handler(listing);
          });
        },
        onError: (error) => {
          console.error('❌ Error listening for ListingCreated events:', error);
        }
      });

      return unwatch;
    } catch (error) {
      console.error('❌ Failed to set up ListingCreated listener:', error);
      return null;
    }
  }

  /**
   * Listen for OfferCreated events
   */
  private listenForOfferCreated(
    handler: (offer: Offer) => void,
    tokenId?: string
  ): (() => void) | null {
    if (!this.publicClient || !this.marketplaceAddress) return null;

    console.log('🔔 Listening for OfferCreated events...', { tokenId });

    try {
      const unwatch = this.publicClient.watchContractEvent({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        eventName: 'OfferCreated',
        args: tokenId ? { tokenId: BigInt(tokenId) } : undefined,
        onLogs: (logs) => {
          logs.forEach((log: any) => {
            console.log('🔔 OfferCreated event received:', log);
            
            const offer: Offer = {
              offerId: log.args.offerId?.toString() || '0',
              tokenId: log.args.tokenId?.toString() || tokenId || '0',
              buyer: log.args.buyer as Address,
              creatorToken: log.args.creatorToken as Address,
              amount: formatUnits(log.args.amount || BigInt(0), 18),
              expiresAt: Number(log.args.expiresAt || 0),
              active: true,
              timestamp: Date.now()
            };

            handler(offer);
          });
        },
        onError: (error) => {
          console.error('❌ Error listening for OfferCreated events:', error);
        }
      });

      return unwatch;
    } catch (error) {
      console.error('❌ Failed to set up OfferCreated listener:', error);
      return null;
    }
  }

  /**
   * Listen for TradeExecuted events
   */
  private listenForTradeExecuted(
    handler: (trade: TradeHistory) => void,
    tokenId?: string
  ): (() => void) | null {
    if (!this.publicClient || !this.marketplaceAddress) return null;

    console.log('🔔 Listening for TradeExecuted events...', { tokenId });

    try {
      const unwatch = this.publicClient.watchContractEvent({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        eventName: 'TradeExecuted',
        args: tokenId ? { tokenId: BigInt(tokenId) } : undefined,
        onLogs: (logs) => {
          logs.forEach((log: any) => {
            console.log('🔔 TradeExecuted event received:', log);
            
            const trade: TradeHistory = {
              tokenId: log.args.tokenId?.toString() || tokenId || '0',
              seller: log.args.seller as Address,
              buyer: log.args.buyer as Address,
              price: formatUnits(log.args.price || BigInt(0), 18),
              timestamp: Number(log.args.timestamp || Math.floor(Date.now() / 1000)),
              transactionHash: log.transactionHash
            };

            handler(trade);
          });
        },
        onError: (error) => {
          console.error('❌ Error listening for TradeExecuted events:', error);
        }
      });

      return unwatch;
    } catch (error) {
      console.error('❌ Failed to set up TradeExecuted listener:', error);
      return null;
    }
  }

  /**
   * Listen for ListingCancelled events
   */
  private listenForListingCancelled(
    handler: (listingId: string) => void,
    tokenId?: string
  ): (() => void) | null {
    if (!this.publicClient || !this.marketplaceAddress) return null;

    console.log('🔔 Listening for ListingCancelled events...', { tokenId });

    try {
      const unwatch = this.publicClient.watchContractEvent({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        eventName: 'ListingCancelled',
        args: tokenId ? { tokenId: BigInt(tokenId) } : undefined,
        onLogs: (logs) => {
          logs.forEach((log: any) => {
            console.log('🔔 ListingCancelled event received:', log);
            
            const listingId = log.args.listingId?.toString() || '0';
            handler(listingId);
          });
        },
        onError: (error) => {
          console.error('❌ Error listening for ListingCancelled events:', error);
        }
      });

      return unwatch;
    } catch (error) {
      console.error('❌ Failed to set up ListingCancelled listener:', error);
      return null;
    }
  }

  /**
   * Listen for OfferCancelled events
   */
  private listenForOfferCancelled(
    handler: (offerId: string) => void,
    tokenId?: string
  ): (() => void) | null {
    if (!this.publicClient || !this.marketplaceAddress) return null;

    console.log('🔔 Listening for OfferCancelled events...', { tokenId });

    try {
      const unwatch = this.publicClient.watchContractEvent({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as readonly unknown[],
        eventName: 'OfferCancelled',
        args: tokenId ? { tokenId: BigInt(tokenId) } : undefined,
        onLogs: (logs) => {
          logs.forEach((log: any) => {
            console.log('🔔 OfferCancelled event received:', log);
            
            const offerId = log.args.offerId?.toString() || '0';
            handler(offerId);
          });
        },
        onError: (error) => {
          console.error('❌ Error listening for OfferCancelled events:', error);
        }
      });

      return unwatch;
    } catch (error) {
      console.error('❌ Failed to set up OfferCancelled listener:', error);
      return null;
    }
  }

  /**
   * Remove event listeners
   */
  removeEventListeners(): void {
    if (this.eventUnsubscribe) {
      console.log('🔕 Removing event listeners...');
      this.eventUnsubscribe();
      this.eventUnsubscribe = null;
    }
    this.eventHandlers = {};
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Ensure service is initialized
   */
  private ensureInitialized(): void {
    if (!this._isInitialized || !this.contract || !this.publicClient) {
      throw new MarketplaceError(
        MarketplaceErrorCode.NOT_INITIALIZED,
        'MarketplaceService not initialized. Call initialize() first.'
      );
    }
  }

  /**
   * Send transaction using Para wallet with validation and error handling
   */
  private async sendTransaction(params: {
    to: Address;
    data: `0x${string}`;
    value: bigint;
  }): Promise<TransactionReceipt> {
    // Validate parameters
    this.validateTransactionParams(params);

    // Try Para wallet first (preferred method)
    if (this.paraEthersSigner) {
      return this.sendTransactionWithPara(params);
    }

    // Fallback to standard wallet client
    if (!this.walletClient) {
      throw new MarketplaceError(
        MarketplaceErrorCode.NOT_INITIALIZED,
        'No wallet available. Please connect your Para wallet.',
        null,
        false,
        false
      );
    }

    return this.sendTransactionWithWalletClient(params);
  }

  /**
   * Send transaction using Para wallet (preferred method)
   */
  private async sendTransactionWithPara(params: {
    to: Address;
    data: `0x${string}`;
    value: bigint;
  }): Promise<TransactionReceipt> {
    if (!this.paraEthersSigner) {
      throw new MarketplaceError(
        MarketplaceErrorCode.NOT_INITIALIZED,
        'Para wallet not initialized',
        null,
        false,
        false
      );
    }

    try {
      console.log('📤 Sending transaction with Para wallet...', {
        to: params.to,
        value: params.value.toString()
      });

      // Send transaction using Para ethers signer
      const tx = await this.paraEthersSigner.sendTransaction({
        to: params.to,
        data: params.data,
        value: params.value
      });

      console.log('⏳ Transaction sent, waiting for confirmation...', { hash: tx.hash });

      // Wait for confirmation with timeout
      const receipt = await Promise.race([
        tx.wait(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error('Transaction confirmation timeout')),
            120000 // 2 minutes
          )
        )
      ]);

      console.log('✅ Transaction confirmed!', {
        hash: receipt?.hash,
        status: receipt?.status,
        blockNumber: receipt?.blockNumber
      });

      // Convert ethers receipt to viem format
      return this.convertEthersReceiptToViem(receipt);
    } catch (error: any) {
      console.error('❌ Para transaction failed:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Send transaction using standard wallet client (fallback)
   */
  private async sendTransactionWithWalletClient(params: {
    to: Address;
    data: `0x${string}`;
    value: bigint;
  }): Promise<TransactionReceipt> {
    if (!this.walletClient) {
      throw new MarketplaceError(
        MarketplaceErrorCode.NOT_INITIALIZED,
        'Wallet client not available',
        null,
        false,
        false
      );
    }

    try {
      // Get account address
      const [account] = await this.walletClient.getAddresses();

      if (!account) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'No wallet account found',
          null,
          true,
          false
        );
      }

      console.log('📤 Sending transaction with wallet client...', {
        to: params.to,
        from: account,
        value: params.value.toString()
      });

      // Send transaction
      const hash = await this.walletClient.sendTransaction({
        account,
        to: params.to,
        data: params.data,
        value: params.value
      });

      console.log('⏳ Transaction sent, waiting for confirmation...', { hash });

      // Wait for receipt with timeout
      const receipt = await Promise.race([
        this.publicClient!.waitForTransactionReceipt({ hash }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error('Transaction confirmation timeout')),
            120000 // 2 minutes
          )
        )
      ]);

      console.log('✅ Transaction confirmed!', {
        hash,
        status: receipt.status,
        blockNumber: receipt.blockNumber
      });

      // Check if transaction was successful
      if (receipt.status === 'reverted') {
        throw new MarketplaceError(
          MarketplaceErrorCode.TRANSACTION_FAILED,
          'Transaction was reverted by the contract',
          { receipt },
          true,
          true
        );
      }

      return receipt;
    } catch (error: any) {
      console.error('❌ Transaction failed:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Convert Ethers receipt to Viem receipt format
   */
  private convertEthersReceiptToViem(ethersReceipt: any): TransactionReceipt {
    console.log('🔍 Converting ethers receipt to viem format');
    
    return {
      transactionHash: ethersReceipt.hash as `0x${string}`,
      status: ethersReceipt.status === 1 ? 'success' : 'reverted',
      blockNumber: BigInt(ethersReceipt.blockNumber),
      blockHash: ethersReceipt.blockHash as `0x${string}`,
      contractAddress: ethersReceipt.contractAddress as `0x${string}` | null,
      cumulativeGasUsed: BigInt(ethersReceipt.cumulativeGasUsed.toString()),
      effectiveGasPrice: BigInt(ethersReceipt.effectiveGasPrice?.toString() || '0'),
      from: ethersReceipt.from as `0x${string}`,
      gasUsed: BigInt(ethersReceipt.gasUsed.toString()),
      logs: ethersReceipt.logs.map((log: any) => ({
        address: log.address as `0x${string}`,
        topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
        data: log.data as `0x${string}`,
        blockNumber: BigInt(log.blockNumber),
        transactionHash: log.transactionHash as `0x${string}`,
        transactionIndex: log.transactionIndex,
        blockHash: log.blockHash as `0x${string}`,
        logIndex: log.logIndex,
        removed: log.removed
      })),
      logsBloom: ethersReceipt.logsBloom as `0x${string}`,
      to: ethersReceipt.to as `0x${string}` | null,
      transactionIndex: ethersReceipt.transactionIndex,
      type: 'eip1559'
    };
  }

  /**
   * Handle and transform errors with recovery suggestions
   */
  private handleError(error: any): MarketplaceError {
    if (error instanceof MarketplaceError) {
      return error;
    }

    console.error('🔴 Marketplace error:', error);

    const errorMessage = error.message?.toLowerCase() || '';
    const errorString = JSON.stringify(error).toLowerCase();

    // User rejection
    if (
      errorMessage.includes('user rejected') ||
      errorMessage.includes('user denied') ||
      error.code === 4001 ||
      error.code === 'ACTION_REJECTED'
    ) {
      return new MarketplaceError(
        MarketplaceErrorCode.USER_REJECTED,
        'Transaction was cancelled by user',
        error,
        true,
        true
      );
    }

    // Network errors
    if (
      errorMessage.includes('network') ||
      errorMessage.includes('timeout') ||
      errorMessage.includes('connection') ||
      error.code === 'NETWORK_ERROR' ||
      error.code === 'TIMEOUT'
    ) {
      return new MarketplaceError(
        MarketplaceErrorCode.NETWORK_ERROR,
        'Network error occurred',
        error,
        true,
        true
      );
    }

    // Gas estimation errors
    if (
      errorMessage.includes('gas') ||
      errorMessage.includes('out of gas') ||
      error.code === 'UNPREDICTABLE_GAS_LIMIT'
    ) {
      return new MarketplaceError(
        MarketplaceErrorCode.GAS_ESTIMATION_FAILED,
        'Gas estimation failed',
        error,
        true,
        true
      );
    }

    // Contract-specific errors
    if (errorMessage.includes('tradingwindowexpired') || errorString.includes('tradingwindowexpired')) {
      return new MarketplaceError(
        MarketplaceErrorCode.TRADING_WINDOW_EXPIRED,
        'Trading window has expired',
        error,
        false,
        false
      );
    }

    if (errorMessage.includes('insufficientbalance') || errorString.includes('insufficientbalance')) {
      return new MarketplaceError(
        MarketplaceErrorCode.INSUFFICIENT_BALANCE,
        'Insufficient token balance',
        error,
        true,
        false
      );
    }

    if (errorMessage.includes('notnftowner') || errorString.includes('notnftowner')) {
      return new MarketplaceError(
        MarketplaceErrorCode.NOT_NFT_OWNER,
        'You are not the NFT owner',
        error,
        false,
        false
      );
    }

    if (errorMessage.includes('listingnotactive') || errorString.includes('listingnotactive')) {
      return new MarketplaceError(
        MarketplaceErrorCode.LISTING_NOT_ACTIVE,
        'Listing is not active',
        error,
        false,
        false
      );
    }

    if (errorMessage.includes('offernotactive') || errorString.includes('offernotactive')) {
      return new MarketplaceError(
        MarketplaceErrorCode.OFFER_NOT_ACTIVE,
        'Offer is not active',
        error,
        false,
        false
      );
    }

    if (errorMessage.includes('invalidprice') || errorString.includes('invalidprice')) {
      return new MarketplaceError(
        MarketplaceErrorCode.INVALID_PRICE,
        'Invalid price provided',
        error,
        true,
        false
      );
    }

    // Approval errors
    if (errorMessage.includes('approval') || errorMessage.includes('allowance')) {
      return new MarketplaceError(
        MarketplaceErrorCode.APPROVAL_FAILED,
        'Token approval failed',
        error,
        true,
        true
      );
    }

    // Insufficient funds for gas
    if (errorMessage.includes('insufficient funds')) {
      return new MarketplaceError(
        MarketplaceErrorCode.INSUFFICIENT_BALANCE,
        'Insufficient AVAX for gas fees',
        error,
        true,
        false
      );
    }

    // Transaction timeout
    if (errorMessage.includes('timeout')) {
      return new MarketplaceError(
        MarketplaceErrorCode.TIMEOUT,
        'Transaction timed out',
        error,
        true,
        true
      );
    }

    // Default error
    return new MarketplaceError(
      MarketplaceErrorCode.TRANSACTION_FAILED,
      error.message || 'Transaction failed',
      error,
      true,
      true
    );
  }

  /**
   * Retry a failed transaction with exponential backoff
   */
  private async retryTransaction<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        const marketplaceError = this.handleError(error);

        // Don't retry if not retryable
        if (!marketplaceError.retryable) {
          throw marketplaceError;
        }

        // Don't retry on last attempt
        if (attempt === maxRetries - 1) {
          throw marketplaceError;
        }

        // Exponential backoff
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(`⏳ Retrying transaction in ${delay}ms (attempt ${attempt + 1}/${maxRetries})...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw this.handleError(lastError);
  }

  /**
   * Validate transaction parameters before sending
   */
  private validateTransactionParams(params: {
    to: Address;
    data: `0x${string}`;
    value: bigint;
  }): void {
    if (!params.to || params.to === '0x0000000000000000000000000000000000000000') {
      throw new MarketplaceError(
        MarketplaceErrorCode.INVALID_PARAMETERS,
        'Invalid contract address',
        null,
        false,
        false
      );
    }

    if (!params.data || params.data === '0x') {
      throw new MarketplaceError(
        MarketplaceErrorCode.INVALID_PARAMETERS,
        'Invalid transaction data',
        null,
        false,
        false
      );
    }
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default MarketplaceService;
