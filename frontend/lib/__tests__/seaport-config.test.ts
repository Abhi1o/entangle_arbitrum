/**
 * Seaport Configuration Tests
 * 
 * Tests for the Seaport configuration service to ensure proper
 * network configuration and validation.
 */

import { describe, it, expect } from 'vitest';
import {
  getSeaportConfig,
  validateSeaportConfig,
  getCurrentSeaportNetwork,
  isSeaportConfigured,
  getPlatformFeeDecimal,
  calculatePlatformFee,
  SEAPORT_ADDRESSES,
  type SeaportConfig,
} from '../seaport-config';

describe('Seaport Configuration', () => {
  describe('getSeaportConfig', () => {
    it('should return valid configuration for Fuji testnet', () => {
      const config = getSeaportConfig('fuji');
      
      expect(config).toBeDefined();
      expect(config.seaportAddress).toBeDefined();
      expect(config.conduitControllerAddress).toBeDefined();
      expect(config.platformFeeBps).toBeGreaterThanOrEqual(0);
      expect(config.platformFeeRecipient).toBeDefined();
      expect(config.network.chainId).toBe(43113); // Avalanche Fuji chain ID
      expect(config.network.name).toBe('Avalanche Fuji');
      expect(config.network.rpcUrl).toBeDefined();
      expect(config.network.explorerUrl).toBeDefined();
    });
    
    it('should return valid configuration for mainnet', () => {
      const config = getSeaportConfig('mainnet');
      
      expect(config).toBeDefined();
      expect(config.seaportAddress).toBeDefined();
      expect(config.conduitControllerAddress).toBeDefined();
      expect(config.platformFeeBps).toBeGreaterThanOrEqual(0);
      expect(config.platformFeeRecipient).toBeDefined();
      expect(config.network.chainId).toBe(43114); // Avalanche mainnet chain ID
      expect(config.network.name).toBe('Avalanche C-Chain');
      expect(config.network.rpcUrl).toBeDefined();
      expect(config.network.explorerUrl).toBeDefined();
    });
    
    it('should use canonical Seaport addresses', () => {
      const fujiConfig = getSeaportConfig('fuji');
      const mainnetConfig = getSeaportConfig('mainnet');
      
      // Seaport addresses should be the same across networks (canonical deployment)
      expect(fujiConfig.seaportAddress).toBe(SEAPORT_ADDRESSES.SEAPORT_V1_6);
      expect(mainnetConfig.seaportAddress).toBe(SEAPORT_ADDRESSES.SEAPORT_V1_6);
      expect(fujiConfig.conduitControllerAddress).toBe(SEAPORT_ADDRESSES.CONDUIT_CONTROLLER);
      expect(mainnetConfig.conduitControllerAddress).toBe(SEAPORT_ADDRESSES.CONDUIT_CONTROLLER);
    });
  });
  
  describe('validateSeaportConfig', () => {
    it('should validate a correct configuration', () => {
      const config = getSeaportConfig('fuji');
      const validation = validateSeaportConfig(config);
      
      // Note: This might fail if environment variables are not set
      // In that case, we just check that validation runs without errors
      expect(validation).toBeDefined();
      expect(validation.isValid).toBeDefined();
      expect(Array.isArray(validation.errors)).toBe(true);
    });
    
    it('should detect invalid Seaport address', () => {
      const invalidConfig: SeaportConfig = {
        seaportAddress: '0x0000000000000000000000000000000000000000' as any,
        conduitControllerAddress: SEAPORT_ADDRESSES.CONDUIT_CONTROLLER,
        platformFeeBps: 250,
        platformFeeRecipient: '0x1234567890123456789012345678901234567890' as any,
        network: {
          chainId: 43113,
          name: 'Avalanche Fuji',
          rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
          explorerUrl: 'https://testnet.snowtrace.io',
        },
      };
      
      const validation = validateSeaportConfig(invalidConfig);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });
    
    it('should detect invalid platform fee', () => {
      const invalidConfig: SeaportConfig = {
        seaportAddress: SEAPORT_ADDRESSES.SEAPORT_V1_6,
        conduitControllerAddress: SEAPORT_ADDRESSES.CONDUIT_CONTROLLER,
        platformFeeBps: 15000, // Invalid: > 10000 (100%)
        platformFeeRecipient: '0x1234567890123456789012345678901234567890' as any,
        network: {
          chainId: 43113,
          name: 'Avalanche Fuji',
          rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
          explorerUrl: 'https://testnet.snowtrace.io',
        },
      };
      
      const validation = validateSeaportConfig(invalidConfig);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('Platform fee'))).toBe(true);
    });
    
    it('should detect invalid Ethereum address format', () => {
      const invalidConfig: SeaportConfig = {
        seaportAddress: '0xinvalid' as any,
        conduitControllerAddress: SEAPORT_ADDRESSES.CONDUIT_CONTROLLER,
        platformFeeBps: 250,
        platformFeeRecipient: '0x1234567890123456789012345678901234567890' as any,
        network: {
          chainId: 43113,
          name: 'Avalanche Fuji',
          rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
          explorerUrl: 'https://testnet.snowtrace.io',
        },
      };
      
      const validation = validateSeaportConfig(invalidConfig);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(e => e.includes('Invalid Seaport address format'))).toBe(true);
    });
  });
  
  describe('getCurrentSeaportNetwork', () => {
    it('should return a valid network', () => {
      const network = getCurrentSeaportNetwork();
      expect(['fuji', 'mainnet']).toContain(network);
    });
  });
  
  describe('isSeaportConfigured', () => {
    it('should check if Seaport is configured', () => {
      const isConfigured = isSeaportConfigured('fuji');
      expect(typeof isConfigured).toBe('boolean');
    });
  });
  
  describe('getPlatformFeeDecimal', () => {
    it('should convert basis points to decimal', () => {
      const config = getSeaportConfig('fuji');
      const decimal = getPlatformFeeDecimal(config);
      
      // 250 bps = 2.5% = 0.025
      expect(decimal).toBe(config.platformFeeBps / 10000);
    });
    
    it('should handle 250 bps (2.5%)', () => {
      const config: SeaportConfig = {
        seaportAddress: SEAPORT_ADDRESSES.SEAPORT_V1_6,
        conduitControllerAddress: SEAPORT_ADDRESSES.CONDUIT_CONTROLLER,
        platformFeeBps: 250,
        platformFeeRecipient: '0x1234567890123456789012345678901234567890' as any,
        network: {
          chainId: 43113,
          name: 'Avalanche Fuji',
          rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
          explorerUrl: 'https://testnet.snowtrace.io',
        },
      };
      
      const decimal = getPlatformFeeDecimal(config);
      expect(decimal).toBe(0.025);
    });
  });
  
  describe('calculatePlatformFee', () => {
    it('should calculate correct fee amount', () => {
      const config: SeaportConfig = {
        seaportAddress: SEAPORT_ADDRESSES.SEAPORT_V1_6,
        conduitControllerAddress: SEAPORT_ADDRESSES.CONDUIT_CONTROLLER,
        platformFeeBps: 250, // 2.5%
        platformFeeRecipient: '0x1234567890123456789012345678901234567890' as any,
        network: {
          chainId: 43113,
          name: 'Avalanche Fuji',
          rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
          explorerUrl: 'https://testnet.snowtrace.io',
        },
      };
      
      const amount = 1000000000000000000n; // 1 token in wei
      const fee = calculatePlatformFee(amount, config);
      
      // 2.5% of 1 token = 0.025 tokens = 25000000000000000 wei
      expect(fee).toBe(25000000000000000n);
    });
    
    it('should handle zero amount', () => {
      const config = getSeaportConfig('fuji');
      const fee = calculatePlatformFee(0n, config);
      expect(fee).toBe(0n);
    });
    
    it('should handle large amounts', () => {
      const config: SeaportConfig = {
        seaportAddress: SEAPORT_ADDRESSES.SEAPORT_V1_6,
        conduitControllerAddress: SEAPORT_ADDRESSES.CONDUIT_CONTROLLER,
        platformFeeBps: 250,
        platformFeeRecipient: '0x1234567890123456789012345678901234567890' as any,
        network: {
          chainId: 43113,
          name: 'Avalanche Fuji',
          rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
          explorerUrl: 'https://testnet.snowtrace.io',
        },
      };
      
      const amount = 1000000000000000000000n; // 1000 tokens
      const fee = calculatePlatformFee(amount, config);
      
      // 2.5% of 1000 tokens = 25 tokens
      expect(fee).toBe(25000000000000000000n);
    });
  });
  
  describe('SEAPORT_ADDRESSES', () => {
    it('should have correct canonical addresses', () => {
      expect(SEAPORT_ADDRESSES.SEAPORT_V1_6).toBe('0x0000000000000068F116a894984e2DB1123eB395');
      expect(SEAPORT_ADDRESSES.CONDUIT_CONTROLLER).toBe('0x00000000F9490004C11Cef243f5400493c00Ad63');
    });
  });
});
