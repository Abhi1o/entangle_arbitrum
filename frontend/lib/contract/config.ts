import { arbitrumSepolia, mainnet } from 'viem/chains';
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
 * Includes separate factory contract for token creation
 */
export interface CreatorTokenConfig {
  auctionContractAddress: Address;
  creatorTokenAddress: Address;
  poolManagerAddress: Address;
}

/**
 * Supported networks
 */
export type SupportedNetwork = 'ARBITRUM_SEPOLIA' | 'MAINNET' | 'ETHEREUM';

/**
 * Contract configuration for all supported networks
 */
export const CONTRACT_CONFIG: Record<SupportedNetwork, NetworkConfig> = {
  ARBITRUM_SEPOLIA: {
    chain: arbitrumSepolia,
    contractAddress: env.getBetaContractAddress() as Address,
    rpcUrl: env.getArbitrumSepoliaRpcUrl(),
    wsUrl: env.getArbitrumSepoliaWsUrl(),
    explorer: env.getArbitrumSepoliaExplorerUrl(),
    nativeCurrency: {
      name: 'Ethereum',
      symbol: 'ETH',
      decimals: 18
    }
  },
  MAINNET: {
    chain: mainnet,
    contractAddress: (process.env.NEXT_PUBLIC_ETHEREUM_CONTRACT_ADDRESS || env.getBetaContractAddress()) as Address,
    rpcUrl: env.getEthereumRpcUrl(),
    wsUrl: env.getEthereumWsUrl(),
    explorer: env.getEthereumExplorerUrl(),
    nativeCurrency: {
      name: 'Ethereum',
      symbol: 'ETH',
      decimals: 18
    }
  },
  ETHEREUM: {
    chain: mainnet,
    contractAddress: (process.env.NEXT_PUBLIC_ETHEREUM_CONTRACT_ADDRESS || env.getBetaContractAddress()) as Address,
    rpcUrl: env.getEthereumRpcUrl(),
    wsUrl: env.getEthereumWsUrl(),
    explorer: env.getEthereumExplorerUrl(),
    nativeCurrency: {
      name: 'Ethereum',
      symbol: 'ETH',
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
  return envNetwork || 'ARBITRUM_SEPOLIA';
}

/**
 * Creator Token configuration for all supported networks
 * Includes separate factory contract for token creation
 */
export const CREATOR_TOKEN_CONFIG: Record<SupportedNetwork, CreatorTokenConfig> = {
  ARBITRUM_SEPOLIA: {
    auctionContractAddress: env.getBetaContractAddress() as Address,
    creatorTokenAddress: env.getBetaCreatorToken() as Address,
    poolManagerAddress: env.getBetaPoolManager() as Address
  },
  MAINNET: {
    auctionContractAddress: (process.env.NEXT_PUBLIC_ETHEREUM_CONTRACT_ADDRESS || env.getBetaContractAddress()) as Address,
    creatorTokenAddress: (process.env.NEXT_PUBLIC_ETHEREUM_CREATOR_TOKEN || env.getBetaCreatorToken()) as Address,
    poolManagerAddress: (process.env.NEXT_PUBLIC_ETHEREUM_POOL_MANAGER || env.getBetaPoolManager()) as Address
  },
  ETHEREUM: {
    auctionContractAddress: (process.env.NEXT_PUBLIC_ETHEREUM_CONTRACT_ADDRESS || env.getBetaContractAddress()) as Address,
    creatorTokenAddress: (process.env.NEXT_PUBLIC_ETHEREUM_CREATOR_TOKEN || env.getBetaCreatorToken()) as Address,
    poolManagerAddress: (process.env.NEXT_PUBLIC_ETHEREUM_POOL_MANAGER || env.getBetaPoolManager()) as Address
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
