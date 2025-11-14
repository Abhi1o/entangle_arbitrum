/**
 * Professional Contract Service - Main Export
 * 
 * This module provides a clean, modular, and reusable contract service
 * with proper error handling, dependency injection, and professional patterns.
 */

// Main service
export { MeetingAuctionService } from './meeting-auction-service';

// Hooks for React components
export {
  useContractService,
  useAuctionOperations,
  useServiceStatus,
  useWalletStatus,
  useExpiredAuctions,
  usePendingReturns,
  useAuctionValidation
} from './hooks';

// Types and interfaces
export type {
  ParaClient,
  ParaAccount,
  CreateAuctionParams,
  AuctionData,
  TransactionRequest,
  ServiceInitParams,
  ValidationResult,
  TestResults,
  ErrorContext,
  ServiceStatus,
  PendingReturnsData
} from './types';

// Error handling
export {
  ContractError,
  ParaWalletError,
  TransactionError,
  NetworkError,
  ValidationError,
  ConfigurationError,
  ErrorFactory,
  ErrorLogger
} from './errors';

// Legacy error exports for backward compatibility
export { ParaWalletError as ViemAuctionError } from './errors';

// Configuration
export {
  CONTRACT_CONFIG,
  getNetworkConfig,
  getCurrentNetwork,
  validateNetworkConfig,
  isWebSocketAvailable,
  type SupportedNetwork,
  type NetworkConfig
} from './config';

// ABI and constants
export {
  MEETING_AUCTION_ABI,
  FUNCTION_SELECTORS,
  EVENT_SIGNATURES
} from './abi';

// Transaction service
export { TransactionService } from './transaction-service';

// Utility functions
export {
  generateTestAuctionParams,
  formatAuctionParams,
  validateAuctionParams,
  formatTransactionReceipt,
  calculateGasCost,
  generateRandomTestData,
  formatErrorMessage,
  logTransactionDetails
} from './utils';

// Re-export commonly used types from viem
export type { Address, TransactionReceipt } from 'viem';
