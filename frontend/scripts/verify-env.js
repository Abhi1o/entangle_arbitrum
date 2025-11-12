#!/usr/bin/env node

/**
 * Environment Variable Verification Script
 * 
 * This script verifies that all required environment variables are properly set
 * and provides helpful feedback for any issues.
 * 
 * Usage:
 *   node scripts/verify-env.js
 *   npm run verify-env
 */

const fs = require('fs');
const path = require('path');

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

// Required environment variables
const REQUIRED_VARS = [
  'NEXT_PUBLIC_PARA_API_KEY',
  'NEXT_PUBLIC_BACKEND_URL',
  'NEXT_PUBLIC_AVALANCHE_RPC_URL',
  'NEXT_PUBLIC_FUJI_RPC_URL',
  'NEXT_PUBLIC_BETA_CONTRACT_ADDRESS',
  'NEXT_PUBLIC_BETA_CREATOR_TOKEN',
  'NEXT_PUBLIC_BETA_POOL_MANAGER',
];

// Optional environment variables
const OPTIONAL_VARS = [
  'NEXT_PUBLIC_FUJI_EXPLORER_URL',
  'NEXT_PUBLIC_AVALANCHE_EXPLORER_URL',
  'NEXT_PUBLIC_IPFS_GATEWAY',
  'NEXT_PUBLIC_ANALYTICS_ID',
  'NEXT_PUBLIC_SENTRY_DSN',
  'NEXT_PUBLIC_LOGROCKET_APP_ID',
  'NEXT_PUBLIC_ANALYTICS_ENDPOINT',
  'NEXT_PUBLIC_USE_OPTIMIZED_COMPONENTS',
];

/**
 * Load environment variables from .env.local
 */
function loadEnvFile() {
  const envPath = path.join(__dirname, '..', '.env.local');
  
  if (!fs.existsSync(envPath)) {
    return null;
  }
  
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const env = {};
  
  envContent.split('\n').forEach(line => {
    // Skip comments and empty lines
    if (line.trim().startsWith('#') || !line.trim()) {
      return;
    }
    
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      env[key] = value;
    }
  });
  
  return env;
}

/**
 * Validate URL format
 */
function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate Ethereum address format
 */
function isValidEthereumAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Print colored message
 */
function print(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Main verification function
 */
function verifyEnvironment() {
  print('\n🔍 Verifying Environment Configuration\n', 'cyan');
  
  // Check if .env.local exists
  const env = loadEnvFile();
  
  if (!env) {
    print('❌ .env.local file not found!', 'red');
    print('\n📝 Please create .env.local from .env.example:', 'yellow');
    print('   cp .env.example .env.local\n', 'yellow');
    process.exit(1);
  }
  
  let hasErrors = false;
  let hasWarnings = false;
  
  // Check required variables
  print('Required Variables:', 'blue');
  const missingRequired = [];
  
  REQUIRED_VARS.forEach(varName => {
    const value = env[varName];
    
    if (!value) {
      print(`  ❌ ${varName} - MISSING`, 'red');
      missingRequired.push(varName);
      hasErrors = true;
    } else {
      print(`  ✅ ${varName} - Set`, 'green');
      
      // Validate format
      if (varName.includes('URL') && !isValidUrl(value)) {
        print(`     ⚠️  Invalid URL format: ${value}`, 'yellow');
        hasWarnings = true;
      }
      
      if (varName.includes('ADDRESS') || varName.includes('TOKEN') || varName.includes('MANAGER')) {
        if (!isValidEthereumAddress(value)) {
          print(`     ⚠️  Invalid Ethereum address format: ${value}`, 'yellow');
          hasWarnings = true;
        }
      }
    }
  });
  
  // Check optional variables
  print('\nOptional Variables:', 'blue');
  OPTIONAL_VARS.forEach(varName => {
    const value = env[varName];
    
    if (!value) {
      print(`  ⚪ ${varName} - Not set (optional)`, 'reset');
    } else {
      print(`  ✅ ${varName} - Set`, 'green');
      
      // Validate format
      if (varName.includes('URL') && !isValidUrl(value)) {
        print(`     ⚠️  Invalid URL format: ${value}`, 'yellow');
        hasWarnings = true;
      }
    }
  });
  
  // Summary
  print('\n' + '='.repeat(60), 'cyan');
  
  if (hasErrors) {
    print('\n❌ Configuration has errors!', 'red');
    
    if (missingRequired.length > 0) {
      print('\nMissing required variables:', 'red');
      missingRequired.forEach(varName => {
        print(`  - ${varName}`, 'red');
      });
      
      print('\n📝 Please add these variables to your .env.local file.', 'yellow');
      print('   See .env.example or docs/ENVIRONMENT_VARIABLES.md for details.\n', 'yellow');
    }
    
    process.exit(1);
  } else if (hasWarnings) {
    print('\n⚠️  Configuration has warnings', 'yellow');
    print('   Please review the warnings above and fix any invalid formats.\n', 'yellow');
    process.exit(0);
  } else {
    print('\n✅ All environment variables are properly configured!', 'green');
    print('   Your application is ready to run.\n', 'green');
    process.exit(0);
  }
}

// Run verification
try {
  verifyEnvironment();
} catch (error) {
  print(`\n❌ Error during verification: ${error.message}`, 'red');
  process.exit(1);
}
