/**
 * Para Wallet Adapter Tests
 * 
 * Tests for ParaSeaportAdapter integration with Para wallet
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ParaSeaportAdapter } from '../seaport-para-adapter';
import { ethers } from 'ethers';

describe('ParaSeaportAdapter', () => {
  let adapter: ParaSeaportAdapter;
  const mockRpcUrl = 'https://api.avax-test.network/ext/bc/C/rpc';

  beforeEach(() => {
    adapter = new ParaSeaportAdapter(mockRpcUrl);
  });

  describe('Initialization', () => {
    it('should create adapter instance', () => {
      expect(adapter).toBeDefined();
      expect(adapter.isConnected()).toBe(false);
    });

    it('should have getProvider method', () => {
      const provider = adapter.getProvider();
      expect(provider).toBeDefined();
      expect(provider).toBeInstanceOf(ethers.JsonRpcProvider);
    });
  });

  describe('Connection State', () => {
    it('should throw error when getting address before connection', () => {
      expect(() => adapter.getAddress()).toThrow('Wallet not connected');
    });

    it('should throw error when getting signer before connection', () => {
      expect(() => adapter.getSigner()).toThrow('Wallet not connected');
    });

    it('should throw error when signing message before connection', async () => {
      await expect(adapter.signMessage('test')).rejects.toThrow('Wallet not connected');
    });

    it('should throw error when sending transaction before connection', async () => {
      await expect(adapter.sendTransaction({})).rejects.toThrow('Wallet not connected');
    });
  });

  describe('Method Availability', () => {
    it('should have all required methods', () => {
      // Core wallet methods
      expect(typeof adapter.connect).toBe('function');
      expect(typeof adapter.disconnect).toBe('function');
      expect(typeof adapter.isConnected).toBe('function');
      expect(typeof adapter.getAddress).toBe('function');
      expect(typeof adapter.getSigner).toBe('function');
      expect(typeof adapter.getProvider).toBe('function');

      // Transaction signing methods
      expect(typeof adapter.signMessage).toBe('function');
      expect(typeof adapter.sendTransaction).toBe('function');
      expect(typeof adapter.signTransaction).toBe('function');
      expect(typeof adapter.signOrder).toBe('function');

      // NFT methods
      expect(typeof adapter.approveNFT).toBe('function');
      expect(typeof adapter.checkNFTApproval).toBe('function');
      expect(typeof adapter.getNFTBalance).toBe('function');
      expect(typeof adapter.ownsNFT).toBe('function');

      // Token methods
      expect(typeof adapter.approveToken).toBe('function');
      expect(typeof adapter.checkTokenApproval).toBe('function');
      expect(typeof adapter.getTokenBalance).toBe('function');
      expect(typeof adapter.getTokenDecimals).toBe('function');
    });
  });
});
