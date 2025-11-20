/**
 * Property-Based Tests for Listing Order Structure
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 1: Listing order structure correctness**
 * 
 * Tests that verify listing orders are correctly structured according to Seaport protocol.
 * Uses property-based testing to ensure that regardless of the listing parameters,
 * the generated Seaport order always has the correct structure with NFT as offer
 * and creator tokens as consideration.
 * 
 * **Validates: Requirements 4.1, 4.2, 4.3, 4.4**
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { ethers } from 'ethers';
import { SeaportService, type CreateListingParams } from '../seaport-service';
import { ParaSeaportAdapter, type Address } from '../seaport-para-adapter';

// Mock modules that have circular dependencies or require special setup
vi.mock('../error-logger', () => ({
  ErrorLogger: {
    getInstance: () => ({
      logError: vi.fn(),
      logWarning: vi.fn(),
      logInfo: vi.fn(),
    }),
  },
  logError: vi.fn(),
  logWarning: vi.fn(),
  logInfo: vi.fn(),
}));

// ============================================================================
// TEST UTILITIES AND MOCKS
// ============================================================================

/**
 * Create a mock Para client for testing
 */
function createMockParaClient() {
  const mockWalletId = 'test-wallet-id-123';
  const mockAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb';
  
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
 * Create a mock OpenSea SDK for testing
 */
function createMockOpenSeaSDK(testAddress: Address) {
  return {
    createListing: vi.fn().mockImplementation(async (params: any) => {
      // Simulate order creation with proper structure
      const orderHash = '0x' + Math.random().toString(16).substring(2).padEnd(64, '0');
      
      // Return a mock order that matches the expected structure
      return {
        orderHash,
        protocolData: {
          parameters: {
            offerer: params.accountAddress,
            offer: [
              {
                itemType: 2, // ERC721
                token: params.asset.tokenAddress,
                identifierOrCriteria: params.asset.tokenId,
                startAmount: '1',
                endAmount: '1',
              },
            ],
            consideration: [
              {
                itemType: 1, // ERC20
                token: params.paymentTokenAddress,
                identifierOrCriteria: '0',
                startAmount: params.amount,
                endAmount: params.amount,
                recipient: params.accountAddress,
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
    },
  };
}

/**
 * Mock wallet connection for SeaportService
 */
function mockSeaportServiceConnection(
  service: SeaportService,
  testAddress: Address,
  mockSDK: any
) {
  // Create mock wallet adapter
  const mockAdapter = {
    getAddress: vi.fn().mockReturnValue(testAddress),
    getSigner: vi.fn().mockReturnValue({
      getAddress: vi.fn().mockResolvedValue(testAddress),
    }),
    checkNFTApproval: vi.fn().mockResolvedValue(true),
    approveNFT: vi.fn().mockResolvedValue(undefined),
    getTokenDecimals: vi.fn().mockResolvedValue(18),
    isConnected: vi.fn().mockReturnValue(true),
  };

  // Create mock config
  const mockConfig = {
    seaportAddress: '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC' as Address,
    conduitControllerAddress: '0x00000000F9490004C11Cef243f5400493c00Ad63' as Address,
    nftContractAddress: '0x1234567890123456789012345678901234567892' as Address,
    platformFeeBps: 250,
    platformFeeRecipient: '0x1234567890123456789012345678901234567893' as Address,
    network: {
      name: 'Avalanche Fuji Testnet',
      chainId: 43113,
      rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
      explorerUrl: 'https://testnet.snowtrace.io',
      chain: {
        id: 43113,
        name: 'Avalanche Fuji',
      },
    },
  };

  // Set internal state
  (service as any).sdk = mockSDK;
  (service as any).walletAdapter = mockAdapter;
  (service as any).config = mockConfig;
  (service as any).provider = {
    getNetwork: vi.fn().mockResolvedValue({ chainId: BigInt(43113) }),
  };
  (service as any).initialized = true;

  return { mockAdapter, mockConfig };
}

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate valid Ethereum addresses (non-zero, properly formatted)
 * Ensures exactly 40 hex characters after 0x prefix
 */
const addressArb = fc
  .array(fc.integer({ min: 0, max: 255 }), { minLength: 20, maxLength: 20 }) // 20 bytes = 40 hex chars
  .filter((bytes) => bytes.some(b => b !== 0)) // Ensure not all zeros
  .map((bytes) => `0x${bytes.map(b => b.toString(16).padStart(2, '0')).join('')}` as Address);

/**
 * Generate valid token IDs
 */
const tokenIdArb = fc.oneof(
  fc.integer({ min: 1, max: 10000 }).map(String),
  fc.uuid()
);

/**
 * Generate valid prices (in human-readable format, e.g., "100.5")
 */
const priceArb = fc
  .double({ min: 0.01, max: 1000000, noNaN: true, noDefaultInfinity: true })
  .map((price) => price.toFixed(2));

/**
 * Generate valid timestamps (future dates within 30 days)
 */
const futureTimestampArb = fc.integer({
  min: Math.floor(Date.now() / 1000),
  max: Math.floor(Date.now() / 1000) + 86400 * 30,
});

/**
 * Generate valid auction end times (recent past, but trading window still active)
 * Trading window is min(24h after auction, meeting start time)
 * So we need auction to have ended recently enough that 24h window is still open
 */
const auctionEndTimeArb = fc.integer({
  min: Math.floor(Date.now() / 1000) - 3600, // Up to 1 hour ago (so 23h of trading window left)
  max: Math.floor(Date.now() / 1000), // Now (full 24h trading window)
});

/**
 * Generate valid meeting start times (future, after auction end, ensures trading window is active)
 * Must be far enough in the future that the trading window hasn't expired
 */
const meetingStartTimeArb = (auctionEndTime: number) => {
  const now = Math.floor(Date.now() / 1000);
  const twentyFourHoursAfterAuction = auctionEndTime + 86400;
  
  // Meeting must be after the current time to ensure trading window is active
  const minMeetingTime = Math.max(now + 3600, auctionEndTime + 7200); // At least 1h from now, 2h after auction
  
  return fc.integer({
    min: minMeetingTime,
    max: auctionEndTime + 86400 * 7, // Up to 7 days after auction
  });
};

/**
 * Generate complete listing parameters
 */
const listingParamsArb = fc
  .tuple(
    addressArb, // nftContract
    tokenIdArb, // tokenId
    priceArb, // price
    addressArb, // creatorToken
    auctionEndTimeArb, // auctionEndTime
    addressArb // sellerAddress
  )
  .chain(([nftContract, tokenId, price, creatorToken, auctionEndTime, sellerAddress]) =>
    meetingStartTimeArb(auctionEndTime).map((meetingStartTime) => ({
      nftContract,
      tokenId,
      price,
      creatorToken,
      auctionEndTime,
      meetingStartTime,
      sellerAddress,
    }))
  );

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Listing Order Structure', () => {
  let service: SeaportService;
  const testAddress = '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0' as Address; // Valid 40-char hex address

  beforeEach(() => {
    service = new SeaportService();
  });

  /**
   * Property 1: Listing order structure correctness
   * 
   * For any valid listing parameters (tokenId, price, creatorToken, expiresAt),
   * the generated Seaport order should have:
   * - The NFT in the offer array
   * - The creator token in the consideration array with the correct amount
   * - Be signed by the Para wallet address
   * 
   * This property verifies that:
   * 1. Order structure follows Seaport protocol requirements
   * 2. NFT is correctly specified in the offer
   * 3. Payment token and amount are correctly specified in consideration
   * 4. Order is associated with the correct seller address
   * 5. Expiration time is set correctly based on trading window
   */
  it('Property 1: Listing order structure correctness', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params: CreateListingParams) => {
          // Setup: Mock SDK and connection
          const mockSDK = createMockOpenSeaSDK(testAddress);
          const { mockConfig } = mockSeaportServiceConnection(service, testAddress, mockSDK);

          // Override seller address to match test address
          const listingParams: CreateListingParams = {
            ...params,
            sellerAddress: testAddress,
          };

          // Execute: Create listing
          const orderHash = await service.createListing(listingParams);

          // Verify: Order hash is valid
          expect(orderHash).toBeDefined();
          expect(orderHash).toMatch(/^0x[a-fA-F0-9]{64}$/);

          // Verify: createListing was called with correct parameters
          expect(mockSDK.createListing).toHaveBeenCalled();
          const callArgs = mockSDK.createListing.mock.calls[0][0];

          // Verify: NFT is in the offer
          expect(callArgs.asset).toBeDefined();
          expect(callArgs.asset.tokenAddress).toBe(listingParams.nftContract);
          expect(callArgs.asset.tokenId).toBe(listingParams.tokenId);
          expect(callArgs.quantity).toBe(1); // Always 1 for ERC-721

          // Verify: Creator token is the payment token
          expect(callArgs.paymentTokenAddress).toBe(listingParams.creatorToken);

          // Verify: Price is correctly converted to wei
          const expectedPriceInWei = ethers.parseUnits(listingParams.price, 18);
          expect(callArgs.amount).toBe(expectedPriceInWei.toString());

          // Verify: Seller address is correct
          expect(callArgs.accountAddress).toBe(testAddress);

          // Verify: Expiration time is set correctly (trading window end)
          const expectedExpiration = Math.min(
            listingParams.auctionEndTime + 24 * 60 * 60,
            listingParams.meetingStartTime
          );
          expect(callArgs.expirationTime).toBe(expectedExpiration);

          return true;
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design doc
    );
  });

  /**
   * Property 1.1: NFT offer item structure
   * 
   * Verifies that the NFT offer item has the correct structure:
   * - itemType is 2 (ERC721)
   * - token address matches NFT contract
   * - identifier matches token ID
   * - amount is 1 (single NFT)
   */
  it('Property 1.1: NFT offer item has correct structure', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params: CreateListingParams) => {
          // Setup
          const mockSDK = createMockOpenSeaSDK(testAddress);
          mockSeaportServiceConnection(service, testAddress, mockSDK);

          const listingParams: CreateListingParams = {
            ...params,
            sellerAddress: testAddress,
          };

          // Execute
          await service.createListing(listingParams);

          // Get the created order from mock
          const callArgs = mockSDK.createListing.mock.calls[0][0];
          const createdOrder = await mockSDK.createListing(callArgs);

          // Verify NFT offer structure
          const offer = createdOrder.protocolData.parameters.offer;
          expect(offer).toHaveLength(1);
          expect(offer[0].itemType).toBe(2); // ERC721
          expect(offer[0].token).toBe(listingParams.nftContract);
          expect(offer[0].identifierOrCriteria).toBe(listingParams.tokenId);
          expect(offer[0].startAmount).toBe('1');
          expect(offer[0].endAmount).toBe('1');

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.2: Creator token consideration item structure
   * 
   * Verifies that the creator token consideration item has the correct structure:
   * - itemType is 1 (ERC20)
   * - token address matches creator token
   * - amount matches the listing price
   * - recipient is the seller
   */
  it('Property 1.2: Creator token consideration has correct structure', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params: CreateListingParams) => {
          // Setup
          const mockSDK = createMockOpenSeaSDK(testAddress);
          mockSeaportServiceConnection(service, testAddress, mockSDK);

          const listingParams: CreateListingParams = {
            ...params,
            sellerAddress: testAddress,
          };

          // Execute
          await service.createListing(listingParams);

          // Get the created order from mock
          const callArgs = mockSDK.createListing.mock.calls[0][0];
          const createdOrder = await mockSDK.createListing(callArgs);

          // Verify consideration structure
          const consideration = createdOrder.protocolData.parameters.consideration;
          expect(consideration).toHaveLength(1);
          expect(consideration[0].itemType).toBe(1); // ERC20
          expect(consideration[0].token).toBe(listingParams.creatorToken);
          expect(consideration[0].identifierOrCriteria).toBe('0'); // Always 0 for ERC20

          // Verify amount matches price
          const expectedAmount = ethers.parseUnits(listingParams.price, 18).toString();
          expect(consideration[0].startAmount).toBe(expectedAmount);
          expect(consideration[0].endAmount).toBe(expectedAmount);

          // Verify recipient is the seller
          expect(consideration[0].recipient).toBe(testAddress);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.3: Order offerer matches seller address
   * 
   * Verifies that the order offerer (signer) is always the seller address
   */
  it('Property 1.3: Order offerer matches seller address', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params: CreateListingParams) => {
          // Setup
          const mockSDK = createMockOpenSeaSDK(testAddress);
          mockSeaportServiceConnection(service, testAddress, mockSDK);

          const listingParams: CreateListingParams = {
            ...params,
            sellerAddress: testAddress,
          };

          // Execute
          await service.createListing(listingParams);

          // Get the created order from mock
          const callArgs = mockSDK.createListing.mock.calls[0][0];
          const createdOrder = await mockSDK.createListing(callArgs);

          // Verify offerer matches seller
          expect(createdOrder.protocolData.parameters.offerer).toBe(testAddress);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.4: Trading window expiration is correctly calculated
   * 
   * Verifies that the order expiration is set to the earlier of:
   * - 24 hours after auction end
   * - Meeting start time
   */
  it('Property 1.4: Trading window expiration is correctly calculated', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params: CreateListingParams) => {
          // Setup
          const mockSDK = createMockOpenSeaSDK(testAddress);
          mockSeaportServiceConnection(service, testAddress, mockSDK);

          const listingParams: CreateListingParams = {
            ...params,
            sellerAddress: testAddress,
          };

          // Calculate expected expiration
          const twentyFourHoursAfterAuction = listingParams.auctionEndTime + 24 * 60 * 60;
          const expectedExpiration = Math.min(
            twentyFourHoursAfterAuction,
            listingParams.meetingStartTime
          );

          // Execute
          await service.createListing(listingParams);

          // Verify expiration time
          const callArgs = mockSDK.createListing.mock.calls[0][0];
          expect(callArgs.expirationTime).toBe(expectedExpiration);

          // Verify expiration is not after meeting start
          expect(callArgs.expirationTime).toBeLessThanOrEqual(listingParams.meetingStartTime);

          // Verify expiration is not more than 24 hours after auction
          expect(callArgs.expirationTime).toBeLessThanOrEqual(twentyFourHoursAfterAuction);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.5: Price conversion to wei is accurate
   * 
   * Verifies that human-readable prices are correctly converted to wei
   * and that the conversion is reversible
   */
  it('Property 1.5: Price conversion to wei is accurate', async () => {
    await fc.assert(
      fc.asyncProperty(
        listingParamsArb,
        async (params: CreateListingParams) => {
          // Setup
          const mockSDK = createMockOpenSeaSDK(testAddress);
          mockSeaportServiceConnection(service, testAddress, mockSDK);

          const listingParams: CreateListingParams = {
            ...params,
            sellerAddress: testAddress,
          };

          // Execute
          await service.createListing(listingParams);

          // Get the amount from the call
          const callArgs = mockSDK.createListing.mock.calls[0][0];
          const amountInWei = callArgs.amount;

          // Verify conversion is accurate
          const expectedWei = ethers.parseUnits(listingParams.price, 18);
          expect(amountInWei).toBe(expectedWei.toString());

          // Verify reverse conversion
          const convertedBack = ethers.formatUnits(amountInWei, 18);
          const originalPrice = parseFloat(listingParams.price);
          const convertedPrice = parseFloat(convertedBack);

          // Allow for small floating point differences
          expect(Math.abs(convertedPrice - originalPrice)).toBeLessThan(0.000001);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.6: Invalid parameters are rejected
   * 
   * Verifies that listings with invalid parameters are properly rejected
   */
  it('Property 1.6: Invalid parameters are rejected', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          invalidType: fc.constantFrom('invalidAddress', 'emptyTokenId', 'zeroPrice', 'negativePrice'),
          validParams: listingParamsArb,
        }),
        async ({ invalidType, validParams }) => {
          // Setup
          const mockSDK = createMockOpenSeaSDK(testAddress);
          mockSeaportServiceConnection(service, testAddress, mockSDK);

          // Create invalid params based on type
          let invalidParams: CreateListingParams;
          let shouldThrow = true;

          switch (invalidType) {
            case 'invalidAddress':
              invalidParams = {
                ...validParams,
                nftContract: 'not-an-address' as Address,
                sellerAddress: testAddress,
              };
              break;
            case 'emptyTokenId':
              invalidParams = {
                ...validParams,
                tokenId: '',
                sellerAddress: testAddress,
              };
              break;
            case 'zeroPrice':
              invalidParams = {
                ...validParams,
                price: '0',
                sellerAddress: testAddress,
              };
              break;
            case 'negativePrice':
              invalidParams = {
                ...validParams,
                price: '-10',
                sellerAddress: testAddress,
              };
              break;
            default:
              invalidParams = validParams;
              shouldThrow = false;
          }

          // Execute and verify error is thrown
          if (shouldThrow) {
            let errorThrown = false;
            try {
              await service.createListing(invalidParams);
            } catch (error: any) {
              errorThrown = true;
              expect(error.message).toBeDefined();
            }
            expect(errorThrown).toBe(true);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.7: Order hash uniqueness
   * 
   * Verifies that different listing parameters produce different order hashes
   */
  it('Property 1.7: Different listings produce different order hashes', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.tuple(listingParamsArb, listingParamsArb),
        async ([params1, params2]) => {
          // Skip if parameters are identical
          if (
            params1.tokenId === params2.tokenId &&
            params1.price === params2.price &&
            params1.creatorToken === params2.creatorToken
          ) {
            return true;
          }

          // Setup
          const mockSDK = createMockOpenSeaSDK(testAddress);
          mockSeaportServiceConnection(service, testAddress, mockSDK);

          // Create first listing
          const orderHash1 = await service.createListing({
            ...params1,
            sellerAddress: testAddress,
          });

          // Reset mock
          mockSDK.createListing.mockClear();

          // Create second listing
          const orderHash2 = await service.createListing({
            ...params2,
            sellerAddress: testAddress,
          });

          // Verify order hashes are different (with high probability)
          // Note: In a real implementation, different parameters should always
          // produce different hashes due to salt/nonce
          if (
            params1.tokenId !== params2.tokenId ||
            params1.price !== params2.price ||
            params1.creatorToken !== params2.creatorToken
          ) {
            expect(orderHash1).not.toBe(orderHash2);
          }

          return true;
        }
      ),
      { numRuns: 50 } // Fewer runs since we're creating two listings per iteration
    );
  });
});
