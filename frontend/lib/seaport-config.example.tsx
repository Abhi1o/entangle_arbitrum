/**
 * Seaport Configuration Usage Examples
 * 
 * This file demonstrates how to use the Seaport configuration service
 * in your application code.
 */

import {
  getSeaportConfig,
  type SeaportConfig,
} from './seaport-config';

// ============================================================================
// Example 1: Get configuration for a specific network
// ============================================================================

export function example1_GetNetworkConfig() {
  // Get configuration for Fuji testnet
  const fujiConfig = getSeaportConfig('fuji');
  console.log('Fuji Seaport Address:', fujiConfig.seaportAddress);
  console.log('Fuji Chain ID:', fujiConfig.network.chainId);
  
  // Get configuration for mainnet
  const mainnetConfig = getSeaportConfig('mainnet');
  console.log('Mainnet Seaport Address:', mainnetConfig.seaportAddress);
  console.log('Mainnet Chain ID:', mainnetConfig.network.chainId);
}

// ============================================================================
// Example 2: Get configuration for current environment
// ============================================================================

export function example2_GetCurrentConfig() {
  // Get config for current network (defaulting to fuji)
  const network = (process.env.NEXT_PUBLIC_NETWORK as 'fuji' | 'mainnet') || 'fuji';
  const config = getSeaportConfig(network);
  console.log('Current Network:', config.network.name);
  console.log('Seaport Address:', config.seaportAddress);
  console.log('RPC URL:', config.network.rpcUrl);
}

// ============================================================================
// Example 3: Validate configuration
// ============================================================================

export function example3_ValidateConfig() {
  const config = getSeaportConfig('fuji');
  // Basic validation
  const isValid = config.seaportAddress && config.nftContractAddress;
  
  if (isValid) {
    console.log('✅ Configuration is valid');
  } else {
    console.error('❌ Configuration has errors');
  }
}

// ============================================================================
// Example 4: Check if Seaport is configured
// ============================================================================

export function example4_CheckConfiguration() {
  // Check if Seaport is configured for Fuji
  try {
    const config = getSeaportConfig('fuji');
    if (config.seaportAddress) {
      console.log('✅ Seaport is configured for Fuji');
    }
  } catch (error) {
    console.error('❌ Seaport is not configured for Fuji');
  }
}

// ============================================================================
// Example 5: Calculate platform fees
// ============================================================================

export function example5_CalculateFees() {
  const config = getSeaportConfig('fuji');
  
  // Get fee as decimal (e.g., 0.025 for 2.5%)
  const feeDecimal = config.platformFeeBps / 10000;
  console.log('Platform fee:', `${feeDecimal * 100}%`);
  
  // Calculate fee for a specific amount
  const price = BigInt('1000000000000000000'); // 1 token in wei
  const fee = (price * BigInt(config.platformFeeBps)) / BigInt(10000);
  console.log('Price:', price.toString(), 'wei');
  console.log('Platform fee:', fee.toString(), 'wei');
  console.log('Seller receives:', (price - fee).toString(), 'wei');
}

// ============================================================================
// Example 6: Use configuration in a service
// ============================================================================

export class SeaportServiceExample {
  private config: SeaportConfig;
  
  constructor(network: 'fuji' | 'mainnet' = 'fuji') {
    // Get configuration
    this.config = getSeaportConfig(network);
    
    if (!this.config.seaportAddress) {
      throw new Error('Invalid Seaport configuration: Missing seaport address');
    }
  }
  
  getSeaportAddress(): string {
    return this.config.seaportAddress;
  }
  
  getChainId(): number {
    return this.config.network.chainId;
  }
  
  getRpcUrl(): string {
    return this.config.network.rpcUrl;
  }
  
  calculateFee(amount: bigint): bigint {
    return (amount * BigInt(this.config.platformFeeBps)) / BigInt(10000);
  }
  
  getPlatformFeeRecipient(): string {
    return this.config.platformFeeRecipient;
  }
}

// ============================================================================
// Example 7: Debug configuration
// ============================================================================

export function example7_DebugConfig() {
  // Print configuration for debugging (only in development)
  const fujiConfig = getSeaportConfig('fuji');
  console.log('Fuji Config:', fujiConfig);
  
  const mainnetConfig = getSeaportConfig('mainnet');
  console.log('Mainnet Config:', mainnetConfig);
}

// ============================================================================
// Example 8: Use configuration in a React component
// ============================================================================

export function example8_ReactComponent() {
  // Example React component usage
  const ExampleComponent = () => {
    const network = (process.env.NEXT_PUBLIC_NETWORK as 'fuji' | 'mainnet') || 'fuji';
    const config = getSeaportConfig(network);
    const feeDecimal = config.platformFeeBps / 10000;
    
    return (
      <div>
        <h2>Seaport Configuration</h2>
        <p>Network: {config.network.name}</p>
        <p>Chain ID: {config.network.chainId}</p>
        <p>Seaport Address: {config.seaportAddress}</p>
        <p>Platform Fee: {feeDecimal * 100}%</p>
      </div>
    );
  };
  
  return ExampleComponent;
}

// ============================================================================
// Example 9: Initialize SDK with configuration
// ============================================================================

export async function example9_InitializeSDK() {
  const network = (process.env.NEXT_PUBLIC_NETWORK as 'fuji' | 'mainnet') || 'fuji';
  const config = getSeaportConfig(network);
  
  // Validate configuration before initializing SDK
  if (!config.seaportAddress) {
    throw new Error('Seaport is not properly configured');
  }
  
  // Use configuration to initialize Seaport SDK
  console.log('Initializing Seaport SDK with:');
  console.log('  Seaport Address:', config.seaportAddress);
  console.log('  Chain ID:', config.network.chainId);
  console.log('  RPC URL:', config.network.rpcUrl);
  
  // SDK initialization would go here
  // const sdk = new SeaportSDK({
  //   seaportAddress: config.seaportAddress,
  //   chainId: config.network.chainId,
  //   rpcUrl: config.network.rpcUrl,
  // });
}

// ============================================================================
// Example 10: Handle network switching
// ============================================================================

export function example10_NetworkSwitching() {
  // Get configuration for different networks
  const networks: Array<'fuji' | 'mainnet'> = ['fuji', 'mainnet'];
  
  networks.forEach(network => {
    const config = getSeaportConfig(network);
    console.log(`\n${network.toUpperCase()} Configuration:`);
    console.log('  Chain ID:', config.network.chainId);
    console.log('  RPC URL:', config.network.rpcUrl);
    console.log('  Explorer:', config.network.explorerUrl);
    
    // Check if WebSocket is available
    if (config.network.wsUrl) {
      console.log('  WebSocket: ✅ Available');
    } else {
      console.log('  WebSocket: ❌ Not configured');
    }
  });
}
