/**
 * Cancellation Functionality Tests
 * 
 * Tests for task 11: Implement cancellation functionality
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MarketplaceService, MarketplaceErrorCode } from '../marketplace-service';

// Mock the SeaportService
vi.mock('../seaport-service', () => {
  return {
    SeaportService: class MockSeaportService {
      isInitialized() {
        return true;
      }
      async cancelListing() {
        return {
          hash: '0xmockhash',
          blockNumber: 12345,
          transactionHash: '0xmockhash'
        };
      }
      async cancelOffer() {
        return {
          hash: '0xmockhash',
          blockNumber: 12345,
          transactionHash: '0xmockhash'
        };
      }
    }
  };
});

describe('Cancellation Functionality', () => {
  let marketplaceService: MarketplaceService;
  let mockSeaportService: any;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    
    // Get marketplace service instance
    marketplaceService = MarketplaceService.getInstance();
    
    // Clear caches
    (marketplaceService as any).currentListings.clear();
    (marketplaceService as any).currentOffers.clear();
    
    // Access the seaportService to mock it
    mockSeaportService = (marketplaceService as any).seaportService;
    
    // Spy on the methods
    vi.spyOn(mockSeaportService, 'cancelListing');
    vi.spyOn(mockSeaportService, 'cancelOffer');
    
    // Mock wallet adapter
    (marketplaceService as any).seaportService.walletAdapter = {
      getAddress: vi.fn().mockReturnValue('0x1234567890123456789012345678901234567890')
    };
    
    // Mark as initialized
    (marketplaceService as any)._isInitialized = true;
  });

  describe('cancelListing', () => {
    it('should successfully cancel a listing when user is the creator', async () => {
      // Arrange
      const listingId = '0xlistinghash';
      const tokenId = '1';
      const sellerAddress = '0x1234567890123456789012345678901234567890';
      
      // Add listing to cache
      (marketplaceService as any).currentListings.set(tokenId, {
        listingId,
        tokenId,
        seller: sellerAddress,
        price: '100',
        creatorToken: '0xtoken',
        expiresAt: Date.now() / 1000 + 3600,
        isActive: true
      });

      // Act
      const receipt = await marketplaceService.cancelListing(listingId);

      // Assert
      expect(receipt).toBeDefined();
      expect(receipt.hash).toBe('0xmockhash');
      expect(mockSeaportService.cancelListing).toHaveBeenCalledWith(listingId);
      
      // Verify listing was removed from cache
      const cachedListing = (marketplaceService as any).currentListings.get(tokenId);
      expect(cachedListing).toBeUndefined();
    });

    it('should throw error when user is not the listing creator', async () => {
      // Arrange
      const listingId = '0xlistinghash';
      const tokenId = '1';
      const differentSellerAddress = '0x9999999999999999999999999999999999999999';
      
      // Add listing to cache with different seller
      (marketplaceService as any).currentListings.set(tokenId, {
        listingId,
        tokenId,
        seller: differentSellerAddress,
        price: '100',
        creatorToken: '0xtoken',
        expiresAt: Date.now() / 1000 + 3600,
        isActive: true
      });

      // Act & Assert
      await expect(marketplaceService.cancelListing(listingId)).rejects.toThrow();
      
      // Verify SeaportService was not called
      expect(mockSeaportService.cancelListing).not.toHaveBeenCalled();
    });

    it('should proceed with cancellation when listing not in cache', async () => {
      // Arrange
      const listingId = '0xlistinghash';

      // Act
      const receipt = await marketplaceService.cancelListing(listingId);

      // Assert
      expect(receipt).toBeDefined();
      expect(mockSeaportService.cancelListing).toHaveBeenCalledWith(listingId);
    });
  });

  describe('cancelOffer', () => {
    it('should successfully cancel an offer when user is the creator', async () => {
      // Arrange
      const offerId = '0xofferhash';
      const tokenId = '1';
      const buyerAddress = '0x1234567890123456789012345678901234567890';
      
      // Add offer to cache
      (marketplaceService as any).currentOffers.set(tokenId, [{
        offerId,
        tokenId,
        buyer: buyerAddress,
        amount: '50',
        creatorToken: '0xtoken',
        expiresAt: Date.now() / 1000 + 3600,
        active: true
      }]);

      // Act
      const receipt = await marketplaceService.cancelOffer(tokenId, offerId);

      // Assert
      expect(receipt).toBeDefined();
      expect(receipt.hash).toBe('0xmockhash');
      expect(mockSeaportService.cancelOffer).toHaveBeenCalledWith(offerId);
      
      // Verify offer was removed from cache
      const cachedOffers = (marketplaceService as any).currentOffers.get(tokenId);
      expect(cachedOffers).toHaveLength(0);
    });

    it('should throw error when user is not the offer creator', async () => {
      // Arrange
      const offerId = '0xofferhash';
      const tokenId = '1';
      const differentBuyerAddress = '0x9999999999999999999999999999999999999999';
      
      // Add offer to cache with different buyer
      (marketplaceService as any).currentOffers.set(tokenId, [{
        offerId,
        tokenId,
        buyer: differentBuyerAddress,
        amount: '50',
        creatorToken: '0xtoken',
        expiresAt: Date.now() / 1000 + 3600,
        active: true
      }]);

      // Act & Assert
      await expect(marketplaceService.cancelOffer(tokenId, offerId)).rejects.toThrow();
      
      // Verify SeaportService was not called
      expect(mockSeaportService.cancelOffer).not.toHaveBeenCalled();
    });

    it('should proceed with cancellation when offer not in cache', async () => {
      // Arrange
      const offerId = '0xofferhash';
      const tokenId = '1';

      // Act
      const receipt = await marketplaceService.cancelOffer(tokenId, offerId);

      // Assert
      expect(receipt).toBeDefined();
      expect(mockSeaportService.cancelOffer).toHaveBeenCalledWith(offerId);
    });
  });
});
