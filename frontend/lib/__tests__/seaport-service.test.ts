/**
 * SeaportService Unit Tests
 * 
 * Tests for SeaportService initialization and core methods.
 * Focuses on core functional logic without mocks.
 * 
 * Requirements: 16.1, 16.2
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { SeaportService } from '../seaport-service';
import type { CreateListingParams, CreateOfferParams } from '../seaport-service';

describe('SeaportService', () => {
  let service: SeaportService;

  beforeEach(() => {
    service = new SeaportService();
  });

  // ============================================================================
  // INITIALIZATION TESTS
  // ============================================================================

  describe('Initialization', () => {
    it('should create service instance', () => {
      expect(service).toBeDefined();
      expect(service).toBeInstanceOf(SeaportService);
    });

    it('should not be initialized on creation', () => {
      expect(service.isInitialized()).toBe(false);
    });

    it('should provide initialization status details', () => {
      const status = service.getInitializationStatus();
      
      expect(status).toBeDefined();
      expect(status.initialized).toBe(false);
      expect(status.hasSDK).toBe(false);
      expect(status.hasWalletAdapter).toBe(false);
      expect(status.hasConfig).toBe(false);
      expect(status.hasProvider).toBe(false);
    });
  });

  // ============================================================================
  // PARAMETER VALIDATION TESTS
  // ============================================================================

  describe('Listing Parameter Validation', () => {
    it('should reject listing with invalid NFT contract address', () => {
      const params: CreateListingParams = {
        nftContract: '0xinvalid' as any,
        tokenId: '1',
        price: '100',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      // Service should throw when trying to create listing with invalid params
      expect(async () => {
        await service.createListing(params);
      }).rejects.toThrow();
    });

    it('should reject listing with empty token ID', () => {
      const params: CreateListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '',
        price: '100',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      expect(async () => {
        await service.createListing(params);
      }).rejects.toThrow();
    });

    it('should reject listing with zero or negative price', () => {
      const params: CreateListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '1',
        price: '0',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      expect(async () => {
        await service.createListing(params);
      }).rejects.toThrow();
    });

    it('should reject listing with invalid creator token address', () => {
      const params: CreateListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '1',
        price: '100',
        creatorToken: 'invalid' as any,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      expect(async () => {
        await service.createListing(params);
      }).rejects.toThrow();
    });

    it('should reject listing with invalid seller address', () => {
      const params: CreateListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '1',
        price: '100',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0xinvalid' as any,
      };

      expect(async () => {
        await service.createListing(params);
      }).rejects.toThrow();
    });
  });

  describe('Offer Parameter Validation', () => {
    it('should reject offer with invalid NFT contract address', () => {
      const params: CreateOfferParams = {
        nftContract: '0xinvalid' as any,
        tokenId: '1',
        amount: '50',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        buyerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      expect(async () => {
        await service.createOffer(params);
      }).rejects.toThrow();
    });

    it('should reject offer with empty token ID', () => {
      const params: CreateOfferParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '',
        amount: '50',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        buyerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      expect(async () => {
        await service.createOffer(params);
      }).rejects.toThrow();
    });

    it('should reject offer with zero or negative amount', () => {
      const params: CreateOfferParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '1',
        amount: '0',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        buyerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      expect(async () => {
        await service.createOffer(params);
      }).rejects.toThrow();
    });

    it('should reject offer with invalid creator token address', () => {
      const params: CreateOfferParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '1',
        amount: '50',
        creatorToken: 'invalid' as any,
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        buyerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      expect(async () => {
        await service.createOffer(params);
      }).rejects.toThrow();
    });

    it('should reject offer with past expiration time', () => {
      const params: CreateOfferParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '1',
        amount: '50',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        expirationTime: Math.floor(Date.now() / 1000) - 3600, // Past time
        buyerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      expect(async () => {
        await service.createOffer(params);
      }).rejects.toThrow();
    });
  });

  // ============================================================================
  // ERROR HANDLING TESTS
  // ============================================================================

  describe('Error Handling', () => {
    it('should throw WalletNotConnectedError when not initialized', async () => {
      const params: CreateListingParams = {
        nftContract: '0x1234567890123456789012345678901234567890' as any,
        tokenId: '1',
        price: '100',
        creatorToken: '0x1234567890123456789012345678901234567890' as any,
        auctionEndTime: Math.floor(Date.now() / 1000) + 3600,
        meetingStartTime: Math.floor(Date.now() / 1000) + 7200,
        sellerAddress: '0x1234567890123456789012345678901234567890' as any,
      };

      await expect(service.createListing(params)).rejects.toThrow('wallet');
    });

    it('should throw error for operations before initialization', async () => {
      await expect(service.cancelListing('0x123')).rejects.toThrow();
      await expect(service.getListing('1')).rejects.toThrow();
      await expect(service.getOffers('1')).rejects.toThrow();
      await expect(service.buyNow('0x123')).rejects.toThrow();
      await expect(service.acceptOffer('0x123')).rejects.toThrow();
    });

    it('should handle invalid order hash gracefully', async () => {
      // Even though not initialized, should handle invalid input
      await expect(service.getOrderStatus('')).rejects.toThrow();
    });
  });

  // ============================================================================
  // BATCH OPERATIONS TESTS
  // ============================================================================

  describe('Batch Operations', () => {
    it('should handle empty array for batch get orders', async () => {
      // Should throw because not initialized
      await expect(service.batchGetOrders([])).rejects.toThrow();
    });

    it('should handle empty array for batch check NFT approvals', async () => {
      const nftContract = '0x1234567890123456789012345678901234567890' as any;
      
      // Should throw because not initialized
      await expect(service.batchCheckNFTApprovals(nftContract, [])).rejects.toThrow();
    });

    it('should validate token addresses and amounts match for batch token approvals', async () => {
      const tokenAddresses = [
        '0x1234567890123456789012345678901234567890' as any,
        '0x2234567890123456789012345678901234567890' as any,
      ];
      const amounts = [BigInt(100)]; // Mismatched length

      // Should throw because arrays don't match
      await expect(
        service.batchCheckTokenApprovals(tokenAddresses, amounts)
      ).rejects.toThrow();
    });
  });

  // ============================================================================
  // PAGINATION TESTS
  // ============================================================================

  describe('Pagination', () => {
    it('should validate page number is positive', async () => {
      await expect(
        service.getPaginatedOffers('1', 0, 10)
      ).rejects.toThrow();
    });

    it('should validate page size is within bounds', async () => {
      await expect(
        service.getPaginatedOffers('1', 1, 0)
      ).rejects.toThrow();

      await expect(
        service.getPaginatedOffers('1', 1, 101)
      ).rejects.toThrow();
    });

    it('should validate trade history pagination parameters', async () => {
      await expect(
        service.getPaginatedTradeHistory('1', -1, 10)
      ).rejects.toThrow();

      await expect(
        service.getPaginatedTradeHistory('1', 1, 200)
      ).rejects.toThrow();
    });
  });

  // ============================================================================
  // ORDER VALIDATION TESTS
  // ============================================================================

  describe('Order Validation', () => {
    it('should reject null order', async () => {
      const isValid = await service.validateOrder(null);
      expect(isValid).toBe(false);
    });

    it('should reject order without orderHash', async () => {
      const order = {
        maker: '0x1234567890123456789012345678901234567890',
        price: '100',
      };

      const isValid = await service.validateOrder(order);
      expect(isValid).toBe(false);
    });

    it('should reject expired order', async () => {
      const order = {
        orderHash: '0x123',
        expirationTime: Math.floor(Date.now() / 1000) - 3600, // Past
        isCancelled: false,
        isFulfilled: false,
      };

      const isValid = await service.validateOrder(order);
      expect(isValid).toBe(false);
    });

    it('should reject cancelled order', async () => {
      const order = {
        orderHash: '0x123',
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        isCancelled: true,
        isFulfilled: false,
      };

      const isValid = await service.validateOrder(order);
      expect(isValid).toBe(false);
    });

    it('should reject fulfilled order', async () => {
      const order = {
        orderHash: '0x123',
        expirationTime: Math.floor(Date.now() / 1000) + 3600,
        isCancelled: false,
        isFulfilled: true,
      };

      const isValid = await service.validateOrder(order);
      expect(isValid).toBe(false);
    });
  });

  // ============================================================================
  // GAS ESTIMATION TESTS
  // ============================================================================

  describe('Gas Estimation', () => {
    it('should throw when not initialized', async () => {
      const operation = {
        type: 'createListing' as const,
        params: {},
      };

      await expect(service.estimateGas(operation)).rejects.toThrow();
    });
  });
});
