const hre = require("hardhat");

async function main() {
  console.log("🎯 Creating Test Auctions");
  console.log("=" .repeat(50));

  const contractAddress = "0xfD3e18e33f88d6e54B72f7a25F4d7765A6f501f4";
  
  try {
    // Get signers
    const signers = await hre.ethers.getSigners();
    const deployer = signers[0];
    
    if (!deployer) {
      console.log("❌ No signer available. Please configure PRIVATE_KEY in .env file");
      return;
    }
    
    console.log("📋 Using account:", deployer.address);
    console.log("📋 Contract address:", contractAddress);

    // Get contract instance
    const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
    const contract = MeetingAuction.attach(contractAddress).connect(deployer);

    // Check current balance
    const balance = await deployer.getBalance();
    console.log("💰 Account balance:", hre.ethers.utils.formatEther(balance), "AVAX");

    // Create 3 test auctions
    const testAuctions = [
      {
        host: deployer.address,
        twitterId: "test_host_1",
        duration: 1000, // 1000 blocks (about 33 minutes)
        reservePrice: hre.ethers.utils.parseEther("0.001"), // 0.001 AVAX
        metadataIPFS: "QmTestAuction1",
        meetingDuration: 30, // 30 minutes
        sellerName: "Test Host 1",
        eventName: "Web3 Development Workshop",
        eventDate: Math.floor(Date.now() / 1000) + 86400, // Tomorrow
        eventStartTime: Math.floor(Date.now() / 1000) + 86400 + 3600, // Tomorrow + 1 hour
        eventEndTime: Math.floor(Date.now() / 1000) + 86400 + 7200, // Tomorrow + 2 hours
        profilePicture: "https://via.placeholder.com/150/FF6B6B/FFFFFF?text=H1"
      },
      {
        host: deployer.address,
        twitterId: "test_host_2",
        duration: 1500, // 1500 blocks (about 50 minutes)
        reservePrice: hre.ethers.utils.parseEther("0.002"), // 0.002 AVAX
        metadataIPFS: "QmTestAuction2",
        meetingDuration: 45, // 45 minutes
        sellerName: "Test Host 2",
        eventName: "Blockchain Security Masterclass",
        eventDate: Math.floor(Date.now() / 1000) + 172800, // Day after tomorrow
        eventStartTime: Math.floor(Date.now() / 1000) + 172800 + 7200, // Day after tomorrow + 2 hours
        eventEndTime: Math.floor(Date.now() / 1000) + 172800 + 10800, // Day after tomorrow + 3 hours
        profilePicture: "https://via.placeholder.com/150/4ECDC4/FFFFFF?text=H2"
      },
      {
        host: deployer.address,
        twitterId: "test_host_3",
        duration: 2000, // 2000 blocks (about 67 minutes)
        reservePrice: hre.ethers.utils.parseEther("0.005"), // 0.005 AVAX
        metadataIPFS: "QmTestAuction3",
        meetingDuration: 60, // 60 minutes
        sellerName: "Test Host 3",
        eventName: "DeFi Protocol Deep Dive",
        eventDate: Math.floor(Date.now() / 1000) + 259200, // 3 days from now
        eventStartTime: Math.floor(Date.now() / 1000) + 259200 + 10800, // 3 days from now + 3 hours
        eventEndTime: Math.floor(Date.now() / 1000) + 259200 + 14400, // 3 days from now + 4 hours
        profilePicture: "https://via.placeholder.com/150/45B7D1/FFFFFF?text=H3"
      }
    ];

    for (let i = 0; i < testAuctions.length; i++) {
      const auction = testAuctions[i];
      console.log(`\n🔄 Creating Auction ${i + 1}: ${auction.eventName}`);
      console.log("-".repeat(40));
      
      try {
        const tx = await contract.createAuction(
          auction.host,
          auction.twitterId,
          auction.duration,
          auction.reservePrice,
          auction.metadataIPFS,
          auction.meetingDuration,
          auction.sellerName,
          auction.eventName,
          auction.eventDate,
          auction.eventStartTime,
          auction.eventEndTime,
          auction.profilePicture
        );
        
        console.log(`📤 Transaction sent: ${tx.hash}`);
        const receipt = await tx.wait();
        console.log(`✅ Auction ${i + 1} created successfully!`);
        console.log(`   Gas used: ${receipt.gasUsed.toString()}`);
        
        // Get the auction ID from the event
        const auctionCreatedEvent = receipt.events.find(e => e.event === 'AuctionCreated');
        if (auctionCreatedEvent) {
          const auctionId = auctionCreatedEvent.args.auctionId;
          console.log(`   Auction ID: ${auctionId.toString()}`);
        }
        
      } catch (error) {
        console.error(`❌ Failed to create auction ${i + 1}:`, error.message);
      }
    }

    // Check final state
    console.log("\n🔄 Final State Check");
    console.log("-".repeat(40));
    
    const auctionCounter = await contract.auctionCounter();
    console.log(`📊 Total auctions: ${auctionCounter.toString()}`);
    
    const activeAuctions = await contract.getActiveAuctions(10);
    console.log(`📊 Active auctions: ${activeAuctions.length}`);
    console.log(`📊 Active auction IDs: [${activeAuctions.map(id => id.toString()).join(', ')}]`);

  } catch (error) {
    console.error("❌ General error:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
