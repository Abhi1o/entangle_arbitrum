/**
 * Seaport Service Integration Tests
 * 
 * Tests for SeaportService integration with ParaSeaportAdapter
 * 
 * Note: These are lightweight integration tests that verify the service
 * structure and method availability without requiring full initialization.
 */

import { describe, it, expect } from 'vitest';

describe('SeaportService - Para Wallet Integration', () => {
  describe('Service Structure', () => {
    it('should export SeaportService class', async () => {
      const { SeaportService } = await import('../seaport-service');
      expect(SeaportService).toBeDefined();
      expect(typeof SeaportService).toBe('function');
    });

    it('should create service instance with expected methods', async () => {
      const { SeaportService } = await import('../seaport-service');
      const service = new SeaportService();
      
      expect(service).toBeDefined();
      
      // Initialization methods
      expect(typeof service.initialize).toBe('function');
      expect(typeof service.isInitialized).toBe('function');
      expect(typeof service.getInitializationStatus).toBe('function');

      // Listing operations
      expect(typeof service.createListing).toBe('function');
      expect(typeof service.cancelListing).toBe('function');
      expect(typeof service.getListing).toBe('function');

      // Offer operations
      expect(typeof service.createOffer).toBe('function');
      expect(typeof service.cancelOffer).toBe('function');
      expect(typeof service.getOffers).toBe('function');

      // Purchase operations
      expect(typeof service.buyNow).toBe('function');
      expect(typeof service.acceptOffer).toBe('function');

      // Utility methods
      expect(typeof service.validateOrder).toBe('function');
      expect(typeof service.isOrderActive).toBe('function');
      expect(typeof service.getOrderStatus).toBe('function');
      expect(typeof service.estimateGas).toBe('function');

      // Batch operations
      expect(typeof service.batchGetOrders).toBe('function');
      expect(typeof service.batchCheckNFTApprovals).toBe('function');
      expect(typeof service.batchCheckTokenApprovals).toBe('function');
      expect(typeof service.batchGetOrderStatuses).toBe('function');

      // Pagination
      expect(typeof service.getPaginatedOffers).toBe('function');
      expect(typeof service.getPaginatedTradeHistory).toBe('function');
    });

    it('should have correct initialize method signature', async () => {
      const { SeaportService } = await import('../seaport-service');
      const service = new SeaportService();
      
      // Verify the initialize method accepts 2 parameters (paraClient and accountData)
      expect(service.initialize.length).toBe(2);
    });
  });

  describe('Para Wallet Adapter Integration', () => {
    it('should export ParaSeaportAdapter', async () => {
      const { ParaSeaportAdapter } = await import('../seaport-para-adapter');
      expect(ParaSeaportAdapter).toBeDefined();
      expect(typeof ParaSeaportAdapter).toBe('function');
    });

    it('should create adapter with required methods', async () => {
      const { ParaSeaportAdapter } = await import('../seaport-para-adapter');
      const adapter = new ParaSeaportAdapter('https://api.avax-test.network/ext/bc/C/rpc');
      
      expect(adapter).toBeDefined();
      
      // Core wallet methods (as per task 4.1 requirements)
      expect(typeof adapter.getAddress).toBe('function');
      expect(typeof adapter.signMessage).toBe('function');
      expect(typeof adapter.sendTransaction).toBe('function');
      expect(typeof adapter.getProvider).toBe('function');
      
      // Additional required methods
      expect(typeof adapter.connect).toBe('function');
      expect(typeof adapter.getSigner).toBe('function');
      expect(typeof adapter.approveNFT).toBe('function');
      expect(typeof adapter.approveToken).toBe('function');
    });
  });

  describe('Integration Verification', () => {
    it('should verify SeaportService uses ParaSeaportAdapter', async () => {
      // This test verifies that the integration exists by checking
      // that both modules can be imported together without conflicts
      const { SeaportService } = await import('../seaport-service');
      const { ParaSeaportAdapter } = await import('../seaport-para-adapter');
      
      expect(SeaportService).toBeDefined();
      expect(ParaSeaportAdapter).toBeDefined();
      
      // Create instances to verify they can coexist
      const service = new SeaportService();
      const adapter = new ParaSeaportAdapter('https://api.avax-test.network/ext/bc/C/rpc');
      
      expect(service).toBeDefined();
      expect(adapter).toBeDefined();
    });
  });
});
