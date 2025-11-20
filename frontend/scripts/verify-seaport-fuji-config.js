#!/usr/bin/env node

/**
 * Verify Seaport Configuration for Avalanche Fuji
 * 
 * This script validates that all required environment variables are set
 * and that the Seaport configuration is correct for Avalanche Fuji testnet.
 * 
 * Task 3.1: Set up environment configuration
 * Requirements: 3.1, 3.2, 3.3, 3.5
 */

const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
}

const REQUIRED_ENV_VARS = {
  // Seaport Protocol Configuration
  NEXT_PUBLIC_SEAPORT_ADDRESS: {
    expected: '0x0000000000000068F116a894984e2DB1123eB395',
    description: 'Seaport 1.6 canonical address'
  },
  NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS: {
    expected: '0x00000000F9490004C11Cef243f5400493c00Ad63',
    description: 'Conduit Controller canonical address'
  },
  
  // Network Configuration
  NEXT_PUBLIC_FUJI_RPC_URL: {
    expected: 'https://api.avax-test.network/ext/bc/C/rpc',
    description: 'Avalanche Fuji RPC endpoint'
  },
  
  // Contract Addresses
  NEXT_PUBLIC_NFT_CONTRACT_ADDRESS: {
    description: 'NFT contract address (auction contract)'
  },
  NEXT_PUBLIC_BETA_CONTRACT_ADDRESS: {
    description: 'Beta auction contract address'
  },
  
  // Platform Fee Configuration
  NEXT_PUBLIC_PLATFORM_FEE_BPS: {
    expected: '250',
    description: 'Platform fee in basis points (250 = 2.5%)'
  },
  NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT: {
    description: 'Platform fee recipient address'
  }
};

const CHAIN_ID_FUJI = 43113;

console.log('='.repeat(70));
console.log('Seaport Configuration Verification for Avalanche Fuji');
console.log('='.repeat(70));
console.log();

let hasErrors = false;
let hasWarnings = false;

// Check each required environment variable
console.log('📋 Checking Environment Variables:');
console.log('-'.repeat(70));

for (const [varName, config] of Object.entries(REQUIRED_ENV_VARS)) {
  const value = process.env[varName];
  
  if (!value) {
    console.log(`❌ ${varName}: MISSING`);
    console.log(`   Description: ${config.description}`);
    if (config.expected) {
      console.log(`   Expected: ${config.expected}`);
    }
    hasErrors = true;
  } else if (config.expected && value !== config.expected) {
    console.log(`⚠️  ${varName}: MISMATCH`);
    console.log(`   Current: ${value}`);
    console.log(`   Expected: ${config.expected}`);
    console.log(`   Description: ${config.description}`);
    hasWarnings = true;
  } else {
    console.log(`✅ ${varName}: ${value}`);
    if (config.description) {
      console.log(`   ${config.description}`);
    }
  }
  console.log();
}

// Validate Ethereum addresses
console.log('🔍 Validating Ethereum Addresses:');
console.log('-'.repeat(70));

const addressVars = [
  'NEXT_PUBLIC_SEAPORT_ADDRESS',
  'NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS',
  'NEXT_PUBLIC_NFT_CONTRACT_ADDRESS',
  'NEXT_PUBLIC_BETA_CONTRACT_ADDRESS',
  'NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT'
];

const ethAddressRegex = /^0x[a-fA-F0-9]{40}$/;

for (const varName of addressVars) {
  const value = process.env[varName];
  if (value) {
    if (ethAddressRegex.test(value)) {
      console.log(`✅ ${varName}: Valid Ethereum address`);
    } else {
      console.log(`❌ ${varName}: Invalid Ethereum address format`);
      console.log(`   Value: ${value}`);
      hasErrors = true;
    }
  }
}
console.log();

// Validate platform fee
console.log('💰 Validating Platform Fee Configuration:');
console.log('-'.repeat(70));

const platformFeeBps = parseInt(process.env.NEXT_PUBLIC_PLATFORM_FEE_BPS || '0', 10);
if (platformFeeBps >= 0 && platformFeeBps <= 10000) {
  const feePercent = (platformFeeBps / 100).toFixed(2);
  console.log(`✅ Platform Fee: ${platformFeeBps} bps (${feePercent}%)`);
} else {
  console.log(`❌ Platform Fee: Invalid value ${platformFeeBps}`);
  console.log(`   Must be between 0 and 10000 basis points (0-100%)`);
  hasErrors = true;
}

const feeRecipient = process.env.NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT;
if (feeRecipient === '0x0000000000000000000000000000000000000000') {
  console.log(`⚠️  Platform Fee Recipient: Zero address (fees will be lost!)`);
  console.log(`   Update NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT with actual wallet address`);
  hasWarnings = true;
} else if (feeRecipient) {
  console.log(`✅ Platform Fee Recipient: ${feeRecipient}`);
}
console.log();

// Validate RPC URL
console.log('🌐 Validating Network Configuration:');
console.log('-'.repeat(70));

const fujiRpcUrl = process.env.NEXT_PUBLIC_FUJI_RPC_URL;
if (fujiRpcUrl) {
  try {
    new URL(fujiRpcUrl);
    console.log(`✅ Fuji RPC URL: Valid URL format`);
    console.log(`   ${fujiRpcUrl}`);
  } catch (error) {
    console.log(`❌ Fuji RPC URL: Invalid URL format`);
    console.log(`   ${fujiRpcUrl}`);
    hasErrors = true;
  }
}

console.log(`✅ Chain ID: ${CHAIN_ID_FUJI} (Avalanche Fuji Testnet)`);
console.log();

// Check optional WebSocket URL
const fujiWsUrl = process.env.NEXT_PUBLIC_FUJI_WS_URL;
if (fujiWsUrl) {
  if (fujiWsUrl.startsWith('ws://') || fujiWsUrl.startsWith('wss://')) {
    console.log(`✅ Fuji WebSocket URL: ${fujiWsUrl}`);
  } else {
    console.log(`⚠️  Fuji WebSocket URL: Invalid format (must start with ws:// or wss://)`);
    console.log(`   ${fujiWsUrl}`);
    hasWarnings = true;
  }
} else {
  console.log(`ℹ️  Fuji WebSocket URL: Not configured (will use HTTP polling)`);
}
console.log();

// Summary
console.log('='.repeat(70));
console.log('Summary:');
console.log('='.repeat(70));

if (hasErrors) {
  console.log('❌ Configuration has ERRORS - please fix the issues above');
  console.log();
  console.log('Next steps:');
  console.log('1. Update your .env.local file with the correct values');
  console.log('2. Restart the Next.js development server');
  console.log('3. Run this script again to verify');
  process.exit(1);
} else if (hasWarnings) {
  console.log('⚠️  Configuration has WARNINGS - review the issues above');
  console.log();
  console.log('The application will work, but you should address the warnings:');
  console.log('- Update platform fee recipient to avoid losing fees');
  console.log('- Fix any URL format issues');
  console.log();
  console.log('✅ Seaport is configured and ready for integration!');
  process.exit(0);
} else {
  console.log('✅ All configuration checks passed!');
  console.log();
  console.log('Seaport Configuration Summary:');
  console.log(`- Seaport Address: ${process.env.NEXT_PUBLIC_SEAPORT_ADDRESS}`);
  console.log(`- Conduit Controller: ${process.env.NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS}`);
  console.log(`- NFT Contract: ${process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS}`);
  console.log(`- Network: Avalanche Fuji (Chain ID: ${CHAIN_ID_FUJI})`);
  console.log(`- RPC URL: ${process.env.NEXT_PUBLIC_FUJI_RPC_URL}`);
  console.log(`- Platform Fee: ${platformFeeBps} bps (${(platformFeeBps / 100).toFixed(2)}%)`);
  console.log();
  console.log('✅ Seaport is configured and ready for integration!');
  process.exit(0);
}
