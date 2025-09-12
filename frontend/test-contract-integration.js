/**
 * Test script to verify contract integration
 * Run with: node test-contract-integration.js
 */

const { createPublicClient, http } = require('viem');
const { avalancheFuji } = require('viem/chains');

// Contract configuration
const CONTRACT_ADDRESS = '0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC';
const RPC_URL = 'https://api.avax-test.network/ext/bc/C/rpc';

// Create public client
const publicClient = createPublicClient({
  chain: avalancheFuji,
  transport: http(RPC_URL)
});

// Contract ABI (minimal for testing)
const CONTRACT_ABI = [
  {
    inputs: [],
    name: 'auctionCounter',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function'
  },
  {
    inputs: [],
    name: 'platformFee',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function'
  },
  {
    inputs: [],
    name: 'owner',
    outputs: [{ name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function'
  },
  {
    inputs: [{ name: '_auctionId', type: 'uint256' }],
    name: 'getAuction',
    outputs: [
      {
        components: [
          { name: 'id', type: 'uint256' },
          { name: 'host', type: 'address' },
          { name: 'startBlock', type: 'uint256' },
          { name: 'endBlock', type: 'uint256' },
          { name: 'reservePrice', type: 'uint256' },
          { name: 'highestBid', type: 'uint256' },
          { name: 'highestBidder', type: 'address' },
          { name: 'meetingMetadataIPFS', type: 'string' },
          { name: 'hostTwitterId', type: 'string' },
          { name: 'ended', type: 'bool' },
          { name: 'meetingScheduled', type: 'bool' },
          { name: 'duration', type: 'uint256' },
          { name: 'nftTokenId', type: 'uint256' },
          { name: 'sellerName', type: 'string' },
          { name: 'eventName', type: 'string' },
          { name: 'eventDate', type: 'uint256' },
          { name: 'eventStartTime', type: 'uint256' },
          { name: 'eventEndTime', type: 'uint256' },
          { name: 'profilePicture', type: 'string' }
        ],
        name: '',
        type: 'tuple'
      }
    ],
    stateMutability: 'view',
    type: 'function'
  }
];

async function testContractIntegration() {
  console.log('🧪 Testing Contract Integration...\n');
  
  try {
    // Test 1: Get contract owner
    console.log('1️⃣ Testing contract owner...');
    const owner = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'owner'
    });
    console.log(`   ✅ Owner: ${owner}`);
    
    // Test 2: Get platform fee
    console.log('\n2️⃣ Testing platform fee...');
    const platformFee = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'platformFee'
    });
    console.log(`   ✅ Platform Fee: ${platformFee} basis points (${Number(platformFee) / 100}%)`);
    
    // Test 3: Get auction counter
    console.log('\n3️⃣ Testing auction counter...');
    const auctionCounter = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'auctionCounter'
    });
    console.log(`   ✅ Auction Counter: ${auctionCounter}`);
    
    // Test 4: Test getAuction function (should return empty auction for ID 0)
    console.log('\n4️⃣ Testing getAuction function...');
    try {
      const auction = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: 'getAuction',
        args: [0n]
      });
      console.log(`   ✅ Auction 0 retrieved successfully`);
      console.log(`   📊 Auction ID: ${auction.id}`);
      console.log(`   📊 Host: ${auction.host}`);
      console.log(`   📊 Ended: ${auction.ended}`);
    } catch (error) {
      console.log(`   ⚠️  getAuction test failed (expected for non-existent auction): ${error.message}`);
    }
    
    console.log('\n🎉 Contract integration test completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`   • Contract Address: ${CONTRACT_ADDRESS}`);
    console.log(`   • Network: Avalanche Fuji Testnet`);
    console.log(`   • RPC URL: ${RPC_URL}`);
    console.log(`   • Owner: ${owner}`);
    console.log(`   • Platform Fee: ${Number(platformFee) / 100}%`);
    console.log(`   • Total Auctions: ${auctionCounter}`);
    
  } catch (error) {
    console.error('❌ Contract integration test failed:', error);
    process.exit(1);
  }
}

// Run the test
testContractIntegration();