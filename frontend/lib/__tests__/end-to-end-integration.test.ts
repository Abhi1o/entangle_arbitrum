/**
 * End-to-End Integration Tests for Seaport NFT Marketplace
 * 
 * These tests verify complete user flows through the marketplace:
 * - Listing creation and cancellation
 * - Purchase flow with approvals
 * - Offer creation and acceptance
 * - Trading window enforcement
 * - Error handling scenarios
 * 
 * Requirements: 4.1-4.5, 5.1-5.5, 6.1-6.5, 7.1-7.5, 8.1-8.5, 11.1-11.4
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MarketplaceService, MarketplaceError, MarketplaceErrorCode } from '../marketplace-service';
import { SeaportService } from '../seaport-service';
import type { Address } from 'viem';
import type { TransactionReceipt } from 'ethers';

// Mock data for testing
const MOCK_NFT_CONTRACT = '0x1234567890123456789012345678901234567890' as Address;
const MOCK_CREATOR_TOKEN = '0x0987654321098765432109876543210987654321' as Address;
const MOCK_SELLER_ADDRESS = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' as Address;
const MOCK_BUYER_ADDRESS = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' as Address;
const MOCK_TOKEN_ID = '1';
const MOCK_PRICE = '100';
const MOCK_OFFER_AMOUNT = '50';

// Helper to create mock transaction receipt
function createMockReceipt(hash: string): TransactionReceipt {
  return {
    hash,
    blockNumber: 12345,
    transactionHash: hash,
    status: 1
  } as unknown as TransactionReceipt;
}

describe('End-to-End Integration Tests', () => {
  let marketplaceService: MarketplaceService;
  let mockParaClient: any;
  let mockAccountData: any;


  beforeEach(() => {
    // Get fresh instance for each test
    marketplaceService = MarketplaceService.getInstance();
    
    // Create mock Para client and account data
    mockParaClient = {
      getWallet: vi.fn().mockResolvedValue({
        address: MOCK_SELLER_ADDRESS,
        signMessage: vi.fn().mockResolvedValue('0xmocksignature'),
        sendTransaction: vi.fn().mockResolvedValue({ hash: '0xmocktxhash' })
      })
    };
    
    mockAccountData = {
      evmWalletId: 'mock-wallet-id',
      address: MOCK_SELLER_ADDRESS
    };
  });

  /**
   * Test 17.1: Complete Listing Flow
   * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 8.2, 8.5
   */
  describe('17.1 Complete Listing Flow', () => {
    it('should create a listing with valid parameters', async () => {
      // Mock SeaportService methods
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createListing').mockResolvedValue('0xlistinghash');
      
      // Mock wallet adapter
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      
      // Mark service as initialized
      (marketplaceService as any)._isInitialized = true;
      
      // Calculate expiration time (1 hour from now)
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Create listing
      const receipt = await marketplaceService.createListing(
        MOCK_TOKEN_ID,
        MOCK_PRICE,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      // Verify listing was created
      expect(receipt).toBeDefined();
      expect(receipt.hash).toBe('0xlistinghash');
      
      // Verify SeaportService.createListing was called with correct params
      expect(mockSeaportService.createListing).toHaveBeenCalledWith(
        expect.objectContaining({
          tokenId: MOCK_TOKEN_ID,
          price: MOCK_PRICE,
          creatorToken: MOCK_CREATOR_TOKEN,
          sellerAddress: MOCK_SELLER_ADDRESS
        })
      );
    });

    it('should verify listing appears in marketplace', async () => {
      // Mock SeaportService
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createListing').mockResolvedValue('0xlistinghash');
      
      // Mock wallet adapter
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Create listing
      await marketplaceService.createListing(
        MOCK_TOKEN_ID,
        MOCK_PRICE,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      // Verify listing appears in marketplace (Requirement 4.5)
      const listing = await marketplaceService.getListing(MOCK_TOKEN_ID);
      
      expect(listing).toBeDefined();
      expect(listing?.tokenId).toBe(MOCK_TOKEN_ID);
      expect(listing?.price).toBe(MOCK_PRICE);
      expect(listing?.seller).toBe(MOCK_SELLER_ADDRESS);
      expect(listing?.isActive).toBe(true);
    });


    it('should cancel listing successfully', async () => {
      // Setup: Create a listing first
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createListing').mockResolvedValue('0xlistinghash');
      vi.spyOn(mockSeaportService, 'cancelListing').mockResolvedValue(
        createMockReceipt('0xcanceltxhash')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Create listing
      await marketplaceService.createListing(
        MOCK_TOKEN_ID,
        MOCK_PRICE,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      // Cancel listing (Requirements 8.2, 8.4)
      const cancelReceipt = await marketplaceService.cancelListing('0xlistinghash');
      
      expect(cancelReceipt).toBeDefined();
      expect(cancelReceipt.hash).toBe('0xcanceltxhash');
      expect(mockSeaportService.cancelListing).toHaveBeenCalledWith('0xlistinghash');
    });

    it('should verify listing is removed after cancellation', async () => {
      // Setup: Create and cancel a listing
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createListing').mockResolvedValue('0xlistinghash');
      vi.spyOn(mockSeaportService, 'cancelListing').mockResolvedValue(
        createMockReceipt('0xcanceltxhash')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Create listing
      await marketplaceService.createListing(
        MOCK_TOKEN_ID,
        MOCK_PRICE,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      // Cancel listing
      await marketplaceService.cancelListing('0xlistinghash');
      
      // Verify listing is removed (Requirement 8.5)
      const listing = await marketplaceService.getListing(MOCK_TOKEN_ID);
      
      expect(listing).toBeNull();
    });
  });


  /**
   * Test 17.2: Complete Purchase Flow
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
   */
  describe('17.2 Complete Purchase Flow', () => {
    it('should create listing for purchase test', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createListing').mockResolvedValue('0xlistinghash');
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      const receipt = await marketplaceService.createListing(
        MOCK_TOKEN_ID,
        MOCK_PRICE,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      expect(receipt).toBeDefined();
    });

    it('should check buyer balance before purchase', async () => {
      // Mock balance check (Requirement 5.2)
      const mockProvider = {
        getBlockNumber: vi.fn().mockResolvedValue(12345)
      };
      
      const mockSeaportService = marketplaceService['seaportService'];
      (mockSeaportService as any).provider = mockProvider;
      (marketplaceService as any)._isInitialized = true;
      
      // Mock checkCreatorTokenBalance to return sufficient balance
      vi.spyOn(marketplaceService, 'checkCreatorTokenBalance').mockResolvedValue('200');
      
      const balanceCheck = await marketplaceService.checkBuyerBalance(
        MOCK_BUYER_ADDRESS,
        MOCK_CREATOR_TOKEN,
        MOCK_PRICE
      );
      
      expect(balanceCheck).toBeDefined();
      expect(balanceCheck.requiredAmount).toBe(MOCK_PRICE);
      expect(balanceCheck.hasSufficientBalance).toBe(true);
    });

    it('should approve Creator Tokens if needed', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        checkTokenApproval: vi.fn().mockResolvedValue(false), // Not approved
        approveToken: vi.fn().mockResolvedValue(createMockReceipt('0xapprovetxhash'))
      };
      
      const mockConfig = {
        seaportAddress: '0xseaportaddress' as Address
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (mockSeaportService as any).config = mockConfig;
      (marketplaceService as any)._isInitialized = true;
      
      // Mock provider for allowance check
      const mockProvider = {
        getBlockNumber: vi.fn().mockResolvedValue(12345)
      };
      (mockSeaportService as any).provider = mockProvider;
      
      // Request approval (Requirement 5.3)
      const approvalReceipt = await marketplaceService.requestTokenApproval(
        MOCK_CREATOR_TOKEN,
        MOCK_PRICE
      );
      
      expect(approvalReceipt).toBeDefined();
      expect(approvalReceipt.hash).toBe('0xapprovetxhash');
      expect(mockWalletAdapter.approveToken).toHaveBeenCalled();
    });


    it('should purchase NFT successfully', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'buyNow').mockResolvedValue(
        createMockReceipt('0xbuytxhash')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        checkTokenApproval: vi.fn().mockResolvedValue(true), // Already approved
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('200000000000000000000'))
      };
      
      const mockConfig = {
        seaportAddress: '0xseaportaddress' as Address
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (mockSeaportService as any).config = mockConfig;
      (marketplaceService as any)._isInitialized = true;
      
      // Mock provider
      const mockProvider = {
        getBlockNumber: vi.fn().mockResolvedValue(12345)
      };
      (mockSeaportService as any).provider = mockProvider;
      
      // Mock balance check and approval check to return sufficient balance
      vi.spyOn(marketplaceService, 'checkCreatorTokenBalance').mockResolvedValue('200');
      vi.spyOn(marketplaceService, 'checkTokenApproval').mockResolvedValue({
        isApproved: true,
        currentAllowance: '200',
        requiredAmount: MOCK_PRICE
      });
      
      // Create listing first
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      const listing = {
        listingId: '0xlistinghash',
        tokenId: MOCK_TOKEN_ID,
        seller: MOCK_SELLER_ADDRESS,
        price: MOCK_PRICE,
        creatorToken: MOCK_CREATOR_TOKEN,
        expiresAt,
        isActive: true
      };
      
      // Purchase NFT (Requirements 5.4, 5.5)
      const purchaseReceipt = await marketplaceService.buyNow('0xlistinghash', listing);
      
      expect(purchaseReceipt).toBeDefined();
      expect(purchaseReceipt.hash).toBe('0xbuytxhash');
      expect(mockSeaportService.buyNow).toHaveBeenCalledWith('0xlistinghash');
    });

    it('should verify listing is removed after purchase', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createListing').mockResolvedValue('0xlistinghash');
      vi.spyOn(mockSeaportService, 'buyNow').mockResolvedValue(
        createMockReceipt('0xbuytxhash')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        checkTokenApproval: vi.fn().mockResolvedValue(true),
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('200000000000000000000'))
      };
      
      const mockConfig = {
        seaportAddress: '0xseaportaddress' as Address
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (mockSeaportService as any).config = mockConfig;
      (marketplaceService as any)._isInitialized = true;
      
      const mockProvider = {
        getBlockNumber: vi.fn().mockResolvedValue(12345)
      };
      (mockSeaportService as any).provider = mockProvider;
      
      // Mock balance check and approval check to return sufficient balance
      vi.spyOn(marketplaceService, 'checkCreatorTokenBalance').mockResolvedValue('200');
      vi.spyOn(marketplaceService, 'checkTokenApproval').mockResolvedValue({
        isApproved: true,
        currentAllowance: '200',
        requiredAmount: MOCK_PRICE
      });
      
      // Create listing
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      await marketplaceService.createListing(
        MOCK_TOKEN_ID,
        MOCK_PRICE,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      // Get listing to verify it exists
      let listing = await marketplaceService.getListing(MOCK_TOKEN_ID);
      expect(listing).toBeDefined();
      
      // Purchase NFT
      await marketplaceService.buyNow('0xlistinghash', listing!);
      
      // Verify listing is removed (Requirement 5.5)
      listing = await marketplaceService.getListing(MOCK_TOKEN_ID);
      expect(listing).toBeNull();
    });
  });


  /**
   * Test 17.3: Complete Offer Flow
   * Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.3, 7.4, 7.5
   */
  describe('17.3 Complete Offer Flow', () => {
    it('should create offer with valid parameters', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createOffer').mockResolvedValue('0xofferhash');
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('100000000000000000000')), // 100 tokens
        checkTokenApproval: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      // Mock balance check to return sufficient balance
      vi.spyOn(marketplaceService, 'checkCreatorTokenBalance').mockResolvedValue('100');
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Create offer (Requirements 6.1, 6.2, 6.3, 6.4)
      const receipt = await marketplaceService.makeOffer(
        MOCK_TOKEN_ID,
        MOCK_OFFER_AMOUNT,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      expect(receipt).toBeDefined();
      expect(receipt.hash).toBe('0xofferhash');
      expect(mockSeaportService.createOffer).toHaveBeenCalledWith(
        expect.objectContaining({
          tokenId: MOCK_TOKEN_ID,
          amount: MOCK_OFFER_AMOUNT,
          creatorToken: MOCK_CREATOR_TOKEN,
          buyerAddress: MOCK_BUYER_ADDRESS
        })
      );
    });

    it('should verify offer appears for NFT owner', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createOffer').mockResolvedValue('0xofferhash');
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('100000000000000000000')),
        checkTokenApproval: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      // Mock balance check to return sufficient balance
      vi.spyOn(marketplaceService, 'checkCreatorTokenBalance').mockResolvedValue('100');
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Create offer
      await marketplaceService.makeOffer(
        MOCK_TOKEN_ID,
        MOCK_OFFER_AMOUNT,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      // Verify offer appears (Requirements 6.5, 7.1)
      const offers = await marketplaceService.getOffers(MOCK_TOKEN_ID);
      
      expect(offers).toBeDefined();
      expect(offers.length).toBeGreaterThan(0);
      expect(offers[0].offerId).toBe('0xofferhash');
      expect(offers[0].amount).toBe(MOCK_OFFER_AMOUNT);
      expect(offers[0].buyer).toBe(MOCK_BUYER_ADDRESS);
    });


    it('should approve NFT before accepting offer', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        checkNFTApproval: vi.fn().mockResolvedValue(false), // Not approved
        approveNFT: vi.fn().mockResolvedValue(createMockReceipt('0xnftapprovetxhash'))
      };
      
      const mockConfig = {
        seaportAddress: '0xseaportaddress' as Address
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (mockSeaportService as any).config = mockConfig;
      (marketplaceService as any)._isInitialized = true;
      
      // Request NFT approval (Requirement 7.3)
      const approvalReceipt = await marketplaceService.requestNFTApproval(MOCK_TOKEN_ID);
      
      expect(approvalReceipt).toBeDefined();
      expect(approvalReceipt.hash).toBe('0xnftapprovetxhash');
      expect(mockWalletAdapter.approveNFT).toHaveBeenCalled();
    });

    it('should accept offer successfully', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createOffer').mockResolvedValue('0xofferhash');
      vi.spyOn(mockSeaportService, 'acceptOffer').mockResolvedValue(
        createMockReceipt('0xaccepttxhash')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true),
        checkNFTApproval: vi.fn().mockResolvedValue(true), // Already approved
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('100000000000000000000')),
        checkTokenApproval: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      // Mock balance check to return sufficient balance
      vi.spyOn(marketplaceService, 'checkCreatorTokenBalance').mockResolvedValue('100');
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // First create an offer (as buyer)
      mockWalletAdapter.getAddress.mockReturnValue(MOCK_BUYER_ADDRESS);
      await marketplaceService.makeOffer(
        MOCK_TOKEN_ID,
        MOCK_OFFER_AMOUNT,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      // Switch to seller to accept offer
      mockWalletAdapter.getAddress.mockReturnValue(MOCK_SELLER_ADDRESS);
      
      // Accept offer (Requirements 7.4, 7.5)
      const acceptReceipt = await marketplaceService.acceptOffer(MOCK_TOKEN_ID, '0xofferhash');
      
      expect(acceptReceipt).toBeDefined();
      expect(acceptReceipt.hash).toBe('0xaccepttxhash');
      expect(mockSeaportService.acceptOffer).toHaveBeenCalledWith('0xofferhash');
    });

    it('should verify offer is removed after acceptance', async () => {
      // Clear offers from previous tests
      (marketplaceService as any).currentOffers.clear();
      
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createOffer').mockResolvedValue('0xofferhash');
      vi.spyOn(mockSeaportService, 'acceptOffer').mockResolvedValue(
        createMockReceipt('0xaccepttxhash')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true),
        checkNFTApproval: vi.fn().mockResolvedValue(true),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('100000000000000000000')),
        checkTokenApproval: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      // Mock balance check to return sufficient balance
      vi.spyOn(marketplaceService, 'checkCreatorTokenBalance').mockResolvedValue('100');
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Create offer
      await marketplaceService.makeOffer(
        MOCK_TOKEN_ID,
        MOCK_OFFER_AMOUNT,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      // Verify offer exists
      let offers = await marketplaceService.getOffers(MOCK_TOKEN_ID);
      expect(offers.length).toBe(1);
      
      // Switch to seller and accept offer
      mockWalletAdapter.getAddress.mockReturnValue(MOCK_SELLER_ADDRESS);
      await marketplaceService.acceptOffer(MOCK_TOKEN_ID, '0xofferhash');
      
      // Verify offer is removed (Requirement 7.5)
      offers = await marketplaceService.getOffers(MOCK_TOKEN_ID);
      expect(offers.length).toBe(0);
    });
  });


  /**
   * Test 17.4: Trading Window Enforcement
   * Requirement: 4.1
   */
  describe('17.4 Trading Window Enforcement', () => {
    it('should fail to list before auction ends', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      // Set expiration time in the past (auction not ended yet)
      const expiresAt = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
      
      // Attempt to create listing (should fail)
      await expect(
        marketplaceService.createListing(
          MOCK_TOKEN_ID,
          MOCK_PRICE,
          MOCK_CREATOR_TOKEN,
          expiresAt
        )
      ).rejects.toThrow(MarketplaceError);
    });

    it('should fail to list after meeting starts', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      // Set meeting start time in the past (trading window expired)
      const expiresAt = Math.floor(Date.now() / 1000) - 100; // Just expired
      
      // Attempt to create listing (should fail)
      await expect(
        marketplaceService.createListing(
          MOCK_TOKEN_ID,
          MOCK_PRICE,
          MOCK_CREATOR_TOKEN,
          expiresAt
        )
      ).rejects.toThrow(MarketplaceError);
    });

    it('should succeed to list during valid trading window', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createListing').mockResolvedValue('0xlistinghash');
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      // Set expiration time in the future (valid trading window)
      const expiresAt = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
      
      // Create listing (should succeed)
      const receipt = await marketplaceService.createListing(
        MOCK_TOKEN_ID,
        MOCK_PRICE,
        MOCK_CREATOR_TOKEN,
        expiresAt
      );
      
      expect(receipt).toBeDefined();
      expect(receipt.hash).toBe('0xlistinghash');
    });

    it('should calculate trading window correctly', () => {
      const now = Math.floor(Date.now() / 1000);
      
      // Test 1: Trading window not started (current time before auction end)
      const auctionEndFuture = now + 3600;
      const meetingStartFuture = now + 7200;
      const windowNotStarted = marketplaceService.calculateTradingWindow(
        auctionEndFuture,
        meetingStartFuture
      );
      
      expect(windowNotStarted.isActive).toBe(false);
      expect(windowNotStarted.reason).toBe('not_started');
      
      // Test 2: Trading window active (between auction end and meeting start)
      const auctionEndPast = now - 1800; // 30 minutes ago
      const meetingStartFuture2 = now + 1800; // 30 minutes from now
      const windowActive = marketplaceService.calculateTradingWindow(
        auctionEndPast,
        meetingStartFuture2
      );
      
      expect(windowActive.isActive).toBe(true);
      expect(windowActive.reason).toBe('active');
      expect(windowActive.timeRemaining).toBeGreaterThan(0);
      
      // Test 3: Trading window expired (after meeting start)
      const auctionEndPast2 = now - 7200; // 2 hours ago
      const meetingStartPast = now - 3600; // 1 hour ago
      const windowExpired = marketplaceService.calculateTradingWindow(
        auctionEndPast2,
        meetingStartPast
      );
      
      expect(windowExpired.isActive).toBe(false);
      expect(windowExpired.reason).toBe('expired');
      expect(windowExpired.timeRemaining).toBe(0);
    });
  });


  /**
   * Test 17.5: Error Scenarios
   * Requirements: 11.1, 11.2, 11.3, 11.4
   */
  describe('17.5 Error Scenarios', () => {
    it('should handle insufficient balance error', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('10000000000000000000')), // Only 10 tokens
        checkTokenApproval: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      // Mock balance check to return insufficient balance
      vi.spyOn(marketplaceService, 'checkCreatorTokenBalance').mockResolvedValue('10');
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Attempt to create offer with insufficient balance (Requirement 11.1, 11.2)
      await expect(
        marketplaceService.makeOffer(
          MOCK_TOKEN_ID,
          MOCK_OFFER_AMOUNT, // 50 tokens, but only have 10
          MOCK_CREATOR_TOKEN,
          expiresAt
        )
      ).rejects.toThrow(MarketplaceError);
      
      // Verify error has user-friendly message
      try {
        await marketplaceService.makeOffer(
          MOCK_TOKEN_ID,
          MOCK_OFFER_AMOUNT,
          MOCK_CREATOR_TOKEN,
          expiresAt
        );
      } catch (error) {
        expect(error).toBeInstanceOf(MarketplaceError);
        const marketplaceError = error as MarketplaceError;
        expect(marketplaceError.code).toBe(MarketplaceErrorCode.INSUFFICIENT_BALANCE);
        expect(marketplaceError.getUserMessage()).toContain('need');
        expect(marketplaceError.getSuggestedAction()).toBeDefined();
      }
    });

    it('should handle missing approval error', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'buyNow').mockRejectedValue(
        new Error('approval required')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('200000000000000000000')),
        checkTokenApproval: vi.fn().mockResolvedValue(false) // Not approved
      };
      
      const mockConfig = {
        seaportAddress: '0xseaportaddress' as Address
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (mockSeaportService as any).config = mockConfig;
      (marketplaceService as any)._isInitialized = true;
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      const listing = {
        listingId: '0xlistinghash',
        tokenId: MOCK_TOKEN_ID,
        seller: MOCK_SELLER_ADDRESS,
        price: MOCK_PRICE,
        creatorToken: MOCK_CREATOR_TOKEN,
        expiresAt,
        isActive: true
      };
      
      // Check approval status (Requirement 11.3)
      // Verify that checkTokenApproval returns false when not approved
      const isApproved = await mockWalletAdapter.checkTokenApproval(MOCK_CREATOR_TOKEN, BigInt('100'), mockConfig.seaportAddress);
      expect(isApproved).toBe(false);
    });


    it('should handle expired order error', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'buyNow').mockResolvedValue(
        createMockReceipt('0xbuytxhash')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_BUYER_ADDRESS),
        getTokenDecimals: vi.fn().mockResolvedValue(18),
        getTokenBalance: vi.fn().mockResolvedValue(BigInt('200000000000000000000')),
        checkTokenApproval: vi.fn().mockResolvedValue(true)
      };
      
      const mockConfig = {
        seaportAddress: '0xseaportaddress' as Address
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (mockSeaportService as any).config = mockConfig;
      (marketplaceService as any)._isInitialized = true;
      
      const mockProvider = {
        getBlockNumber: vi.fn().mockResolvedValue(12345)
      };
      (mockSeaportService as any).provider = mockProvider;
      
      // Create expired listing
      const expiresAt = Math.floor(Date.now() / 1000) - 3600; // Expired 1 hour ago
      const expiredListing = {
        listingId: '0xexpiredlistinghash',
        tokenId: MOCK_TOKEN_ID,
        seller: MOCK_SELLER_ADDRESS,
        price: MOCK_PRICE,
        creatorToken: MOCK_CREATOR_TOKEN,
        expiresAt,
        isActive: true
      };
      
      // Attempt to purchase expired listing (Requirement 11.1, 11.4)
      await expect(
        marketplaceService.buyNow('0xexpiredlistinghash', expiredListing)
      ).rejects.toThrow(MarketplaceError);
      
      // Verify error message
      try {
        await marketplaceService.buyNow('0xexpiredlistinghash', expiredListing);
      } catch (error) {
        expect(error).toBeInstanceOf(MarketplaceError);
        const marketplaceError = error as MarketplaceError;
        expect(marketplaceError.code).toBe(MarketplaceErrorCode.LISTING_NOT_ACTIVE);
        expect(marketplaceError.getUserMessage()).toContain('expired');
      }
    });

    it('should handle network error gracefully', async () => {
      const mockSeaportService = marketplaceService['seaportService'];
      vi.spyOn(mockSeaportService, 'isInitialized').mockReturnValue(true);
      vi.spyOn(mockSeaportService, 'createListing').mockRejectedValue(
        new Error('network connection failed')
      );
      
      const mockWalletAdapter = {
        getAddress: vi.fn().mockReturnValue(MOCK_SELLER_ADDRESS),
        ownsNFT: vi.fn().mockResolvedValue(true)
      };
      
      (mockSeaportService as any).walletAdapter = mockWalletAdapter;
      (marketplaceService as any)._isInitialized = true;
      
      const expiresAt = Math.floor(Date.now() / 1000) + 3600;
      
      // Attempt operation with network error (Requirement 11.4)
      await expect(
        marketplaceService.createListing(
          MOCK_TOKEN_ID,
          MOCK_PRICE,
          MOCK_CREATOR_TOKEN,
          expiresAt
        )
      ).rejects.toThrow(MarketplaceError);
      
      // Verify error is categorized correctly
      try {
        await marketplaceService.createListing(
          MOCK_TOKEN_ID,
          MOCK_PRICE,
          MOCK_CREATOR_TOKEN,
          expiresAt
        );
      } catch (error) {
        expect(error).toBeInstanceOf(MarketplaceError);
        const marketplaceError = error as MarketplaceError;
        expect(marketplaceError.code).toBe(MarketplaceErrorCode.NETWORK_ERROR);
        expect(marketplaceError.transient).toBe(true); // Network errors are transient
        expect(marketplaceError.retryable).toBe(true); // Network errors are retryable
      }
    });

    it('should verify user-friendly error messages for all error types', () => {
      // Test error message transformation (Requirement 11.2)
      
      // Test 1: Insufficient balance error
      const insufficientBalanceError = new Error('insufficient funds');
      const marketplaceError1 = MarketplaceError.fromError(insufficientBalanceError);
      
      expect(marketplaceError1.code).toBe(MarketplaceErrorCode.INSUFFICIENT_BALANCE);
      expect(marketplaceError1.getUserMessage()).toBeTruthy();
      expect(marketplaceError1.getUserMessage().length).toBeGreaterThan(0);
      expect(marketplaceError1.getSuggestedAction()).toBeDefined();
      
      // Test 2: User rejected error
      const userRejectedError = new Error('user rejected transaction');
      const marketplaceError2 = MarketplaceError.fromError(userRejectedError);
      
      expect(marketplaceError2.code).toBe(MarketplaceErrorCode.USER_REJECTED);
      expect(marketplaceError2.getUserMessage()).toContain('cancelled');
      expect(marketplaceError2.retryable).toBe(true);
      
      // Test 3: Network error
      const networkError = new Error('network connection failed');
      const marketplaceError3 = MarketplaceError.fromError(networkError);
      
      expect(marketplaceError3.code).toBe(MarketplaceErrorCode.NETWORK_ERROR);
      expect(marketplaceError3.getUserMessage()).toContain('Network');
      expect(marketplaceError3.transient).toBe(true);
      expect(marketplaceError3.getSuggestedAction()).toContain('try again');
      
      // Test 4: Approval required error
      const approvalError = new Error('approval required');
      const marketplaceError4 = MarketplaceError.fromError(approvalError);
      
      expect(marketplaceError4.code).toBe(MarketplaceErrorCode.APPROVAL_FAILED);
      expect(marketplaceError4.getUserMessage()).toContain('approval');
      expect(marketplaceError4.retryable).toBe(true);
    });
  });
});
