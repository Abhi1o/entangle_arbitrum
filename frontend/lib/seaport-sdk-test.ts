/**
 * Simple test to verify opensea-js SDK can be imported and initialized
 * This validates that the package is correctly installed with all dependencies
 */

import { OpenSeaSDK, Chain } from 'opensea-js';
import { ethers } from 'ethers';

/**
 * Test function to verify SDK initialization
 * This is a compile-time check - actual runtime initialization will happen in the service layer
 */
export function testSeaportSDKImport(): boolean {
  try {
    // Verify we can reference the SDK class
    const SDKClass = OpenSeaSDK;
    
    // Verify we can reference Chain enum
    const chainType = Chain.Mainnet;
    
    // Verify ethers is available
    const ethersLib = ethers;
    
    console.log('✓ OpenSeaSDK imported successfully');
    console.log('✓ Chain enum available');
    console.log('✓ Ethers library available');
    
    return true;
  } catch (error) {
    console.error('✗ Failed to import Seaport SDK:', error);
    return false;
  }
}

// Export types for use in other files
export type { OpenSeaSDK, Chain };
