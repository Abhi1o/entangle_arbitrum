const { ethers } = require("hardhat");

async function main() {
    console.log("🧪 MULTIPLE BIDDING SCENARIO TEST");
    console.log("=================================");

    // Get signers
    const [deployer, host, bidderA, bidderB, bidderC, bidderD, bidderE] = await ethers.getSigners();
    console.log("📋 Test accounts:");
    console.log("  Host:", host.address);
    console.log("  BidderA:", bidderA.address);
    console.log("  BidderB:", bidderB.address);
    console.log("  BidderC:", bidderC.address);
    console.log("  BidderD:", bidderD.address);
    console.log("  BidderE:", bidderE.address);

    // Deploy contract
    console.log("\n🚀 Deploying MeetingAuction contract...");
    const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
    const contract = await MeetingAuction.deploy();
    await contract.deployed();
    console.log("✅ Contract deployed at:", contract.address);

    // Create auction
    console.log("\n📝 Creating auction...");
    const auctionId = await contract.connect(host).createAuction(
        host.address,
        "test_host_123",
        1000, // 1000 blocks duration
        ethers.utils.parseEther("1.0"), // 1 AVAX reserve price
        "QmTestMetadata123",
        60, // 60 minutes meeting duration
        "Test Host",
        "Test Event",
        Math.floor(Date.now() / 1000) + 86400,
        Math.floor(Date.now() / 1000) + 86400,
        Math.floor(Date.now() / 1000) + 90000,
        "https://example.com/profile.jpg"
    );
    console.log("✅ Auction created with ID:", auctionId.toString());

    // Test multiple bidding scenario
    console.log("\n💰 Testing multiple bidding scenario...");
    
    // Bid 1: User A bids 1.5 AVAX
    console.log("\n1️⃣ BidderA bids 1.5 AVAX...");
    await contract.connect(bidderA).placeBid(1, { value: ethers.utils.parseEther("1.5") });
    
    const statusA1 = await contract.getUserBidStatusDetailed(1, bidderA.address);
    console.log("   BidderA status:", {
        isWinning: statusA1.isWinning,
        hasWon: statusA1.hasWon,
        myBidAmount: ethers.utils.formatEther(statusA1.myBidAmount)
    });

    // Bid 2: User B bids 2.0 AVAX
    console.log("\n2️⃣ BidderB bids 2.0 AVAX...");
    await contract.connect(bidderB).placeBid(1, { value: ethers.utils.parseEther("2.0") });
    
    const statusA2 = await contract.getUserBidStatusDetailed(1, bidderA.address);
    const statusB1 = await contract.getUserBidStatusDetailed(1, bidderB.address);
    console.log("   BidderA status:", { isWinning: statusA2.isWinning, hasWon: statusA2.hasWon });
    console.log("   BidderB status:", { isWinning: statusB1.isWinning, hasWon: statusB1.hasWon });

    // Bid 3: User C bids 2.5 AVAX
    console.log("\n3️⃣ BidderC bids 2.5 AVAX...");
    await contract.connect(bidderC).placeBid(1, { value: ethers.utils.parseEther("2.5") });
    
    const statusA3 = await contract.getUserBidStatusDetailed(1, bidderA.address);
    const statusB2 = await contract.getUserBidStatusDetailed(1, bidderB.address);
    const statusC1 = await contract.getUserBidStatusDetailed(1, bidderC.address);
    console.log("   BidderA status:", { isWinning: statusA3.isWinning, hasWon: statusA3.hasWon });
    console.log("   BidderB status:", { isWinning: statusB2.isWinning, hasWon: statusB2.hasWon });
    console.log("   BidderC status:", { isWinning: statusC1.isWinning, hasWon: statusC1.hasWon });

    // Bid 4: User A bids again with 3.0 AVAX
    console.log("\n4️⃣ BidderA bids again with 3.0 AVAX...");
    await contract.connect(bidderA).placeBid(1, { value: ethers.utils.parseEther("3.0") });
    
    const statusA4 = await contract.getUserBidStatusDetailed(1, bidderA.address);
    const statusB3 = await contract.getUserBidStatusDetailed(1, bidderB.address);
    const statusC2 = await contract.getUserBidStatusDetailed(1, bidderC.address);
    console.log("   BidderA status:", { isWinning: statusA4.isWinning, hasWon: statusA4.hasWon });
    console.log("   BidderB status:", { isWinning: statusB3.isWinning, hasWon: statusB3.hasWon });
    console.log("   BidderC status:", { isWinning: statusC2.isWinning, hasWon: statusC2.hasWon });

    // Bid 5: User D bids 3.5 AVAX
    console.log("\n5️⃣ BidderD bids 3.5 AVAX...");
    await contract.connect(bidderD).placeBid(1, { value: ethers.utils.parseEther("3.5") });
    
    const statusA5 = await contract.getUserBidStatusDetailed(1, bidderA.address);
    const statusB4 = await contract.getUserBidStatusDetailed(1, bidderB.address);
    const statusC3 = await contract.getUserBidStatusDetailed(1, bidderC.address);
    const statusD1 = await contract.getUserBidStatusDetailed(1, bidderD.address);
    console.log("   BidderA status:", { isWinning: statusA5.isWinning, hasWon: statusA5.hasWon });
    console.log("   BidderB status:", { isWinning: statusB4.isWinning, hasWon: statusB4.hasWon });
    console.log("   BidderC status:", { isWinning: statusC3.isWinning, hasWon: statusC3.hasWon });
    console.log("   BidderD status:", { isWinning: statusD1.isWinning, hasWon: statusD1.hasWon });

    // Bid 6: User E bids 4.0 AVAX
    console.log("\n6️⃣ BidderE bids 4.0 AVAX...");
    await contract.connect(bidderE).placeBid(1, { value: ethers.utils.parseEther("4.0") });
    
    const statusA6 = await contract.getUserBidStatusDetailed(1, bidderA.address);
    const statusB5 = await contract.getUserBidStatusDetailed(1, bidderB.address);
    const statusC4 = await contract.getUserBidStatusDetailed(1, bidderC.address);
    const statusD2 = await contract.getUserBidStatusDetailed(1, bidderD.address);
    const statusE1 = await contract.getUserBidStatusDetailed(1, bidderE.address);
    console.log("   BidderA status:", { isWinning: statusA6.isWinning, hasWon: statusA6.hasWon });
    console.log("   BidderB status:", { isWinning: statusB5.isWinning, hasWon: statusB5.hasWon });
    console.log("   BidderC status:", { isWinning: statusC4.isWinning, hasWon: statusC4.hasWon });
    console.log("   BidderD status:", { isWinning: statusD2.isWinning, hasWon: statusD2.hasWon });
    console.log("   BidderE status:", { isWinning: statusE1.isWinning, hasWon: statusE1.hasWon });

    // Check pending returns
    console.log("\n💰 Checking pending returns...");
    const pendingA = await contract.getPendingReturn(1, bidderA.address);
    const pendingB = await contract.getPendingReturn(1, bidderB.address);
    const pendingC = await contract.getPendingReturn(1, bidderC.address);
    const pendingD = await contract.getPendingReturn(1, bidderD.address);
    const pendingE = await contract.getPendingReturn(1, bidderE.address);
    
    console.log("   BidderA pending:", ethers.utils.formatEther(pendingA), "AVAX");
    console.log("   BidderB pending:", ethers.utils.formatEther(pendingB), "AVAX");
    console.log("   BidderC pending:", ethers.utils.formatEther(pendingC), "AVAX");
    console.log("   BidderD pending:", ethers.utils.formatEther(pendingD), "AVAX");
    console.log("   BidderE pending:", ethers.utils.formatEther(pendingE), "AVAX");

    // End auction
    console.log("\n🏁 Ending auction...");
    for (let i = 0; i < 1000; i++) {
        await ethers.provider.send("evm_mine");
    }
    await contract.endAuction(1);

    // Check final statuses
    console.log("\n📊 Final statuses after auction ends:");
    const finalA = await contract.getUserBidStatusDetailed(1, bidderA.address);
    const finalB = await contract.getUserBidStatusDetailed(1, bidderB.address);
    const finalC = await contract.getUserBidStatusDetailed(1, bidderC.address);
    const finalD = await contract.getUserBidStatusDetailed(1, bidderD.address);
    const finalE = await contract.getUserBidStatusDetailed(1, bidderE.address);
    
    console.log("   BidderA final:", { isWinning: finalA.isWinning, hasWon: finalA.hasWon });
    console.log("   BidderB final:", { isWinning: finalB.isWinning, hasWon: finalB.hasWon });
    console.log("   BidderC final:", { isWinning: finalC.isWinning, hasWon: finalC.hasWon });
    console.log("   BidderD final:", { isWinning: finalD.isWinning, hasWon: finalD.hasWon });
    console.log("   BidderE final:", { isWinning: finalE.isWinning, hasWon: finalE.hasWon });

    // Check dashboard data
    console.log("\n📊 Dashboard data:");
    const dashboardA = await contract.getUserDashboardCategorized(bidderA.address);
    const dashboardB = await contract.getUserDashboardCategorized(bidderB.address);
    const dashboardC = await contract.getUserDashboardCategorized(bidderC.address);
    const dashboardD = await contract.getUserDashboardCategorized(bidderD.address);
    const dashboardE = await contract.getUserDashboardCategorized(bidderE.address);
    
    console.log("   BidderA won auctions:", dashboardA.pastEventAuctions.length);
    console.log("   BidderB won auctions:", dashboardB.pastEventAuctions.length);
    console.log("   BidderC won auctions:", dashboardC.pastEventAuctions.length);
    console.log("   BidderD won auctions:", dashboardD.pastEventAuctions.length);
    console.log("   BidderE won auctions:", dashboardE.pastEventAuctions.length);

    // Summary
    console.log("\n📋 TEST SUMMARY");
    console.log("===============");
    
    const onlyEwon = finalE.hasWon && !finalA.hasWon && !finalB.hasWon && !finalC.hasWon && !finalD.hasWon;
    const onlyEindashboard = dashboardE.pastEventAuctions.length === 1 && 
                             dashboardA.pastEventAuctions.length === 0 && 
                             dashboardB.pastEventAuctions.length === 0 && 
                             dashboardC.pastEventAuctions.length === 0 && 
                             dashboardD.pastEventAuctions.length === 0;
    
    console.log("✅ Only BidderE should have won:", onlyEwon ? "PASS" : "FAIL");
    console.log("✅ Only BidderE should appear in dashboard:", onlyEindashboard ? "PASS" : "FAIL");
    console.log("✅ All others should have pending returns:", 
                (pendingA.gt(0) && pendingB.gt(0) && pendingC.gt(0) && pendingD.gt(0) && pendingE.eq(0)) ? "PASS" : "FAIL");
    
    if (onlyEwon && onlyEindashboard) {
        console.log("\n🎉 MULTIPLE BIDDING SCENARIO TEST PASSED!");
        console.log("✅ Only the highest bidder wins, regardless of multiple bids!");
    } else {
        console.log("\n❌ MULTIPLE BIDDING SCENARIO TEST FAILED!");
        console.log("❌ There are still issues with multiple bidding logic!");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Test failed:", error);
        process.exit(1);
    });
