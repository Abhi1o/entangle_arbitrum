const hre = require("hardhat");

async function main() {
  console.log("🔍 Checking Contract State");
  console.log("=" .repeat(50));

  const contractAddress = "0xfD3e18e33f88d6e54B72f7a25F4d7765A6f501f4";
  console.log("📋 Contract address:", contractAddress);

  try {
    // Create a provider (read-only)
    const provider = new hre.ethers.providers.JsonRpcProvider("https://api.avax-test.network/ext/bc/C/rpc");
    
    // Check if contract exists
    const code = await provider.getCode(contractAddress);
    if (code === '0x') {
      console.log("❌ No contract found at this address!");
      return;
    } else {
      console.log("✅ Contract code exists");
    }

    // Get contract instance
    const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
    const contract = MeetingAuction.attach(contractAddress).connect(provider);

    // Test 1: Get auction counter
    console.log("\n🔄 Test 1: Getting Auction Counter");
    console.log("-".repeat(30));
    
    try {
      const auctionCounter = await contract.auctionCounter();
      console.log("✅ Total auctions created:", auctionCounter.toString());
      
      if (auctionCounter.eq(0)) {
        console.log('⚠️ No auctions found on the contract');
        console.log('💡 You need to create some test auctions first');
        return;
      }
    } catch (error) {
      console.error("❌ Failed to get auction counter:", error.message);
      return;
    }

    // Test 2: Get active auctions
    console.log("\n🔄 Test 2: Getting Active Auctions");
    console.log("-".repeat(30));
    
    try {
      const activeAuctions = await contract.getActiveAuctions(10);
      console.log("✅ Active auction IDs:", activeAuctions.map(id => id.toString()));
      console.log("✅ Number of active auctions:", activeAuctions.length);
      
      if (activeAuctions.length === 0) {
        console.log('⚠️ No active auctions found');
        console.log('💡 All auctions might be ended or none exist');
      }
    } catch (error) {
      console.error("❌ Failed to get active auctions:", error.message);
    }

    // Test 3: Get individual auction data
    console.log("\n🔄 Test 3: Getting Individual Auction Data");
    console.log("-".repeat(30));
    
    try {
      const auctionCounter = await contract.auctionCounter();
      const totalAuctions = auctionCounter.toNumber();
      
      for (let i = 1; i <= Math.min(totalAuctions, 3); i++) {
        try {
          const auction = await contract.getAuction(i);
          console.log(`\n📋 Auction ${i}:`);
          console.log(`  - Host: ${auction.host}`);
          console.log(`  - Twitter ID: ${auction.hostTwitterId}`);
          console.log(`  - Event Name: ${auction.eventName}`);
          console.log(`  - Seller Name: ${auction.sellerName}`);
          console.log(`  - Reserve Price: ${hre.ethers.utils.formatEther(auction.reservePrice)} AVAX`);
          console.log(`  - Ended: ${auction.ended}`);
          console.log(`  - Exists: ${auction.exists}`);
        } catch (error) {
          console.log(`❌ Failed to get auction ${i}:`, error.message);
        }
      }
    } catch (error) {
      console.error("❌ Failed to get individual auctions:", error.message);
    }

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
