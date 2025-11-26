/**
 * Seaport Query Configuration
 * 
 * This module provides centralized configuration for Seaport event querying with:
 * - Block range pagination settings
 * - Polling configuration for real-time events
 * - Error handling and retry settings
 * - Caching configuration
 * - Environment variable overrides with sensible defaults
 */

// ============================================================================
// Configuration Interface
// ============================================================================

/**
 * Complete configuration for Seaport event querying
 */
export interface SeaportQueryConfig {
  // Block range settings
  maxBlocksPerQuery: number;      // Maximum blocks to query in a single RPC call (Default: 2000)
  maxHistoryDepth: number;        // Maximum blocks to look back in history (Default: 50000)
  
  // Polling settings
  pollInterval: number;           // Milliseconds between polls (Default: 72000 = 72 seconds)
  blocksPerPoll: number;          // Number of blocks to query per poll (Default: 100)
  
  // Error handling
  maxRetries: number;             // Maximum retry attempts for failed queries (Default: 3)
  initialRetryDelay: number;      // Initial delay before first retry in ms (Default: 1000)
  maxRetryDelay: number;          // Maximum delay between retries in ms (Default: 30000)
  backoffMultiplier: number;      // Multiplier for exponential backoff (Default: 2)
  
  // Caching
  cacheEnabled: boolean;          // Whether to cache query results (Default: true)
  cacheTTL: number;               // Cache time-to-live in ms (Default: 300000 = 5 minutes)
}

// ============================================================================
// Default Configuration Values
// ============================================================================

/**
 * Default configuration values
 * These are used when environment variables are not set
 */
const DEFAULT_CONFIG: SeaportQueryConfig = {
  // Block range settings
  // 2000 blocks is a safe limit for most RPC providers
  maxBlocksPerQuery: 2000,

  // 50000 blocks = ~3.5 hours of history on Arbitrum Sepolia (0.25s block time)
  // Arbitrum Sepolia: 50000 * 0.25s = 12500s = ~3.5 hours
  maxHistoryDepth: 50000,

  // Polling settings
  // Poll every 1.5 seconds (6 blocks on Arbitrum Sepolia with 0.25s block time)
  // This matches the original intent of polling every 6 blocks
  pollInterval: 1500,

  // Query last 100 blocks per poll to catch up quickly if behind
  // 100 blocks on Arbitrum Sepolia = ~25 seconds of history
  blocksPerPoll: 100,
  
  // Error handling
  // Retry up to 3 times with exponential backoff
  maxRetries: 3,
  initialRetryDelay: 1000,      // Start with 1 second delay
  maxRetryDelay: 30000,         // Cap at 30 seconds
  backoffMultiplier: 2,         // Double delay each retry
  
  // Caching
  // Cache results for 5 minutes to reduce RPC calls
  cacheEnabled: true,
  cacheTTL: 300000,             // 5 minutes
};

// ============================================================================
// Environment Variable Parsing
// ============================================================================

/**
 * Safely parse an integer from environment variable
 * Returns default value if parsing fails or value is invalid
 */
function parseEnvInt(
  value: string | undefined,
  defaultValue: number,
  min?: number,
  max?: number
): number {
  if (!value) {
    return defaultValue;
  }
  
  const parsed = parseInt(value, 10);
  
  // Check if parsing failed
  if (isNaN(parsed)) {
    console.warn(
      `⚠️ Invalid integer value in environment: "${value}". Using default: ${defaultValue}`
    );
    return defaultValue;
  }
  
  // Check minimum bound
  if (min !== undefined && parsed < min) {
    console.warn(
      `⚠️ Value ${parsed} is below minimum ${min}. Using minimum value.`
    );
    return min;
  }
  
  // Check maximum bound
  if (max !== undefined && parsed > max) {
    console.warn(
      `⚠️ Value ${parsed} exceeds maximum ${max}. Using maximum value.`
    );
    return max;
  }
  
  return parsed;
}

/**
 * Safely parse a boolean from environment variable
 * Returns default value if parsing fails
 */
function parseEnvBoolean(
  value: string | undefined,
  defaultValue: boolean
): boolean {
  if (!value) {
    return defaultValue;
  }
  
  const normalized = value.toLowerCase().trim();
  
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
    return true;
  }
  
  if (normalized === 'false' || normalized === '0' || normalized === 'no') {
    return false;
  }
  
  console.warn(
    `⚠️ Invalid boolean value in environment: "${value}". Using default: ${defaultValue}`
  );
  return defaultValue;
}

// ============================================================================
// Configuration Loader
// ============================================================================

/**
 * Configuration loader class
 * Loads configuration from environment variables with fallback to defaults
 */
class SeaportQueryConfigLoader {
  private static instance: SeaportQueryConfigLoader;
  private config: SeaportQueryConfig;
  
  private constructor() {
    // Load configuration from environment variables with defaults
    this.config = {
      // Block range settings
      maxBlocksPerQuery: parseEnvInt(
        process.env.NEXT_PUBLIC_MAX_BLOCKS_PER_QUERY,
        DEFAULT_CONFIG.maxBlocksPerQuery,
        100,    // Minimum: 100 blocks
        10000   // Maximum: 10000 blocks
      ),
      
      maxHistoryDepth: parseEnvInt(
        process.env.NEXT_PUBLIC_MAX_HISTORY_DEPTH,
        DEFAULT_CONFIG.maxHistoryDepth,
        1000,   // Minimum: 1000 blocks (~3.3 hours on Ethereum)
        500000  // Maximum: 500000 blocks (~69 days on Ethereum with 12s blocks)
      ),
      
      // Polling settings
      pollInterval: parseEnvInt(
        process.env.NEXT_PUBLIC_EVENT_POLL_INTERVAL,
        DEFAULT_CONFIG.pollInterval,
        1000,   // Minimum: 1 second
        60000   // Maximum: 60 seconds
      ),
      
      blocksPerPoll: parseEnvInt(
        process.env.NEXT_PUBLIC_EVENT_POLL_BLOCKS,
        DEFAULT_CONFIG.blocksPerPoll,
        10,     // Minimum: 10 blocks
        1000    // Maximum: 1000 blocks
      ),
      
      // Error handling
      maxRetries: parseEnvInt(
        process.env.NEXT_PUBLIC_MAX_QUERY_RETRIES,
        DEFAULT_CONFIG.maxRetries,
        0,      // Minimum: 0 retries (no retry)
        10      // Maximum: 10 retries
      ),
      
      initialRetryDelay: parseEnvInt(
        process.env.NEXT_PUBLIC_INITIAL_RETRY_DELAY,
        DEFAULT_CONFIG.initialRetryDelay,
        100,    // Minimum: 100ms
        10000   // Maximum: 10 seconds
      ),
      
      maxRetryDelay: parseEnvInt(
        process.env.NEXT_PUBLIC_MAX_RETRY_DELAY,
        DEFAULT_CONFIG.maxRetryDelay,
        1000,   // Minimum: 1 second
        120000  // Maximum: 2 minutes
      ),
      
      backoffMultiplier: parseEnvInt(
        process.env.NEXT_PUBLIC_BACKOFF_MULTIPLIER,
        DEFAULT_CONFIG.backoffMultiplier,
        1,      // Minimum: 1 (no increase)
        5       // Maximum: 5x multiplier
      ),
      
      // Caching
      cacheEnabled: parseEnvBoolean(
        process.env.NEXT_PUBLIC_SEAPORT_CACHE_ENABLED,
        DEFAULT_CONFIG.cacheEnabled
      ),
      
      cacheTTL: parseEnvInt(
        process.env.NEXT_PUBLIC_SEAPORT_CACHE_TTL,
        DEFAULT_CONFIG.cacheTTL,
        10000,  // Minimum: 10 seconds
        3600000 // Maximum: 1 hour
      ),
    };
    
    // Validate configuration
    this.validateConfig();
    
    // Log configuration in development
    if (process.env.NODE_ENV === 'development') {
      this.logConfig();
    }
  }
  
  /**
   * Validates the loaded configuration
   */
  private validateConfig(): void {
    // Ensure maxBlocksPerQuery doesn't exceed maxHistoryDepth
    if (this.config.maxBlocksPerQuery > this.config.maxHistoryDepth) {
      console.warn(
        `⚠️ maxBlocksPerQuery (${this.config.maxBlocksPerQuery}) exceeds maxHistoryDepth (${this.config.maxHistoryDepth}). ` +
        `This may cause issues. Consider adjusting your configuration.`
      );
    }
    
    // Ensure blocksPerPoll doesn't exceed maxBlocksPerQuery
    if (this.config.blocksPerPoll > this.config.maxBlocksPerQuery) {
      console.warn(
        `⚠️ blocksPerPoll (${this.config.blocksPerPoll}) exceeds maxBlocksPerQuery (${this.config.maxBlocksPerQuery}). ` +
        `Polling will be limited to maxBlocksPerQuery.`
      );
      this.config.blocksPerPoll = this.config.maxBlocksPerQuery;
    }
    
    // Ensure maxRetryDelay is greater than initialRetryDelay
    if (this.config.maxRetryDelay < this.config.initialRetryDelay) {
      console.warn(
        `⚠️ maxRetryDelay (${this.config.maxRetryDelay}) is less than initialRetryDelay (${this.config.initialRetryDelay}). ` +
        `Setting maxRetryDelay to initialRetryDelay.`
      );
      this.config.maxRetryDelay = this.config.initialRetryDelay;
    }
  }
  
  /**
   * Logs the current configuration (development only)
   */
  private logConfig(): void {
    console.group('🔧 Seaport Query Configuration');
    console.log('Block Range Settings:');
    console.log(`  Max Blocks Per Query: ${this.config.maxBlocksPerQuery}`);
    console.log(`  Max History Depth: ${this.config.maxHistoryDepth}`);
    console.log('Polling Settings:');
    console.log(`  Poll Interval: ${this.config.pollInterval}ms (${this.config.pollInterval / 1000}s)`);
    console.log(`  Blocks Per Poll: ${this.config.blocksPerPoll}`);
    console.log('Error Handling:');
    console.log(`  Max Retries: ${this.config.maxRetries}`);
    console.log(`  Initial Retry Delay: ${this.config.initialRetryDelay}ms`);
    console.log(`  Max Retry Delay: ${this.config.maxRetryDelay}ms`);
    console.log(`  Backoff Multiplier: ${this.config.backoffMultiplier}x`);
    console.log('Caching:');
    console.log(`  Cache Enabled: ${this.config.cacheEnabled}`);
    console.log(`  Cache TTL: ${this.config.cacheTTL}ms (${this.config.cacheTTL / 1000}s)`);
    console.groupEnd();
  }
  
  /**
   * Gets the singleton instance
   */
  public static getInstance(): SeaportQueryConfigLoader {
    if (!SeaportQueryConfigLoader.instance) {
      SeaportQueryConfigLoader.instance = new SeaportQueryConfigLoader();
    }
    return SeaportQueryConfigLoader.instance;
  }
  
  /**
   * Gets the complete configuration object
   */
  public getConfig(): Readonly<SeaportQueryConfig> {
    return Object.freeze({ ...this.config });
  }
  
  /**
   * Gets max blocks per query
   */
  public getMaxBlocksPerQuery(): number {
    return this.config.maxBlocksPerQuery;
  }
  
  /**
   * Gets max history depth
   */
  public getMaxHistoryDepth(): number {
    return this.config.maxHistoryDepth;
  }
  
  /**
   * Gets poll interval in milliseconds
   */
  public getPollInterval(): number {
    return this.config.pollInterval;
  }
  
  /**
   * Gets blocks per poll
   */
  public getBlocksPerPoll(): number {
    return this.config.blocksPerPoll;
  }
  
  /**
   * Gets max retries
   */
  public getMaxRetries(): number {
    return this.config.maxRetries;
  }
  
  /**
   * Gets initial retry delay in milliseconds
   */
  public getInitialRetryDelay(): number {
    return this.config.initialRetryDelay;
  }
  
  /**
   * Gets max retry delay in milliseconds
   */
  public getMaxRetryDelay(): number {
    return this.config.maxRetryDelay;
  }
  
  /**
   * Gets backoff multiplier
   */
  public getBackoffMultiplier(): number {
    return this.config.backoffMultiplier;
  }
  
  /**
   * Checks if caching is enabled
   */
  public isCacheEnabled(): boolean {
    return this.config.cacheEnabled;
  }
  
  /**
   * Gets cache TTL in milliseconds
   */
  public getCacheTTL(): number {
    return this.config.cacheTTL;
  }
  
  /**
   * Calculates retry delay for a given attempt number
   * Uses exponential backoff with the configured multiplier
   */
  public calculateRetryDelay(attemptNumber: number): number {
    const delay = this.config.initialRetryDelay * 
                  Math.pow(this.config.backoffMultiplier, attemptNumber);
    return Math.min(delay, this.config.maxRetryDelay);
  }
  
  /**
   * Calculates the from block based on current block and history depth
   */
  public calculateFromBlock(currentBlock: number): number {
    return Math.max(0, currentBlock - this.config.maxHistoryDepth);
  }
  
  /**
   * Resets the singleton instance (TEST ONLY)
   * This method should ONLY be used in tests to allow testing with different configurations
   * 
   * @internal
   */
  public static resetInstance(): void {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('⚠️ resetInstance() should only be called in test environment');
    }
    SeaportQueryConfigLoader.instance = undefined as any;
  }
}

// ============================================================================
// Exports
// ============================================================================

/**
 * Singleton instance of Seaport query configuration
 * Use this to access all configuration values throughout the application
 */
export const seaportQueryConfig = SeaportQueryConfigLoader.getInstance();

/**
 * Export default configuration for testing and reference
 */
export { DEFAULT_CONFIG };

/**
 * Export the loader class for testing purposes
 * @internal
 */
export { SeaportQueryConfigLoader };
