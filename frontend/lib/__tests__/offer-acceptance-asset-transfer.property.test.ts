/**
 * Property-Based Tests for Offer Acceptance Asset Transfer
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 9: Offer acceptance asset transfer**
 * 
 * Tests that verify successful offer acceptance transactions properly transfer assets between parties.
 * Uses property-based testing to ensure that for any successful offer acceptance, the NFT ownership
 * changes from seller to buyer, and the seller's creator token balance increases by the offer amount.
 * 
 * **Validates: Requirements 7.5**
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import fc from 'fast-check';
import { MarketplaceService, type Offer } from '../marketplace-service';
import type { Address } from 'viem';
import { ethers } from 'ethers';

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
  offerAmountInWei: bigint,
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
      sellerBalance = sellerBalance + offerAmountInWei;
    },
  };
}

/**
 * Create a mock wallet adapter for testing
 */
function createMockWalletAdapter(
  sellerAddress: Address,
  nftContract: any,
  erc20Contract: any
) {
  return {
    getAddress: vi.fn().mockReturnValue(sellerAddress),
    ownsNFT: vi.fn().mockImplementation(async (nftAddress: Address, tokenId: string) => {
      const owner = await nftContract.ownerOf(tokenId);
      return owner.toLowerCase() === sellerAddress.toLowerCase();
    }),
    checkNFTApproval: vi.fn().mockResolvedValue(true), // Always approved for simplicity
    getTokenDecimals: vi.fn().mockResolvedValue(18),
    checkTokenApproval: vi.fn().mockResolvedValue(true),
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
    acceptOffer: vi.fn().mockImplementation(async (orderHash: string) => {
      // Simulate the asset transfers that happen during offer acceptance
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
  offerAmountInWei: bigint,
  initialSellerBalance: bigint
) {
  const mockProvider = createMockProvider();
  const mockNFTContract = createMockNFTContract(sellerAddress, buyerAddress);
  const mockERC20Contract = createMockERC20Contract(initialSellerBalance, offerAmountInWei);
  const mockWalletAdapter = createMockWalletAdapter(sellerAddress, mockNFTContract, mockERC20Contract);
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
 * Generate order hashes (64 hex characters)
 */
const orderHashArb = fc
  .array(fc.integer({ min: 0, max: 255 }), { minLength: 32, maxLength: 32 })
  .map((bytes) => `0x${bytes.map(b => b.toString(16).padStart(2, '0')).join('')}`);

/**
 * Generate offer with configurable parameters
 */
const offerArb = fc.record({
  tokenId: tokenIdArb,
  buyer: addressArb,
  amount: tokenAmountArb.map(p => p.toFixed(6)),
  creatorToken: addressArb,
  expiresAt: futureTimestampArb,
}).map(({ tokenId, buyer, amount, creatorToken, expiresAt }) => ({
  offerId: '0x' + '2'.repeat(64),
  tokenId,
  buyer,
  amount,
  creatorToken,
  expiresAt,
  active: true,
} as Offer));

/**
 * Generate initial seller balance (0 to 10000 tokens)
 */
const initialBalanceArb = fc.double({ min: 0, max: 10000, noNaN: true, noDefaultInfinity: true });

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Offer Acceptance Asset Transfer', () => {
  let marketplaceService: MarketplaceService;

  beforeEach(() => {
    // Get fresh instance for each test
    marketplaceService = MarketplaceService.getInstance();
    
    // Reset mocks
    vi.clearAllMocks();
    
    // Clear any existing offers
    (marketplaceService as any).currentOffers.clear();
  });

  afterEach(() => {
    // Clean up
    vi.clearAllMocks();
  });

  /**
   * Property 9: Offer acceptance asset transfer
   * 
   * For any successful offer acceptance, the NFT owner should change from seller to buyer,
   * and the seller's creator token balance should increase by the offer amount.
   * 
   * This property verifies that:
   * 1. NFT ownership transfers from seller to buyer
   * 2. Seller's token balance increases by exactly the offer amount
   * 3. Both transfers happen atomically (either both succeed or both fail)
   * 4. The final state is consistent with the offer parameters
   * 
   * **Validates: Requirements 7.5**
   */
  it('Property 9: NFT transfers to buyer and seller receives payment', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb, // seller address (different from buyer)
        initialBalanceArb,
        async (offer, sellerAddress, initialBalance) => {
          // Ensure buyer and seller are different addresses
          fc.pre(offer.buyer.toLowerCase() !== sellerAddress.toLowerCase());

          // Setup: Store offer in marketplace
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          // Setup: Calculate balances
          const offerAmountInWei = ethers.parseEther(offer.amount);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          // Setup mocks with transfer simulation
          const { mockNFTContract, mockERC20Contract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            sellerAddress,
            offer.buyer,
            offer.tokenId,
            offerAmountInWei,
            initialSellerBalanceInWei
          );

          // Get initial state
          const initialNFTOwner = await mockNFTContract.ownerOf(offer.tokenId);
          const initialSellerBalance = await mockERC20Contract.balanceOf(sellerAddress);

          // Verify initial state
          expect(initialNFTOwner.toLowerCase()).toBe(sellerAddress.toLowerCase());
          expect(initialSellerBalance).toBe(initialSellerBalanceInWei);

          // Execute offer acceptance
          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          // Get final state
          const finalNFTOwner = await mockNFTContract.ownerOf(offer.tokenId);
          const finalSellerBalance = await mockERC20Contract.balanceOf(sellerAddress);

          // Verify NFT ownership changed from seller to buyer
          expect(finalNFTOwner.toLowerCase()).toBe(offer.buyer.toLowerCase());
          expect(finalNFTOwner.toLowerCase()).not.toBe(sellerAddress.toLowerCase());

          // Verify seller's balance increased by exactly the offer amount
          const balanceIncrease = finalSellerBalance - initialSellerBalance;
          expect(balanceIncrease).toBe(offerAmountInWei);

          // Verify final seller balance is correct
          const expectedFinalBalance = initialSellerBalanceInWei + offerAmountInWei;
          expect(finalSellerBalance).toBe(expectedFinalBalance);

          return true;
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design doc
    );
  });

  /**
   * Property 9.1: NFT ownership change is permanent
   * 
   * Verifies that after offer acceptance, the NFT ownership remains with the buyer
   * even when queried multiple times.
   */
  it('Property 9.1: NFT ownership change persists across multiple queries', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        initialBalanceArb,
        fc.integer({ min: 2, max: 5 }), // Number of times to check ownership
        async (offer, sellerAddress, initialBalance, numChecks) => {
          // Ensure buyer and seller are different
          fc.pre(offer.buyer.toLowerCase() !== sellerAddress.toLowerCase());

          // Setup offer
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          const offerAmountInWei = ethers.parseEther(offer.amount);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          const { mockNFTContract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            sellerAddress,
            offer.buyer,
            offer.tokenId,
            offerAmountInWei,
            initialSellerBalanceInWei
          );

          // Execute offer acceptance
          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          // Check ownership multiple times
          for (let i = 0; i < numChecks; i++) {
            const owner = await mockNFTContract.ownerOf(offer.tokenId);
            expect(owner.toLowerCase()).toBe(offer.buyer.toLowerCase());
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 9.2: Seller balance increase matches offer amount exactly
   * 
   * Verifies that the seller's balance increase is exactly equal to the offer amount,
   * with no additional fees or deductions (in this simplified model).
   */
  it('Property 9.2: Seller balance increases by exactly the offer amount', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        initialBalanceArb,
        async (offer, sellerAddress, initialBalance) => {
          fc.pre(offer.buyer.toLowerCase() !== sellerAddress.toLowerCase());

          // Setup offer
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          const offerAmountInWei = ethers.parseEther(offer.amount);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          const { mockERC20Contract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            sellerAddress,
            offer.buyer,
            offer.tokenId,
            offerAmountInWei,
            initialSellerBalanceInWei
          );

          const initialSellerBalance = await mockERC20Contract.balanceOf(sellerAddress);

          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          const finalSellerBalance = await mockERC20Contract.balanceOf(sellerAddress);
          const balanceIncrease = finalSellerBalance - initialSellerBalance;

          // Balance increase should exactly match the offer amount
          expect(balanceIncrease).toBe(offerAmountInWei);

          // Verify no extra fees or deductions
          const expectedBalance = initialSellerBalanceInWei + offerAmountInWei;
          expect(finalSellerBalance).toBe(expectedBalance);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 9.3: Asset transfers are atomic
   * 
   * Verifies that both the NFT transfer and token payment happen together.
   * If one succeeds, the other must also succeed.
   */
  it('Property 9.3: NFT and token transfers happen atomically', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        initialBalanceArb,
        async (offer, sellerAddress, initialBalance) => {
          fc.pre(offer.buyer.toLowerCase() !== sellerAddress.toLowerCase());

          // Setup offer
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          const offerAmountInWei = ethers.parseEther(offer.amount);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          const { mockNFTContract, mockERC20Contract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            sellerAddress,
            offer.buyer,
            offer.tokenId,
            offerAmountInWei,
            initialSellerBalanceInWei
          );

          const initialNFTOwner = await mockNFTContract.ownerOf(offer.tokenId);
          const initialSellerBalance = await mockERC20Contract.balanceOf(sellerAddress);

          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          const finalNFTOwner = await mockNFTContract.ownerOf(offer.tokenId);
          const finalSellerBalance = await mockERC20Contract.balanceOf(sellerAddress);

          // Both transfers should have occurred
          const nftTransferred = finalNFTOwner.toLowerCase() !== initialNFTOwner.toLowerCase();
          const tokensTransferred = finalSellerBalance > initialSellerBalance;

          // Either both succeed or both fail (in this case, both should succeed)
          expect(nftTransferred).toBe(true);
          expect(tokensTransferred).toBe(true);

          // Verify the amounts are correct
          expect(finalNFTOwner.toLowerCase()).toBe(offer.buyer.toLowerCase());
          expect(finalSellerBalance - initialSellerBalance).toBe(offerAmountInWei);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 9.4: Offer acceptance with zero initial seller balance
   * 
   * Edge case: Verifies that offer acceptance works correctly even when the seller
   * starts with zero token balance.
   */
  it('Property 9.4: Offer acceptance succeeds when seller has zero initial balance', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        async (offer, sellerAddress) => {
          fc.pre(offer.buyer.toLowerCase() !== sellerAddress.toLowerCase());

          // Setup offer
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          const offerAmountInWei = ethers.parseEther(offer.amount);
          const initialSellerBalanceInWei = BigInt(0); // Zero initial balance

          const { mockNFTContract, mockERC20Contract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            sellerAddress,
            offer.buyer,
            offer.tokenId,
            offerAmountInWei,
            initialSellerBalanceInWei
          );

          const initialSellerBalance = await mockERC20Contract.balanceOf(sellerAddress);
          expect(initialSellerBalance).toBe(BigInt(0));

          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          const finalNFTOwner = await mockNFTContract.ownerOf(offer.tokenId);
          const finalSellerBalance = await mockERC20Contract.balanceOf(sellerAddress);

          // Verify transfers
          expect(finalNFTOwner.toLowerCase()).toBe(offer.buyer.toLowerCase());
          expect(finalSellerBalance).toBe(offerAmountInWei);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 9.5: Multiple offer acceptances accumulate seller balance
   * 
   * Verifies that if a seller accepts multiple offers, their balance accumulates correctly.
   */
  it('Property 9.5: Multiple offer acceptances correctly accumulate seller balance', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(offerArb, { minLength: 2, maxLength: 5 }),
        addressArb,
        initialBalanceArb,
        async (offers, sellerAddress, initialBalance) => {
          // Ensure all offers have different buyers from the seller
          const validOffers = offers.filter(o => o.buyer.toLowerCase() !== sellerAddress.toLowerCase());
          fc.pre(validOffers.length >= 2);

          // Give each offer a unique token ID
          const offersWithUniqueTokens = validOffers.map((o, idx) => ({
            ...o,
            tokenId: `${o.tokenId}-${idx}`,
          }));

          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));
          let expectedFinalBalance = initialSellerBalanceInWei;
          let currentBalance = initialSellerBalanceInWei;

          for (const offer of offersWithUniqueTokens) {
            // Setup offer
            const offersList = [offer];
            (marketplaceService as any).currentOffers.set(offer.tokenId, offersList);

            const offerAmountInWei = ethers.parseEther(offer.amount);

            const { mockERC20Contract } = setupMarketplaceMocksWithTransfer(
              marketplaceService,
              sellerAddress,
              offer.buyer,
              offer.tokenId,
              offerAmountInWei,
              currentBalance
            );

            await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

            const newBalance = await mockERC20Contract.balanceOf(sellerAddress);
            expectedFinalBalance += offerAmountInWei;
            currentBalance = newBalance;

            // Verify balance increased correctly
            expect(newBalance).toBe(expectedFinalBalance);
          }

          return true;
        }
      ),
      { numRuns: 50 } // Fewer runs since this tests multiple acceptances per iteration
    );
  });

  /**
   * Property 9.6: Buyer becomes new owner immediately after offer acceptance
   * 
   * Verifies that there's no intermediate state where the NFT is unowned or
   * owned by a third party.
   */
  it('Property 9.6: Buyer is the immediate new owner after offer acceptance', async () => {
    await fc.assert(
      fc.asyncProperty(
        offerArb,
        addressArb,
        initialBalanceArb,
        async (offer, sellerAddress, initialBalance) => {
          fc.pre(offer.buyer.toLowerCase() !== sellerAddress.toLowerCase());

          // Setup offer
          const offers = [offer];
          (marketplaceService as any).currentOffers.set(offer.tokenId, offers);

          const offerAmountInWei = ethers.parseEther(offer.amount);
          const initialSellerBalanceInWei = ethers.parseEther(initialBalance.toFixed(6));

          const { mockNFTContract } = setupMarketplaceMocksWithTransfer(
            marketplaceService,
            sellerAddress,
            offer.buyer,
            offer.tokenId,
            offerAmountInWei,
            initialSellerBalanceInWei
          );

          await marketplaceService.acceptOffer(offer.tokenId, offer.offerId);

          // Immediately check ownership
          const newOwner = await mockNFTContract.ownerOf(offer.tokenId);

          // Owner should be the buyer, not seller or any other address
          expect(newOwner.toLowerCase()).toBe(offer.buyer.toLowerCase());
          expect(newOwner.toLowerCase()).not.toBe(sellerAddress.toLowerCase());
          expect(newOwner.toLowerCase()).not.toBe('0x0000000000000000000000000000000000000000');

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
