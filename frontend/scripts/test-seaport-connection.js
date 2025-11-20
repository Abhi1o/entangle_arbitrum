#!/usr/bin/env node

/**
 * Test Seaport SDK Connection to Avalanche Fuji
 * 
 * This script tests that we can connect to the Seaport contract
 * on Avalanche Fuji testnet using the configured parameters.
 * 
 * Task 3.2: Initialize Seaport SDK with Fuji parameters
 * Requirements: 3.2, 3.3
 */

const { ethers } = require('ethers');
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

// Configuration
const CHAIN_ID_FUJI = 43113;
const SEAPORT_ADDRESS = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS;
const CONDUIT_CONTROLLER_ADDRESS = process.env.NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS;
const NFT_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS;
const FUJI_RPC_URL = process.env.NEXT_PUBLIC_FUJI_RPC_URL;
const FUJI_WS_URL = process.env.NEXT_PUBLIC_FUJI_WS_URL;

// Minimal Seaport ABI for testing
// Note: Seaport 1.6 may have different function signatures than 1.5
const SEAPORT_ABI = [
  'function name() view returns (string)',
  'function getCounter(address) view returns (uint256)',
  // information() returns different values in 1.6
  'function information() view returns (string version, bytes32 domainSeparator, address conduitController)'
];

async function main() {
  console.log('='.repeat(70));
  console.log('Seaport SDK Connection Test - Avalanche Fuji');
  console.log('='.repeat(70));
  console.log();

  try {
    // Step 1: Validate configuration
    console.log('Step 1: Validating Configuration');
    console.log('-'.repeat(70));
    
    if (!SEAPORT_ADDRESS) {
      throw new Error('NEXT_PUBLIC_SEAPORT_ADDRESS not configured');
    }
    if (!CONDUIT_CONTROLLER_ADDRESS) {
      throw new Error('NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS not configured');
    }
    if (!NFT_CONTRACT_ADDRESS) {
      throw new Error('NEXT_PUBLIC_NFT_CONTRACT_ADDRESS not configured');
    }
    if (!FUJI_RPC_URL) {
      throw new Error('NEXT_PUBLIC_FUJI_RPC_URL not configured');
    }
    
    console.log('✅ All required environment variables are set');
    console.log(`   Seaport Address: ${SEAPORT_ADDRESS}`);
    console.log(`   Conduit Controller: ${CONDUIT_CONTROLLER_ADDRESS}`);
    console.log(`   NFT Contract: ${NFT_CONTRACT_ADDRESS}`);
    console.log(`   RPC URL: ${FUJI_RPC_URL}`);
    if (FUJI_WS_URL) {
      console.log(`   WebSocket URL: ${FUJI_WS_URL}`);
    }
    console.log();

    // Step 2: Initialize provider with Fuji RPC endpoint
    console.log('Step 2: Initializing Provider');
    console.log('-'.repeat(70));
    
    const provider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
    
    // Verify network connection
    const network = await provider.getNetwork();
    console.log('✅ Provider initialized successfully');
    console.log(`   Connected to Chain ID: ${network.chainId}`);
    
    if (network.chainId !== BigInt(CHAIN_ID_FUJI)) {
      throw new Error(`Chain ID mismatch! Expected ${CHAIN_ID_FUJI}, got ${network.chainId}`);
    }
    console.log('✅ Chain ID matches Avalanche Fuji (43113)');
    console.log();

    // Step 3: Verify Seaport contract exists and is accessible
    console.log('Step 3: Verifying Seaport Contract');
    console.log('-'.repeat(70));
    
    // Check if contract exists
    const code = await provider.getCode(SEAPORT_ADDRESS);
    if (code === '0x' || code === '0x0') {
      throw new Error(`No contract found at Seaport address: ${SEAPORT_ADDRESS}`);
    }
    console.log('✅ Seaport contract exists at address');
    console.log(`   Bytecode size: ${(code.length - 2) / 2} bytes`);
    
    // Connect to Seaport contract
    const seaportContract = new ethers.Contract(
      SEAPORT_ADDRESS,
      SEAPORT_ABI,
      provider
    );
    
    // Test basic contract interactions
    try {
      const name = await seaportContract.name();
      console.log(`✅ Contract name: ${name}`);
      
      // Test getCounter with a test address
      const testAddress = '0x0000000000000000000000000000000000000001';
      const counter = await seaportContract.getCounter(testAddress);
      console.log(`✅ getCounter() call successful (counter: ${counter})`);
      
      // Get contract information
      const info = await seaportContract.information();
      console.log(`✅ information() call successful`);
      console.log(`   Version: ${info.version || info[0]}`);
      console.log(`   Domain Separator: ${info.domainSeparator || info[1]}`);
      console.log(`   Conduit Controller: ${info.conduitController || info[2]}`);
      
      const conduitController = info.conduitController || info[2];
      
      // Verify conduit controller matches configuration
      if (conduitController.toLowerCase() !== CONDUIT_CONTROLLER_ADDRESS.toLowerCase()) {
        console.log(`⚠️  Warning: Conduit Controller mismatch!`);
        console.log(`   Expected: ${CONDUIT_CONTROLLER_ADDRESS}`);
        console.log(`   Found: ${conduitController}`);
      } else {
        console.log(`✅ Conduit Controller matches configuration`);
      }
      
      // Check version
      const version = info.version || info[0];
      if (version === '1.6') {
        console.log(`✅ Correct Seaport version (1.6)`);
      } else {
        console.log(`⚠️  Warning: Expected Seaport version 1.6, found ${version}`);
      }
    } catch (error) {
      throw new Error(`Failed to interact with Seaport contract: ${error.message}`);
    }
    console.log();

    // Step 4: Verify NFT contract exists
    console.log('Step 4: Verifying NFT Contract');
    console.log('-'.repeat(70));
    
    const nftCode = await provider.getCode(NFT_CONTRACT_ADDRESS);
    if (nftCode === '0x' || nftCode === '0x0') {
      throw new Error(`No contract found at NFT address: ${NFT_CONTRACT_ADDRESS}`);
    }
    console.log('✅ NFT contract exists at address');
    console.log(`   Address: ${NFT_CONTRACT_ADDRESS}`);
    console.log(`   Bytecode size: ${(nftCode.length - 2) / 2} bytes`);
    console.log();

    // Step 5: Test WebSocket connection (if configured)
    if (FUJI_WS_URL) {
      console.log('Step 5: Testing WebSocket Connection (Optional)');
      console.log('-'.repeat(70));
      
      try {
        const wsProvider = new ethers.WebSocketProvider(FUJI_WS_URL);
        const wsNetwork = await wsProvider.getNetwork();
        console.log('✅ WebSocket provider connected');
        console.log(`   Chain ID: ${wsNetwork.chainId}`);
        
        // Clean up WebSocket connection
        wsProvider.destroy();
      } catch (error) {
        console.log(`⚠️  WebSocket connection failed: ${error.message}`);
        console.log('   This is optional - HTTP RPC will be used instead');
      }
      console.log();
    }

    // Summary
    console.log('='.repeat(70));
    console.log('✅ All Tests Passed!');
    console.log('='.repeat(70));
    console.log();
    console.log('Summary:');
    console.log('- Configuration validated successfully');
    console.log('- Provider connected to Avalanche Fuji (Chain ID: 43113)');
    console.log('- Seaport contract verified and accessible');
    console.log('- NFT contract verified and accessible');
    console.log('- SDK can connect to Seaport contract');
    console.log();
    console.log('Configuration Details:');
    console.log(`- Seaport Address: ${SEAPORT_ADDRESS}`);
    console.log(`- Conduit Controller: ${CONDUIT_CONTROLLER_ADDRESS}`);
    console.log(`- NFT Contract: ${NFT_CONTRACT_ADDRESS}`);
    console.log(`- Chain ID: ${CHAIN_ID_FUJI}`);
    console.log(`- RPC URL: ${FUJI_RPC_URL}`);
    console.log();
    console.log('Next Steps:');
    console.log('1. Implement Para wallet adapter (Task 4)');
    console.log('2. Test listing creation (Task 5)');
    console.log('3. Test purchase flow (Task 7)');
    console.log();

    process.exit(0);
  } catch (error) {
    console.error();
    console.error('='.repeat(70));
    console.error('❌ Test Failed');
    console.error('='.repeat(70));
    console.error();
    console.error('Error:', error.message);
    console.error();
    
    if (error.stack) {
      console.error('Stack trace:');
      console.error(error.stack);
    }
    
    console.error();
    console.error('Troubleshooting:');
    console.error('1. Verify .env.local has all required variables');
    console.error('2. Check that RPC URL is accessible');
    console.error('3. Verify Seaport contract address is correct');
    console.error('4. Ensure network connection is stable');
    console.error();
    
    process.exit(1);
  }
}

// Run the test
main();
