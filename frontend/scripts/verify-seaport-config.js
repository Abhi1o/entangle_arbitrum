#!/usr/bin/env node

/**
 * Seaport Configuration Verification Script
 * 
 * This script verifies that the Seaport configuration is properly set up
 * and all required environment variables are configured correctly.
 */

const path = require('path');
const fs = require('fs');

console.log('🌊 Verifying Seaport Configuration...\n');

// Check if .env.local exists
const envPath = path.join(__dirname, '..', '.env.local');
if (!fs.existsSync(envPath)) {
  console.error('❌ .env.local file not found!');
  console.log('   Please create .env.local from .env.example');
  process.exit(1);
}

// Load environment variables from .env.local
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith('#')) {
    const [key, ...valueParts] = trimmed.split('=');
    if (key && valueParts.length > 0) {
      envVars[key.trim()] = valueParts.join('=').trim();
    }
  }
});

// Set environment variables
Object.keys(envVars).forEach(key => {
  if (!process.env[key]) {
    process.env[key] = envVars[key];
  }
});

// Required Seaport environment variables
const requiredVars = [
  'NEXT_PUBLIC_SEAPORT_ADDRESS',
  'NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS',
  'NEXT_PUBLIC_PLATFORM_FEE_BPS',
  'NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT',
];

// Check required variables
let hasErrors = false;
console.log('📋 Checking Required Environment Variables:\n');

requiredVars.forEach(varName => {
  const value = process.env[varName];
  if (!value) {
    console.error(`❌ ${varName}: Missing`);
    hasErrors = true;
  } else {
    console.log(`✅ ${varName}: ${value}`);
  }
});

console.log('\n📋 Checking Optional Environment Variables:\n');

// Optional variables
const optionalVars = [
  'NEXT_PUBLIC_FUJI_RPC_URL',
  'NEXT_PUBLIC_AVALANCHE_RPC_URL',
  'NEXT_PUBLIC_FUJI_WS_URL',
  'NEXT_PUBLIC_AVALANCHE_WS_URL',
  'NEXT_PUBLIC_FUJI_EXPLORER_URL',
  'NEXT_PUBLIC_AVALANCHE_EXPLORER_URL',
];

optionalVars.forEach(varName => {
  const value = process.env[varName];
  if (value) {
    console.log(`✅ ${varName}: ${value}`);
  } else {
    console.log(`⚠️  ${varName}: Not set (optional)`);
  }
});

// Validate Seaport addresses
console.log('\n🔍 Validating Seaport Addresses:\n');

const seaportAddress = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS;
const conduitControllerAddress = process.env.NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS;
const platformFeeRecipient = process.env.NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT;

const ethAddressRegex = /^0x[a-fA-F0-9]{40}$/;

// Validate Seaport address
if (seaportAddress) {
  if (ethAddressRegex.test(seaportAddress)) {
    console.log(`✅ Seaport address format is valid`);
    if (seaportAddress === '0x0000000000000068F116a894984e2DB1123eB395') {
      console.log(`✅ Using canonical Seaport 1.6 address`);
    } else {
      console.warn(`⚠️  Non-canonical Seaport address detected`);
    }
  } else {
    console.error(`❌ Seaport address format is invalid`);
    hasErrors = true;
  }
}

// Validate ConduitController address
if (conduitControllerAddress) {
  if (ethAddressRegex.test(conduitControllerAddress)) {
    console.log(`✅ ConduitController address format is valid`);
    if (conduitControllerAddress === '0x00000000F9490004C11Cef243f5400493c00Ad63') {
      console.log(`✅ Using canonical ConduitController address`);
    } else {
      console.warn(`⚠️  Non-canonical ConduitController address detected`);
    }
  } else {
    console.error(`❌ ConduitController address format is invalid`);
    hasErrors = true;
  }
}

// Validate platform fee recipient
if (platformFeeRecipient) {
  if (ethAddressRegex.test(platformFeeRecipient)) {
    console.log(`✅ Platform fee recipient address format is valid`);
    if (platformFeeRecipient === '0x0000000000000000000000000000000000000000') {
      console.warn(`⚠️  Platform fee recipient is zero address (update for production)`);
    }
  } else {
    console.error(`❌ Platform fee recipient address format is invalid`);
    hasErrors = true;
  }
}

// Validate platform fee
console.log('\n💰 Validating Platform Fee:\n');

const platformFeeBps = parseInt(process.env.NEXT_PUBLIC_PLATFORM_FEE_BPS || '0', 10);
if (isNaN(platformFeeBps)) {
  console.error(`❌ Platform fee BPS is not a valid number`);
  hasErrors = true;
} else if (platformFeeBps < 0 || platformFeeBps > 10000) {
  console.error(`❌ Platform fee BPS must be between 0 and 10000 (0-100%)`);
  hasErrors = true;
} else {
  const feePercent = (platformFeeBps / 100).toFixed(2);
  console.log(`✅ Platform fee: ${platformFeeBps} bps (${feePercent}%)`);
}

// Validate RPC URLs
console.log('\n🌐 Validating Network URLs:\n');

const fujiRpcUrl = process.env.NEXT_PUBLIC_FUJI_RPC_URL;
const avalancheRpcUrl = process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL;

if (fujiRpcUrl) {
  try {
    new URL(fujiRpcUrl);
    console.log(`✅ Fuji RPC URL format is valid`);
  } catch {
    console.error(`❌ Fuji RPC URL format is invalid: ${fujiRpcUrl}`);
    hasErrors = true;
  }
}

if (avalancheRpcUrl) {
  try {
    new URL(avalancheRpcUrl);
    console.log(`✅ Avalanche RPC URL format is valid`);
  } catch {
    console.error(`❌ Avalanche RPC URL format is invalid: ${avalancheRpcUrl}`);
    hasErrors = true;
  }
}

// Validate WebSocket URLs
const fujiWsUrl = process.env.NEXT_PUBLIC_FUJI_WS_URL;
const avalancheWsUrl = process.env.NEXT_PUBLIC_AVALANCHE_WS_URL;

if (fujiWsUrl) {
  if (fujiWsUrl.startsWith('ws://') || fujiWsUrl.startsWith('wss://')) {
    try {
      new URL(fujiWsUrl);
      console.log(`✅ Fuji WebSocket URL format is valid`);
    } catch {
      console.error(`❌ Fuji WebSocket URL format is invalid: ${fujiWsUrl}`);
      hasErrors = true;
    }
  } else {
    console.error(`❌ Fuji WebSocket URL must start with 'ws://' or 'wss://'`);
    hasErrors = true;
  }
}

if (avalancheWsUrl) {
  if (avalancheWsUrl.startsWith('ws://') || avalancheWsUrl.startsWith('wss://')) {
    try {
      new URL(avalancheWsUrl);
      console.log(`✅ Avalanche WebSocket URL format is valid`);
    } catch {
      console.error(`❌ Avalanche WebSocket URL format is invalid: ${avalancheWsUrl}`);
      hasErrors = true;
    }
  } else {
    console.error(`❌ Avalanche WebSocket URL must start with 'ws://' or 'wss://'`);
    hasErrors = true;
  }
}

// Summary
console.log('\n' + '='.repeat(60));
if (hasErrors) {
  console.error('\n❌ Seaport configuration has errors!');
  console.log('\n📝 Please fix the errors above and try again.');
  console.log('   See .env.local for configuration examples.\n');
  process.exit(1);
} else {
  console.log('\n✅ Seaport configuration is valid!');
  console.log('\n🎉 You can now use Seaport marketplace features.\n');
  process.exit(0);
}
