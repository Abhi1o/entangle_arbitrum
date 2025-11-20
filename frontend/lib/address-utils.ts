/**
 * Address Utility Functions
 * 
 * Centralized utilities for handling Ethereum addresses consistently
 * across the application.
 */

export type Address = `0x${string}`;

/**
 * Normalize an Ethereum address to lowercase
 * 
 * @param address - Ethereum address in any case format
 * @returns Lowercase address
 * @throws Error if address format is invalid
 */
export function normalizeAddress(address: string): string {
  if (!isValidAddress(address)) {
    throw new Error(`Invalid Ethereum address format: ${address}`);
  }
  return address.toLowerCase();
}

/**
 * Check if a string is a valid Ethereum address
 * 
 * @param address - String to validate
 * @returns true if valid Ethereum address format
 */
export function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Compare two Ethereum addresses (case-insensitive)
 * 
 * @param address1 - First address
 * @param address2 - Second address
 * @returns true if addresses are equal
 */
export function addressesEqual(address1: string, address2: string): boolean {
  return normalizeAddress(address1) === normalizeAddress(address2);
}

/**
 * Format address for display (truncated with ellipsis)
 * 
 * @param address - Ethereum address
 * @param startChars - Number of characters to show at start (default: 6)
 * @param endChars - Number of characters to show at end (default: 4)
 * @returns Formatted address like "0x1234...5678"
 */
export function formatAddressForDisplay(
  address: string,
  startChars: number = 6,
  endChars: number = 4
): string {
  if (!isValidAddress(address)) {
    return address;
  }
  
  if (address.length <= startChars + endChars) {
    return address;
  }
  
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}

/**
 * Get checksummed address (EIP-55)
 * 
 * Note: This requires ethers.js to be available
 * 
 * @param address - Ethereum address
 * @returns Checksummed address
 */
export function getChecksumAddress(address: string): string {
  // This would require ethers.js
  // For now, just return normalized
  return normalizeAddress(address);
}
