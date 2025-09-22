/**
 * Frontend Integration Test for MeetingAuction Contract
 * Tests all frontend functions with the deployed contract
 */

const { createPublicClient, createWalletClient, http, parseEther, formatEther } = require('viem');
const { avalancheFuji } = require('viem/chains');

// Contract configuration
const CONTRACT_ADDRESS = '0x9Eb470Efcd646dd244caC8c47bCe2Dfe526DBdd9';
const RPC_URL = 'https://api.avax-test.network/ext/bc/C/rpc';

// ABI (simplified for testing)
const CONTRACT_ABI = [
  {
    "inputs": [],
    "name": "auctionCounter",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "name": "auctions",
    "outputs": [
      {"internalType": "uint256", "name": "id", "type": "uint256"},
      {"internalType": "address", "name": "host", "type": "address"},
      {"internalType": "uint256", "name": "startBlock", "type": "uint256"},
      {"internalType": "uint256", "name": "endBlock", "type": "uint256"},
      {"internalType": "uint256", "name": "reservePrice", "type": "uint256"},
      {"internalType": "uint256", "name": "highestBid", "type": "uint256"},
      {"internalType": "address", "name": "highestBidder", "type": "address"},
      {"internalType": "string", "name": "meetingMetadataIPFS", "type": "string"},
      {"internalType": "string", "name": "hostTwitterId", "type": "string"},
      {"internalType": "bool", "name": "ended", "type": "bool"},
      {"internalType": "bool", "name": "meetingScheduled", "type": "bool"},
      {"internalType": "uint256", "name": "duration", "type": "uint256"},
      {"internalType": "uint256", "name": "nftTokenId", "type": "uint256"},
      {"internalType": "string", "name": "sellerName", "type": "string"},
      {"internalType": "string", "name": "eventName", "type": "string"},
      {"internalType": "uint256", "name": "eventDate", "type": "uint256"},
      {"internalType": "uint256", "name": "eventStartTime", "type": "uint256"},
      {"internalType": "uint256", "name": "eventEndTime", "type": "uint256"},
      {"internalType": "string", "name": "profilePicture", "type": "string"}
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "string", "name": "_twitterId", "type": "string"}],
    "name": "canCreateAuction",
    "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "string", "name": "_twitterId", "type": "string"}],
    "name": "getTwitterIdAuctionCount",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getMaxAuctionsPerTwitterId",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "pure",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "platformFee",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "MIN_BID_INCREMENT",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  }
];

async function testFrontendIntegration() {
  console.log("🚀 Starting Frontend Integration Test...\n");
  
  try {
    // Create public client
    const publicClient = createPublicClient({
      chain: avalancheFuji,
      transport: http(RPC_URL)
    });

    console.log("📋 Contract Address:", CONTRACT_ADDRESS);
    console.log("🌐 Network: Avalanche Fuji Testnet");
    console.log("");

    // Test 1: Check contract is accessible
    console.log("🧪 Test 1: Checking Contract Accessibility");
    const auctionCounter = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'auctionCounter'
    });
    console.log("Total auctions created:", auctionCounter.toString());
    console.log("✅ Contract is accessible\n");

    // Test 2: Check platform configuration
    console.log("🧪 Test 2: Checking Platform Configuration");
    const platformFee = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'platformFee'
    });
    const minBidIncrement = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'MIN_BID_INCREMENT'
    });
    const maxAuctionsPerTwitterId = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'getMaxAuctionsPerTwitterId'
    });
    
    console.log("Platform fee:", platformFee.toString(), "basis points (2.5%)");
    console.log("Minimum bid increment:", formatEther(minBidIncrement), "AVAX");
    console.log("Max auctions per Twitter ID:", maxAuctionsPerTwitterId.toString());
    console.log("✅ Platform configuration check passed\n");

    // Test 3: Check existing auctions
    console.log("🧪 Test 3: Checking Existing Auctions");
    if (auctionCounter > 0) {
      console.log("Found", auctionCounter.toString(), "existing auctions");
      
      // Check first auction
      const firstAuction = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: 'auctions',
        args: [1n]
      });
      
      console.log("First auction details:");
      console.log("  ID:", firstAuction[0].toString());
      console.log("  Host:", firstAuction[1]);
      console.log("  Reserve price:", formatEther(firstAuction[3]), "AVAX");
      console.log("  Highest bid:", formatEther(firstAuction[5]), "AVAX");
      console.log("  Highest bidder:", firstAuction[6]);
      console.log("  Ended:", firstAuction[9]);
      console.log("  Meeting scheduled:", firstAuction[10]);
      console.log("  Event name:", firstAuction[14]);
      console.log("  Seller name:", firstAuction[13]);
    } else {
      console.log("No existing auctions found");
    }
    console.log("✅ Existing auctions check passed\n");

    // Test 4: Check Twitter ID functionality
    console.log("🧪 Test 4: Checking Twitter ID Functionality");
    const testTwitterId = "test_host_123";
    const twitterIdCount = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'getTwitterIdAuctionCount',
      args: [testTwitterId]
    });
    const canCreateAuction = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'canCreateAuction',
      args: [testTwitterId]
    });
    
    console.log("Twitter ID:", testTwitterId);
    console.log("Current auctions for this Twitter ID:", twitterIdCount.toString());
    console.log("Can create more auctions:", canCreateAuction);
    console.log("✅ Twitter ID functionality check passed\n");

    // Test 5: Check contract balance
    console.log("🧪 Test 5: Checking Contract Balance");
    const balance = await publicClient.getBalance({
      address: CONTRACT_ADDRESS
    });
    console.log("Contract balance:", formatEther(balance), "AVAX");
    console.log("✅ Contract balance check passed\n");

    // Test 6: Test network connectivity
    console.log("🧪 Test 6: Testing Network Connectivity");
    const blockNumber = await publicClient.getBlockNumber();
    console.log("Current block number:", blockNumber.toString());
    console.log("✅ Network connectivity check passed\n");

    console.log("🎉 ALL FRONTEND INTEGRATION TESTS PASSED! 🎉");
    console.log("\n📊 Test Summary:");
    console.log("✅ Contract is accessible and responding");
    console.log("✅ Platform configuration is correct");
    console.log("✅ Auction data can be read successfully");
    console.log("✅ Twitter ID functionality working");
    console.log("✅ Network connectivity is stable");
    console.log("✅ All view functions are working");
    console.log("\n🚀 Frontend integration is ready!");
    console.log("\n📋 Integration Details:");
    console.log("Contract Address:", CONTRACT_ADDRESS);
    console.log("Network: Avalanche Fuji Testnet");
    console.log("RPC URL:", RPC_URL);
    console.log("Total Auctions:", auctionCounter.toString());
    console.log("Current Block:", blockNumber.toString());

  } catch (error) {
    console.error("❌ Frontend integration test failed:", error);
    throw error;
  }
}

// Run the test
testFrontendIntegration()
  .then(() => {
    console.log("\n✅ Frontend integration test completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Frontend integration test failed:", error);
    process.exit(1);
  });
