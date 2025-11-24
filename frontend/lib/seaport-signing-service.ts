/**
 * Seaport Signing Service
 *
 * Handles proper EIP-712 signing for Seaport orders.
 * Implements official Seaport EIP-712 domain and types.
 */

import { ethers } from 'ethers';
import type { OrderComponents } from './seaport-order-manager';
import { logInfo, logError } from './error-logger';

// ============================================================================
// EIP-712 TYPES
// ============================================================================

export interface TypedDataDomain {
  name: string;
  version: string;
  chainId: number;
  verifyingContract: string;
}

export interface TypedDataField {
  name: string;
  type: string;
}

// ============================================================================
// SEAPORT EIP-712 CONFIGURATION
// ============================================================================

/**
 * Get Seaport EIP-712 domain
 *
 * @param chainId - Network chain ID
 * @param seaportAddress - Seaport contract address
 * @returns EIP-712 domain
 */
export function getSeaportDomain(chainId: number, seaportAddress: string): TypedDataDomain {
  return {
    name: 'Seaport',
    version: '1.6',
    chainId,
    verifyingContract: seaportAddress
  };
}

/**
 * Get Seaport EIP-712 types
 *
 * @returns Record of type names to field arrays
 */
export function getSeaportTypes(): Record<string, TypedDataField[]> {
  return {
    OrderComponents: [
      { name: 'offerer', type: 'address' },
      { name: 'zone', type: 'address' },
      { name: 'offer', type: 'OfferItem[]' },
      { name: 'consideration', type: 'ConsiderationItem[]' },
      { name: 'orderType', type: 'uint8' },
      { name: 'startTime', type: 'uint256' },
      { name: 'endTime', type: 'uint256' },
      { name: 'zoneHash', type: 'bytes32' },
      { name: 'salt', type: 'uint256' },
      { name: 'conduitKey', type: 'bytes32' },
      { name: 'counter', type: 'uint256' }
    ],
    OfferItem: [
      { name: 'itemType', type: 'uint8' },
      { name: 'token', type: 'address' },
      { name: 'identifierOrCriteria', type: 'uint256' },
      { name: 'startAmount', type: 'uint256' },
      { name: 'endAmount', type: 'uint256' }
    ],
    ConsiderationItem: [
      { name: 'itemType', type: 'uint8' },
      { name: 'token', type: 'address' },
      { name: 'identifierOrCriteria', type: 'uint256' },
      { name: 'startAmount', type: 'uint256' },
      { name: 'endAmount', type: 'uint256' },
      { name: 'recipient', type: 'address' }
    ]
  };
}

// ============================================================================
// SEAPORT SIGNING SERVICE
// ============================================================================

export class SeaportSigningService {
  private domain: TypedDataDomain;
  private types: Record<string, TypedDataField[]>;

  constructor(chainId: number, seaportAddress: string) {
    this.domain = getSeaportDomain(chainId, seaportAddress);
    this.types = getSeaportTypes();

    logInfo('SeaportSigningService initialized', 'SeaportSigningService', {
      chainId,
      seaportAddress,
    });
  }

  /**
   * Calculate EIP-712 order hash
   *
   * @param orderComponents - Seaport order components
   * @returns Order hash (bytes32)
   */
  getOrderHash(orderComponents: OrderComponents): string {
    try {
      const orderHash = ethers.TypedDataEncoder.hash(
        this.domain,
        this.types,
        orderComponents
      );

      logInfo('Order hash calculated', 'SeaportSigningService', {
        orderHash,
        offerer: orderComponents.offerer,
      });

      return orderHash;
    } catch (error: any) {
      logError('Failed to calculate order hash', 'SeaportSigningService', { error });
      throw new Error(`Order hash calculation failed: ${error.message}`);
    }
  }

  /**
   * Sign order with EIP-712
   *
   * @param signer - Ethers signer (Para wallet)
   * @param orderComponents - Seaport order components
   * @returns Signature and order hash
   */
  async signOrder(
    signer: ethers.Signer,
    orderComponents: OrderComponents
  ): Promise<{ signature: string; orderHash: string }> {
    try {
      logInfo('Signing order with EIP-712', 'SeaportSigningService', {
        offerer: orderComponents.offerer,
        orderType: orderComponents.orderType,
      });

      // Calculate order hash first
      const orderHash = this.getOrderHash(orderComponents);

      // Sign with EIP-712
      const signature = await signer.signTypedData(
        this.domain,
        this.types,
        orderComponents
      );

      logInfo('Order signed successfully', 'SeaportSigningService', {
        orderHash,
        signatureLength: signature.length,
      });

      return {
        signature,
        orderHash,
      };
    } catch (error: any) {
      logError('Failed to sign order', 'SeaportSigningService', { error });

      // Handle common signing errors
      if (error.code === 'ACTION_REJECTED' || error.code === 4001) {
        throw new Error('Signature rejected by user');
      }

      throw new Error(`Order signing failed: ${error.message}`);
    }
  }

  /**
   * Verify order signature
   *
   * @param orderComponents - Seaport order components
   * @param signature - EIP-712 signature
   * @param expectedSigner - Expected signer address
   * @returns true if signature is valid
   */
  async verifySignature(
    orderComponents: OrderComponents,
    signature: string,
    expectedSigner: string
  ): Promise<boolean> {
    try {
      const orderHash = this.getOrderHash(orderComponents);

      const recoveredAddress = ethers.verifyTypedData(
        this.domain,
        this.types,
        orderComponents,
        signature
      );

      const isValid = recoveredAddress.toLowerCase() === expectedSigner.toLowerCase();

      logInfo('Signature verified', 'SeaportSigningService', {
        orderHash,
        expectedSigner,
        recoveredAddress,
        isValid,
      });

      return isValid;
    } catch (error: any) {
      logError('Failed to verify signature', 'SeaportSigningService', { error });
      return false;
    }
  }

  /**
   * Get EIP-712 domain
   *
   * @returns Current domain configuration
   */
  getDomain(): TypedDataDomain {
    return this.domain;
  }

  /**
   * Get EIP-712 types
   *
   * @returns Current type configuration
   */
  getTypes(): Record<string, TypedDataField[]> {
    return this.types;
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default SeaportSigningService;
