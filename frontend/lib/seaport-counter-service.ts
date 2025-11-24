/**
 * Seaport Counter Service
 *
 * Fetches and caches offerer counters from Seaport contract.
 * Counters are required for order uniqueness and replay protection.
 */

import { ethers } from 'ethers';
import { logInfo, logError, logWarning } from './error-logger';

// ============================================================================
// SEAPORT ABI FOR COUNTER
// ============================================================================

const SEAPORT_COUNTER_ABI = [
  {
    name: 'getCounter',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'offerer', type: 'address' }],
    outputs: [{ name: 'counter', type: 'uint256' }]
  }
];

// ============================================================================
// COUNTER CACHE
// ============================================================================

interface CounterCacheEntry {
  value: number;
  timestamp: number;
}

// ============================================================================
// SEAPORT COUNTER SERVICE
// ============================================================================

export class SeaportCounterService {
  private seaportContract: ethers.Contract;
  private counterCache: Map<string, CounterCacheEntry> = new Map();
  private readonly CACHE_TTL = 60000; // 1 minute

  constructor(seaportAddress: string, provider: ethers.Provider) {
    this.seaportContract = new ethers.Contract(
      seaportAddress,
      SEAPORT_COUNTER_ABI,
      provider
    );

    logInfo('SeaportCounterService initialized', 'SeaportCounterService', {
      seaportAddress,
    });
  }

  /**
   * Get counter for an offerer
   *
   * Checks cache first, then fetches from contract if needed.
   *
   * @param offererAddress - Address of the offerer
   * @param forceRefresh - Skip cache and fetch fresh from contract
   * @returns Current counter value
   */
  async getCounter(offererAddress: string, forceRefresh = false): Promise<number> {
    const normalizedAddress = offererAddress.toLowerCase();

    // Check cache if not forcing refresh
    if (!forceRefresh) {
      const cached = this.counterCache.get(normalizedAddress);
      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        logInfo('Counter retrieved from cache', 'SeaportCounterService', {
          offerer: offererAddress,
          counter: cached.value,
        });
        return cached.value;
      }
    }

    // Fetch from contract
    try {
      logInfo('Fetching counter from Seaport contract', 'SeaportCounterService', {
        offerer: offererAddress,
      });

      const counter = await this.seaportContract.getCounter(offererAddress);
      const counterValue = Number(counter);

      // Update cache
      this.counterCache.set(normalizedAddress, {
        value: counterValue,
        timestamp: Date.now(),
      });

      logInfo('Counter fetched successfully', 'SeaportCounterService', {
        offerer: offererAddress,
        counter: counterValue,
      });

      return counterValue;
    } catch (error: any) {
      logError('Failed to fetch counter from Seaport', 'SeaportCounterService', {
        error,
        offerer: offererAddress,
      });

      // If we have a cached value (even if expired), return it as fallback
      const cached = this.counterCache.get(normalizedAddress);
      if (cached) {
        logWarning('Using expired cached counter as fallback', 'SeaportCounterService', {
          offerer: offererAddress,
          counter: cached.value,
          age: Date.now() - cached.timestamp,
        });
        return cached.value;
      }

      throw new Error(`Failed to fetch counter for ${offererAddress}: ${error.message}`);
    }
  }

  /**
   * Clear cache for a specific offerer
   *
   * @param offererAddress - Address to clear from cache
   */
  clearCache(offererAddress?: string): void {
    if (offererAddress) {
      const normalizedAddress = offererAddress.toLowerCase();
      this.counterCache.delete(normalizedAddress);
      logInfo('Counter cache cleared for offerer', 'SeaportCounterService', {
        offerer: offererAddress,
      });
    } else {
      this.counterCache.clear();
      logInfo('All counter cache cleared', 'SeaportCounterService');
    }
  }

  /**
   * Preload counter for an offerer
   *
   * Useful for warming cache before order creation.
   *
   * @param offererAddress - Address to preload counter for
   */
  async preloadCounter(offererAddress: string): Promise<void> {
    await this.getCounter(offererAddress, true);
  }

  /**
   * Get cache statistics
   *
   * @returns Cache statistics
   */
  getCacheStats(): {
    size: number;
    entries: Array<{ address: string; counter: number; age: number }>;
  } {
    const now = Date.now();
    const entries = Array.from(this.counterCache.entries()).map(([address, entry]) => ({
      address,
      counter: entry.value,
      age: now - entry.timestamp,
    }));

    return {
      size: this.counterCache.size,
      entries,
    };
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

let counterServiceInstance: SeaportCounterService | null = null;

/**
 * Get or create SeaportCounterService instance
 *
 * @param seaportAddress - Seaport contract address
 * @param provider - Ethereum provider
 * @returns SeaportCounterService instance
 */
export function getCounterService(
  seaportAddress: string,
  provider: ethers.Provider
): SeaportCounterService {
  if (!counterServiceInstance) {
    counterServiceInstance = new SeaportCounterService(seaportAddress, provider);
  }
  return counterServiceInstance;
}

/**
 * Reset counter service (useful for testing)
 */
export function resetCounterService(): void {
  counterServiceInstance = null;
}

// ============================================================================
// EXPORTS
// ============================================================================

export default SeaportCounterService;
