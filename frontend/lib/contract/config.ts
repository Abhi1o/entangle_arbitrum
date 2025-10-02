import { avalancheFuji, avalanche } from 'viem/chains';
import type { Address, Chain } from 'viem';

/**
 * Network configuration interface
 */
export interface NetworkConfig {
  chain: Chain;
  contractAddress: Address;
  rpcUrl: string;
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
    contractAddress: (process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS || '0x9171Cf8E1d3c7EBf7bf8866CcD2c8C58512A3Be8') as Address,
    rpcUrl: process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc',
    explorer: process.env.NEXT_PUBLIC_FUJI_EXPLORER_URL || 'https://testnet.snowtrace.io',
    nativeCurrency: {
      name: 'Avalanche',
      symbol: 'AVAX',
      decimals: 18
    }
  },
  MAINNET: {
    chain: avalanche,
    contractAddress: process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS as Address,
    rpcUrl: process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL || '',
    explorer: process.env.NEXT_PUBLIC_AVALANCHE_EXPLORER_URL || '',
    nativeCurrency: {
      name: 'Avalanche',
      symbol: 'AVAX',
      decimals: 18
    }
  },
  AVALANCHE: {
    chain: avalanche,
    contractAddress: process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS as Address,
    rpcUrl: process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL || '',
    explorer: process.env.NEXT_PUBLIC_AVALANCHE_EXPLORER_URL || '',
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
    auctionContractAddress: (process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS || '0x6fD65aE833C9679cBC571581CE0f5Cd73D565796') as Address,
    poolManagerAddress: (process.env.NEXT_PUBLIC_BETA_POOL_MANAGER || '0x1b007BCf16A74322D591262d20CEfB3c1594bDBe') as Address
  },
  MAINNET: {
    auctionContractAddress: process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS as Address,
    poolManagerAddress: process.env.NEXT_PUBLIC_AVALANCHE_POOL_MANAGER as Address
  },
  AVALANCHE: {
    auctionContractAddress: process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS as Address,
    poolManagerAddress: process.env.NEXT_PUBLIC_AVALANCHE_POOL_MANAGER as Address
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
