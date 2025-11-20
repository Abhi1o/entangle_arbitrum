/**
 * Unit tests for MarketplaceService offer query functionality
 * 
 * Tests Requirements: 6.5, 7.1
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MarketplaceService, type Offer } from '../marketplace-service';
import type { Address } from 'viem';

describe('MarketplaceService - Offer Query', () => {
  let marketplaceService: MarketplaceService;

  beforeEach(() => {
    // Get fresh instance for each test
    marketplaceService = MarketplaceService.getInstance();
    
    // Clear any cached offers
    (marketplaceService as any).currentOffers.clear();
  });

  describe('getOffers', () => {
    it('should return empty array when no offers exist for tokenId', async () => {
      const offers = await marketplaceService.getOffers('1');
      
      expect(offers).toEqual([]);
    });

    it('should return active offers for a tokenId', async () => {
      const tokenId = '1';
      const now = Math.floor(Date.now() / 1000);
      
      // Add test offers to cache
      const testOffers: Offer[] = [
        {
          offerId: '0x123',
          tokenId,
          buyer: '0xabc' as Address,
          amount: '100',
          creatorToken: '0xdef' as Address,
          expiresAt: now + 3600, // Expires in 1 hour
          active: true,
          timestamp: now - 300 // Created 5 minutes ago
        },
        {
          offerId: '0x456',
          tokenId,
          buyer: '0xghi' as Address,
          amount: '50',
          creatorToken: '0xdef' as Address,
          expiresAt: now + 7200, // Expires in 2 hours
          active: true,
          timestamp: now - 600 // Created 10 minutes ago
        }
      ];
      
      (marketplaceService as any).currentOffers.set(tokenId, testOffers);
      
      const offers = await marketplaceService.getOffers(tokenId);
      
      expect(offers).toHaveLength(2);
      expect(offers[0].offerId).toBe('0x123');
      expect(offers[1].offerId).toBe('0x456');
    });

    it('should filter out expired offers', async () => {
      const tokenId = '1';
      const now = Math.floor(Date.now() / 1000);
      
      // Add test offers with one expired
      const testOffers: Offer[] = [
        {
          offerId: '0x123',
          tokenId,
          buyer: '0xabc' as Address,
          amount: '100',
          creatorToken: '0xdef' as Address,
          expiresAt: now + 3600, // Active: expires in 1 hour
          active: true,
          timestamp: now - 300
        },
        {
          offerId: '0x456',
          tokenId,
          buyer: '0xghi' as Address,
          amount: '50',
          creatorToken: '0xdef' as Address,
          expiresAt: now - 3600, // Expired: 1 hour ago
          active: true,
          timestamp: now - 7200
        }
      ];
      
      (marketplaceService as any).currentOffers.set(tokenId, testOffers);
      
      const offers = await marketplaceService.getOffers(tokenId);
      
      // Should only return the active, non-expired offer
      expect(offers).toHaveLength(1);
      expect(offers[0].offerId).toBe('0x123');
    });

    it('should filter out inactive offers', async () => {
      const tokenId = '1';
      const now = Math.floor(Date.now() / 1000);
      
      // Add test offers with one inactive
      const testOffers: Offer[] = [
        {
          offerId: '0x123',
          tokenId,
          buyer: '0xabc' as Address,
          amount: '100',
          creatorToken: '0xdef' as Address,
          expiresAt: now + 3600,
          active: true, // Active
          timestamp: now - 300
        },
        {
          offerId: '0x456',
          tokenId,
          buyer: '0xghi' as Address,
          amount: '50',
          creatorToken: '0xdef' as Address,
          expiresAt: now + 7200,
          active: false, // Inactive (cancelled or fulfilled)
          timestamp: now - 600
        }
      ];
      
      (marketplaceService as any).currentOffers.set(tokenId, testOffers);
      
      const offers = await marketplaceService.getOffers(tokenId);
      
      // Should only return the active offer
      expect(offers).toHaveLength(1);
      expect(offers[0].offerId).toBe('0x123');
    });

    it('should sort offers by amount (highest first)', async () => {
      const tokenId = '1';
      const now = Math.floor(Date.now() / 1000);
      
      // Add test offers in random order
      const testOffers: Offer[] = [
        {
          offerId: '0x123',
          tokenId,
          buyer: '0xabc' as Address,
          amount: '50', // Lowest
          creatorToken: '0xdef' as Address,
          expiresAt: now + 3600,
          active: true,
          timestamp: now - 300
        },
        {
          offerId: '0x456',
          tokenId,
          buyer: '0xghi' as Address,
          amount: '150', // Highest
          creatorToken: '0xdef' as Address,
          expiresAt: now + 7200,
          active: true,
          timestamp: now - 600
        },
        {
          offerId: '0x789',
          tokenId,
          buyer: '0xjkl' as Address,
          amount: '100', // Middle
          creatorToken: '0xdef' as Address,
          expiresAt: now + 5400,
          active: true,
          timestamp: now - 900
        }
      ];
      
      (marketplaceService as any).currentOffers.set(tokenId, testOffers);
      
      const offers = await marketplaceService.getOffers(tokenId);
      
      // Should be sorted by amount (highest first)
      expect(offers).toHaveLength(3);
      expect(offers[0].amount).toBe('150'); // Highest
      expect(offers[0].offerId).toBe('0x456');
      expect(offers[1].amount).toBe('100'); // Middle
      expect(offers[1].offerId).toBe('0x789');
      expect(offers[2].amount).toBe('50'); // Lowest
      expect(offers[2].offerId).toBe('0x123');
    });

    it('should handle decimal amounts correctly when sorting', async () => {
      const tokenId = '1';
      const now = Math.floor(Date.now() / 1000);
      
      // Add test offers with decimal amounts
      const testOffers: Offer[] = [
        {
          offerId: '0x123',
          tokenId,
          buyer: '0xabc' as Address,
          amount: '10.5',
          creatorToken: '0xdef' as Address,
          expiresAt: now + 3600,
          active: true,
          timestamp: now - 300
        },
        {
          offerId: '0x456',
          tokenId,
          buyer: '0xghi' as Address,
          amount: '100.25',
          creatorToken: '0xdef' as Address,
          expiresAt: now + 7200,
          active: true,
          timestamp: now - 600
        },
        {
          offerId: '0x789',
          tokenId,
          buyer: '0xjkl' as Address,
          amount: '99.99',
          creatorToken: '0xdef' as Address,
          expiresAt: now + 5400,
          active: true,
          timestamp: now - 900
        }
      ];
      
      (marketplaceService as any).currentOffers.set(tokenId, testOffers);
      
      const offers = await marketplaceService.getOffers(tokenId);
      
      // Should be sorted correctly with decimal amounts
      expect(offers).toHaveLength(3);
      expect(offers[0].amount).toBe('100.25');
      expect(offers[1].amount).toBe('99.99');
      expect(offers[2].amount).toBe('10.5');
    });

    it('should return empty array on error without throwing', async () => {
      const tokenId = '1';
      
      // Simulate an error by making currentOffers throw
      vi.spyOn(marketplaceService as any, 'currentOffers', 'get').mockImplementation(() => {
        throw new Error('Test error');
      });
      
      // Should not throw, but return empty array
      const offers = await marketplaceService.getOffers(tokenId);
      
      expect(offers).toEqual([]);
    });
  });
});
