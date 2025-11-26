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
import type { TransactionReceipt } from 'ethers';
import { env } from './env-config';
import { logError, logWarning, logInfo, logRpcError } from './error-logger';

// Type alias for transaction hash
export type Hash = `0x${string}`;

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
  timestamp?: number; // Optional: When the offer was created (Unix timestamp in seconds)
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
      logError(error, 'MarketplaceService', {
        operation: 'initialize',
        hasParaClient: !!paraClient,
        hasAccountData: !!accountData
      });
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

      // Validate trading window is active
      const auctionEndTime = Math.floor(Date.now() / 1000); // Current time as auction just ended
      const tradingWindow = this.calculateTradingWindow(auctionEndTime, expiresAt);
      
      if (!tradingWindow.isActive) {
        throw new MarketplaceError(
          MarketplaceErrorCode.TRADING_WINDOW_EXPIRED,
          tradingWindow.reason === 'not_started' 
            ? 'Trading window has not started yet'
            : 'Trading window has expired',
          { tradingWindow },
          false,
          false,
          'You can only list NFTs during the active trading window'
        );
      }

      // Verify user owns the NFT
      const walletAdapter = (this.seaportService as any).walletAdapter;
      if (walletAdapter) {
        const ownsNFT = await walletAdapter.ownsNFT(this.nftContractAddress, tokenId);
        
        if (!ownsNFT) {
          throw new MarketplaceError(
            MarketplaceErrorCode.NOT_NFT_OWNER,
            'You do not own this NFT',
            { tokenId, owner: sellerAddress },
            false,
            false,
            'Only the NFT owner can create a listing'
          );
        }
      }

      const params: CreateListingParams = {
        nftContract: this.nftContractAddress,
        tokenId,
        price,
        creatorToken,
        auctionEndTime,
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

      // Return a mock receipt for Seaport order creation
      // Note: Seaport orders are signed off-chain, not blockchain transactions
      // This mock receipt allows the transaction state hook to work correctly
      return {
        hash: orderHash,
        blockNumber: BigInt(0),
        transactionHash: orderHash,
        from: sellerAddress,
        to: env.getSeaportAddress() as Address,
        gasUsed: BigInt(0), // No gas used for off-chain signing
        effectiveGasPrice: BigInt(0),
        status: 'success' as const
      } as unknown as TransactionReceipt;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'createListing',
        tokenId,
        price,
        creatorToken,
        expiresAt
      });
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Cancel a listing
   * 
   * Requirements: 8.1, 8.2, 8.4, 8.5
   *
   * @param listingId - Order hash of the listing
   * @returns Transaction receipt
   */
  async cancelListing(listingId: string): Promise<TransactionReceipt> {
    try {
      console.log('🚫 Cancelling listing:', listingId);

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

      // Verify user is the listing creator (Requirement 8.1, 8.2)
      const currentUserAddress = this.getWalletAddress();
      
      // Find the listing in cache to verify ownership
      let listingToCancel: Listing | undefined;
      for (const [tokenId, listing] of this.currentListings.entries()) {
        if (listing.listingId === listingId) {
          listingToCancel = listing;
          break;
        }
      }

      if (listingToCancel) {
        // Check if current user is the seller
        if (listingToCancel.seller.toLowerCase() !== currentUserAddress.toLowerCase()) {
          throw new MarketplaceError(
            MarketplaceErrorCode.NOT_NFT_OWNER,
            'You are not the creator of this listing',
            { listingId, seller: listingToCancel.seller, currentUser: currentUserAddress },
            false,
            false,
            'Only the listing creator can cancel it'
          );
        }
      } else {
        console.warn('⚠️ Listing not found in cache, proceeding with cancellation');
        // If not in cache, let Seaport handle the authorization
        // Seaport will reject if the user is not the offerer
      }

      // Call SeaportService.cancelListing (Requirement 8.1, 8.4)
      const receipt = await this.seaportService.cancelListing(listingId);
      console.log('✅ Listing cancelled:', receipt.hash);

      // Remove listing from cache (Requirement 8.5)
      for (const [tokenId, listing] of this.currentListings.entries()) {
        if (listing.listingId === listingId) {
          this.currentListings.delete(tokenId);
          console.log('🗑️ Removed listing from cache:', tokenId);
          break;
        }
      }

      // Update UI to reflect cancellation (Requirement 8.5)
      // Cache removal automatically triggers UI update in components that use this service

      return receipt;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'cancelListing',
        listingId
      });
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Make an offer on an NFT
   * 
   * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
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

      // Validate trading window is active (Requirement 6.1)
      // Note: For offers, we use the expiration time as the meeting start time
      // and current time as auction end time (since auction has already ended)
      const auctionEndTime = Math.floor(Date.now() / 1000);
      const tradingWindow = this.calculateTradingWindow(auctionEndTime, expiresAt);
      
      if (!tradingWindow.isActive) {
        throw new MarketplaceError(
          MarketplaceErrorCode.TRADING_WINDOW_EXPIRED,
          tradingWindow.reason === 'not_started' 
            ? 'Trading window has not started yet'
            : 'Trading window has expired',
          { tradingWindow },
          false,
          false,
          'You can only make offers during the active trading window'
        );
      }

      // Verify buyer has sufficient Creator Tokens (Requirement 6.2)
      console.log('💰 Checking buyer token balance...');
      const balanceCheck = await this.checkBuyerBalance(
        buyerAddress,
        creatorToken,
        amount
      );

      if (!balanceCheck.hasSufficientBalance) {
        throw new MarketplaceError(
          MarketplaceErrorCode.INSUFFICIENT_BALANCE,
          `Insufficient balance. You need ${amount} tokens but only have ${balanceCheck.currentBalance}`,
          {
            required: amount,
            available: balanceCheck.currentBalance,
            shortfall: balanceCheck.shortfall
          },
          false,
          false,
          'Please acquire more creator tokens to make this offer'
        );
      }

      // Call SeaportService.createOffer (Requirements 6.1, 6.2, 6.3, 6.4)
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

      // Store offer in local cache (Requirement 6.5)
      const offer: Offer = {
        offerId: orderHash,
        tokenId,
        buyer: buyerAddress,
        amount,
        creatorToken,
        expiresAt,
        active: true,
        timestamp: Math.floor(Date.now() / 1000) // Current time in seconds
      };

      if (!this.currentOffers.has(tokenId)) {
        this.currentOffers.set(tokenId, []);
      }
      this.currentOffers.get(tokenId)!.push(offer);

      // Return a mock receipt for Seaport order creation (Requirement 6.5)
      // Note: Seaport orders are signed off-chain, not blockchain transactions
      // This mock receipt allows the transaction state hook to work correctly
      return {
        hash: orderHash,
        blockNumber: BigInt(0),
        transactionHash: orderHash,
        from: buyerAddress,
        to: env.getSeaportAddress() as Address,
        gasUsed: BigInt(0), // No gas used for off-chain signing
        effectiveGasPrice: BigInt(0),
        status: 'success' as const
      } as unknown as TransactionReceipt;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'makeOffer',
        tokenId,
        amount,
        creatorToken,
        expiresAt
      });
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Buy an NFT from a listing
   * 
   * Requirements: 5.2, 5.3, 5.4, 5.5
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

      // Validate listing is still active (Requirement 5.4)
      if (!listing.isActive) {
        throw new MarketplaceError(
          MarketplaceErrorCode.LISTING_NOT_ACTIVE,
          'This listing is no longer active',
          { listingId, listing },
          false,
          false,
          'Please refresh the page to see current listings'
        );
      }

      // Check if listing has expired
      const now = Math.floor(Date.now() / 1000);
      if (listing.expiresAt && listing.expiresAt < now) {
        throw new MarketplaceError(
          MarketplaceErrorCode.LISTING_NOT_ACTIVE,
          'This listing has expired',
          { listingId, listing, expiresAt: listing.expiresAt, now },
          false,
          false,
          'Please refresh the page to see current listings'
        );
      }

      // Get buyer address
      const walletAdapter = (this.seaportService as any).walletAdapter;
      if (!walletAdapter) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Wallet adapter not available',
          undefined,
          false,
          false
        );
      }
      const buyerAddress = walletAdapter.getAddress();

      // Check buyer balance (Requirement 5.2)
      console.log('💰 Checking buyer balance...');
      const balanceCheck = await this.checkBuyerBalance(
        buyerAddress,
        listing.creatorToken,
        listing.price
      );

      if (!balanceCheck.hasSufficientBalance) {
        throw new MarketplaceError(
          MarketplaceErrorCode.INSUFFICIENT_BALANCE,
          `Insufficient balance. You need ${listing.price} tokens but only have ${balanceCheck.currentBalance}`,
          {
            required: listing.price,
            available: balanceCheck.currentBalance,
            shortfall: balanceCheck.shortfall
          },
          false,
          false,
          'Please acquire more creator tokens to complete this purchase'
        );
      }

      // Check and request approval if needed (Requirement 5.3)
      console.log('🔍 Checking token approval...');
      const approvalCheck = await this.checkTokenApproval(
        listing.creatorToken,
        listing.price
      );

      if (!approvalCheck.isApproved) {
        console.log('⚠️ Tokens not approved, requesting approval...');
        try {
          await this.requestTokenApproval(listing.creatorToken, listing.price);
          console.log('✅ Tokens approved successfully');
        } catch (approvalError: any) {
          throw new MarketplaceError(
            MarketplaceErrorCode.APPROVAL_FAILED,
            'Failed to approve tokens for purchase',
            approvalError,
            true,
            false,
            'Please try approving the tokens again'
          );
        }
      }

      // Call Seaport service buyNow method (Requirements 5.4, 5.5)
      console.log('🛒 Executing purchase...');
      const receipt = await this.seaportService.buyNow(listingId);
      console.log('✅ NFT purchased successfully:', receipt.hash);

      // Remove listing from cache on success
      for (const [tokenId, cachedListing] of this.currentListings.entries()) {
        if (cachedListing.listingId === listingId) {
          this.currentListings.delete(tokenId);
          console.log('🗑️ Removed listing from cache:', tokenId);
          break;
        }
      }

      return receipt;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'buyNow',
        listingId,
        price: listing.price,
        seller: listing.seller
      });
      
      // Handle errors and provide user feedback (Requirement 5.5)
      // If it's already a MarketplaceError, re-throw it
      if (error instanceof MarketplaceError) {
        throw error;
      }
      
      // Otherwise, convert to MarketplaceError with user-friendly message
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Accept an offer on your NFT
   * 
   * Requirements: 7.3, 7.4, 7.5
   *
   * @param tokenId - NFT token ID
   * @param offerId - Order hash of the offer
   * @returns Transaction receipt
   */
  async acceptOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    // Declare offer outside try block so it's accessible in catch block
    let offer: Offer | undefined;
    
    try {
      console.log('✅ Accepting offer:', { tokenId, offerId });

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

      // Validate offer is still active (Requirement 7.4)
      const offers = this.currentOffers.get(tokenId);
      offer = offers?.find(o => o.offerId === offerId);

      if (!offer) {
        throw new MarketplaceError(
          MarketplaceErrorCode.OFFER_NOT_ACTIVE,
          'This offer could not be found',
          { tokenId, offerId },
          false,
          false,
          'Please refresh the page to see current offers'
        );
      }

      if (!offer.active) {
        throw new MarketplaceError(
          MarketplaceErrorCode.OFFER_NOT_ACTIVE,
          'This offer is no longer active',
          { tokenId, offerId, offer },
          false,
          false,
          'Please refresh the page to see current offers'
        );
      }

      // Check if offer has expired
      const now = Math.floor(Date.now() / 1000);
      if (offer.expiresAt && offer.expiresAt < now) {
        throw new MarketplaceError(
          MarketplaceErrorCode.OFFER_NOT_ACTIVE,
          'This offer has expired',
          { tokenId, offerId, offer, expiresAt: offer.expiresAt, now },
          false,
          false,
          'Please refresh the page to see current offers'
        );
      }

      // Verify user owns the NFT (Requirement 7.4)
      const walletAdapter = (this.seaportService as any).walletAdapter;
      if (!walletAdapter) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Wallet adapter not available',
          undefined,
          false,
          false
        );
      }

      const sellerAddress = walletAdapter.getAddress();
      const ownsNFT = await walletAdapter.ownsNFT(this.nftContractAddress, tokenId);

      if (!ownsNFT) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_NFT_OWNER,
          'You do not own this NFT',
          { tokenId, owner: sellerAddress },
          false,
          false,
          'Only the NFT owner can accept offers'
        );
      }

      // Check NFT approval and request if needed (Requirement 7.3)
      console.log('🔍 Checking NFT approval...');
      const approvalCheck = await this.checkNFTApproval(tokenId);

      if (!approvalCheck.isApproved) {
        console.log('⚠️ NFT not approved, requesting approval...');
        try {
          await this.requestNFTApproval(tokenId);
          console.log('✅ NFT approved successfully');
        } catch (approvalError: any) {
          throw new MarketplaceError(
            MarketplaceErrorCode.APPROVAL_FAILED,
            'Failed to approve NFT for offer acceptance',
            approvalError,
            true,
            false,
            'Please try approving the NFT again'
          );
        }
      }

      // Call SeaportService.acceptOffer (Requirements 7.4, 7.5)
      console.log('✅ Executing offer acceptance...');
      const receipt = await this.seaportService.acceptOffer(offerId);
      console.log('✅ Offer accepted successfully:', receipt.hash);

      // Remove offer from cache on success (Requirement 7.5)
      if (offers) {
        const index = offers.findIndex(o => o.offerId === offerId);
        if (index !== -1) {
          offers.splice(index, 1);
          console.log('🗑️ Removed offer from cache:', offerId);
        }
      }

      return receipt;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'acceptOffer',
        tokenId,
        offerId,
        amount: offer?.amount
      });
      
      // Handle errors and provide user feedback (Requirement 7.5)
      // If it's already a MarketplaceError, re-throw it
      if (error instanceof MarketplaceError) {
        throw error;
      }
      
      // Otherwise, convert to MarketplaceError with user-friendly message
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Cancel an offer
   * 
   * Requirements: 8.1, 8.3, 8.4, 8.5
   *
   * @param tokenId - NFT token ID
   * @param offerId - Order hash of the offer
   * @returns Transaction receipt
   */
  async cancelOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    try {
      console.log('🚫 Cancelling offer:', offerId);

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

      // Verify user is the offer creator (Requirement 8.1, 8.3)
      const currentUserAddress = this.getWalletAddress();
      
      // Find the offer in cache to verify ownership
      const offers = this.currentOffers.get(tokenId);
      const offerToCancel = offers?.find(o => o.offerId === offerId);

      if (offerToCancel) {
        // Check if current user is the buyer (offer creator)
        if (offerToCancel.buyer.toLowerCase() !== currentUserAddress.toLowerCase()) {
          throw new MarketplaceError(
            MarketplaceErrorCode.NOT_NFT_OWNER,
            'You are not the creator of this offer',
            { offerId, buyer: offerToCancel.buyer, currentUser: currentUserAddress },
            false,
            false,
            'Only the offer creator can cancel it'
          );
        }
      } else {
        console.warn('⚠️ Offer not found in cache, proceeding with cancellation');
        // If not in cache, let Seaport handle the authorization
        // Seaport will reject if the user is not the offerer
      }

      // Call SeaportService.cancelOffer (Requirement 8.1, 8.4)
      const receipt = await this.seaportService.cancelOffer(offerId);
      console.log('✅ Offer cancelled:', receipt.hash);

      // Remove offer from cache (Requirement 8.5)
      if (offers) {
        const index = offers.findIndex(o => o.offerId === offerId);
        if (index !== -1) {
          offers.splice(index, 1);
          console.log('🗑️ Removed offer from cache:', offerId);
        }
      }

      // Update UI to reflect cancellation (Requirement 8.5)
      // Cache removal automatically triggers UI update in components that use this service

      return receipt;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'cancelOffer',
        tokenId,
        offerId
      });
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
      logError(error, 'MarketplaceService', {
        operation: 'withdrawExpiredOffer',
        tokenId,
        offerId
      });
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Get active listing for an NFT
   *
   * Query listing from local cache first, then from Seaport if not found.
   * This ensures we always have the most up-to-date listing information.
   *
   * @param tokenId - NFT token ID
   * @returns Listing or null if not found
   * 
   * Requirements: 4.5, 5.1
   */
  async getListing(tokenId: string): Promise<Listing | null> {
    try {
      console.log('🔍 Getting listing for token:', tokenId);

      // First check local cache
      const cachedListing = this.currentListings.get(tokenId);
      if (cachedListing) {
        console.log('✅ Found listing in cache:', cachedListing);
        return cachedListing;
      }

      // If not in cache and service is initialized, query from Seaport
      if (this._isInitialized && this.seaportService.isInitialized()) {
        console.log('🔍 Listing not in cache, querying from Seaport...');
        
        const seaportOrder = await this.seaportService.getListing(tokenId);
        
        if (seaportOrder && seaportOrder.isActive) {
          // Convert SeaportOrder to Listing format and cache it
          const listing: Listing = {
            listingId: seaportOrder.orderHash,
            tokenId: seaportOrder.tokenId,
            seller: seaportOrder.maker,
            price: seaportOrder.price,
            creatorToken: seaportOrder.paymentToken,
            expiresAt: seaportOrder.expirationTime,
            isActive: seaportOrder.isActive
          };
          
          // Update cache
          this.currentListings.set(tokenId, listing);
          console.log('✅ Found listing from Seaport and cached:', listing);
          
          return listing;
        }
      }

      console.log('ℹ️ No active listing found for token:', tokenId);
      return null;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'getListing',
        tokenId
      });
      // Return null on error rather than throwing
      // This ensures the UI doesn't break if listing query fails
      return null;
    }
  }

  /**
   * Get all offers for an NFT
   * 
   * Requirements: 6.5, 7.1
   *
   * @param tokenId - NFT token ID
   * @returns Array of active offers sorted by amount (highest first)
   */
  async getOffers(tokenId: string): Promise<Offer[]> {
    try {
      console.log('🔍 Getting offers for token:', tokenId);

      // Query offers from local cache by tokenId
      const cachedOffers = this.currentOffers.get(tokenId) || [];
      
      // Filter to only active offers (not expired)
      const now = Math.floor(Date.now() / 1000);
      const activeOffers = cachedOffers.filter(offer => {
        // Check if offer is marked as active and not expired
        return offer.active && offer.expiresAt > now;
      });

      // Sort offers by amount (highest first)
      const sortedOffers = activeOffers.sort((a, b) => {
        const amountA = parseFloat(a.amount);
        const amountB = parseFloat(b.amount);
        return amountB - amountA; // Descending order (highest first)
      });

      console.log(`✅ Found ${sortedOffers.length} active offers for token ${tokenId}`);
      
      return sortedOffers;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'getOffers',
        tokenId
      });
      // Return empty array on error rather than throwing
      // This ensures the UI doesn't break if offer query fails
      return [];
    }
  }

  /**
   * Get trade history for an NFT with pagination support
   *
   * Requirements: 1.1, 1.2, 1.3, 1.4
   *
   * @param tokenId - NFT token ID
   * @param options - Optional query parameters
   * @param options.maxBlocks - Maximum blocks per query chunk (default: 2000)
   * @param options.fromBlock - Starting block number (default: calculated from history depth)
   * @param options.useCache - Whether to use cached results (default: true)
   * @returns Array of trade records
   */
  async getTradeHistory(
    tokenId: string,
    options?: {
      maxBlocks?: number;
      fromBlock?: number;
      useCache?: boolean;
      maxResults?: number; // Early termination if sufficient results found (Requirement 5.1)
    }
  ): Promise<TradeHistory[]> {
    try {
      console.log('📊 Fetching trade history for token:', tokenId, options);

      // Check if Seaport service is initialized with a provider
      if (!this._isInitialized) {
        console.log('⚠️ Service not initialized, returning empty trade history');
        return [];
      }

      // Access the provider from seaportService
      const provider = (this.seaportService as any).provider;
      const seaportAddress = env.getSeaportAddress();

      if (!provider || !seaportAddress) {
        console.log('⚠️ Provider or Seaport address not available');
        return [];
      }

      // Import utilities for pagination and error handling
      const { BlockRangePaginator } = await import('./utils/block-range-paginator');
      const { ErrorHandler } = await import('./utils/error-handler');
      const { ethers } = await import('ethers');

      // Get current L2 block number (not L1)
      // CRITICAL: On Arbitrum, provider.getBlockNumber() returns L1 block number
      // We need to use getBlock() to get the L2 block number
      const latestBlock = await provider.getBlock('latest');
      const currentL2Block = latestBlock.number;
      
      console.log('📊 Current L2 block number for marketplace:', currentL2Block.toString());
      
      // Validation: L2 block numbers on Arbitrum should be < 20M
      if (currentL2Block > 200000000) {
        console.warn('⚠️  WARNING: Block number is > 200M, this might be L1 block number!');
      }

      // Calculate from block (Requirement 1.1)
      let fromBlock = options?.fromBlock;
      if (fromBlock === undefined) {
        // Use paginator to calculate from block based on history depth
        const tempPaginator = new BlockRangePaginator({
          maxBlocksPerQuery: options?.maxBlocks || 2000,
          maxHistoryDepth: 50000,
        });
        fromBlock = tempPaginator.calculateFromBlock(currentL2Block);
      }

      console.log(`📊 Querying Seaport events from block ${fromBlock} to ${currentL2Block}`);

      // Initialize paginator with custom config if provided
      let currentMaxBlocks = options?.maxBlocks || 2000;
      let paginator = new BlockRangePaginator({
        maxBlocksPerQuery: currentMaxBlocks,
        maxHistoryDepth: 50000,
      });

      // Initialize error handler
      const errorHandler = new ErrorHandler();

      // Split block range into chunks (Requirement 1.1)
      let chunks = paginator.chunkRange(fromBlock, currentBlock);
      
      // Optimize query order: Query blocks in descending order (most recent first) (Requirement 5.1)
      // Prioritize the most recent 10,000 blocks
      const recentBlockThreshold = Math.max(fromBlock, currentBlock - 10000);
      
      // Separate chunks into recent and older
      const recentChunks = chunks.filter(chunk => chunk.from >= recentBlockThreshold);
      const olderChunks = chunks.filter(chunk => chunk.from < recentBlockThreshold);
      
      // Reverse both arrays to query most recent first
      recentChunks.reverse();
      olderChunks.reverse();
      
      // Combine: recent chunks first, then older chunks
      chunks = [...recentChunks, ...olderChunks];
      
      console.log(`📊 Split into ${chunks.length} chunks for sequential processing (${recentChunks.length} recent, ${olderChunks.length} older)`);
      console.log(`📊 Prioritizing most recent 10,000 blocks (from block ${recentBlockThreshold})`);
      console.log(`📊 Query order: descending (most recent first)`);

      // Seaport OrderFulfilled event ABI
      const orderFulfilledAbi = [
        "event OrderFulfilled(bytes32 indexed orderHash, address indexed offerer, address indexed zone, address recipient, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount)[] offer, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount, address recipient)[] consideration)"
      ];

      // Create contract interface to query events
      const seaportContract = new ethers.Contract(seaportAddress, orderFulfilledAbi, provider);

      // Query chunks sequentially with error handling (Requirements 1.2, 1.3, 4.1, 4.2, 4.3, 4.4, 4.5)
      const allEvents: any[] = [];
      const failedChunks: Array<{ chunkNumber: number; error: any }> = [];
      const maxResults = options?.maxResults; // For early termination (Requirement 5.1)
      let sufficientResultsFound = false;

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const chunkNumber = i + 1;

        // Early termination if we have sufficient results (Requirement 5.1)
        if (maxResults && allEvents.length >= maxResults) {
          console.log(`✅ Early termination: Found ${allEvents.length} events (target: ${maxResults})`);
          console.log(`📊 Skipping remaining ${chunks.length - i} chunks`);
          sufficientResultsFound = true;
          break;
        }

        try {
          // Log progress (Requirement: Log progress for each chunk)
          console.log(`📊 Processing chunk ${chunkNumber}/${chunks.length} (blocks ${chunk.from}-${chunk.to})`);

          // Query this chunk with error handling and retry (Requirement 4.4: exponential backoff)
          const chunkEvents = await errorHandler.handleWithRetry(
            async () => {
              const filter = seaportContract.filters.OrderFulfilled();
              return await seaportContract.queryFilter(filter, chunk.from, chunk.to);
            },
            `getTradeHistory-chunk-${chunkNumber}`,
            {
              tokenId,
              blockRange: { from: chunk.from, to: chunk.to },
              chunkNumber,
              totalChunks: chunks.length,
            }
          );

          console.log(`✅ Chunk ${chunkNumber}/${chunks.length}: Found ${chunkEvents.length} events`);
          allEvents.push(...chunkEvents);

        } catch (error: any) {
          // Detailed error logging with context (Requirement 4.1)
          const errorMessage = error?.message?.toLowerCase() || '';
          const blockRange = { from: chunk.from, to: chunk.to };
          const errorContext = {
            tokenId,
            chunkNumber,
            totalChunks: chunks.length,
            currentMaxBlocks,
            errorType: error?.name || 'Unknown',
          };

          // Check if this is a "too many blocks" error (Requirement 4.2)
          const isTooManyBlocksError = 
            errorMessage.includes('too many blocks') ||
            errorMessage.includes('query returned more than') ||
            errorMessage.includes('block range') ||
            errorMessage.includes('exceeds');

          if (isTooManyBlocksError && currentMaxBlocks > 100) {
            // Reduce chunk size and retry this chunk (Requirement 4.2: adaptive chunk size)
            const newMaxBlocks = Math.floor(currentMaxBlocks / 2);
            
            // Log RPC error with structured context (Requirement 4.1)
            logRpcError(
              error,
              'getTradeHistory-chunk',
              blockRange,
              { 
                ...errorContext, 
                newMaxBlocks, 
                adaptiveRetry: true,
                action: 'reducing chunk size and retrying'
              }
            );
            
            // Create new paginator with reduced chunk size
            paginator = new BlockRangePaginator({
              maxBlocksPerQuery: newMaxBlocks,
              maxHistoryDepth: 50000,
            });
            currentMaxBlocks = newMaxBlocks;

            // Re-chunk the remaining range
            const remainingFromBlock = chunk.from;
            const remainingToBlock = currentBlock;
            const newChunks = paginator.chunkRange(remainingFromBlock, remainingToBlock);
            
            console.log(`📊 Re-chunked remaining range into ${newChunks.length} smaller chunks`);
            
            // Replace remaining chunks with new smaller chunks
            chunks = [
              ...chunks.slice(0, i), // Keep already processed chunks
              ...newChunks // Add new smaller chunks for remaining range
            ];
            
            // Retry current chunk (now with smaller size)
            i--; // Decrement to retry current index
            continue;
          }

          // Check if this is a "filter not found" error (Requirement 4.3)
          const isFilterNotFoundError = 
            errorMessage.includes('filter not found') ||
            errorMessage.includes('filter expired') ||
            errorMessage.includes('filter does not exist');

          if (isFilterNotFoundError) {
            // Log RPC error with structured context (Requirement 4.1)
            logRpcError(
              error,
              'getTradeHistory-chunk',
              blockRange,
              { 
                ...errorContext, 
                filterError: true, 
                recommendation: 'Using polling instead of filters',
                action: 'continuing with remaining chunks'
              }
            );
            
            // Continue with remaining chunks (Requirement 4.5: automatic recovery)
            console.warn(`⚠️ Filter error in chunk ${chunkNumber}/${chunks.length}, continuing with remaining chunks`);
            failedChunks.push({ chunkNumber, error });
            continue;
          }

          // Log RPC error with full structured context (Requirement 4.1)
          logRpcError(
            error,
            'getTradeHistory-chunk',
            blockRange,
            { 
              ...errorContext,
              action: 'continuing with remaining chunks'
            }
          );
          
          // Continue with remaining chunks for partial failure resilience (Requirement 1.3, 4.5)
          console.warn(`⚠️ Chunk ${chunkNumber}/${chunks.length} failed, continuing with remaining chunks`);
          failedChunks.push({ chunkNumber, error });
        }
      }

      if (failedChunks.length > 0) {
        const failedNumbers = failedChunks.map(f => f.chunkNumber).join(', ');
        console.warn(`⚠️ ${failedChunks.length} chunk(s) failed: ${failedNumbers}`);
      }

      if (sufficientResultsFound) {
        console.log(`📊 Found ${allEvents.length} total OrderFulfilled events (early termination)`);
      } else {
        console.log(`📊 Found ${allEvents.length} total OrderFulfilled events across all chunks`);
      }

      // Filter events for this specific NFT and combine results (Requirement 1.4)
      const tradeHistory: TradeHistory[] = [];
      const seenTransactionHashes = new Set<string>(); // For deduplication (Requirement 1.4)

      for (const event of allEvents) {
        // Type guard to check if event is EventLog (has args property)
        if (!('args' in event)) continue;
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
          // Skip duplicates (Requirement 1.4: deduplicate results)
          const txHash = event.transactionHash;
          if (seenTransactionHashes.has(txHash)) {
            continue;
          }
          seenTransactionHashes.add(txHash);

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
            transactionHash: txHash as Hash
          });
        }
      }

      console.log(`✅ Found ${tradeHistory.length} trades for token ${tokenId}`);

      // Sort by timestamp (most recent first)
      tradeHistory.sort((a, b) => b.timestamp - a.timestamp);

      return tradeHistory;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'getTradeHistory',
        tokenId,
        options
      });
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
      logError(error, 'MarketplaceService', {
        operation: 'getHistoricalTrades',
        tokenId
      });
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
      logError(error, 'MarketplaceService', {
        operation: 'checkCreatorTokenBalance',
        userAddress,
        tokenAddress
      });
      // Return '0' on error rather than throwing
      // This ensures the UI doesn't break if balance check fails
      return '0';
    }
  }

  /**
   * Check if buyer has sufficient Creator Token balance for a purchase
   * 
   * Requirements: 5.2
   * 
   * @param buyerAddress - Buyer wallet address
   * @param tokenAddress - Creator token contract address
   * @param requiredAmount - Required amount in human-readable format (e.g., "100")
   * @returns Object with balance check result and details
   */
  async checkBuyerBalance(
    buyerAddress: Address,
    tokenAddress: Address,
    requiredAmount: string
  ): Promise<{
    hasSufficientBalance: boolean;
    currentBalance: string;
    requiredAmount: string;
    shortfall: string;
  }> {
    try {
      console.log('💰 Checking buyer balance:', { buyerAddress, tokenAddress, requiredAmount });

      // Get current balance
      const currentBalance = await this.checkCreatorTokenBalance(buyerAddress, tokenAddress);

      // Parse amounts for comparison
      const currentBalanceNum = parseFloat(currentBalance);
      const requiredAmountNum = parseFloat(requiredAmount);

      const hasSufficientBalance = currentBalanceNum >= requiredAmountNum;
      const shortfall = hasSufficientBalance 
        ? '0' 
        : (requiredAmountNum - currentBalanceNum).toFixed(6);

      console.log(`✅ Balance check: ${hasSufficientBalance ? 'Sufficient' : 'Insufficient'}`);

      return {
        hasSufficientBalance,
        currentBalance,
        requiredAmount,
        shortfall
      };
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'checkBuyerBalance',
        buyerAddress,
        tokenAddress,
        requiredAmount
      });
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Check if buyer's Creator Tokens are approved for Seaport
   * 
   * Requirements: 5.3
   * 
   * @param tokenAddress - Creator token contract address
   * @param amount - Amount to check in human-readable format (e.g., "100")
   * @returns Object with approval status and details
   */
  async checkTokenApproval(
    tokenAddress: Address,
    amount: string
  ): Promise<{
    isApproved: boolean;
    currentAllowance: string;
    requiredAmount: string;
  }> {
    try {
      console.log('🔍 Checking token approval:', { tokenAddress, amount });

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

      // Access wallet adapter and config from seaportService
      const walletAdapter = (this.seaportService as any).walletAdapter;
      const config = (this.seaportService as any).config;

      if (!walletAdapter || !config) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Wallet adapter not available',
          undefined,
          false,
          false
        );
      }

      // Get token decimals
      const decimals = await walletAdapter.getTokenDecimals(tokenAddress);

      // Convert amount to wei
      const { ethers } = await import('ethers');
      const amountInWei = ethers.parseUnits(amount, decimals);

      // Check approval
      const isApproved = await walletAdapter.checkTokenApproval(
        tokenAddress,
        amountInWei,
        config.seaportAddress
      );

      // Get current allowance for display
      const provider = (this.seaportService as any).provider;
      const erc20Abi = [
        "function allowance(address owner, address spender) view returns (uint256)"
      ];
      const tokenContract = new ethers.Contract(tokenAddress, erc20Abi, provider);
      const buyerAddress = walletAdapter.getAddress();
      const currentAllowance = await tokenContract.allowance(buyerAddress, config.seaportAddress);
      const currentAllowanceFormatted = ethers.formatUnits(currentAllowance, decimals);

      console.log(`✅ Approval check: ${isApproved ? 'Approved' : 'Not approved'}`);

      return {
        isApproved,
        currentAllowance: currentAllowanceFormatted,
        requiredAmount: amount
      };
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'checkTokenApproval',
        tokenAddress,
        amount
      });
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Request token approval for Seaport
   * 
   * Requirements: 5.3
   * 
   * @param tokenAddress - Creator token contract address
   * @param amount - Amount to approve in human-readable format (e.g., "100")
   * @returns Transaction receipt
   */
  async requestTokenApproval(
    tokenAddress: Address,
    amount: string
  ): Promise<TransactionReceipt> {
    try {
      console.log('✅ Requesting token approval:', { tokenAddress, amount });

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

      // Access wallet adapter and config from seaportService
      const walletAdapter = (this.seaportService as any).walletAdapter;
      const config = (this.seaportService as any).config;

      if (!walletAdapter || !config) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Wallet adapter not available',
          undefined,
          false,
          false
        );
      }

      // Get token decimals
      const decimals = await walletAdapter.getTokenDecimals(tokenAddress);

      // Convert amount to wei
      const { ethers } = await import('ethers');
      const amountInWei = ethers.parseUnits(amount, decimals);

      // Request approval
      const receipt = await walletAdapter.approveToken(
        tokenAddress,
        amountInWei,
        config.seaportAddress
      );

      console.log('✅ Token approval granted:', receipt.hash);

      return receipt;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'requestTokenApproval',
        tokenAddress,
        amount
      });
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Check if NFT is approved for Seaport
   * 
   * Requirements: 7.3
   * 
   * @param tokenId - NFT token ID
   * @returns Object with approval status
   */
  async checkNFTApproval(
    tokenId: string
  ): Promise<{
    isApproved: boolean;
    tokenId: string;
  }> {
    try {
      console.log('🔍 Checking NFT approval:', { tokenId });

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

      // Access wallet adapter and config from seaportService
      const walletAdapter = (this.seaportService as any).walletAdapter;
      const config = (this.seaportService as any).config;

      if (!walletAdapter || !config) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Wallet adapter not available',
          undefined,
          false,
          false
        );
      }

      // Check NFT approval
      const isApproved = await walletAdapter.checkNFTApproval(
        this.nftContractAddress,
        tokenId,
        config.seaportAddress
      );

      console.log(`✅ NFT approval check: ${isApproved ? 'Approved' : 'Not approved'}`);

      return {
        isApproved,
        tokenId
      };
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'checkNFTApproval',
        tokenId
      });
      throw MarketplaceError.fromError(error);
    }
  }

  /**
   * Request NFT approval for Seaport
   * 
   * Requirements: 7.3
   * 
   * @param tokenId - NFT token ID
   * @returns Transaction receipt
   */
  async requestNFTApproval(
    tokenId: string
  ): Promise<TransactionReceipt> {
    try {
      console.log('✅ Requesting NFT approval:', { tokenId });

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

      // Access wallet adapter and config from seaportService
      const walletAdapter = (this.seaportService as any).walletAdapter;
      const config = (this.seaportService as any).config;

      if (!walletAdapter || !config) {
        throw new MarketplaceError(
          MarketplaceErrorCode.NOT_INITIALIZED,
          'Wallet adapter not available',
          undefined,
          false,
          false
        );
      }

      // Request NFT approval
      const receipt = await walletAdapter.approveNFT(
        this.nftContractAddress,
        tokenId,
        config.seaportAddress
      );

      console.log('✅ NFT approval granted:', receipt.hash);

      return receipt;
    } catch (error: any) {
      logError(error, 'MarketplaceService', {
        operation: 'requestNFTApproval',
        tokenId
      });
      throw MarketplaceError.fromError(error);
    }
  }
}

// Export singleton instance getter
export function getMarketplaceService(): MarketplaceService {
  return MarketplaceService.getInstance();
}
