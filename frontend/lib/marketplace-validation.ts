/**
 * Marketplace Validation Utilities
 * 
 * Comprehensive validation functions for marketplace operations
 * Requirements: 3.2, 4.2, 13.1, 13.2
 */

import type { Address } from 'viem';

// ============================================================================
// VALIDATION RESULT TYPE
// ============================================================================

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

export const VALIDATION_CONSTANTS = {
  MIN_PRICE: 0.01,
  MAX_PRICE: 1000000,
  MIN_OFFER: 0.01,
  MAX_OFFER: 1000000,
  PRICE_DECIMALS: 18,
  MAX_DECIMALS_DISPLAY: 6,
} as const;

// ============================================================================
// PRICE VALIDATION
// ============================================================================

/**
 * Validate listing price
 * Requirements: 3.2
 */
export function validateListingPrice(
  price: string,
  tokenSymbol: string = 'tokens'
): ValidationResult {
  // Check if empty
  if (!price || price.trim() === '') {
    return {
      isValid: false,
      error: 'Price is required'
    };
  }

  // Check if valid number
  const numValue = parseFloat(price);
  if (isNaN(numValue)) {
    return {
      isValid: false,
      error: 'Price must be a valid number'
    };
  }

  // Check if positive
  if (numValue <= 0) {
    return {
      isValid: false,
      error: 'Price must be greater than 0'
    };
  }

  // Check minimum price
  if (numValue < VALIDATION_CONSTANTS.MIN_PRICE) {
    return {
      isValid: false,
      error: `Price must be at least ${VALIDATION_CONSTANTS.MIN_PRICE} ${tokenSymbol}`
    };
  }

  // Check maximum price (reasonable range)
  if (numValue > VALIDATION_CONSTANTS.MAX_PRICE) {
    return {
      isValid: false,
      error: `Price seems unreasonably high (max: ${VALIDATION_CONSTANTS.MAX_PRICE.toLocaleString()} ${tokenSymbol})`
    };
  }

  // Check for too many decimal places
  const decimalPlaces = (price.split('.')[1] || '').length;
  if (decimalPlaces > VALIDATION_CONSTANTS.MAX_DECIMALS_DISPLAY) {
    return {
      isValid: false,
      error: `Price can have at most ${VALIDATION_CONSTANTS.MAX_DECIMALS_DISPLAY} decimal places`
    };
  }

  return { isValid: true };
}

/**
 * Validate offer amount
 * Requirements: 4.2, 13.1, 13.2
 */
export function validateOfferAmount(
  amount: string,
  userBalance: string,
  tokenSymbol: string = 'tokens'
): ValidationResult {
  // Check if empty
  if (!amount || amount.trim() === '') {
    return {
      isValid: false,
      error: 'Offer amount is required'
    };
  }

  // Check if valid number
  const numValue = parseFloat(amount);
  if (isNaN(numValue)) {
    return {
      isValid: false,
      error: 'Amount must be a valid number'
    };
  }

  // Check if positive
  if (numValue <= 0) {
    return {
      isValid: false,
      error: 'Amount must be greater than 0'
    };
  }

  // Check minimum offer
  if (numValue < VALIDATION_CONSTANTS.MIN_OFFER) {
    return {
      isValid: false,
      error: `Offer must be at least ${VALIDATION_CONSTANTS.MIN_OFFER} ${tokenSymbol}`
    };
  }

  // Check maximum offer (reasonable range)
  if (numValue > VALIDATION_CONSTANTS.MAX_OFFER) {
    return {
      isValid: false,
      error: `Offer seems unreasonably high (max: ${VALIDATION_CONSTANTS.MAX_OFFER.toLocaleString()} ${tokenSymbol})`
    };
  }

  // Check balance
  const balance = parseFloat(userBalance);
  if (isNaN(balance) || numValue > balance) {
    return {
      isValid: false,
      error: `Insufficient balance. You have ${balance.toFixed(2)} ${tokenSymbol}`
    };
  }

  // Check for too many decimal places
  const decimalPlaces = (amount.split('.')[1] || '').length;
  if (decimalPlaces > VALIDATION_CONSTANTS.MAX_DECIMALS_DISPLAY) {
    return {
      isValid: false,
      error: `Amount can have at most ${VALIDATION_CONSTANTS.MAX_DECIMALS_DISPLAY} decimal places`
    };
  }

  return { isValid: true };
}

// ============================================================================
// TRADING WINDOW VALIDATION
// ============================================================================

/**
 * Validate trading window is active
 * Requirements: 1.3, 9.4, 9.5
 */
export function validateTradingWindow(
  expiresAt: number,
  currentTime: number = Date.now()
): ValidationResult {
  const expiresAtMs = expiresAt * 1000; // Convert to milliseconds
  
  if (currentTime >= expiresAtMs) {
    return {
      isValid: false,
      error: 'Trading window has expired. No more trades can be made for this NFT.'
    };
  }

  // Warn if less than 1 hour remaining
  const timeRemaining = expiresAtMs - currentTime;
  const oneHour = 60 * 60 * 1000;
  
  if (timeRemaining < oneHour) {
    const minutesRemaining = Math.floor(timeRemaining / (60 * 1000));
    return {
      isValid: true,
      error: `Warning: Trading window closes in ${minutesRemaining} minutes`
    };
  }

  return { isValid: true };
}

// ============================================================================
// NFT OWNERSHIP VALIDATION
// ============================================================================

/**
 * Validate NFT ownership for listing
 * Requirements: 3.2
 */
export function validateNFTOwnership(
  userAddress: Address | undefined,
  nftOwnerAddress: Address | undefined
): ValidationResult {
  if (!userAddress) {
    return {
      isValid: false,
      error: 'Please connect your wallet to list this NFT'
    };
  }

  if (!nftOwnerAddress) {
    return {
      isValid: false,
      error: 'Unable to verify NFT ownership'
    };
  }

  if (userAddress.toLowerCase() !== nftOwnerAddress.toLowerCase()) {
    return {
      isValid: false,
      error: 'You do not own this NFT'
    };
  }

  return { isValid: true };
}

// ============================================================================
// BALANCE VALIDATION
// ============================================================================

/**
 * Check if user has sufficient balance
 * Requirements: 13.1, 13.2
 */
export function validateSufficientBalance(
  requiredAmount: string,
  userBalance: string,
  tokenSymbol: string = 'tokens'
): ValidationResult {
  const required = parseFloat(requiredAmount);
  const balance = parseFloat(userBalance);

  if (isNaN(required) || isNaN(balance)) {
    return {
      isValid: false,
      error: 'Invalid amount or balance'
    };
  }

  if (balance < required) {
    const shortfall = required - balance;
    return {
      isValid: false,
      error: `Insufficient balance. You need ${shortfall.toFixed(2)} more ${tokenSymbol}`
    };
  }

  return { isValid: true };
}

// ============================================================================
// ADDRESS VALIDATION
// ============================================================================

/**
 * Validate Ethereum address format
 */
export function validateAddress(address: string): ValidationResult {
  if (!address) {
    return {
      isValid: false,
      error: 'Address is required'
    };
  }

  // Check if valid Ethereum address format
  const addressRegex = /^0x[a-fA-F0-9]{40}$/;
  if (!addressRegex.test(address)) {
    return {
      isValid: false,
      error: 'Invalid Ethereum address format'
    };
  }

  return { isValid: true };
}

// ============================================================================
// COMBINED VALIDATION
// ============================================================================

/**
 * Validate all requirements for creating a listing
 * Requirements: 3.2
 */
export function validateCreateListing(params: {
  price: string;
  userAddress: Address | undefined;
  nftOwnerAddress: Address | undefined;
  tradingWindowExpiresAt: number;
  tokenSymbol: string;
}): ValidationResult {
  // Validate ownership
  const ownershipResult = validateNFTOwnership(params.userAddress, params.nftOwnerAddress);
  if (!ownershipResult.isValid) {
    return ownershipResult;
  }

  // Validate trading window
  const windowResult = validateTradingWindow(params.tradingWindowExpiresAt);
  if (!windowResult.isValid) {
    return windowResult;
  }

  // Validate price
  const priceResult = validateListingPrice(params.price, params.tokenSymbol);
  if (!priceResult.isValid) {
    return priceResult;
  }

  return { isValid: true };
}

/**
 * Validate all requirements for making an offer
 * Requirements: 4.2, 13.1, 13.2
 */
export function validateMakeOffer(params: {
  amount: string;
  userBalance: string;
  tradingWindowExpiresAt: number;
  tokenSymbol: string;
}): ValidationResult {
  // Validate trading window
  const windowResult = validateTradingWindow(params.tradingWindowExpiresAt);
  if (!windowResult.isValid) {
    return windowResult;
  }

  // Validate offer amount and balance
  const amountResult = validateOfferAmount(
    params.amount,
    params.userBalance,
    params.tokenSymbol
  );
  if (!amountResult.isValid) {
    return amountResult;
  }

  return { isValid: true };
}

/**
 * Validate all requirements for buying now
 * Requirements: 6.1, 13.1, 13.2
 */
export function validateBuyNow(params: {
  listingPrice: string;
  userBalance: string;
  tradingWindowExpiresAt: number;
  tokenSymbol: string;
}): ValidationResult {
  // Validate trading window
  const windowResult = validateTradingWindow(params.tradingWindowExpiresAt);
  if (!windowResult.isValid) {
    return windowResult;
  }

  // Validate balance
  const balanceResult = validateSufficientBalance(
    params.listingPrice,
    params.userBalance,
    params.tokenSymbol
  );
  if (!balanceResult.isValid) {
    return balanceResult;
  }

  return { isValid: true };
}

// ============================================================================
// REAL-TIME VALIDATION HELPERS
// ============================================================================

/**
 * Debounce function for real-time validation
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };

    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(later, wait);
  };
}

/**
 * Format validation error for display
 */
export function formatValidationError(error: string): string {
  // Capitalize first letter
  return error.charAt(0).toUpperCase() + error.slice(1);
}

/**
 * Get user-friendly error message
 */
export function getUserFriendlyError(error: any): string {
  if (typeof error === 'string') {
    return error;
  }

  if (error?.message) {
    // Parse common blockchain errors
    if (error.message.includes('user rejected')) {
      return 'Transaction was cancelled';
    }
    if (error.message.includes('insufficient funds')) {
      return 'Insufficient funds for transaction';
    }
    if (error.message.includes('gas')) {
      return 'Transaction failed due to gas estimation error';
    }
    return error.message;
  }

  return 'An unexpected error occurred';
}
