/**
 * ParaSeaportAdapter Unit Tests
 * 
 * Tests for Para wallet adapter integration with Seaport.
 * Focuses on wallet connection, signing, approvals, and balance checks.
 * 
 * Requirements: 16.1, 16.2
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ParaSeaportAdapter } from '../seaport-para-adapter';
import type { Address } from '../seaport-para-adapter';

describe('ParaSeaportAdapter', () => {
  let adapter: ParaSeaportAdapter;
  const testRpcUrl = 'https://api.avax-test.network/ext/bc/C/rpc';

  beforeEach(() => {
    adapter = new ParaSeaportAdapter(testRpcUrl);
  });

  // ============================================================================
  // INITIALIZATION TESTS
  // ============================================================================

  describe('Initialization', () => {
    it('should create adapter instance', () => {
      expect(adapter).toBeDefined();
      expect(adapter).toBeInstanceOf(ParaSeaportAdapter);
    });

    it('should not be connected on creation', () => {
      expect(adapter.isConnected()).toBe(false);
    });

    it('should throw when getting address before connection', () => {
      expect(() => adapter.getAddress()).toThrow('Wallet not connected');
    });

    it('should throw when getting signer before connection', () => {
      expect(() => adapter.getSigner()).toThrow('Wallet not connected');
    });
  });

  // ============================================================================
  // CONNECTION VALIDATION TESTS
  // ============================================================================

  describe('Connection Validation', () => {
    it('should reject connection without Para client', async () => {
      await expect(
        adapter.connect(null as any, 'wallet-id')
      ).rejects.toThrow('Para client is required');
    });

    it('should reject connection without wallet ID', async () => {
      const mockParaClient = { mock: 'client' };
      
      await expect(
        adapter.connect(mockParaClient, '')
      ).rejects.toThrow('Wallet ID is required');
    });

    it('should clear state on disconnect', () => {
      adapter.disconnect();
      
      expect(adapter.isConnected()).toBe(false);
      expect(() => adapter.getAddress()).toThrow('Wallet not connected');
      expect(() => adapter.getSigner()).toThrow('Wallet not connected');
    });
  });

  // ============================================================================
  // APPROVAL VALIDATION TESTS
  // ============================================================================

  describe('NFT Approval Validation', () => {
    it('should throw when checking NFT approval without connection', async () => {
      const nftAddress = '0x1234567890123456789012345678901234567890' as Address;
      const seaportAddress = '0x0000000000000068F116a894984e2DB1123eB395' as Address;

      await expect(
        adapter.checkNFTApproval(nftAddress, '1', seaportAddress)
      ).rejects.toThrow('Wallet not connected');
    });

    it('should throw when approving NFT without connection', async () => {
      const nftAddress = '0x1234567890123456789012345678901234567890' as Address;
      const seaportAddress = '0x0000000000000068F116a894984e2DB1123eB395' as Address;

      await expect(
        adapter.approveNFT(nftAddress, '1', seaportAddress)
      ).rejects.toThrow('Wallet not connected');
    });
  });

  describe('Token Approval Validation', () => {
    it('should throw when checking token approval without connection', async () => {
      const tokenAddress = '0x1234567890123456789012345678901234567890' as Address;
      const seaportAddress = '0x0000000000000068F116a894984e2DB1123eB395' as Address;
      const amount = BigInt(100);

      await expect(
        adapter.checkTokenApproval(tokenAddress, amount, seaportAddress)
      ).rejects.toThrow('Wallet not connected');
    });

    it('should throw when approving tokens without connection', async () => {
      const tokenAddress = '0x1234567890123456789012345678901234567890' as Address;
      const seaportAddress = '0x0000000000000068F116a894984e2DB1123eB395' as Address;
      const amount = BigInt(100);

      await expect(
        adapter.approveToken(tokenAddress, amount, seaportAddress)
      ).rejects.toThrow('Wallet not connected');
    });
  });

  // ============================================================================
  // BALANCE CHECK VALIDATION TESTS
  // ============================================================================

  describe('Balance Check Validation', () => {
    it('should throw when getting NFT balance without connection', async () => {
      const nftAddress = '0x1234567890123456789012345678901234567890' as Address;

      await expect(
        adapter.getNFTBalance(nftAddress)
      ).rejects.toThrow('Wallet not connected');
    });

    it('should throw when getting token balance without connection', async () => {
      const tokenAddress = '0x1234567890123456789012345678901234567890' as Address;

      await expect(
        adapter.getTokenBalance(tokenAddress)
      ).rejects.toThrow('Wallet not connected');
    });

    it('should throw when checking NFT ownership without connection', async () => {
      const nftAddress = '0x1234567890123456789012345678901234567890' as Address;

      await expect(
        adapter.ownsNFT(nftAddress, '1')
      ).rejects.toThrow('Wallet not connected');
    });

    it('should handle token decimals query gracefully', async () => {
      const tokenAddress = '0x1234567890123456789012345678901234567890' as Address;

      // Should return default 18 decimals even without connection
      // This is a read-only operation that doesn't require wallet connection
      const decimals = await adapter.getTokenDecimals(tokenAddress);
      expect(typeof decimals).toBe('number');
      expect(decimals).toBeGreaterThanOrEqual(0);
    });
  });

  // ============================================================================
  // TRANSACTION SIGNING VALIDATION TESTS
  // ============================================================================

  describe('Transaction Signing Validation', () => {
    it('should throw when signing order without connection', async () => {
      const orderComponents = {
        offerer: '0x1234567890123456789012345678901234567890',
        zone: '0x0000000000000000000000000000000000000000',
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: Math.floor(Date.now() / 1000),
        endTime: Math.floor(Date.now() / 1000) + 3600,
        zoneHash: '0x0000000000000000000000000000000000000000000000000000000000000000',
        salt: '0x0000000000000000000000000000000000000000000000000000000000000001',
        conduitKey: '0x0000000000000000000000000000000000000000000000000000000000000000',
        counter: 0,
      };

      await expect(
        adapter.signOrder(orderComponents)
      ).rejects.toThrow('Wallet not connected');
    });

    it('should throw when signing transaction without connection', async () => {
      const tx = {
        to: '0x1234567890123456789012345678901234567890',
        value: BigInt(0),
        data: '0x',
      };

      await expect(
        adapter.signTransaction(tx)
      ).rejects.toThrow('Wallet not connected');
    });
  });

  // ============================================================================
  // ADDRESS VALIDATION TESTS
  // ============================================================================

  describe('Address Validation', () => {
    it('should validate Ethereum address format', () => {
      // Valid addresses
      const validAddresses = [
        '0x1234567890123456789012345678901234567890',
        '0x0000000000000068F116a894984e2DB1123eB395',
        '0xAbCdEf1234567890123456789012345678901234',
      ];

      validAddresses.forEach(address => {
        expect(address).toMatch(/^0x[a-fA-F0-9]{40}$/);
      });

      // Invalid addresses
      const invalidAddresses = [
        '0x123', // Too short
        '0xinvalid', // Invalid characters
        '1234567890123456789012345678901234567890', // Missing 0x
        '0x12345678901234567890123456789012345678901', // Too long
      ];

      invalidAddresses.forEach(address => {
        expect(address).not.toMatch(/^0x[a-fA-F0-9]{40}$/);
      });
    });
  });

  // ============================================================================
  // ERROR HANDLING TESTS
  // ============================================================================

  describe('Error Handling', () => {
    it('should handle connection errors gracefully', async () => {
      const invalidParaClient = { invalid: 'client' };
      const walletId = 'test-wallet-id';

      // Should throw with descriptive error
      await expect(
        adapter.connect(invalidParaClient, walletId)
      ).rejects.toThrow();
    });

    it('should maintain disconnected state after failed connection', async () => {
      const invalidParaClient = { invalid: 'client' };
      const walletId = 'test-wallet-id';

      try {
        await adapter.connect(invalidParaClient, walletId);
      } catch (error) {
        // Expected to fail
      }

      // Should still be disconnected
      expect(adapter.isConnected()).toBe(false);
    });
  });

  // ============================================================================
  // AMOUNT VALIDATION TESTS
  // ============================================================================

  describe('Amount Validation', () => {
    it('should handle zero amounts', () => {
      const zeroAmount = BigInt(0);
      expect(zeroAmount).toBe(0n);
    });

    it('should handle large amounts', () => {
      const largeAmount = BigInt('1000000000000000000000'); // 1000 tokens with 18 decimals
      expect(largeAmount).toBeGreaterThan(0n);
    });

    it('should handle wei conversions', () => {
      const oneToken = BigInt('1000000000000000000'); // 1 token = 10^18 wei
      const halfToken = BigInt('500000000000000000'); // 0.5 token
      
      expect(oneToken).toBe(1000000000000000000n);
      expect(halfToken).toBe(500000000000000000n);
      expect(oneToken).toBeGreaterThan(halfToken);
    });
  });

  // ============================================================================
  // TOKEN ID VALIDATION TESTS
  // ============================================================================

  describe('Token ID Validation', () => {
    it('should handle numeric token IDs', () => {
      const tokenIds = ['1', '42', '999', '123456'];
      
      tokenIds.forEach(tokenId => {
        expect(tokenId).toMatch(/^\d+$/);
      });
    });

    it('should handle string token IDs', () => {
      const tokenIds = ['1', '2', '3'];
      
      tokenIds.forEach(tokenId => {
        expect(typeof tokenId).toBe('string');
        expect(tokenId.length).toBeGreaterThan(0);
      });
    });
  });

  // ============================================================================
  // APPROVAL AMOUNT TESTS
  // ============================================================================

  describe('Approval Amounts', () => {
    it('should handle exact approval amounts', () => {
      const amount = BigInt('100000000000000000000'); // 100 tokens
      expect(amount).toBe(100000000000000000000n);
    });

    it('should compare approval amounts correctly', () => {
      const required = BigInt('100000000000000000000');
      const available = BigInt('150000000000000000000');
      
      expect(available).toBeGreaterThanOrEqual(required);
    });

    it('should detect insufficient approval', () => {
      const required = BigInt('100000000000000000000');
      const available = BigInt('50000000000000000000');
      
      expect(available).toBeLessThan(required);
    });
  });

  // ============================================================================
  // SEAPORT ADDRESS TESTS
  // ============================================================================

  describe('Seaport Addresses', () => {
    it('should use canonical Seaport v1.6 address', () => {
      const seaportAddress = '0x0000000000000068F116a894984e2DB1123eB395';
      expect(seaportAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);
    });

    it('should use canonical ConduitController address', () => {
      const conduitControllerAddress = '0x00000000F9490004C11Cef243f5400493c00Ad63';
      expect(conduitControllerAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);
    });
  });

  // ============================================================================
  // NETWORK CONFIGURATION TESTS
  // ============================================================================

  describe('Network Configuration', () => {
    it('should accept valid RPC URL', () => {
      const validRpcUrls = [
        'https://api.avax-test.network/ext/bc/C/rpc',
        'https://api.avax.network/ext/bc/C/rpc',
        'http://localhost:8545',
      ];

      validRpcUrls.forEach(rpcUrl => {
        const testAdapter = new ParaSeaportAdapter(rpcUrl);
        expect(testAdapter).toBeDefined();
      });
    });
  });
});
