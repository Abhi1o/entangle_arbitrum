const { ethers } = require("hardhat");

async function main() {
    console.log("🧪 Testing Winner Determination Fix...\n");

    // Get signers
    const signers = await ethers.getSigners();
    const deployer = signers[0];
    const host = signers[1] || signers[0]; // Use deployer as host if only one signer
    const bidder1 = signers[2] || signers[0]; // Use deployer as bidder1 if not enough signers
    const bidder2 = signers[3] || signers[0]; // Use deployer as bidder2 if not enough signers
    const bidder3 = signers[4] || signers[0]; // Use deployer as bidder3 if not enough signers
    
    console.log("👥 Test accounts:");
    console.log("  - Deployer:", deployer.address);
    console.log("  - Host:", host.address);
    console.log("  - Bidder1:", bidder1.address);
    console.log("  - Bidder2:", bidder2.address);
    console.log("  - Bidder3:", bidder3.address);
    console.log();

    // Deploy contract
    const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
    const contract = await MeetingAuction.deploy();
    await contract.deployed();
    console.log("📄 Contract deployed to:", contract.address);
    console.log();

    // Create auction
    const createAuctionTx = await contract.connect(host).createAuction(
        "test_twitter_123",
        BigInt(1000), // 1000 blocks duration
        ethers.utils.parseEther("0.01"), // 0.01 AVAX reserve price
        "QmTestHash123",
        BigInt(60), // 60 minutes meeting
        "Test Host",
        "Test Event",
        Math.floor(Date.now() / 1000) + 86400, // Event date (tomorrow)
        Math.floor(Date.now() / 1000) + 86400 + 3600, // Event start time
        Math.floor(Date.now() / 1000) + 86400 + 7200, // Event end time
        "https://example.com/profile.jpg"
    );
    await createAuctionTx.wait();
    console.log("✅ Auction created successfully");
    console.log();

    // Test bidding sequence
    console.log("🎯 Testing bidding sequence...");
    
    // Bidder1 places first bid
    console.log("1️⃣ Bidder1 places bid: 0.02 AVAX");
    const bid1Tx = await contract.connect(bidder1).placeBid(1, { value: ethers.utils.parseEther("0.02") });
    await bid1Tx.wait();
    
    // Check Bidder1's status
    const bidder1Status = await contract.getUserAuctionBidSummary(1, bidder1.address);
    console.log("   Bidder1 isWinning:", bidder1Status.isWinning);
    console.log("   Bidder1 hasWon:", bidder1Status.hasWon);
    console.log();

    // Bidder2 outbids Bidder1
    console.log("2️⃣ Bidder2 places bid: 0.03 AVAX");
    const bid2Tx = await contract.connect(bidder2).placeBid(1, { value: ethers.utils.parseEther("0.03") });
    await bid2Tx.wait();
    
    // Check both bidders' status
    const bidder1StatusAfter2 = await contract.getUserAuctionBidSummary(1, bidder1.address);
    const bidder2StatusAfter2 = await contract.getUserAuctionBidSummary(1, bidder2.address);
    console.log("   Bidder1 isWinning:", bidder1StatusAfter2.isWinning, "(should be false)");
    console.log("   Bidder1 hasWon:", bidder1StatusAfter2.hasWon);
    console.log("   Bidder2 isWinning:", bidder2StatusAfter2.isWinning, "(should be true)");
    console.log("   Bidder2 hasWon:", bidder2StatusAfter2.hasWon);
    console.log();

    // Bidder3 outbids Bidder2
    console.log("3️⃣ Bidder3 places bid: 0.04 AVAX");
    const bid3Tx = await contract.connect(bidder3).placeBid(1, { value: ethers.utils.parseEther("0.04") });
    await bid3Tx.wait();
    
    // Check all bidders' status
    const bidder1StatusAfter3 = await contract.getUserAuctionBidSummary(1, bidder1.address);
    const bidder2StatusAfter3 = await contract.getUserAuctionBidSummary(1, bidder2.address);
    const bidder3StatusAfter3 = await contract.getUserAuctionBidSummary(1, bidder3.address);
    console.log("   Bidder1 isWinning:", bidder1StatusAfter3.isWinning, "(should be false)");
    console.log("   Bidder1 hasWon:", bidder1StatusAfter3.hasWon);
    console.log("   Bidder2 isWinning:", bidder2StatusAfter3.isWinning, "(should be false)");
    console.log("   Bidder2 hasWon:", bidder2StatusAfter3.hasWon);
    console.log("   Bidder3 isWinning:", bidder3StatusAfter3.isWinning, "(should be true)");
    console.log("   Bidder3 hasWon:", bidder3StatusAfter3.hasWon);
    console.log();

    // Verify results
    console.log("🔍 VERIFICATION RESULTS:");
    const allCorrect = 
        !bidder1StatusAfter3.isWinning && 
        !bidder2StatusAfter3.isWinning && 
        bidder3StatusAfter3.isWinning &&
        !bidder1StatusAfter3.hasWon &&
        !bidder2StatusAfter3.hasWon &&
        !bidder3StatusAfter3.hasWon; // No one has won yet (auction not ended)

    if (allCorrect) {
        console.log("✅ SUCCESS: Winner determination is working correctly!");
        console.log("   - Only the current highest bidder (Bidder3) is marked as winning");
        console.log("   - All previous bidders (Bidder1, Bidder2) are marked as not winning");
        console.log("   - No one has won yet (auction hasn't ended)");
    } else {
        console.log("❌ FAILURE: Winner determination is still broken!");
        console.log("   - Bidder1 isWinning:", bidder1StatusAfter3.isWinning, "(expected: false)");
        console.log("   - Bidder2 isWinning:", bidder2StatusAfter3.isWinning, "(expected: false)");
        console.log("   - Bidder3 isWinning:", bidder3StatusAfter3.isWinning, "(expected: true)");
    }

    console.log("\n🎯 Test completed!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Test failed:", error);
        process.exit(1);
    });
