/**
 * Seaport Service Layer
 * 
 * Abstraction layer for all Seaport protocol interactions.
 * Manages order creation, fulfillment, cancellation, and event listening.
 */

import { OpenSeaSDK, Chain, OrderSide } from 'opensea-js';
import { ethers } from 'ethers';
import type { TransactionReceipt } from 'ethers';
import { ParaSeaportAdapter, type Address } from './seaport-para-adapter';
import { getSeaportConfig, type SeaportConfig } from './seaport-config';
import {
  WalletNotConnectedError,
  InsufficientBalanceError,
  TradingWindowExpiredError,
  InvalidOrderParametersError,
  TransactionFailedError,
  ApprovalRequiredError,
  OrderNotFoundError,
  OrderExpiredError,
  NotNFTOwnerError,
  UnauthorizedError,
  InitializationError,
  handleSeaportOperation as handleSeaportOperationWithRetry,
  type OrderHash as ErrorOrderHash,
} from './seaport-errors';
import { logError, logWarning, logInfo } from './error-logger';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export type OrderHash = string;
export type OrderStatus = 'active' | 'fulfilled' | 'cancelled' | 'expired' | 'invalid';

export interface CreateListingParams {
  nftContract: Address;
  tokenId: string;
  price: string; // In creator token units (human-readable, e.g., "100")
  creatorToken: Address;
  auctionEndTime: number; // Unix timestamp in seconds
  meetingStartTime: number; // Unix timestamp in seconds
  sellerAddress: Address;
}

export interface CreateOfferParams {
  nftContract: Address;
  tokenId: string;
  amount: string; // In creator token units (human-readable, e.g., "50")
  creatorToken: Address;
  expirationTime: number; // Unix timestamp in seconds
  buyerAddress: Address;
}

export interface SeaportOrder {
  orderHash: OrderHash;
  maker: Address;
  taker?: Address;
  side: 'buy' | 'sell';
  price: string;
  tokenAddress: Address;
  tokenId: string;
  paymentToken: Address;
  expirationTime: number;
  createdAt: number;
  isActive: boolean;
  isFulfilled: boolean;
  isCancelled: boolean;
}

export interface SeaportEventHandlers {
  onListingCreated?: (order: SeaportOrder) => void;
  onOfferCreated?: (order: SeaportOrder) => void;
  onTradeExecuted?: (orderHash: OrderHash, buyer: Address, seller: Address) => void;
  onListingCancelled?: (orderHash: OrderHash) => void;
  onOfferCancelled?: (orderHash: OrderHash) => void;
}

export interface SeaportOperation {
  type: 'createListing' | 'createOffer' | 'buyNow' | 'acceptOffer' | 'cancelOrder';
  params: any;
}

// ============================================================================
// RE-EXPORT ERROR CLASSES FOR BACKWARD COMPATIBILITY
// ============================================================================

// Re-export error classes from seaport-errors.ts for backward compatibility
export {
  WalletNotConnectedError,
  InsufficientBalanceError,
  TradingWindowExpiredError,
  InvalidOrderParametersError,
  TransactionFailedError,
  ApprovalRequiredError,
  OrderNotFoundError,
  OrderExpiredError,
  NotNFTOwnerError,
  UnauthorizedError,
  InitializationError,
} from './seaport-errors';

// ============================================================================
// SEAPORT SERVICE
// ============================================================================

export class SeaportService {
  // Private properties
  private sdk: OpenSeaSDK | null = null;
  private walletAdapter: ParaSeaportAdapter | null = null;
  private config: SeaportConfig | null = null;
  private provider: ethers.JsonRpcProvider | null = null;
  private initialized: boolean = false;

  constructor() {
    console.log('🔧 SeaportService instance created');
  }

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  /**
   * Check if service is initialized
   * 
   * @returns true if service is ready to use
   */
  isInitialized(): boolean {
    return this.initialized && this.sdk !== null && this.walletAdapter !== null;
  }

  /**
   * Get initialization status details
   * 
   * @returns Object with detailed initialization status
   */
  getInitializationStatus(): {
    initialized: boolean;
    hasSDK: boolean;
    hasWalletAdapter: boolean;
    hasConfig: boolean;
    hasProvider: boolean;
  } {
    return {
      initialized: this.initialized,
      hasSDK: this.sdk !== null,
      hasWalletAdapter: this.walletAdapter !== null,
      hasConfig: this.config !== null,
      hasProvider: this.provider !== null
    };
  }

  /**
   * Ensure service is initialized before operations
   * 
   * @throws WalletNotConnectedError if not initialized
   */
  private ensureInitialized(): void {
    if (!this.isInitialized()) {
      throw new WalletNotConnectedError();
    }
  }

  // ============================================================================
  // PLACEHOLDER METHODS (To be implemented in subtasks)
  // ============================================================================

  /**
   * Initialize Seaport service with Para wallet
   * 
   * @param paraClient - Para client instance
   * @param accountData - User account data from Para containing wallet information
   * @throws InitializationError if initialization fails
   * @throws WalletNotConnectedError if wallet data is invalid
   */
  async initialize(paraClient: any, accountData: any): Promise<void> {
    try {
      console.log('🚀 Initializing SeaportService...');

      // Validate inputs
      if (!paraClient) {
        throw new InitializationError('Para client is required');
      }

      // Extract wallet ID from account data structure
      // accountData can have: accountData.evmWalletId OR accountData.embedded?.wallets[0]?.id
      const walletId = accountData?.evmWalletId || accountData?.embedded?.wallets?.[0]?.id;

      console.log('🔍 Debug wallet info:', {
        hasAccountData: !!accountData,
        evmWalletId: accountData?.evmWalletId,
        embeddedWallets: accountData?.embedded?.wallets,
        extractedWalletId: walletId
      });

      if (!accountData || !walletId) {
        logError(
          'Invalid account data structure',
          'SeaportService',
          { operation: 'initialize', accountData }
        );
        throw new WalletNotConnectedError();
      }

      // Get configuration for current network (Arbitrum Sepolia testnet)
      this.config = getSeaportConfig('arbitrumSepolia');
      console.log('✅ Seaport config loaded:', {
        network: this.config.network.name,
        chainId: this.config.network.chainId,
        seaportAddress: this.config.seaportAddress
      });

      // Initialize provider
      this.provider = new ethers.JsonRpcProvider(this.config.network.rpcUrl);
      console.log('✅ Provider initialized');

      // Initialize Para wallet adapter
      this.walletAdapter = new ParaSeaportAdapter(this.config.network.rpcUrl);
      await this.walletAdapter.connect(paraClient, walletId);
      console.log('✅ Para wallet adapter connected with wallet ID:', walletId);

      // Get signer from wallet adapter
      const signer = this.walletAdapter.getSigner();

      // Initialize OpenSea SDK with Ethereum configuration
      // Note: opensea-js doesn't have a separate Chain value for Sepolia testnet
      // We use Chain.Mainnet and the actual network (Sepolia) is determined by the provider/signer
      const apiKey = process.env.NEXT_PUBLIC_OPENSEA_API_KEY;

      console.log('🔍 [DEBUG] OpenSea API Key:', apiKey ? '✅ Configured' : '❌ Missing');

      this.sdk = new OpenSeaSDK(
        signer,
        {
          chain: Chain.Mainnet,
          // Use API key from environment variable if available
          // For testnet, the API may not support all features but the SDK
          // will still work for order creation/fulfillment via contracts
          ...(apiKey && { apiKey }),
        },
        (msg: string) => console.log(`[OpenSeaSDK] ${msg}`)
      );
      console.log('✅ OpenSea SDK initialized', apiKey ? 'with API key' : '(contract-only mode)');

      // Mark as initialized
      this.initialized = true;

      logInfo('SeaportService initialization complete', 'SeaportService', { operation: 'initialize' });
    } catch (error: any) {
      logError(error, 'SeaportService', { operation: 'initialize' });
      
      // Clean up on failure
      this.sdk = null;
      this.walletAdapter = null;
      this.config = null;
      this.provider = null;
      this.initialized = false;

      // Re-throw with appropriate error type
      if (error instanceof WalletNotConnectedError) {
        throw error;
      }

      throw new InitializationError(error.message);
    }
  }

  /**
   * Create a listing for an NFT
   * 
   * @param params - Listing parameters
   * @returns Order hash of the created listing
   * @throws WalletNotConnectedError if service not initialized
   * @throws TradingWindowExpiredError if trading window has expired
   * @throws InvalidOrderParametersError if parameters are invalid
   * @throws ApprovalRequiredError if NFT approval is needed
   */
  async createListing(params: CreateListingParams): Promise<OrderHash> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('📝 Creating listing...', params);

      // Validate parameters
      this.validateListingParams(params);

      // Check trading window
      const tradingWindowEnd = this.calculateTradingWindowEnd(
        params.auctionEndTime,
        params.meetingStartTime
      );

      if (Date.now() / 1000 >= tradingWindowEnd) {
        throw new TradingWindowExpiredError(
          params.tokenId,
          new Date(tradingWindowEnd * 1000)
        );
      }

      // Check NFT approval
      const isApproved = await this.walletAdapter!.checkNFTApproval(
        params.nftContract,
        params.tokenId,
        this.config!.seaportAddress
      );

      if (!isApproved) {
        console.log('⚠️ NFT not approved, requesting approval...');
        await this.walletAdapter!.approveNFT(
          params.nftContract,
          params.tokenId,
          this.config!.seaportAddress
        );
        console.log('✅ NFT approved');
      }

      // Get token decimals for proper amount conversion
      const decimals = await this.walletAdapter!.getTokenDecimals(params.creatorToken);

      // Convert price to base units (wei)
      const priceInWei = ethers.parseUnits(params.price, decimals);

      // Create listing using direct Seaport or OpenSea SDK based on network
      const accountAddress = this.walletAdapter!.getAddress();
      const isTestnet = this.config!.network.chain.id === 421614; // Arbitrum Sepolia

      console.log('🔍 [DEBUG] Creating listing on', isTestnet ? 'Arbitrum Sepolia testnet' : 'mainnet');
      console.log('🔧 [FIX APPLIED] Using wallet adapter address for listing:', accountAddress);

      let orderHash: string;

      if (isTestnet) {
        // 🚀 TESTNET MODE: Direct Seaport integration bypassing OpenSea API
        console.log('🔄 Using direct Seaport integration for testnet (bypassing OpenSea API)');

        // Access the underlying Seaport instance from opensea-js
        // @ts-ignore - accessing private property for testnet workaround
        const seaport = this.sdk!.seaport;

        if (!seaport) {
          throw new Error('Seaport instance not available in SDK');
        }

        // Construct offer items (NFT being offered)
        const offerItems = [{
          itemType: 2, // ItemType.ERC721
          token: params.nftContract,
          identifier: params.tokenId
        }];

        // Construct consideration items (payment token requested + fees)
        const considerationItems: any[] = [
          // 1. The payment token we want to receive
          {
            token: params.creatorToken,
            amount: priceInWei.toString(),
            recipient: accountAddress
          }
        ];

        // 2. Add platform fee if configured
        const platformFeeRecipient = this.config!.platformFeeRecipient;
        const platformFeeBps = this.config!.platformFeeBps;

        if (platformFeeRecipient && platformFeeRecipient !== ethers.ZeroAddress && platformFeeBps > 0) {
          const feeAmount = (priceInWei * BigInt(platformFeeBps)) / BigInt(10000);
          considerationItems.push({
            token: params.creatorToken,
            amount: feeAmount.toString(),
            recipient: platformFeeRecipient
          });
          console.log('💰 Platform fee added:', ethers.formatUnits(feeAmount, 18), 'tokens');
        }

        // Create order using Seaport directly
        const { executeAllActions } = await seaport.createOrder(
          {
            offer: offerItems,
            consideration: considerationItems,
            endTime: tradingWindowEnd.toString(),
            zone: ethers.ZeroAddress,
            restrictedByZone: false,
            allowPartialFills: false
          },
          accountAddress
        );

        // Execute all signing actions
        const order = await executeAllActions();

        // Calculate order hash from order components
        orderHash = seaport.getOrderHash(order.parameters);

        console.log('✅ Listing created via direct Seaport:', orderHash);
      } else {
        // MAINNET MODE: Use opensea-js normally
        const order = await this.sdk!.createListing({
          asset: {
            tokenAddress: params.nftContract,
            tokenId: params.tokenId
          },
          accountAddress,
          amount: priceInWei.toString(),
          quantity: 1, // Always 1 for ERC-721
          expirationTime: tradingWindowEnd,
          paymentTokenAddress: params.creatorToken,
          includeOptionalCreatorFees: false
        });

        orderHash = order.orderHash ?? '';
        console.log('✅ Listing created via OpenSea SDK:', orderHash);
      }

      if (!orderHash) {
        throw new TransactionFailedError('createListing', 'Order hash not returned');
      }

      return orderHash;
    }, 'createListing', { tokenId: params.tokenId, nftContract: params.nftContract });
  }

  /**
   * Cancel an active listing
   * 
   * @param orderHash - Hash of the listing to cancel
   * @returns Transaction receipt
   * @throws WalletNotConnectedError if service not initialized
   * @throws OrderNotFoundError if listing doesn't exist
   * @throws UnauthorizedError if caller is not the offerer
   */
  async cancelListing(orderHash: OrderHash): Promise<TransactionReceipt> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('🚫 Cancelling listing:', orderHash);

      // Cancel order using OpenSea SDK
      // The SDK will handle validation and authorization
      const accountAddress = this.walletAdapter!.getAddress();
      const txHash = await this.sdk!.cancelOrders({
        orderHashes: [orderHash],
        accountAddress, // Already lowercase from wallet adapter
        protocolAddress: this.config!.seaportAddress
      });

      console.log('📝 Cancel transaction sent:', txHash);

      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);

      if (!receipt) {
        throw new TransactionFailedError('cancelListing', 'Transaction receipt not found');
      }

      console.log('✅ Listing cancelled');

      return receipt as TransactionReceipt;
    }, 'cancelListing', { orderHash });
  }

  /**
   * Get active listing for an NFT
   * 
   * @param tokenId - NFT token ID
   * @returns Active listing or null if none exists
   * @throws WalletNotConnectedError if service not initialized
   */
  async getListing(tokenId: string): Promise<SeaportOrder | null> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('🔍 Fetching listing for token:', tokenId);

      try {
        // Note: OpenSea API does not support Sepolia testnet
        // The API is only available for mainnet chains
        // For testnet, we rely on the event-based system and local cache

        // Check if we're on a testnet (Arbitrum Sepolia = chain ID 421614)
        const isTestnet = this.config!.network.chain.id === 421614;

        if (isTestnet) {
          // On testnet, we don't query the API to avoid CORS errors
          // Instead, we rely on the MarketplaceService cache and event listener
          console.log('ℹ️ Skipping API query on testnet - using event-based system');
          return null;
        }

        // For mainnet, attempt to use OpenSea API
        const listings = await (this.sdk!.api as any).getAllListings({
          asset_contract_address: this.config!.nftContractAddress, // Fixed: was using chain.id
          token_ids: [tokenId],
          limit: 1
        });

        if (!listings || listings.listings.length === 0) {
          console.log('ℹ️ No active listing found');
          return null;
        }

        const listing = listings.listings[0];

        // Convert to our SeaportOrder format
        return this.convertToSeaportOrder(listing, 'sell');
      } catch (error: any) {
        // If API is not available (e.g., CORS, network error), return null gracefully
        // Don't log as warning for testnets since it's expected behavior
        const isTestnet = this.config!.network.chain.id === 421614; // Arbitrum Sepolia
        if (!isTestnet) {
          logWarning(
            'Could not fetch listing from API',
            'SeaportService',
            { operation: 'getListing', tokenId, errorMessage: error.message }
          );
        }
        return null;
      }
    }, 'getListing', { tokenId });
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  /**
   * Validate listing parameters
   * 
   * @param params - Listing parameters to validate
   * @throws InvalidOrderParametersError if validation fails
   */
  private validateListingParams(params: CreateListingParams): void {
    if (!params.nftContract || !params.nftContract.match(/^0x[a-fA-F0-9]{40}$/)) {
      throw new InvalidOrderParametersError('Invalid NFT contract address');
    }

    if (!params.tokenId || params.tokenId === '') {
      throw new InvalidOrderParametersError('Token ID is required');
    }

    if (!params.price || parseFloat(params.price) <= 0) {
      throw new InvalidOrderParametersError('Price must be greater than 0');
    }

    if (!params.creatorToken || !params.creatorToken.match(/^0x[a-fA-F0-9]{40}$/)) {
      throw new InvalidOrderParametersError('Invalid creator token address');
    }

    if (!params.sellerAddress || !params.sellerAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      throw new InvalidOrderParametersError('Invalid seller address');
    }

    if (params.auctionEndTime <= 0 || params.meetingStartTime <= 0) {
      throw new InvalidOrderParametersError('Invalid auction or meeting times');
    }
  }

  /**
   * Calculate trading window end time
   * 
   * @param auctionEndTime - Auction end time in seconds
   * @param meetingStartTime - Meeting start time in seconds
   * @returns Trading window end time in seconds (earlier of 24h after auction or meeting start)
   */
  private calculateTradingWindowEnd(auctionEndTime: number, meetingStartTime: number): number {
    const twentyFourHoursAfterAuction = auctionEndTime + (24 * 60 * 60);
    return Math.min(twentyFourHoursAfterAuction, meetingStartTime);
  }

  /**
   * Convert OpenSea API listing/offer to our SeaportOrder format
   * 
   * @param order - Order from OpenSea API
   * @param side - Order side (buy or sell)
   * @returns Converted SeaportOrder
   */
  private convertToSeaportOrder(order: any, side: 'buy' | 'sell'): SeaportOrder {
    return {
      orderHash: order.orderHash || order.order_hash,
      maker: order.maker?.address || order.offerer,
      taker: order.taker?.address,
      side,
      price: order.currentPrice || order.price?.current?.value || '0',
      tokenAddress: order.protocolData?.parameters?.offer?.[0]?.token || '',
      tokenId: order.protocolData?.parameters?.offer?.[0]?.identifierOrCriteria || '',
      paymentToken: order.protocolData?.parameters?.consideration?.[0]?.token || '',
      expirationTime: parseInt(order.expirationTime || order.closingDate || '0'),
      createdAt: parseInt(order.createdDate || order.listingTime || '0'),
      isActive: !order.cancelled && !order.finalized && !order.markedInvalid,
      isFulfilled: order.finalized || false,
      isCancelled: order.cancelled || false
    };
  }

  /**
   * Create an offer on an NFT
   * 
   * @param params - Offer parameters
   * @returns Order hash of the created offer
   * @throws WalletNotConnectedError if service not initialized
   * @throws InsufficientBalanceError if buyer doesn't have enough tokens
   * @throws ApprovalRequiredError if token approval is needed
   * @throws TradingWindowExpiredError if trading window has expired
   */
  async createOffer(params: CreateOfferParams): Promise<OrderHash> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('💰 Creating offer...', params);

      // Validate parameters
      this.validateOfferParams(params);

      // Check if expiration is within reasonable bounds
      const now = Math.floor(Date.now() / 1000);
      if (params.expirationTime <= now) {
        throw new InvalidOrderParametersError('Expiration time must be in the future');
      }

      // Get token decimals for proper amount conversion
      const decimals = await this.walletAdapter!.getTokenDecimals(params.creatorToken);

      // Convert amount to base units (wei)
      const amountInWei = ethers.parseUnits(params.amount, decimals);

      // Check token balance
      const balance = await this.walletAdapter!.getTokenBalance(params.creatorToken);

      if (balance < amountInWei) {
        const balanceFormatted = ethers.formatUnits(balance, decimals);
        throw new InsufficientBalanceError(params.amount, balanceFormatted, 'creator tokens');
      }

      // Check token approval
      const isApproved = await this.walletAdapter!.checkTokenApproval(
        params.creatorToken,
        amountInWei,
        this.config!.seaportAddress
      );

      if (!isApproved) {
        console.log('⚠️ Tokens not approved, requesting approval...');
        await this.walletAdapter!.approveToken(
          params.creatorToken,
          amountInWei,
          this.config!.seaportAddress
        );
        console.log('✅ Tokens approved');
      }

      // Create offer using OpenSea SDK
      // Get the normalized address from our wallet adapter
      const accountAddress = this.walletAdapter!.getAddress();

      // Debug: Check what the signer returns
      const signerAddress = await this.walletAdapter!.getSigner().getAddress();
      console.log('🔍 [DEBUG] createOffer - Address comparison:', {
        walletAdapterAddress: accountAddress,
        signerGetAddress: signerAddress,
        paramsBuyerAddress: params.buyerAddress,
        addressesMatch: accountAddress === signerAddress
      });

      const orderParams = {
        asset: {
          tokenAddress: params.nftContract,
          tokenId: params.tokenId
        },
        accountAddress, // Use address from wallet adapter
        amount: amountInWei.toString(),
        quantity: 1, // Always 1 for ERC-721
        expirationTime: params.expirationTime,
        paymentTokenAddress: params.creatorToken
      };

      console.log('🔍 [DEBUG] createOffer params:', orderParams);

      // For Arbitrum Sepolia testnet, OpenSea API doesn't index NFTs, causing createOffer to fail
      // We bypass opensea-js entirely and use Seaport directly
      const isTestnet = this.config!.network.chain.id === 421614; // Arbitrum Sepolia
      console.log('🔍 [DEBUG] Creating offer on', isTestnet ? 'Arbitrum Sepolia testnet' : 'mainnet');

      let orderHash: string;

      if (isTestnet) {
        // 🚀 TESTNET MODE: Direct Seaport integration bypassing OpenSea API
        console.log('🔄 Using direct Seaport integration for testnet (bypassing OpenSea API)');

        // Access the underlying Seaport instance from opensea-js
        // @ts-ignore - accessing private property for testnet workaround
        const seaport = this.sdk!.seaport;

        if (!seaport) {
          throw new Error('Seaport instance not available in SDK');
        }

        // Construct offer items (payment tokens being offered)
        // For ERC20, we use the CurrencyItem format with 'amount'
        const offerItems = [{
          token: params.creatorToken,
          amount: amountInWei.toString(),
        }];

        // Construct consideration items (NFT being requested + fees)
        const considerationItems: any[] = [
          // 1. The NFT we want to receive (ERC721 format)
          {
            itemType: 2, // ItemType.ERC721
            token: params.nftContract,
            identifier: params.tokenId,
            recipient: accountAddress
          }
        ];

        // 2. Add platform fee if configured
        const platformFeeRecipient = this.config!.platformFeeRecipient;
        const platformFeeBps = this.config!.platformFeeBps;

        if (platformFeeRecipient && platformFeeRecipient !== ethers.ZeroAddress && platformFeeBps > 0) {
          const feeAmount = (amountInWei * BigInt(platformFeeBps)) / BigInt(10000);
          considerationItems.push({
            token: params.creatorToken,
            amount: feeAmount.toString(),
            recipient: platformFeeRecipient
          });
          console.log('💰 Platform fee added:', ethers.formatUnits(feeAmount, 18), 'tokens');
        }

        // Create order using Seaport directly
        const { executeAllActions } = await seaport.createOrder(
          {
            offer: offerItems,
            consideration: considerationItems,
            endTime: params.expirationTime.toString(),
            zone: ethers.ZeroAddress,
            restrictedByZone: false,
            allowPartialFills: false
          },
          accountAddress
        );

        // Execute all signing actions
        const order = await executeAllActions();

        // Calculate order hash from order components
        orderHash = seaport.getOrderHash(order.parameters);

        console.log('✅ Offer created via direct Seaport:', orderHash);
      } else {
        // MAINNET MODE: Use opensea-js normally
        const order = await this.sdk!.createOffer(orderParams);
        orderHash = order.orderHash ?? '';
        console.log('✅ Offer created via OpenSea SDK:', orderHash);
      }

      if (!orderHash) {
        throw new TransactionFailedError('createOffer', 'Order hash not returned');
      }

      return orderHash;
    }, 'createOffer', { tokenId: params.tokenId, nftContract: params.nftContract });
  }

  /**
   * Cancel an active offer
   * 
   * @param orderHash - Hash of the offer to cancel
   * @returns Transaction receipt
   * @throws WalletNotConnectedError if service not initialized
   * @throws OrderNotFoundError if offer doesn't exist
   * @throws UnauthorizedError if caller is not the offerer
   */
  async cancelOffer(orderHash: OrderHash): Promise<TransactionReceipt> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('🚫 Cancelling offer:', orderHash);

      // Cancel order using OpenSea SDK
      // The SDK will handle validation and authorization
      const accountAddress = this.walletAdapter!.getAddress();
      const txHash = await this.sdk!.cancelOrders({
        orderHashes: [orderHash],
        accountAddress, // Already lowercase from wallet adapter
        protocolAddress: this.config!.seaportAddress
      });

      console.log('📝 Cancel transaction sent:', txHash);

      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);

      if (!receipt) {
        throw new TransactionFailedError('cancelOffer', 'Transaction receipt not found');
      }

      console.log('✅ Offer cancelled');

      return receipt as TransactionReceipt;
    }, 'cancelOffer', { orderHash });
  }

  /**
   * Get all active offers for an NFT
   * 
   * @param tokenId - NFT token ID
   * @returns Array of active offers
   * @throws WalletNotConnectedError if service not initialized
   */
  async getOffers(tokenId: string): Promise<SeaportOrder[]> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('🔍 Fetching offers for token:', tokenId);

      try {
        // Note: OpenSea API may not support Sepolia testnet
        // For testnet, we may need to query events or maintain our own index
        // For now, we'll attempt to use the API and handle gracefully if unavailable

        const offers = await (this.sdk!.api as any).getAllOffers({
          asset_contract_address: this.config!.network.chain.id.toString(),
          token_ids: [tokenId],
          limit: 50 // Get up to 50 offers
        });

        if (!offers || offers.offers.length === 0) {
          console.log('ℹ️ No active offers found');
          return [];
        }

        // Convert to our SeaportOrder format
        return offers.offers.map((offer: any) => this.convertToSeaportOrder(offer, 'buy'));
      } catch (error: any) {
        // If API is not available (e.g., on testnet), return empty array
        logWarning(
          'Could not fetch offers from API',
          'SeaportService',
          { operation: 'getOffers', tokenId, errorMessage: error.message }
        );
        return [];
      }
    }, 'getOffers', { tokenId });
  }

  // ============================================================================
  // PRIVATE HELPER METHODS FOR OFFERS
  // ============================================================================

  /**
   * Validate offer parameters
   * 
   * @param params - Offer parameters to validate
   * @throws InvalidOrderParametersError if validation fails
   */
  private validateOfferParams(params: CreateOfferParams): void {
    if (!params.nftContract || !params.nftContract.match(/^0x[a-fA-F0-9]{40}$/)) {
      throw new InvalidOrderParametersError('Invalid NFT contract address');
    }

    if (!params.tokenId || params.tokenId === '') {
      throw new InvalidOrderParametersError('Token ID is required');
    }

    if (!params.amount || parseFloat(params.amount) <= 0) {
      throw new InvalidOrderParametersError('Offer amount must be greater than 0');
    }

    if (!params.creatorToken || !params.creatorToken.match(/^0x[a-fA-F0-9]{40}$/)) {
      throw new InvalidOrderParametersError('Invalid creator token address');
    }

    if (!params.buyerAddress || !params.buyerAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      throw new InvalidOrderParametersError('Invalid buyer address');
    }

    if (params.expirationTime <= 0) {
      throw new InvalidOrderParametersError('Invalid expiration time');
    }
  }

  /**
   * Execute instant purchase of a listed NFT
   * 
   * @param orderHash - Hash of the listing order
   * @returns Transaction receipt
   * @throws WalletNotConnectedError if service not initialized
   * @throws OrderNotFoundError if order doesn't exist
   * @throws OrderExpiredError if order has expired
   * @throws InsufficientBalanceError if buyer doesn't have enough tokens
   */
  async buyNow(orderHash: OrderHash): Promise<TransactionReceipt> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('🛒 Executing buy now for order:', orderHash);

      // Get order details from API
      const order = await (this.sdk!.api as any).getOrder(orderHash);

      if (!order) {
        throw new OrderNotFoundError(orderHash);
      }

      // Check if order is still valid
      const now = Math.floor(Date.now() / 1000);
      if (order.expirationTime && parseInt(order.expirationTime.toString()) < now) {
        throw new OrderExpiredError(orderHash);
      }

      if (order.cancelled || order.finalized) {
        throw new OrderExpiredError(orderHash);
      }

      // Check token balance and approval
      const paymentToken = order.protocolData?.parameters?.consideration?.[0]?.token;
      const price = order.currentPrice || '0';

      if (paymentToken && paymentToken !== ethers.ZeroAddress) {
        const balance = await this.walletAdapter!.getTokenBalance(paymentToken as Address);
        const priceInWei = BigInt(price);

        if (balance < priceInWei) {
          const decimals = await this.walletAdapter!.getTokenDecimals(paymentToken as Address);
          const balanceFormatted = ethers.formatUnits(balance, decimals);
          const priceFormatted = ethers.formatUnits(priceInWei, decimals);
          throw new InsufficientBalanceError(priceFormatted, balanceFormatted, 'creator tokens');
        }

        // Check approval
        const isApproved = await this.walletAdapter!.checkTokenApproval(
          paymentToken as Address,
          priceInWei,
          this.config!.seaportAddress
        );

        if (!isApproved) {
          console.log('⚠️ Tokens not approved, requesting approval...');
          await this.walletAdapter!.approveToken(
            paymentToken as Address,
            priceInWei,
            this.config!.seaportAddress
          );
          console.log('✅ Tokens approved');
        }
      }

      // Fulfill order using OpenSea SDK
      // Get the normalized lowercase address from our wallet adapter
      const accountAddress = this.walletAdapter!.getAddress();
      const txHash = await this.sdk!.fulfillOrder({
        order,
        accountAddress // Already lowercase from wallet adapter
      });

      console.log('📝 Buy now transaction sent:', txHash);

      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);

      if (!receipt) {
        throw new TransactionFailedError('buyNow', 'Transaction receipt not found');
      }

      console.log('✅ Purchase complete!');

      return receipt as TransactionReceipt;
    }, 'buyNow', { orderHash });
  }

  /**
   * Accept an offer on an owned NFT
   * 
   * @param orderHash - Hash of the offer order
   * @returns Transaction receipt
   * @throws WalletNotConnectedError if service not initialized
   * @throws OrderNotFoundError if offer doesn't exist
   * @throws OrderExpiredError if offer has expired
   * @throws NotNFTOwnerError if caller doesn't own the NFT
   */
  async acceptOffer(orderHash: OrderHash): Promise<TransactionReceipt> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('✅ Accepting offer:', orderHash);

      // Get order details from API
      const order = await (this.sdk!.api as any).getOrder(orderHash);

      if (!order) {
        throw new OrderNotFoundError(orderHash);
      }

      // Check if order is still valid
      const now = Math.floor(Date.now() / 1000);
      if (order.expirationTime && parseInt(order.expirationTime.toString()) < now) {
        throw new OrderExpiredError(orderHash);
      }

      if (order.cancelled || order.finalized) {
        throw new OrderExpiredError(orderHash);
      }

      // Get seller address (current NFT owner)
      const sellerAddress = this.walletAdapter!.getAddress();

      // Verify NFT ownership
      const nftContract = order.protocolData?.parameters?.consideration?.[0]?.token;
      const tokenId = order.protocolData?.parameters?.consideration?.[0]?.identifierOrCriteria;

      if (nftContract && tokenId) {
        const ownsNFT = await this.walletAdapter!.ownsNFT(
          nftContract as Address,
          tokenId.toString()
        );

        if (!ownsNFT) {
          throw new NotNFTOwnerError(tokenId.toString(), sellerAddress);
        }

        // Check NFT approval
        const isApproved = await this.walletAdapter!.checkNFTApproval(
          nftContract as Address,
          tokenId.toString(),
          this.config!.seaportAddress
        );

        if (!isApproved) {
          console.log('⚠️ NFT not approved, requesting approval...');
          await this.walletAdapter!.approveNFT(
            nftContract as Address,
            tokenId.toString(),
            this.config!.seaportAddress
          );
          console.log('✅ NFT approved');
        }
      }

      // Fulfill order using OpenSea SDK
      // Get the normalized lowercase address from our wallet adapter
      const accountAddress = this.walletAdapter!.getAddress();
      const txHash = await this.sdk!.fulfillOrder({
        order,
        accountAddress // Already lowercase from wallet adapter
      });

      console.log('📝 Accept offer transaction sent:', txHash);

      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);

      if (!receipt) {
        throw new TransactionFailedError('acceptOffer', 'Transaction receipt not found');
      }

      console.log('✅ Offer accepted!');

      return receipt as TransactionReceipt;
    }, 'acceptOffer', { orderHash });
  }

  /**
   * Subscribe to Seaport marketplace events
   * To be implemented in Phase 4
   */
  subscribeToEvents(handlers: SeaportEventHandlers): () => void {
    throw new Error('Not implemented - will be implemented in Phase 4');
  }

  /**
   * Validate order parameters
   * 
   * @param order - Order to validate
   * @returns true if order is valid
   */
  async validateOrder(order: any): Promise<boolean> {
    this.ensureInitialized();

    try {
      // Basic validation checks
      if (!order || !order.orderHash) {
        return false;
      }

      // Check if order has expired
      const now = Math.floor(Date.now() / 1000);
      if (order.expirationTime && order.expirationTime < now) {
        return false;
      }

      // Check if order is cancelled or fulfilled
      if (order.isCancelled || order.isFulfilled) {
        return false;
      }

      return true;
    } catch (error) {
      logError(error as Error, 'SeaportService', { operation: 'validateOrder', orderHash: order?.orderHash });
      return false;
    }
  }

  /**
   * Check if order is active
   * 
   * @param orderHash - Order hash to check
   * @returns true if order is active
   */
  async isOrderActive(orderHash: OrderHash): Promise<boolean> {
    this.ensureInitialized();

    try {
      const status = await this.getOrderStatus(orderHash);
      return status === 'active';
    } catch (error) {
      logError(error as Error, 'SeaportService', { operation: 'isOrderActive', orderHash });
      return false;
    }
  }

  /**
   * Get order status
   * 
   * @param orderHash - Order hash
   * @returns Order status
   */
  async getOrderStatus(orderHash: OrderHash): Promise<OrderStatus> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      try {
        // Try to get order from API
        const order = await (this.sdk!.api as any).getOrder(orderHash);

        if (!order) {
          return 'invalid';
        }

        if (order.cancelled) {
          return 'cancelled';
        }

        if (order.finalized) {
          return 'fulfilled';
        }

        // Check expiration
        const now = Math.floor(Date.now() / 1000);
        if (order.expirationTime && parseInt(order.expirationTime.toString()) < now) {
          return 'expired';
        }

        return 'active';
      } catch (error: any) {
        logWarning(
          'Could not fetch order status from API',
          'SeaportService',
          { operation: 'getOrderStatus', orderHash, errorMessage: error.message }
        );
        return 'invalid';
      }
    }, 'getOrderStatus', { orderHash });
  }

  /**
   * Estimate gas for an operation
   * 
   * @param operation - The operation to estimate gas for
   * @returns Estimated gas amount in wei
   * @throws WalletNotConnectedError if service not initialized
   */
  async estimateGas(operation: SeaportOperation): Promise<bigint> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log('⛽ Estimating gas for operation:', operation.type);

      // Default gas estimates based on operation type
      // These are conservative estimates based on typical Seaport operations
      const gasEstimates: Record<string, bigint> = {
        createListing: BigInt(150000), // Listing creation + approval if needed
        createOffer: BigInt(150000), // Offer creation + approval if needed
        buyNow: BigInt(200000), // Order fulfillment
        acceptOffer: BigInt(200000), // Order fulfillment
        cancelOrder: BigInt(100000) // Order cancellation
      };

      const estimate = gasEstimates[operation.type] || BigInt(250000);

      console.log(`⛽ Estimated gas: ${estimate.toString()}`);

      return estimate;
    }, 'estimateGas', { operationType: operation.type });
  }

  // ============================================================================
  // BATCH OPERATIONS - Requirements: 20.1, 20.2, 20.5
  // ============================================================================

  /**
   * Batch fetch multiple orders in parallel
   * 
   * Fetches multiple orders simultaneously to reduce total query time.
   * Uses Promise.all for parallel execution.
   * 
   * @param orderHashes - Array of order hashes to fetch
   * @returns Array of orders (null for orders that don't exist)
   * @throws WalletNotConnectedError if service not initialized
   * 
   * Requirements: 20.1, 20.2
   */
  async batchGetOrders(orderHashes: OrderHash[]): Promise<(SeaportOrder | null)[]> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log(`📦 Batch fetching ${orderHashes.length} orders...`);

      if (orderHashes.length === 0) {
        return [];
      }

      // Fetch all orders in parallel
      const promises = orderHashes.map(async (orderHash) => {
        try {
          const order = await (this.sdk!.api as any).getOrder(orderHash);
          if (!order) {
            return null;
          }
          
          // Determine order side based on order type
          const side = (order.side as any) === 0 ? 'buy' : 'sell';
          return this.convertToSeaportOrder(order, side);
        } catch (error: any) {
          logWarning(
            `Failed to fetch order ${orderHash}`,
            'SeaportService',
            { operation: 'getOrder', orderHash, errorMessage: error.message }
          );
          return null;
        }
      });

      const results = await Promise.all(promises);

      console.log(`✅ Batch fetched ${results.filter(r => r !== null).length}/${orderHashes.length} orders`);

      return results;
    }, 'batchGetOrders', { count: orderHashes.length });
  }

  /**
   * Batch check NFT approvals for multiple tokens
   * 
   * Checks approval status for multiple NFTs in parallel.
   * Useful when displaying multiple listings or checking user's NFT portfolio.
   * 
   * @param nftContract - NFT contract address
   * @param tokenIds - Array of token IDs to check
   * @param spender - Address to check approval for (defaults to Seaport)
   * @returns Map of tokenId to approval status
   * @throws WalletNotConnectedError if service not initialized
   * 
   * Requirements: 20.1, 20.2
   */
  async batchCheckNFTApprovals(
    nftContract: Address,
    tokenIds: string[],
    spender?: Address
  ): Promise<Map<string, boolean>> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log(`🔍 Batch checking ${tokenIds.length} NFT approvals...`);

      if (tokenIds.length === 0) {
        return new Map();
      }

      const spenderAddress = spender || this.config!.seaportAddress;

      // Check all approvals in parallel
      const promises = tokenIds.map(async (tokenId) => {
        try {
          const isApproved = await this.walletAdapter!.checkNFTApproval(
            nftContract,
            tokenId,
            spenderAddress
          );
          return { tokenId, isApproved };
        } catch (error: any) {
          logWarning(
            `Failed to check approval for token ${tokenId}`,
            'SeaportService',
            { operation: 'checkNFTApprovals', tokenId, errorMessage: error.message }
          );
          return { tokenId, isApproved: false };
        }
      });

      const results = await Promise.all(promises);

      // Convert to Map
      const approvalMap = new Map<string, boolean>();
      results.forEach(({ tokenId, isApproved }) => {
        approvalMap.set(tokenId, isApproved);
      });

      console.log(`✅ Batch checked ${approvalMap.size} NFT approvals`);

      return approvalMap;
    }, 'batchCheckNFTApprovals', { nftContract, count: tokenIds.length });
  }

  /**
   * Batch check token approvals for multiple tokens
   * 
   * Checks approval status for multiple ERC-20 tokens in parallel.
   * Useful when user needs to approve multiple tokens for trading.
   * 
   * @param tokenAddresses - Array of token addresses to check
   * @param amounts - Array of amounts to check (must match tokenAddresses length)
   * @param spender - Address to check approval for (defaults to Seaport)
   * @returns Map of token address to approval status
   * @throws WalletNotConnectedError if service not initialized
   * @throws InvalidOrderParametersError if arrays don't match in length
   * 
   * Requirements: 20.1, 20.2
   */
  async batchCheckTokenApprovals(
    tokenAddresses: Address[],
    amounts: bigint[],
    spender?: Address
  ): Promise<Map<Address, boolean>> {
    this.ensureInitialized();

    if (tokenAddresses.length !== amounts.length) {
      throw new InvalidOrderParametersError(
        'Token addresses and amounts arrays must have the same length'
      );
    }

    return handleSeaportOperationWithRetry(async () => {
      console.log(`🔍 Batch checking ${tokenAddresses.length} token approvals...`);

      if (tokenAddresses.length === 0) {
        return new Map();
      }

      const spenderAddress = spender || this.config!.seaportAddress;

      // Check all approvals in parallel
      const promises = tokenAddresses.map(async (tokenAddress, index) => {
        try {
          const isApproved = await this.walletAdapter!.checkTokenApproval(
            tokenAddress,
            amounts[index],
            spenderAddress
          );
          return { tokenAddress, isApproved };
        } catch (error: any) {
          logWarning(
            `Failed to check approval for token ${tokenAddress}`,
            'SeaportService',
            { operation: 'checkTokenApprovals', tokenAddress, errorMessage: error.message }
          );
          return { tokenAddress, isApproved: false };
        }
      });

      const results = await Promise.all(promises);

      // Convert to Map
      const approvalMap = new Map<Address, boolean>();
      results.forEach(({ tokenAddress, isApproved }) => {
        approvalMap.set(tokenAddress, isApproved);
      });

      console.log(`✅ Batch checked ${approvalMap.size} token approvals`);

      return approvalMap;
    }, 'batchCheckTokenApprovals', { count: tokenAddresses.length });
  }

  /**
   * Get paginated offers for an NFT
   * 
   * Fetches offers with pagination support to handle large offer lists efficiently.
   * Default page size is 10 offers per page.
   * 
   * @param tokenId - NFT token ID
   * @param page - Page number (1-indexed)
   * @param pageSize - Number of offers per page (default: 10)
   * @returns Object containing offers array and pagination info
   * @throws WalletNotConnectedError if service not initialized
   * 
   * Requirements: 20.5
   */
  async getPaginatedOffers(
    tokenId: string,
    page: number = 1,
    pageSize: number = 10
  ): Promise<{
    offers: SeaportOrder[];
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log(`📄 Fetching paginated offers for token ${tokenId} (page ${page}, size ${pageSize})...`);

      // Validate pagination parameters
      if (page < 1) {
        throw new InvalidOrderParametersError('Page number must be >= 1');
      }

      if (pageSize < 1 || pageSize > 100) {
        throw new InvalidOrderParametersError('Page size must be between 1 and 100');
      }

      try {
        // Fetch all offers (OpenSea API handles pagination internally)
        const allOffers = await (this.sdk!.api as any).getAllOffers({
          asset_contract_address: this.config!.network.chain.id.toString(),
          token_ids: [tokenId],
          limit: 100 // Get up to 100 offers
        });

        if (!allOffers || allOffers.offers.length === 0) {
          console.log('ℹ️ No offers found');
          return {
            offers: [],
            page,
            pageSize,
            totalCount: 0,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false
          };
        }

        // Convert to our SeaportOrder format
        const convertedOffers = allOffers.offers.map((offer: any) => 
          this.convertToSeaportOrder(offer, 'buy')
        );

        // Calculate pagination
        const totalCount = convertedOffers.length;
        const totalPages = Math.ceil(totalCount / pageSize);
        const startIndex = (page - 1) * pageSize;
        const endIndex = startIndex + pageSize;

        // Get page slice
        const pageOffers = convertedOffers.slice(startIndex, endIndex);

        const result = {
          offers: pageOffers,
          page,
          pageSize,
          totalCount,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1
        };

        console.log(`✅ Fetched page ${page}/${totalPages} (${pageOffers.length} offers)`);

        return result;
      } catch (error: any) {
        // If API is not available (e.g., on testnet), return empty result
        logWarning(
          'Could not fetch paginated offers from API',
          'SeaportService',
          { operation: 'getPaginatedOffers', tokenId, errorMessage: error.message }
        );
        return {
          offers: [],
          page,
          pageSize,
          totalCount: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false
        };
      }
    }, 'getPaginatedOffers', { tokenId, page, pageSize });
  }

  /**
   * Get paginated trade history for an NFT
   * 
   * Fetches trade history with lazy loading support.
   * Useful for displaying large trade histories without loading everything at once.
   * 
   * @param tokenId - NFT token ID
   * @param page - Page number (1-indexed)
   * @param pageSize - Number of trades per page (default: 10)
   * @returns Object containing trades array and pagination info
   * @throws WalletNotConnectedError if service not initialized
   * 
   * Requirements: 20.5
   */
  async getPaginatedTradeHistory(
    tokenId: string,
    page: number = 1,
    pageSize: number = 10
  ): Promise<{
    trades: Array<{
      orderHash: OrderHash;
      buyer: Address;
      seller: Address;
      price: string;
      timestamp: number;
      transactionHash: string;
    }>;
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log(`📜 Fetching paginated trade history for token ${tokenId} (page ${page}, size ${pageSize})...`);

      // Validate pagination parameters
      if (page < 1) {
        throw new InvalidOrderParametersError('Page number must be >= 1');
      }

      if (pageSize < 1 || pageSize > 100) {
        throw new InvalidOrderParametersError('Page size must be between 1 and 100');
      }

      try {
        // Note: This would typically query OrderFulfilled events from the blockchain
        // For now, we'll return a placeholder structure
        // In a full implementation, this would use event logs or an indexer

        logWarning(
          'Trade history pagination not fully implemented - requires event indexing',
          'SeaportService',
          { operation: 'getPaginatedTradeHistory', tokenId }
        );

        return {
          trades: [],
          page,
          pageSize,
          totalCount: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false
        };
      } catch (error: any) {
        logWarning(
          'Could not fetch paginated trade history',
          'SeaportService',
          { operation: 'getPaginatedTradeHistory', tokenId, errorMessage: error.message }
        );
        return {
          trades: [],
          page,
          pageSize,
          totalCount: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false
        };
      }
    }, 'getPaginatedTradeHistory', { tokenId, page, pageSize });
  }

  /**
   * Batch get order statuses
   * 
   * Efficiently checks the status of multiple orders in parallel.
   * Useful for updating UI with current order states.
   * 
   * @param orderHashes - Array of order hashes to check
   * @returns Map of order hash to status
   * @throws WalletNotConnectedError if service not initialized
   * 
   * Requirements: 20.1, 20.2
   */
  async batchGetOrderStatuses(
    orderHashes: OrderHash[]
  ): Promise<Map<OrderHash, OrderStatus>> {
    this.ensureInitialized();

    return handleSeaportOperationWithRetry(async () => {
      console.log(`🔍 Batch checking ${orderHashes.length} order statuses...`);

      if (orderHashes.length === 0) {
        return new Map();
      }

      // Check all statuses in parallel
      const promises = orderHashes.map(async (orderHash) => {
        try {
          const status = await this.getOrderStatus(orderHash);
          return { orderHash, status };
        } catch (error: any) {
          logWarning(
            `Failed to get status for order ${orderHash}`,
            'SeaportService',
            { operation: 'getBatchOrderStatus', orderHash, errorMessage: error.message }
          );
          return { orderHash, status: 'invalid' as OrderStatus };
        }
      });

      const results = await Promise.all(promises);

      // Convert to Map
      const statusMap = new Map<OrderHash, OrderStatus>();
      results.forEach(({ orderHash, status }) => {
        statusMap.set(orderHash, status);
      });

      console.log(`✅ Batch checked ${statusMap.size} order statuses`);

      return statusMap;
    }, 'batchGetOrderStatuses', { count: orderHashes.length });
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default SeaportService;
