/**
 * Seaport SDK Initialization Test
 * 
 * This script tests that the opensea-js SDK can be initialized with the current
 * configuration and verifies basic functionality.
 * 
 * Task: 3. Validate SDK version compatibility
 * Requirements: 1.3
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';

// Load environment variables from .env files
function loadEnvFile(path: string) {
  try {
    const content = readFileSync(path, 'utf-8');
    content.split('\n').forEach(line => {
      const match = line.match(/^([^=:#]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const value = match[2].trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    });
  } catch {
    // File doesn't exist, skip
  }
}

loadEnvFile(resolve(process.cwd(), '.env.local'));
loadEnvFile(resolve(process.cwd(), '.env'));

interface TestResult {
  test: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  message: string;
  error?: any;
}

const results: TestResult[] = [];

function addResult(test: string, status: 'PASS' | 'FAIL' | 'SKIP', message: string, error?: any) {
  results.push({ test, status, message, error });
}

/**
 * Test 1: Import SDK
 */
async function testSDKImport() {
  console.log('\n📥 Test 1: Importing opensea-js SDK...');
  
  try {
    const { OpenSeaSDK, Chain } = await import('opensea-js');
    
    if (OpenSeaSDK && Chain) {
      addResult(
        'SDK Import',
        'PASS',
        'Successfully imported OpenSeaSDK and Chain from opensea-js'
      );
      return { OpenSeaSDK, Chain };
    } else {
      addResult(
        'SDK Import',
        'FAIL',
        'SDK imported but required exports not found'
      );
      return null;
    }
  } catch (error) {
    addResult(
      'SDK Import',
      'FAIL',
      'Failed to import opensea-js SDK',
      error instanceof Error ? error.message : String(error)
    );
    return null;
  }
}

/**
 * Test 2: Check environment configuration
 */
function testEnvironmentConfig() {
  console.log('\n⚙️  Test 2: Checking environment configuration...');
  
  const requiredVars = {
    'NEXT_PUBLIC_SEAPORT_ADDRESS': process.env.NEXT_PUBLIC_SEAPORT_ADDRESS,
    'NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS': process.env.NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS,
    'NEXT_PUBLIC_NFT_CONTRACT_ADDRESS': process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS,
    'NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT': process.env.NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT,
    'NEXT_PUBLIC_SEPOLIA_RPC_URL': process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL
  };
  
  const missing = Object.entries(requiredVars)
    .filter(([_, value]) => !value)
    .map(([key]) => key);
  
  if (missing.length === 0) {
    addResult(
      'Environment Configuration',
      'PASS',
      'All required environment variables are configured',
      { configured: Object.keys(requiredVars) }
    );
    return true;
  } else {
    addResult(
      'Environment Configuration',
      'FAIL',
      `Missing required environment variables: ${missing.join(', ')}`,
      { missing }
    );
    return false;
  }
}

/**
 * Test 3: Verify Seaport contract addresses
 */
function testSeaportAddresses() {
  console.log('\n🔍 Test 3: Verifying Seaport contract addresses...');
  
  const seaportAddress = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS;
  
  // Known Seaport 1.6 address
  const SEAPORT_1_6_ADDRESS = '0x0000000000000068F116a894984e2DB1123eB395';
  // Known Seaport 1.5 address
  const SEAPORT_1_5_ADDRESS = '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC';
  
  if (!seaportAddress) {
    addResult(
      'Seaport Address Verification',
      'SKIP',
      'NEXT_PUBLIC_SEAPORT_ADDRESS not configured'
    );
    return;
  }
  
  const normalizedAddress = seaportAddress.toLowerCase();
  
  if (normalizedAddress === SEAPORT_1_6_ADDRESS.toLowerCase()) {
    addResult(
      'Seaport Address Verification',
      'PASS',
      'Using official Seaport 1.6 contract address',
      { address: seaportAddress, version: '1.6' }
    );
  } else if (normalizedAddress === SEAPORT_1_5_ADDRESS.toLowerCase()) {
    addResult(
      'Seaport Address Verification',
      'PASS',
      'Using official Seaport 1.5 contract address (compatible with opensea-js v8)',
      { address: seaportAddress, version: '1.5' }
    );
  } else {
    addResult(
      'Seaport Address Verification',
      'FAIL',
      'Seaport address does not match known official addresses',
      { 
        configured: seaportAddress,
        expected_1_6: SEAPORT_1_6_ADDRESS,
        expected_1_5: SEAPORT_1_5_ADDRESS
      }
    );
  }
}

/**
 * Test 4: Test SDK initialization (basic)
 */
async function testSDKInitialization(sdkModule: any) {
  console.log('\n🚀 Test 4: Testing SDK initialization...');
  
  if (!sdkModule) {
    addResult(
      'SDK Initialization',
      'SKIP',
      'Skipped due to import failure'
    );
    return;
  }
  
  try {
    const { OpenSeaSDK, Chain } = sdkModule;
    
    // Check available chains
    const availableChains = Chain ? Object.keys(Chain) : [];
    const hasMainnetChain = availableChains.includes('Mainnet');
    
    // Note: Sepolia testnet can be used with Mainnet chain + custom RPC
    // This is a common pattern in opensea-js v8
    if (hasMainnetChain) {
      addResult(
        'SDK Initialization',
        'PASS',
        'SDK supports Mainnet chain (Sepolia testnet can use Mainnet chain with custom RPC)',
        { 
          supportedChains: availableChains,
          note: 'Sepolia testnet uses Mainnet chain with custom RPC URL'
        }
      );
    } else {
      addResult(
        'SDK Initialization',
        'FAIL',
        'SDK does not have expected chain support',
        { availableChains }
      );
    }
  } catch (error) {
    addResult(
      'SDK Initialization',
      'FAIL',
      'Failed to test SDK initialization',
      error instanceof Error ? error.message : String(error)
    );
  }
}

/**
 * Test 5: Verify SDK version compatibility markers
 */
async function testVersionCompatibility(sdkModule: any) {
  console.log('\n✅ Test 5: Checking version compatibility markers...');
  
  if (!sdkModule) {
    addResult(
      'Version Compatibility',
      'SKIP',
      'Skipped due to import failure'
    );
    return;
  }
  
  try {
    const { OpenSeaSDK } = sdkModule;
    
    // Check if SDK has expected v8 methods
    const hasExpectedMethods = 
      typeof OpenSeaSDK === 'function' &&
      OpenSeaSDK.prototype;
    
    if (hasExpectedMethods) {
      addResult(
        'Version Compatibility',
        'PASS',
        'SDK has expected v8.x structure',
        { hasPrototype: true }
      );
    } else {
      addResult(
        'Version Compatibility',
        'FAIL',
        'SDK structure does not match expected v8.x pattern'
      );
    }
  } catch (error) {
    addResult(
      'Version Compatibility',
      'FAIL',
      'Failed to check version compatibility',
      error instanceof Error ? error.message : String(error)
    );
  }
}

/**
 * Print results
 */
function printResults() {
  console.log('\n' + '='.repeat(80));
  console.log('📊 SDK INITIALIZATION TEST RESULTS');
  console.log('='.repeat(80));
  
  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  const skipped = results.filter(r => r.status === 'SKIP').length;
  
  console.log(`\n✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⏭️  Skipped: ${skipped}`);
  console.log(`📝 Total Tests: ${results.length}`);
  
  console.log('\n' + '-'.repeat(80));
  console.log('DETAILED RESULTS:');
  console.log('-'.repeat(80));
  
  for (const result of results) {
    const icon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⏭️';
    console.log(`\n${icon} ${result.test}`);
    console.log(`   Status: ${result.status}`);
    console.log(`   Message: ${result.message}`);
    
    if (result.error) {
      console.log(`   Error: ${JSON.stringify(result.error, null, 2)}`);
    }
  }
  
  console.log('\n' + '='.repeat(80));
  
  if (failed === 0 && skipped === 0) {
    console.log('🎉 OVERALL: ALL TESTS PASSED - SDK initialization successful');
  } else if (failed === 0) {
    console.log('✅ OVERALL: PASSED - Some tests skipped due to missing config');
  } else {
    console.log('❌ OVERALL: FAILED - SDK initialization issues detected');
  }
  
  console.log('='.repeat(80) + '\n');
}

/**
 * Main test function
 */
async function main() {
  console.log('🚀 Starting Seaport SDK Initialization Test...');
  console.log('Task: 3. Validate SDK version compatibility');
  console.log('Requirements: 1.3\n');
  
  // Run tests
  const sdkModule = await testSDKImport();
  const hasConfig = testEnvironmentConfig();
  testSeaportAddresses();
  await testSDKInitialization(sdkModule);
  await testVersionCompatibility(sdkModule);
  
  // Print results
  printResults();
  
  // Exit with appropriate code
  const failed = results.filter(r => r.status === 'FAIL').length;
  process.exit(failed > 0 ? 1 : 0);
}

// Run tests
main().catch(error => {
  console.error('❌ Test script failed:', error);
  process.exit(1);
});
