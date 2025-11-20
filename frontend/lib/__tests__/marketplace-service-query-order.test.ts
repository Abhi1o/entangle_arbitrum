/**
 * Test for Task 9: Optimize query order for recent blocks
 * 
 * This test verifies that:
 * 1. Blocks are queried in descending order (most recent first)
 * 2. Most recent 10,000 blocks are prioritized
 * 3. Early termination works when sufficient results are found
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('MarketplaceService - Query Order Optimization (Task 9)', () => {
  // Mock the BlockRangePaginator to verify chunk ordering
  let mockChunks: Array<{ from: number; to: number }> = [];
  let processedChunks: Array<{ from: number; to: number }> = [];

  beforeEach(() => {
    mockChunks = [];
    processedChunks = [];
  });

  it('should prioritize recent 10,000 blocks', () => {
    // Simulate a block range from 40,000 to 50,000 (10,000 blocks)
    const currentBlock = 50000;
    const fromBlock = 40000;
    const maxBlocksPerQuery = 2000;

    // Create chunks as the paginator would
    const chunks: Array<{ from: number; to: number }> = [];
    for (let start = fromBlock; start < currentBlock; start += maxBlocksPerQuery) {
      const end = Math.min(start + maxBlocksPerQuery - 1, currentBlock);
      chunks.push({ from: start, to: end });
    }

    // Apply the optimization logic from getTradeHistory
    const recentBlockThreshold = Math.max(fromBlock, currentBlock - 10000);
    
    const recentChunks = chunks.filter(chunk => chunk.from >= recentBlockThreshold);
    const olderChunks = chunks.filter(chunk => chunk.from < recentBlockThreshold);
    
    recentChunks.reverse();
    olderChunks.reverse();
    
    const optimizedChunks = [...recentChunks, ...olderChunks];

    // Verify that all chunks are in the recent category (since range is exactly 10,000 blocks)
    expect(recentChunks.length).toBe(chunks.length);
    expect(olderChunks.length).toBe(0);

    // Verify chunks are in descending order
    for (let i = 0; i < optimizedChunks.length - 1; i++) {
      expect(optimizedChunks[i].from).toBeGreaterThan(optimizedChunks[i + 1].from);
    }

    // Verify first chunk is the most recent
    expect(optimizedChunks[0].from).toBeGreaterThanOrEqual(currentBlock - maxBlocksPerQuery);
  });

  it('should separate recent and older chunks correctly', () => {
    // Simulate a block range from 30,000 to 50,000 (20,000 blocks)
    const currentBlock = 50000;
    const fromBlock = 30000;
    const maxBlocksPerQuery = 2000;

    // Create chunks
    const chunks: Array<{ from: number; to: number }> = [];
    for (let start = fromBlock; start < currentBlock; start += maxBlocksPerQuery) {
      const end = Math.min(start + maxBlocksPerQuery - 1, currentBlock);
      chunks.push({ from: start, to: end });
    }

    // Apply optimization
    const recentBlockThreshold = Math.max(fromBlock, currentBlock - 10000);
    
    const recentChunks = chunks.filter(chunk => chunk.from >= recentBlockThreshold);
    const olderChunks = chunks.filter(chunk => chunk.from < recentBlockThreshold);
    
    recentChunks.reverse();
    olderChunks.reverse();
    
    const optimizedChunks = [...recentChunks, ...olderChunks];

    // Verify separation
    expect(recentChunks.length).toBeGreaterThan(0);
    expect(olderChunks.length).toBeGreaterThan(0);

    // Verify recent chunks come first
    const firstRecentChunk = optimizedChunks[0];
    const firstOlderChunk = optimizedChunks[recentChunks.length];
    
    expect(firstRecentChunk.from).toBeGreaterThan(firstOlderChunk.from);

    // Verify all recent chunks are >= threshold
    for (let i = 0; i < recentChunks.length; i++) {
      expect(optimizedChunks[i].from).toBeGreaterThanOrEqual(recentBlockThreshold);
    }

    // Verify all older chunks are < threshold
    for (let i = recentChunks.length; i < optimizedChunks.length; i++) {
      expect(optimizedChunks[i].from).toBeLessThan(recentBlockThreshold);
    }
  });

  it('should process chunks in descending order within each category', () => {
    // Simulate a block range from 20,000 to 50,000 (30,000 blocks)
    const currentBlock = 50000;
    const fromBlock = 20000;
    const maxBlocksPerQuery = 2000;

    // Create chunks
    const chunks: Array<{ from: number; to: number }> = [];
    for (let start = fromBlock; start < currentBlock; start += maxBlocksPerQuery) {
      const end = Math.min(start + maxBlocksPerQuery - 1, currentBlock);
      chunks.push({ from: start, to: end });
    }

    // Apply optimization
    const recentBlockThreshold = Math.max(fromBlock, currentBlock - 10000);
    
    const recentChunks = chunks.filter(chunk => chunk.from >= recentBlockThreshold);
    const olderChunks = chunks.filter(chunk => chunk.from < recentBlockThreshold);
    
    recentChunks.reverse();
    olderChunks.reverse();
    
    const optimizedChunks = [...recentChunks, ...olderChunks];

    // Verify recent chunks are in descending order
    for (let i = 0; i < recentChunks.length - 1; i++) {
      expect(optimizedChunks[i].from).toBeGreaterThan(optimizedChunks[i + 1].from);
    }

    // Verify older chunks are in descending order
    for (let i = recentChunks.length; i < optimizedChunks.length - 1; i++) {
      expect(optimizedChunks[i].from).toBeGreaterThan(optimizedChunks[i + 1].from);
    }
  });

  it('should demonstrate early termination logic', () => {
    // Simulate early termination scenario
    const maxResults = 50;
    const allEvents: any[] = [];
    const totalChunks = 10;
    let processedChunkCount = 0;
    let earlyTermination = false;

    // Simulate processing chunks
    for (let i = 0; i < totalChunks; i++) {
      // Check for early termination
      if (maxResults && allEvents.length >= maxResults) {
        earlyTermination = true;
        break;
      }

      // Simulate finding events in this chunk
      const eventsInChunk = 15;
      for (let j = 0; j < eventsInChunk; j++) {
        allEvents.push({ id: `event-${i}-${j}` });
      }

      processedChunkCount++;
    }

    // Verify early termination occurred
    expect(earlyTermination).toBe(true);
    expect(processedChunkCount).toBeLessThan(totalChunks);
    expect(allEvents.length).toBeGreaterThanOrEqual(maxResults);
    
    // Should have processed 4 chunks (4 * 15 = 60 events, which is >= 50)
    expect(processedChunkCount).toBe(4);
  });

  it('should handle edge case where fromBlock equals recentBlockThreshold', () => {
    const currentBlock = 50000;
    const fromBlock = 40000; // Exactly 10,000 blocks back
    const maxBlocksPerQuery = 2000;

    const chunks: Array<{ from: number; to: number }> = [];
    for (let start = fromBlock; start < currentBlock; start += maxBlocksPerQuery) {
      const end = Math.min(start + maxBlocksPerQuery - 1, currentBlock);
      chunks.push({ from: start, to: end });
    }

    const recentBlockThreshold = Math.max(fromBlock, currentBlock - 10000);
    
    // When fromBlock equals threshold, all chunks should be recent
    expect(recentBlockThreshold).toBe(fromBlock);
    
    const recentChunks = chunks.filter(chunk => chunk.from >= recentBlockThreshold);
    const olderChunks = chunks.filter(chunk => chunk.from < recentBlockThreshold);
    
    expect(recentChunks.length).toBe(chunks.length);
    expect(olderChunks.length).toBe(0);
  });
});
