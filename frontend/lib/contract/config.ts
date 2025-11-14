import { avalancheFuji, avalanche } from 'viem/chains';
import type { Address, Chain } from 'viem';
import { env } from '../env-config';

/**
 * Network configuration interface
 */
export interface NetworkConfig {
  chain: Chain;
  contractAddress: Address;
  rpcUrl: string;
  wsUrl?: string; // Optional WebSocket URL for real-time event listening
  explorer: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

/**
 * Creator Token configuration
 * Note: Creator token functions are part of the main auction contract
 */
export interface CreatorTokenConfig {
  auctionContractAddress: Address;
  poolManagerAddress: Address;
}

/**
 * Supported networks
 */
export type SupportedNetwork = 'FUJI' | 'MAINNET' | 'AVALANCHE';

/**
 * Contract configuration for all supported networks
 */
export const CONTRACT_CONFIG: Record<SupportedNetwork, NetworkConfig> = {
  FUJI: {
    chain: avalancheFuji,
    contractAddress: env.getBetaContractAddress() as Address,
    rpcUrl: env.getFujiRpcUrl(),
    wsUrl: env.getFujiWsUrl(),
    explorer: env.getFujiExplorerUrl(),
    nativeCurrency: {
      name: 'Avalanche',
      symbol: 'AVAX',
      decimals: 18
    }
  },
  MAINNET: {
    chain: avalanche,
    contractAddress: (process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS || env.getBetaContractAddress()) as Address,
    rpcUrl: env.getAvalancheRpcUrl(),
    wsUrl: env.getAvalancheWsUrl(),
    explorer: env.getAvalancheExplorerUrl(),
    nativeCurrency: {
      name: 'Avalanche',
      symbol: 'AVAX',
      decimals: 18
    }
  },
  AVALANCHE: {
    chain: avalanche,
    contractAddress: (process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS || env.getBetaContractAddress()) as Address,
    rpcUrl: env.getAvalancheRpcUrl(),
    wsUrl: env.getAvalancheWsUrl(),
    explorer: env.getAvalancheExplorerUrl(),
    nativeCurrency: {
      name: 'Avalanche',
      symbol: 'AVAX',
      decimals: 18
    }
  }
} as const;

/**
 * Get network configuration
 */
export function getNetworkConfig(network: SupportedNetwork): NetworkConfig {
  const config = CONTRACT_CONFIG[network];
  if (!config) {
    throw new Error(`Unsupported network: ${network}`);
  }
  return config;
}

/**
 * Get current network from environment
 */
export function getCurrentNetwork(): SupportedNetwork {
  const envNetwork = process.env.NEXT_PUBLIC_NETWORK as SupportedNetwork;
  return envNetwork || 'FUJI';
}

/**
 * Creator Token configuration for all supported networks
 * Note: Creator token functions are part of the main auction contract
 */
export const CREATOR_TOKEN_CONFIG: Record<SupportedNetwork, CreatorTokenConfig> = {
  FUJI: {
    auctionContractAddress: env.getBetaContractAddress() as Address,
    poolManagerAddress: env.getBetaPoolManager() as Address
  },
  MAINNET: {
    auctionContractAddress: (process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS || env.getBetaContractAddress()) as Address,
    poolManagerAddress: (process.env.NEXT_PUBLIC_AVALANCHE_POOL_MANAGER || env.getBetaPoolManager()) as Address
  },
  AVALANCHE: {
    auctionContractAddress: (process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS || env.getBetaContractAddress()) as Address,
    poolManagerAddress: (process.env.NEXT_PUBLIC_AVALANCHE_POOL_MANAGER || env.getBetaPoolManager()) as Address
  }
} as const;

/**
 * Get creator token configuration
 */
export function getCreatorTokenConfig(network: SupportedNetwork): CreatorTokenConfig {
  const config = CREATOR_TOKEN_CONFIG[network];
  if (!config) {
    throw new Error(`Unsupported network: ${network}`);
  }
  return config;
}

/**
 * Check if WebSocket is available for a network
 * @param network - The network to check
 * @returns true if WebSocket URL is configured and WebSocket is enabled
 * 
 * Mixed Transport Mode (Requirements: 10.4):
 * - Each network can have different transport configuration
 * - One network can use WebSocket while another uses HTTP
 * - Transport selection is independent per network
 */
export function isWebSocketAvailable(network: SupportedNetwork): boolean {
  const config = CONTRACT_CONFIG[network];
  return !!(
    config &&
    config.wsUrl &&
    config.wsUrl.length > 0 &&
    env.isWebSocketEnabled()
  );
}

/**
 * Validate network configuration
 */
export function validateNetworkConfig(network: SupportedNetwork): boolean {
  const config = CONTRACT_CONFIG[network];
  return !!(
    config &&
    config.contractAddress &&
    config.rpcUrl &&
    config.explorer
  );
}
