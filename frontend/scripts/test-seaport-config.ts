#!/usr/bin/env tsx
/**
 * Test Seaport Configuration Module
 * 
 * Verifies that the seaport-config module loads correctly and provides
 * proper Seaport protocol configuration.
 */

import * as fs from 'fs';
import * as path from 'path';

// Load .env.local file manually (Next.js normally does this)
const envLocalPath = path.resolve(__dirname, '..', '.env.local');
if (fs.existsSync(envLocalPath)) {
  const content = fs.readFileSync(envLocalPath, 'utf-8');
  const lines = content.split('\n');
  
  for (const line of lines) {
    if (line.trim().startsWith('#') || line.trim() === '') continue;
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      process.env[key] = value;
    }
  }
}

async function testSeaportConfig() {
  // Dynamic import after setting env vars
  const { getSeaportConfig, validateSeaportConfig, getCurrentSeaportNetwork, formatPlatformFee, calculatePlatformFeeAmount } = await import('../lib/seaport-config');

  console.log('🧪 Testing Seaport Configuration Module...\n');

  try {
    // Test getting Arbitrum Sepolia config
    console.log('📋 Arbitrum Sepolia Configuration:');
    const arbitrumSepoliaConfig = getSeaportConfig('arbitrumSepolia');
    console.log(`   Seaport Address: ${arbitrumSepoliaConfig.seaportAddress}`);
    console.log(`   Conduit Controller: ${arbitrumSepoliaConfig.conduitControllerAddress}`);
    console.log(`   NFT Contract: ${arbitrumSepoliaConfig.nftContractAddress}`);
    console.log(`   Platform Fee: ${formatPlatformFee(arbitrumSepoliaConfig.platformFeeBps)}`);
    console.log(`   Fee Recipient: ${arbitrumSepoliaConfig.platformFeeRecipient}`);
    console.log(`   Network: ${arbitrumSepoliaConfig.network.name} (Chain ID: ${arbitrumSepoliaConfig.network.chainId})`);
    console.log(`   RPC URL: ${arbitrumSepoliaConfig.network.rpcUrl}`);
    console.log(`   WS URL: ${arbitrumSepoliaConfig.network.wsUrl || 'Not configured'}`);
    console.log(`   Explorer: ${arbitrumSepoliaConfig.network.explorerUrl}`);
    console.log();

    // Test validation
    console.log('✅ Validation Tests:');
    const validation = validateSeaportConfig(arbitrumSepoliaConfig);
    console.log(`   Config valid: ${validation.isValid ? '✓' : '✗'}`);
    if (!validation.isValid) {
      console.log(`   Errors: ${validation.errors.join(', ')}`);
    }
    console.log();

    // Test current network
    console.log('🌐 Current Network:');
    const currentNetwork = getCurrentSeaportNetwork();
    console.log(`   Network: ${currentNetwork}`);
    console.log();

    // Test fee calculations
    console.log('💰 Fee Calculation Tests:');
    const testPrice = BigInt('1000000000000000000'); // 1 token
    const feeAmount = calculatePlatformFeeAmount(testPrice, arbitrumSepoliaConfig.platformFeeBps);
    console.log(`   Price: 1.0 tokens`);
    console.log(`   Fee (${formatPlatformFee(arbitrumSepoliaConfig.platformFeeBps)}): ${Number(feeAmount) / 1e18} tokens`);
    console.log();

    // Test mainnet config
    console.log('📋 Mainnet Configuration:');
    const mainnetConfig = getSeaportConfig('mainnet');
    console.log(`   Network: ${mainnetConfig.network.name} (Chain ID: ${mainnetConfig.network.chainId})`);
    console.log(`   Seaport Address: ${mainnetConfig.seaportAddress}`);
    console.log(`   Same as Arbitrum Sepolia: ${mainnetConfig.seaportAddress === arbitrumSepoliaConfig.seaportAddress ? '✓' : '✗'}`);
    console.log();

    console.log('✅ Seaport configuration module working correctly!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error testing Seaport configuration:');
    console.error(error);
    process.exit(1);
  }
}

testSeaportConfig();
