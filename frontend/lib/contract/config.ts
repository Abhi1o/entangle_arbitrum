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
 * Supported networks
 */
export type SupportedNetwork = 'FUJI' | 'MAINNET' | 'AVALANCHE';

/**
 * Contract configuration for all supported networks
 */
export const CONTRACT_CONFIG: Record<SupportedNetwork, NetworkConfig> = {
  FUJI: {
    chain: avalancheFuji,
    contractAddress: (process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS || '0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC') as Address,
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
