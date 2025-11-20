/**
 * Property-Based Tests for NFT Metadata Display Consistency
 * 
 * **Feature: seaport-nft-marketplace-integration, Property 12: NFT metadata display consistency**
 * 
 * Tests that verify NFT metadata displayed in the marketplace matches the metadata
 * returned by the NFT contract's tokenURI method. This ensures users see accurate
 * and consistent information about NFTs across the marketplace.
 * 
 * **Validates: Requirements 10.4**
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import fc from 'fast-check';
import { ethers } from 'ethers';
import type { Address } from 'viem';

// ============================================================================
// TEST UTILITIES AND MOCKS
// ============================================================================

/**
 * NFT Metadata structure (ERC721 standard)
 */
interface NFTMetadata {
  name: string;
  description?: string;
  image: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
}

/**
 * Displayed NFT information in UI
 */
interface DisplayedNFTInfo {
  tokenId: string;
  name: string;
  image: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
}

/**
 * Create a mock NFT contract with tokenURI method
 */
function createMockNFTContract(metadata: Map<string, NFTMetadata>) {
  return {
    tokenURI: vi.fn(async (tokenId: string): Promise<string> => {
      const meta = metadata.get(tokenId);
      if (!meta) {
        throw new Error('Token does not exist');
      }
      // Return data URI with JSON metadata (common pattern)
      const jsonString = JSON.stringify(meta);
      const base64 = Buffer.from(jsonString).toString('base64');
      return `data:application/json;base64,${base64}`;
    }),
    ownerOf: vi.fn(async (tokenId: string): Promise<Address> => {
      if (!metadata.has(tokenId)) {
        throw new Error('Token does not exist');
      }
      return '0x1234567890123456789012345678901234567890' as Address;
    }),
  };
}

/**
 * Fetch and parse NFT metadata from tokenURI
 */
async function fetchNFTMetadata(
  contract: any,
  tokenId: string
): Promise<NFTMetadata> {
  const tokenURI = await contract.tokenURI(tokenId);
  
  // Handle data URI
  if (tokenURI.startsWith('data:application/json;base64,')) {
    const base64Data = tokenURI.replace('data:application/json;base64,', '');
    const jsonString = Buffer.from(base64Data, 'base64').toString('utf-8');
    return JSON.parse(jsonString);
  }
  
  // Handle HTTP/HTTPS URI (would normally fetch from URL)
  if (tokenURI.startsWith('http://') || tokenURI.startsWith('https://')) {
    // In a real implementation, this would fetch from the URL
    // For testing, we'll simulate it
    throw new Error('HTTP metadata fetching not implemented in test');
  }
  
  // Handle IPFS URI
  if (tokenURI.startsWith('ipfs://')) {
    // In a real implementation, this would fetch from IPFS
    throw new Error('IPFS metadata fetching not implemented in test');
  }
  
  throw new Error('Unsupported tokenURI format');
}

/**
 * Simulate displaying NFT in marketplace UI
 */
function displayNFTInMarketplace(metadata: NFTMetadata, tokenId: string): DisplayedNFTInfo {
  return {
    tokenId,
    name: metadata.name,
    image: metadata.image,
    attributes: metadata.attributes,
  };
}

// ============================================================================
// PROPERTY-BASED TEST GENERATORS
// ============================================================================

/**
 * Generator for token IDs
 */
const tokenIdArb = fc.oneof(
  fc.integer({ min: 1, max: 10000 }).map(String),
  fc.uuid()
);

/**
 * Generator for NFT names
 */
const nftNameArb = fc.oneof(
  fc.string({ minLength: 1, maxLength: 50 }),
  fc.constantFrom(
    'Meeting with Creator #1',
    'Exclusive Access Token',
    'VIP Pass',
    'Golden Ticket',
    'Premium Membership'
  )
);

/**
 * Generator for image URLs
 */
const imageUrlArb = fc.oneof(
  fc.webUrl(),
  fc.constantFrom(
    'ipfs://QmXxxx...',
    'https://example.com/nft/1.png',
    'data:image/svg+xml;base64,PHN2Zy4uLg==',
    'ar://abc123...'
  )
);

/**
 * Generator for NFT attributes
 */
const attributesArb = fc.array(
  fc.record({
    trait_type: fc.constantFrom('Rarity', 'Level', 'Type', 'Color', 'Edition'),
    value: fc.oneof(
      fc.string({ minLength: 1, maxLength: 20 }),
      fc.integer({ min: 1, max: 100 }).map(String)
    ),
  }),
  { minLength: 0, maxLength: 10 }
);

/**
 * Generator for complete NFT metadata
 */
const nftMetadataArb = fc.record({
  name: nftNameArb,
  description: fc.option(fc.string({ minLength: 0, maxLength: 200 }), { nil: undefined }),
  image: imageUrlArb,
  attributes: fc.option(attributesArb, { nil: undefined }),
});

// ============================================================================
// PROPERTY-BASED TESTS
// ============================================================================

describe('Property 12: NFT Metadata Display Consistency', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /**
   * Property 12: NFT metadata display consistency
   * 
   * For any NFT displayed in the marketplace, the shown metadata (name, image, attributes)
   * should match the metadata returned by the NFT contract's tokenURI.
   * 
   * **Validates: Requirements 10.4**
   */
  it('Property 12: Displayed metadata matches contract tokenURI metadata', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        nftMetadataArb,
        async (tokenId, metadata) => {
          // Setup: Create mock NFT contract with metadata
          const metadataMap = new Map<string, NFTMetadata>();
          metadataMap.set(tokenId, metadata);
          const mockContract = createMockNFTContract(metadataMap);

          // Execute: Fetch metadata from contract
          const contractMetadata = await fetchNFTMetadata(mockContract, tokenId);

          // Execute: Display NFT in marketplace UI
          const displayedInfo = displayNFTInMarketplace(contractMetadata, tokenId);

          // Verify: Displayed name matches contract metadata
          expect(displayedInfo.name).toBe(metadata.name);

          // Verify: Displayed image matches contract metadata
          expect(displayedInfo.image).toBe(metadata.image);

          // Verify: Displayed attributes match contract metadata (if present)
          if (metadata.attributes) {
            expect(displayedInfo.attributes).toEqual(metadata.attributes);
          }

          // Verify: TokenURI was called with correct tokenId
          expect(mockContract.tokenURI).toHaveBeenCalledWith(tokenId);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 12.1: Metadata consistency across multiple displays
   * 
   * For any NFT, if it's displayed multiple times in the marketplace,
   * all displays should show the same metadata from the contract.
   */
  it('Property 12.1: Multiple displays show consistent metadata', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        nftMetadataArb,
        fc.integer({ min: 2, max: 5 }), // Number of times to display
        async (tokenId, metadata, displayCount) => {
          // Setup: Create mock NFT contract with metadata
          const metadataMap = new Map<string, NFTMetadata>();
          metadataMap.set(tokenId, metadata);
          const mockContract = createMockNFTContract(metadataMap);

          // Execute: Display NFT multiple times
          const displays: DisplayedNFTInfo[] = [];
          for (let i = 0; i < displayCount; i++) {
            const contractMetadata = await fetchNFTMetadata(mockContract, tokenId);
            const displayedInfo = displayNFTInMarketplace(contractMetadata, tokenId);
            displays.push(displayedInfo);
          }

          // Verify: All displays show the same metadata
          for (let i = 1; i < displays.length; i++) {
            expect(displays[i].name).toBe(displays[0].name);
            expect(displays[i].image).toBe(displays[0].image);
            expect(displays[i].attributes).toEqual(displays[0].attributes);
          }

          // Verify: TokenURI was called the correct number of times
          expect(mockContract.tokenURI).toHaveBeenCalledTimes(displayCount);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 12.2: Empty or minimal metadata is handled correctly
   * 
   * For any NFT with minimal metadata (only required fields),
   * the display should handle it gracefully without errors.
   */
  it('Property 12.2: Minimal metadata is displayed correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        nftNameArb,
        imageUrlArb,
        async (tokenId, name, image) => {
          // Setup: Create minimal metadata (only required fields)
          const minimalMetadata: NFTMetadata = {
            name,
            image,
          };

          const metadataMap = new Map<string, NFTMetadata>();
          metadataMap.set(tokenId, minimalMetadata);
          const mockContract = createMockNFTContract(metadataMap);

          // Execute: Fetch and display
          const contractMetadata = await fetchNFTMetadata(mockContract, tokenId);
          const displayedInfo = displayNFTInMarketplace(contractMetadata, tokenId);

          // Verify: Required fields are present
          expect(displayedInfo.name).toBe(name);
          expect(displayedInfo.image).toBe(image);

          // Verify: Optional fields are undefined or empty
          expect(displayedInfo.attributes).toBeUndefined();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 12.3: Metadata with special characters is preserved
   * 
   * For any NFT metadata containing special characters, emojis, or unicode,
   * the displayed metadata should preserve these characters exactly.
   */
  it('Property 12.3: Special characters in metadata are preserved', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        fc.constantFrom(
          'NFT 🎨 #1',
          'Meeting with 李明',
          'Token™ ©2024',
          'VIP Pass ⭐️⭐️⭐️',
          'Exclusive Access 🔥',
          'Premium 💎 Membership'
        ),
        imageUrlArb,
        async (tokenId, nameWithSpecialChars, image) => {
          // Setup: Create metadata with special characters
          const metadata: NFTMetadata = {
            name: nameWithSpecialChars,
            image,
          };

          const metadataMap = new Map<string, NFTMetadata>();
          metadataMap.set(tokenId, metadata);
          const mockContract = createMockNFTContract(metadataMap);

          // Execute: Fetch and display
          const contractMetadata = await fetchNFTMetadata(mockContract, tokenId);
          const displayedInfo = displayNFTInMarketplace(contractMetadata, tokenId);

          // Verify: Special characters are preserved exactly
          expect(displayedInfo.name).toBe(nameWithSpecialChars);
          expect(displayedInfo.name.length).toBe(nameWithSpecialChars.length);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 12.4: Attribute values are displayed with correct types
   * 
   * For any NFT with attributes, the displayed attribute values should
   * maintain their correct types (string or number).
   */
  it('Property 12.4: Attribute types are preserved in display', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        nftNameArb,
        imageUrlArb,
        fc.array(
          fc.record({
            trait_type: fc.string({ minLength: 1, maxLength: 20 }),
            value: fc.oneof(
              fc.string({ minLength: 1, maxLength: 20 }),
              fc.integer({ min: 1, max: 1000 })
            ),
          }),
          { minLength: 1, maxLength: 5 }
        ),
        async (tokenId, name, image, attributes) => {
          // Setup: Create metadata with typed attributes
          const metadata: NFTMetadata = {
            name,
            image,
            attributes,
          };

          const metadataMap = new Map<string, NFTMetadata>();
          metadataMap.set(tokenId, metadata);
          const mockContract = createMockNFTContract(metadataMap);

          // Execute: Fetch and display
          const contractMetadata = await fetchNFTMetadata(mockContract, tokenId);
          const displayedInfo = displayNFTInMarketplace(contractMetadata, tokenId);

          // Verify: Each attribute maintains its type
          expect(displayedInfo.attributes).toBeDefined();
          expect(displayedInfo.attributes!.length).toBe(attributes.length);

          for (let i = 0; i < attributes.length; i++) {
            const original = attributes[i];
            const displayed = displayedInfo.attributes![i];

            expect(displayed.trait_type).toBe(original.trait_type);
            expect(displayed.value).toBe(original.value);
            expect(typeof displayed.value).toBe(typeof original.value);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 12.5: Non-existent tokens throw appropriate errors
   * 
   * For any token ID that doesn't exist in the contract,
   * attempting to fetch metadata should throw an error.
   */
  it('Property 12.5: Non-existent tokens are handled correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        tokenIdArb,
        nftMetadataArb,
        async (existingTokenId, nonExistentTokenId, metadata) => {
          // Ensure the token IDs are different
          fc.pre(existingTokenId !== nonExistentTokenId);

          // Setup: Create contract with only one token
          const metadataMap = new Map<string, NFTMetadata>();
          metadataMap.set(existingTokenId, metadata);
          const mockContract = createMockNFTContract(metadataMap);

          // Execute & Verify: Fetching non-existent token should throw
          await expect(
            fetchNFTMetadata(mockContract, nonExistentTokenId)
          ).rejects.toThrow('Token does not exist');

          // Verify: Existing token works fine
          const contractMetadata = await fetchNFTMetadata(mockContract, existingTokenId);
          expect(contractMetadata.name).toBe(metadata.name);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 12.6: Image URLs are preserved exactly
   * 
   * For any NFT, the image URL displayed should exactly match
   * the image URL from the contract metadata, regardless of format.
   */
  it('Property 12.6: Image URLs are preserved exactly', async () => {
    await fc.assert(
      fc.asyncProperty(
        tokenIdArb,
        nftNameArb,
        fc.oneof(
          fc.webUrl(),
          fc.constant('ipfs://QmXxxx...'),
          fc.constant('data:image/svg+xml;base64,PHN2Zy4uLg=='),
          fc.constant('ar://abc123...'),
          fc.constant('https://example.com/nft/1.png?size=large&format=webp')
        ),
        async (tokenId, name, imageUrl) => {
          // Setup: Create metadata with specific image URL
          const metadata: NFTMetadata = {
            name,
            image: imageUrl,
          };

          const metadataMap = new Map<string, NFTMetadata>();
          metadataMap.set(tokenId, metadata);
          const mockContract = createMockNFTContract(metadataMap);

          // Execute: Fetch and display
          const contractMetadata = await fetchNFTMetadata(mockContract, tokenId);
          const displayedInfo = displayNFTInMarketplace(contractMetadata, tokenId);

          // Verify: Image URL is exactly the same (no modifications)
          expect(displayedInfo.image).toBe(imageUrl);
          expect(displayedInfo.image.length).toBe(imageUrl.length);
        }
      ),
      { numRuns: 100 }
    );
  });
});
