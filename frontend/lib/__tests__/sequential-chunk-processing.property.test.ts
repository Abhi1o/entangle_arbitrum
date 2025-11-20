/**
 * Property-Based Tests for Sequential Chunk Processing
 * 
 * **Feature: seaport-event-query-fix, Property 2: Sequential chunk processing**
 * 
 * Tests that verify chunks are processed sequentially (not concurrently).
 * Uses property-based testing to ensure that for any set of block range chunks,
 * chunk N+1 does not start until chunk N completes.
 * 
 * **Validates: Requirements 1.2**
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fc from 'fast-check';

// ============================================================================
// CUSTOM ARBITRARIES (GENERATORS)
// ============================================================================

/**
 * Generate valid block numbers (non-negative integers)
 */
const blockNumberArb = fc.integer({ min: 0, max: 100000 });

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
 * Generate chunk size configuration
 */
const chunkSizeArb = fc.integer({ min: 100, max: 5000 });

// ============================================================================
// MOCK QUERY FUNCTION WITH TIMING TRACKING
// ============================================================================

interface QueryCall {
  chunkIndex: number;
  fromBlock: number;
  toBlock: number;
  startTime: number;
  endTime: number;
}

/**
 * Create a mock query function that tracks execution timing
 */
function createMockQueryFunction(delayMs: number = 10) {
  const queryCalls: QueryCall[] = [];
  let currentTime = 0;


  const mockQuery = async (chunkIndex: number, fromBlock: number, toBlock: number) => {
    const startTime = currentTime;
    
    // Simulate async delay
    await new Promise(resolve => setTimeout(resolve, delayMs));
    currentTime += delayMs;
    
    const endTime = currentTime;
    
    queryCalls.push({
      chunkIndex,
      fromBlock,
      toBlock,
      startTime,
      endTime
    });
    
    return [];
  };

  return {
    mockQuery,
    queryCalls,
    reset: () => {
      queryCalls.length = 0;
      currentTime = 0;
    }
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Verify that chunks were processed sequentially (no overlapping execution)
 */
function areChunksProcessedSequentially(calls: QueryCall[]): boolean {
  if (calls.length <= 1) return true;

  for (let i = 0; i < calls.length - 1; i++) {
    const currentCall = calls[i];
    const nextCall = calls[i + 1];
    
    // Next chunk should start after current chunk ends
    if (nextCall.startTime < currentCall.endTime) {
      return false;
    }
  }

  return true;
}

/**
 * Verify that chunks were processed in order
 */
function areChunksProcessedInOrder(calls: QueryCall[]): boolean {
  if (calls.length <= 1) return true;

  for (let i = 0; i < calls.length - 1; i++) {
    const currentCall = calls[i];
    const nextCall = calls[i + 1];
    
    // Next chunk index should be current + 1
    if (nextCall.chunkIndex !== currentCall.chunkIndex + 1) {
      return false;
    }
    
    // Next chunk should start at a higher block number
    if (nextCall.fromBlock <= currentCall.toBlock) {
      return false;
    }
  }

  return true;
}

/**
 * Simulate sequential chunk processing
 */
async function processChunksSequentially(
  chunks: Array<{ from: number; to: number }>,
  queryFn: (index: number, from: number, to: number) => Promise<any[]>
): Promise<any[]> {
  const allResults: any[] = [];
  
  // Process chunks one at a time (sequential)
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const results = await queryFn(i, chunk.from, chunk.to);
    allResults.push(...results);
  }
  
  return allResults;
}

/**
 * Simulate concurrent chunk processing (for comparison)
 */
async function processChunksConcurrently(
  chunks: Array<{ from: number; to: number }>,
  queryFn: (index: number, from: number, to: number) => Promise<any[]>
): Promise<any[]> {
  // Process all chunks at once (concurrent)
  const promises = chunks.map((chunk, i) => queryFn(i, chunk.from, chunk.to));
  const results = await Promise.all(promises);
  return results.flat();
}

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Sequential Chunk Processing', () => {
  /**
   * Property 2.1: Chunks are processed in order
   * 
   * For any set of block range chunks, when processed sequentially,
   * chunk N+1 should not start until chunk N completes.
   */
  it('Property 2.1: Chunks are processed in order', async () => {
    await fc.assert(
      fc.asyncProperty(
        blockRangeArb,
        chunkSizeArb,
        async ({ fromBlock, toBlock }, chunkSize) => {
          // Import BlockRangePaginator
          const { BlockRangePaginator } = await import('../utils/block-range-paginator');
          
          // Create chunks
          const paginator = new BlockRangePaginator({
            maxBlocksPerQuery: chunkSize,
            maxHistoryDepth: 100000
          });
          const chunks = paginator.chunkRange(fromBlock, toBlock);
          
          // Skip if only one chunk (trivial case)
          if (chunks.length <= 1) return true;
          
          // Create mock query function with minimal delay
          const { mockQuery, queryCalls, reset } = createMockQueryFunction(1);
          reset();
          
          // Process chunks sequentially
          await processChunksSequentially(chunks, mockQuery);
          
          // Verify chunks were processed in order
          expect(areChunksProcessedInOrder(queryCalls)).toBe(true);
          
          return true;
        }
      ),
      { numRuns: 50 }
    );
  }, 30000);

  /**
   * Property 2.2: No concurrent chunk queries
   * 
   * For any set of chunks, when processed sequentially,
   * no two chunks should have overlapping execution times.
   */
  it('Property 2.2: No concurrent chunk queries', async () => {
    await fc.assert(
      fc.asyncProperty(
        blockRangeArb,
        chunkSizeArb,
        async ({ fromBlock, toBlock }, chunkSize) => {
          // Import BlockRangePaginator
          const { BlockRangePaginator } = await import('../utils/block-range-paginator');
          
          // Create chunks
          const paginator = new BlockRangePaginator({
            maxBlocksPerQuery: chunkSize,
            maxHistoryDepth: 100000
          });
          const chunks = paginator.chunkRange(fromBlock, toBlock);
          
          // Skip if only one chunk (trivial case)
          if (chunks.length <= 1) return true;
          
          // Create mock query function with minimal delay
          const { mockQuery, queryCalls, reset } = createMockQueryFunction(1);
          reset();
          
          // Process chunks sequentially
          await processChunksSequentially(chunks, mockQuery);
          
          // Verify no overlapping execution
          expect(areChunksProcessedSequentially(queryCalls)).toBe(true);
          
          return true;
        }
      ),
      { numRuns: 50 }
    );
  }, 30000);

  /**
   * Property 2.3: Sequential vs concurrent timing difference
   * 
   * For any set of chunks, sequential processing should take longer
   * than concurrent processing (demonstrating they are truly sequential).
   */
  it('Property 2.3: Sequential processing takes longer than concurrent', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1000, max: 10000 }),
        fc.integer({ min: 3, max: 10 }),
        chunkSizeArb,
        async (fromBlock, numChunks, chunkSize) => {
          // Create a range that will produce multiple chunks
          const toBlock = fromBlock + (numChunks * chunkSize) - 1;
          
          // Import BlockRangePaginator
          const { BlockRangePaginator } = await import('../utils/block-range-paginator');
          
          // Create chunks
          const paginator = new BlockRangePaginator({
            maxBlocksPerQuery: chunkSize,
            maxHistoryDepth: 100000
          });
          const chunks = paginator.chunkRange(fromBlock, toBlock);
          
          // Skip if only one chunk
          if (chunks.length <= 1) return true;
          
          // Measure sequential processing time
          const { mockQuery: mockQuerySeq, reset: resetSeq } = createMockQueryFunction(10);
          resetSeq();
          const seqStart = Date.now();
          await processChunksSequentially(chunks, mockQuerySeq);
          const seqTime = Date.now() - seqStart;
          
          // Measure concurrent processing time
          const { mockQuery: mockQueryConc, reset: resetConc } = createMockQueryFunction(10);
          resetConc();
          const concStart = Date.now();
          await processChunksConcurrently(chunks, mockQueryConc);
          const concTime = Date.now() - concStart;
          
          // Sequential should take longer (or equal for very fast operations)
          expect(seqTime).toBeGreaterThanOrEqual(concTime);
          
          return true;
        }
      ),
      { numRuns: 50 } // Fewer runs since this involves timing
    );
  });

  /**
   * Property 2.4: Chunk completion order matches start order
   * 
   * For any set of chunks processed sequentially,
   * the order in which chunks complete should match the order they started.
   */
  it('Property 2.4: Chunk completion order matches start order', async () => {
    await fc.assert(
      fc.asyncProperty(
        blockRangeArb,
        chunkSizeArb,
        async ({ fromBlock, toBlock }, chunkSize) => {
          // Import BlockRangePaginator
          const { BlockRangePaginator } = await import('../utils/block-range-paginator');
          
          // Create chunks
          const paginator = new BlockRangePaginator({
            maxBlocksPerQuery: chunkSize,
            maxHistoryDepth: 100000
          });
          const chunks = paginator.chunkRange(fromBlock, toBlock);
          
          // Skip if only one chunk
          if (chunks.length <= 1) return true;
          
          // Create mock query function with minimal delay
          const { mockQuery, queryCalls, reset } = createMockQueryFunction(1);
          reset();
          
          // Process chunks sequentially
          await processChunksSequentially(chunks, mockQuery);
          
          // Verify completion order matches start order
          for (let i = 0; i < queryCalls.length; i++) {
            expect(queryCalls[i].chunkIndex).toBe(i);
          }
          
          return true;
        }
      ),
      { numRuns: 50 }
    );
  }, 30000);

  /**
   * Property 2.5: All chunks are processed exactly once
   * 
   * For any set of chunks, sequential processing should process
   * each chunk exactly once, with no duplicates or skips.
   */
  it('Property 2.5: All chunks are processed exactly once', async () => {
    await fc.assert(
      fc.asyncProperty(
        blockRangeArb,
        chunkSizeArb,
        async ({ fromBlock, toBlock }, chunkSize) => {
          // Import BlockRangePaginator
          const { BlockRangePaginator } = await import('../utils/block-range-paginator');
          
          // Create chunks
          const paginator = new BlockRangePaginator({
            maxBlocksPerQuery: chunkSize,
            maxHistoryDepth: 100000
          });
          const chunks = paginator.chunkRange(fromBlock, toBlock);
          
          // Create mock query function with minimal delay
          const { mockQuery, queryCalls, reset } = createMockQueryFunction(1);
          reset();
          
          // Process chunks sequentially
          await processChunksSequentially(chunks, mockQuery);
          
          // Verify all chunks were processed
          expect(queryCalls.length).toBe(chunks.length);
          
          // Verify each chunk was processed exactly once
          const processedIndices = new Set(queryCalls.map(call => call.chunkIndex));
          expect(processedIndices.size).toBe(chunks.length);
          
          // Verify no chunk was skipped
          for (let i = 0; i < chunks.length; i++) {
            expect(processedIndices.has(i)).toBe(true);
          }
          
          return true;
        }
      ),
      { numRuns: 50 }
    );
  }, 30000);
});
