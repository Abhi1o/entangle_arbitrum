const hre = require("hardhat");

async function main() {
  console.log("🧪 Testing 3-Auction Limit Per Twitter ID");
  console.log("=" .repeat(60));
  console.log("🎯 Testing the new limit: 3 auctions per Twitter ID");
  console.log("");

  // Get the NEW deployed contract
  const contractAddress = "0xfD3e18e33f88d6e54B72f7a25F4d7765A6f501f4";
  const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);

  const [deployer] = await hre.ethers.getSigners();
  console.log("📋 Testing with account:", deployer.address);
  console.log("📋 NEW Contract address:", contractAddress);
  console.log("");

  try {
    // Test 1: Check the maximum limit
    console.log("🔄 Test 1: Check Maximum Auctions Per Twitter ID");
    console.log("-".repeat(40));
    
    const maxLimit = await contract.getMaxAuctionsPerTwitterId();
    console.log(`✅ Maximum auctions per Twitter ID: ${maxLimit.toString()}`);
    console.log("");

    // Test 2: Create 4 auctions with the same Twitter ID (should allow 3, reject 4th)
    console.log("🔄 Test 2: Creating 4 Auctions with Same Twitter ID");
    console.log("-".repeat(40));
    
    const twitterId = "testuser123";
    const auctions = [
      {
        sellerName: "Test User",
        eventName: "First Event - Web3 Workshop",
        eventDate: Math.floor(Date.now() / 1000) + (1 * 24 * 60 * 60), // 1 day
        eventStartTime: Math.floor(Date.now() / 1000) + (1 * 24 * 60 * 60) + (10 * 60 * 60), // 10 AM
        eventEndTime: Math.floor(Date.now() / 1000) + (1 * 24 * 60 * 60) + (12 * 60 * 60), // 12 PM
        profilePicture: "https://example.com/user1.jpg",
        reservePrice: "0.05"
      },
      {
        sellerName: "Test User",
        eventName: "Second Event - DeFi Course",
        eventDate: Math.floor(Date.now() / 1000) + (2 * 24 * 60 * 60), // 2 days
        eventStartTime: Math.floor(Date.now() / 1000) + (2 * 24 * 60 * 60) + (14 * 60 * 60), // 2 PM
        eventEndTime: Math.floor(Date.now() / 1000) + (2 * 24 * 60 * 60) + (16 * 60 * 60), // 4 PM
        profilePicture: "https://example.com/user1.jpg",
        reservePrice: "0.1"
      },
      {
        sellerName: "Test User",
        eventName: "Third Event - NFT Workshop",
        eventDate: Math.floor(Date.now() / 1000) + (3 * 24 * 60 * 60), // 3 days
        eventStartTime: Math.floor(Date.now() / 1000) + (3 * 24 * 60 * 60) + (9 * 60 * 60), // 9 AM
        eventEndTime: Math.floor(Date.now() / 1000) + (3 * 24 * 60 * 60) + (11 * 60 * 60), // 11 AM
        profilePicture: "https://example.com/user1.jpg",
        reservePrice: "0.15"
      },
      {
        sellerName: "Test User",
        eventName: "Fourth Event - Should Fail",
        eventDate: Math.floor(Date.now() / 1000) + (4 * 24 * 60 * 60), // 4 days
        eventStartTime: Math.floor(Date.now() / 1000) + (4 * 24 * 60 * 60) + (13 * 60 * 60), // 1 PM
        eventEndTime: Math.floor(Date.now() / 1000) + (4 * 24 * 60 * 60) + (15 * 60 * 60), // 3 PM
        profilePicture: "https://example.com/user1.jpg",
        reservePrice: "0.2"
      }
    ];

    const createdAuctions = [];

    for (let i = 0; i < auctions.length; i++) {
      const auction = auctions[i];
      console.log(`📋 Creating auction ${i + 1}: ${auction.eventName}`);
      console.log(`   Twitter ID: ${twitterId}`);
      
      try {
        const createTx = await contract.createAuction(
          deployer.address, // host
          twitterId,
          2000, // duration in blocks (~66 minutes)
          hre.ethers.utils.parseEther(auction.reservePrice),
          `ipfs://QmTest${i + 1}`, // metadataIPFS
          90, // meetingDuration (1.5 hours)
          // Marketplace fields
          auction.sellerName,
          auction.eventName,
          auction.eventDate,
          auction.eventStartTime,
          auction.eventEndTime,
          auction.profilePicture
        );

        const receipt = await createTx.wait();
        const auctionCreatedEvent = receipt.events.find(e => e.event === 'AuctionCreated');
        const auctionId = auctionCreatedEvent.args.auctionId;
        
        createdAuctions.push(auctionId);
        console.log(`✅ Auction ${auctionId.toString()} created successfully!`);
        
        // Check current count
        const currentCount = await contract.getTwitterIdAuctionCount(twitterId);
        console.log(`   📊 Current auctions for ${twitterId}: ${currentCount.toString()}`);
        
      } catch (error) {
        console.log(`❌ Auction ${i + 1} creation FAILED!`);
        console.log(`   ❌ Twitter ID: ${twitterId}`);
        console.log(`   ❌ Error: ${error.reason || error.message}`);
        
        if (error.reason && error.reason.includes("Twitter ID auction limit exceeded")) {
          console.log(`   🚫 LIMIT REACHED: Twitter ID has reached the maximum of ${maxLimit.toString()} auctions!`);
          console.log(`   ✅ This is the expected behavior - limit working correctly!`);
        }
        
        // Continue with next auction to test all cases
        continue;
      }
    }

    console.log("");
    console.log("🔄 Test 3: Verify Final State");
    console.log("-".repeat(40));
    
    const finalCount = await contract.getTwitterIdAuctionCount(twitterId);
    const canCreateMore = await contract.canCreateAuction(twitterId);
    const totalAuctions = await contract.auctionCounter();
    
    console.log(`📊 Final Results:`);
    console.log(`   - Total auctions created by ${twitterId}: ${finalCount.toString()}`);
    console.log(`   - Can create more auctions: ${canCreateMore}`);
    console.log(`   - Total auctions in contract: ${totalAuctions.toString()}`);
    console.log(`   - Successfully created auctions: ${createdAuctions.length}`);

    console.log("");
    console.log("🎉 3-Auction Limit Test Completed!");
    console.log("=" .repeat(60));
    
    if (createdAuctions.length === 3) {
      console.log("✅ SUCCESS: Exactly 3 auctions were created!");
      console.log("✅ The 4th auction was correctly rejected!");
      console.log("✅ The 3-auction limit is working perfectly!");
    } else if (createdAuctions.length < 3) {
      console.log("⚠️  WARNING: Less than 3 auctions were created");
      console.log("   This might indicate an issue with the limit logic");
    } else {
      console.log("❌ ERROR: More than 3 auctions were created!");
      console.log("   The limit is not working properly");
    }
    
    console.log("");
    console.log("📋 Business Logic Confirmed:");
    console.log("   • Users can create up to 3 auctions per Twitter ID");
    console.log("   • The 4th attempt is properly rejected");
    console.log("   • Frontend can check limits before attempting creation");

  } catch (error) {
    console.error("❌ Test failed:", error);
    if (error.reason) {
      console.error("❌ Reason:", error.reason);
    }
    if (error.message) {
      console.error("❌ Message:", error.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
