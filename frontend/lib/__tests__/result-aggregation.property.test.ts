/**
 * Property-Based Tests for Result Aggregation Completeness
 * 
 * **Feature: seaport-event-query-fix, Property 4: Result aggregation completeness**
 * 
 * Tests that verify combined results contain all unique events from all chunks
 * and that there are no duplicate events in the final result.
 * Uses property-based testing to ensure proper event aggregation and deduplication.
 * 
 * **Validates: Requirements 1.4**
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
// MOCK EVENT DATA
// ============================================================================

interface MockEvent {
  blockNumber: number;
  transactionHash: string;
  tokenId: string;
  logIndex: number;
  data: string;
}

/**
 * Generate a unique event ID for deduplication
 */
function getEventId(event: MockEvent): string {
  return `${event.transactionHash}-${event.logIndex}`;
}

/**
 * Generate mock events for a block range
 * Some events may be duplicates (same transactionHash and logIndex)
 */
function generateMockEvents(
  fromBlock: number,
  toBlock: number,
  count: number = 3,
  duplicateProbability: number = 0
): MockEvent[] {
  const events: MockEvent[] = [];
  const existingEvents: MockEvent[] = [];
  
  for (let i = 0; i < count; i++) {
    // Decide if this should be a duplicate
    const shouldDuplicate = existingEvents.length > 0 && Math.random() < duplicateProbability;
    
    if (shouldDuplicate) {
      // Create a duplicate of an existing event
      const original = existingEvents[Math.floor(Math.random() * existingEvents.length)];
      events.push({ ...original });
    } else {
      // Create a new unique event
      const blockNumber = fromBlock + Math.floor(Math.random() * (toBlock - fromBlock + 1));
      const newEvent: MockEvent = {
        blockNumber,
        transactionHash: `0x${Math.random().toString(16).substring(2).padStart(64, '0')}`,
        tokenId: `${Math.floor(Math.random() * 1000)}`,
        logIndex: i,
        data: `event_${i}_block_${blockNumber}`
      };
      events.push(newEvent);
      existingEvents.push(newEvent);
    }
  }
  
  return events;
}

/**
 * Generate mock events with intentional duplicates across chunks
 * This simulates overlapping block ranges or re-org scenarios
 */
function generateEventsWithCrossChunkDuplicates(
  chunks: Array<{ from: number; to: number }>,
  eventsPerChunk: number = 3
): Map<number, MockEvent[]> {
  const chunkEvents = new Map<number, MockEvent[]>();
  const sharedEvents: MockEvent[] = [];
  
  // Generate some shared events that will appear in multiple chunks
  const numSharedEvents = Math.min(2, eventsPerChunk);
  for (let i = 0; i < numSharedEvents; i++) {
    sharedEvents.push({
      blockNumber: chunks[0].from,
      transactionHash: `0xshared${i.toString().padStart(62, '0')}`,
      tokenId: `${i}`,
      logIndex: i,
      data: `shared_event_${i}`
    });
  }
  
  // Generate events for each chunk
  chunks.forEach((chunk, chunkIndex) => {
    const events: MockEvent[] = [];
    
    // Add some shared events to create duplicates
    if (chunkIndex > 0 && sharedEvents.length > 0) {
      // Add 1-2 shared events to this chunk
      const numToAdd = Math.min(sharedEvents.length, 1 + Math.floor(Math.random() * 2));
      for (let i = 0; i < numToAdd; i++) {
        events.push({ ...sharedEvents[i] });
      }
    }
    
    // Add unique events for this chunk
    const uniqueEvents = generateMockEvents(
      chunk.from,
      chunk.to,
      eventsPerChunk - events.length,
      0 // No duplicates within chunk
    );
    events.push(...uniqueEvents);
    
    chunkEvents.set(chunkIndex, events);
  });
  
  return chunkEvents;
}

// ============================================================================
// RESULT AGGREGATION FUNCTIONS
// ============================================================================

/**
 * Aggregate results from multiple chunks with deduplication
 */
function aggregateResults(chunkResults: MockEvent[][]): MockEvent[] {
  const allEvents: MockEvent[] = [];
  const seenEventIds = new Set<string>();
  
  // Combine all events from all chunks
  for (const chunkEvents of chunkResults) {
    for (const event of chunkEvents) {
      const eventId = getEventId(event);
      
      // Only add if we haven't seen this event before
      if (!seenEventIds.has(eventId)) {
        allEvents.push(event);
        seenEventIds.add(eventId);
      }
    }
  }
  
  return allEvents;
}

/**
 * Aggregate results without deduplication (for comparison)
 */
function aggregateResultsWithoutDedup(chunkResults: MockEvent[][]): MockEvent[] {
  const allEvents: MockEvent[] = [];
  
  for (const chunkEvents of chunkResults) {
    allEvents.push(...chunkEvents);
  }
  
  return allEvents;
}

/**
 * Process chunks and aggregate results
 */
async function processChunksAndAggregate(
  chunks: Array<{ from: number; to: number }>,
  queryFn: (index: number, from: number, to: number) => Promise<MockEvent[]>
): Promise<MockEvent[]> {
  const chunkResults: MockEvent[][] = [];
  
  // Process chunks sequentially
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    try {
      const events = await queryFn(i, chunk.from, chunk.to);
      chunkResults.push(events);
    } catch (error) {
      // Continue with empty results for failed chunks
      chunkResults.push([]);
    }
  }
  
  // Aggregate with deduplication
  return aggregateResults(chunkResults);
}

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property-Based Tests: Result Aggregation Completeness', () => {
  /**
   * Property 4.1: Combined results contain all unique events
   * 
   * For any set of successfully queried chunks, the combined results
   * should contain all unique events from all chunks.
   */
  it('Property 4.1: Combined results contain all unique events', async () => {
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
          
          // Generate events for each chunk (no duplicates)
          const chunkEventsMap = new Map<number, MockEvent[]>();
          chunks.forEach((chunk, index) => {
            chunkEventsMap.set(index, generateMockEvents(chunk.from, chunk.to, 3, 0));
          });
          
          // Mock query function
          const mockQuery = async (chunkIndex: number, from: number, to: number): Promise<MockEvent[]> => {
            return chunkEventsMap.get(chunkIndex) || [];
          };
          
          // Process and aggregate
          const aggregatedResults = await processChunksAndAggregate(chunks, mockQuery);
          
          // Calculate expected unique events
          const allEvents: MockEvent[] = [];
          chunkEventsMap.forEach(events => allEvents.push(...events));
          const uniqueEventIds = new Set(allEvents.map(getEventId));
          
          // Verify all unique events are in the aggregated results
          const aggregatedEventIds = new Set(aggregatedResults.map(getEventId));
          expect(aggregatedEventIds.size).toBe(uniqueEventIds.size);
          
          // Verify each unique event is present
          for (const eventId of uniqueEventIds) {
            expect(aggregatedEventIds.has(eventId)).toBe(true);
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  }, 30000);

  /**
   * Property 4.2: No duplicate events in final result
   * 
   * For any set of chunks (even with duplicate events across chunks),
   * the final aggregated result should contain no duplicates.
   */
  it('Property 4.2: No duplicate events in final result', async () => {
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
          
          // Generate events with intentional cross-chunk duplicates
          const chunkEventsMap = generateEventsWithCrossChunkDuplicates(chunks, 5);
          
          // Mock query function
          const mockQuery = async (chunkIndex: number, from: number, to: number): Promise<MockEvent[]> => {
            return chunkEventsMap.get(chunkIndex) || [];
          };
          
          // Process and aggregate
          const aggregatedResults = await processChunksAndAggregate(chunks, mockQuery);
          
          // Verify no duplicates in final result
          const eventIds = aggregatedResults.map(getEventId);
          const uniqueEventIds = new Set(eventIds);
          
          expect(eventIds.length).toBe(uniqueEventIds.size);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  }, 30000);

  /**
   * Property 4.3: Aggregation preserves event data
   * 
   * For any set of events, aggregation should preserve all event data
   * (not just event IDs) for unique events.
   */
  it('Property 4.3: Aggregation preserves event data', async () => {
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
          
          // Generate events for each chunk
          const chunkEventsMap = new Map<number, MockEvent[]>();
          const allOriginalEvents: MockEvent[] = [];
          
          chunks.forEach((chunk, index) => {
            const events = generateMockEvents(chunk.from, chunk.to, 3, 0);
            chunkEventsMap.set(index, events);
            allOriginalEvents.push(...events);
          });
          
          // Mock query function
          const mockQuery = async (chunkIndex: number, from: number, to: number): Promise<MockEvent[]> => {
            return chunkEventsMap.get(chunkIndex) || [];
          };
          
          // Process and aggregate
          const aggregatedResults = await processChunksAndAggregate(chunks, mockQuery);
          
          // Verify each aggregated event matches an original event
          for (const aggregatedEvent of aggregatedResults) {
            const originalEvent = allOriginalEvents.find(
              e => getEventId(e) === getEventId(aggregatedEvent)
            );
            
            expect(originalEvent).toBeDefined();
            expect(aggregatedEvent.blockNumber).toBe(originalEvent!.blockNumber);
            expect(aggregatedEvent.transactionHash).toBe(originalEvent!.transactionHash);
            expect(aggregatedEvent.tokenId).toBe(originalEvent!.tokenId);
            expect(aggregatedEvent.logIndex).toBe(originalEvent!.logIndex);
            expect(aggregatedEvent.data).toBe(originalEvent!.data);
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  }, 30000);

  /**
   * Property 4.4: Deduplication reduces count correctly
   * 
   * For any set of chunks with duplicate events, the aggregated result
   * should have fewer events than the raw concatenation.
   */
  it('Property 4.4: Deduplication reduces count correctly', async () => {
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
          
          // Skip if only one chunk (need multiple for duplicates)
          if (chunks.length <= 1) return true;
          
          // Generate events with intentional cross-chunk duplicates
          const chunkEventsMap = generateEventsWithCrossChunkDuplicates(chunks, 5);
          
          // Mock query function
          const mockQuery = async (chunkIndex: number, from: number, to: number): Promise<MockEvent[]> => {
            return chunkEventsMap.get(chunkIndex) || [];
          };
          
          // Get results with and without deduplication
          const chunkResults: MockEvent[][] = [];
          for (let i = 0; i < chunks.length; i++) {
            const events = await mockQuery(i, chunks[i].from, chunks[i].to);
            chunkResults.push(events);
          }
          
          const withDedup = aggregateResults(chunkResults);
          const withoutDedup = aggregateResultsWithoutDedup(chunkResults);
          
          // Verify deduplication reduced the count (or kept it same if no duplicates)
          expect(withDedup.length).toBeLessThanOrEqual(withoutDedup.length);
          
          // If there were duplicates, count should be less
          const totalEvents = withoutDedup.length;
          const uniqueEvents = new Set(withoutDedup.map(getEventId)).size;
          
          if (uniqueEvents < totalEvents) {
            // There were duplicates, so dedup should reduce count
            expect(withDedup.length).toBe(uniqueEvents);
            expect(withDedup.length).toBeLessThan(withoutDedup.length);
          } else {
            // No duplicates, counts should match
            expect(withDedup.length).toBe(withoutDedup.length);
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  }, 30000);

  /**
   * Property 4.5: Empty chunks don't affect aggregation
   * 
   * For any set of chunks where some return empty results,
   * the aggregation should still work correctly.
   */
  it('Property 4.5: Empty chunks do not affect aggregation', async () => {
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
          
          // Generate events for some chunks, leave others empty
          const chunkEventsMap = new Map<number, MockEvent[]>();
          chunks.forEach((chunk, index) => {
            // Make every other chunk empty
            if (index % 2 === 0) {
              chunkEventsMap.set(index, generateMockEvents(chunk.from, chunk.to, 3, 0));
            } else {
              chunkEventsMap.set(index, []);
            }
          });
          
          // Mock query function
          const mockQuery = async (chunkIndex: number, from: number, to: number): Promise<MockEvent[]> => {
            return chunkEventsMap.get(chunkIndex) || [];
          };
          
          // Process and aggregate
          const aggregatedResults = await processChunksAndAggregate(chunks, mockQuery);
          
          // Count expected events (only from non-empty chunks)
          let expectedCount = 0;
          chunkEventsMap.forEach(events => {
            expectedCount += events.length;
          });
          
          // Verify aggregation handled empty chunks correctly
          expect(aggregatedResults.length).toBe(expectedCount);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  }, 30000);

  /**
   * Property 4.6: Order of chunks doesn't affect final result
   * 
   * For any set of chunks, the order in which they are processed
   * should not affect the final aggregated result (set equality).
   */
  it('Property 4.6: Order of chunks does not affect final result', async () => {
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
          
          // Generate events for each chunk
          const chunkEventsMap = new Map<number, MockEvent[]>();
          chunks.forEach((chunk, index) => {
            chunkEventsMap.set(index, generateMockEvents(chunk.from, chunk.to, 3, 0));
          });
          
          // Mock query function
          const mockQuery = async (chunkIndex: number, from: number, to: number): Promise<MockEvent[]> => {
            return chunkEventsMap.get(chunkIndex) || [];
          };
          
          // Process in original order
          const results1 = await processChunksAndAggregate(chunks, mockQuery);
          
          // Process in reverse order
          const reversedChunks = [...chunks].reverse();
          const reversedMap = new Map<number, MockEvent[]>();
          reversedChunks.forEach((chunk, newIndex) => {
            const originalIndex = chunks.length - 1 - newIndex;
            reversedMap.set(newIndex, chunkEventsMap.get(originalIndex) || []);
          });
          
          const mockQueryReversed = async (chunkIndex: number, from: number, to: number): Promise<MockEvent[]> => {
            return reversedMap.get(chunkIndex) || [];
          };
          
          const results2 = await processChunksAndAggregate(reversedChunks, mockQueryReversed);
          
          // Verify both results contain the same events (set equality)
          const ids1 = new Set(results1.map(getEventId));
          const ids2 = new Set(results2.map(getEventId));
          
          expect(ids1.size).toBe(ids2.size);
          
          for (const id of ids1) {
            expect(ids2.has(id)).toBe(true);
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  }, 30000);
});
