/**
 * Property-Based Tests for Listing Storage and Retrieval
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 2: Listing storage and retrieval**
 * 
 * Tests that verify listing storage and retrieval functionality works correctly.
 * Uses property-based testing to ensure that for any created listing,
 * calling getListing with the tokenId returns the listing with matching parameters.
 * 
 * **Validates: Requirements 4.5**
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { MarketplaceService, type Listing } from '../marketplace-service';
import type { Address } from 'viem';

// ============================================================================
// TEST UTILITIES AND MOCKS
// ============================================================================

/**
 * Create a mock Para client for testing
 */
function createMockParaClient() {
  const mockWalletId = 'test-wallet-id-123';
  const mockAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0'; // 42 chars
  
  return {
    findWalletId: vi.fn().mockResolvedValue(mockWalletId),
    getAddress: vi.fn().mockResolvedValue(mockAddress),
    wallets: {
      [mockWalletId]: {
        address: mockAddress,
        chainType: 'evm',
      },
    },
    signMessage: vi.fn().mockResolvedValue('0x' + '1'.repeat(130)),
    signTypedData: vi.fn().mockResolvedValue('0x' + '2'.repeat(130)),
    sendTransaction: vi.fn().mockResolvedValue({
      hash: '0x' + '3'.repeat(64),
      wait: vi.fn().mockResolvedValue({
        status: 1,
        transactionHash: '0x' + '3'.repeat(64),
      }),
    }),
    _walletCache: new Map([[mockWalletId, { address: mockAddress }]]),
  };
}

/**
 * Create a mock account data for testing
 */
function createMockAccountData() {
  return {
    address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0', // 42 chars (0x + 40 hex)
    walletId: 'test-wallet-id-123',
  };
}

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate valid Ethereum addresses (42 characters: 0x + 40 hex digits)
 */
const addressArb = fc
  .array(fc.integer({ min: 0, max: 15 }), { minLength: 40, maxLength: 40 })
  .map((bytes) => `0x${bytes.map(b => b.toString(16).padStart(1, '0')).join('')}` as Address);

/**
 * Generate valid token IDs
 */
const tokenIdArb = fc.oneof(
  fc.integer({ min: 1, max: 10000 }).map(String),
  fc.uuid()
);

/**
 * Generate valid token amounts (human-readable strings)
 */
const priceArb = fc
  .double({ min: 0.01, max: 1000000, noNaN: true })
  .map((amount) => amount.toFixed(2));

/**
 * Generate valid timestamps (future dates within 30 days)
 */
const futureTimestampArb = fc.integer({
  min: Math.floor(Date.now() / 1000) + 3600, // At least 1 hour in the future
  max: Math.floor(Date.now() / 1000) + 86400 * 30,
});

/**
 * Generate valid listing parameters
 */
const listingParamsArb = fc.record({
  tokenId: tokenIdArb,
  price: priceArb,
  creatorToken: addressArb,
  expiresAt: futureTimestampArb,
});

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Listing Storage and Retrieval', () => {
  let marketplaceService: MarketplaceService;
  let mockParaClient: any;
  let mockAccountData: any;

  beforeEach(async () => {
    // Get fresh instance for each test
    marketplaceService = MarketplaceService.getInstance();
    
    // Clear the listing cache to avoid state leakage between tests
    (marketplaceService as any).currentListings.clear();
    (marketplaceService as any).currentOffers.clear();
    
    // Create fresh mocks
    mockParaClient = createMockParaClient();
    mockAccountData = createMockAccountData();

    // Mock the SeaportService methods to avoid actual blockchain calls
    const seaportService = (marketplaceService as any).seaportService;
    
    // Mock initialize to set up wallet adapter
    vi.spyOn(seaportService, 'initialize').mockImplementation(async (paraClient: any, accountData: any) => {
      // Create a mock wallet adapter
      const mockWalletAdapter = {
        getAddress: () => mockAccountData.address as Address,
        ownsNFT: vi.fn().mockResolvedValue(true),
        isConnected: () => true,
      };
      
      (seaportService as any).walletAdapter = mockWalletAdapter;
      (seaportService as any)._isInitialized = true;
    });

    // Mock isInitialized
    vi.spyOn(seaportService, 'isInitialized').mockReturnValue(true);

    // Mock createListing to return a deterministic order hash
    vi.spyOn(seaportService, 'createListing').mockImplementation(async (params: any) => {
      // Generate a deterministic order hash based on tokenId
      const orderHash = `0x${params.tokenId.padStart(64, '0')}`;
      return orderHash;
    });

    // Initialize the marketplace service
    await marketplaceService.initialize(mockParaClient, mockAccountData);
  });

  /**
   * Property 2: Listing storage and retrieval
   * 
   * For any created listing, calling getListing with the tokenId should return
   * the listing with matching parameters.
   * 
   * This property verifies that:
   * 1. After creating a listing, it can be retrieved by tokenId
   * 2. The retrieved listing has the same tokenId as the input
   * 3. The retrieved listing has the same price as the input
   * 4. The retrieved listing has the same creatorToken as the input
   * 5. The retrieved listing has the same expiresAt as the input
   * 6. The retrieved listing has the correct seller address
   * 7. The retrieved listing is marked as active
   */
  it('Property 2: Created listings can be retrieved with matching parameters', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async ({ tokenId, price, creatorToken, expiresAt }) => {
          // Create a listing
          const receipt = await marketplaceService.createListing(
            tokenId,
            price,
            creatorToken,
            expiresAt
          );

          // Verify receipt was returned
          expect(receipt).toBeDefined();
          expect(receipt.hash).toBeDefined();

          // Retrieve the listing
          const retrievedListing = await marketplaceService.getListing(tokenId);

          // Verify listing was retrieved
          expect(retrievedListing).not.toBeNull();

          if (retrievedListing) {
            // Verify all parameters match
            expect(retrievedListing.tokenId).toBe(tokenId);
            expect(retrievedListing.price).toBe(price);
            expect(retrievedListing.creatorToken).toBe(creatorToken);
            expect(retrievedListing.expiresAt).toBe(expiresAt);
            
            // Verify seller is the connected wallet
            expect(retrievedListing.seller).toBe(mockAccountData.address);
            
            // Verify listing is active
            expect(retrievedListing.isActive).toBe(true);
            
            // Verify listingId is set (can contain hyphens for UUID-based tokenIds)
            expect(retrievedListing.listingId).toBeDefined();
            expect(retrievedListing.listingId).toMatch(/^0x[a-fA-F0-9\-]+$/);
          }

          return true;
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design doc
    );
  });

  /**
   * Property 2.1: Non-existent listings return null
   * 
   * Verifies that querying for a listing that doesn't exist returns null
   */
  it('Property 2.1: Non-existent listings return null', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        async (tokenId) => {
          // Query for a listing that was never created
          const listing = await marketplaceService.getListing(tokenId);

          // Should return null
          expect(listing).toBeNull();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 2.2: Multiple listings can be stored independently
   * 
   * Verifies that creating multiple listings doesn't interfere with each other
   */
  it('Property 2.2: Multiple listings are stored independently', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(listingParamsArb, { minLength: 2, maxLength: 10 }),
        async (listingParamsArray) => {
          // Ensure all tokenIds are unique
          const uniqueTokenIds = new Set(listingParamsArray.map(p => p.tokenId));
          if (uniqueTokenIds.size !== listingParamsArray.length) {
            // Skip this test case if tokenIds are not unique
            return true;
          }

          // Create all listings
          const createdListings: Listing[] = [];
          for (const params of listingParamsArray) {
            await marketplaceService.createListing(
              params.tokenId,
              params.price,
              params.creatorToken,
              params.expiresAt
            );

            const listing = await marketplaceService.getListing(params.tokenId);
            expect(listing).not.toBeNull();
            if (listing) {
              createdListings.push(listing);
            }
          }

          // Verify all listings can be retrieved independently
          for (let i = 0; i < listingParamsArray.length; i++) {
            const params = listingParamsArray[i];
            const listing = await marketplaceService.getListing(params.tokenId);

            expect(listing).not.toBeNull();
            if (listing) {
              expect(listing.tokenId).toBe(params.tokenId);
              expect(listing.price).toBe(params.price);
              expect(listing.creatorToken).toBe(params.creatorToken);
              expect(listing.expiresAt).toBe(params.expiresAt);
            }
          }

          return true;
        }
      ),
      { numRuns: 50 } // Fewer runs since this test creates multiple listings
    );
  });

  /**
   * Property 2.3: Listing retrieval is idempotent
   * 
   * Verifies that retrieving a listing multiple times returns the same data
   */
  it('Property 2.3: Listing retrieval is idempotent', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        fc.integer({ min: 2, max: 10 }),
        async (params, numRetrievals) => {
          // Create a listing
          await marketplaceService.createListing(
            params.tokenId,
            params.price,
            params.creatorToken,
            params.expiresAt
          );

          // Retrieve the listing multiple times
          const retrievals: (Listing | null)[] = [];
          for (let i = 0; i < numRetrievals; i++) {
            const listing = await marketplaceService.getListing(params.tokenId);
            retrievals.push(listing);
          }

          // All retrievals should return the same data
          for (const listing of retrievals) {
            expect(listing).not.toBeNull();
            if (listing) {
              expect(listing.tokenId).toBe(params.tokenId);
              expect(listing.price).toBe(params.price);
              expect(listing.creatorToken).toBe(params.creatorToken);
              expect(listing.expiresAt).toBe(params.expiresAt);
              expect(listing.seller).toBe(mockAccountData.address);
              expect(listing.isActive).toBe(true);
            }
          }

          // All listingIds should be the same
          const listingIds = retrievals
            .filter((l): l is Listing => l !== null)
            .map(l => l.listingId);
          
          const allSame = listingIds.every(id => id === listingIds[0]);
          expect(allSame).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 2.4: Listing storage preserves data types
   * 
   * Verifies that all data types are preserved correctly during storage and retrieval
   */
  it('Property 2.4: Listing storage preserves data types', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params) => {
          // Create a listing
          await marketplaceService.createListing(
            params.tokenId,
            params.price,
            params.creatorToken,
            params.expiresAt
          );

          // Retrieve the listing
          const listing = await marketplaceService.getListing(params.tokenId);

          expect(listing).not.toBeNull();
          if (listing) {
            // Verify data types
            expect(typeof listing.tokenId).toBe('string');
            expect(typeof listing.price).toBe('string');
            expect(typeof listing.creatorToken).toBe('string');
            expect(typeof listing.expiresAt).toBe('number');
            expect(typeof listing.seller).toBe('string');
            expect(typeof listing.isActive).toBe('boolean');
            expect(typeof listing.listingId).toBe('string');

            // Verify address format (addresses are 42 chars including 0x prefix)
            expect(listing.seller).toMatch(/^0x[a-fA-F0-9]+$/);
            expect(listing.seller.length).toBeGreaterThanOrEqual(42);
            expect(listing.creatorToken).toMatch(/^0x[a-fA-F0-9]+$/);
            expect(listing.listingId).toMatch(/^0x[a-fA-F0-9\-]+$/);

            // Verify numeric values
            expect(listing.expiresAt).toBeGreaterThan(0);
            expect(Number(listing.price)).toBeGreaterThan(0);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 2.5: Cancelled listings are removed from storage
   * 
   * Verifies that after cancelling a listing, it can no longer be retrieved
   */
  it('Property 2.5: Cancelled listings are removed from storage', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params) => {
          // Mock cancelListing
          const seaportService = (marketplaceService as any).seaportService;
          vi.spyOn(seaportService, 'cancelListing').mockResolvedValue({
            hash: '0x' + '4'.repeat(64),
            blockNumber: 1,
            transactionHash: '0x' + '4'.repeat(64),
          });

          // Create a listing
          await marketplaceService.createListing(
            params.tokenId,
            params.price,
            params.creatorToken,
            params.expiresAt
          );

          // Verify listing exists
          let listing = await marketplaceService.getListing(params.tokenId);
          expect(listing).not.toBeNull();

          if (listing) {
            // Cancel the listing
            await marketplaceService.cancelListing(listing.listingId);

            // Verify listing is removed
            listing = await marketplaceService.getListing(params.tokenId);
            expect(listing).toBeNull();
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 2.6: Listing storage is consistent across service instances
   * 
   * Verifies that the singleton pattern ensures consistent storage
   */
  it('Property 2.6: Listing storage is consistent across service instances', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params) => {
          // Create a listing using the first instance
          await marketplaceService.createListing(
            params.tokenId,
            params.price,
            params.creatorToken,
            params.expiresAt
          );

          // Get a new instance (should be the same singleton)
          const anotherInstance = MarketplaceService.getInstance();

          // Retrieve the listing using the new instance
          const listing = await anotherInstance.getListing(params.tokenId);

          // Should retrieve the same listing
          expect(listing).not.toBeNull();
          if (listing) {
            expect(listing.tokenId).toBe(params.tokenId);
            expect(listing.price).toBe(params.price);
            expect(listing.creatorToken).toBe(params.creatorToken);
            expect(listing.expiresAt).toBe(params.expiresAt);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
