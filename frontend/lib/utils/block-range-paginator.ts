/**
 * Configuration interface for BlockRangePaginator
 */
export interface BlockRangePaginatorConfig {
  /** Maximum number of blocks to query in a single request */
  maxBlocksPerQuery: number;
  /** Maximum depth of historical blocks to query */
  maxHistoryDepth: number;
}

/**
 * Default configuration values
 */
const DEFAULT_CONFIG: BlockRangePaginatorConfig = {
  maxBlocksPerQuery: 2000,
  maxHistoryDepth: 50000,
};

/**
 * Represents a block range chunk
 */
export interface BlockRangeChunk {
  from: number;
  to: number;
}

/**
 * Utility class for splitting large block ranges into manageable chunks
 * to avoid RPC provider limits and ensure reliable event querying.
 */
export class BlockRangePaginator {
  private config: BlockRangePaginatorConfig;

  /**
   * Creates a new BlockRangePaginator instance
   * @param config - Configuration options (uses defaults if not provided)
   */
  constructor(config?: Partial<BlockRangePaginatorConfig>) {
    this.config = {
      ...DEFAULT_CONFIG,
      ...config,
    };
  }

  /**
   * Split a block range into chunks that respect maxBlocksPerQuery limit
   * 
   * @param fromBlock - Starting block number (inclusive)
   * @param toBlock - Ending block number (inclusive)
   * @returns Array of block range chunks, each ≤ maxBlocksPerQuery
   * 
   * @example
   * const paginator = new BlockRangePaginator({ maxBlocksPerQuery: 2000 });
   * const chunks = paginator.chunkRange(1000, 6000);
   * // Returns: [
   * //   { from: 1000, to: 2999 },
   * //   { from: 3000, to: 4999 },
   * //   { from: 5000, to: 6000 }
   * // ]
   */
  chunkRange(fromBlock: number, toBlock: number): BlockRangeChunk[] {
    // Validate input
    if (fromBlock < 0 || toBlock < 0) {
      throw new Error('Block numbers must be non-negative');
    }
    
    if (fromBlock > toBlock) {
      throw new Error('fromBlock must be less than or equal to toBlock');
    }

    const chunks: BlockRangeChunk[] = [];
    const totalBlocks = toBlock - fromBlock + 1;

    // If the range is within the limit, return it as a single chunk
    if (totalBlocks <= this.config.maxBlocksPerQuery) {
      return [{ from: fromBlock, to: toBlock }];
    }

    // Split into chunks
    let currentFrom = fromBlock;
    
    while (currentFrom <= toBlock) {
      const currentTo = Math.min(
        currentFrom + this.config.maxBlocksPerQuery - 1,
        toBlock
      );
      
      chunks.push({
        from: currentFrom,
        to: currentTo,
      });
      
      currentFrom = currentTo + 1;
    }

    return chunks;
  }

  /**
   * Calculate the optimal starting block based on current block and history depth limit
   * 
   * @param currentBlock - The current/latest block number
   * @returns The calculated starting block number that respects maxHistoryDepth
   * 
   * @example
   * const paginator = new BlockRangePaginator({ maxHistoryDepth: 50000 });
   * const fromBlock = paginator.calculateFromBlock(100000);
   * // Returns: 50000 (100000 - 50000)
   */
  calculateFromBlock(currentBlock: number): number {
    if (currentBlock < 0) {
      throw new Error('Current block must be non-negative');
    }

    const calculatedFrom = currentBlock - this.config.maxHistoryDepth;
    
    // Ensure we don't go below block 0
    return Math.max(0, calculatedFrom);
  }

  /**
   * Get the current configuration
   */
  getConfig(): Readonly<BlockRangePaginatorConfig> {
    return { ...this.config };
  }
}
