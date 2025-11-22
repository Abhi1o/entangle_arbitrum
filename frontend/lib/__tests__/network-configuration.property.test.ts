/**
 * Property-Based Tests for Network Configuration
 *
 * **Feature: seaport-nft-marketplace-integration, Property 17: Network configuration consistency**
 *
 * Tests that verify network configuration consistency across all Seaport operations.
 * Uses property-based testing to ensure that regardless of the operation type,
 * the chain ID always matches Ethereum Sepolia (11155111).
 *
 * **Validates: Requirements 3.4**
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { getSeaportConfig, type SupportedSeaportNetwork } from '../seaport-config';
import { env } from '../env-config';

describe('Property-Based Tests: Network Configuration', () => {
  /**
   * Property 17: Network configuration consistency
   *
   * For any transaction sent to the blockchain, the chain ID should match Ethereum Sepolia (11155111)
   *
   * This property verifies that:
   * 1. When configured for Sepolia network, the chain ID is always 11155111
   * 2. The RPC URL is properly configured for Sepolia
   * 3. The network name is correct
   * 4. The explorer URL points to Sepolia testnet
   * 5. All network-related configuration is consistent
   */
  it('Property 17: Network configuration consistency - Sepolia chain ID is always 11155111', () => {
    fc.assert(
      fc.property(
        // Generate arbitrary operation types that might trigger network configuration
        fc.constantFrom(
          'createListing',
          'buyNow',
          'makeOffer',
          'acceptOffer',
          'cancelListing',
          'cancelOffer',
          'approveNFT',
          'approveToken',
          'getTradeHistory'
        ),
        // Generate arbitrary token IDs
        fc.oneof(
          fc.integer({ min: 1, max: 10000 }).map(String),
          fc.uuid()
        ),
        // Generate arbitrary prices/amounts
        fc.double({ min: 0.01, max: 1000000, noNaN: true }),
        // Generate arbitrary addresses (we'll just use a constant valid address for simplicity)
        fc.constant('0x1234567890123456789012345678901234567890' as `0x${string}`),
        (operationType, tokenId, amount, address) => {
          // Get Sepolia configuration
          const config = getSeaportConfig('sepolia');

          // Verify chain ID is always 11155111 for Sepolia
          expect(config.network.chainId).toBe(11155111);

          // Verify network name is correct
          expect(config.network.name).toBe('Ethereum Sepolia Testnet');

          // Verify RPC URL is configured
          expect(config.network.rpcUrl).toBeDefined();
          // RPC URL should contain either 'sepolia' or 'test' to indicate testnet
          const url = config.network.rpcUrl.toLowerCase();
          const isTestnet = url.includes('sepolia') || url.includes('test');
          expect(isTestnet).toBe(true);

          // Verify explorer URL points to testnet
          expect(config.network.explorerUrl).toBe('https://sepolia.etherscan.io');

          // Verify chain object is defined
          expect(config.network.chain).toBeDefined();
          expect(config.network.chain.id).toBe(11155111);

          // Verify Seaport addresses are configured
          expect(config.seaportAddress).toBeDefined();
          expect(config.seaportAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);

          // Verify conduit controller is configured
          expect(config.conduitControllerAddress).toBeDefined();
          expect(config.conduitControllerAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);

          // Return true to indicate property holds
          return true;
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design doc
    );
  });

  /**
   * Property 17.1: Network configuration consistency across multiple config retrievals
   *
   * Verifies that getting the configuration multiple times always returns consistent values
   */
  it('Property 17.1: Multiple config retrievals return consistent chain ID', () => {
    fc.assert(
      fc.property(
        // Generate a number of times to retrieve config
        fc.integer({ min: 1, max: 10 }),
        (numRetrievals) => {
          const configs = [];

          // Retrieve config multiple times
          for (let i = 0; i < numRetrievals; i++) {
            configs.push(getSeaportConfig('sepolia'));
          }

          // All configs should have the same chain ID
          const chainIds = configs.map(c => c.network.chainId);
          const allSame = chainIds.every(id => id === 11155111);

          expect(allSame).toBe(true);

          // All configs should have the same RPC URL
          const rpcUrls = configs.map(c => c.network.rpcUrl);
          const allRpcSame = rpcUrls.every(url => url === rpcUrls[0]);

          expect(allRpcSame).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 17.2: Environment configuration consistency
   *
   * Verifies that environment configuration always provides valid Sepolia RPC URL
   */
  it('Property 17.2: Environment config provides valid Sepolia RPC URL', () => {
    fc.assert(
      fc.property(
        // Generate arbitrary number of times to check env config
        fc.integer({ min: 1, max: 10 }),
        (numChecks) => {
          for (let i = 0; i < numChecks; i++) {
            const sepoliaRpcUrl = env.getSepoliaRpcUrl();

            // RPC URL should be defined
            expect(sepoliaRpcUrl).toBeDefined();

            // RPC URL should be a valid URL
            expect(() => new URL(sepoliaRpcUrl)).not.toThrow();

            // RPC URL should contain 'sepolia' or 'test' to indicate testnet
            const url = sepoliaRpcUrl.toLowerCase();
            const isTestnet = url.includes('sepolia') || url.includes('test');
            expect(isTestnet).toBe(true);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 17.3: Network configuration validation consistency
   *
   * Verifies that valid Sepolia configurations always pass validation
   */
  it('Property 17.3: Valid Sepolia configurations always pass validation', () => {
    fc.assert(
      fc.property(
        // Generate arbitrary operation contexts
        fc.record({
          operationType: fc.constantFrom('listing', 'offer', 'purchase', 'cancellation'),
          timestamp: fc.integer({ min: Math.floor(Date.now() / 1000), max: Math.floor(Date.now() / 1000) + 86400 * 30 }),
        }),
        (context) => {
          // Get Sepolia configuration
          const config = getSeaportConfig('sepolia');

          // Configuration should always be valid for Sepolia
          expect(config.network.chainId).toBe(11155111);

          // Verify all required fields are present
          expect(config.seaportAddress).toBeTruthy();
          expect(config.conduitControllerAddress).toBeTruthy();
          expect(config.nftContractAddress).toBeTruthy();
          expect(config.platformFeeRecipient).toBeTruthy();
          expect(config.network.rpcUrl).toBeTruthy();
          expect(config.network.explorerUrl).toBeTruthy();
          expect(config.network.chain).toBeTruthy();

          // Platform fee should be valid (0-10000 bps)
          expect(config.platformFeeBps).toBeGreaterThanOrEqual(0);
          expect(config.platformFeeBps).toBeLessThanOrEqual(10000);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 17.4: Chain ID consistency with viem chain object
   *
   * Verifies that the chain ID in the config matches the chain ID in the viem chain object
   */
  it('Property 17.4: Chain ID matches viem chain object', () => {
    fc.assert(
      fc.property(
        // Generate arbitrary contexts
        fc.record({
          network: fc.constant('sepolia' as SupportedSeaportNetwork),
        }),
        (context) => {
          const config = getSeaportConfig(context.network);

          // Chain ID in config should match chain ID in viem chain object
          expect(config.network.chainId).toBe(config.network.chain.id);

          // For Sepolia, both should be 11155111
          expect(config.network.chainId).toBe(11155111);
          expect(config.network.chain.id).toBe(11155111);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 17.5: Network configuration immutability
   *
   * Verifies that network configuration doesn't change between operations
   */
  it('Property 17.5: Network configuration remains consistent across operations', () => {
    fc.assert(
      fc.property(
        // Generate a sequence of operations
        fc.array(
          fc.record({
            operation: fc.constantFrom('listing', 'purchase', 'offer', 'cancel'),
            tokenId: fc.integer({ min: 1, max: 10000 }).map(String),
            amount: fc.double({ min: 0.01, max: 1000, noNaN: true }),
          }),
          { minLength: 1, maxLength: 20 }
        ),
        (operations) => {
          // Get initial configuration
          const initialConfig = getSeaportConfig('sepolia');
          const initialChainId = initialConfig.network.chainId;
          const initialRpcUrl = initialConfig.network.rpcUrl;

          // Simulate multiple operations
          for (const op of operations) {
            // Get config for each operation
            const config = getSeaportConfig('sepolia');

            // Chain ID should remain consistent
            expect(config.network.chainId).toBe(initialChainId);
            expect(config.network.chainId).toBe(11155111);

            // RPC URL should remain consistent
            expect(config.network.rpcUrl).toBe(initialRpcUrl);

            // Seaport addresses should remain consistent
            expect(config.seaportAddress).toBe(initialConfig.seaportAddress);
            expect(config.conduitControllerAddress).toBe(initialConfig.conduitControllerAddress);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 17.6: Mainnet configuration has different chain ID
   *
   * Verifies that mainnet configuration correctly uses chain ID 1 (not 11155111)
   * This ensures we're not accidentally using testnet config for mainnet
   */
  it('Property 17.6: Mainnet configuration uses correct chain ID (1)', () => {
    fc.assert(
      fc.property(
        // Generate arbitrary contexts
        fc.record({
          operation: fc.constantFrom('listing', 'purchase', 'offer'),
        }),
        (context) => {
          const mainnetConfig = getSeaportConfig('mainnet');

          // Mainnet should have chain ID 1
          expect(mainnetConfig.network.chainId).toBe(1);
          expect(mainnetConfig.network.chain.id).toBe(1);

          // Mainnet should NOT have Sepolia chain ID
          expect(mainnetConfig.network.chainId).not.toBe(11155111);

          // Network name should indicate mainnet
          expect(mainnetConfig.network.name).toBe('Ethereum Mainnet');

          // Explorer should point to mainnet
          expect(mainnetConfig.network.explorerUrl).toBe('https://etherscan.io');

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
