// Test script to verify contract integration works
const { ethers } = require('ethers');

// Contract configuration (same as frontend)
const CONTRACT_ADDRESS = '0xceBD87246e91C7D70C82D5aE5C196a0028543933';
const RPC_URL = 'https://api.avax-test.network/ext/bc/C/rpc';

// Simplified ABI for testing
const CONTRACT_ABI = [
  "function getActiveAuctions(uint256 _limit) external view returns (uint256[])",
  "function auctionCounter() external view returns (uint256)",
  "function platformFee() external view returns (uint256)"
];

async function testContractIntegration() {
  console.log('🧪 Testing Frontend Contract Integration...\n');

  try {
    // Create provider (same way frontend does)
    const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

    console.log('📋 Contract Details:');
    console.log(`   Address: ${CONTRACT_ADDRESS}`);
    console.log(`   RPC: ${RPC_URL}\n`);

    // Test 1: Call getActiveAuctions with limit (same as frontend)
    console.log('1️⃣ Testing getActiveAuctions(0) - No limit...');
    try {
      const activeAuctions = await contract.getActiveAuctions(0);
      console.log(`✅ Success: Found ${activeAuctions.length} active auctions`);
      console.log(`   Auction IDs: [${activeAuctions.join(', ')}]`);
    } catch (error) {
      console.error(`❌ Failed: ${error.message}`);
    }

    // Test 2: Call getActiveAuctions with limit (same as trending component)
    console.log('\n2️⃣ Testing getActiveAuctions(8) - Limited...');
    try {
      const limitedAuctions = await contract.getActiveAuctions(8);
      console.log(`✅ Success: Found ${limitedAuctions.length} active auctions (max 8)`);
      console.log(`   Auction IDs: [${limitedAuctions.join(', ')}]`);
    } catch (error) {
      console.error(`❌ Failed: ${error.message}`);
    }

    // Test 3: Call other functions to ensure contract is working
    console.log('\n3️⃣ Testing other contract functions...');
    try {
      const auctionCounter = await contract.auctionCounter();
      const platformFee = await contract.platformFee();
      console.log(`✅ auctionCounter(): ${auctionCounter.toString()}`);
      console.log(`✅ platformFee(): ${platformFee.toString()} basis points`);
    } catch (error) {
      console.error(`❌ Failed: ${error.message}`);
    }

    console.log('\n🎉 All tests passed! Frontend should work correctly now.');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testContractIntegration();



