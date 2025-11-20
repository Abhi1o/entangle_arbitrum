/**
 * Seaport Query Configuration Tests
 * Verify configuration loading, environment variable overrides, and defaults
 */

import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';

/**
 * Property-Based Test: Configuration override behavior
 * 
 * Feature: seaport-event-query-fix, Property 5: Configuration override behavior
 * Validates: Requirements 2.2
 * 
 * Verifies that for any custom maxBlocksPerQuery value in environment,
 * the system uses that value instead of the default.
 */
describe('Property 5: Configuration override behavior', () => {
  // Store original environment
  const originalEnv = { ...process.env };

  /**
   * Helper function to reset config and set environment variables
   * This ensures each test iteration gets a fresh configuration instance
   */
  async function resetConfigWithEnv(envVars: Record<string, string>) {
    // Reset modules and singleton
    vi.resetModules();
    const { SeaportQueryConfigLoader } = await import('../seaport-query-config');
    SeaportQueryConfigLoader.resetInstance();
    
    // Set environment variables
    Object.entries(envVars).forEach(([key, value]) => {
      process.env[key] = value;
    });
    
    // Re-import to get fresh instance
    vi.resetModules();
    const { seaportQueryConfig } = await import('../seaport-query-config');
    return seaportQueryConfig;
  }

  beforeEach(async () => {
    // Clear module cache to force re-initialization with new env vars
    vi.resetModules();
    
    // Reset the singleton instance to allow fresh initialization
    const { SeaportQueryConfigLoader } = await import('../seaport-query-config');
    SeaportQueryConfigLoader.resetInstance();
  });

  afterEach(async () => {
    // Restore original environment
    process.env = { ...originalEnv };
    vi.resetModules();
    
    // Reset the singleton instance
    const { SeaportQueryConfigLoader } = await import('../seaport-query-config');
    SeaportQueryConfigLoader.resetInstance();
  });

  test('property: environment variables override default maxBlocksPerQuery', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 100, max: 10000 }),
        async (customBlockCount) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_MAX_BLOCKS_PER_QUERY: customBlockCount.toString()
          });
          expect(config.getMaxBlocksPerQuery()).toBe(customBlockCount);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default maxHistoryDepth', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1000, max: 500000 }),
        async (customHistoryDepth) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_MAX_HISTORY_DEPTH: customHistoryDepth.toString()
          });
          expect(config.getMaxHistoryDepth()).toBe(customHistoryDepth);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default pollInterval', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1000, max: 60000 }),
        async (customPollInterval) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_EVENT_POLL_INTERVAL: customPollInterval.toString()
          });
          expect(config.getPollInterval()).toBe(customPollInterval);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default blocksPerPoll', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 10, max: 1000 }),
        async (customBlocksPerPoll) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_EVENT_POLL_BLOCKS: customBlocksPerPoll.toString()
          });
          expect(config.getBlocksPerPoll()).toBe(customBlocksPerPoll);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default maxRetries', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 10 }),
        async (customMaxRetries) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_MAX_QUERY_RETRIES: customMaxRetries.toString()
          });
          expect(config.getMaxRetries()).toBe(customMaxRetries);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default initialRetryDelay', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 100, max: 10000 }),
        async (customInitialDelay) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_INITIAL_RETRY_DELAY: customInitialDelay.toString()
          });
          expect(config.getInitialRetryDelay()).toBe(customInitialDelay);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default maxRetryDelay', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1000, max: 120000 }),
        async (customMaxDelay) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_MAX_RETRY_DELAY: customMaxDelay.toString()
          });
          expect(config.getMaxRetryDelay()).toBe(customMaxDelay);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default backoffMultiplier', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 5 }),
        async (customBackoffMultiplier) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_BACKOFF_MULTIPLIER: customBackoffMultiplier.toString()
          });
          expect(config.getBackoffMultiplier()).toBe(customBackoffMultiplier);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default cacheEnabled', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.boolean(),
        async (customCacheEnabled) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_SEAPORT_CACHE_ENABLED: customCacheEnabled ? 'true' : 'false'
          });
          expect(config.isCacheEnabled()).toBe(customCacheEnabled);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: environment variables override default cacheTTL', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 10000, max: 3600000 }),
        async (customCacheTTL) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_SEAPORT_CACHE_TTL: customCacheTTL.toString()
          });
          expect(config.getCacheTTL()).toBe(customCacheTTL);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: invalid environment values fall back to defaults', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string().filter(s => isNaN(parseInt(s, 10))),
        async (invalidValue) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_MAX_BLOCKS_PER_QUERY: invalidValue
          });
          
          // Import DEFAULT_CONFIG separately
          vi.resetModules();
          const { DEFAULT_CONFIG } = await import('../seaport-query-config');
          
          expect(config.getMaxBlocksPerQuery()).toBe(DEFAULT_CONFIG.maxBlocksPerQuery);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: values below minimum are clamped to minimum', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 99 }),
        async (belowMinValue) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_MAX_BLOCKS_PER_QUERY: belowMinValue.toString()
          });
          expect(config.getMaxBlocksPerQuery()).toBe(100);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: values above maximum are clamped to maximum', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 10001, max: 20000 }),
        async (aboveMaxValue) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_MAX_BLOCKS_PER_QUERY: aboveMaxValue.toString()
          });
          expect(config.getMaxBlocksPerQuery()).toBe(10000);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: multiple environment variables can be overridden simultaneously', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          maxBlocksPerQuery: fc.integer({ min: 100, max: 10000 }),
          maxHistoryDepth: fc.integer({ min: 1000, max: 500000 }),
          pollInterval: fc.integer({ min: 1000, max: 60000 }),
          blocksPerPoll: fc.integer({ min: 10, max: 1000 }),
        }),
        async (customConfig) => {
          const config = await resetConfigWithEnv({
            NEXT_PUBLIC_MAX_BLOCKS_PER_QUERY: customConfig.maxBlocksPerQuery.toString(),
            NEXT_PUBLIC_MAX_HISTORY_DEPTH: customConfig.maxHistoryDepth.toString(),
            NEXT_PUBLIC_EVENT_POLL_INTERVAL: customConfig.pollInterval.toString(),
            NEXT_PUBLIC_EVENT_POLL_BLOCKS: customConfig.blocksPerPoll.toString(),
          });

          expect(config.getMaxBlocksPerQuery()).toBe(customConfig.maxBlocksPerQuery);
          expect(config.getMaxHistoryDepth()).toBe(customConfig.maxHistoryDepth);
          expect(config.getPollInterval()).toBe(customConfig.pollInterval);
          
          // blocksPerPoll is clamped to maxBlocksPerQuery if it exceeds it (validation logic)
          const expectedBlocksPerPoll = Math.min(customConfig.blocksPerPoll, customConfig.maxBlocksPerQuery);
          expect(config.getBlocksPerPoll()).toBe(expectedBlocksPerPoll);
        }
      ),
      { numRuns: 100 }
    );
  });

  test('property: unset environment variables use defaults', async () => {
    const config = await resetConfigWithEnv({});
    
    // Import DEFAULT_CONFIG separately
    vi.resetModules();
    const { DEFAULT_CONFIG } = await import('../seaport-query-config');

    expect(config.getMaxBlocksPerQuery()).toBe(DEFAULT_CONFIG.maxBlocksPerQuery);
    expect(config.getMaxHistoryDepth()).toBe(DEFAULT_CONFIG.maxHistoryDepth);
    expect(config.getPollInterval()).toBe(DEFAULT_CONFIG.pollInterval);
    expect(config.getBlocksPerPoll()).toBe(DEFAULT_CONFIG.blocksPerPoll);
    expect(config.getMaxRetries()).toBe(DEFAULT_CONFIG.maxRetries);
    expect(config.getInitialRetryDelay()).toBe(DEFAULT_CONFIG.initialRetryDelay);
    expect(config.getMaxRetryDelay()).toBe(DEFAULT_CONFIG.maxRetryDelay);
    expect(config.getBackoffMultiplier()).toBe(DEFAULT_CONFIG.backoffMultiplier);
    expect(config.isCacheEnabled()).toBe(DEFAULT_CONFIG.cacheEnabled);
    expect(config.getCacheTTL()).toBe(DEFAULT_CONFIG.cacheTTL);
  });
});
