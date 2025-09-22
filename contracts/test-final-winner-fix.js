const { ethers } = require("hardhat");

async function main() {
    console.log("🧪 FINAL COMPREHENSIVE WINNER DETERMINATION TEST");
    console.log("===============================================");

    // Get signers
    const [deployer, host, bidder1, bidder2, bidder3] = await ethers.getSigners();
    console.log("📋 Test accounts:");
    console.log("  Deployer:", deployer.address);
    console.log("  Host:", host.address);
    console.log("  Bidder1:", bidder1.address);
    console.log("  Bidder2:", bidder2.address);
    console.log("  Bidder3:", bidder3.address);

    // Deploy contract
    console.log("\n🚀 Deploying MeetingAuction contract...");
    const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
    const contract = await MeetingAuction.deploy();
    await contract.deployed();
    console.log("✅ Contract deployed at:", contract.address);

    // Test 1: Create auction
    console.log("\n📝 Test 1: Creating auction...");
    const auctionId = await contract.connect(host).createAuction(
        host.address,
        "test_host_123",
        1000, // 1000 blocks duration
        ethers.utils.parseEther("1.0"), // 1 AVAX reserve price
        "QmTestMetadata123",
        60, // 60 minutes meeting duration
        "Test Host",
        "Test Event",
        Math.floor(Date.now() / 1000) + 86400, // 1 day from now
        Math.floor(Date.now() / 1000) + 86400, // Start time
        Math.floor(Date.now() / 1000) + 90000, // End time
        "https://example.com/profile.jpg"
    );
    console.log("✅ Auction created with ID:", auctionId.toString());

    // Test 2: First bidder places bid
    console.log("\n💰 Test 2: Bidder1 places first bid...");
    await contract.connect(bidder1).placeBid(1, { value: ethers.utils.parseEther("1.5") });
    
    // Check bidder1's status
    const bidder1Status = await contract.getUserBidStatusDetailed(1, bidder1.address);
    console.log("  Bidder1 status:", {
        status: bidder1Status.status,
        isWinning: bidder1Status.isWinning,
        hasWon: bidder1Status.hasWon,
        myBidAmount: ethers.utils.formatEther(bidder1Status.myBidAmount),
        currentBidAmount: ethers.utils.formatEther(bidder1Status.currentBidAmount)
    });

    // Test 3: Second bidder places higher bid
    console.log("\n💰 Test 3: Bidder2 places higher bid...");
    await contract.connect(bidder2).placeBid(1, { value: ethers.utils.parseEther("2.0") });
    
    // Check both bidders' status
    const bidder1StatusAfter = await contract.getUserBidStatusDetailed(1, bidder1.address);
    const bidder2Status = await contract.getUserBidStatusDetailed(1, bidder2.address);
    
    console.log("  Bidder1 status after being outbid:", {
        status: bidder1StatusAfter.status,
        isWinning: bidder1StatusAfter.isWinning,
        hasWon: bidder1StatusAfter.hasWon
    });
    
    console.log("  Bidder2 status (new highest):", {
        status: bidder2Status.status,
        isWinning: bidder2Status.isWinning,
        hasWon: bidder2Status.hasWon
    });

    // Test 4: Third bidder places even higher bid
    console.log("\n💰 Test 4: Bidder3 places highest bid...");
    await contract.connect(bidder3).placeBid(1, { value: ethers.utils.parseEther("3.0") });
    
    // Check all bidders' status
    const bidder1FinalStatus = await contract.getUserBidStatusDetailed(1, bidder1.address);
    const bidder2FinalStatus = await contract.getUserBidStatusDetailed(1, bidder2.address);
    const bidder3Status = await contract.getUserBidStatusDetailed(1, bidder3.address);
    
    console.log("  Final statuses:");
    console.log("    Bidder1:", {
        status: bidder1FinalStatus.status,
        isWinning: bidder1FinalStatus.isWinning,
        hasWon: bidder1FinalStatus.hasWon
    });
    console.log("    Bidder2:", {
        status: bidder2FinalStatus.status,
        isWinning: bidder2FinalStatus.isWinning,
        hasWon: bidder2FinalStatus.hasWon
    });
    console.log("    Bidder3:", {
        status: bidder3Status.status,
        isWinning: bidder3Status.isWinning,
        hasWon: bidder3Status.hasWon
    });

    // Test 5: Check pending returns
    console.log("\n💰 Test 5: Checking pending returns...");
    const bidder1Pending = await contract.getPendingReturn(1, bidder1.address);
    const bidder2Pending = await contract.getPendingReturn(1, bidder2.address);
    const bidder3Pending = await contract.getPendingReturn(1, bidder3.address);
    
    console.log("  Pending returns:");
    console.log("    Bidder1:", ethers.utils.formatEther(bidder1Pending), "AVAX");
    console.log("    Bidder2:", ethers.utils.formatEther(bidder2Pending), "AVAX");
    console.log("    Bidder3:", ethers.utils.formatEther(bidder3Pending), "AVAX");

    // Test 6: Check dashboard data
    console.log("\n📊 Test 6: Checking dashboard data...");
    const bidder1Dashboard = await contract.getUserDashboardCategorized(bidder1.address);
    const bidder2Dashboard = await contract.getUserDashboardCategorized(bidder2.address);
    const bidder3Dashboard = await contract.getUserDashboardCategorized(bidder3.address);
    
    console.log("  Bidder1 dashboard - Past events:", bidder1Dashboard.pastEventAuctions.length);
    console.log("  Bidder2 dashboard - Past events:", bidder2Dashboard.pastEventAuctions.length);
    console.log("  Bidder3 dashboard - Past events:", bidder3Dashboard.pastEventAuctions.length);

    // Test 7: End auction
    console.log("\n🏁 Test 7: Ending auction...");
    
    // Fast forward blocks to end the auction
    for (let i = 0; i < 1000; i++) {
        await ethers.provider.send("evm_mine");
    }
    
    await contract.endAuction(1);
    
    // Check final statuses after auction ends
    const bidder1EndStatus = await contract.getUserBidStatusDetailed(1, bidder1.address);
    const bidder2EndStatus = await contract.getUserBidStatusDetailed(1, bidder2.address);
    const bidder3EndStatus = await contract.getUserBidStatusDetailed(1, bidder3.address);
    
    console.log("  Final statuses after auction ends:");
    console.log("    Bidder1:", {
        status: bidder1EndStatus.status,
        isWinning: bidder1EndStatus.isWinning,
        hasWon: bidder1EndStatus.hasWon
    });
    console.log("    Bidder2:", {
        status: bidder2EndStatus.status,
        isWinning: bidder2EndStatus.isWinning,
        hasWon: bidder2EndStatus.hasWon
    });
    console.log("    Bidder3:", {
        status: bidder3EndStatus.status,
        isWinning: bidder3EndStatus.isWinning,
        hasWon: bidder3EndStatus.hasWon
    });

    // Test 8: Check dashboard data after auction ends
    console.log("\n📊 Test 8: Checking dashboard data after auction ends...");
    const bidder1FinalDashboard = await contract.getUserDashboardCategorized(bidder1.address);
    const bidder2FinalDashboard = await contract.getUserDashboardCategorized(bidder2.address);
    const bidder3FinalDashboard = await contract.getUserDashboardCategorized(bidder3.address);
    
    console.log("  Bidder1 dashboard - Past events:", bidder1FinalDashboard.pastEventAuctions.length);
    console.log("  Bidder2 dashboard - Past events:", bidder2FinalDashboard.pastEventAuctions.length);
    console.log("  Bidder3 dashboard - Past events:", bidder3FinalDashboard.pastEventAuctions.length);

    // Test 9: Check contract balance and refunds
    console.log("\n💰 Test 9: Checking contract balance and refunds...");
    const contractBalance = await contract.getContractBalance();
    console.log("  Contract balance:", ethers.utils.formatEther(contractBalance), "AVAX");
    
    const bidder1PendingAfter = await contract.getPendingReturn(1, bidder1.address);
    const bidder2PendingAfter = await contract.getPendingReturn(1, bidder2.address);
    const bidder3PendingAfter = await contract.getPendingReturn(1, bidder3.address);
    
    console.log("  Pending returns after auction ends:");
    console.log("    Bidder1:", ethers.utils.formatEther(bidder1PendingAfter), "AVAX");
    console.log("    Bidder2:", ethers.utils.formatEther(bidder2PendingAfter), "AVAX");
    console.log("    Bidder3:", ethers.utils.formatEther(bidder3PendingAfter), "AVAX");

    // Summary
    console.log("\n📋 FINAL TEST SUMMARY");
    console.log("====================");
    
    const onlyBidder3Won = bidder3EndStatus.hasWon && !bidder1EndStatus.hasWon && !bidder2EndStatus.hasWon;
    const onlyBidder3InDashboard = bidder3FinalDashboard.pastEventAuctions.length === 1 && 
                                   bidder1FinalDashboard.pastEventAuctions.length === 0 && 
                                   bidder2FinalDashboard.pastEventAuctions.length === 0;
    const properRefunds = bidder1PendingAfter.gt(0) && bidder2PendingAfter.gt(0) && bidder3PendingAfter.eq(0);
    
    console.log("✅ Only Bidder3 should have won:", onlyBidder3Won ? "PASS" : "FAIL");
    console.log("✅ Only Bidder3 should appear in dashboard:", onlyBidder3InDashboard ? "PASS" : "FAIL");
    console.log("✅ Bidder1 and Bidder2 should have pending returns:", properRefunds ? "PASS" : "FAIL");
    console.log("✅ Bidder3 should have no pending returns:", bidder3PendingAfter.eq(0) ? "PASS" : "FAIL");
    
    if (onlyBidder3Won && onlyBidder3InDashboard && properRefunds) {
        console.log("\n🎉 ALL TESTS PASSED! Winner determination is working correctly.");
        console.log("✅ Smart contract is ready for deployment!");
    } else {
        console.log("\n❌ SOME TESTS FAILED! There are still issues with winner determination.");
        console.log("❌ DO NOT DEPLOY until all issues are fixed!");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Test failed:", error);
        process.exit(1);
    });
