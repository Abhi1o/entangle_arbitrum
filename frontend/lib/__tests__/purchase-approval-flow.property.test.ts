/**
 * Property-Based Tests for Purchase Approval Flow
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 4: Purchase approval flow**
 * 
 * Tests that verify the purchase approval flow works correctly across all scenarios.
 * Uses property-based testing to ensure that when a buyer's creator token allowance
 * for Seaport is less than the listing price, the system properly requests approval
 * before attempting to fulfill the purchase.
 * 
 * **Validates: Requirements 5.3**
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import fc from 'fast-check';
import { MarketplaceService, type Listing, MarketplaceErrorCode } from '../marketplace-service';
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
  tokenBalance: bigint,
  tokenAllowance: bigint,
  tokenDecimals: number = 18
) {
  return {
    getAddress: vi.fn().mockReturnValue(address),
    ownsNFT: vi.fn().mockResolvedValue(false), // Buyer doesn't own NFT
    getTokenDecimals: vi.fn().mockResolvedValue(tokenDecimals),
    checkTokenApproval: vi.fn().mockImplementation(
      async (tokenAddress: Address, amount: bigint, spender: Address) => {
        // Return true if current allowance >= required amount
        return tokenAllowance >= amount;
      }
    ),
    approveToken: vi.fn().mockResolvedValue({
      hash: '0x' + '4'.repeat(64),
      blockNumber: 1000001,
      transactionHash: '0x' + '4'.repeat(64),
      wait: vi.fn().mockResolvedValue({
        status: 1,
        transactionHash: '0x' + '4'.repeat(64),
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
    buyNow: vi.fn().mockResolvedValue({
      hash: '0x' + '5'.repeat(64),
      blockNumber: 1000002,
      transactionHash: '0x' + '5'.repeat(64),
    }),
  };
}

/**
 * Create a mock ERC20 contract for testing
 */
function createMockERC20Contract(balance: bigint, allowance: bigint, decimals: number = 18) {
  return {
    balanceOf: vi.fn().mockResolvedValue(balance),
    allowance: vi.fn().mockResolvedValue(allowance),
    decimals: vi.fn().mockResolvedValue(decimals),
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
  buyerAddress: Address,
  balanceInWei: bigint,
  allowanceInWei: bigint
) {
  const mockProvider = createMockProvider();
  const mockWalletAdapter = createMockWalletAdapter(
    buyerAddress,
    balanceInWei,
    allowanceInWei
  );
  const mockSeaportService = createMockSeaportService();
  const mockERC20Contract = createMockERC20Contract(balanceInWei, allowanceInWei);

  // Mock ethers.Contract as a constructor
  vi.mocked(ethers.Contract).mockImplementation(function(this: any) {
    return mockERC20Contract as any;
  } as any);

  // Inject mocks into service
  (marketplaceService as any)._isInitialized = true;
  (marketplaceService as any).seaportService = mockSeaportService;
  (marketplaceService as any).seaportService.walletAdapter = mockWalletAdapter;
  (marketplaceService as any).seaportService.provider = mockProvider;
  (marketplaceService as any).seaportService.config = {
    seaportAddress: '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC' as Address,
  };

  // Mock checkCreatorTokenBalance to return the correct balance
  const balanceFormatted = ethers.formatEther(balanceInWei);
  vi.spyOn(marketplaceService as any, 'checkCreatorTokenBalance')
    .mockResolvedValue(balanceFormatted);

  return { mockProvider, mockWalletAdapter, mockSeaportService, mockERC20Contract };
}

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate valid Ethereum addresses
 */
const addressArb = fc
  .array(fc.integer({ min: 0, max: 15 }), { minLength: 40, maxLength: 40 })
  .map((bytes) => `0x${bytes.map(b => b.toString(16)).join('')}` as Address);

/**
 * Generate valid token IDs
 */
const tokenIdArb = fc.oneof(
  fc.integer({ min: 1, max: 10000 }).map(String),
  fc.uuid()
);

/**
 * Generate valid token amounts (0.01 to 1000)
 */
const tokenAmountArb = fc.double({ min: 0.01, max: 1000, noNaN: true });

/**
 * Generate valid timestamps (future dates within 30 days)
 * Add buffer to ensure listings don't expire during test execution
 */
const futureTimestampArb = fc.integer({
  min: Math.floor(Date.now() / 1000) + 3600, // At least 1 hour in the future
  max: Math.floor(Date.now() / 1000) + 86400 * 30,
});

/**
 * Generate listing with configurable parameters
 */
const listingArb = fc.record({
  tokenId: tokenIdArb,
  seller: addressArb,
  price: tokenAmountArb.map(p => p.toFixed(6)),
  creatorToken: addressArb,
  expiresAt: futureTimestampArb,
}).map(({ tokenId, seller, price, creatorToken, expiresAt }) => ({
  listingId: '0x' + '1'.repeat(64),
  tokenId,
  seller,
  price,
  creatorToken,
  expiresAt,
  isActive: true,
} as Listing));

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Purchase Approval Flow', () => {
  let marketplaceService: MarketplaceService;

  beforeEach(() => {
    // Get fresh instance for each test
    marketplaceService = MarketplaceService.getInstance();
    
    // Reset mock
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Clean up
    vi.clearAllMocks();
  });

  /**
   * Property 4: Purchase approval flow
   * 
   * For any purchase where the buyer's creator token allowance for Seaport is less than the price,
   * the system should request approval before attempting fulfillment.
   * 
   * This property verifies that:
   * 1. When allowance < price, approval is requested
   * 2. When allowance >= price, no approval is requested
   * 3. Approval is requested with the correct amount
   * 4. Purchase proceeds after successful approval
   * 5. Purchase fails if approval fails
   */
  it('Property 4: System requests approval when allowance is insufficient', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb, // buyer address
        fc.double({ min: 0, max: 1, noNaN: true }), // allowance ratio (0-1 means insufficient)
        async (listing, buyerAddress, allowanceRatio) => {
          // Setup: Calculate allowance based on ratio
          const priceInWei = ethers.parseEther(listing.price);
          const balanceInWei = priceInWei * BigInt(2); // Buyer has 2x the price
          const allowanceInWei = BigInt(Math.floor(Number(priceInWei) * allowanceRatio));

          // Setup mocks
          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            buyerAddress,
            balanceInWei,
            allowanceInWei
          );

          // Execute purchase
          await marketplaceService.buyNow(listing.listingId, listing);

          // Verify behavior based on allowance
          if (allowanceRatio < 1.0) {
            // Insufficient allowance - approval should have been requested
            expect(mockWalletAdapter.approveToken).toHaveBeenCalled();
            
            // Verify approval was requested with correct parameters
            const approveCall = mockWalletAdapter.approveToken.mock.calls[0];
            expect(approveCall[0]).toBe(listing.creatorToken); // token address
            expect(approveCall[1]).toBe(priceInWei); // amount
            expect(approveCall[2]).toBe('0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC'); // seaport address
          } else {
            // Sufficient allowance - no approval needed
            expect(mockWalletAdapter.approveToken).not.toHaveBeenCalled();
          }

          // In both cases, buyNow should have been called on Seaport service
          expect(mockSeaportService.buyNow).toHaveBeenCalledWith(listing.listingId);

          return true;
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design doc
    );
  });

  /**
   * Property 4.1: Approval request includes correct token address
   * 
   * Verifies that when approval is needed, it's requested for the correct creator token
   */
  it('Property 4.1: Approval is requested for the correct creator token', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        async (listing, buyerAddress) => {
          // Setup: Zero allowance to force approval
          const priceInWei = ethers.parseEther(listing.price);
          const balanceInWei = priceInWei * BigInt(2);
          const allowanceInWei = BigInt(0); // No allowance

          const { mockWalletAdapter } = setupMarketplaceMocks(
            marketplaceService,
            buyerAddress,
            balanceInWei,
            allowanceInWei
          );

          await marketplaceService.buyNow(listing.listingId, listing);

          // Verify approval was requested for the correct token
          expect(mockWalletAdapter.approveToken).toHaveBeenCalled();
          const approveCall = mockWalletAdapter.approveToken.mock.calls[0];
          expect(approveCall[0]).toBe(listing.creatorToken);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 4.2: Approval request includes correct amount
   * 
   * Verifies that approval is requested for at least the listing price
   */
  it('Property 4.2: Approval amount matches or exceeds listing price', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        async (listing, buyerAddress) => {
          // Setup: Zero allowance to force approval
          const priceInWei = ethers.parseEther(listing.price);
          const balanceInWei = priceInWei * BigInt(2);
          const allowanceInWei = BigInt(0);

          const { mockWalletAdapter } = setupMarketplaceMocks(
            marketplaceService,
            buyerAddress,
            balanceInWei,
            allowanceInWei
          );

          await marketplaceService.buyNow(listing.listingId, listing);

          // Verify approval amount
          expect(mockWalletAdapter.approveToken).toHaveBeenCalled();
          const approveCall = mockWalletAdapter.approveToken.mock.calls[0];
          const approvedAmount = approveCall[1] as bigint;
          
          // Approved amount should be at least the price
          expect(approvedAmount >= priceInWei).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 4.3: Purchase proceeds after successful approval
   * 
   * Verifies that after approval is granted, the purchase continues to fulfillment
   */
  it('Property 4.3: Purchase proceeds to fulfillment after approval', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        async (listing, buyerAddress) => {
          // Setup: Zero allowance to force approval
          const priceInWei = ethers.parseEther(listing.price);
          const balanceInWei = priceInWei * BigInt(2);
          const allowanceInWei = BigInt(0);

          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            buyerAddress,
            balanceInWei,
            allowanceInWei
          );

          await marketplaceService.buyNow(listing.listingId, listing);

          // Verify both approval and purchase were called
          expect(mockWalletAdapter.approveToken).toHaveBeenCalled();
          expect(mockSeaportService.buyNow).toHaveBeenCalledWith(listing.listingId);

          // Verify they were called in the correct order
          const approveCallOrder = mockWalletAdapter.approveToken.mock.invocationCallOrder[0];
          const buyNowCallOrder = mockSeaportService.buyNow.mock.invocationCallOrder[0];
          expect(approveCallOrder < buyNowCallOrder).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 4.4: Purchase fails gracefully when approval fails
   * 
   * Verifies that if approval fails, the purchase doesn't proceed and error is handled
   */
  it('Property 4.4: Purchase fails gracefully when approval is rejected', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        async (listing, buyerAddress) => {
          // Setup: Zero allowance and approval will fail
          const priceInWei = ethers.parseEther(listing.price);
          const balanceInWei = priceInWei * BigInt(2);
          const allowanceInWei = BigInt(0);

          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            buyerAddress,
            balanceInWei,
            allowanceInWei
          );
          
          // Make approval fail
          mockWalletAdapter.approveToken = vi.fn().mockRejectedValue(
            new Error('User rejected approval')
          );

          let errorThrown = false;
          let errorCode: MarketplaceErrorCode | undefined;

          try {
            await marketplaceService.buyNow(listing.listingId, listing);
          } catch (error: any) {
            errorThrown = true;
            errorCode = error.code;
          }

          // Verify error was thrown
          expect(errorThrown).toBe(true);
          expect(errorCode).toBe(MarketplaceErrorCode.APPROVAL_FAILED);

          // Verify buyNow was NOT called on Seaport service
          expect(mockSeaportService.buyNow).not.toHaveBeenCalled();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 4.5: No approval requested when allowance is sufficient
   * 
   * Verifies that when allowance >= price, no approval is requested
   */
  it('Property 4.5: No approval requested when allowance is sufficient', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        fc.double({ min: 1.0, max: 10.0, noNaN: true }), // allowance multiplier >= 1
        async (listing, buyerAddress, allowanceMultiplier) => {
          // Setup: Sufficient allowance
          const priceInWei = ethers.parseEther(listing.price);
          const balanceInWei = priceInWei * BigInt(2);
          const allowanceInWei = BigInt(Math.floor(Number(priceInWei) * allowanceMultiplier));

          const { mockWalletAdapter, mockSeaportService } = setupMarketplaceMocks(
            marketplaceService,
            buyerAddress,
            balanceInWei,
            allowanceInWei
          );

          await marketplaceService.buyNow(listing.listingId, listing);

          // Verify NO approval was requested
          expect(mockWalletAdapter.approveToken).not.toHaveBeenCalled();

          // Verify purchase proceeded directly
          expect(mockSeaportService.buyNow).toHaveBeenCalledWith(listing.listingId);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 4.6: Approval targets Seaport contract
   * 
   * Verifies that approval is always granted to the Seaport contract address
   */
  it('Property 4.6: Approval is granted to Seaport contract', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        async (listing, buyerAddress) => {
          // Setup: Zero allowance to force approval
          const priceInWei = ethers.parseEther(listing.price);
          const balanceInWei = priceInWei * BigInt(2);
          const allowanceInWei = BigInt(0);

          const seaportAddress = '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC' as Address;

          const { mockWalletAdapter } = setupMarketplaceMocks(
            marketplaceService,
            buyerAddress,
            balanceInWei,
            allowanceInWei
          );

          // Override seaport address for this test
          (marketplaceService as any).seaportService.config.seaportAddress = seaportAddress;

          await marketplaceService.buyNow(listing.listingId, listing);

          // Verify approval was granted to Seaport
          expect(mockWalletAdapter.approveToken).toHaveBeenCalled();
          const approveCall = mockWalletAdapter.approveToken.mock.calls[0];
          expect(approveCall[2]).toBe(seaportAddress);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
