/**
 * Seaport Configuration Usage Examples
 * 
 * This file demonstrates how to use the Seaport configuration service
 * in your application code.
 */

import {
  getSeaportConfig,
  getCurrentSeaportConfig,
  validateSeaportConfig,
  isSeaportConfigured,
  getPlatformFeeDecimal,
  calculatePlatformFee,
  printSeaportConfig,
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
  // Automatically uses the network from NEXT_PUBLIC_NETWORK env var
  const config = getCurrentSeaportConfig();
  console.log('Current Network:', config.network.name);
  console.log('Seaport Address:', config.seaportAddress);
  console.log('RPC URL:', config.network.rpcUrl);
}

// ============================================================================
// Example 3: Validate configuration
// ============================================================================

export function example3_ValidateConfig() {
  const config = getSeaportConfig('fuji');
  const validation = validateSeaportConfig(config);
  
  if (validation.isValid) {
    console.log('✅ Configuration is valid');
  } else {
    console.error('❌ Configuration has errors:');
    validation.errors.forEach(error => console.error('  -', error));
  }
}

// ============================================================================
// Example 4: Check if Seaport is configured
// ============================================================================

export function example4_CheckConfiguration() {
  // Check if Seaport is configured for Fuji
  if (isSeaportConfigured('fuji')) {
    console.log('✅ Seaport is configured for Fuji');
  } else {
    console.error('❌ Seaport is not configured for Fuji');
  }
  
  // Check current network
  if (isSeaportConfigured()) {
    console.log('✅ Seaport is configured for current network');
  } else {
    console.error('❌ Seaport is not configured for current network');
  }
}

// ============================================================================
// Example 5: Calculate platform fees
// ============================================================================

export function example5_CalculateFees() {
  const config = getSeaportConfig('fuji');
  
  // Get fee as decimal (e.g., 0.025 for 2.5%)
  const feeDecimal = getPlatformFeeDecimal(config);
  console.log('Platform fee:', `${feeDecimal * 100}%`);
  
  // Calculate fee for a specific amount
  const price = 1000000000000000000n; // 1 token in wei
  const fee = calculatePlatformFee(price, config);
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
    // Get and validate configuration
    this.config = getSeaportConfig(network);
    const validation = validateSeaportConfig(this.config);
    
    if (!validation.isValid) {
      throw new Error(`Invalid Seaport configuration: ${validation.errors.join(', ')}`);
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
    return calculatePlatformFee(amount, this.config);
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
  printSeaportConfig('fuji');
  printSeaportConfig('mainnet');
}

// ============================================================================
// Example 8: Use configuration in a React component
// ============================================================================

export function example8_ReactComponent() {
  // Example React component usage
  const ExampleComponent = () => {
    const config = getCurrentSeaportConfig();
    
    return (
      <div>
        <h2>Seaport Configuration</h2>
        <p>Network: {config.network.name}</p>
        <p>Chain ID: {config.network.chainId}</p>
        <p>Seaport Address: {config.seaportAddress}</p>
        <p>Platform Fee: {getPlatformFeeDecimal(config) * 100}%</p>
      </div>
    );
  };
  
  return ExampleComponent;
}

// ============================================================================
// Example 9: Initialize SDK with configuration
// ============================================================================

export async function example9_InitializeSDK() {
  const config = getCurrentSeaportConfig();
  
  // Validate configuration before initializing SDK
  if (!isSeaportConfigured()) {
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
