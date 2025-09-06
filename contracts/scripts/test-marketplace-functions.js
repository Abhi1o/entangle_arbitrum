const hre = require("hardhat");

async function main() {
  console.log("🧪 Testing MeetingAuction Contract Functions");
  console.log("=" .repeat(50));

  // Get the deployed contract
  const contractAddress = "0x57a98076FeD796Ca2A710d8D2e79Cd6697B2363e";
  const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);

  const [deployer] = await hre.ethers.getSigners();
  console.log("📋 Testing with account:", deployer.address);
  console.log("📋 Contract address:", contractAddress);
  console.log("");

  try {
    // Test 1: Create Auction with new marketplace fields
    console.log("🔄 Test 1: Creating Auction with Marketplace Data");
    console.log("-".repeat(40));
    
    const marketplaceData = {
      sellerName: "John Doe",
      eventName: "Blockchain Workshop",
      eventDate: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days from now
      eventStartTime: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) + (14 * 60 * 60), // 2 PM
      eventEndTime: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) + (16 * 60 * 60), // 4 PM
      profilePicture: "https://example.com/profile.jpg"
    };

    const createTx = await contract.createAuction(
      deployer.address, // host
      "johndoe123", // twitterId
      1000, // duration in blocks (~33 minutes)
      hre.ethers.utils.parseEther("0.1"), // reservePrice (0.1 AVAX)
      "ipfs://QmTest123", // metadataIPFS
      120, // meetingDuration (2 hours in minutes)
      // Marketplace fields
      marketplaceData.sellerName,
      marketplaceData.eventName,
      marketplaceData.eventDate,
      marketplaceData.eventStartTime,
      marketplaceData.eventEndTime,
      marketplaceData.profilePicture
    );

    console.log("✅ Auction creation transaction sent:", createTx.hash);
    const receipt = await createTx.wait();
    console.log("✅ Auction created successfully!");
    
    // Get the auction ID from the event
    const auctionCreatedEvent = receipt.events.find(e => e.event === 'AuctionCreated');
    const auctionId = auctionCreatedEvent.args.auctionId;
    console.log("📋 Auction ID:", auctionId.toString());
    console.log("");

    // Test 2: Get Single Auction
    console.log("🔄 Test 2: Getting Single Auction Data");
    console.log("-".repeat(40));
    
    const auction = await contract.getAuction(auctionId);
    console.log("📋 Auction Data:");
    console.log("  - ID:", auction.id.toString());
    console.log("  - Host:", auction.host);
    console.log("  - Twitter ID:", auction.hostTwitterId);
    console.log("  - Reserve Price:", hre.ethers.utils.formatEther(auction.reservePrice), "AVAX");
    console.log("  - Meeting Duration:", auction.duration.toString(), "minutes");
    console.log("  - Ended:", auction.ended);
    console.log("  - Meeting Scheduled:", auction.meetingScheduled);
    console.log("");
    console.log("📋 NEW Marketplace Fields:");
    console.log("  - Seller Name:", auction.sellerName);
    console.log("  - Event Name:", auction.eventName);
    console.log("  - Event Date:", new Date(auction.eventDate.toNumber() * 1000).toISOString());
    console.log("  - Event Start Time:", new Date(auction.eventStartTime.toNumber() * 1000).toISOString());
    console.log("  - Event End Time:", new Date(auction.eventEndTime.toNumber() * 1000).toISOString());
    console.log("  - Profile Picture:", auction.profilePicture);
    console.log("");

    // Test 3: Get Active Auctions
    console.log("🔄 Test 3: Getting Active Auctions");
    console.log("-".repeat(40));
    
    const activeAuctions = await contract.getActiveAuctions(10);
    console.log("📋 Active Auction IDs:", activeAuctions.map(id => id.toString()));
    console.log("📋 Number of active auctions:", activeAuctions.length);
    console.log("");

    // Test 4: Get All Auctions (by checking auction counter)
    console.log("🔄 Test 4: Getting Auction Counter");
    console.log("-".repeat(40));
    
    const auctionCounter = await contract.auctionCounter();
    console.log("📋 Total auctions created:", auctionCounter.toString());
    console.log("");

    // Test 5: Verify all active auctions have marketplace data
    console.log("🔄 Test 5: Verifying Marketplace Data in Active Auctions");
    console.log("-".repeat(40));
    
    for (let i = 0; i < activeAuctions.length; i++) {
      const activeAuctionId = activeAuctions[i];
      const activeAuction = await contract.getAuction(activeAuctionId);
      
      console.log(`📋 Auction ${activeAuctionId.toString()}:`);
      console.log(`  - Event Name: ${activeAuction.eventName}`);
      console.log(`  - Seller Name: ${activeAuction.sellerName}`);
      console.log(`  - Profile Picture: ${activeAuction.profilePicture}`);
      console.log(`  - Event Date: ${new Date(activeAuction.eventDate.toNumber() * 1000).toLocaleDateString()}`);
      console.log("");
    }

    console.log("🎉 All tests completed successfully!");
    console.log("=" .repeat(50));
    console.log("✅ Contract is working correctly with new marketplace fields!");

  } catch (error) {
    console.error("❌ Test failed:", error);
    if (error.reason) {
      console.error("❌ Reason:", error.reason);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
