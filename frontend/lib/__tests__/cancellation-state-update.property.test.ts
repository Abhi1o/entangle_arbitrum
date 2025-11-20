/**
 * Property-Based Tests for Cancellation State Update
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 11: Cancellation state update**
 * 
 * Tests that verify cancellation properly updates state. Uses property-based testing
 * to ensure that for any successfully canceled order, subsequent queries for that order
 * should not return it in active listings or offers.
 * 
 * **Validates: Requirements 8.5**
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import fc from 'fast-check';
import { MarketplaceService } from '../marketplace-service';
import type { Address } from 'viem';

// ============================================================================
// TEST UTILITIES AND MOCKS
// ============================================================================

/**
 * Create a mock Seaport service for testing
 */
function createMockSeaportService() {
  return {
    isInitialized: vi.fn().mockReturnValue(true),
    cancelListing: vi.fn().mockResolvedValue({
      hash: '0x' + '3'.repeat(64),
      blockNumber: 1000001,
      transactionHash: '0x' + '3'.repeat(64),
    }),
    cancelOffer: vi.fn().mockResolvedValue({
      hash: '0x' + '4'.repeat(64),
      blockNumber: 1000002,
      transactionHash: '0x' + '4'.repeat(64),
    }),
    walletAdapter: {
      getAddress: vi.fn().mockReturnValue('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb' as Address),
    },
  };
}

/**
 * Setup mocks for marketplace service testing
 */
function setupMarketplaceMocks(
  marketplaceService: MarketplaceService,
  userAddress: Address
) {
  const mockSeaportService = createMockSeaportService();
  mockSeaportService.walletAdapter.getAddress = vi.fn().mockReturnValue(userAddress);

  // Inject mocks into service
  (marketplaceService as any)._isInitialized = true;
  (marketplaceService as any).seaportService = mockSeaportService;

  return { mockSeaportService };
}

// ============================================================================
// PROPERTY-BASED TEST GENERATORS
// ============================================================================

/**
 * Generator for valid Ethereum addresses
 */
const addressArb = fc
  .array(fc.integer({ min: 0, max: 255 }), { minLength: 20, maxLength: 20 })
  .filter((bytes) => bytes.some(b => b !== 0))
  .map((bytes) => `0x${bytes.map(b => b.toString(16).padStart(2, '0')).join('')}` as Address);

/**
 * Generator for token IDs
 */
const tokenIdArb = fc.oneof(
  fc.integer({ min: 1, max: 10000 }).map(String),
  fc.uuid()
);

/**
 * Generator for order hashes (64 hex characters)
 */
const orderHashArb = fc
  .array(fc.integer({ min: 0, max: 255 }), { minLength: 32, maxLength: 32 })
  .map((bytes) => `0x${bytes.map(b => b.toString(16).padStart(2, '0')).join('')}`);

/**
 * Generator for listing amounts (in human-readable format)
 */
const amountArb = fc.double({ min: 0.01, max: 1000, noNaN: true, noDefaultInfinity: true })
  .map(amount => amount.toFixed(2));

/**
 * Generator for future timestamps (within next 30 days)
 */
const futureTimestampArb = fc.integer({
  min: Math.floor(Date.now() / 1000),
  max: Math.floor(Date.now() / 1000) + 86400 * 30
});

/**
 * Generator for listing parameters
 */
const listingArb = fc.record({
  listingId: orderHashArb,
  tokenId: tokenIdArb,
  seller: addressArb,
  price: amountArb,
  creatorToken: addressArb,
  expiresAt: futureTimestampArb,
  isActive: fc.constant(true),
});

/**
 * Generator for offer parameters
 */
const offerArb = fc.record({
  offerId: orderHashArb,
  tokenId: tokenIdArb,
  buyer: addressArb,
  amount: amountArb,
  creatorToken: addressArb,
  expiresAt: futureTimestampArb,
  active: fc.constant(true),
});

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property 11: Cancellation State Update', () => {
  let marketplaceService: MarketplaceService;

  beforeEach(() => {
    vi.clearAllMocks();
    marketplaceService = MarketplaceService.getInstance();
    // Clear any existing listings and offers
    (marketplaceService as any).currentListings.clear();
    (marketplaceService as any).currentOffers.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * Property 11: Cancellation state update
   * 
   * For any successfully canceled order, subsequent queries for that order
   * should not return it in active listings or offers.
   * 
   * **Validates: Requirements 8.5**
   */
  it('Property 11: Cancelled listings are not returned by getListing', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        async (listing) => {
          // Setup: Use the seller's address as the user
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, listing.seller);

          // Setup: Add listing to cache
          (marketplaceService as any).currentListings.set(listing.tokenId, listing);

          // Verify: Listing exists before cancellation
          const listingBefore = await marketplaceService.getListing(listing.tokenId);
          expect(listingBefore).not.toBeNull();
          expect(listingBefore?.listingId).toBe(listing.listingId);

          // Execute: Cancel listing
          await marketplaceService.cancelListing(listing.listingId);

          // Verify: Listing is removed from state
          const listingAfter = await marketplaceService.getListing(listing.tokenId);
          expect(listingAfter).toBeNull();

          return true;
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design doc
    );
  });

  /**
   * Property 11.1: Cancelled offers are not returned by getOffers
   * 
   * Verifies that after cancelling an offer, it no longer appears in the
   * offers array for that NFT.
   */
  it('Property 11.1: Cancelled offers are not returned by getOffers', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        async (offer) => {
          // Setup: Use the buyer's address as the user
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, offer.buyer);

          // Setup: Add offer to cache
          (marketplaceService as any).currentOffers.set(offer.tokenId, [offer]);

          // Verify: Offer exists before cancellation
          const offersBefore = await marketplaceService.getOffers(offer.tokenId);
          expect(offersBefore.length).toBe(1);
          expect(offersBefore[0].offerId).toBe(offer.offerId);

          // Execute: Cancel offer
          await marketplaceService.cancelOffer(offer.tokenId, offer.offerId);

          // Verify: Offer is removed from state
          const offersAfter = await marketplaceService.getOffers(offer.tokenId);
          expect(offersAfter.length).toBe(0);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 11.2: Multiple offers - only cancelled offer is removed
   * 
   * Verifies that when cancelling one offer among multiple offers for the same NFT,
   * only the cancelled offer is removed while others remain.
   */
  it('Property 11.2: Only cancelled offer is removed from multiple offers', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        fc.array(offerArb, { minLength: 2, maxLength: 5 }),
        fc.integer({ min: 0, max: 4 }), // Index of offer to cancel
        async (tokenId, offers, cancelIndex) => {
          // Ensure we have a valid cancel index
          if (cancelIndex >= offers.length) {
            return true; // Skip this iteration
          }

          // Setup: All offers have the same tokenId and buyer
          const buyer = offers[0].buyer;
          const modifiedOffers = offers.map(o => ({ ...o, tokenId, buyer }));
          
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, buyer);

          // Setup: Add all offers to cache
          (marketplaceService as any).currentOffers.set(tokenId, [...modifiedOffers]);

          // Verify: All offers exist before cancellation
          const offersBefore = await marketplaceService.getOffers(tokenId);
          expect(offersBefore.length).toBe(modifiedOffers.length);

          // Execute: Cancel one specific offer
          const offerToCancel = modifiedOffers[cancelIndex];
          await marketplaceService.cancelOffer(tokenId, offerToCancel.offerId);

          // Verify: Only the cancelled offer is removed
          const offersAfter = await marketplaceService.getOffers(tokenId);
          expect(offersAfter.length).toBe(modifiedOffers.length - 1);

          // Verify: The cancelled offer is not in the results
          const cancelledOfferFound = offersAfter.find(o => o.offerId === offerToCancel.offerId);
          expect(cancelledOfferFound).toBeUndefined();

          // Verify: All other offers are still present
          for (let i = 0; i < modifiedOffers.length; i++) {
            if (i !== cancelIndex) {
              const otherOffer = modifiedOffers[i];
              const found = offersAfter.find(o => o.offerId === otherOffer.offerId);
              expect(found).toBeDefined();
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 11.3: Listing cancellation is idempotent for state
   * 
   * Verifies that attempting to query a cancelled listing multiple times
   * consistently returns null.
   */
  it('Property 11.3: Cancelled listing queries consistently return null', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        fc.integer({ min: 2, max: 10 }), // Number of query attempts
        async (listing, numQueries) => {
          // Setup
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, listing.seller);
          (marketplaceService as any).currentListings.set(listing.tokenId, listing);

          // Execute: Cancel listing
          await marketplaceService.cancelListing(listing.listingId);

          // Verify: Multiple queries all return null
          for (let i = 0; i < numQueries; i++) {
            const result = await marketplaceService.getListing(listing.tokenId);
            expect(result).toBeNull();
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 11.4: Offer cancellation is idempotent for state
   * 
   * Verifies that attempting to query cancelled offers multiple times
   * consistently returns an empty array (or array without the cancelled offer).
   */
  it('Property 11.4: Cancelled offer queries consistently exclude cancelled offer', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        fc.integer({ min: 2, max: 10 }), // Number of query attempts
        async (offer, numQueries) => {
          // Setup
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, offer.buyer);
          (marketplaceService as any).currentOffers.set(offer.tokenId, [offer]);

          // Execute: Cancel offer
          await marketplaceService.cancelOffer(offer.tokenId, offer.offerId);

          // Verify: Multiple queries all exclude the cancelled offer
          for (let i = 0; i < numQueries; i++) {
            const offers = await marketplaceService.getOffers(offer.tokenId);
            const found = offers.find(o => o.offerId === offer.offerId);
            expect(found).toBeUndefined();
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 11.5: Cancellation removes listing even if not initially in cache
   * 
   * Verifies that cancellation proceeds and subsequent queries return null
   * even when the listing wasn't in the cache initially.
   */
  it('Property 11.5: Cancellation works for listings not in cache', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        async (listing) => {
          // Setup: Don't add listing to cache
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, listing.seller);

          // Execute: Cancel listing (not in cache)
          await marketplaceService.cancelListing(listing.listingId);

          // Verify: Seaport was called
          expect(mockSeaportService.cancelListing).toHaveBeenCalledWith(listing.listingId);

          // Verify: Query returns null (listing not in cache)
          const result = await marketplaceService.getListing(listing.tokenId);
          expect(result).toBeNull();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 11.6: State update happens after successful cancellation
   * 
   * Verifies that state is only updated after the cancellation transaction
   * succeeds (not before).
   */
  it('Property 11.6: State updated only after successful cancellation', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        async (listing) => {
          // Setup
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, listing.seller);
          (marketplaceService as any).currentListings.set(listing.tokenId, listing);

          // Mock cancelListing to allow us to check state during execution
          let stateCheckedDuringExecution = false;
          mockSeaportService.cancelListing.mockImplementation(async (listingId: string) => {
            // Check state during execution (before completion)
            const listingDuringExecution = (marketplaceService as any).currentListings.get(listing.tokenId);
            stateCheckedDuringExecution = true;
            
            // State should still exist during execution
            expect(listingDuringExecution).toBeDefined();
            
            // Return successful receipt
            return {
              hash: '0x' + '3'.repeat(64),
              blockNumber: 1000001,
              transactionHash: '0x' + '3'.repeat(64),
            };
          });

          // Execute: Cancel listing
          await marketplaceService.cancelListing(listing.listingId);

          // Verify: State check happened during execution
          expect(stateCheckedDuringExecution).toBe(true);

          // Verify: State is updated after completion
          const listingAfter = await marketplaceService.getListing(listing.tokenId);
          expect(listingAfter).toBeNull();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 11.7: Failed cancellation does not update state
   * 
   * Verifies that if cancellation fails, the listing/offer remains in state.
   */
  it('Property 11.7: Failed cancellation preserves state', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        async (listing) => {
          // Setup
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, listing.seller);
          (marketplaceService as any).currentListings.set(listing.tokenId, listing);

          // Mock cancelListing to fail
          mockSeaportService.cancelListing.mockRejectedValue(new Error('Transaction failed'));

          // Execute: Attempt to cancel listing (should fail)
          let errorThrown = false;
          try {
            await marketplaceService.cancelListing(listing.listingId);
          } catch (error) {
            errorThrown = true;
          }

          // Verify: Error was thrown
          expect(errorThrown).toBe(true);

          // Verify: State is preserved (listing still exists)
          const listingAfter = await marketplaceService.getListing(listing.tokenId);
          expect(listingAfter).not.toBeNull();
          expect(listingAfter?.listingId).toBe(listing.listingId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 11.8: Cancelling different listings doesn't affect each other
   * 
   * Verifies that cancelling one listing doesn't remove other listings.
   */
  it('Property 11.8: Cancelling one listing preserves other listings', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(listingArb, { minLength: 2, maxLength: 5 }),
        fc.integer({ min: 0, max: 4 }), // Index of listing to cancel
        async (listings, cancelIndex) => {
          // Ensure we have a valid cancel index
          if (cancelIndex >= listings.length) {
            return true; // Skip this iteration
          }

          // Setup: All listings have the same seller
          const seller = listings[0].seller;
          const modifiedListings = listings.map(l => ({ ...l, seller }));
          
          const { mockSeaportService } = setupMarketplaceMocks(marketplaceService, seller);

          // Setup: Add all listings to cache (each with unique tokenId)
          for (const listing of modifiedListings) {
            (marketplaceService as any).currentListings.set(listing.tokenId, listing);
          }

          // Execute: Cancel one specific listing
          const listingToCancel = modifiedListings[cancelIndex];
          await marketplaceService.cancelListing(listingToCancel.listingId);

          // Verify: The cancelled listing is removed
          const cancelledListing = await marketplaceService.getListing(listingToCancel.tokenId);
          expect(cancelledListing).toBeNull();

          // Verify: All other listings are still present
          for (let i = 0; i < modifiedListings.length; i++) {
            if (i !== cancelIndex) {
              const otherListing = modifiedListings[i];
              const found = await marketplaceService.getListing(otherListing.tokenId);
              expect(found).not.toBeNull();
              expect(found?.listingId).toBe(otherListing.listingId);
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
