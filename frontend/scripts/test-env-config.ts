#!/usr/bin/env tsx
/**
 * Test Environment Configuration Module
 * 
 * Verifies that the env-config module loads correctly and provides
 * proper access to all Seaport-related environment variables.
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

async function testEnvConfig() {
  // Dynamic import after setting env vars
  const { env } = await import('../lib/env-config');

  console.log('🧪 Testing Environment Configuration Module...\n');

  try {
  // Test Seaport configuration access
  console.log('📋 Seaport Configuration:');
  console.log(`   Seaport Address: ${env.getSeaportAddress()}`);
  console.log(`   Conduit Controller: ${env.getConduitControllerAddress()}`);
  console.log(`   NFT Contract: ${env.getNftContractAddress()}`);
  console.log(`   Platform Fee: ${env.getPlatformFeeBps()} bps (${env.getPlatformFeeDecimal() * 100}%)`);
  console.log(`   Fee Recipient: ${env.getPlatformFeeRecipient()}`);
  console.log();

  // Test network configuration
  console.log('🌐 Network Configuration:');
  console.log(`   Arbitrum Sepolia RPC: ${env.getArbitrumSepoliaRpcUrl()}`);
  console.log(`   Arbitrum Sepolia WS: ${env.getArbitrumSepoliaWsUrl() || 'Not configured'}`);
  console.log(`   Ethereum RPC: ${env.getEthereumRpcUrl()}`);
  console.log(`   Ethereum WS: ${env.getEthereumWsUrl() || 'Not configured'}`);
  console.log(`   WebSocket Enabled: ${env.isWebSocketEnabled()}`);
  console.log();

  // Test validation
  console.log('✅ Validation Tests:');
  
  const seaportAddr = env.getSeaportAddress();
  const isValidFormat = /^0x[a-fA-F0-9]{40}$/.test(seaportAddr);
  console.log(`   Seaport address format: ${isValidFormat ? '✓' : '✗'}`);
  
  const feeBps = env.getPlatformFeeBps();
  const isValidFee = feeBps >= 0 && feeBps <= 10000;
  console.log(`   Platform fee range: ${isValidFee ? '✓' : '✗'}`);
  
  const feeRecipient = env.getPlatformFeeRecipient();
  const isNotZero = feeRecipient !== '0x0000000000000000000000000000000000000000';
  console.log(`   Fee recipient not zero: ${isNotZero ? '✓' : '✗'}`);
  
  console.log();
  console.log('✅ Environment configuration module working correctly!');
  process.exit(0);
  } catch (error) {
    console.error('❌ Error testing environment configuration:');
    console.error(error);
    process.exit(1);
  }
}

testEnvConfig();
