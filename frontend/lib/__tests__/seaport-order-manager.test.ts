/**
 * Seaport Order Manager Audit Tests
 * 
 * This test suite audits the order building logic in seaport-order-manager.ts
 * to ensure compliance with Seaport protocol specifications.
 * 
 * Requirements tested:
 * - 2.1: Order components completeness
 * - 2.3: Offer and consideration item structure
 * - 2.4: Order time validity
 * - 2.6: Zone and conduit configuration
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OrderManager } from '../seaport-order-manager';
import type { ListingParams, OfferParams } from '../seaport-order-manager';

describe('Seaport Order Manager Audit', () => {
  let orderManager: OrderManager;

  // Test data
  const validAddress = '0x1234567890123456789012345678901234567890';
  const nftContract = '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd';
  const creatorToken = '0x9876543210987654321098765432109876543210';
  const platformFeeRecipient = '0x1111111111111111111111111111111111111111';

  beforeEach(() => {
    orderManager = new OrderManager('sepolia');
  });

  describe('buildListingOrder - Requirement 2.1: Order Component Completeness', () => {
    it('should include all required order components per Seaport specification', async () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now + 3600; // 1 hour from now
      const meetingStartTime = now + 86400 + 3600; // 25 hours from now

      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime,
        meetingStartTime,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      // Verify all required components are present
      expect(order).toHaveProperty('offerer');
      expect(order).toHaveProperty('zone');
      expect(order).toHaveProperty('offer');
      expect(order).toHaveProperty('consideration');
      expect(order).toHaveProperty('orderType');
      expect(order).toHaveProperty('startTime');
      expect(order).toHaveProperty('endTime');
      expect(order).toHaveProperty('zoneHash');
      expect(order).toHaveProperty('salt');
      expect(order).toHaveProperty('conduitKey');
      expect(order).toHaveProperty('counter');

      // Verify offerer is set correctly
      expect(order.offerer).toBe(validAddress);

      // Verify counter is initialized
      expect(order.counter).toBe(0);
    });

    it('should generate unique salt for each order', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order1 = await orderManager.buildListingOrder(params);
      const order2 = await orderManager.buildListingOrder(params);

      // Salt should be unique for each order
      expect(order1.salt).not.toBe(order2.salt);
      expect(order1.salt).toMatch(/^0x[a-fA-F0-9]{64}$/);
      expect(order2.salt).toMatch(/^0x[a-fA-F0-9]{64}$/);
    });
  });

  describe('buildListingOrder - Requirement 2.3: Offer and Consideration Item Structure', () => {
    it('should create correct offer structure for NFT listing', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '456',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      // Verify offer array structure
      expect(order.offer).toHaveLength(1);
      expect(order.offer[0]).toHaveProperty('itemType');
      expect(order.offer[0]).toHaveProperty('token');
      expect(order.offer[0]).toHaveProperty('identifierOrCriteria');
      expect(order.offer[0]).toHaveProperty('startAmount');
      expect(order.offer[0]).toHaveProperty('endAmount');

      // Verify offer is ERC721 NFT
      expect(order.offer[0].itemType).toBe(2); // ERC721
      expect(order.offer[0].token).toBe(nftContract);
      expect(order.offer[0].identifierOrCriteria).toBe('456');
      expect(order.offer[0].startAmount).toBe('1');
      expect(order.offer[0].endAmount).toBe('1');
    });

    it('should create correct consideration structure with platform fee', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '789',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      // Should have 2 consideration items: seller payment + platform fee
      expect(order.consideration.length).toBeGreaterThanOrEqual(1);

      // First consideration: seller payment
      const sellerConsideration = order.consideration[0];
      expect(sellerConsideration).toHaveProperty('itemType');
      expect(sellerConsideration).toHaveProperty('token');
      expect(sellerConsideration).toHaveProperty('identifierOrCriteria');
      expect(sellerConsideration).toHaveProperty('startAmount');
      expect(sellerConsideration).toHaveProperty('endAmount');
      expect(sellerConsideration).toHaveProperty('recipient');

      expect(sellerConsideration.itemType).toBe(1); // ERC20
      expect(sellerConsideration.token).toBe(creatorToken);
      expect(sellerConsideration.identifierOrCriteria).toBe('0');
      expect(sellerConsideration.recipient).toBe(validAddress);

      // If platform fee > 0, should have second consideration
      if (order.consideration.length === 2) {
        const feeConsideration = order.consideration[1];
        expect(feeConsideration.itemType).toBe(1); // ERC20
        expect(feeConsideration.token).toBe(creatorToken);
        expect(feeConsideration.identifierOrCriteria).toBe('0');
        expect(feeConsideration.recipient).not.toBe(validAddress);
      }
    });

    it('should ensure startAmount equals endAmount for fixed price listings', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '999',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      // For fixed price, startAmount should equal endAmount
      order.offer.forEach(item => {
        expect(item.startAmount).toBe(item.endAmount);
      });

      order.consideration.forEach(item => {
        expect(item.startAmount).toBe(item.endAmount);
      });
    });
  });

  describe('buildOfferOrder - Requirement 2.3: Offer and Consideration Item Structure', () => {
    it('should create correct offer structure for token offer', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: OfferParams = {
        nftContract,
        tokenId: '123',
        amount: '50',
        creatorToken,
        expirationTime: now + 86400,
        buyerAddress: validAddress
      };

      const order = await orderManager.buildOfferOrder(params);

      // Verify offer is ERC20 tokens
      expect(order.offer).toHaveLength(1);
      expect(order.offer[0].itemType).toBe(1); // ERC20
      expect(order.offer[0].token).toBe(creatorToken);
      expect(order.offer[0].identifierOrCriteria).toBe('0');
      
      // Amount should include platform fee
      const baseAmount = BigInt('50000000000000000000'); // 50 * 10^18
      const platformFee = (baseAmount * BigInt(250)) / BigInt(10000); // 2.5%
      const totalAmount = baseAmount + platformFee;
      expect(order.offer[0].startAmount).toBe(totalAmount.toString());
    });

    it('should create correct consideration structure for NFT receipt', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: OfferParams = {
        nftContract,
        tokenId: '456',
        amount: '75',
        creatorToken,
        expirationTime: now + 86400,
        buyerAddress: validAddress
      };

      const order = await orderManager.buildOfferOrder(params);

      // Should have consideration for NFT and platform fee
      expect(order.consideration.length).toBeGreaterThanOrEqual(1);

      // First consideration: NFT to buyer
      const nftConsideration = order.consideration[0];
      expect(nftConsideration.itemType).toBe(2); // ERC721
      expect(nftConsideration.token).toBe(nftContract);
      expect(nftConsideration.identifierOrCriteria).toBe('456');
      expect(nftConsideration.startAmount).toBe('1');
      expect(nftConsideration.endAmount).toBe('1');
      expect(nftConsideration.recipient).toBe(validAddress);
    });
  });

  describe('Requirement 2.4: Order Time Validity', () => {
    it('should set startTime to current timestamp', async () => {
      const beforeTime = Math.floor(Date.now() / 1000);
      
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: beforeTime + 3600,
        meetingStartTime: beforeTime + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);
      const afterTime = Math.floor(Date.now() / 1000);

      // startTime should be between before and after
      expect(order.startTime).toBeGreaterThanOrEqual(beforeTime);
      expect(order.startTime).toBeLessThanOrEqual(afterTime);
    });

    it('should set endTime correctly for listing based on trading window', async () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now + 3600; // 1 hour from now
      const meetingStartTime = now + 86400 + 3600; // 25 hours from now

      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime,
        meetingStartTime,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      // endTime should be min(auctionEndTime + 24h, meetingStartTime)
      const expectedEndTime = Math.min(
        auctionEndTime + 24 * 60 * 60,
        meetingStartTime
      );

      expect(order.endTime).toBe(expectedEndTime);
    });

    it('should ensure startTime <= endTime', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      expect(order.startTime).toBeLessThanOrEqual(order.endTime);
    });

    it('should set endTime to expirationTime for offers', async () => {
      const now = Math.floor(Date.now() / 1000);
      const expirationTime = now + 86400; // 24 hours from now

      const params: OfferParams = {
        nftContract,
        tokenId: '123',
        amount: '50',
        creatorToken,
        expirationTime,
        buyerAddress: validAddress
      };

      const order = await orderManager.buildOfferOrder(params);

      expect(order.endTime).toBe(expirationTime);
    });

    it('should reject expired trading window for listings', async () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now - 86400 - 3600; // 25 hours ago
      const meetingStartTime = now - 3600; // 1 hour ago

      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime,
        meetingStartTime,
        sellerAddress: validAddress
      };

      await expect(orderManager.buildListingOrder(params)).rejects.toThrow('Trading window has expired');
    });

    it('should reject past expiration time for offers', async () => {
      const now = Math.floor(Date.now() / 1000);
      const expirationTime = now - 3600; // 1 hour ago

      const params: OfferParams = {
        nftContract,
        tokenId: '123',
        amount: '50',
        creatorToken,
        expirationTime,
        buyerAddress: validAddress
      };

      await expect(orderManager.buildOfferOrder(params)).rejects.toThrow('Expiration time must be in the future');
    });
  });

  describe('Requirement 2.6: Zone and Conduit Configuration', () => {
    it('should set zone to zero address for unrestricted orders', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      expect(order.zone).toBe('0x0000000000000000000000000000000000000000');
    });

    it('should set zoneHash to zero hash for unrestricted orders', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      expect(order.zoneHash).toBe('0x0000000000000000000000000000000000000000000000000000000000000000');
    });

    it('should set conduitKey to zero hash for default conduit', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      expect(order.conduitKey).toBe('0x0000000000000000000000000000000000000000000000000000000000000000');
    });

    it('should set orderType to FULL_OPEN (0) for unrestricted orders', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      expect(order.orderType).toBe(0); // FULL_OPEN
    });
  });

  describe('Trading Window Calculations', () => {
    it('should calculate trading window end as min(auction + 24h, meeting start)', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now + 3600;
      const meetingStartTime = now + 86400 + 3600; // 25 hours from now

      const endTime = orderManager.calculateTradingWindowEnd(auctionEndTime, meetingStartTime);

      // Should be 24 hours after auction (earlier than meeting start)
      expect(endTime).toBe(auctionEndTime + 24 * 60 * 60);
    });

    it('should use meeting start time if earlier than auction + 24h', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now + 3600;
      const meetingStartTime = now + 7200; // 2 hours from now (< 24h after auction)

      const endTime = orderManager.calculateTradingWindowEnd(auctionEndTime, meetingStartTime);

      expect(endTime).toBe(meetingStartTime);
    });

    it('should correctly identify if within trading window', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now - 3600; // 1 hour ago
      const meetingStartTime = now + 86400; // 24 hours from now

      const isWithin = orderManager.isWithinTradingWindow(auctionEndTime, meetingStartTime);

      expect(isWithin).toBe(true);
    });

    it('should correctly identify if outside trading window', () => {
      const now = Math.floor(Date.now() / 1000);
      const auctionEndTime = now - 86400 - 3600; // 25 hours ago
      const meetingStartTime = now - 3600; // 1 hour ago

      const isWithin = orderManager.isWithinTradingWindow(auctionEndTime, meetingStartTime);

      expect(isWithin).toBe(false);
    });
  });

  describe('Platform Fee Calculations', () => {
    it('should calculate platform fee correctly (2.5% = 250 BPS)', () => {
      const price = BigInt('1000000000000000000'); // 1 token
      const fee = orderManager.calculatePlatformFee(price);

      // 2.5% of 1 token = 0.025 tokens
      expect(fee).toBe(BigInt('25000000000000000'));
    });

    it('should calculate seller net amount after platform fee', () => {
      const grossPrice = BigInt('1000000000000000000'); // 1 token
      const netAmount = orderManager.calculateSellerNetAmount(grossPrice);

      // 1 token - 2.5% = 0.975 tokens
      expect(netAmount).toBe(BigInt('975000000000000000'));
    });

    it('should calculate buyer total amount including platform fee', () => {
      const basePrice = BigInt('1000000000000000000'); // 1 token
      const totalAmount = orderManager.calculateBuyerTotalAmount(basePrice);

      // 1 token + 2.5% = 1.025 tokens
      expect(totalAmount).toBe(BigInt('1025000000000000000'));
    });

    it('should split payment correctly between seller and platform in listing', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100', // 100 tokens
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      const order = await orderManager.buildListingOrder(params);

      // Calculate expected amounts
      const totalPrice = BigInt('100000000000000000000'); // 100 * 10^18
      const platformFee = (totalPrice * BigInt(250)) / BigInt(10000);
      const sellerAmount = totalPrice - platformFee;

      // Verify seller gets correct amount
      const sellerConsideration = order.consideration.find(c => c.recipient === validAddress);
      expect(sellerConsideration).toBeDefined();
      expect(sellerConsideration!.startAmount).toBe(sellerAmount.toString());

      // Verify platform fee if present
      if (order.consideration.length === 2) {
        const feeConsideration = order.consideration.find(c => c.recipient !== validAddress);
        expect(feeConsideration).toBeDefined();
        expect(feeConsideration!.startAmount).toBe(platformFee.toString());
      }
    });
  });

  describe('Validation', () => {
    it('should reject invalid NFT contract address', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract: 'invalid',
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      await expect(orderManager.buildListingOrder(params)).rejects.toThrow('Invalid NFT contract address');
    });

    it('should reject empty token ID', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      await expect(orderManager.buildListingOrder(params)).rejects.toThrow('Token ID is required');
    });

    it('should reject zero or negative price', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '0',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: validAddress
      };

      await expect(orderManager.buildListingOrder(params)).rejects.toThrow('Price must be greater than 0');
    });

    it('should reject invalid seller address', async () => {
      const now = Math.floor(Date.now() / 1000);
      const params: ListingParams = {
        nftContract,
        tokenId: '123',
        price: '100',
        creatorToken,
        auctionEndTime: now + 3600,
        meetingStartTime: now + 86400 + 3600,
        sellerAddress: 'invalid'
      };

      await expect(orderManager.buildListingOrder(params)).rejects.toThrow('Invalid seller address');
    });
  });
});
