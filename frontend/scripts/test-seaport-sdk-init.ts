/**
 * Test Seaport SDK Initialization with Fuji Parameters
 * 
 * This script tests that the Seaport SDK can be properly initialized
 * with Avalanche Fuji testnet parameters and can connect to the Seaport contract.
 * 
 * Task 3.2: Initialize Seaport SDK with Fuji parameters
 * Requirements: 3.2, 3.3
 */

import * as fs from 'fs';
import * as path from 'path';
import { ethers } from 'ethers';
import { getSeaportConfig } from '../lib/seaport-config';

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

// Minimal Seaport ABI for testing connection
const SEAPORT_ABI = [
  'function name() view returns (string)',
  'function version() view returns (string)',
  'function information() view returns (string, bytes32, address, uint256)',
  'function getCounter(address) view returns (uint256)'
];

async function main() {
  console.log('='.repeat(70));
  console.log('Seaport SDK Initialization Test - Arbitrum Sepolia');
  console.log('='.repeat(70));
  console.log();

  try {
    // Step 1: Load Seaport configuration
    console.log('Step 1: Loading Seaport Configuration');
    console.log('-'.repeat(70));
    
    const config = getSeaportConfig('arbitrumSepolia');
    
    console.log('✅ Configuration loaded successfully');
    console.log(`   Network: ${config.network.name}`);
    console.log(`   Chain ID: ${config.network.chainId}`);
    console.log(`   RPC URL: ${config.network.rpcUrl}`);
    console.log(`   Seaport Address: ${config.seaportAddress}`);
    console.log(`   Conduit Controller: ${config.conduitControllerAddress}`);
    console.log(`   NFT Contract: ${config.nftContractAddress}`);
    console.log(`   Platform Fee: ${config.platformFeeBps} bps (${(config.platformFeeBps / 100).toFixed(2)}%)`);
    console.log();

    // Step 2: Initialize provider with correct RPC endpoint
    console.log('Step 2: Initializing Provider');
    console.log('-'.repeat(70));
    
    const provider = new ethers.JsonRpcProvider(config.network.rpcUrl);
    
    // Verify network connection
    const network = await provider.getNetwork();
    console.log('✅ Provider initialized successfully');
    console.log(`   Connected to Chain ID: ${network.chainId}`);
    console.log(`   Network Name: ${network.name || 'Unknown'}`);
    
    if (network.chainId !== BigInt(config.network.chainId)) {
      throw new Error(`Chain ID mismatch! Expected ${config.network.chainId}, got ${network.chainId}`);
    }
    console.log('✅ Chain ID matches configuration (421614)');
    console.log();

    // Step 3: Verify SDK can connect to Seaport contract
    console.log('Step 3: Verifying Seaport Contract Connection');
    console.log('-'.repeat(70));
    
    // Check if contract exists
    const code = await provider.getCode(config.seaportAddress);
    if (code === '0x' || code === '0x0') {
      throw new Error(`No contract found at Seaport address: ${config.seaportAddress}`);
    }
    console.log('✅ Seaport contract exists at address');
    console.log(`   Bytecode size: ${(code.length - 2) / 2} bytes`);
    
    // Connect to Seaport contract
    const seaportContract = new ethers.Contract(
      config.seaportAddress,
      SEAPORT_ABI,
      provider
    );
    
    // Test basic contract interaction
    try {
      const name = await seaportContract.name();
      console.log(`✅ Contract name: ${name}`);
      
      const version = await seaportContract.version();
      console.log(`✅ Contract version: ${version}`);
      
      if (version !== '1.6') {
        console.log(`⚠️  Warning: Expected Seaport version 1.6, found ${version}`);
      }
      
      // Test getCounter with a test address
      const testAddress = '0x0000000000000000000000000000000000000001';
      const counter = await seaportContract.getCounter(testAddress);
      console.log(`✅ getCounter() call successful (counter: ${counter})`);
      
      // Get contract information
      const info = await seaportContract.information();
      console.log(`✅ information() call successful`);
      console.log(`   Version: ${info[0]}`);
      console.log(`   Domain Separator: ${info[1]}`);
      console.log(`   Conduit Controller: ${info[2]}`);
      
      // Verify conduit controller matches configuration
      if (info[2].toLowerCase() !== config.conduitControllerAddress.toLowerCase()) {
        console.log(`⚠️  Warning: Conduit Controller mismatch!`);
        console.log(`   Expected: ${config.conduitControllerAddress}`);
        console.log(`   Found: ${info[2]}`);
      } else {
        console.log(`✅ Conduit Controller matches configuration`);
      }
    } catch (error: any) {
      throw new Error(`Failed to interact with Seaport contract: ${error.message}`);
    }
    console.log();

    // Step 4: Verify NFT contract exists
    console.log('Step 4: Verifying NFT Contract');
    console.log('-'.repeat(70));
    
    const nftCode = await provider.getCode(config.nftContractAddress);
    if (nftCode === '0x' || nftCode === '0x0') {
      throw new Error(`No contract found at NFT address: ${config.nftContractAddress}`);
    }
    console.log('✅ NFT contract exists at address');
    console.log(`   Address: ${config.nftContractAddress}`);
    console.log(`   Bytecode size: ${(nftCode.length - 2) / 2} bytes`);
    console.log();

    // Step 5: Test WebSocket connection (if configured)
    if (config.network.wsUrl) {
      console.log('Step 5: Testing WebSocket Connection (Optional)');
      console.log('-'.repeat(70));
      
      try {
        const wsProvider = new ethers.WebSocketProvider(config.network.wsUrl);
        const wsNetwork = await wsProvider.getNetwork();
        console.log('✅ WebSocket provider connected');
        console.log(`   Chain ID: ${wsNetwork.chainId}`);
        
        // Clean up WebSocket connection
        wsProvider.destroy();
      } catch (error: any) {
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
    console.log('- Seaport configuration loaded successfully');
    console.log('- Provider connected to Arbitrum Sepolia (Chain ID: 421614)');
    console.log('- Seaport contract verified and accessible');
    console.log('- NFT contract verified and accessible');
    console.log('- SDK is ready for integration');
    console.log();
    console.log('Next Steps:');
    console.log('1. Implement Para wallet adapter (Task 4)');
    console.log('2. Test listing creation (Task 5)');
    console.log('3. Test purchase flow (Task 7)');
    console.log();

    process.exit(0);
  } catch (error: any) {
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
