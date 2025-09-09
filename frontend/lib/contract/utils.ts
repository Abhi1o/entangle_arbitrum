import { parseEther, formatEther } from 'viem';
import type { CreateAuctionParams } from './types';

/**
 * Utility functions for contract operations
 */

/**
 * Generate dynamic test parameters for auction creation
 */
export function generateTestAuctionParams(host: string): CreateAuctionParams {
  const now = Math.floor(Date.now() / 1000);
  const tomorrow = now + 86400; // 24 hours from now
  const eventStart = tomorrow + 3600; // 1 hour after tomorrow
  const eventEnd = eventStart + 3600; // 1 hour duration
  
  return {
    host: host as `0x${string}`,
    twitterId: `test_twitter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    duration: BigInt(1000), // 1000 blocks (~3.3 hours on Avalanche)
    reservePrice: '0.01', // 0.01 AVAX reserve price
    metadataIPFS: `QmTestHash${Date.now()}${Math.random().toString(36).substr(2, 5)}`,
    meetingDuration: BigInt(60), // 60 minutes
    sellerName: `Test Seller ${Date.now()}`,
    eventName: `Test Event ${new Date().toISOString().split('T')[0]}`,
    eventDate: tomorrow,
    eventStartTime: eventStart,
    eventEndTime: eventEnd,
    profilePicture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Date.now()}`
  };
}

/**
 * Format auction parameters for logging
 */
export function formatAuctionParams(params: CreateAuctionParams): string {
  return `
📋 AUCTION PARAMETERS:
  - Host: ${params.host}
  - Twitter ID: ${params.twitterId}
  - Duration: ${params.duration.toString()} blocks
  - Reserve Price: ${params.reservePrice} AVAX
  - Metadata IPFS: ${params.metadataIPFS}
  - Meeting Duration: ${params.meetingDuration.toString()} minutes
  - Seller Name: ${params.sellerName}
  - Event Name: ${params.eventName}
  - Event Date: ${params.eventDate ? new Date(params.eventDate * 1000).toISOString() : 'Not set'}
  - Event Start: ${params.eventStartTime ? new Date(params.eventStartTime * 1000).toISOString() : 'Not set'}
  - Event End: ${params.eventEndTime ? new Date(params.eventEndTime * 1000).toISOString() : 'Not set'}
  - Profile Picture: ${params.profilePicture}
  `;
}

/**
 * Validate auction parameters
 */
export function validateAuctionParams(params: CreateAuctionParams): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!params.host || params.host.length !== 42) {
    errors.push('Invalid host address');
  }

  if (!params.twitterId || params.twitterId.length < 3) {
    errors.push('Twitter ID must be at least 3 characters');
  }

  if (params.duration <= 0) {
    errors.push('Duration must be greater than 0');
  }

  if (!params.reservePrice || parseFloat(params.reservePrice) <= 0) {
    errors.push('Reserve price must be greater than 0');
  }

  if (!params.metadataIPFS || params.metadataIPFS.length < 10) {
    errors.push('Invalid metadata IPFS hash');
  }

  if (params.meetingDuration <= 0) {
    errors.push('Meeting duration must be greater than 0');
  }

  if (!params.sellerName || params.sellerName.length < 2) {
    errors.push('Seller name must be at least 2 characters');
  }

  if (!params.eventName || params.eventName.length < 2) {
    errors.push('Event name must be at least 2 characters');
  }

  if (params.eventDate && params.eventDate <= 0) {
    errors.push('Invalid event date');
  }

  if (params.eventStartTime && params.eventDate && params.eventStartTime <= params.eventDate) {
    errors.push('Event start time must be after event date');
  }

  if (params.eventEndTime && params.eventStartTime && params.eventEndTime <= params.eventStartTime) {
    errors.push('Event end time must be after start time');
  }

  if (!params.profilePicture || !isValidUrl(params.profilePicture)) {
    errors.push('Invalid profile picture URL');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Check if URL is valid
 */
function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Format transaction receipt for display
 */
export function formatTransactionReceipt(receipt: any): string {
  return `
✅ Transaction Receipt:
  - Hash: ${receipt.transactionHash}
  - Status: ${receipt.status}
  - Block: ${receipt.blockNumber}
  - Gas Used: ${receipt.gasUsed}
  - From: ${receipt.from}
  - To: ${receipt.to}
  `;
}

/**
 * Calculate gas cost in AVAX
 */
export function calculateGasCost(gasUsed: bigint, gasPrice: bigint): string {
  const cost = gasUsed * gasPrice;
  return formatEther(cost);
}

/**
 * Generate random test data
 */
export function generateRandomTestData() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 9);
  
  return {
    twitterId: `test_${timestamp}_${random}`,
    sellerName: `Test Seller ${timestamp}`,
    eventName: `Test Event ${new Date().toISOString().split('T')[0]}`,
    metadataIPFS: `QmTestHash${timestamp}${random}`,
    profilePicture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${timestamp}`
  };
}

/**
 * Format error message for user display
 */
export function formatErrorMessage(error: Error): string {
  if (error.message?.includes('timeout')) {
    return 'Transaction timed out. Please try again.';
  }
  if (error.message?.includes('rejected')) {
    return 'Transaction was rejected. Please try again.';
  }
  if (error.message?.includes('insufficient funds')) {
    return 'Insufficient funds for transaction.';
  }
  if (error.message?.includes('gas')) {
    return 'Transaction failed due to gas estimation issues.';
  }
  if (error.message?.includes('network')) {
    return 'Network connection error. Please check your internet connection.';
  }
  if (error.message?.includes('wallet')) {
    return 'Wallet connection error. Please reconnect your wallet.';
  }
  return error.message || 'An unexpected error occurred. Please try again.';
}

/**
 * Log transaction details for debugging
 */
export function logTransactionDetails(operation: string, details: any) {
  console.log(`🔍 ${operation} Details:`, {
    timestamp: new Date().toISOString(),
    operation,
    ...details
  });
}
