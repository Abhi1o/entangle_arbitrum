/**
 * Seaport Configuration Service
 *
 * Provides network-specific configuration for OpenSea's Seaport protocol integration.
 * Handles Arbitrum Sepolia testnet and mainnet configurations.
 */

import { env } from './env-config';
import type { Chain } from 'viem';
import { mainnet, arbitrumSepolia } from 'viem/chains';

export type SupportedSeaportNetwork = 'arbitrumSepolia' | 'mainnet';

export interface SeaportConfig {
  // Seaport Protocol Addresses
  seaportAddress: `0x${string}`;
  conduitControllerAddress: `0x${string}`;
  
  // NFT Contract Address
  nftContractAddress: `0x${string}`;
  
  // Platform Fee Configuration
  platformFeeBps: number;
  platformFeeRecipient: `0x${string}`;
  
  // Network Configuration
  network: {
    chainId: number;
    name: string;
    rpcUrl: string;
    wsUrl?: string;
    explorerUrl: string;
    chain: Chain;
  };
}

/**
 * Get Seaport configuration for a specific network
 *
 * @param network - The network to get configuration for ('arbitrumSepolia' or 'mainnet')
 * @returns Seaport configuration object
 * @throws Error if required environment variables are missing
 */
export function getSeaportConfig(network: SupportedSeaportNetwork): SeaportConfig {
  // Validate required environment variables
  const seaportAddress = env.getSeaportAddress();
  const conduitControllerAddress = env.getConduitControllerAddress();
  const nftContractAddress = env.getNftContractAddress();
  const platformFeeBps = env.getPlatformFeeBps();
  const platformFeeRecipient = env.getPlatformFeeRecipient();

  if (!seaportAddress) {
    throw new Error('NEXT_PUBLIC_SEAPORT_ADDRESS is not configured');
  }

  if (!conduitControllerAddress) {
    throw new Error('NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS is not configured');
  }

  if (!nftContractAddress) {
    throw new Error('NEXT_PUBLIC_NFT_CONTRACT_ADDRESS is not configured');
  }

  if (!platformFeeRecipient || platformFeeRecipient === '0x0000000000000000000000000000000000000000') {
    console.warn('⚠️ NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT is not configured or is zero address');
  }

  if (network === 'arbitrumSepolia') {
    return {
      seaportAddress: seaportAddress as `0x${string}`,
      conduitControllerAddress: conduitControllerAddress as `0x${string}`,
      nftContractAddress: nftContractAddress as `0x${string}`,
      platformFeeBps,
      platformFeeRecipient: platformFeeRecipient as `0x${string}`,
      network: {
        chainId: 421614,
        name: 'Arbitrum Sepolia Testnet',
        rpcUrl: env.getArbitrumSepoliaRpcUrl(),
        wsUrl: env.getArbitrumSepoliaWsUrl(),
        explorerUrl: 'https://sepolia.arbiscan.io',
        chain: arbitrumSepolia
      }
    };
  }

  // Mainnet configuration
  return {
    seaportAddress: seaportAddress as `0x${string}`,
    conduitControllerAddress: conduitControllerAddress as `0x${string}`,
    nftContractAddress: nftContractAddress as `0x${string}`,
    platformFeeBps,
    platformFeeRecipient: platformFeeRecipient as `0x${string}`,
    network: {
      chainId: 1,
      name: 'Ethereum Mainnet',
      rpcUrl: env.getEthereumRpcUrl(),
      wsUrl: env.getEthereumWsUrl(),
      explorerUrl: 'https://etherscan.io',
      chain: mainnet
    }
  };
}

/**
 * Validate Seaport configuration
 * 
 * @param config - The configuration to validate
 * @returns Object with validation result and any errors
 */
export function validateSeaportConfig(config: SeaportConfig): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Validate addresses
  if (!config.seaportAddress || !config.seaportAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
    errors.push('Invalid Seaport address');
  }

  if (!config.conduitControllerAddress || !config.conduitControllerAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
    errors.push('Invalid Conduit Controller address');
  }

  if (!config.nftContractAddress || !config.nftContractAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
    errors.push('Invalid NFT contract address');
  }

  if (!config.platformFeeRecipient || !config.platformFeeRecipient.match(/^0x[a-fA-F0-9]{40}$/)) {
    errors.push('Invalid platform fee recipient address');
  }

  // Validate platform fee
  if (config.platformFeeBps < 0 || config.platformFeeBps > 10000) {
    errors.push('Platform fee must be between 0 and 10000 basis points (0-100%)');
  }

  // Validate network configuration
  if (!config.network.rpcUrl) {
    errors.push('RPC URL is required');
  }

  if (!config.network.chain) {
    errors.push('Chain configuration is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Get current network from environment
 *
 * @returns The current network ('arbitrumSepolia' or 'mainnet')
 */
export function getCurrentSeaportNetwork(): SupportedSeaportNetwork {
  // For now, default to Arbitrum Sepolia testnet
  // This can be made dynamic based on environment or user selection
  return 'arbitrumSepolia';
}

/**
 * Format platform fee for display
 * 
 * @param feeBps - Fee in basis points
 * @returns Formatted fee string (e.g., "2.5%")
 */
export function formatPlatformFee(feeBps: number): string {
  return `${(feeBps / 100).toFixed(2)}%`;
}

/**
 * Calculate platform fee amount
 * 
 * @param price - Price in token units (as bigint)
 * @param feeBps - Fee in basis points
 * @returns Fee amount in token units (as bigint)
 */
export function calculatePlatformFeeAmount(price: bigint, feeBps: number): bigint {
  return (price * BigInt(feeBps)) / BigInt(10000);
}
