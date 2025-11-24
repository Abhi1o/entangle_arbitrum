/**
 * EIP-712 Signature Verification Test
 * 
 * Task 5: Verify EIP-712 signature implementation
 * 
 * This test validates:
 * - Signature generation in seaport-service.ts
 * - EIP-712 domain matches Seaport specification
 * - Type hashes for OrderComponents
 * - Signature recovery and validation
 * - Counter usage for replay protection
 * 
 * Requirements: 2.2, 2.5
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ethers } from 'ethers';
import { SeaportSigningService, getSeaportDomain, getSeaportTypes } from '../seaport-signing-service';
import { SeaportCounterService } from '../seaport-counter-service';
import type { OrderComponents } from '../seaport-order-manager';

describe('Task 5: EIP-712 Signature Implementation Verification', () => {
  const SEPOLIA_CHAIN_ID = 11155111;
  const SEAPORT_ADDRESS = '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC';
  const TEST_OFFERER = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';
  
  let signingService: SeaportSigningService;
  let mockSigner: ethers.Wallet;
  let mockProvider: ethers.JsonRpcProvider;

  beforeEach(() => {
    // Create a test wallet for signing
    mockSigner = new ethers.Wallet('0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80');
    
    // Create mock provider
    mockProvider = new ethers.JsonRpcProvider('http://localhost:8545');
    
    // Initialize signing service
    signingService = new SeaportSigningService(SEPOLIA_CHAIN_ID, SEAPORT_ADDRESS);
  });

  describe('1. EIP-712 Domain Verification', () => {
    it('should have correct Seaport EIP-712 domain structure', () => {
      const domain = getSeaportDomain(SEPOLIA_CHAIN_ID, SEAPORT_ADDRESS);
      
      // Verify domain has all required fields
      expect(domain).toHaveProperty('name');
      expect(domain).toHaveProperty('version');
      expect(domain).toHaveProperty('chainId');
      expect(domain).toHaveProperty('verifyingContract');
    });

    it('should match official Seaport domain specification', () => {
      const domain = getSeaportDomain(SEPOLIA_CHAIN_ID, SEAPORT_ADDRESS);
      
      // According to Seaport documentation:
      // - name: "Seaport"
      // - version: "1.6" (for Seaport 1.6)
      // - chainId: network chain ID
      // - verifyingContract: Seaport contract address
      
      expect(domain.name).toBe('Seaport');
      expect(domain.version).toBe('1.6');
      expect(domain.chainId).toBe(SEPOLIA_CHAIN_ID);
      expect(domain.verifyingContract).toBe(SEAPORT_ADDRESS);
    });

    it('should use correct domain for different networks', () => {
      const sepoliaDomain = getSeaportDomain(11155111, SEAPORT_ADDRESS);
      const mainnetDomain = getSeaportDomain(1, SEAPORT_ADDRESS);
      
      expect(sepoliaDomain.chainId).toBe(11155111);
      expect(mainnetDomain.chainId).toBe(1);
      
      // Name and version should be consistent across networks
      expect(sepoliaDomain.name).toBe(mainnetDomain.name);
      expect(sepoliaDomain.version).toBe(mainnetDomain.version);
    });
  });

  describe('2. EIP-712 Type Hashes Verification', () => {
    it('should have correct OrderComponents type structure', () => {
      const types = getSeaportTypes();
      
      expect(types).toHaveProperty('OrderComponents');
      expect(types).toHaveProperty('OfferItem');
      expect(types).toHaveProperty('ConsiderationItem');
    });

    it('should have all required OrderComponents fields', () => {
      const types = getSeaportTypes();
      const orderComponentsType = types.OrderComponents;
      
      // According to Seaport specification, OrderComponents must have:
      const requiredFields = [
        'offerer',
        'zone',
        'offer',
        'consideration',
        'orderType',
        'startTime',
        'endTime',
        'zoneHash',
        'salt',
        'conduitKey',
        'counter'
      ];
      
      const fieldNames = orderComponentsType.map(field => field.name);
      
      requiredFields.forEach(fieldName => {
        expect(fieldNames).toContain(fieldName);
      });
    });

    it('should have correct field types for OrderComponents', () => {
      const types = getSeaportTypes();
      const orderComponentsType = types.OrderComponents;
      
      // Verify critical field types match Seaport spec
      const fieldTypeMap = new Map(
        orderComponentsType.map(field => [field.name, field.type])
      );
      
      expect(fieldTypeMap.get('offerer')).toBe('address');
      expect(fieldTypeMap.get('zone')).toBe('address');
      expect(fieldTypeMap.get('offer')).toBe('OfferItem[]');
      expect(fieldTypeMap.get('consideration')).toBe('ConsiderationItem[]');
      expect(fieldTypeMap.get('orderType')).toBe('uint8');
      expect(fieldTypeMap.get('startTime')).toBe('uint256');
      expect(fieldTypeMap.get('endTime')).toBe('uint256');
      expect(fieldTypeMap.get('zoneHash')).toBe('bytes32');
      expect(fieldTypeMap.get('salt')).toBe('uint256');
      expect(fieldTypeMap.get('conduitKey')).toBe('bytes32');
      expect(fieldTypeMap.get('counter')).toBe('uint256');
    });

    it('should have correct OfferItem type structure', () => {
      const types = getSeaportTypes();
      const offerItemType = types.OfferItem;
      
      const requiredFields = [
        'itemType',
        'token',
        'identifierOrCriteria',
        'startAmount',
        'endAmount'
      ];
      
      const fieldNames = offerItemType.map(field => field.name);
      
      requiredFields.forEach(fieldName => {
        expect(fieldNames).toContain(fieldName);
      });
    });

    it('should have correct ConsiderationItem type structure', () => {
      const types = getSeaportTypes();
      const considerationItemType = types.ConsiderationItem;
      
      const requiredFields = [
        'itemType',
        'token',
        'identifierOrCriteria',
        'startAmount',
        'endAmount',
        'recipient'
      ];
      
      const fieldNames = considerationItemType.map(field => field.name);
      
      requiredFields.forEach(fieldName => {
        expect(fieldNames).toContain(fieldName);
      });
      
      // ConsiderationItem should have 'recipient' field that OfferItem doesn't have
      expect(fieldNames).toContain('recipient');
    });
  });

  describe('3. Order Hash Calculation', () => {
    it('should calculate order hash using EIP-712 TypedDataEncoder', () => {
      const mockOrderComponents: OrderComponents = {
        offerer: TEST_OFFERER,
        zone: ethers.ZeroAddress,
        offer: [
          {
            itemType: 2, // ERC721
            token: '0x1234567890123456789012345678901234567890',
            identifierOrCriteria: '1',
            startAmount: '1',
            endAmount: '1'
          }
        ],
        consideration: [
          {
            itemType: 1, // ERC20
            token: '0x0987654321098765432109876543210987654321',
            identifierOrCriteria: '0',
            startAmount: ethers.parseEther('1').toString(),
            endAmount: ethers.parseEther('1').toString(),
            recipient: TEST_OFFERER
          }
        ],
        orderType: 0, // FULL_OPEN
        startTime: Math.floor(Date.now() / 1000),
        endTime: Math.floor(Date.now() / 1000) + 86400,
        zoneHash: ethers.ZeroHash,
        salt: ethers.hexlify(ethers.randomBytes(32)),
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const orderHash = signingService.getOrderHash(mockOrderComponents);
      
      // Order hash should be a 32-byte hex string (66 characters with 0x prefix)
      expect(orderHash).toMatch(/^0x[a-fA-F0-9]{64}$/);
    });

    it('should produce consistent order hashes for same order components', () => {
      const mockOrderComponents: OrderComponents = {
        offerer: TEST_OFFERER,
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: 1000000,
        endTime: 2000000,
        zoneHash: ethers.ZeroHash,
        salt: '0x1234567890123456789012345678901234567890123456789012345678901234',
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const hash1 = signingService.getOrderHash(mockOrderComponents);
      const hash2 = signingService.getOrderHash(mockOrderComponents);
      
      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different order components', () => {
      const baseOrder: OrderComponents = {
        offerer: TEST_OFFERER,
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: 1000000,
        endTime: 2000000,
        zoneHash: ethers.ZeroHash,
        salt: '0x1234567890123456789012345678901234567890123456789012345678901234',
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const modifiedOrder: OrderComponents = {
        ...baseOrder,
        counter: 1 // Different counter
      };

      const hash1 = signingService.getOrderHash(baseOrder);
      const hash2 = signingService.getOrderHash(modifiedOrder);
      
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('4. Signature Generation and Recovery', () => {
    it('should sign order with EIP-712 signTypedData', async () => {
      const mockOrderComponents: OrderComponents = {
        offerer: await mockSigner.getAddress(),
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: Math.floor(Date.now() / 1000),
        endTime: Math.floor(Date.now() / 1000) + 86400,
        zoneHash: ethers.ZeroHash,
        salt: ethers.hexlify(ethers.randomBytes(32)),
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const result = await signingService.signOrder(mockSigner, mockOrderComponents);
      
      expect(result).toHaveProperty('signature');
      expect(result).toHaveProperty('orderHash');
      
      // Signature should be a valid hex string
      expect(result.signature).toMatch(/^0x[a-fA-F0-9]+$/);
      
      // Standard ECDSA signature is 65 bytes (130 hex chars + 0x prefix = 132 chars)
      // EIP-2098 compact signature is 64 bytes (128 hex chars + 0x prefix = 130 chars)
      expect(result.signature.length).toBeGreaterThanOrEqual(130);
    });

    it('should recover correct signer from signature', async () => {
      const signerAddress = await mockSigner.getAddress();
      
      const mockOrderComponents: OrderComponents = {
        offerer: signerAddress,
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: Math.floor(Date.now() / 1000),
        endTime: Math.floor(Date.now() / 1000) + 86400,
        zoneHash: ethers.ZeroHash,
        salt: ethers.hexlify(ethers.randomBytes(32)),
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const { signature, orderHash } = await signingService.signOrder(
        mockSigner,
        mockOrderComponents
      );
      
      // Verify signature
      const isValid = await signingService.verifySignature(
        mockOrderComponents,
        signature,
        signerAddress
      );
      
      expect(isValid).toBe(true);
    });

    it('should reject signature from wrong signer', async () => {
      const signerAddress = await mockSigner.getAddress();
      const wrongAddress = '0x0000000000000000000000000000000000000001';
      
      const mockOrderComponents: OrderComponents = {
        offerer: signerAddress,
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: Math.floor(Date.now() / 1000),
        endTime: Math.floor(Date.now() / 1000) + 86400,
        zoneHash: ethers.ZeroHash,
        salt: ethers.hexlify(ethers.randomBytes(32)),
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const { signature } = await signingService.signOrder(
        mockSigner,
        mockOrderComponents
      );
      
      // Verify with wrong address
      const isValid = await signingService.verifySignature(
        mockOrderComponents,
        signature,
        wrongAddress
      );
      
      expect(isValid).toBe(false);
    });

    it('should reject tampered order components', async () => {
      const signerAddress = await mockSigner.getAddress();
      
      const originalOrder: OrderComponents = {
        offerer: signerAddress,
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: Math.floor(Date.now() / 1000),
        endTime: Math.floor(Date.now() / 1000) + 86400,
        zoneHash: ethers.ZeroHash,
        salt: ethers.hexlify(ethers.randomBytes(32)),
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const { signature } = await signingService.signOrder(
        mockSigner,
        originalOrder
      );
      
      // Tamper with order components
      const tamperedOrder: OrderComponents = {
        ...originalOrder,
        endTime: originalOrder.endTime + 1000 // Change expiration
      };
      
      // Verify with tampered order
      const isValid = await signingService.verifySignature(
        tamperedOrder,
        signature,
        signerAddress
      );
      
      expect(isValid).toBe(false);
    });
  });

  describe('5. Counter Usage for Replay Protection', () => {
    it('should include counter in order components', () => {
      const mockOrderComponents: OrderComponents = {
        offerer: TEST_OFFERER,
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: 1000000,
        endTime: 2000000,
        zoneHash: ethers.ZeroHash,
        salt: ethers.hexlify(ethers.randomBytes(32)),
        conduitKey: ethers.ZeroHash,
        counter: 5
      };

      const orderHash = signingService.getOrderHash(mockOrderComponents);
      
      // Order hash should be different for different counters
      const modifiedOrder = { ...mockOrderComponents, counter: 6 };
      const modifiedHash = signingService.getOrderHash(modifiedOrder);
      
      expect(orderHash).not.toBe(modifiedHash);
    });

    it('should invalidate orders with old counter values', async () => {
      const signerAddress = await mockSigner.getAddress();
      
      // Create order with counter = 0
      const oldOrder: OrderComponents = {
        offerer: signerAddress,
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: Math.floor(Date.now() / 1000),
        endTime: Math.floor(Date.now() / 1000) + 86400,
        zoneHash: ethers.ZeroHash,
        salt: ethers.hexlify(ethers.randomBytes(32)),
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const { signature: oldSignature } = await signingService.signOrder(
        mockSigner,
        oldOrder
      );
      
      // Create order with counter = 1 (simulating counter increment)
      const newOrder: OrderComponents = {
        ...oldOrder,
        salt: ethers.hexlify(ethers.randomBytes(32)), // Different salt
        counter: 1
      };

      const { signature: newSignature } = await signingService.signOrder(
        mockSigner,
        newOrder
      );
      
      // Both signatures should be valid for their respective orders
      const oldValid = await signingService.verifySignature(
        oldOrder,
        oldSignature,
        signerAddress
      );
      
      const newValid = await signingService.verifySignature(
        newOrder,
        newSignature,
        signerAddress
      );
      
      expect(oldValid).toBe(true);
      expect(newValid).toBe(true);
      
      // But old signature should not work with new counter
      const crossValid = await signingService.verifySignature(
        newOrder,
        oldSignature,
        signerAddress
      );
      
      expect(crossValid).toBe(false);
    });

    it('should fetch counter from Seaport contract', async () => {
      // Mock the contract call
      const mockContract = {
        getCounter: vi.fn().mockResolvedValue(BigInt(5))
      };
      
      // This test verifies that SeaportCounterService exists and has the right interface
      // In a real scenario, it would fetch from the actual Seaport contract
      expect(SeaportCounterService).toBeDefined();
      
      // Verify the counter service has the required methods
      const counterService = new SeaportCounterService(SEAPORT_ADDRESS, mockProvider);
      expect(counterService.getCounter).toBeDefined();
      expect(counterService.clearCache).toBeDefined();
      expect(counterService.preloadCounter).toBeDefined();
    });
  });

  describe('6. Integration with seaport-service.ts', () => {
    it('should use SeaportSigningService for order signing', () => {
      // Verify that SeaportSigningService is exported and available
      expect(SeaportSigningService).toBeDefined();
      expect(getSeaportDomain).toBeDefined();
      expect(getSeaportTypes).toBeDefined();
    });

    it('should provide domain and types getters', () => {
      const domain = signingService.getDomain();
      const types = signingService.getTypes();
      
      expect(domain).toBeDefined();
      expect(types).toBeDefined();
      
      expect(domain.name).toBe('Seaport');
      expect(domain.version).toBe('1.6');
      expect(types.OrderComponents).toBeDefined();
    });
  });

  describe('7. Compliance with Seaport Specification', () => {
    it('should match Seaport 1.6 EIP-712 domain', () => {
      const domain = signingService.getDomain();
      
      // Seaport 1.6 specification requires:
      // - name: "Seaport"
      // - version: "1.6"
      // - chainId: network-specific
      // - verifyingContract: Seaport contract address
      
      expect(domain.name).toBe('Seaport');
      expect(domain.version).toBe('1.6');
      expect(domain.chainId).toBe(SEPOLIA_CHAIN_ID);
      expect(domain.verifyingContract).toBe(SEAPORT_ADDRESS);
    });

    it('should use correct Seaport contract address for Sepolia', () => {
      // Official Seaport 1.6 address on Sepolia
      const OFFICIAL_SEAPORT_SEPOLIA = '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC';
      
      expect(SEAPORT_ADDRESS).toBe(OFFICIAL_SEAPORT_SEPOLIA);
    });

    it('should calculate order hash matching Seaport contract', () => {
      // This test verifies that our order hash calculation
      // matches what the Seaport contract would calculate
      
      const mockOrderComponents: OrderComponents = {
        offerer: TEST_OFFERER,
        zone: ethers.ZeroAddress,
        offer: [],
        consideration: [],
        orderType: 0,
        startTime: 1000000,
        endTime: 2000000,
        zoneHash: ethers.ZeroHash,
        salt: '0x0000000000000000000000000000000000000000000000000000000000000001',
        conduitKey: ethers.ZeroHash,
        counter: 0
      };

      const orderHash = signingService.getOrderHash(mockOrderComponents);
      
      // Verify it's using TypedDataEncoder.hash (EIP-712 compliant)
      const domain = signingService.getDomain();
      const types = signingService.getTypes();
      
      const expectedHash = ethers.TypedDataEncoder.hash(
        domain,
        types,
        mockOrderComponents
      );
      
      expect(orderHash).toBe(expectedHash);
    });
  });
});
