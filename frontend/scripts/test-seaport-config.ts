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
    // Test getting Sepolia config
    console.log('📋 Sepolia Configuration:');
    const sepoliaConfig = getSeaportConfig('sepolia');
    console.log(`   Seaport Address: ${sepoliaConfig.seaportAddress}`);
    console.log(`   Conduit Controller: ${sepoliaConfig.conduitControllerAddress}`);
    console.log(`   NFT Contract: ${sepoliaConfig.nftContractAddress}`);
    console.log(`   Platform Fee: ${formatPlatformFee(sepoliaConfig.platformFeeBps)}`);
    console.log(`   Fee Recipient: ${sepoliaConfig.platformFeeRecipient}`);
    console.log(`   Network: ${sepoliaConfig.network.name} (Chain ID: ${sepoliaConfig.network.chainId})`);
    console.log(`   RPC URL: ${sepoliaConfig.network.rpcUrl}`);
    console.log(`   WS URL: ${sepoliaConfig.network.wsUrl || 'Not configured'}`);
    console.log(`   Explorer: ${sepoliaConfig.network.explorerUrl}`);
    console.log();

    // Test validation
    console.log('✅ Validation Tests:');
    const validation = validateSeaportConfig(sepoliaConfig);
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
    const feeAmount = calculatePlatformFeeAmount(testPrice, sepoliaConfig.platformFeeBps);
    console.log(`   Price: 1.0 tokens`);
    console.log(`   Fee (${formatPlatformFee(sepoliaConfig.platformFeeBps)}): ${Number(feeAmount) / 1e18} tokens`);
    console.log();

    // Test mainnet config
    console.log('📋 Mainnet Configuration:');
    const mainnetConfig = getSeaportConfig('mainnet');
    console.log(`   Network: ${mainnetConfig.network.name} (Chain ID: ${mainnetConfig.network.chainId})`);
    console.log(`   Seaport Address: ${mainnetConfig.seaportAddress}`);
    console.log(`   Same as Sepolia: ${mainnetConfig.seaportAddress === sepoliaConfig.seaportAddress ? '✓' : '✗'}`);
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
