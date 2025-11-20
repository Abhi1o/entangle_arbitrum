/**
 * Property-Based Tests for Offer Acceptance Approval Flow
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 8: Offer acceptance approval flow**
 * 
 * Tests that verify the offer acceptance approval flow works correctly across all scenarios.
 * Uses property-based testing to ensure that when accepting an offer, if the NFT is not
 * approved for Seaport, the system properly requests NFT approval before attempting
 * to fulfill the offer.
 * 
 * **Validates: Requirements 7.3**
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import fc from 'fast-check';
import { MarketplaceService, type Offer, MarketplaceErrorCode } from '../marketplace-service';
import type { Address } from 'viem';

// Mock ethers module
vi.mock('ethers', async () => {
  const actual = await vi.importActual<typeof import('ethers')>('ethers');
  return {
    ...actual,
    ethers: {
      ...actual.ethers,
      Contract: vi.fn(),
    },
  };
});

// Import ethers after mocking
const { ethers } = await import('ethers');

// ============================================================================
// TEST UTILITIES AND MOCKS
// ============================================================================

/**
 * Create a mock provider for testing
 */
function createMockProvider() {
  return {
    getNetwork: vi.fn().mockResolvedValue({
      chainId: BigInt(43113),
      name: 'avalanche-fuji',
    }),
    getBalance: vi.fn().mockResolvedValue(ethers.parseEther('10')),
    getCode: vi.fn().mockResolvedValue('0x'),
    call: vi.fn().mockResolvedValue('0x'),
    getBlockNumber: vi.fn().mockResolvedValue(1000000),
  };
}

/**
 * Create a mock wallet adapter for testing
 */
function createMockWalletAdapter(
  address: Address,
  ownsNFT: boolean,
  nftApproved: boolean
) {
  return {
    getAddress: vi.fn().mockReturnValue(address),
    ownsNFT: vi.fn().mockResolvedValue(ownsNFT),
    checkNFTApproval: vi.fn().mockResolvedValue(nftApproved),
    approveNFT: vi.fn().mockResolvedValue({
      hash: '0x' + '3'.repeat(64),
      blockNumber: 1000001,
      transactionHash: '0x' + '3'.repeat(64),
      wait: vi.fn().mockResolvedValue({
        status: 1,
        transactionHash: '0x' + '3'.repeat(64),
      }),
    }),
  };
}

/**
 * Create a mock Seaport service for testing
 */
function createMockSeaportService() {
  return {
    isInitialized: vi.fn().mockReturnValue(true),
    acceptOffer: vi.fn().mockResolvedValue({
      hash: '0x' + '5'.repeat(64),
      blockNumber: 1000002,
      transactionHash: '0x' + '5'.repeat(64),
    }),
  };
}

// ============================================================================
// TEST HELPER FUNCTIONS
// ============================================================================

/**
 * Setup mocks for marketplace service testing
 */
function setupMarketplaceMocks(
  marketplaceService: MarketplaceService,
  sellerAddress: Address,
  ownsNFT: boolean,
  nftApproved: boolean
) {
  const mockProvider = createMockProvider();
  const mockWalletAdapter = createMockWalletAdapter(
    sellerAddress,
    ownsNFT,
    nftApproved
  );
  const mockSeaportService = createMockSeaportService();

  // Inject mocks into service
  (marketplaceService as any)._isInitialized = true;
  (marketplaceService as any).seaportService = mockSeaportService;
  (marketplaceService as any).seaportService.walletAdapter = mockWalletAdapter;
  (marketplaceService as any).seaportService.provider = mockProvider;
  (marketplaceService as any).seaportService.config = {
    seaportAddress: '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC' as Address,
  };

  return { mockWalletAdapter, mockSeaportService };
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
 * Generator for offer amounts (in human-readable format)
 */
const offerAmountArb = fc.double({ min: 0.01, max: 1000, noNaN: true, noDefaultInfinity: true })
  .map(amount => amount.toFixed(2));

/**
 * Generator for future timestamps (within next 30 days)
 */
const futureTimestampArb = fc.integer({
  min: Math.floor(Date.now() / 1000),
  max: Math.floor(Date.now() / 1000) + 86400 * 30
});

/**
 * Generator for order hashes (64 hex characters)
 */
const orderHashArb = fc
  .array(fc.integer({ min: 0, max: 255 }), { minLength: 32, maxLength: 32 })
  .map((bytes) => `0x${bytes.map(b => b.toString(16).padStart(2, '0')).join('')}`);

/**
 * Generator for offer parameters
 */
const offerArb = fc.record({
  offerId: orderHashArb,
  tokenId: tokenIdArb,
  buyer: addressArb,
  amount: offerAmountArb,
  creatorToken: addressArb,
  expiresAt: futureTimestampArb,
  active: fc.constant(true),
});

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property 8: Offer Acceptance Approval Flow', () => {
  let marketplaceService: MarketplaceService;

  beforeEach(() => {
    vi.clearAllMocks();
    marketplaceService = MarketplaceService.getInstance();
    // Clear any existing offers
    (marketplaceService as any).currentOffers.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * Property 8: Offer acceptance approval flow
   * 
   * For any offer acceptance where the NFT is not approved for Seaport,
   * the system should request NFT approval before attempting fulfillment.
   * 
   * **Validates: Requirements 7.3**
   */
  it('Property 8: System requests NFT approval when not approved', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb, // seller address
        async (offer, sellerAddress) => {
          // Setup: Create offer in marketplace
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          // Setup mocks with NFT NOT approved
          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            sellerAddress,
            true, // owns NFT
            false // NFT NOT approved
          );

          // Execute: Accept offer
          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          // Verify: NFT approval was requested
          expect(mockWalletAdapter.checkNFTApproval).toHaveBeenCalled();
          expect(mockWalletAdapter.approveNFT).toHaveBeenCalled();
          
          // Verify: Offer acceptance proceeded after approval
          expect(mockSeaportService.acceptOffer).toHaveBeenCalledWith(offer.offerId);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.1: No approval requested when NFT is already approved
   * 
   * For any offer acceptance where the NFT is already approved for Seaport,
   * the system should NOT request approval and proceed directly to fulfillment.
   */
  it('Property 8.1: No approval requested when NFT already approved', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        async (offer, sellerAddress) => {
          // Setup: Create offer in marketplace
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          // Setup mocks with NFT already approved
          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            sellerAddress,
            true, // owns NFT
            true // NFT already approved
          );

          // Execute: Accept offer
          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          // Verify: NFT approval check was performed
          expect(mockWalletAdapter.checkNFTApproval).toHaveBeenCalled();
          
          // Verify: NFT approval was NOT requested (already approved)
          expect(mockWalletAdapter.approveNFT).not.toHaveBeenCalled();
          
          // Verify: Offer acceptance proceeded without approval
          expect(mockSeaportService.acceptOffer).toHaveBeenCalledWith(offer.offerId);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.2: Approval is requested for Seaport contract
   * 
   * For any offer acceptance requiring approval, the approval should be
   * granted specifically to the Seaport contract address.
   */
  it('Property 8.2: Approval is granted to Seaport contract', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        async (offer, sellerAddress) => {
          // Setup: Create offer in marketplace
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          // Setup mocks with NFT NOT approved
          const { mockWalletAdapter } = setupMarketplaceMocks(
            marketplaceService,
            sellerAddress,
            true, // owns NFT
            false // NFT NOT approved
          );

          // Execute: Accept offer
          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          // Verify: Approval was requested with correct parameters
          expect(mockWalletAdapter.approveNFT).toHaveBeenCalledWith(
            expect.any(String), // NFT contract address
            offer.tokenId,
            '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC' // Seaport address
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.3: Offer acceptance fails if approval is rejected
   * 
   * For any offer acceptance where the user rejects the approval request,
   * the system should fail gracefully with an appropriate error.
   */
  it('Property 8.3: Offer acceptance fails gracefully when approval rejected', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        async (offer, sellerAddress) => {
          // Setup: Create offer in marketplace
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          // Setup mocks with NFT NOT approved and approval fails
          const mockProvider = createMockProvider();
          const mockWalletAdapter = createMockWalletAdapter(
            sellerAddress,
            true, // owns NFT
            false // NFT NOT approved
          );
          
          // Mock approval to fail (user rejected)
          mockWalletAdapter.approveNFT.mockRejectedValue(
            new Error('User rejected transaction')
          );

          const mockSeaportService = createMockSeaportService();

          // Inject mocks
          (marketplaceService as any)._isInitialized = true;
          (marketplaceService as any).seaportService = mockSeaportService;
          (marketplaceService as any).seaportService.walletAdapter = mockWalletAdapter;
          (marketplaceService as any).seaportService.provider = mockProvider;
          (marketplaceService as any).seaportService.config = {
            seaportAddress: '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC' as Address,
          };

          // Execute and verify: Should throw error
          await expect(
            marketplaceService.acceptOffer(offer.tokenId, offer.offerId)
          ).rejects.toThrow();

          // Verify: Offer acceptance was NOT attempted
          expect(mockSeaportService.acceptOffer).not.toHaveBeenCalled();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.4: Only NFT owner can accept offers
   * 
   * For any offer acceptance attempt, if the caller does not own the NFT,
   * the system should reject the acceptance before checking approval.
   */
  it('Property 8.4: Non-owner cannot accept offers', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        async (offer, nonOwnerAddress) => {
          // Setup: Create offer in marketplace
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          // Setup mocks with user NOT owning NFT
          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            nonOwnerAddress,
            false, // does NOT own NFT
            false // NFT NOT approved (shouldn't matter)
          );

          // Execute and verify: Should throw error
          await expect(
            marketplaceService.acceptOffer(offer.tokenId, offer.offerId)
          ).rejects.toThrow();

          // Verify: Approval was NOT checked (ownership check comes first)
          expect(mockWalletAdapter.checkNFTApproval).not.toHaveBeenCalled();
          expect(mockWalletAdapter.approveNFT).not.toHaveBeenCalled();
          
          // Verify: Offer acceptance was NOT attempted
          expect(mockSeaportService.acceptOffer).not.toHaveBeenCalled();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.5: Inactive offers cannot be accepted
   * 
   * For any offer that is marked as inactive, the system should reject
   * the acceptance before checking approval.
   */
  it('Property 8.5: Inactive offers cannot be accepted', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        async (offer, sellerAddress) => {
          // Setup: Create INACTIVE offer in marketplace
          const inactiveOffer = { ...offer, active: false };
          const offers = [inactiveOffer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          // Setup mocks
          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            sellerAddress,
            true, // owns NFT
            false // NFT NOT approved (shouldn't matter)
          );

          // Execute and verify: Should throw error
          await expect(
            marketplaceService.acceptOffer(offer.tokenId, offer.offerId)
          ).rejects.toThrow();

          // Verify: Approval was NOT checked (offer validation comes first)
          expect(mockWalletAdapter.checkNFTApproval).not.toHaveBeenCalled();
          expect(mockWalletAdapter.approveNFT).not.toHaveBeenCalled();
          
          // Verify: Offer acceptance was NOT attempted
          expect(mockSeaportService.acceptOffer).not.toHaveBeenCalled();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 8.6: Expired offers cannot be accepted
   * 
   * For any offer that has expired, the system should reject the acceptance
   * before checking approval.
   */
  it('Property 8.6: Expired offers cannot be accepted', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        async (offer, sellerAddress) => {
          // Setup: Create EXPIRED offer in marketplace
          const expiredOffer = {
            ...offer,
            expiresAt: Math.floor(Date.now() / 1000) - 3600 // 1 hour ago
          };
          const offers = [expiredOffer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          // Setup mocks
          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            sellerAddress,
            true, // owns NFT
            false // NFT NOT approved (shouldn't matter)
          );

          // Execute and verify: Should throw error
          await expect(
            marketplaceService.acceptOffer(offer.tokenId, offer.offerId)
          ).rejects.toThrow();

          // Verify: Approval was NOT checked (offer validation comes first)
          expect(mockWalletAdapter.checkNFTApproval).not.toHaveBeenCalled();
          expect(mockWalletAdapter.approveNFT).not.toHaveBeenCalled();
          
          // Verify: Offer acceptance was NOT attempted
          expect(mockSeaportService.acceptOffer).not.toHaveBeenCalled();
        }
      ),
      { numRuns: 100 }
    );
  });
});
