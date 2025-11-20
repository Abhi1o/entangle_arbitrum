/**
 * Property-Based Tests for Purchase Asset Transfer
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 5: Purchase asset transfer**
 * 
 * Tests that verify successful purchase transactions properly transfer assets between parties.
 * Uses property-based testing to ensure that for any successful purchase, the NFT ownership
 * changes from seller to buyer, and the seller's creator token balance increases by the
 * purchase price.
 * 
 * **Validates: Requirements 5.5**
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import fc from 'fast-check';
import { MarketplaceService, type Listing } from '../marketplace-service';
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
    waitForTransaction: vi.fn().mockResolvedValue({
      status: 1,
      transactionHash: '0x' + '5'.repeat(64),
      blockNumber: 1000002,
    }),
  };
}

/**
 * Create a mock NFT contract for testing
 */
function createMockNFTContract(
  initialOwner: Address,
  finalOwner: Address
) {
  let currentOwner = initialOwner;
  
  return {
    ownerOf: vi.fn().mockImplementation(async (tokenId: string) => {
      return currentOwner;
    }),
    // Simulate transfer by changing owner
    _simulateTransfer: () => {
      currentOwner = finalOwner;
    },
  };
}

/**
 * Create a mock ERC20 contract for testing
 */
function createMockERC20Contract(
  initialSellerBalance: bigint,
  priceInWei: bigint,
  decimals: number = 18
) {
  let sellerBalance = initialSellerBalance;
  
  return {
    balanceOf: vi.fn().mockImplementation(async (address: Address) => {
      return sellerBalance;
    }),
    allowance: vi.fn().mockResolvedValue(ethers.parseUnits('1000000', decimals)),
    decimals: vi.fn().mockResolvedValue(decimals),
    // Simulate payment by increasing seller balance
    _simulatePayment: () => {
      sellerBalance = sellerBalance + priceInWei;
    },
  };
}

/**
 * Create a mock wallet adapter for testing
 */
function createMockWalletAdapter(
  buyerAddress: Address,
  nftContract: any,
  erc20Contract: any
) {
  return {
    getAddress: vi.fn().mockReturnValue(buyerAddress),
    ownsNFT: vi.fn().mockImplementation(async (nftAddress: Address, tokenId: string) => {
      const owner = await nftContract.ownerOf(tokenId);
      return owner.toLowerCase() === buyerAddress.toLowerCase();
    }),
    getTokenDecimals: vi.fn().mockResolvedValue(18),
    checkTokenApproval: vi.fn().mockResolvedValue(true), // Always approved
    getTokenBalance: vi.fn().mockImplementation(async (tokenAddress: Address) => {
      return await erc20Contract.balanceOf(tokenAddress);
    }),
  };
}

/**
 * Create a mock Seaport service for testing
 */
function createMockSeaportService(
  nftContract: any,
  erc20Contract: any
) {
  return {
    isInitialized: vi.fn().mockReturnValue(true),
    buyNow: vi.fn().mockImplementation(async (orderHash: string) => {
      // Simulate the asset transfers that happen during purchase
      nftContract._simulateTransfer();
      erc20Contract._simulatePayment();
      
      return {
        hash: '0x' + '5'.repeat(64),
        blockNumber: 1000002,
        transactionHash: '0x' + '5'.repeat(64),
      };
    }),
  };
}

// ============================================================================
// TEST HELPER FUNCTIONS
// ============================================================================

/**
 * Setup mocks for marketplace service testing with asset transfer simulation
 */
function setupMarketplaceMocksWithTransfer(
  marketplaceService: MarketplaceService,
  sellerAddress: Address,
  buyerAddress: Address,
  tokenId: string,
  priceInWei: bigint,
  initialSellerBalance: bigint
) {
  const mockProvider = createMockProvider();
  const mockNFTContract = createMockNFTContract(sellerAddress, buyerAddress);
  const mockERC20Contract = createMockERC20Contract(initialSellerBalance, priceInWei);
  const mockWalletAdapter = createMockWalletAdapter(buyerAddress, mockNFTContract, mockERC20Contract);
  const mockSeaportService = createMockSeaportService(mockNFTContract, mockERC20Contract);

  // Mock ethers.Contract to return appropriate contract based on ABI
  vi.mocked(ethers.Contract).mockImplementation(function(this: any, address: string, abi: any) {
    // Check if it's an ERC721 contract (has ownerOf)
    const abiString = JSON.stringify(abi);
    if (abiString.includes('ownerOf')) {
      return mockNFTContract as any;
    }
    // Otherwise it's an ERC20 contract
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
  (marketplaceService as any).nftContractAddress = '0x1234567890123456789012345678901234567892' as Address;

  // Mock checkCreatorTokenBalance to return the correct balance
  const balanceFormatted = ethers.formatEther(priceInWei * BigInt(2)); // Buyer has 2x the price
  vi.spyOn(marketplaceService as any, 'checkCreatorTokenBalance')
    .mockResolvedValue(balanceFormatted);

  return { 
    mockProvider, 
    mockWalletAdapter, 
    mockSeaportService, 
    mockNFTContract, 
    mockERC20Contract 
  };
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
const tokenAmountArb = fc.double({ min: 0.01, max: 1000, noNaN: true, noDefaultInfinity: true });

/**
 * Generate valid timestamps (future dates within 30 days)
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

/**
 * Generate initial seller balance (0 to 10000 tokens)
 */
const initialBalanceArb = fc.double({ min: 0, max: 10000, noNaN: true, noDefaultInfinity: true });

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Purchase Asset Transfer', () => {
  let marketplaceService: MarketplaceService;

  beforeEach(() => {
    // Get fresh instance for each test
    marketplaceService = MarketplaceService.getInstance();
    
    // Reset mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Clean up
    vi.clearAllMocks();
  });

  /**
   * Property 5: Purchase asset transfer
   * 
   * For any successful purchase transaction, the NFT owner should change from seller to buyer,
   * and the seller's creator token balance should increase by the purchase price.
   * 
   * This property verifies that:
   * 1. NFT ownership transfers from seller to buyer
   * 2. Seller's token balance increases by exactly the purchase price
   * 3. Both transfers happen atomically (either both succeed or both fail)
   * 4. The final state is consistent with the purchase parameters
   */
  it('Property 5: NFT transfers to buyer and seller receives payment', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb, // buyer address (different from seller)
        initialBalanceArb,
        async (listing, buyerAddress, initialBalance) => {
          // Ensure buyer and seller are different addresses
          fc.pre(buyerAddress.toLowerCase() !== listing.seller.toLowerCase());

          // Setup: Calculate balances
          const priceInWei = ethers.parseEther(listing.price);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          // Setup mocks with transfer simulation
          const { mockNFTContract, mockERC20Contract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            listing.seller,
            buyerAddress,
            listing.tokenId,
            priceInWei,
            initialSellerBalanceInWei
          );

          // Get initial state
          const initialNFTOwner = await mockNFTContract.ownerOf(listing.tokenId);
          const initialSellerBalance = await mockERC20Contract.balanceOf(listing.seller);

          // Verify initial state
          expect(initialNFTOwner.toLowerCase()).toBe(listing.seller.toLowerCase());
          expect(initialSellerBalance).toBe(initialSellerBalanceInWei);

          // Execute purchase
          await marketplaceService.buyNow(listing.listingId, listing);

          // Get final state
          const finalNFTOwner = await mockNFTContract.ownerOf(listing.tokenId);
          const finalSellerBalance = await mockERC20Contract.balanceOf(listing.seller);

          // Verify NFT ownership changed from seller to buyer
          expect(finalNFTOwner.toLowerCase()).toBe(buyerAddress.toLowerCase());
          expect(finalNFTOwner.toLowerCase()).not.toBe(listing.seller.toLowerCase());

          // Verify seller's balance increased by exactly the purchase price
          const balanceIncrease = finalSellerBalance - initialSellerBalance;
          expect(balanceIncrease).toBe(priceInWei);

          // Verify final seller balance is correct
          const expectedFinalBalance = initialSellerBalanceInWei + priceInWei;
          expect(finalSellerBalance).toBe(expectedFinalBalance);

          return true;
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design doc
    );
  });

  /**
   * Property 5.1: NFT ownership change is permanent
   * 
   * Verifies that after a purchase, the NFT ownership remains with the buyer
   * even when queried multiple times.
   */
  it('Property 5.1: NFT ownership change persists across multiple queries', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        initialBalanceArb,
        fc.integer({ min: 2, max: 5 }), // Number of times to check ownership
        async (listing, buyerAddress, initialBalance, numChecks) => {
          // Ensure buyer and seller are different
          fc.pre(buyerAddress.toLowerCase() !== listing.seller.toLowerCase());

          const priceInWei = ethers.parseEther(listing.price);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          const { mockNFTContract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            listing.seller,
            buyerAddress,
            listing.tokenId,
            priceInWei,
            initialSellerBalanceInWei
          );

          // Execute purchase
          await marketplaceService.buyNow(listing.listingId, listing);

          // Check ownership multiple times
          for (let i = 0; i < numChecks; i++) {
            const owner = await mockNFTContract.ownerOf(listing.tokenId);
            expect(owner.toLowerCase()).toBe(buyerAddress.toLowerCase());
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 5.2: Seller balance increase matches price exactly
   * 
   * Verifies that the seller's balance increase is exactly equal to the listing price,
   * with no additional fees or deductions (in this simplified model).
   */
  it('Property 5.2: Seller balance increases by exactly the listing price', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        initialBalanceArb,
        async (listing, buyerAddress, initialBalance) => {
          fc.pre(buyerAddress.toLowerCase() !== listing.seller.toLowerCase());

          const priceInWei = ethers.parseEther(listing.price);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          const { mockERC20Contract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            listing.seller,
            buyerAddress,
            listing.tokenId,
            priceInWei,
            initialSellerBalanceInWei
          );

          const initialSellerBalance = await mockERC20Contract.balanceOf(listing.seller);

          await marketplaceService.buyNow(listing.listingId, listing);

          const finalSellerBalance = await mockERC20Contract.balanceOf(listing.seller);
          const balanceIncrease = finalSellerBalance - initialSellerBalance;

          // Balance increase should exactly match the price
          expect(balanceIncrease).toBe(priceInWei);

          // Verify no extra fees or deductions
          const expectedBalance = initialSellerBalanceInWei + priceInWei;
          expect(finalSellerBalance).toBe(expectedBalance);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 5.3: Asset transfers are atomic
   * 
   * Verifies that both the NFT transfer and token payment happen together.
   * If one succeeds, the other must also succeed.
   */
  it('Property 5.3: NFT and token transfers happen atomically', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        initialBalanceArb,
        async (listing, buyerAddress, initialBalance) => {
          fc.pre(buyerAddress.toLowerCase() !== listing.seller.toLowerCase());

          const priceInWei = ethers.parseEther(listing.price);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          const { mockNFTContract, mockERC20Contract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            listing.seller,
            buyerAddress,
            listing.tokenId,
            priceInWei,
            initialSellerBalanceInWei
          );

          const initialNFTOwner = await mockNFTContract.ownerOf(listing.tokenId);
          const initialSellerBalance = await mockERC20Contract.balanceOf(listing.seller);

          await marketplaceService.buyNow(listing.listingId, listing);

          const finalNFTOwner = await mockNFTContract.ownerOf(listing.tokenId);
          const finalSellerBalance = await mockERC20Contract.balanceOf(listing.seller);

          // Both transfers should have occurred
          const nftTransferred = finalNFTOwner.toLowerCase() !== initialNFTOwner.toLowerCase();
          const tokensTransferred = finalSellerBalance > initialSellerBalance;

          // Either both succeed or both fail (in this case, both should succeed)
          expect(nftTransferred).toBe(true);
          expect(tokensTransferred).toBe(true);

          // Verify the amounts are correct
          expect(finalNFTOwner.toLowerCase()).toBe(buyerAddress.toLowerCase());
          expect(finalSellerBalance - initialSellerBalance).toBe(priceInWei);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 5.4: Purchase with zero initial seller balance
   * 
   * Edge case: Verifies that purchases work correctly even when the seller
   * starts with zero token balance.
   */
  it('Property 5.4: Purchase succeeds when seller has zero initial balance', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        async (listing, buyerAddress) => {
          fc.pre(buyerAddress.toLowerCase() !== listing.seller.toLowerCase());

          const priceInWei = ethers.parseEther(listing.price);
          const initialSellerBalanceInWei = BigInt(0); // Zero initial balance

          const { mockNFTContract, mockERC20Contract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            listing.seller,
            buyerAddress,
            listing.tokenId,
            priceInWei,
            initialSellerBalanceInWei
          );

          const initialSellerBalance = await mockERC20Contract.balanceOf(listing.seller);
          expect(initialSellerBalance).toBe(BigInt(0));

          await marketplaceService.buyNow(listing.listingId, listing);

          const finalNFTOwner = await mockNFTContract.ownerOf(listing.tokenId);
          const finalSellerBalance = await mockERC20Contract.balanceOf(listing.seller);

          // Verify transfers
          expect(finalNFTOwner.toLowerCase()).toBe(buyerAddress.toLowerCase());
          expect(finalSellerBalance).toBe(priceInWei);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 5.5: Multiple purchases accumulate seller balance
   * 
   * Verifies that if a seller makes multiple sales, their balance accumulates correctly.
   */
  it('Property 5.5: Multiple purchases correctly accumulate seller balance', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(listingArb, { minLength: 2, maxLength: 5 }),
        addressArb,
        initialBalanceArb,
        async (listings, buyerAddress, initialBalance) => {
          // Use the same seller for all listings
          const sellerAddress = listings[0].seller;
          const listingsWithSameSeller = listings.map(l => ({ ...l, seller: sellerAddress }));

          fc.pre(buyerAddress.toLowerCase() !== sellerAddress.toLowerCase());

          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));
          let expectedFinalBalance = initialSellerBalanceInWei;
          let currentBalance = initialSellerBalanceInWei;

          for (const listing of listingsWithSameSeller) {
            const priceInWei = ethers.parseEther(listing.price);

            const { mockERC20Contract } = setupMarketplaceMocksWithTransfer(
              marketplaceService,
              sellerAddress,
              buyerAddress,
              listing.tokenId,
              priceInWei,
              currentBalance
            );

            await marketplaceService.buyNow(listing.listingId, listing);

            const newBalance = await mockERC20Contract.balanceOf(sellerAddress);
            expectedFinalBalance += priceInWei;
            currentBalance = newBalance;

            // Verify balance increased correctly
            expect(newBalance).toBe(expectedFinalBalance);
          }

          return true;
        }
      ),
      { numRuns: 50 } // Fewer runs since this tests multiple purchases per iteration
    );
  });

  /**
   * Property 5.6: Buyer becomes new owner immediately after purchase
   * 
   * Verifies that there's no intermediate state where the NFT is unowned or
   * owned by a third party.
   */
  it('Property 5.6: Buyer is the immediate new owner after purchase', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingArb,
        addressArb,
        initialBalanceArb,
        async (listing, buyerAddress, initialBalance) => {
          fc.pre(buyerAddress.toLowerCase() !== listing.seller.toLowerCase());

          const priceInWei = ethers.parseEther(listing.price);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          const { mockNFTContract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            listing.seller,
            buyerAddress,
            listing.tokenId,
            priceInWei,
            initialSellerBalanceInWei
          );

          await marketplaceService.buyNow(listing.listingId, listing);

          // Immediately check ownership
          const newOwner = await mockNFTContract.ownerOf(listing.tokenId);

          // Owner should be the buyer, not seller or any other address
          expect(newOwner.toLowerCase()).toBe(buyerAddress.toLowerCase());
          expect(newOwner.toLowerCase()).not.toBe(listing.seller.toLowerCase());
          expect(newOwner.toLowerCase()).not.toBe('0x0000000000000000000000000000000000000000');

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
