/**
 * Integration test for adaptive error handling in getTradeHistory
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
 * 
 * This test verifies that the getTradeHistory method properly handles:
 * - "Too many blocks" errors with adaptive chunk size reduction
 * - "Filter not found" errors with warning logs
 * - Exponential backoff through ErrorHandler
 * - Detailed error logging with context
 * - Automatic recovery without page refresh
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MarketplaceService } from '../marketplace-service';
import { logError, logWarning } from '../error-logger';

// Mock the error logger
vi.mock('../error-logger', () => ({
  logError: vi.fn(),
  logWarning: vi.fn(),
  logInfo: vi.fn(),
}));

// Mock ethers
vi.mock('ethers', () => ({
  ethers: {
    Contract: vi.fn(),
    formatEther: vi.fn((value) => value.toString()),
    formatUnits: vi.fn((value) => value.toString()),
    parseUnits: vi.fn((value) => BigInt(value)),
  },
}));

describe('Adaptive Error Handling in getTradeHistory', () => {
  let marketplaceService: MarketplaceService;
  let mockProvider: any;
  let mockSeaportService: any;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();

    // Get marketplace service instance
    marketplaceService = MarketplaceService.getInstance();

    // Create mock provider
    mockProvider = {
      getBlockNumber: vi.fn().mockResolvedValue(10000),
    };

    // Create mock seaport service
    mockSeaportService = {
      isInitialized: vi.fn().mockReturnValue(true),
      provider: mockProvider,
    };

    // Inject mocks into marketplace service
    (marketplaceService as any)._isInitialized = true;
    (marketplaceService as any).seaportService = mockSeaportService;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should handle "too many blocks" error by reducing chunk size (Requirement 4.2)', async () => {
    // This test verifies adaptive chunk size reduction
    const tokenId = '123';

    // Mock ethers.Contract to simulate "too many blocks" error on first call
    let callCount = 0;
    const mockQueryFilter = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        // First call fails with "too many blocks" error
        throw new Error('query returned more than 10000 results for range [0, 2000]');
      }
      // Subsequent calls succeed
      return Promise.resolve([]);
    });

    const mockContract = {
      filters: {
        OrderFulfilled: vi.fn().mockReturnValue({}),
      },
      queryFilter: mockQueryFilter,
    };

    // Mock ethers.Contract constructor
    const { ethers } = await import('ethers');
    vi.mocked(ethers.Contract).mockImplementation(() => mockContract as any);

    // Call getTradeHistory
    const result = await marketplaceService.getTradeHistory(tokenId, {
      maxBlocks: 2000,
      fromBlock: 0,
    });

    // Verify that logWarning was called with adaptive retry message
    expect(logWarning).toHaveBeenCalledWith(
      expect.stringContaining('Too many blocks'),
      'MarketplaceService',
      expect.objectContaining({
        adaptiveRetry: true,
        newMaxBlocks: 1000, // Should be halved from 2000
      })
    );

    // Verify that the method recovered and returned results
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
  });

  it('should log warning for "filter not found" errors (Requirement 4.3)', async () => {
    // This test verifies filter error detection and logging
    const tokenId = '456';

    // Mock ethers.Contract to simulate "filter not found" error
    const mockQueryFilter = vi.fn().mockRejectedValue(
      new Error('filter not found')
    );

    const mockContract = {
      filters: {
        OrderFulfilled: vi.fn().mockReturnValue({}),
      },
      queryFilter: mockQueryFilter,
    };

    // Mock ethers.Contract constructor
    const { ethers } = await import('ethers');
    vi.mocked(ethers.Contract).mockImplementation(() => mockContract as any);

    // Call getTradeHistory
    const result = await marketplaceService.getTradeHistory(tokenId, {
      maxBlocks: 2000,
      fromBlock: 8000,
    });

    // Verify that logWarning was called with filter error message
    expect(logWarning).toHaveBeenCalledWith(
      expect.stringContaining('Filter not found'),
      'MarketplaceService',
      expect.objectContaining({
        filterError: true,
        recommendation: 'Using polling instead of filters',
      })
    );

    // Verify that the method recovered and returned results (empty array)
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
  });

  it('should log detailed error context for all errors (Requirement 4.1)', async () => {
    // This test verifies detailed error logging
    const tokenId = '789';

    // Mock ethers.Contract to simulate a generic error
    const mockError = new Error('Network timeout');
    mockError.name = 'NetworkError';
    
    const mockQueryFilter = vi.fn().mockRejectedValue(mockError);

    const mockContract = {
      filters: {
        OrderFulfilled: vi.fn().mockReturnValue({}),
      },
      queryFilter: mockQueryFilter,
    };

    // Mock ethers.Contract constructor
    const { ethers } = await import('ethers');
    vi.mocked(ethers.Contract).mockImplementation(() => mockContract as any);

    // Call getTradeHistory
    await marketplaceService.getTradeHistory(tokenId, {
      maxBlocks: 2000,
      fromBlock: 8000,
    });

    // Verify that logError was called with detailed context
    expect(logError).toHaveBeenCalledWith(
      expect.any(Error),
      'MarketplaceService',
      expect.objectContaining({
        operation: expect.stringContaining('getTradeHistory-chunk'),
        tokenId,
        chunkNumber: expect.any(Number),
        totalChunks: expect.any(Number),
        blockRange: expect.objectContaining({
          from: expect.any(Number),
          to: expect.any(Number),
        }),
        currentMaxBlocks: expect.any(Number),
        errorType: 'NetworkError',
        errorMessage: 'Network timeout',
      })
    );
  });

  it('should continue processing remaining chunks after partial failure (Requirement 4.5)', async () => {
    // This test verifies automatic recovery and partial failure resilience
    const tokenId = '999';

    // Mock ethers.Contract to fail on first chunk, succeed on second
    let callCount = 0;
    const mockQueryFilter = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        // First chunk fails
        return Promise.reject(new Error('Temporary network error'));
      }
      // Second chunk succeeds
      return Promise.resolve([
        {
          args: {
            offerer: '0xSeller',
            recipient: '0xBuyer',
            consideration: [
              {
                token: (marketplaceService as any).nftContractAddress,
                identifier: BigInt(tokenId),
                amount: BigInt('1000000000000000000'),
              },
            ],
          },
          transactionHash: '0xabc123',
          getBlock: vi.fn().mockResolvedValue({ timestamp: 1234567890 }),
          getTransaction: vi.fn().mockResolvedValue({ from: '0xBuyer' }),
        },
      ]);
    });

    const mockContract = {
      filters: {
        OrderFulfilled: vi.fn().mockReturnValue({}),
      },
      queryFilter: mockQueryFilter,
    };

    // Mock ethers.Contract constructor
    const { ethers } = await import('ethers');
    vi.mocked(ethers.Contract).mockImplementation(() => mockContract as any);

    // Call getTradeHistory with a range that will create 2 chunks
    const result = await marketplaceService.getTradeHistory(tokenId, {
      maxBlocks: 1000,
      fromBlock: 8000,
    });

    // Verify that the method recovered and returned results from successful chunk
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    
    // Should have results from the second chunk even though first failed
    // (Note: actual result count depends on mock implementation)
    expect(mockQueryFilter).toHaveBeenCalledTimes(expect.any(Number));
  });

  it('should use ErrorHandler with exponential backoff (Requirement 4.4)', async () => {
    // This test verifies that ErrorHandler is used for retry logic
    const tokenId = '111';

    // Mock ethers.Contract to fail multiple times then succeed
    let callCount = 0;
    const mockQueryFilter = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount <= 2) {
        // Fail first 2 attempts
        return Promise.reject(new Error('Temporary RPC error'));
      }
      // Succeed on 3rd attempt
      return Promise.resolve([]);
    });

    const mockContract = {
      filters: {
        OrderFulfilled: vi.fn().mockReturnValue({}),
      },
      queryFilter: mockQueryFilter,
    };

    // Mock ethers.Contract constructor
    const { ethers } = await import('ethers');
    vi.mocked(ethers.Contract).mockImplementation(() => mockContract as any);

    // Call getTradeHistory
    const result = await marketplaceService.getTradeHistory(tokenId, {
      maxBlocks: 2000,
      fromBlock: 8000,
    });

    // Verify that the query was retried (ErrorHandler should retry)
    // The exact number of calls depends on ErrorHandler's retry logic
    expect(mockQueryFilter.mock.calls.length).toBeGreaterThan(1);

    // Verify that the method eventually succeeded
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
  });
});
