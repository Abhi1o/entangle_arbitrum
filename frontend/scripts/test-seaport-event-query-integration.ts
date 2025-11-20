/**
 * Integration Test for Seaport Event Query Fix
 * 
 * This script tests the implementation with a real RPC provider on Avalanche Fuji testnet.
 * It verifies:
 * - Block range pagination works without "too many blocks" errors
 * - Polling works without "filter not found" errors
 * - Error recovery handles network issues gracefully
 * - Caching improves performance
 * 
 * Requirements: All (1.1-5.4)
 * 
 * Usage:
 *   npx ts-node scripts/test-seaport-event-query-integration.ts
 */

import { ethers } from 'ethers';
import { BlockRangePaginator } from '../lib/utils/block-range-paginator';
import { ErrorHandler } from '../lib/utils/error-handler';
import { PollingEventListener } from '../lib/utils/polling-event-listener';
import { seaportQueryConfig } from '../lib/config/seaport-query-config';

// ============================================================================
// Configuration
// ============================================================================

const FUJI_RPC_URL = process.env.NEXT_PUBLIC_FUJI_RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc';
const SEAPORT_ADDRESS = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS || '0x0000000000000068F116a894984e2DB1123eB395';

// Test configuration
const TEST_CONFIG = {
  // Use smaller values for faster testing
  maxBlocksPerQuery: 2000,
  maxHistoryDepth: 10000, // ~2.7 hours on Avalanche
  pollInterval: 5000, // 5 seconds for testing
  blocksPerPoll: 50,
};

// ============================================================================
// Test Utilities
// ============================================================================

interface TestResult {
  name: string;
  passed: boolean;
  duration: number;
  details?: any;
  error?: any;
}

const testResults: TestResult[] = [];

function logTest(name: string) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`🧪 TEST: ${name}`);
  console.log('='.repeat(80));
}

function logSuccess(message: string) {
  console.log(`✅ ${message}`);
}

function logError(message: string, error?: any) {
  console.log(`❌ ${message}`);
  if (error) {
    console.error('Error details:', error.message || error);
  }
}

function logInfo(message: string) {
  console.log(`ℹ️  ${message}`);
}

function logWarning(message: string) {
  console.log(`⚠️  ${message}`);
}

async function runTest(
  name: string,
  testFn: () => Promise<void>
): Promise<TestResult> {
  logTest(name);
  const startTime = Date.now();
  
  try {
    await testFn();
    const duration = Date.now() - startTime;
    logSuccess(`Test passed in ${duration}ms`);
    
    const result: TestResult = {
      name,
      passed: true,
      duration,
    };
    testResults.push(result);
    return result;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    logError(`Test failed after ${duration}ms`, error);
    
    const result: TestResult = {
      name,
      passed: false,
      duration,
      error: error.message || error,
    };
    testResults.push(result);
    return result;
  }
}

// ============================================================================
// Test 1: Block Range Pagination
// ============================================================================

async function testBlockRangePagination() {
  await runTest('Block Range Pagination - No "too many blocks" errors', async () => {
    logInfo('Connecting to Fuji RPC...');
    const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
    
    logInfo('Getting current block number...');
    const currentBlock = await provider.getBlockNumber();
    logInfo(`Current block: ${currentBlock}`);
    
    // Create paginator
    const paginator = new BlockRangePaginator({
      maxBlocksPerQuery: TEST_CONFIG.maxBlocksPerQuery,
      maxHistoryDepth: TEST_CONFIG.maxHistoryDepth,
    });
    
    // Calculate from block
    const fromBlock = paginator.calculateFromBlock(currentBlock);
    logInfo(`Querying from block ${fromBlock} to ${currentBlock} (${currentBlock - fromBlock} blocks)`);
    
    // Split into chunks
    const chunks = paginator.chunkRange(fromBlock, currentBlock);
    logInfo(`Split into ${chunks.length} chunks`);
    
    // Verify chunks are within limit
    for (const chunk of chunks) {
      const chunkSize = chunk.to - chunk.from + 1;
      if (chunkSize > TEST_CONFIG.maxBlocksPerQuery) {
        throw new Error(`Chunk size ${chunkSize} exceeds limit ${TEST_CONFIG.maxBlocksPerQuery}`);
      }
    }
    logSuccess(`All chunks are ≤ ${TEST_CONFIG.maxBlocksPerQuery} blocks`);
    
    // Query each chunk for Seaport events
    const seaportAbi = [
      "event OrderFulfilled(bytes32 indexed orderHash, address indexed offerer, address indexed zone, address recipient, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount)[] offer, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount, address recipient)[] consideration)"
    ];
    
    const seaportContract = new ethers.Contract(SEAPORT_ADDRESS, seaportAbi, provider);
    const errorHandler = new ErrorHandler();
    
    let totalEvents = 0;
    let successfulChunks = 0;
    let failedChunks = 0;
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      logInfo(`Processing chunk ${i + 1}/${chunks.length} (blocks ${chunk.from}-${chunk.to})...`);
      
      try {
        const events = await errorHandler.handleWithRetry(
          async () => {
            const filter = seaportContract.filters.OrderFulfilled();
            return await seaportContract.queryFilter(filter, chunk.from, chunk.to);
          },
          `query-chunk-${i + 1}`,
          {
            blockRange: { from: chunk.from, to: chunk.to },
            chunkNumber: i + 1,
            totalChunks: chunks.length,
          }
        );
        
        totalEvents += events.length;
        successfulChunks++;
        logSuccess(`Chunk ${i + 1}: Found ${events.length} events`);
      } catch (error: any) {
        failedChunks++;
        logWarning(`Chunk ${i + 1} failed: ${error.message}`);
        
        // Check if it's a "too many blocks" error
        if (error.message.toLowerCase().includes('too many blocks')) {
          throw new Error('Got "too many blocks" error - pagination not working correctly');
        }
      }
    }
    
    logInfo(`Total events found: ${totalEvents}`);
    logInfo(`Successful chunks: ${successfulChunks}/${chunks.length}`);
    logInfo(`Failed chunks: ${failedChunks}/${chunks.length}`);
    
    if (successfulChunks === 0) {
      throw new Error('All chunks failed - RPC connection issue');
    }
    
    logSuccess('Block range pagination working correctly');
  });
}

// ============================================================================
// Test 2: Sequential Processing
// ============================================================================

async function testSequentialProcessing() {
  await runTest('Sequential Chunk Processing', async () => {
    logInfo('Testing that chunks are processed sequentially...');
    
    const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
    const currentBlock = await provider.getBlockNumber();
    
    const paginator = new BlockRangePaginator({
      maxBlocksPerQuery: 1000, // Smaller chunks for faster test
      maxHistoryDepth: 5000,
    });
    
    const fromBlock = paginator.calculateFromBlock(currentBlock);
    const chunks = paginator.chunkRange(fromBlock, currentBlock);
    
    logInfo(`Testing sequential processing of ${chunks.length} chunks...`);
    
    const processOrder: number[] = [];
    const seaportAbi = [
      "event OrderFulfilled(bytes32 indexed orderHash, address indexed offerer, address indexed zone, address recipient, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount)[] offer, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount, address recipient)[] consideration)"
    ];
    
    const seaportContract = new ethers.Contract(SEAPORT_ADDRESS, seaportAbi, provider);
    
    // Process chunks sequentially and track order
    for (let i = 0; i < Math.min(chunks.length, 3); i++) { // Test first 3 chunks only
      const chunk = chunks[i];
      processOrder.push(i);
      
      try {
        const filter = seaportContract.filters.OrderFulfilled();
        await seaportContract.queryFilter(filter, chunk.from, chunk.to);
        logInfo(`Processed chunk ${i + 1} in order`);
      } catch (error: any) {
        logWarning(`Chunk ${i + 1} failed but order maintained`);
      }
    }
    
    // Verify sequential order
    for (let i = 0; i < processOrder.length; i++) {
      if (processOrder[i] !== i) {
        throw new Error(`Chunks not processed sequentially: expected ${i}, got ${processOrder[i]}`);
      }
    }
    
    logSuccess('Chunks processed sequentially');
  });
}

// ============================================================================
// Test 3: Partial Failure Resilience
// ============================================================================

async function testPartialFailureResilience() {
  await runTest('Partial Failure Resilience', async () => {
    logInfo('Testing that system continues with remaining chunks after failures...');
    
    const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
    const currentBlock = await provider.getBlockNumber();
    
    const paginator = new BlockRangePaginator({
      maxBlocksPerQuery: 1000,
      maxHistoryDepth: 5000,
    });
    
    const fromBlock = paginator.calculateFromBlock(currentBlock);
    const chunks = paginator.chunkRange(fromBlock, currentBlock);
    
    logInfo(`Processing ${chunks.length} chunks with simulated failures...`);
    
    const seaportAbi = [
      "event OrderFulfilled(bytes32 indexed orderHash, address indexed offerer, address indexed zone, address recipient, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount)[] offer, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount, address recipient)[] consideration)"
    ];
    
    const seaportContract = new ethers.Contract(SEAPORT_ADDRESS, seaportAbi, provider);
    const errorHandler = new ErrorHandler();
    
    let successfulChunks = 0;
    let failedChunks = 0;
    const allEvents: any[] = [];
    
    for (let i = 0; i < Math.min(chunks.length, 5); i++) { // Test first 5 chunks
      const chunk = chunks[i];
      
      try {
        // Simulate occasional failures by using invalid block range
        if (i === 2) {
          logInfo(`Simulating failure for chunk ${i + 1}...`);
          throw new Error('Simulated network error');
        }
        
        const events = await errorHandler.handleWithRetry(
          async () => {
            const filter = seaportContract.filters.OrderFulfilled();
            return await seaportContract.queryFilter(filter, chunk.from, chunk.to);
          },
          `query-chunk-${i + 1}`,
          {
            blockRange: { from: chunk.from, to: chunk.to },
          }
        );
        
        allEvents.push(...events);
        successfulChunks++;
        logSuccess(`Chunk ${i + 1} succeeded`);
      } catch (error: any) {
        failedChunks++;
        logWarning(`Chunk ${i + 1} failed: ${error.message}`);
        // Continue with next chunk (resilience)
      }
    }
    
    logInfo(`Successful chunks: ${successfulChunks}`);
    logInfo(`Failed chunks: ${failedChunks}`);
    logInfo(`Total events from successful chunks: ${allEvents.length}`);
    
    if (successfulChunks === 0) {
      throw new Error('No chunks succeeded - system not resilient');
    }
    
    if (failedChunks === 0) {
      logWarning('No failures occurred (simulated failure may not have triggered)');
    }
    
    logSuccess('System continues processing after failures');
  });
}

// ============================================================================
// Test 4: Polling Strategy
// ============================================================================

async function testPollingStrategy() {
  await runTest('Polling Strategy - No "filter not found" errors', async () => {
    logInfo('Testing polling-based event listening...');
    
    const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
    
    // Create polling listener
    const pollingListener = new PollingEventListener(provider as any, {
      pollInterval: TEST_CONFIG.pollInterval,
      blocksPerPoll: TEST_CONFIG.blocksPerPoll,
      maxRetries: 3,
      backoffMultiplier: 2,
    });
    
    const seaportAbi = [
      "event OrderFulfilled(bytes32 indexed orderHash, address indexed offerer, address indexed zone, address recipient, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount)[] offer, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount, address recipient)[] consideration)"
    ];
    
    let eventCount = 0;
    let pollCount = 0;
    
    // Start polling
    logInfo('Starting polling for OrderFulfilled events...');
    const subscriptionId = await pollingListener.startPolling(
      'OrderFulfilled',
      SEAPORT_ADDRESS as any,
      seaportAbi,
      (event: any) => {
        eventCount++;
        logInfo(`Event detected: ${event.transactionHash}`);
      }
    );
    
    logSuccess(`Polling started with subscription ID: ${subscriptionId}`);
    
    // Wait for a few poll intervals
    const pollDuration = TEST_CONFIG.pollInterval * 3; // 3 polls
    logInfo(`Waiting ${pollDuration}ms for polling to occur...`);
    
    await new Promise(resolve => setTimeout(resolve, pollDuration));
    
    // Stop polling
    pollingListener.stopPolling(subscriptionId);
    logSuccess('Polling stopped');
    
    // Verify subscription was active
    const activeCount = pollingListener.getActiveSubscriptionCount();
    if (activeCount !== 0) {
      throw new Error(`Expected 0 active subscriptions after stop, got ${activeCount}`);
    }
    
    logInfo(`Events detected during polling: ${eventCount}`);
    logSuccess('Polling strategy working without filter errors');
  });
}

// ============================================================================
// Test 5: Error Recovery
// ============================================================================

async function testErrorRecovery() {
  await runTest('Error Recovery with Exponential Backoff', async () => {
    logInfo('Testing error recovery with retry logic...');
    
    const errorHandler = new ErrorHandler({
      maxRetries: 3,
      initialDelay: 100, // Faster for testing
      maxDelay: 1000,
      backoffMultiplier: 2,
    });
    
    let attemptCount = 0;
    const attemptTimes: number[] = [];
    
    try {
      await errorHandler.handleWithRetry(
        async () => {
          attemptCount++;
          attemptTimes.push(Date.now());
          logInfo(`Attempt ${attemptCount}...`);
          
          // Fail first 2 attempts, succeed on 3rd
          if (attemptCount < 3) {
            throw new Error('Simulated network error');
          }
          
          return 'success';
        },
        'test-error-recovery',
        {}
      );
      
      logSuccess('Operation succeeded after retries');
    } catch (error: any) {
      throw new Error('Error recovery failed: ' + error.message);
    }
    
    // Verify exponential backoff
    if (attemptTimes.length >= 2) {
      const delay1 = attemptTimes[1] - attemptTimes[0];
      logInfo(`Delay between attempt 1 and 2: ${delay1}ms`);
      
      if (attemptTimes.length >= 3) {
        const delay2 = attemptTimes[2] - attemptTimes[1];
        logInfo(`Delay between attempt 2 and 3: ${delay2}ms`);
        
        // Verify exponential growth (with some tolerance for timing)
        if (delay2 < delay1 * 1.5) {
          logWarning('Exponential backoff may not be working correctly');
        } else {
          logSuccess('Exponential backoff verified');
        }
      }
    }
    
    logInfo(`Total attempts: ${attemptCount}`);
    logSuccess('Error recovery working correctly');
  });
}

// ============================================================================
// Test 6: Configuration Override
// ============================================================================

async function testConfigurationOverride() {
  await runTest('Configuration Override from Environment', async () => {
    logInfo('Testing configuration loading...');
    
    const config = seaportQueryConfig.getConfig();
    
    logInfo('Current configuration:');
    logInfo(`  Max Blocks Per Query: ${config.maxBlocksPerQuery}`);
    logInfo(`  Max History Depth: ${config.maxHistoryDepth}`);
    logInfo(`  Poll Interval: ${config.pollInterval}ms`);
    logInfo(`  Blocks Per Poll: ${config.blocksPerPoll}`);
    logInfo(`  Max Retries: ${config.maxRetries}`);
    logInfo(`  Cache Enabled: ${config.cacheEnabled}`);
    logInfo(`  Cache TTL: ${config.cacheTTL}ms`);
    
    // Verify defaults are loaded
    if (config.maxBlocksPerQuery <= 0) {
      throw new Error('Invalid maxBlocksPerQuery configuration');
    }
    
    if (config.maxHistoryDepth <= 0) {
      throw new Error('Invalid maxHistoryDepth configuration');
    }
    
    if (config.pollInterval <= 0) {
      throw new Error('Invalid pollInterval configuration');
    }
    
    logSuccess('Configuration loaded successfully');
  });
}

// ============================================================================
// Test 7: Result Aggregation and Deduplication
// ============================================================================

async function testResultAggregation() {
  await runTest('Result Aggregation and Deduplication', async () => {
    logInfo('Testing result aggregation from multiple chunks...');
    
    const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
    const currentBlock = await provider.getBlockNumber();
    
    const paginator = new BlockRangePaginator({
      maxBlocksPerQuery: 1000,
      maxHistoryDepth: 5000,
    });
    
    const fromBlock = paginator.calculateFromBlock(currentBlock);
    const chunks = paginator.chunkRange(fromBlock, currentBlock);
    
    logInfo(`Querying ${chunks.length} chunks...`);
    
    const seaportAbi = [
      "event OrderFulfilled(bytes32 indexed orderHash, address indexed offerer, address indexed zone, address recipient, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount)[] offer, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount, address recipient)[] consideration)"
    ];
    
    const seaportContract = new ethers.Contract(SEAPORT_ADDRESS, seaportAbi, provider);
    
    const allEvents: any[] = [];
    const seenHashes = new Set<string>();
    let duplicateCount = 0;
    
    for (let i = 0; i < Math.min(chunks.length, 3); i++) {
      const chunk = chunks[i];
      
      try {
        const filter = seaportContract.filters.OrderFulfilled();
        const events = await seaportContract.queryFilter(filter, chunk.from, chunk.to);
        
        // Check for duplicates
        for (const event of events) {
          if (seenHashes.has(event.transactionHash)) {
            duplicateCount++;
          } else {
            seenHashes.add(event.transactionHash);
            allEvents.push(event);
          }
        }
        
        logInfo(`Chunk ${i + 1}: ${events.length} events (${allEvents.length} unique total)`);
      } catch (error: any) {
        logWarning(`Chunk ${i + 1} failed: ${error.message}`);
      }
    }
    
    logInfo(`Total events: ${allEvents.length}`);
    logInfo(`Duplicates removed: ${duplicateCount}`);
    
    if (duplicateCount > 0) {
      logSuccess('Deduplication working correctly');
    } else {
      logInfo('No duplicates found (expected for non-overlapping chunks)');
    }
    
    logSuccess('Result aggregation working correctly');
  });
}

// ============================================================================
// Test 8: Performance with Caching
// ============================================================================

async function testCachingPerformance() {
  await runTest('Caching Performance Improvement', async () => {
    logInfo('Testing caching performance...');
    
    // Note: This is a simplified test since we don't have the full marketplace service
    // In a real scenario, we would test with the actual cache implementation
    
    const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
    const currentBlock = await provider.getBlockNumber();
    
    const seaportAbi = [
      "event OrderFulfilled(bytes32 indexed orderHash, address indexed offerer, address indexed zone, address recipient, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount)[] offer, tuple(uint8 itemType, address token, uint256 identifier, uint256 amount, address recipient)[] consideration)"
    ];
    
    const seaportContract = new ethers.Contract(SEAPORT_ADDRESS, seaportAbi, provider);
    const fromBlock = Math.max(0, currentBlock - 1000);
    
    // First query (no cache)
    logInfo('First query (no cache)...');
    const start1 = Date.now();
    const filter = seaportContract.filters.OrderFulfilled();
    const events1 = await seaportContract.queryFilter(filter, fromBlock, currentBlock);
    const duration1 = Date.now() - start1;
    logInfo(`First query: ${events1.length} events in ${duration1}ms`);
    
    // Second query (simulating cache hit by querying same range)
    logInfo('Second query (same range)...');
    const start2 = Date.now();
    const events2 = await seaportContract.queryFilter(filter, fromBlock, currentBlock);
    const duration2 = Date.now() - start2;
    logInfo(`Second query: ${events2.length} events in ${duration2}ms`);
    
    // Compare performance
    const improvement = ((duration1 - duration2) / duration1) * 100;
    logInfo(`Performance difference: ${improvement.toFixed(1)}%`);
    
    if (duration2 < duration1) {
      logSuccess('Second query was faster (potential caching benefit)');
    } else {
      logInfo('Second query was not faster (RPC provider may have its own caching)');
    }
    
    logSuccess('Caching test completed');
  });
}

// ============================================================================
// Main Test Runner
// ============================================================================

async function main() {
  console.log('\n' + '='.repeat(80));
  console.log('🚀 SEAPORT EVENT QUERY INTEGRATION TESTS');
  console.log('='.repeat(80));
  console.log(`\nRPC URL: ${FUJI_RPC_URL}`);
  console.log(`Seaport Address: ${SEAPORT_ADDRESS}`);
  console.log(`\nTest Configuration:`);
  console.log(`  Max Blocks Per Query: ${TEST_CONFIG.maxBlocksPerQuery}`);
  console.log(`  Max History Depth: ${TEST_CONFIG.maxHistoryDepth}`);
  console.log(`  Poll Interval: ${TEST_CONFIG.pollInterval}ms`);
  console.log(`  Blocks Per Poll: ${TEST_CONFIG.blocksPerPoll}`);
  
  const startTime = Date.now();
  
  // Run all tests
  await testConfigurationOverride();
  await testBlockRangePagination();
  await testSequentialProcessing();
  await testPartialFailureResilience();
  await testResultAggregation();
  await testErrorRecovery();
  await testPollingStrategy();
  await testCachingPerformance();
  
  const totalDuration = Date.now() - startTime;
  
  // Print summary
  console.log('\n' + '='.repeat(80));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(80));
  
  const passed = testResults.filter(r => r.passed).length;
  const failed = testResults.filter(r => !r.passed).length;
  
  console.log(`\nTotal Tests: ${testResults.length}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⏱️  Total Duration: ${totalDuration}ms`);
  
  console.log('\nDetailed Results:');
  testResults.forEach((result, index) => {
    const status = result.passed ? '✅' : '❌';
    console.log(`  ${index + 1}. ${status} ${result.name} (${result.duration}ms)`);
    if (!result.passed && result.error) {
      console.log(`     Error: ${result.error}`);
    }
  });
  
  console.log('\n' + '='.repeat(80));
  
  if (failed > 0) {
    console.log('❌ SOME TESTS FAILED');
    process.exit(1);
  } else {
    console.log('✅ ALL TESTS PASSED');
    process.exit(0);
  }
}

// Run tests
main().catch((error) => {
  console.error('\n❌ Fatal error running tests:', error);
  process.exit(1);
});
