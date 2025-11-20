/**
 * Property-Based Tests for Block Range Chunking
 * 
 * **Feature: seaport-event-query-fix, Property 1: Block range chunking correctness**
 * 
 * Tests that verify block range pagination functionality works correctly.
 * Uses property-based testing to ensure that for any block range,
 * the chunking algorithm produces valid chunks that respect the maxBlocksPerQuery limit
 * and the union of all chunks equals the original range.
 * 
 * **Validates: Requirements 1.1, 1.5**
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { BlockRangePaginator, type BlockRangeChunk } from '../utils/block-range-paginator';

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate valid block numbers (non-negative integers)
 */
const blockNumberArb = fc.integer({ min: 0, max: 1000000 });

/**
 * Generate valid block ranges where fromBlock <= toBlock
 */
const blockRangeArb = fc
  .tuple(blockNumberArb, blockNumberArb)
  .map(([a, b]) => ({
    fromBlock: Math.min(a, b),
    toBlock: Math.max(a, b),
  }));

/**
 * Generate valid maxBlocksPerQuery configuration values
 */
const maxBlocksPerQueryArb = fc.integer({ min: 100, max: 10000 });

/**
 * Generate configuration with custom maxBlocksPerQuery
 */
const paginatorConfigArb = fc.record({
  maxBlocksPerQuery: maxBlocksPerQueryArb,
  maxHistoryDepth: fc.integer({ min: 10000, max: 100000 }),
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Calculate the total number of blocks covered by chunks
 */
function calculateTotalBlocksCovered(chunks: BlockRangeChunk[]): number {
  return chunks.reduce((total, chunk) => {
    return total + (chunk.to - chunk.from + 1);
  }, 0);
}

/**
 * Verify that chunks are contiguous (no gaps or overlaps)
 */
function areChunksContiguous(chunks: BlockRangeChunk[]): boolean {
  if (chunks.length === 0) return true;
  if (chunks.length === 1) return true;

  for (let i = 0; i < chunks.length - 1; i++) {
    const currentChunk = chunks[i];
    const nextChunk = chunks[i + 1];
    
    // Next chunk should start exactly one block after current chunk ends
    if (nextChunk.from !== currentChunk.to + 1) {
      return false;
    }
  }

  return true;
}

/**
 * Verify that chunks cover the entire original range
 */
function chunksMatchOriginalRange(
  chunks: BlockRangeChunk[],
  fromBlock: number,
  toBlock: number
): boolean {
  if (chunks.length === 0) return false;

  const firstChunk = chunks[0];
  const lastChunk = chunks[chunks.length - 1];

  return firstChunk.from === fromBlock && lastChunk.to === toBlock;
}

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Block Range Chunking', () => {
  /**
   * Property 1.1: Each chunk respects maxBlocksPerQuery limit
   * 
   * For any block range and maxBlocksPerQuery configuration,
   * every chunk produced should have a size ≤ maxBlocksPerQuery.
   */
  it('Property 1.1: Each chunk size is ≤ maxBlocksPerQuery', () => {
    fc.assert(
      fc.property(
        blockRangeArb,
        paginatorConfigArb,
        ({ fromBlock, toBlock }, config) => {
          const paginator = new BlockRangePaginator(config);
          const chunks = paginator.chunkRange(fromBlock, toBlock);

          // Verify every chunk respects the limit
          for (const chunk of chunks) {
            const chunkSize = chunk.to - chunk.from + 1;
            expect(chunkSize).toBeLessThanOrEqual(config.maxBlocksPerQuery);
            expect(chunkSize).toBeGreaterThan(0);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  }, 10000); // Increase timeout to 10 seconds for large block ranges

  /**
   * Property 1.2: Union of chunks equals original range
   * 
   * For any block range, the union of all chunks should equal the original range.
   * This verifies:
   * 1. Total blocks covered equals original range size
   * 2. Chunks are contiguous (no gaps)
   * 3. First chunk starts at fromBlock
   * 4. Last chunk ends at toBlock
   */
  it('Property 1.2: Union of chunks equals original range', () => {
    fc.assert(
      fc.property(
        blockRangeArb,
        paginatorConfigArb,
        ({ fromBlock, toBlock }, config) => {
          const paginator = new BlockRangePaginator(config);
          const chunks = paginator.chunkRange(fromBlock, toBlock);

          // Calculate expected total blocks
          const expectedTotalBlocks = toBlock - fromBlock + 1;
          const actualTotalBlocks = calculateTotalBlocksCovered(chunks);

          // Verify total blocks match
          expect(actualTotalBlocks).toBe(expectedTotalBlocks);

          // Verify chunks are contiguous
          expect(areChunksContiguous(chunks)).toBe(true);

          // Verify chunks cover the exact original range
          expect(chunksMatchOriginalRange(chunks, fromBlock, toBlock)).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.3: Edge case - range smaller than chunk size
   * 
   * When the block range is smaller than maxBlocksPerQuery,
   * the result should be a single chunk containing the entire range.
   */
  it('Property 1.3: Range < chunk size returns single chunk', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10000 }),
        fc.integer({ min: 1, max: 1000 }),
        (fromBlock, rangeSize) => {
          const toBlock = fromBlock + rangeSize - 1;
          const maxBlocksPerQuery = rangeSize + 100; // Larger than range
          
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery,
            maxHistoryDepth: 50000 
          });
          const chunks = paginator.chunkRange(fromBlock, toBlock);

          // Should return exactly one chunk
          expect(chunks.length).toBe(1);

          // Chunk should match the original range exactly
          expect(chunks[0].from).toBe(fromBlock);
          expect(chunks[0].to).toBe(toBlock);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.4: Edge case - range equals chunk size
   * 
   * When the block range exactly equals maxBlocksPerQuery,
   * the result should be a single chunk.
   */
  it('Property 1.4: Range = chunk size returns single chunk', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10000 }),
        fc.integer({ min: 100, max: 5000 }),
        (fromBlock, chunkSize) => {
          const toBlock = fromBlock + chunkSize - 1;
          
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery: chunkSize,
            maxHistoryDepth: 50000 
          });
          const chunks = paginator.chunkRange(fromBlock, toBlock);

          // Should return exactly one chunk
          expect(chunks.length).toBe(1);

          // Chunk should match the original range exactly
          expect(chunks[0].from).toBe(fromBlock);
          expect(chunks[0].to).toBe(toBlock);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.5: Chunks are ordered sequentially
   * 
   * For any block range, chunks should be ordered from lowest to highest block numbers.
   */
  it('Property 1.5: Chunks are ordered sequentially', () => {
    fc.assert(
      fc.property(
        blockRangeArb,
        paginatorConfigArb,
        ({ fromBlock, toBlock }, config) => {
          const paginator = new BlockRangePaginator(config);
          const chunks = paginator.chunkRange(fromBlock, toBlock);

          // Verify chunks are in ascending order
          for (let i = 0; i < chunks.length - 1; i++) {
            expect(chunks[i].to).toBeLessThan(chunks[i + 1].from);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.6: No empty chunks
   * 
   * For any block range, no chunk should be empty (from > to).
   */
  it('Property 1.6: No empty chunks are produced', () => {
    fc.assert(
      fc.property(
        blockRangeArb,
        paginatorConfigArb,
        ({ fromBlock, toBlock }, config) => {
          const paginator = new BlockRangePaginator(config);
          const chunks = paginator.chunkRange(fromBlock, toBlock);

          // Verify no chunk is empty
          for (const chunk of chunks) {
            expect(chunk.from).toBeLessThanOrEqual(chunk.to);
            const chunkSize = chunk.to - chunk.from + 1;
            expect(chunkSize).toBeGreaterThan(0);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.7: Deterministic chunking
   * 
   * For any block range and configuration, calling chunkRange multiple times
   * should produce identical results.
   */
  it('Property 1.7: Chunking is deterministic', () => {
    fc.assert(
      fc.property(
        blockRangeArb,
        paginatorConfigArb,
        ({ fromBlock, toBlock }, config) => {
          const paginator = new BlockRangePaginator(config);
          
          // Call chunkRange multiple times
          const chunks1 = paginator.chunkRange(fromBlock, toBlock);
          const chunks2 = paginator.chunkRange(fromBlock, toBlock);
          const chunks3 = paginator.chunkRange(fromBlock, toBlock);

          // All results should be identical
          expect(chunks1).toEqual(chunks2);
          expect(chunks2).toEqual(chunks3);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.8: Single block range
   * 
   * When fromBlock equals toBlock (single block), should return one chunk with that block.
   */
  it('Property 1.8: Single block range returns single chunk', () => {
    fc.assert(
      fc.property(
        blockNumberArb,
        paginatorConfigArb,
        (blockNumber, config) => {
          const paginator = new BlockRangePaginator(config);
          const chunks = paginator.chunkRange(blockNumber, blockNumber);

          // Should return exactly one chunk
          expect(chunks.length).toBe(1);

          // Chunk should contain only the single block
          expect(chunks[0].from).toBe(blockNumber);
          expect(chunks[0].to).toBe(blockNumber);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.9: Large ranges are properly chunked
   * 
   * For very large block ranges, verify that chunking produces the correct number of chunks.
   */
  it('Property 1.9: Large ranges produce correct number of chunks', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: 10000, max: 100000 }),
        fc.integer({ min: 100, max: 5000 }),
        (fromBlock, rangeSize, maxBlocksPerQuery) => {
          const toBlock = fromBlock + rangeSize - 1;
          
          const paginator = new BlockRangePaginator({ 
            maxBlocksPerQuery,
            maxHistoryDepth: 200000 
          });
          const chunks = paginator.chunkRange(fromBlock, toBlock);

          // Calculate expected number of chunks
          const expectedChunks = Math.ceil(rangeSize / maxBlocksPerQuery);

          // Verify chunk count
          expect(chunks.length).toBe(expectedChunks);

          // Verify all chunks except possibly the last are at max size
          for (let i = 0; i < chunks.length - 1; i++) {
            const chunkSize = chunks[i].to - chunks[i].from + 1;
            expect(chunkSize).toBe(maxBlocksPerQuery);
          }

          // Last chunk should be ≤ maxBlocksPerQuery
          const lastChunkSize = chunks[chunks.length - 1].to - chunks[chunks.length - 1].from + 1;
          expect(lastChunkSize).toBeLessThanOrEqual(maxBlocksPerQuery);
          expect(lastChunkSize).toBeGreaterThan(0);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 1.10: Configuration independence
   * 
   * Different paginator instances with the same configuration should produce identical results.
   */
  it('Property 1.10: Configuration independence', () => {
    fc.assert(
      fc.property(
        blockRangeArb,
        paginatorConfigArb,
        ({ fromBlock, toBlock }, config) => {
          const paginator1 = new BlockRangePaginator(config);
          const paginator2 = new BlockRangePaginator(config);

          const chunks1 = paginator1.chunkRange(fromBlock, toBlock);
          const chunks2 = paginator2.chunkRange(fromBlock, toBlock);

          // Both paginators should produce identical results
          expect(chunks1).toEqual(chunks2);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
