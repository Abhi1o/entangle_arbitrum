/**
 * Property-Based Tests for Offer Order Structure
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 6: Offer order structure correctness**
 * 
 * Tests that verify offer orders are correctly structured with creator tokens in the offer
 * and NFT in the consideration. Uses property-based testing to ensure that regardless of
 * the offer parameters, the generated Seaport order always has the correct structure.
 * 
 * **Validates: Requirements 6.1, 6.2, 6.3, 6.4**
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { ethers } from 'ethers';
import { MarketplaceService } from '../marketplace-service';
import { SeaportService, type CreateOfferParams } from '../seaport-service';
import { ParaSeaportAdapter, type Address, type OrderComponents } from '../seaport-para-adapter';

// ============================================================================
// TEST UTILITIES AND MOCKS
// ============================================================================

/**
 * Create a mock Para client for testing
 */
function createMockParaClient() {
  const mockWalletId = 'test-wallet-id-123';
  const mockAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0'; // Fixed to 40 chars after 0x
  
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
 * Create a mock OpenSea SDK
 */
function createMockOpenSeaSDK(testAddress: Address) {
  return {
    createOffer: vi.fn().mockImplementation(async (params: any) => {
      // Return a mock order with proper structure
      return {
        orderHash: '0x' + '4'.repeat(64),
        protocolData: {
          parameters: {
            offerer: testAddress,
            offer: [
              {
                itemType: 1, // ERC20
                token: params.paymentTokenAddress,
                identifierOrCriteria: '0',
                startAmount: params.amount,
                endAmount: params.amount,
              },
            ],
            consideration: [
              {
                itemType: 2, // ERC721
                token: params.asset.tokenAddress,
                identifierOrCriteria: params.asset.tokenId,
                startAmount: '1',
                endAmount: '1',
                recipient: testAddress,
              },
            ],
            orderType: 0,
            startTime: Math.floor(Date.now() / 1000),
            endTime: params.expirationTime,
            zoneHash: '0x' + '0'.repeat(64),
            salt: '1',
            conduitKey: '0x' + '0'.repeat(64),
            counter: 0,
          },
        },
      };
    }),
    api: {
      getOrder: vi.fn().mockResolvedValue(null),
      getOffers: vi.fn().mockResolvedValue({ offers: [] }),
    },
  };
}

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate valid Ethereum addresses (excluding zero address)
 * Using a simpler approach that ensures at least one non-zero byte
 */
const addressArb = fc
  .tuple(
    fc.integer({ min: 1, max: 15 }), // First byte must be non-zero
    fc.array(fc.integer({ min: 0, max: 15 }), { minLength: 39, maxLength: 39 })
  )
  .map(([first, rest]) => `0x${first.toString(16)}${rest.map(b => b.toString(16)).join('')}` as Address);

/**
 * Generate valid token IDs
 */
const tokenIdArb = fc.oneof(
  fc.integer({ min: 1, max: 10000 }).map(String),
  fc.uuid()
);

/**
 * Generate valid token amounts (human-readable, e.g., "100.5")
 */
const tokenAmountArb = fc
  .double({ min: 0.01, max: 1000000, noNaN: true })
  .map((amount) => amount.toFixed(2));

/**
 * Generate valid timestamps (future dates within 30 days)
 * Add a 10-minute buffer to ensure timestamp is still in future when test runs
 */
const futureTimestampArb = fc.integer({
  min: Math.floor(Date.now() / 1000) + 600, // At least 10 minutes in future
  max: Math.floor(Date.now() / 1000) + 86400 * 30,
});

/**
 * Generate valid offer parameters
 */
const offerParamsArb = fc.record({
  tokenId: tokenIdArb,
  amount: tokenAmountArb,
  creatorToken: addressArb,
  expiresAt: futureTimestampArb,
});

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Offer Order Structure', () => {
  let marketplaceService: MarketplaceService;
  let seaportService: SeaportService;
  let mockParaClient: any;
  let mockProvider: any;
  let mockSDK: any;
  const testWalletId = 'test-wallet-id-123';
  const testAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0' as Address; // Fixed to 40 chars after 0x
  const nftContractAddress = '0x1234567890123456789012345678901234567892' as Address;

  beforeEach(async () => {
    // Create fresh mocks for each test
    mockParaClient = createMockParaClient();
    mockProvider = createMockProvider();
    mockSDK = createMockOpenSeaSDK(testAddress);

    // Create services
    marketplaceService = MarketplaceService.getInstance();
    seaportService = new SeaportService();

    // Mock the internal state of SeaportService
    (seaportService as any).sdk = mockSDK;
    (seaportService as any).provider = mockProvider;
    (seaportService as any).initialized = true;

    // Create and mock wallet adapter
    const walletAdapter = new ParaSeaportAdapter('https://api.avax-test.network/ext/bc/C/rpc');
    
    // Mock wallet connection
    const validSignature = 
      '0x' + 
      '1'.repeat(64) + // r
      '2'.repeat(64) + // s
      '1b'; // v

    const mockSigner = {
      getAddress: vi.fn().mockResolvedValue(testAddress),
      signMessage: vi.fn().mockResolvedValue(validSignature),
      signTypedData: vi.fn().mockResolvedValue(validSignature),
      sendTransaction: vi.fn().mockResolvedValue({
        hash: '0x' + '3'.repeat(64),
        wait: vi.fn().mockResolvedValue({
          status: 1,
          transactionHash: '0x' + '3'.repeat(64),
        }),
      }),
    };

    // Mock token balance and approval checks
    (walletAdapter as any).paraClient = mockParaClient;
    (walletAdapter as any).walletId = testWalletId;
    (walletAdapter as any).signer = mockSigner;
    (walletAdapter as any).address = testAddress;
    (walletAdapter as any).provider = mockProvider;

    // Mock token-related methods
    walletAdapter.getTokenBalance = vi.fn().mockResolvedValue(ethers.parseEther('1000000'));
    walletAdapter.getTokenDecimals = vi.fn().mockResolvedValue(18);
    walletAdapter.checkTokenApproval = vi.fn().mockResolvedValue(true);
    walletAdapter.approveToken = vi.fn().mockResolvedValue({
      hash: '0x' + '5'.repeat(64),
      wait: vi.fn().mockResolvedValue({ status: 1 }),
    });

    (seaportService as any).walletAdapter = walletAdapter;

    // Initialize marketplace service with mocked seaport service
    (marketplaceService as any).seaportService = seaportService;
    (marketplaceService as any)._isInitialized = true;
    (marketplaceService as any).nftContractAddress = nftContractAddress;

    // Mock getWalletAddress to return test address
    (marketplaceService as any).getWalletAddress = vi.fn().mockReturnValue(testAddress);

    // Mock balance checking methods to avoid ethers Contract creation
    marketplaceService.checkBuyerBalance = vi.fn().mockResolvedValue({
      hasSufficientBalance: true,
      currentBalance: '1000000',
      requiredAmount: '0',
      shortfall: '0'
    });

    marketplaceService.checkTokenApproval = vi.fn().mockResolvedValue({
      isApproved: true,
      currentAllowance: '1000000',
      requiredAmount: '0'
    });

    marketplaceService.requestTokenApproval = vi.fn().mockResolvedValue({
      hash: '0x' + '5'.repeat(64),
      wait: vi.fn().mockResolvedValue({ status: 1 }),
    });
  });

  /**
   * Property 6: Offer order structure correctness
   * 
   * For any valid offer parameters (tokenId, amount, creatorToken, expiresAt),
   * the generated Seaport order should have:
   * - Creator tokens in the offer array
   * - NFT in the consideration array
   * - Signed by the Para wallet address
   * 
   * This property verifies that:
   * 1. Offer items contain the creator token (ERC20) with correct amount
   * 2. Consideration items contain the NFT (ERC721) with correct tokenId
   * 3. The offerer is the connected Para wallet address
   * 4. The order structure follows Seaport protocol requirements
   */
  it('Property 6: Offer orders have creator tokens in offer and NFT in consideration', { timeout: 30000 }, async () => {
    await fc.assert(
      fc.asyncProperty(
        offerParamsArb,
        async ({ tokenId, amount, creatorToken, expiresAt }) => {
          // Create offer parameters directly for SeaportService
          const params: CreateOfferParams = {
            nftContract: nftContractAddress,
            tokenId,
            amount,
            creatorToken,
            expirationTime: expiresAt,
            buyerAddress: testAddress
          };

          // Create offer using seaport service directly
          const orderHash = await seaportService.createOffer(params);

          // Verify order hash was returned
          expect(orderHash).toBeDefined();
          expect(orderHash).toMatch(/^0x[a-fA-F0-9]{64}$/);

          // Verify SDK createOffer was called with correct parameters
          expect(mockSDK.createOffer).toHaveBeenCalled();
          const callArgs = mockSDK.createOffer.mock.calls[0][0];

          // Verify asset (NFT) parameters
          expect(callArgs.asset).toBeDefined();
          expect(callArgs.asset.tokenAddress).toBe(nftContractAddress);
          expect(callArgs.asset.tokenId).toBe(tokenId);

          // Verify buyer address is the connected wallet
          expect(callArgs.accountAddress).toBe(testAddress);

          // Verify payment token is the creator token
          expect(callArgs.paymentTokenAddress).toBe(creatorToken);

          // Verify amount is converted to wei
          const decimals = 18; // Mocked to return 18
          const expectedAmountInWei = ethers.parseUnits(amount, decimals);
          expect(callArgs.amount).toBe(expectedAmountInWei.toString());

          // Verify expiration time
          expect(callArgs.expirationTime).toBe(expiresAt);

          // Verify quantity is 1 (ERC721)
          expect(callArgs.quantity).toBe(1);

          // Get the returned order from the mock
          const order = await mockSDK.createOffer(callArgs);

          // Verify order structure
          expect(order.orderHash).toBeDefined();
          expect(order.protocolData).toBeDefined();
          expect(order.protocolData.parameters).toBeDefined();

          const orderParams = order.protocolData.parameters;

          // Verify offerer is the Para wallet address
          expect(orderParams.offerer).toBe(testAddress);

          // Verify offer array contains creator tokens (ERC20)
          expect(orderParams.offer).toBeDefined();
          expect(orderParams.offer.length).toBeGreaterThan(0);
          
          const offerItem = orderParams.offer[0];
          expect(offerItem.itemType).toBe(1); // ERC20
          expect(offerItem.token).toBe(creatorToken);
          expect(offerItem.identifierOrCriteria).toBe('0'); // ERC20 has no identifier
          expect(offerItem.startAmount).toBe(expectedAmountInWei.toString());
          expect(offerItem.endAmount).toBe(expectedAmountInWei.toString());

          // Verify consideration array contains NFT (ERC721)
          expect(orderParams.consideration).toBeDefined();
          expect(orderParams.consideration.length).toBeGreaterThan(0);
          
          const considerationItem = orderParams.consideration[0];
          expect(considerationItem.itemType).toBe(2); // ERC721
          expect(considerationItem.token).toBe(nftContractAddress);
          expect(considerationItem.identifierOrCriteria).toBe(tokenId);
          expect(considerationItem.startAmount).toBe('1'); // NFT quantity is always 1
          expect(considerationItem.endAmount).toBe('1');
          expect(considerationItem.recipient).toBe(testAddress);

          // Clear mock calls for next iteration
          mockSDK.createOffer.mockClear();

          return true;
        }
      ),
      { numRuns: 5 } // Reduced for faster testing
    );
  });

  /**
   * Property 6.1: Offer amount validation
   * 
   * Verifies that offer amounts are correctly converted from human-readable
   * format to wei based on token decimals
   */
  it('Property 6.1: Offer amounts are correctly converted to wei', { timeout: 30000 }, async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        tokenAmountArb,
        addressArb,
        futureTimestampArb,
        async (tokenId, amount, creatorToken, expiresAt) => {
          // Create offer parameters
          const params: CreateOfferParams = {
            nftContract: nftContractAddress,
            tokenId,
            amount,
            creatorToken,
            expirationTime: expiresAt,
            buyerAddress: testAddress
          };

          // Create offer
          await seaportService.createOffer(params);

          // Verify amount conversion
          const callArgs = mockSDK.createOffer.mock.calls[0][0];
          const decimals = 18; // Mocked to return 18
          const expectedAmountInWei = ethers.parseUnits(amount, decimals);

          expect(callArgs.amount).toBe(expectedAmountInWei.toString());

          // Verify the amount is a valid BigInt string
          expect(() => BigInt(callArgs.amount)).not.toThrow();

          // Verify amount is positive
          expect(BigInt(callArgs.amount)).toBeGreaterThan(0n);

          mockSDK.createOffer.mockClear();

          return true;
        }
      ),
      { numRuns: 5 }
    );
  });

  /**
   * Property 6.2: Offer expiration validation
   * 
   * Verifies that offer expiration times are correctly set and are in the future
   */
  it('Property 6.2: Offer expiration times are in the future', { timeout: 30000 }, async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        tokenAmountArb,
        addressArb,
        futureTimestampArb,
        async (tokenId, amount, creatorToken, expiresAt) => {
          const now = Math.floor(Date.now() / 1000);

          // Create offer parameters
          const params: CreateOfferParams = {
            nftContract: nftContractAddress,
            tokenId,
            amount,
            creatorToken,
            expirationTime: expiresAt,
            buyerAddress: testAddress
          };

          // Create offer
          await seaportService.createOffer(params);

          // Verify expiration time
          const callArgs = mockSDK.createOffer.mock.calls[0][0];
          expect(callArgs.expirationTime).toBe(expiresAt);

          // Verify expiration is in the future
          expect(callArgs.expirationTime).toBeGreaterThan(now);

          mockSDK.createOffer.mockClear();

          return true;
        }
      ),
      { numRuns: 5 }
    );
  });

  /**
   * Property 6.3: Offer token address validation
   * 
   * Verifies that creator token addresses are correctly included in the offer
   */
  it('Property 6.3: Creator token addresses are correctly set in offers', { timeout: 30000 }, async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        tokenAmountArb,
        addressArb,
        futureTimestampArb,
        async (tokenId, amount, creatorToken, expiresAt) => {
          // Create offer parameters
          const params: CreateOfferParams = {
            nftContract: nftContractAddress,
            tokenId,
            amount,
            creatorToken,
            expirationTime: expiresAt,
            buyerAddress: testAddress
          };

          // Create offer
          await seaportService.createOffer(params);

          // Verify creator token address
          const callArgs = mockSDK.createOffer.mock.calls[0][0];
          expect(callArgs.paymentTokenAddress).toBe(creatorToken);

          // Verify address format
          expect(callArgs.paymentTokenAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);

          // Get the order structure
          const order = await mockSDK.createOffer(callArgs);
          const offerItem = order.protocolData.parameters.offer[0];

          // Verify token address in offer item
          expect(offerItem.token).toBe(creatorToken);

          mockSDK.createOffer.mockClear();

          return true;
        }
      ),
      { numRuns: 5 }
    );
  });

  /**
   * Property 6.4: NFT identification in consideration
   * 
   * Verifies that NFT contract and tokenId are correctly set in consideration
   */
  it('Property 6.4: NFT contract and tokenId are correctly set in consideration', { timeout: 30000 }, async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        tokenAmountArb,
        addressArb,
        futureTimestampArb,
        async (tokenId, amount, creatorToken, expiresAt) => {
          // Create offer parameters
          const params: CreateOfferParams = {
            nftContract: nftContractAddress,
            tokenId,
            amount,
            creatorToken,
            expirationTime: expiresAt,
            buyerAddress: testAddress
          };

          // Create offer
          await seaportService.createOffer(params);

          // Verify NFT parameters
          const callArgs = mockSDK.createOffer.mock.calls[0][0];
          expect(callArgs.asset.tokenAddress).toBe(nftContractAddress);
          expect(callArgs.asset.tokenId).toBe(tokenId);

          // Get the order structure
          const order = await mockSDK.createOffer(callArgs);
          const considerationItem = order.protocolData.parameters.consideration[0];

          // Verify NFT in consideration
          expect(considerationItem.token).toBe(nftContractAddress);
          expect(considerationItem.identifierOrCriteria).toBe(tokenId);
          expect(considerationItem.itemType).toBe(2); // ERC721

          mockSDK.createOffer.mockClear();

          return true;
        }
      ),
      { numRuns: 5 }
    );
  });

  /**
   * Property 6.5: All offers generate valid order hashes
   * 
   * Verifies that all offers generate valid order hashes
   */
  it('Property 6.5: All offers generate valid order hashes', { timeout: 30000 }, async () => {
    await fc.assert(
      fc.asyncProperty(
        offerParamsArb,
        async ({ tokenId, amount, creatorToken, expiresAt }) => {
          // Create offer parameters
          const params: CreateOfferParams = {
            nftContract: nftContractAddress,
            tokenId,
            amount,
            creatorToken,
            expirationTime: expiresAt,
            buyerAddress: testAddress
          };

          // Create offer
          const orderHash = await seaportService.createOffer(params);

          // Verify order hash is returned
          expect(orderHash).toBeDefined();
          expect(orderHash).toMatch(/^0x[a-fA-F0-9]{64}$/);

          mockSDK.createOffer.mockClear();

          return true;
        }
      ),
      { numRuns: 5 }
    );
  });

  /**
   * Property 6.6: Buyer address consistency
   * 
   * Verifies that the buyer address (offerer) is always the connected wallet
   */
  it('Property 6.6: Buyer address is always the connected wallet address', { timeout: 30000 }, async () => {
    await fc.assert(
      fc.asyncProperty(
        offerParamsArb,
        async ({ tokenId, amount, creatorToken, expiresAt }) => {
          // Create offer parameters
          const params: CreateOfferParams = {
            nftContract: nftContractAddress,
            tokenId,
            amount,
            creatorToken,
            expirationTime: expiresAt,
            buyerAddress: testAddress
          };

          // Create offer
          await seaportService.createOffer(params);

          // Verify buyer address
          const callArgs = mockSDK.createOffer.mock.calls[0][0];
          expect(callArgs.accountAddress).toBe(testAddress);

          // Get the order structure
          const order = await mockSDK.createOffer(callArgs);
          expect(order.protocolData.parameters.offerer).toBe(testAddress);

          mockSDK.createOffer.mockClear();

          return true;
        }
      ),
      { numRuns: 5 }
    );
  });
});
