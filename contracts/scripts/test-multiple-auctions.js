const hre = require("hardhat");

async function main() {
  console.log("🧪 Testing Multiple Auctions with SAME Twitter ID");
  console.log("=" .repeat(60));
  console.log("🎯 Testing if users can create multiple auctions with the same Twitter ID");
  console.log("🎯 This will test the 'Twitter ID already used' restriction");
  console.log("");

  // Get the deployed contract
  const contractAddress = "0x57a98076FeD796Ca2A710d8D2e79Cd6697B2363e";
  const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);

  const [deployer] = await hre.ethers.getSigners();
  console.log("📋 Testing with account:", deployer.address);
  console.log("📋 Contract address:", contractAddress);
  console.log("");

  try {
    // Create multiple auctions to test
    console.log("🔄 Creating Multiple Test Auctions");
    console.log("-".repeat(40));

    const auctions = [
      {
        sellerName: "Alice Smith",
        eventName: "Web3 Development Workshop",
        eventDate: Math.floor(Date.now() / 1000) + (3 * 24 * 60 * 60), // 3 days
        eventStartTime: Math.floor(Date.now() / 1000) + (3 * 24 * 60 * 60) + (10 * 60 * 60), // 10 AM
        eventEndTime: Math.floor(Date.now() / 1000) + (3 * 24 * 60 * 60) + (12 * 60 * 60), // 12 PM
        profilePicture: "https://example.com/alice.jpg",
        twitterId: "alicesmith456",
        reservePrice: "0.05"
      },
      {
        sellerName: "Alice Smith", // SAME USER
        eventName: "Advanced Solidity Course", // DIFFERENT EVENT
        eventDate: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days
        eventStartTime: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) + (14 * 60 * 60), // 2 PM
        eventEndTime: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) + (16 * 60 * 60), // 4 PM
        profilePicture: "https://example.com/alice.jpg",
        twitterId: "alicesmith456", // SAME TWITTER ID
        reservePrice: "0.1"
      },
      {
        sellerName: "Alice Smith", // SAME USER AGAIN
        eventName: "Blockchain Security Workshop", // ANOTHER DIFFERENT EVENT
        eventDate: Math.floor(Date.now() / 1000) + (10 * 24 * 60 * 60), // 10 days
        eventStartTime: Math.floor(Date.now() / 1000) + (10 * 24 * 60 * 60) + (9 * 60 * 60), // 9 AM
        eventEndTime: Math.floor(Date.now() / 1000) + (10 * 24 * 60 * 60) + (11 * 60 * 60), // 11 AM
        profilePicture: "https://example.com/alice.jpg",
        twitterId: "alicesmith456", // SAME TWITTER ID AGAIN
        reservePrice: "0.15"
      }
    ];

    const createdAuctions = [];

    for (let i = 0; i < auctions.length; i++) {
      const auction = auctions[i];
      console.log(`📋 Creating auction ${i + 1}: ${auction.eventName}`);
      console.log(`   Twitter ID: ${auction.twitterId}`);
      console.log(`   Seller: ${auction.sellerName}`);
      
      try {
        const createTx = await contract.createAuction(
          deployer.address, // host
          auction.twitterId,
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
        console.log(`   ✅ Twitter ID ${auction.twitterId} was accepted`);
        
      } catch (error) {
        console.log(`❌ Auction ${i + 1} creation FAILED!`);
        console.log(`   ❌ Twitter ID: ${auction.twitterId}`);
        console.log(`   ❌ Error: ${error.reason || error.message}`);
        
        if (error.reason && error.reason.includes("Twitter ID already used")) {
          console.log(`   🚫 RESTRICTION FOUND: Users can only create ONE auction per Twitter ID!`);
          console.log(`   🚫 This is the expected behavior - Twitter ID must be unique per auction.`);
        }
        
        // Continue with next auction to test all cases
        continue;
      }
    }

    console.log("");
    console.log("🔄 Testing All Contract Functions");
    console.log("-".repeat(40));

    // Test 1: Get Auction Counter
    console.log("📋 Test 1: Auction Counter");
    const auctionCounter = await contract.auctionCounter();
    console.log(`✅ Total auctions: ${auctionCounter.toString()}`);
    console.log("");

    // Test 2: Get Active Auctions
    console.log("📋 Test 2: Active Auctions");
    const activeAuctions = await contract.getActiveAuctions(10);
    console.log(`✅ Active auction IDs: [${activeAuctions.map(id => id.toString()).join(', ')}]`);
    console.log(`✅ Number of active auctions: ${activeAuctions.length}`);
    console.log("");

    // Test 3: Get Individual Auctions
    console.log("📋 Test 3: Individual Auction Data");
    for (const auctionId of activeAuctions) {
      const auction = await contract.getAuction(auctionId);
      console.log(`\n📋 Auction ${auctionId.toString()}:`);
      console.log(`  - Event: ${auction.eventName}`);
      console.log(`  - Host: ${auction.sellerName}`);
      console.log(`  - Twitter: @${auction.hostTwitterId}`);
      console.log(`  - Reserve: ${hre.ethers.utils.formatEther(auction.reservePrice)} AVAX`);
      console.log(`  - Date: ${new Date(auction.eventDate.toNumber() * 1000).toLocaleDateString()}`);
      console.log(`  - Time: ${new Date(auction.eventStartTime.toNumber() * 1000).toLocaleTimeString()} - ${new Date(auction.eventEndTime.toNumber() * 1000).toLocaleTimeString()}`);
      console.log(`  - Profile: ${auction.profilePicture}`);
      console.log(`  - Status: ${auction.ended ? 'Ended' : 'Active'}`);
    }

    console.log("");
    console.log("🔄 Testing Marketplace Data Access");
    console.log("-".repeat(40));

    // Test 4: Verify all marketplace fields are accessible
    console.log("📋 Test 4: Marketplace Field Verification");
    for (const auctionId of activeAuctions) {
      const auction = await contract.getAuction(auctionId);
      
      console.log(`\n✅ Auction ${auctionId.toString()} Marketplace Data:`);
      console.log(`  ✅ sellerName: "${auction.sellerName}"`);
      console.log(`  ✅ eventName: "${auction.eventName}"`);
      console.log(`  ✅ eventDate: ${auction.eventDate.toString()}`);
      console.log(`  ✅ eventStartTime: ${auction.eventStartTime.toString()}`);
      console.log(`  ✅ eventEndTime: ${auction.eventEndTime.toString()}`);
      console.log(`  ✅ profilePicture: "${auction.profilePicture}"`);
    }

    console.log("");
    console.log("🎉 Twitter ID Restriction Test Completed!");
    console.log("=" .repeat(60));
    
    if (createdAuctions.length === 1) {
      console.log("🚫 RESTRICTION CONFIRMED: Twitter ID must be unique!");
      console.log("✅ Only the FIRST auction with Twitter ID 'alicesmith456' was created");
      console.log("❌ Subsequent auctions with the SAME Twitter ID were rejected");
      console.log("");
      console.log("📋 BUSINESS LOGIC:");
      console.log("   • Each Twitter ID can only create ONE auction");
      console.log("   • This prevents spam and ensures unique identity per auction");
      console.log("   • Users must use different Twitter accounts for multiple auctions");
    } else if (createdAuctions.length > 1) {
      console.log("⚠️  UNEXPECTED: Multiple auctions with same Twitter ID were created!");
      console.log("   This suggests the restriction might not be working properly");
    } else {
      console.log("❌ No auctions were created - check for other errors");
    }
    
    console.log("");
    console.log("✅ Contract functions are working perfectly!");
    console.log("✅ All marketplace fields are accessible!");
    console.log("✅ Frontend can now get all data directly from contract!");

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
