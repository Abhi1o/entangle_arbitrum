/**
 * BlockRangePaginator Utility Tests
 * Verify block range chunking and history depth limiting
 */

import { describe, test, expect } from 'vitest';
import { BlockRangePaginator } from '../block-range-paginator';
import * as fc from 'fast-check';

describe('BlockRangePaginator', () => {
  describe('chunkRange', () => {
    test('returns single chunk when range is within limit', () => {
      const paginator = new BlockRangePaginator({ maxBlocksPerQuery: 2000, maxHistoryDepth: 50000 });
      const chunks = paginator.chunkRange(1000, 2000);
      
      expect(chunks).toHaveLength(1);
      expect(chunks[0]).toEqual({ from: 1000, to: 2000 });
    });

    test('splits large range into multiple chunks', () => {
      const paginator = new BlockRangePaginator({ maxBlocksPerQuery: 2000, maxHistoryDepth: 50000 });
      const chunks = paginator.chunkRange(1000, 6000);
      
      expect(chunks).toHaveLength(3);
      expect(chunks[0]).toEqual({ from: 1000, to: 2999 });
      expect(chunks[1]).toEqual({ from: 3000, to: 4999 });
      expect(chunks[2]).toEqual({ from: 5000, to: 6000 });
    });

    test('throws error for negative block numbers', () => {
      const paginator = new BlockRangePaginator();
      
      expect(() => paginator.chunkRange(-1, 1000)).toThrow('Block numbers must be non-negative');
      expect(() => paginator.chunkRange(0, -1)).toThrow('Block numbers must be non-negative');
    });

    test('throws error when fromBlock > toBlock', () => {
      const paginator = new BlockRangePaginator();
      
      expect(() => paginator.chunkRange(5000, 1000)).toThrow('fromBlock must be less than or equal to toBlock');
    });
  });

  describe('calculateFromBlock', () => {
    test('calculates from block based on history depth', () => {
      const paginator = new BlockRangePaginator({ maxBlocksPerQuery: 2000, maxHistoryDepth: 50000 });
      const fromBlock = paginator.calculateFromBlock(100000);
      
      expect(fromBlock).toBe(50000); // 100000 - 50000
    });

    test('returns 0 when calculated from block would be negative', () => {
      const paginator = new BlockRangePaginator({ maxBlocksPerQuery: 2000, maxHistoryDepth: 50000 });
      const fromBlock = paginator.calculateFromBlock(30000);
      
      expect(fromBlock).toBe(0); // max(0, 30000 - 50000)
    });

    test('throws error for negative current block', () => {
      const paginator = new BlockRangePaginator();
      
      expect(() => paginator.calculateFromBlock(-1)).toThrow('Current block must be non-negative');
    });
  });

  describe('configuration', () => {
    test('uses default configuration', () => {
      const paginator = new BlockRangePaginator();
      const config = paginator.getConfig();
      
      expect(config.maxBlocksPerQuery).toBe(2000);
      expect(config.maxHistoryDepth).toBe(50000);
    });

    test('accepts custom configuration', () => {
      const paginator = new BlockRangePaginator({
        maxBlocksPerQuery: 1000,
        maxHistoryDepth: 25000,
      });
      const config = paginator.getConfig();
      
      expect(config.maxBlocksPerQuery).toBe(1000);
      expect(config.maxHistoryDepth).toBe(25000);
    });
  });
});

/**
 * Property-Based Test: Block range chunking correctness
 * 
 * Feature: seaport-event-query-fix, Property 1: Block range chunking correctness
 * Validates: Requirements 1.1, 1.5
 * 
 * Verifies that for any block range, when split into chunks:
 * - Each chunk has size ≤ maxBlocksPerQuery
 * - The union of all chunks equals the original range
 */
describe('Property 1: Block range chunking correctness', () => {
  test('property: all chunks are within maxBlocksPerQuery limit', () => {
    fc.assert(
      fc.property(
        // Generate random maxBlocksPerQuery (reasonable range)
        fc.integer({ min: 100, max: 5000 }),
        // Generate random block ranges
        fc.record({
          from: fc.integer({ min: 0, max: 100000 }),
          to: fc.integer({ min: 0, max: 100000 }),
        }).filter(range => range.from <= range.to),
        (maxBlocksPerQuery, blockRange) => {
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery, 
            maxHistoryDepth: 50000 
          });
          
          const chunks = paginator.chunkRange(blockRange.from, blockRange.to);
          
          // Every chunk should be within the limit
          const allChunksWithinLimit = chunks.every(chunk => {
            const chunkSize = chunk.to - chunk.from + 1;
            return chunkSize <= maxBlocksPerQuery;
          });
          
          expect(allChunksWithinLimit).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: union of chunks equals original range', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 5000 }),
        fc.record({
          from: fc.integer({ min: 0, max: 100000 }),
          to: fc.integer({ min: 0, max: 100000 }),
        }).filter(range => range.from <= range.to),
        (maxBlocksPerQuery, blockRange) => {
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery, 
            maxHistoryDepth: 50000 
          });
          
          const chunks = paginator.chunkRange(blockRange.from, blockRange.to);
          
          // First chunk should start at original from
          expect(chunks[0].from).toBe(blockRange.from);
          
          // Last chunk should end at original to
          expect(chunks[chunks.length - 1].to).toBe(blockRange.to);
          
          // Chunks should be contiguous (no gaps or overlaps)
          for (let i = 0; i < chunks.length - 1; i++) {
            expect(chunks[i + 1].from).toBe(chunks[i].to + 1);
          }
          
          // Total blocks covered should equal original range
          const totalBlocksCovered = chunks.reduce((sum, chunk) => {
            return sum + (chunk.to - chunk.from + 1);
          }, 0);
          
          const originalRangeSize = blockRange.to - blockRange.from + 1;
          expect(totalBlocksCovered).toBe(originalRangeSize);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: range smaller than chunk size returns single chunk', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 5000 }),
        fc.integer({ min: 0, max: 100000 }),
        (maxBlocksPerQuery, fromBlock) => {
          // Create a range smaller than maxBlocksPerQuery
          const rangeSize = Math.floor(maxBlocksPerQuery / 2);
          const toBlock = fromBlock + rangeSize - 1;
          
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery, 
            maxHistoryDepth: 50000 
          });
          
          const chunks = paginator.chunkRange(fromBlock, toBlock);
          
          // Should return exactly one chunk
          expect(chunks).toHaveLength(1);
          expect(chunks[0]).toEqual({ from: fromBlock, to: toBlock });
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Property-Based Test: History depth limiting
 * 
 * Feature: seaport-event-query-fix, Property 6: History depth limiting
 * Validates: Requirements 2.3
 * 
 * Verifies that queries respect maxHistoryDepth configuration
 */
describe('Property 6: History depth limiting', () => {
  test('property: calculateFromBlock respects maxHistoryDepth', () => {
    fc.assert(
      fc.property(
        // Generate random maxHistoryDepth (reasonable range)
        fc.integer({ min: 1000, max: 100000 }),
        // Generate random current block
        fc.integer({ min: 0, max: 1000000 }),
        (maxHistoryDepth, currentBlock) => {
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery: 2000, 
            maxHistoryDepth 
          });
          
          const fromBlock = paginator.calculateFromBlock(currentBlock);
          
          // The calculated from block should not be more than maxHistoryDepth blocks back
          const actualDepth = currentBlock - fromBlock;
          expect(actualDepth).toBeLessThanOrEqual(maxHistoryDepth);
          
          // The from block should never be negative
          expect(fromBlock).toBeGreaterThanOrEqual(0);
          
          // If currentBlock >= maxHistoryDepth, from block should be exactly currentBlock - maxHistoryDepth
          if (currentBlock >= maxHistoryDepth) {
            expect(fromBlock).toBe(currentBlock - maxHistoryDepth);
          } else {
            // Otherwise, it should be 0
            expect(fromBlock).toBe(0);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: queries using calculateFromBlock never exceed maxHistoryDepth', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 100000 }),
        fc.integer({ min: 0, max: 1000000 }),
        (maxHistoryDepth, currentBlock) => {
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery: 2000, 
            maxHistoryDepth 
          });
          
          const fromBlock = paginator.calculateFromBlock(currentBlock);
          const chunks = paginator.chunkRange(fromBlock, currentBlock);
          
          // Calculate total range covered
          const totalRange = currentBlock - fromBlock;
          
          // Total range should not exceed maxHistoryDepth
          expect(totalRange).toBeLessThanOrEqual(maxHistoryDepth);
          
          // All chunks should be within the allowed history depth
          chunks.forEach(chunk => {
            const chunkFromDepth = currentBlock - chunk.from;
            const chunkToDepth = currentBlock - chunk.to;
            
            expect(chunkFromDepth).toBeLessThanOrEqual(maxHistoryDepth);
            expect(chunkToDepth).toBeGreaterThanOrEqual(0);
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: edge case where currentBlock < maxHistoryDepth returns 0', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 100000 }),
        (maxHistoryDepth) => {
          // Generate a current block that's less than maxHistoryDepth
          const currentBlock = Math.floor(maxHistoryDepth / 2);
          
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery: 2000, 
            maxHistoryDepth 
          });
          
          const fromBlock = paginator.calculateFromBlock(currentBlock);
          
          // Should return 0 since we can't go negative
          expect(fromBlock).toBe(0);
          
          // The actual depth should be equal to currentBlock
          const actualDepth = currentBlock - fromBlock;
          expect(actualDepth).toBe(currentBlock);
          expect(actualDepth).toBeLessThan(maxHistoryDepth);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: maxHistoryDepth of 0 always returns currentBlock as fromBlock', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1000000 }),
        (currentBlock) => {
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery: 2000, 
            maxHistoryDepth: 0 
          });
          
          const fromBlock = paginator.calculateFromBlock(currentBlock);
          
          // With maxHistoryDepth of 0, should return currentBlock (no history)
          expect(fromBlock).toBe(currentBlock);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: different maxHistoryDepth values produce consistent results', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 100000 }),
        fc.integer({ min: 1000, max: 100000 }),
        fc.integer({ min: 0, max: 1000000 }),
        (maxHistoryDepth1, maxHistoryDepth2, currentBlock) => {
          const paginator1 = new BlockRangePaginator({ 
            maxBlocksPerQuery: 2000, 
            maxHistoryDepth: maxHistoryDepth1 
          });
          
          const paginator2 = new BlockRangePaginator({ 
            maxBlocksPerQuery: 2000, 
            maxHistoryDepth: maxHistoryDepth2 
          });
          
          const fromBlock1 = paginator1.calculateFromBlock(currentBlock);
          const fromBlock2 = paginator2.calculateFromBlock(currentBlock);
          
          // If maxHistoryDepth1 < maxHistoryDepth2, then fromBlock1 should be >= fromBlock2
          // (less history means starting from a more recent block)
          if (maxHistoryDepth1 < maxHistoryDepth2) {
            expect(fromBlock1).toBeGreaterThanOrEqual(fromBlock2);
          } else if (maxHistoryDepth1 > maxHistoryDepth2) {
            expect(fromBlock1).toBeLessThanOrEqual(fromBlock2);
          } else {
            // Same maxHistoryDepth should produce same result
            expect(fromBlock1).toBe(fromBlock2);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
