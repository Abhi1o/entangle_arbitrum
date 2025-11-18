/**
 * Type check file to verify Seaport SDK and dependencies have proper TypeScript types
 * This file is used during the installation verification process
 */

// Verify opensea-js types are available
import type { OpenSeaSDK } from 'opensea-js';
import type { Chain, OrderV2 } from 'opensea-js/lib/orders/types';

// Verify ethers v6 types are available
import type { 
  Provider, 
  Signer, 
  Contract,
  TransactionReceipt,
  TransactionRequest 
} from 'ethers';

// Verify viem types are available
import type { 
  Address, 
  Hash, 
  PublicClient, 
  WalletClient,
  Account
} from 'viem';

// Type definitions for our Seaport integration
export interface SeaportTypeCheck {
  // OpenSea SDK types
  sdk: OpenSeaSDK;
  chain: Chain;
  order: OrderV2;
  
  // Ethers types
  provider: Provider;
  signer: Signer;
  contract: Contract;
  receipt: TransactionReceipt;
  txRequest: TransactionRequest;
  
  // Viem types
  address: Address;
  hash: Hash;
  publicClient: PublicClient;
  walletClient: WalletClient;
  account: Account;
}

// Export a success indicator
export const SEAPORT_TYPES_AVAILABLE = true;

console.log('✓ All Seaport SDK and dependency types are available');
