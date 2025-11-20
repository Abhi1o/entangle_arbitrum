/**
 * Example usage of Task 9: Optimize query order for recent blocks
 * 
 * This demonstrates how to use the new maxResults parameter for early termination
 * and how the query order optimization works.
 */

// Example 1: Basic usage (queries all history in descending order)
// const tradeHistory = await marketplaceService.getTradeHistory('123');

// Example 2: With early termination (stops after finding 20 trades)
// const recentTrades = await marketplaceService.getTradeHistory('123', {
//   maxResults: 20
// });

// Example 3: Custom block range with early termination
// const customTrades = await marketplaceService.getTradeHistory('123', {
//   fromBlock: 40000,
//   maxBlocks: 1000,
//   maxResults: 50
// });

/**
 * How the optimization works:
 * 
 * 1. Block Range: 30,000 to 50,000 (20,000 blocks total)
 * 2. Chunk Size: 2,000 blocks
 * 3. Recent Threshold: 50,000 - 10,000 = 40,000
 * 
 * Without optimization (ascending order):
 * - Chunk 1: 30,000 - 31,999
 * - Chunk 2: 32,000 - 33,999
 * - Chunk 3: 34,000 - 35,999
 * - Chunk 4: 36,000 - 37,999
 * - Chunk 5: 38,000 - 39,999
 * - Chunk 6: 40,000 - 41,999 (recent)
 * - Chunk 7: 42,000 - 43,999 (recent)
 * - Chunk 8: 44,000 - 45,999 (recent)
 * - Chunk 9: 46,000 - 47,999 (recent)
 * - Chunk 10: 48,000 - 50,000 (recent)
 * 
 * With optimization (descending order, recent first):
 * - Chunk 1: 48,000 - 50,000 (recent) ✅ Most recent!
 * - Chunk 2: 46,000 - 47,999 (recent)
 * - Chunk 3: 44,000 - 45,999 (recent)
 * - Chunk 4: 42,000 - 43,999 (recent)
 * - Chunk 5: 40,000 - 41,999 (recent)
 * - Chunk 6: 38,000 - 39,999 (older)
 * - Chunk 7: 36,000 - 37,999 (older)
 * - Chunk 8: 34,000 - 35,999 (older)
 * - Chunk 9: 32,000 - 33,999 (older)
 * - Chunk 10: 30,000 - 31,999 (older)
 * 
 * Benefits:
 * - Users see recent trades first
 * - Early termination saves RPC calls
 * - Better performance for common use cases
 */

export const queryOrderOptimizationExample = {
  description: 'Query order optimization for recent blocks',
  benefits: [
    'Queries blocks in descending order (most recent first)',
    'Prioritizes most recent 10,000 blocks',
    'Supports early termination with maxResults parameter',
    'Reduces RPC calls for common use cases',
    'Better user experience (see recent trades first)'
  ]
};
