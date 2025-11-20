/**
 * Tests for Listing Query Functionality
 * 
 * Task 6: Implement listing query functionality
 * Subtask 6.1: Implement getListing method
 * 
 * Requirements: 4.5, 5.1
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MarketplaceService, type Listing } from '../marketplace-service';

describe('Listing Query Functionality', () => {
  let marketplaceService: MarketplaceService;

  beforeEach(() => {
    // Get fresh instance for each test
    marketplaceService = MarketplaceService.getInstance();
  });

  describe('getListing method', () => {
    it('should return null when no listing exists', async () => {
      // Test with a token ID that doesn't have a listing
      const listing = await marketplaceService.getListing('nonexistent-token');
      
      expect(listing).toBeNull();
    });

    it('should return listing from cache when available', async () => {
      // Create a mock listing
      const mockListing: Listing = {
        listingId: '0x123',
        tokenId: '1',
        seller: '0xabc' as `0x${string}`,
        price: '100',
        creatorToken: '0xdef' as `0x${string}`,
        expiresAt: Math.floor(Date.now() / 1000) + 3600,
        isActive: true
      };

      // Manually add to cache (simulating a previous createListing call)
      (marketplaceService as any).currentListings.set('1', mockListing);

      // Query the listing
      const listing = await marketplaceService.getListing('1');

      // Verify it returns the cached listing
      expect(listing).not.toBeNull();
      expect(listing?.listingId).toBe('0x123');
      expect(listing?.tokenId).toBe('1');
      expect(listing?.seller).toBe('0xabc');
      expect(listing?.price).toBe('100');
      expect(listing?.isActive).toBe(true);
    });

    it('should handle errors gracefully and return null', async () => {
      // Mock the seaportService to throw an error
      const mockSeaportService = {
        isInitialized: () => true,
        getListing: vi.fn().mockRejectedValue(new Error('Network error'))
      };

      (marketplaceService as any).seaportService = mockSeaportService;
      (marketplaceService as any)._isInitialized = true;

      // Query should not throw, but return null
      const listing = await marketplaceService.getListing('error-token');
      
      expect(listing).toBeNull();
    });

    it('should query from Seaport when not in cache', async () => {
      // Mock the seaportService to return a listing
      const mockSeaportOrder = {
        orderHash: '0x456',
        tokenId: '2',
        maker: '0xdef' as `0x${string}`,
        price: '200',
        paymentToken: '0xghi' as `0x${string}`,
        expirationTime: Math.floor(Date.now() / 1000) + 7200,
        isActive: true,
        isFulfilled: false,
        isCancelled: false,
        side: 'sell' as const,
        tokenAddress: '0xnft' as `0x${string}`,
        createdAt: Math.floor(Date.now() / 1000)
      };

      const mockSeaportService = {
        isInitialized: () => true,
        getListing: vi.fn().mockResolvedValue(mockSeaportOrder)
      };

      (marketplaceService as any).seaportService = mockSeaportService;
      (marketplaceService as any)._isInitialized = true;

      // Query the listing (not in cache)
      const listing = await marketplaceService.getListing('2');

      // Verify it queries from Seaport and caches the result
      expect(mockSeaportService.getListing).toHaveBeenCalledWith('2');
      expect(listing).not.toBeNull();
      expect(listing?.listingId).toBe('0x456');
      expect(listing?.tokenId).toBe('2');
      expect(listing?.seller).toBe('0xdef');
      expect(listing?.price).toBe('200');
      expect(listing?.isActive).toBe(true);

      // Verify it was cached
      const cachedListing = (marketplaceService as any).currentListings.get('2');
      expect(cachedListing).toBeDefined();
      expect(cachedListing.listingId).toBe('0x456');
    });

    it('should return null when Seaport returns inactive order', async () => {
      // Mock the seaportService to return an inactive order
      const mockSeaportOrder = {
        orderHash: '0x789',
        tokenId: '3',
        maker: '0xjkl' as `0x${string}`,
        price: '300',
        paymentToken: '0xmno' as `0x${string}`,
        expirationTime: Math.floor(Date.now() / 1000) + 7200,
        isActive: false, // Inactive
        isFulfilled: true,
        isCancelled: false,
        side: 'sell' as const,
        tokenAddress: '0xnft' as `0x${string}`,
        createdAt: Math.floor(Date.now() / 1000)
      };

      const mockSeaportService = {
        isInitialized: () => true,
        getListing: vi.fn().mockResolvedValue(mockSeaportOrder)
      };

      (marketplaceService as any).seaportService = mockSeaportService;
      (marketplaceService as any)._isInitialized = true;

      // Query the listing
      const listing = await marketplaceService.getListing('3');

      // Should return null for inactive orders
      expect(listing).toBeNull();
    });
  });
});
