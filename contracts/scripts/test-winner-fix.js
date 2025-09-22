const { ethers } = require("hardhat");

async function main() {
    console.log("🧪 Testing Winner Fix - Multiple Bidders Scenario");
    console.log("=" .repeat(60));
    
    // Get signers
    const signers = await ethers.getSigners();
    const deployer = signers[0];
    const host = signers[1] || signers[0]; // Use deployer as host if only one signer
    const bidder1 = signers[2] || signers[0]; // Use deployer as bidder if only one signer
    const bidder2 = signers[3] || signers[0]; // Use deployer as bidder if only one signer
    const bidder3 = signers[4] || signers[0]; // Use deployer as bidder if only one signer
    
    console.log("📋 Test Setup:");
    console.log(`   Deployer: ${deployer.address}`);
    console.log(`   Host: ${host.address}`);
    console.log(`   Bidder1: ${bidder1.address}`);
    console.log(`   Bidder2: ${bidder2.address}`);
    console.log(`   Bidder3: ${bidder3.address}`);
    console.log(`   Total signers available: ${signers.length}`);
    
    // Deploy contract
    const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
    const contract = await MeetingAuction.deploy();
    await contract.deployed();
    console.log(`\n✅ Contract deployed at: ${contract.address}`);
    
    // Create auction
    const auctionTx = await contract.connect(host).createAuction(
        host.address, // _host
        "test_host_123", // _twitterId
        100, // _duration (blocks)
        ethers.utils.parseEther("0.1"), // _reservePrice
        "QmTest123", // _metadataIPFS
        60, // _meetingDuration (minutes)
        "Test Host", // _sellerName
        "Test Meeting", // _eventName
        Math.floor(Date.now() / 1000) + 3600, // _eventDate (1 hour from now)
        Math.floor(Date.now() / 1000) + 3600, // _eventStartTime
        Math.floor(Date.now() / 1000) + 7200, // _eventEndTime
        "https://example.com/profile.jpg", // _profilePicture
        "https://meet.example.com/meeting" // _meetingURL
    );
    await auctionTx.wait();
    
    const auctionId = 1;
    console.log(`\n✅ Auction created with ID: ${auctionId}`);
    
    // Test bidding sequence
    console.log("\n🎯 Testing Bidding Sequence:");
    
    // Bidder1 places first bid
    console.log("\n1️⃣ Bidder1 places bid (0.1 ETH)...");
    const bid1Tx = await contract.connect(bidder1).placeBid(auctionId, {
        value: ethers.utils.parseEther("0.1")
    });
    await bid1Tx.wait();
    
    // Check if Bidder1 is winning
    const bidder1Status = await contract.getUserBidSummary(auctionId, bidder1.address);
    console.log(`   Bidder1 isWinning: ${bidder1Status.isWinning}`);
    console.log(`   Bidder1 hasWon: ${bidder1Status.hasWon}`);
    
    // Bidder2 places higher bid
    console.log("\n2️⃣ Bidder2 places bid (0.2 ETH)...");
    const bid2Tx = await contract.connect(bidder2).placeBid(auctionId, {
        value: ethers.utils.parseEther("0.2")
    });
    await bid2Tx.wait();
    
    // Check status after Bidder2's bid
    const bidder1StatusAfter2 = await contract.getUserBidSummary(auctionId, bidder1.address);
    const bidder2StatusAfter2 = await contract.getUserBidSummary(auctionId, bidder2.address);
    console.log(`   Bidder1 isWinning: ${bidder1StatusAfter2.isWinning} (should be false)`);
    console.log(`   Bidder1 hasWon: ${bidder1StatusAfter2.hasWon} (should be false)`);
    console.log(`   Bidder2 isWinning: ${bidder2StatusAfter2.isWinning} (should be true)`);
    console.log(`   Bidder2 hasWon: ${bidder2StatusAfter2.hasWon} (should be false)`);
    
    // Bidder3 places highest bid
    console.log("\n3️⃣ Bidder3 places bid (0.3 ETH)...");
    const bid3Tx = await contract.connect(bidder3).placeBid(auctionId, {
        value: ethers.utils.parseEther("0.3")
    });
    await bid3Tx.wait();
    
    // Check final status
    const bidder1Final = await contract.getUserBidSummary(auctionId, bidder1.address);
    const bidder2Final = await contract.getUserBidSummary(auctionId, bidder2.address);
    const bidder3Final = await contract.getUserBidSummary(auctionId, bidder3.address);
    
    console.log("\n📊 Final Status Before Auction Ends:");
    console.log(`   Bidder1 isWinning: ${bidder1Final.isWinning} (should be false)`);
    console.log(`   Bidder1 hasWon: ${bidder1Final.hasWon} (should be false)`);
    console.log(`   Bidder2 isWinning: ${bidder2Final.isWinning} (should be false)`);
    console.log(`   Bidder2 hasWon: ${bidder2Final.hasWon} (should be false)`);
    console.log(`   Bidder3 isWinning: ${bidder3Final.isWinning} (should be true)`);
    console.log(`   Bidder3 hasWon: ${bidder3Final.hasWon} (should be false)`);
    
    // End auction
    console.log("\n🏁 Ending auction...");
    const endTx = await contract.connect(host).endAuction(auctionId);
    await endTx.wait();
    
    // Check final status after auction ends
    const bidder1End = await contract.getUserBidSummary(auctionId, bidder1.address);
    const bidder2End = await contract.getUserBidSummary(auctionId, bidder2.address);
    const bidder3End = await contract.getUserBidSummary(auctionId, bidder3.address);
    
    console.log("\n🎉 Final Status After Auction Ends:");
    console.log(`   Bidder1 isWinning: ${bidder1End.isWinning} (should be false)`);
    console.log(`   Bidder1 hasWon: ${bidder1End.hasWon} (should be false)`);
    console.log(`   Bidder2 isWinning: ${bidder2End.isWinning} (should be false)`);
    console.log(`   Bidder2 hasWon: ${bidder2End.hasWon} (should be false)`);
    console.log(`   Bidder3 isWinning: ${bidder3End.isWinning} (should be true)`);
    console.log(`   Bidder3 hasWon: ${bidder3End.hasWon} (should be true)`);
    
    // Check NFT ownership
    const nftBalance = await contract.balanceOf(bidder3.address);
    console.log(`\n🏆 NFT Balance of Bidder3: ${nftBalance} (should be 1)`);
    
    // Verify results
    const allCorrect = 
        !bidder1End.isWinning && !bidder1End.hasWon &&
        !bidder2End.isWinning && !bidder2End.hasWon &&
        bidder3End.isWinning && bidder3End.hasWon &&
        nftBalance == 1;
    
    console.log("\n" + "=" .repeat(60));
    if (allCorrect) {
        console.log("✅ WINNER FIX SUCCESSFUL!");
        console.log("   - Only the highest bidder is marked as winning");
        console.log("   - Only the highest bidder gets the NFT");
        console.log("   - Outbid bidders are properly marked as not winning");
    } else {
        console.log("❌ WINNER FIX FAILED!");
        console.log("   - There are still issues with winner determination");
    }
    console.log("=" .repeat(60));
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Test failed:", error);
        process.exit(1);
    });
