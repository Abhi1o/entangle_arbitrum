/**
 * Seaport Order Manager
 * 
 * High-level order creation and management logic for Seaport protocol.
 * Handles order building, validation, trading window calculations, and platform fees.
 */

import { ethers } from 'ethers';
import { getSeaportConfig } from './seaport-config';
import type { Address } from './seaport-para-adapter';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export interface ListingParams {
  nftContract: Address;
  tokenId: string;
  price: string; // In creator token units (human-readable, e.g., "100")
  creatorToken: Address;
  auctionEndTime: number; // Unix timestamp in seconds
  meetingStartTime: number; // Unix timestamp in seconds
  sellerAddress: Address;
}

export interface OfferParams {
  nftContract: Address;
  tokenId: string;
  amount: string; // In creator token units (human-readable, e.g., "50")
  creatorToken: Address;
  expirationTime: number; // Unix timestamp in seconds
  buyerAddress: Address;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface OrderFilters {
  tokenId?: string;
  maker?: Address;
  side?: 'buy' | 'sell';
  isActive?: boolean;
  minPrice?: string;
  maxPrice?: string;
}

// Seaport order components (simplified for our use case)
export interface OrderComponents {
  offerer: Address;
  zone: Address;
  offer: OfferItem[];
  consideration: ConsiderationItem[];
  orderType: number;
  startTime: number;
  endTime: number;
  zoneHash: string;
  salt: string;
  conduitKey: string;
  counter: number;
}

export interface OfferItem {
  itemType: number; // 0 = ETH, 1 = ERC20, 2 = ERC721, 3 = ERC1155
  token: Address;
  identifierOrCriteria: string;
  startAmount: string;
  endAmount: string;
}

export interface ConsiderationItem {
  itemType: number;
  token: Address;
  identifierOrCriteria: string;
  startAmount: string;
  endAmount: string;
  recipient: Address;
}

// ============================================================================
// CONSTANTS
// ============================================================================

// Seaport item types
const ItemType = {
  NATIVE: 0,
  ERC20: 1,
  ERC721: 2,
  ERC1155: 3,
  ERC721_WITH_CRITERIA: 4,
  ERC1155_WITH_CRITERIA: 5
} as const;

// Seaport order types
const OrderType = {
  FULL_OPEN: 0, // No restrictions
  PARTIAL_OPEN: 1, // Partial fills allowed
  FULL_RESTRICTED: 2, // Restricted to zone
  PARTIAL_RESTRICTED: 3, // Partial fills + zone restriction
  CONTRACT: 4 // Contract order
} as const;

// Zero address for zone (no restrictions)
const ZERO_ADDRESS: Address = '0x0000000000000000000000000000000000000000';

// Zero hash for zone hash (no restrictions)
const ZERO_HASH = '0x0000000000000000000000000000000000000000000000000000000000000000';

// Trading window constants
const TWENTY_FOUR_HOURS = 24 * 60 * 60; // 24 hours in seconds

// ============================================================================
// ORDER MANAGER CLASS
// ============================================================================

export class OrderManager {
  private config: ReturnType<typeof getSeaportConfig>;

  constructor(network: 'arbitrumSepolia' | 'mainnet' = 'arbitrumSepolia') {
    this.config = getSeaportConfig(network);
  }

  // ============================================================================
  // ORDER BUILDING
  // ============================================================================

  /**
   * Build a listing order (sell NFT for creator tokens)
   * 
   * @param params - Listing parameters
   * @returns Order components ready for signing
   * @throws Error if parameters are invalid
   */
  async buildListingOrder(params: ListingParams): Promise<OrderComponents> {
    // Validate parameters
    const validation = this.validateListingParams(params);
    if (!validation.isValid) {
      throw new Error(`Invalid listing parameters: ${validation.errors.join(', ')}`);
    }

    // Calculate trading window end time
    const endTime = this.calculateTradingWindowEnd(
      params.auctionEndTime,
      params.meetingStartTime
    );

    // Check if within trading window
    const now = Math.floor(Date.now() / 1000);
    if (now >= endTime) {
      throw new Error('Trading window has expired');
    }

    // Convert price to wei (assuming 18 decimals for creator token)
    // Note: In production, you should fetch actual decimals from token contract
    const priceInWei = ethers.parseUnits(params.price, 18);

    // Calculate platform fee
    const platformFee = this.calculatePlatformFee(priceInWei);
    const sellerAmount = priceInWei - platformFee;

    // Build offer array (what seller is giving)
    const offer: OfferItem[] = [
      {
        itemType: ItemType.ERC721,
        token: params.nftContract,
        identifierOrCriteria: params.tokenId,
        startAmount: '1',
        endAmount: '1'
      }
    ];

    // Build consideration array (what seller wants in return)
    let consideration: ConsiderationItem[] = [
      {
        itemType: ItemType.ERC20,
        token: params.creatorToken,
        identifierOrCriteria: '0',
        startAmount: sellerAmount.toString(),
        endAmount: sellerAmount.toString(),
        recipient: params.sellerAddress
      }
    ];

    // Add platform fee recipient if fee > 0
    if (platformFee > BigInt(0)) {
      consideration = this.addPlatformFeeRecipient(consideration, {
        itemType: ItemType.ERC20,
        token: params.creatorToken,
        identifierOrCriteria: '0',
        startAmount: platformFee.toString(),
        endAmount: platformFee.toString(),
        recipient: this.config.platformFeeRecipient
      });
    }

    // Generate random salt for order uniqueness
    const salt = this.generateSalt();

    // Build order components
    const orderComponents: OrderComponents = {
      offerer: params.sellerAddress,
      zone: ZERO_ADDRESS, // No zone restrictions
      offer,
      consideration,
      orderType: OrderType.FULL_OPEN, // No restrictions, anyone can fulfill
      startTime: now,
      endTime,
      zoneHash: ZERO_HASH,
      salt,
      conduitKey: ZERO_HASH, // Use default conduit
      counter: 0 // Will be fetched from contract
    };

    return orderComponents;
  }

  /**
   * Build an offer order (buy NFT with creator tokens)
   * 
   * @param params - Offer parameters
   * @returns Order components ready for signing
   * @throws Error if parameters are invalid
   */
  async buildOfferOrder(params: OfferParams): Promise<OrderComponents> {
    // Validate parameters
    const validation = this.validateOfferParams(params);
    if (!validation.isValid) {
      throw new Error(`Invalid offer parameters: ${validation.errors.join(', ')}`);
    }

    // Check expiration time is in the future
    const now = Math.floor(Date.now() / 1000);
    if (params.expirationTime <= now) {
      throw new Error('Expiration time must be in the future');
    }

    // Convert amount to wei (assuming 18 decimals for creator token)
    // Note: In production, you should fetch actual decimals from token contract
    const amountInWei = ethers.parseUnits(params.amount, 18);

    // Calculate platform fee
    const platformFee = this.calculatePlatformFee(amountInWei);
    const totalAmount = amountInWei + platformFee;

    // Build offer array (what buyer is giving)
    const offer: OfferItem[] = [
      {
        itemType: ItemType.ERC20,
        token: params.creatorToken,
        identifierOrCriteria: '0',
        startAmount: totalAmount.toString(),
        endAmount: totalAmount.toString()
      }
    ];

    // Build consideration array (what buyer wants in return)
    let consideration: ConsiderationItem[] = [
      {
        itemType: ItemType.ERC721,
        token: params.nftContract,
        identifierOrCriteria: params.tokenId,
        startAmount: '1',
        endAmount: '1',
        recipient: params.buyerAddress
      }
    ];

    // Add platform fee recipient if fee > 0
    if (platformFee > BigInt(0)) {
      consideration = this.addPlatformFeeRecipient(consideration, {
        itemType: ItemType.ERC20,
        token: params.creatorToken,
        identifierOrCriteria: '0',
        startAmount: platformFee.toString(),
        endAmount: platformFee.toString(),
        recipient: this.config.platformFeeRecipient
      });
    }

    // Generate random salt for order uniqueness
    const salt = this.generateSalt();

    // Build order components
    const orderComponents: OrderComponents = {
      offerer: params.buyerAddress,
      zone: ZERO_ADDRESS, // No zone restrictions
      offer,
      consideration,
      orderType: OrderType.FULL_OPEN, // No restrictions, anyone can fulfill
      startTime: now,
      endTime: params.expirationTime,
      zoneHash: ZERO_HASH,
      salt,
      conduitKey: ZERO_HASH, // Use default conduit
      counter: 0 // Will be fetched from contract
    };

    return orderComponents;
  }

  // ============================================================================
  // VALIDATION
  // ============================================================================

  /**
   * Validate listing parameters
   * 
   * @param params - Listing parameters to validate
   * @returns Validation result with errors if any
   */
  validateListingParams(params: ListingParams): ValidationResult {
    const errors: string[] = [];

    // Validate NFT contract address
    if (!params.nftContract || !this.isValidAddress(params.nftContract)) {
      errors.push('Invalid NFT contract address');
    }

    // Validate token ID
    if (!params.tokenId || params.tokenId === '') {
      errors.push('Token ID is required');
    }

    // Validate price
    if (!params.price || parseFloat(params.price) <= 0) {
      errors.push('Price must be greater than 0');
    }

    // Validate creator token address
    if (!params.creatorToken || !this.isValidAddress(params.creatorToken)) {
      errors.push('Invalid creator token address');
    }

    // Validate seller address
    if (!params.sellerAddress || !this.isValidAddress(params.sellerAddress)) {
      errors.push('Invalid seller address');
    }

    // Validate timestamps
    if (params.auctionEndTime <= 0) {
      errors.push('Invalid auction end time');
    }

    if (params.meetingStartTime <= 0) {
      errors.push('Invalid meeting start time');
    }

    // Validate trading window hasn't expired
    const tradingWindowEnd = this.calculateTradingWindowEnd(
      params.auctionEndTime,
      params.meetingStartTime
    );
    const now = Math.floor(Date.now() / 1000);

    if (now >= tradingWindowEnd) {
      errors.push('Trading window has expired');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate offer parameters
   * 
   * @param params - Offer parameters to validate
   * @returns Validation result with errors if any
   */
  validateOfferParams(params: OfferParams): ValidationResult {
    const errors: string[] = [];

    // Validate NFT contract address
    if (!params.nftContract || !this.isValidAddress(params.nftContract)) {
      errors.push('Invalid NFT contract address');
    }

    // Validate token ID
    if (!params.tokenId || params.tokenId === '') {
      errors.push('Token ID is required');
    }

    // Validate amount
    if (!params.amount || parseFloat(params.amount) <= 0) {
      errors.push('Offer amount must be greater than 0');
    }

    // Validate creator token address
    if (!params.creatorToken || !this.isValidAddress(params.creatorToken)) {
      errors.push('Invalid creator token address');
    }

    // Validate buyer address
    if (!params.buyerAddress || !this.isValidAddress(params.buyerAddress)) {
      errors.push('Invalid buyer address');
    }

    // Validate expiration time
    if (params.expirationTime <= 0) {
      errors.push('Invalid expiration time');
    }

    const now = Math.floor(Date.now() / 1000);
    if (params.expirationTime <= now) {
      errors.push('Expiration time must be in the future');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // ============================================================================
  // TRADING WINDOW
  // ============================================================================

  /**
   * Calculate trading window end time
   * 
   * Trading window ends at the earlier of:
   * - 24 hours after auction end
   * - Meeting start time
   * 
   * @param auctionEndTime - Auction end time in seconds
   * @param meetingStartTime - Meeting start time in seconds
   * @returns Trading window end time in seconds
   */
  calculateTradingWindowEnd(auctionEndTime: number, meetingStartTime: number): number {
    const twentyFourHoursAfterAuction = auctionEndTime + TWENTY_FOUR_HOURS;
    return Math.min(twentyFourHoursAfterAuction, meetingStartTime);
  }

  /**
   * Check if current time is within trading window
   * 
   * @param auctionEndTime - Auction end time in seconds
   * @param meetingStartTime - Meeting start time in seconds
   * @returns true if within trading window
   */
  isWithinTradingWindow(auctionEndTime: number, meetingStartTime: number): boolean {
    const now = Math.floor(Date.now() / 1000);
    const tradingWindowEnd = this.calculateTradingWindowEnd(auctionEndTime, meetingStartTime);
    return now < tradingWindowEnd;
  }

  /**
   * Get remaining time in trading window
   * 
   * @param auctionEndTime - Auction end time in seconds
   * @param meetingStartTime - Meeting start time in seconds
   * @returns Remaining seconds, or 0 if expired
   */
  getRemainingTradingWindowTime(auctionEndTime: number, meetingStartTime: number): number {
    const now = Math.floor(Date.now() / 1000);
    const tradingWindowEnd = this.calculateTradingWindowEnd(auctionEndTime, meetingStartTime);
    const remaining = tradingWindowEnd - now;
    return Math.max(0, remaining);
  }

  // ============================================================================
  // PLATFORM FEES
  // ============================================================================

  /**
   * Calculate platform fee amount
   * 
   * @param price - Price in wei
   * @returns Platform fee in wei
   */
  calculatePlatformFee(price: bigint): bigint {
    const feeBps = BigInt(this.config.platformFeeBps);
    return (price * feeBps) / BigInt(10000);
  }

  /**
   * Add platform fee recipient to consideration array
   * 
   * @param consideration - Existing consideration items
   * @param feeItem - Platform fee consideration item
   * @returns Updated consideration array with fee recipient
   */
  addPlatformFeeRecipient(
    consideration: ConsiderationItem[],
    feeItem: ConsiderationItem
  ): ConsiderationItem[] {
    // Only add if fee amount is greater than 0
    if (BigInt(feeItem.startAmount) > BigInt(0)) {
      return [...consideration, feeItem];
    }
    return consideration;
  }

  /**
   * Calculate net amount seller receives after platform fee
   * 
   * @param grossPrice - Gross price in wei
   * @returns Net amount seller receives in wei
   */
  calculateSellerNetAmount(grossPrice: bigint): bigint {
    const platformFee = this.calculatePlatformFee(grossPrice);
    return grossPrice - platformFee;
  }

  /**
   * Calculate total amount buyer pays including platform fee
   * 
   * @param basePrice - Base price in wei
   * @returns Total amount including platform fee in wei
   */
  calculateBuyerTotalAmount(basePrice: bigint): bigint {
    const platformFee = this.calculatePlatformFee(basePrice);
    return basePrice + platformFee;
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Validate Ethereum address format
   * 
   * @param address - Address to validate
   * @returns true if valid Ethereum address
   */
  private isValidAddress(address: string): boolean {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  }

  /**
   * Generate random salt for order uniqueness
   * 
   * @returns Random salt as hex string
   */
  private generateSalt(): string {
    // Generate random 256-bit number
    const randomBytes = ethers.randomBytes(32);
    return ethers.hexlify(randomBytes);
  }

  /**
   * Format price for display
   * 
   * @param priceInWei - Price in wei
   * @param decimals - Token decimals (default 18)
   * @returns Formatted price string
   */
  formatPrice(priceInWei: bigint, decimals: number = 18): string {
    return ethers.formatUnits(priceInWei, decimals);
  }

  /**
   * Parse price from string to wei
   * 
   * @param priceString - Price as string
   * @param decimals - Token decimals (default 18)
   * @returns Price in wei
   */
  parsePrice(priceString: string, decimals: number = 18): bigint {
    return ethers.parseUnits(priceString, decimals);
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default OrderManager;
