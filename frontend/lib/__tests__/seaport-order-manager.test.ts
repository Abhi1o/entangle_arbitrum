/**
 * OrderManager Unit Tests
 * 
 * Tests for Seaport order building, validation, trading window calculations,
 * and platform fee calculations.
 * 
 * Requirements: 16.1, 16.2
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OrderManager } from '../seaport-order-manager';
import type { ListingParams, OfferParams, Address } from '../seaport-order-manager';

describe('OrderManager', () => {
  let orderManager: OrderManager;

  beforeEach(() => {
    orderManager = new OrderManager('fuji');
  });

  // ============================================================================
  // INITIALIZATION TESTS
  // ============================================================================

  describe('Initialization', () => {
    it('should create order manager instance', () => {
      expect(orderManager).toBeDefined();
      expect(orderManager).toBeInstanceOf(OrderManager);
    });

    it('should initialize with Fuji network', () => {
      const fujiManager = new OrderManager('fuji');
      expect(fujiManager).toBeDefined();
    });

    it('should initialize with mainnet network', () => {
      const mainnetManager = new OrderManager('mainnet');
      expect(mainnetManager).toBeDefined();
    });
  });

  // ============================================================================
  // LISTING PARAMETER VALIDATION TESTS
  // ============================================================================

  describe('Listing Parameter Validation', () => {
    it('should validate correct listing parameters', () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        price: '100',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateListingParams(params);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should reject invalid NFT contract address', () => {
      const params: ListingParams = {
        nftContract: '0xinvalid' as Address,
        tokenId: '1',
        price: '100',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateListingParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Invalid NFT contract address');
    });

    it('should reject empty token ID', () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '',
        price: '100',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateListingParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Token ID is required');
    });

    it('should reject zero price', () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        price: '0',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateListingParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Price must be greater than 0');
    });

    it('should reject negative price', () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        price: '-10',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateListingParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Price must be greater than 0');
    });

    it('should reject invalid creator token address', () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        price: '100',
        creatorToken: 'invalid' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateListingParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Invalid creator token address');
    });

    it('should reject invalid seller address', () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        price: '100',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0xinvalid' as Address,
      };

      const validation = orderManager.validateListingParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Invalid seller address');
    });

    it('should reject expired trading window', () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        price: '100',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) - 86400, // 24 hours ago
        meetingStartTime: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateListingParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Trading window has expired');
    });
  });

  // ============================================================================
  // OFFER PARAMETER VALIDATION TESTS
  // ============================================================================

  describe('Offer Parameter Validation', () => {
    it('should validate correct offer parameters', () => {
      const params: OfferParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        amount: '50',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        buyerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateOfferParams(params);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should reject invalid NFT contract address', () => {
      const params: OfferParams = {
        nftContract: '0xinvalid' as Address,
        tokenId: '1',
        amount: '50',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        buyerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateOfferParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Invalid NFT contract address');
    });

    it('should reject zero amount', () => {
      const params: OfferParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        amount: '0',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        buyerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateOfferParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Offer amount must be greater than 0');
    });

    it('should reject past expiration time', () => {
      const params: OfferParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        amount: '50',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        expirationTime: Math.floor(Date.now() / 1000) - 3600, // Past
        buyerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const validation = orderManager.validateOfferParams(params);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Expiration time must be in the future');
    });
  });

  // ============================================================================
  // TRADING WINDOW CALCULATION TESTS
  // ============================================================================

  describe('Trading Window Calculations', () => {
    it('should calculate trading window end as 24h after auction when meeting is later', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now;
      const meetingStartTime = now + (48 * 60 * 60); // 48 hours later

      const tradingWindowEnd = orderManager.calculateTradingWindowEnd(
        auctionEndTime,
        meetingStartTime
      );

      // Should be 24 hours after auction
      expect(tradingWindowEnd).toBe(auctionEndTime + (24 * 60 * 60));
    });

    it('should calculate trading window end as meeting start when meeting is within 24h', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now;
      const meetingStartTime = now + (12 * 60 * 60); // 12 hours later

      const tradingWindowEnd = orderManager.calculateTradingWindowEnd(
        auctionEndTime,
        meetingStartTime
      );

      // Should be meeting start time
      expect(tradingWindowEnd).toBe(meetingStartTime);
    });

    it('should check if within trading window correctly', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now - 3600; // 1 hour ago
      const meetingStartTime = now + 3600; // 1 hour from now

      const isWithin = orderManager.isWithinTradingWindow(
        auctionEndTime,
        meetingStartTime
      );

      expect(isWithin).toBe(true);
    });

    it('should detect expired trading window', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now - (48 * 60 * 60); // 48 hours ago
      const meetingStartTime = now - (24 * 60 * 60); // 24 hours ago

      const isWithin = orderManager.isWithinTradingWindow(
        auctionEndTime,
        meetingStartTime
      );

      expect(isWithin).toBe(false);
    });

    it('should calculate remaining trading window time', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now;
      const meetingStartTime = now + (48 * 60 * 60); // 48 hours later

      const remaining = orderManager.getRemainingTradingWindowTime(
        auctionEndTime,
        meetingStartTime
      );

      // Should be approximately 24 hours (86400 seconds)
      expect(remaining).toBeGreaterThan(86300);
      expect(remaining).toBeLessThanOrEqual(86400);
    });

    it('should return zero for expired trading window', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now - (48 * 60 * 60); // 48 hours ago
      const meetingStartTime = now - (24 * 60 * 60); // 24 hours ago

      const remaining = orderManager.getRemainingTradingWindowTime(
        auctionEndTime,
        meetingStartTime
      );

      expect(remaining).toBe(0);
    });
  });

  // ============================================================================
  // PLATFORM FEE CALCULATION TESTS
  // ============================================================================

  describe('Platform Fee Calculations', () => {
    it('should calculate 2.5% platform fee correctly', () => {
      const price = BigInt('1000000000000000000'); // 1 token in wei
      const fee = orderManager.calculatePlatformFee(price);

      // 2.5% of 1 token = 0.025 tokens = 25000000000000000 wei
      expect(fee).toBe(BigInt('25000000000000000'));
    });

    it('should calculate fee for large amounts', () => {
      const price = BigInt('1000000000000000000000'); // 1000 tokens
      const fee = orderManager.calculatePlatformFee(price);

      // 2.5% of 1000 tokens = 25 tokens
      expect(fee).toBe(BigInt('25000000000000000000'));
    });

    it('should calculate fee for small amounts', () => {
      const price = BigInt('100000000000000000'); // 0.1 token
      const fee = orderManager.calculatePlatformFee(price);

      // 2.5% of 0.1 token = 0.0025 tokens
      expect(fee).toBe(BigInt('2500000000000000'));
    });

    it('should return zero fee for zero price', () => {
      const price = BigInt(0);
      const fee = orderManager.calculatePlatformFee(price);

      expect(fee).toBe(BigInt(0));
    });

    it('should calculate seller net amount correctly', () => {
      const grossPrice = BigInt('1000000000000000000'); // 1 token
      const netAmount = orderManager.calculateSellerNetAmount(grossPrice);

      // Seller receives 97.5% = 0.975 tokens
      expect(netAmount).toBe(BigInt('975000000000000000'));
    });

    it('should calculate buyer total amount correctly', () => {
      const basePrice = BigInt('1000000000000000000'); // 1 token
      const totalAmount = orderManager.calculateBuyerTotalAmount(basePrice);

      // Buyer pays 102.5% = 1.025 tokens
      expect(totalAmount).toBe(BigInt('1025000000000000000'));
    });

    it('should add platform fee recipient to consideration array', () => {
      const consideration = [
        {
          itemType: 1,
          token: '0x1234567890123456789012345678901234567890' as Address,
          identifierOrCriteria: '0',
          startAmount: '975000000000000000',
          endAmount: '975000000000000000',
          recipient: '0x2234567890123456789012345678901234567890' as Address,
        },
      ];

      const feeItem = {
        itemType: 1,
        token: '0x1234567890123456789012345678901234567890' as Address,
        identifierOrCriteria: '0',
        startAmount: '25000000000000000',
        endAmount: '25000000000000000',
        recipient: '0x3234567890123456789012345678901234567890' as Address,
      };

      const updated = orderManager.addPlatformFeeRecipient(consideration, feeItem);

      expect(updated).toHaveLength(2);
      expect(updated[1]).toEqual(feeItem);
    });

    it('should not add fee recipient when fee is zero', () => {
      const consideration = [
        {
          itemType: 1,
          token: '0x1234567890123456789012345678901234567890' as Address,
          identifierOrCriteria: '0',
          startAmount: '1000000000000000000',
          endAmount: '1000000000000000000',
          recipient: '0x2234567890123456789012345678901234567890' as Address,
        },
      ];

      const feeItem = {
        itemType: 1,
        token: '0x1234567890123456789012345678901234567890' as Address,
        identifierOrCriteria: '0',
        startAmount: '0',
        endAmount: '0',
        recipient: '0x3234567890123456789012345678901234567890' as Address,
      };

      const updated = orderManager.addPlatformFeeRecipient(consideration, feeItem);

      expect(updated).toHaveLength(1);
      expect(updated).toEqual(consideration);
    });
  });

  // ============================================================================
  // PRICE FORMATTING TESTS
  // ============================================================================

  describe('Price Formatting', () => {
    it('should format price from wei to human-readable', () => {
      const priceInWei = BigInt('1000000000000000000'); // 1 token
      const formatted = orderManager.formatPrice(priceInWei, 18);

      expect(formatted).toBe('1.0');
    });

    it('should format price with different decimals', () => {
      const priceInWei = BigInt('1000000'); // 1 token with 6 decimals
      const formatted = orderManager.formatPrice(priceInWei, 6);

      expect(formatted).toBe('1.0');
    });

    it('should parse price from string to wei', () => {
      const priceString = '1.5';
      const priceInWei = orderManager.parsePrice(priceString, 18);

      expect(priceInWei).toBe(BigInt('1500000000000000000'));
    });

    it('should parse price with different decimals', () => {
      const priceString = '100';
      const priceInWei = orderManager.parsePrice(priceString, 6);

      expect(priceInWei).toBe(BigInt('100000000'));
    });
  });

  // ============================================================================
  // ORDER BUILDING TESTS
  // ============================================================================

  describe('Order Building', () => {
    it('should build listing order with valid parameters', async () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        price: '100',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const orderComponents = await orderManager.buildListingOrder(params);

      expect(orderComponents).toBeDefined();
      expect(orderComponents.offerer).toBe(params.sellerAddress);
      expect(orderComponents.offer).toHaveLength(1);
      expect(orderComponents.offer[0].token).toBe(params.nftContract);
      expect(orderComponents.consideration.length).toBeGreaterThanOrEqual(1);
    });

    it('should build offer order with valid parameters', async () => {
      const params: OfferParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        amount: '50',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        buyerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      const orderComponents = await orderManager.buildOfferOrder(params);

      expect(orderComponents).toBeDefined();
      expect(orderComponents.offerer).toBe(params.buyerAddress);
      expect(orderComponents.offer).toHaveLength(1);
      expect(orderComponents.offer[0].token).toBe(params.creatorToken);
      expect(orderComponents.consideration.length).toBeGreaterThanOrEqual(1);
    });

    it('should throw error for invalid listing parameters', async () => {
      const params: ListingParams = {
        nftContract: '0xinvalid' as Address,
        tokenId: '1',
        price: '100',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      await expect(orderManager.buildListingOrder(params)).rejects.toThrow();
    });

    it('should throw error for expired trading window', async () => {
      const params: ListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as Address,
        tokenId: '1',
        price: '100',
        creatorToken: '0x2234567890123456789012345678901234567890' as Address,
        auctionEndTime: Math.floor(Date.now() / 1000) - 86400,
        meetingStartTime: Math.floor(Date.now() / 1000) - 3600,
        sellerAddress: '0x3234567890123456789012345678901234567890' as Address,
      };

      await expect(orderManager.buildListingOrder(params)).rejects.toThrow('expired');
    });
  });
});
