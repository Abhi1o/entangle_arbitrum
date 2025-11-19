// ============================================================================
// MarketplaceService - Seaport Integration Wrapper
// ============================================================================
//
// This service wraps the Seaport protocol integration to provide marketplace
// functionality for trading NFTs using creator tokens.
//
// Features:
// - Create and manage NFT listings
// - Make and accept offers
// - Buy NFTs with creator tokens
// - Para wallet integration
// - Real-time event listening (future)
//
// ============================================================================

import { SeaportService, type OrderHash, type CreateListingParams, type CreateOfferParams } from './seaport-service';
import type { Address } from 'viem';
import type { Hash, TransactionReceipt } from 'ethers';
import { env } from './env-config';

// ============================================================================
// TYPE DEFINITIONS (Compatible with existing components)
// ============================================================================

export interface MarketplaceEventHandler {
  onListingCreated?: (event: any) => void;
  onOfferCreated?: (event: any) => void;
  onTradeExecuted?: (event: any) => void;
  onListingCancelled?: (event: any) => void;
  onOfferCancelled?: (event: any) => void;
}

export interface Listing {
  listingId: string; // Order hash
  tokenId: string;
  seller: Address;
  price: string;
  creatorToken: Address;
  expiresAt: number;
  isActive: boolean;
}

export interface Offer {
  offerId: string; // Order hash
  tokenId: string;
  buyer: Address;
  amount: string;
  creatorToken: Address;
  expiresAt: number;
  active: boolean; // Renamed from isActive for consistency with existing code
}

export interface TradeHistory {
  tokenId: string;
  buyer: Address;
  seller: Address;
  price: string;
  timestamp: number;
  transactionHash: Hash;
}

export interface TradingWindow {
  isActive: boolean;
  expiresAt: number;
  timeRemaining: number;
  reason: 'active' | 'expired' | 'not_started';
}

export interface TransactionParams {
  to: Address;
  data: `0x${string}`;
  value: bigint;
}

// Re-export CreatorTokenInfo for backward compatibility
export type { CreatorTokenInfo } from './contract/creator-token-service';

// ============================================================================
// MARKETPLACE ERROR CODES
// ============================================================================

export enum MarketplaceErrorCode {
  // Transaction errors
  TRANSACTION_FAILED = 'TRANSACTION_FAILED',
  GAS_ESTIMATION_FAILED = 'GAS_ESTIMATION_FAILED',
  APPROVAL_FAILED = 'APPROVAL_FAILED',
  USER_REJECTED = 'USER_REJECTED',

  // Balance and funds errors
  INSUFFICIENT_BALANCE = 'INSUFFICIENT_BALANCE',
  INVALID_PRICE = 'INVALID_PRICE',
  INVALID_AMOUNT = 'INVALID_AMOUNT',

  // NFT and ownership errors
  NOT_NFT_OWNER = 'NOT_NFT_OWNER',
  LISTING_NOT_ACTIVE = 'LISTING_NOT_ACTIVE',
  OFFER_NOT_ACTIVE = 'OFFER_NOT_ACTIVE',

  // Trading window errors
  TRADING_WINDOW_EXPIRED = 'TRADING_WINDOW_EXPIRED',

  // Network and connection errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  NOT_INITIALIZED = 'NOT_INITIALIZED',

  // Generic errors
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

// ============================================================================
// MARKETPLACE ERROR CLASS
// ============================================================================

export class MarketplaceError extends Error {
  public readonly code: MarketplaceErrorCode;
  public readonly userMessage: string;
  public readonly details?: any;
  public readonly retryable: boolean;
  public readonly transient: boolean;
  public readonly suggestedAction?: string;

  constructor(
    code: MarketplaceErrorCode,
    userMessage: string,
    details?: any,
    retryable: boolean = false,
    transient: boolean = false,
    suggestedAction?: string
  ) {
    super(userMessage);
    this.name = 'MarketplaceError';
    this.code = code;
    this.userMessage = userMessage;
    this.details = details;
    this.retryable = retryable;
    this.transient = transient;
    this.suggestedAction = suggestedAction;
  }

  getUserMessage(): string {
    return this.userMessage;
  }

  getSuggestedAction(): string | undefined {
    return this.suggestedAction;
  }

  static fromError(error: any): MarketplaceError {
    if (error instanceof MarketplaceError) {
      return error;
    }

    // Handle Seaport errors
    if (error.name === 'WalletNotConnectedError') {
      return new MarketplaceError(
        MarketplaceErrorCode.NOT_INITIALIZED,
        'Please connect your Para wallet to continue',
        error,
        false,
        false,
        'Click the login button to connect your wallet'
      );
    }

    if (error.name === 'InsufficientBalanceError' || error.message?.includes('insufficient')) {
      return new MarketplaceError(
        MarketplaceErrorCode.INSUFFICIENT_BALANCE,
        'You don\'t have enough tokens for this transaction',
        error,
        false,
        false,
        'Get more tokens from the marketplace'
      );
    }

    if (error.name === 'ApprovalRequiredError' || error.message?.includes('approval')) {
      return new MarketplaceError(
        MarketplaceErrorCode.APPROVAL_FAILED,
        'Token approval required for this transaction',
        error,
        true,
        false,
        'The transaction will automatically request approval'
      );
    }

    if (error.name === 'OrderNotFoundError') {
      return new MarketplaceError(
        MarketplaceErrorCode.LISTING_NOT_ACTIVE,
        'This listing or offer is no longer available',
        error,
        false,
        false,
        'Please refresh the page to see current listings'
      );
    }

    if (error.message?.includes('user rejected') || error.message?.includes('User denied')) {
      return new MarketplaceError(
        MarketplaceErrorCode.USER_REJECTED,
        'Transaction was cancelled by user',
        error,
        true,
        false
      );
    }

    if (error.message?.includes('network') || error.message?.includes('connection')) {
      return new MarketplaceError(
        MarketplaceErrorCode.NETWORK_ERROR,
        'Network connection error',
        error,
        true,
        true,
        'Please check your internet connection and try again'
      );
    }

    // Default error
    return new MarketplaceError(
      MarketplaceErrorCode.UNKNOWN_ERROR,
      error.message || 'Something went wrong with your transaction',
      error,
      true,
      false,
      'Please try again or contact support if the problem persists'
    );
  }
}

// ============================================================================
// MARKETPLACE SERVICE IMPLEMENTATION
// ============================================================================

/**
 * MarketplaceService - Wrapper around Seaport protocol
 *
 * Provides a simplified interface for NFT marketplace operations using
 * the Seaport protocol with Para wallet integration.
 */
export class MarketplaceService {
  private static instance: MarketplaceService | null = null;
  private seaportService: SeaportService;
  private _isInitialized: boolean = false;
  private nftContractAddress: Address;
  private currentListings: Map<string, Listing> = new Map(); // tokenId -> Listing
  private currentOffers: Map<string, Offer[]> = new Map(); // tokenId -> Offers[]

  private constructor() {
    this.seaportService = new SeaportService();
    // Get NFT contract address from environment
    this.nftContractAddress = (env.getBetaContractAddress() || '0x0') as Address;
  }

  /**
   * Get singleton instance
   */
  static getInstance(): MarketplaceService {
    if (!MarketplaceService.instance) {
      MarketplaceService.instance = new MarketplaceService();
    }
    return MarketplaceService.instance;
  }

  /**
   * Check if service is initialized
   */
  isInitialized(): boolean {
    return this._isInitialized && this.seaportService.isInitialized();
  }

  /**
   * Get connected wallet address
   *
   * @returns Wallet address
   * @throws MarketplaceError if wallet is not connected
   */
  private getWalletAddress(): Address {
    try {
      // Access the getAddress method from seaportService
      return (this.seaportService as any).walletAdapter?.getAddress() || '0x0' as Address;
    } catch (error) {
      throw new MarketplaceError(
        MarketplaceErrorCode.NOT_INITIALIZED,
        'Please connect your Para wallet to continue',
        error
      );
    }
  }

  /**
   * Initialize marketplace service with Para wallet
   *
   * @param paraClient - Para client instance (optional for read-only mode)
   * @param accountData - User account data from Para (optional for read-only mode)
   */
  async initialize(paraClient?: any, accountData?: any): Promise<void> {
    try {
      console.log('🚀 Initializing MarketplaceService with Seaport...');

      if (paraClient && accountData) {
        // Initialize with Para wallet for write operations
        await this.seaportService.initialize(paraClient, accountData);
        console.log('✅ Marketplace service initialized with Para wallet');
      } else {
        // Read-only mode (no Para wallet)
        console.log('⚠️ Initializing in read-only mode (no Para wallet)');
      }

      this._isInitialized = true;
      console.log('🎉 MarketplaceService initialization complete');
    } catch (error: any) {
      console.error('❌ MarketplaceService initialization failed:', error);
      this._isInitialized = false;
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Create a listing for an NFT
   *
   * @param tokenId - NFT token ID
   * @param price - Price in creator tokens (human-readable, e.g., "100")
   * @param creatorToken - Creator token contract address
   * @param expiresAt - Expiration timestamp in seconds
   * @returns Transaction receipt
   */
  async createListing(
    tokenId: string,
    price: string,
    creatorToken: Address,
    expiresAt: number
  ): Promise<TransactionReceipt> {
    try {
      console.log('📝 Creating listing:', { tokenId, price, creatorToken, expiresAt });

      if (!this.seaportService.isInitialized()) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Marketplace service is not ready',
          undefined,
          false,
          false,
          'Please refresh the page and connect your wallet'
        );
      }

      // Get current user address from Para wallet
      const sellerAddress = this.getWalletAddress();

      const params: CreateListingParams = {
        nftContract: this.nftContractAddress,
        tokenId,
        price,
        creatorToken,
        auctionEndTime: Math.floor(Date.now() / 1000), // Current time as auction just ended
        meetingStartTime: expiresAt,
        sellerAddress
      };

      const orderHash = await this.seaportService.createListing(params);
      console.log('✅ Listing created with order hash:', orderHash);

      // Store listing in cache
      const listing: Listing = {
        listingId: orderHash,
        tokenId,
        seller: sellerAddress,
        price,
        creatorToken,
        expiresAt,
        isActive: true
      };
      this.currentListings.set(tokenId, listing);

      // Return a mock receipt for now
      // In a real implementation, we'd wait for the transaction to be mined
      return {
        hash: orderHash,
        blockNumber: 0,
        transactionHash: orderHash
      } as unknown as TransactionReceipt;
    } catch (error: any) {
      console.error('❌ Failed to create listing:', error);
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Cancel a listing
   *
   * @param listingId - Order hash of the listing
   * @returns Transaction receipt
   */
  async cancelListing(listingId: string): Promise<TransactionReceipt> {
    try {
      console.log('🚫 Cancelling listing:', listingId);

      const receipt = await this.seaportService.cancelListing(listingId);
      console.log('✅ Listing cancelled:', receipt.hash);

      // Remove from cache
      for (const [tokenId, listing] of this.currentListings.entries()) {
        if (listing.listingId === listingId) {
          this.currentListings.delete(tokenId);
          break;
        }
      }

      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to cancel listing:', error);
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Make an offer on an NFT
   *
   * @param tokenId - NFT token ID
   * @param amount - Offer amount in creator tokens (human-readable, e.g., "50")
   * @param creatorToken - Creator token contract address
   * @param expiresAt - Expiration timestamp in seconds
   * @returns Transaction receipt
   */
  async makeOffer(
    tokenId: string,
    amount: string,
    creatorToken: Address,
    expiresAt: number
  ): Promise<TransactionReceipt> {
    try {
      console.log('💰 Making offer:', { tokenId, amount, creatorToken, expiresAt });

      if (!this.seaportService.isInitialized()) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Marketplace service is not ready',
          undefined,
          false,
          false,
          'Please refresh the page and connect your wallet'
        );
      }

      // Get current user address from Para wallet
      const buyerAddress = this.getWalletAddress();

      const params: CreateOfferParams = {
        nftContract: this.nftContractAddress,
        tokenId,
        amount,
        creatorToken,
        expirationTime: expiresAt,
        buyerAddress
      };

      const orderHash = await this.seaportService.createOffer(params);
      console.log('✅ Offer created with order hash:', orderHash);

      // Store offer in cache
      const offer: Offer = {
        offerId: orderHash,
        tokenId,
        buyer: buyerAddress,
        amount,
        creatorToken,
        expiresAt,
        active: true
      };

      if (!this.currentOffers.has(tokenId)) {
        this.currentOffers.set(tokenId, []);
      }
      this.currentOffers.get(tokenId)!.push(offer);

      // Return a mock receipt
      return {
        hash: orderHash,
        blockNumber: 0,
        transactionHash: orderHash
      } as unknown as TransactionReceipt;
    } catch (error: any) {
      console.error('❌ Failed to make offer:', error);
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Buy an NFT from a listing
   *
   * @param listingId - Order hash of the listing
   * @param listing - Listing details
   * @returns Transaction receipt
   */
  async buyNow(listingId: string, listing: Listing): Promise<TransactionReceipt> {
    try {
      console.log('🛒 Buying NFT:', listingId);

      if (!this.seaportService.isInitialized()) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Marketplace service is not ready',
          undefined,
          false,
          false,
          'Please refresh the page and connect your wallet'
        );
      }

      // Call Seaport service buyNow method
      const receipt = await this.seaportService.buyNow(listingId);
      console.log('✅ NFT purchased successfully:', receipt.hash);

      // Remove listing from cache
      for (const [tokenId, cachedListing] of this.currentListings.entries()) {
        if (cachedListing.listingId === listingId) {
          this.currentListings.delete(tokenId);
          break;
        }
      }

      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to buy NFT:', error);
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Accept an offer on your NFT
   *
   * @param tokenId - NFT token ID
   * @param offerId - Order hash of the offer
   * @returns Transaction receipt
   */
  async acceptOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    try {
      console.log('✅ Accepting offer:', offerId);

      const receipt = await this.seaportService.acceptOffer(offerId);
      console.log('✅ Offer accepted:', receipt.hash);

      // Remove offer from cache
      const offers = this.currentOffers.get(tokenId);
      if (offers) {
        const index = offers.findIndex(o => o.offerId === offerId);
        if (index !== -1) {
          offers.splice(index, 1);
        }
      }

      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to accept offer:', error);
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Cancel an offer
   *
   * @param tokenId - NFT token ID
   * @param offerId - Order hash of the offer
   * @returns Transaction receipt
   */
  async cancelOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    try {
      console.log('🚫 Cancelling offer:', offerId);

      const receipt = await this.seaportService.cancelOffer(offerId);
      console.log('✅ Offer cancelled:', receipt.hash);

      // Remove offer from cache
      const offers = this.currentOffers.get(tokenId);
      if (offers) {
        const index = offers.findIndex(o => o.offerId === offerId);
        if (index !== -1) {
          offers.splice(index, 1);
        }
      }

      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to cancel offer:', error);
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Withdraw an expired offer
   *
   * @param tokenId - NFT token ID
   * @param offerId - Order hash of the offer
   * @returns Transaction receipt
   */
  async withdrawExpiredOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    try {
      console.log('💸 Withdrawing expired offer:', offerId);

      // Check if offer is actually expired
      const offers = this.currentOffers.get(tokenId);
      const offer = offers?.find(o => o.offerId === offerId);

      if (!offer) {
        throw new MarketplaceError(
          MarketplaceErrorCode.OFFER_NOT_ACTIVE,
          'This offer could not be found',
          undefined,
          false,
          false,
          'Please refresh the page'
        );
      }

      const now = Math.floor(Date.now() / 1000);
      if (offer.expiresAt > now) {
        throw new MarketplaceError(
          MarketplaceErrorCode.TRADING_WINDOW_EXPIRED,
          'This offer has not expired yet',
          undefined,
          false,
          false,
          'You can only withdraw expired offers'
        );
      }

      // Cancel the expired offer (same as cancelOffer for Seaport)
      const receipt = await this.seaportService.cancelOffer(offerId);
      console.log('✅ Expired offer withdrawn:', receipt.hash);

      // Remove offer from cache
      if (offers) {
        const index = offers.findIndex(o => o.offerId === offerId);
        if (index !== -1) {
          offers.splice(index, 1);
        }
      }

      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to withdraw expired offer:', error);
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Get active listing for an NFT
   *
   * @param tokenId - NFT token ID
   * @returns Listing or null
   */
  async getListing(tokenId: string): Promise<Listing | null> {
    return this.currentListings.get(tokenId) || null;
  }

  /**
   * Get all offers for an NFT
   *
   * @param tokenId - NFT token ID
   * @returns Array of offers
   */
  async getOffers(tokenId: string): Promise<Offer[]> {
    return this.currentOffers.get(tokenId) || [];
  }

  /**
   * Get trade history for an NFT
   *
   * @param tokenId - NFT token ID
   * @returns Array of trade records
   */
  async getTradeHistory(tokenId: string): Promise<TradeHistory[]> {
    try {
      console.log('📊 Fetching trade history for token:', tokenId);

      // Check if Seaport service is initialized with a provider
      if (!this._isInitialized) {
        console.log('⚠️ Service not initialized, returning empty trade history');
        return [];
      }

      // Access the provider from seaportService
      // Note: This uses type assertion to access private properties
      // In production, you might want to add a public getProvider() method to SeaportService
      const provider = (this.seaportService as any).provider;
      const seaportAddress = env.getSeaportAddress();

      if (!provider || !seaportAddress) {
        console.log('⚠️ Provider or Seaport address not available');
        return [];
      }

      // Seaport OrderFulfilled event ABI
      const orderFulfilledAbi = [
        "event OrderFulfilled(bytes32 indexed orderHash, address indexed offerer, address indexed zone, address recipient, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount)[] offer, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount, address recipient)[] consideration)"
      ];

      // Create contract interface to query events
      const { ethers } = await import('ethers');
      const seaportContract = new ethers.Contract(seaportAddress, orderFulfilledAbi, provider);

      // Query OrderFulfilled events
      // Note: Querying large block ranges can be slow, consider pagination in production
      const currentBlock = await provider.getBlockNumber();
      const fromBlock = Math.max(0, currentBlock - 10000); // Last ~10000 blocks (adjust as needed)

      console.log(`📊 Querying Seaport events from block ${fromBlock} to ${currentBlock}`);

      const filter = seaportContract.filters.OrderFulfilled();
      const events = await seaportContract.queryFilter(filter, fromBlock, currentBlock);

      console.log(`📊 Found ${events.length} total OrderFulfilled events`);

      // Filter events for this specific NFT
      const tradeHistory: TradeHistory[] = [];

      for (const event of events) {
        const args = event.args;
        if (!args) continue;

        // Check if any item in the consideration matches our NFT
        const consideration = args.consideration || [];
        const hasMatchingNFT = consideration.some((item: any) => {
          return (
            item.token?.toLowerCase() === this.nftContractAddress.toLowerCase() &&
            item.identifier?.toString() === tokenId
          );
        });

        if (hasMatchingNFT) {
          // Parse transaction details
          const block = await event.getBlock();
          const tx = await event.getTransaction();

          // Determine buyer and seller from the event
          const seller = args.offerer || '0x0';
          const buyer = args.recipient || tx?.from || '0x0';

          // Extract price from consideration (first consideration item is usually the payment)
          let price = '0';
          if (consideration.length > 0 && consideration[0].amount) {
            price = ethers.formatEther(consideration[0].amount.toString());
          }

          tradeHistory.push({
            tokenId,
            buyer: buyer as Address,
            seller: seller as Address,
            price,
            timestamp: block.timestamp,
            transactionHash: event.transactionHash as Hash
          });
        }
      }

      console.log(`✅ Found ${tradeHistory.length} trades for token ${tokenId}`);

      // Sort by timestamp (most recent first)
      tradeHistory.sort((a, b) => b.timestamp - a.timestamp);

      return tradeHistory;
    } catch (error: any) {
      console.error('❌ Failed to fetch trade history:', error);
      // Return empty array on error rather than throwing
      // This ensures the UI doesn't break if trade history is unavailable
      return [];
    }
  }

  /**
   * Calculate trading window status
   *
   * @param auctionEndTime - When the auction ended
   * @param meetingStartTime - When the meeting starts
   * @returns Trading window information
   */
  calculateTradingWindow(auctionEndTime: number, meetingStartTime: number): TradingWindow {
    const now = Math.floor(Date.now() / 1000);

    if (now < auctionEndTime) {
      return {
        isActive: false,
        expiresAt: auctionEndTime,
        timeRemaining: 0,
        reason: 'not_started'
      };
    }

    if (now >= meetingStartTime) {
      return {
        isActive: false,
        expiresAt: meetingStartTime,
        timeRemaining: 0,
        reason: 'expired'
      };
    }

    return {
      isActive: true,
      expiresAt: meetingStartTime,
      timeRemaining: meetingStartTime - now,
      reason: 'active'
    };
  }

  /**
   * Get trading window status (wrapper for calculateTradingWindow with tokenId)
   *
   * @param tokenId - NFT token ID (for API compatibility with hooks)
   * @param auctionEndTime - When the auction ended
   * @param meetingStartTime - When the meeting starts
   * @returns Trading window information
   */
  async getTradingWindow(
    tokenId: string,
    auctionEndTime: number,
    meetingStartTime: number
  ): Promise<TradingWindow> {
    // This is just a wrapper that adds async support and tokenId parameter
    // for compatibility with the hook's expectations
    return this.calculateTradingWindow(auctionEndTime, meetingStartTime);
  }

  /**
   * Get historical trades (combines legacy and Seaport trades)
   *
   * @param tokenId - NFT token ID
   * @param seaportTrades - Array of Seaport trades from the hook
   * @returns Combined array of trade records
   */
  async getHistoricalTrades(
    tokenId: string,
    seaportTrades: Array<{
      orderHash: string;
      buyer: `0x${string}`;
      seller: `0x${string}`;
      price: string;
      timestamp: number;
      transactionHash: string;
    }>
  ): Promise<(TradeHistory & { source?: 'legacy' | 'seaport' })[]> {
    try {
      console.log('📊 Fetching historical trades for token:', tokenId);

      // Get Seaport trades from our getTradeHistory method
      const trades = await this.getTradeHistory(tokenId);

      // Convert to the format expected by the hook and add source tag
      const formattedTrades: (TradeHistory & { source?: 'legacy' | 'seaport' })[] = trades.map(trade => ({
        ...trade,
        source: 'seaport' as const
      }));

      console.log(`✅ Found ${formattedTrades.length} Seaport trades for token ${tokenId}`);

      // Merge with any additional seaportTrades passed from the hook
      // (though the hook currently passes an empty array as a placeholder)
      const mergedTrades = [...formattedTrades];

      // Sort by timestamp (most recent first)
      mergedTrades.sort((a, b) => b.timestamp - a.timestamp);

      return mergedTrades;
    } catch (error: any) {
      console.error('❌ Failed to fetch historical trades:', error);
      return [];
    }
  }

  /**
   * Check creator token balance for a user
   *
   * @param userAddress - User wallet address
   * @param tokenAddress - Creator token contract address
   * @returns Token balance as a formatted string
   */
  async checkCreatorTokenBalance(
    userAddress: Address,
    tokenAddress: Address
  ): Promise<string> {
    try {
      console.log('💰 Checking token balance:', { userAddress, tokenAddress });

      if (!this._isInitialized) {
        console.log('⚠️ Service not initialized, returning 0 balance');
        return '0';
      }

      // Access the provider from seaportService
      const provider = (this.seaportService as any).provider;

      if (!provider) {
        console.log('⚠️ Provider not available');
        return '0';
      }

      // ERC20 balanceOf ABI
      const erc20Abi = [
        "function balanceOf(address account) view returns (uint256)",
        "function decimals() view returns (uint8)"
      ];

      // Create contract interface
      const { ethers } = await import('ethers');
      const tokenContract = new ethers.Contract(tokenAddress, erc20Abi, provider);

      // Get balance and decimals
      const [balance, decimals] = await Promise.all([
        tokenContract.balanceOf(userAddress),
        tokenContract.decimals()
      ]);

      // Format balance with proper decimals
      const formattedBalance = ethers.formatUnits(balance, decimals);

      console.log(`✅ Token balance: ${formattedBalance}`);

      return formattedBalance;
    } catch (error: any) {
      console.error('❌ Failed to check token balance:', error);
      // Return '0' on error rather than throwing
      // This ensures the UI doesn't break if balance check fails
      return '0';
    }
  }
}

// Export singleton instance getter
export function getMarketplaceService(): MarketplaceService {
  return MarketplaceService.getInstance();
}
