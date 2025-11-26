#!/usr/bin/env tsx
/**
 * L2 Block Number Verification Script
 * 
 * This script tests different methods of retrieving block numbers on Arbitrum
 * to verify we're getting L2 block numbers (not L1).
 * 
 * Expected Results on Arbitrum Sepolia:
 * - L2 block number: ~9-10M (< 20M)
 * - L1 block number: ~218M+ (> 200M)
 * 
 * Usage:
 *   npx tsx frontend/scripts/verify-l2-block-numbers.ts
 */

import { createPublicClient, http } from 'viem';
import { arbitrumSepolia } from 'viem/chains';

async function verifyL2BlockNumbers() {
  console.log('🔍 L2 Block Number Verification Script');
  console.log('=====================================\n');

  const rpcUrl = process.env.NEXT_PUBLIC_ARBITRUM_SEPOLIA_RPC_URL;
  
  if (!rpcUrl) {
    console.error('❌ Error: NEXT_PUBLIC_ARBITRUM_SEPOLIA_RPC_URL not found in environment');
    console.error('Please set this in your .env.local file');
    process.exit(1);
  }

  console.log('📡 RPC URL:', rpcUrl);
  console.log('🌐 Network: Arbitrum Sepolia\n');

  const client = createPublicClient({
    chain: arbitrumSepolia,
    transport: http(rpcUrl)
  });

  console.log('🔍 Testing different methods to get block numbers...\n');

  try {
    // Method 1: getBlockNumber (may return L1)
    console.log('Method 1: client.getBlockNumber()');
    const method1Start = Date.now();
    const method1 = await client.getBlockNumber();
    const method1Time = Date.now() - method1Start;
    console.log('  Result:', method1.toString());
    console.log('  Time:', method1Time, 'ms');
    console.log('  Type:', method1 > 200000000n ? '⚠️  L1 Block Number (>200M)' : '✅ L2 Block Number (<20M)');
    console.log();

    // Method 2: getBlock with latest (should return L2)
    console.log('Method 2: client.getBlock({ blockTag: "latest" })');
    const method2Start = Date.now();
    const block = await client.getBlock({ blockTag: 'latest' });
    const method2Time = Date.now() - method2Start;
    console.log('  Block Number:', block.number.toString());
    console.log('  Block Hash:', block.hash);
    console.log('  Block Timestamp:', new Date(Number(block.timestamp) * 1000).toISOString());
    console.log('  Time:', method2Time, 'ms');
    console.log('  Type:', block.number > 200000000n ? '⚠️  L1 Block Number (>200M)' : '✅ L2 Block Number (<20M)');
    console.log();

    // Method 3: eth_blockNumber RPC call (should return L2)
    console.log('Method 3: client.request({ method: "eth_blockNumber" })');
    const method3Start = Date.now();
    const method3Raw = await client.request({ method: 'eth_blockNumber' });
    const method3 = BigInt(method3Raw);
    const method3Time = Date.now() - method3Start;
    console.log('  Result:', method3.toString());
    console.log('  Time:', method3Time, 'ms');
    console.log('  Type:', method3 > 200000000n ? '⚠️  L1 Block Number (>200M)' : '✅ L2 Block Number (<20M)');
    console.log();

    // Comparison
    console.log('📊 Comparison:');
    console.log('=====================================');
    console.log('Method 1 (getBlockNumber):', method1.toString());
    console.log('Method 2 (getBlock.number):', block.number.toString());
    console.log('Method 3 (eth_blockNumber):', method3.toString());
    console.log();
    console.log('Difference (Method 1 - Method 2):', (method1 - block.number).toString(), 'blocks');
    console.log('Difference (Method 2 - Method 3):', (block.number - method3).toString(), 'blocks');
    console.log();

    // Determine which methods return L2
    console.log('🎯 Recommendations:');
    console.log('=====================================');
    
    if (method1 > 200000000n) {
      console.log('❌ Method 1 (getBlockNumber) returns L1 block number - DO NOT USE');
    } else {
      console.log('✅ Method 1 (getBlockNumber) returns L2 block number - SAFE TO USE');
    }

    if (block.number < 20000000n) {
      console.log('✅ Method 2 (getBlock) returns L2 block number - RECOMMENDED');
    } else {
      console.log('❌ Method 2 (getBlock) returns L1 block number - DO NOT USE');
    }

    if (method3 < 20000000n) {
      console.log('✅ Method 3 (eth_blockNumber) returns L2 block number - SAFE TO USE');
    } else {
      console.log('❌ Method 3 (eth_blockNumber) returns L1 block number - DO NOT USE');
    }

    console.log();
    console.log('💡 For Arbitrum networks, use Method 2 (getBlock) to ensure L2 block numbers');
    console.log();

    // Test with contract
    console.log('🔍 Testing with MeetingAuction contract...');
    const contractAddress = process.env.NEXT_PUBLIC_ARBITRUM_SEPOLIA_CONTRACT_ADDRESS;
    
    if (contractAddress) {
      console.log('📋 Contract Address:', contractAddress);
      
      // Try to read auctionCounter
      try {
        const auctionCounter = await client.readContract({
          address: contractAddress as `0x${string}`,
          abi: [{
            name: 'auctionCounter',
            type: 'function',
            stateMutability: 'view',
            inputs: [],
            outputs: [{ type: 'uint256' }]
          }],
          functionName: 'auctionCounter'
        });
        console.log('✅ Contract accessible, auction counter:', auctionCounter.toString());
      } catch (error) {
        console.log('⚠️  Could not read from contract:', error instanceof Error ? error.message : 'Unknown error');
      }
    } else {
      console.log('⚠️  Contract address not found in environment');
    }

    console.log();
    console.log('✅ Verification complete!');

  } catch (error) {
    console.error('❌ Error during verification:', error);
    process.exit(1);
  }
}

// Run the verification
verifyL2BlockNumbers().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
