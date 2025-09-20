import type { Address, TransactionReceipt } from 'viem';

/**
 * Para SDK v2 interfaces
 */
export interface ParaClient {
  signTransaction: (params: any) => Promise<any>;
  getWalletsByType: (type: "EVM" | "SOLANA" | "COSMOS") => any[];
  isSessionActive: () => Promise<boolean>;
}

export interface ParaAccount {
  isConnected: boolean;
  embedded: {
    wallets: Array<{
      id: string;
      address: string;
      type: string;
    }>;
  };
}

/**
 * Auction creation parameters
 */
export interface CreateAuctionParams {
  host: Address;
  twitterId: string;
  duration: bigint;
  reservePrice: string;
  metadataIPFS: string;
  meetingDuration: bigint;
  sellerName?: string;
  eventName?: string;
  eventDate?: number;
  eventStartTime?: number;
  eventEndTime?: number;
  profilePicture?: string;
}

/**
 * Auction data structure
 */
export interface AuctionData {
  host: Address;
  twitterId: string;
  duration: bigint;
  reservePrice: bigint;
  metadataIPFS: string;
  meetingDuration: bigint;
  sellerName: string;
  eventName: string;
  eventDate: bigint;
  eventStartTime: bigint;
  eventEndTime: bigint;
  profilePicture: string;
  highestBid: bigint;
  highestBidder: Address;
  endTime: bigint;
  ended: boolean;
  exists: boolean;
}

/**
 * Transaction request interface
 */
export interface TransactionRequest {
  to?: Address;
  data?: `0x${string}`;
  value?: bigint;
  gasLimit?: bigint;
  gasPrice?: bigint;
}

/**
 * Service initialization parameters
 */
export interface ServiceInitParams {
  accountData: ParaAccount;
  paraClient?: ParaClient;
  signTransactionHook?: any;
}

/**
 * Validation result interface
 */
export interface ValidationResult {
  canCreate: boolean;
  currentCount: number;
  maxLimit: number;
  remaining: number;
  errors?: string[];
}

/**
 * Test results interface
 */
export interface TestResults {
  [key: string]: boolean;
}

/**
 * Error context interface
 */
export interface ErrorContext {
  operation: string;
  network?: string;
  transactionHash?: string;
  details?: any;
}

/**
 * Service status interface
 */
export interface ServiceStatus {
  isInitialized: boolean;
  isWalletConnected: boolean;
  network: string;
  contractAddress: Address | null;
  walletAddress: Address | null;
}

/**
 * Pending returns data
 */
export interface PendingReturnsData {
  totalAmount: string;
  auctionIds: number[];
  amounts: string[];
}

/**
 * Auction validation result
 */
export interface ValidationResult {
  canCreate: boolean;
  currentCount: number;
  maxLimit: number;
  remaining: number;
}
