const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 TESTING FRONTEND INTEGRATION");
  console.log("=" * 60);
  
  const contractAddress = "0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC";
  const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);
  
  const [owner] = await ethers.getSigners();
  
  console.log("📋 Contract Address:", contractAddress);
  console.log("🌐 Network: Fuji Testnet");
  console.log("👤 Test Account:", owner.address);
  console.log("=" * 60);
  
  const testResults = {
    passed: 0,
    failed: 0,
    total: 0
  };
  
  function logTest(testName, success, details = "") {
    testResults.total++;
    if (success) {
      testResults.passed++;
      console.log(`✅ ${testName} - PASSED`);
    } else {
      testResults.failed++;
      console.log(`❌ ${testName} - FAILED`);
    }
    if (details) console.log(`   ${details}`);
  }
  
  try {
    // ========================================
    // 1. TEST ALL VIEW FUNCTIONS
    // ========================================
    console.log("\n📊 1. TESTING ALL VIEW FUNCTIONS");
    console.log("-" * 40);
    
    // Basic contract info
    const viewFunctions = [
      { name: "name", params: [], expected: "MeetingPass" },
      { name: "symbol", params: [], expected: "MEET" },
      { name: "platformFee", params: [], expected: "250" },
      { name: "getMaxAuctionsPerTwitterId", params: [], expected: "3" },
      { name: "getContractBalance", params: [], expected: ">0" }
    ];
    
    for (const func of viewFunctions) {
      try {
        const result = await contract[func.name](...func.params);
        const success = func.expected.startsWith(">") ? 
          result.gt(0) : result.toString() === func.expected;
        logTest(func.name, success, `Result: ${result.toString()}`);
      } catch (error) {
        logTest(func.name, false, error.message);
      }
    }
    
    // ========================================
    // 2. TEST AUCTION CREATION FLOW
    // ========================================
    console.log("\n🏗️ 2. TESTING AUCTION CREATION FLOW");
    console.log("-" * 40);
    
    const testTwitterId = "@integrationtest";
    
    // Test validation functions
    try {
      const canCreate = await contract.canCreateAuction(testTwitterId);
      logTest("canCreateAuction", canCreate === true, `Can create: ${canCreate}`);
    } catch (error) {
      logTest("canCreateAuction", false, error.message);
    }
    
    try {
      const count = await contract.getTwitterIdAuctionCount(testTwitterId);
      logTest("getTwitterIdAuctionCount", count.toString() === "0", `Count: ${count}`);
    } catch (error) {
      logTest("getTwitterIdAuctionCount", false, error.message);
    }
    
    // Create test auction
    let auctionId;
    try {
      const tx = await contract.createAuction(
        owner.address,
        testTwitterId,
        100,
        ethers.utils.parseEther("0.1"),
        "QmTestIntegration",
        60,
        "Integration Test Host",
        "Integration Test Event",
        Math.floor(Date.now() / 1000) + 86400,
        Math.floor(Date.now() / 1000) + 86400 + 3600,
        Math.floor(Date.now() / 1000) + 86400 + 7200,
        "https://example.com/profile.jpg",
        "https://meet.google.com/test"
      );
      const receipt = await tx.wait();
      auctionId = receipt.events?.find(e => e.event === "AuctionCreated")?.args?.auctionId;
      logTest("createAuction", !!auctionId, `Auction ID: ${auctionId}`);
    } catch (error) {
      logTest("createAuction", false, error.message);
    }
    
    // ========================================
    // 3. TEST AUCTION QUERY FUNCTIONS
    // ========================================
    console.log("\n📊 3. TESTING AUCTION QUERY FUNCTIONS");
    console.log("-" * 40);
    
    if (auctionId) {
      // Test getAuction
      try {
        const auction = await contract.getAuction(auctionId);
        logTest("getAuction", auction.id.toString() === auctionId.toString(), 
          `Auction ID: ${auction.id}, Host: ${auction.host}`);
      } catch (error) {
        logTest("getAuction", false, error.message);
      }
      
      // Test getActiveAuctions
      try {
        const activeAuctions = await contract.getActiveAuctions(10);
        const isActive = activeAuctions.includes(auctionId);
        logTest("getActiveAuctions", isActive, `Found ${activeAuctions.length} active auctions`);
      } catch (error) {
        logTest("getActiveAuctions", false, error.message);
      }
      
      // Test getAuctionBidCount
      try {
        const bidCount = await contract.getAuctionBidCount(auctionId);
        logTest("getAuctionBidCount", bidCount.toString() === "0", `Bid count: ${bidCount}`);
      } catch (error) {
        logTest("getAuctionBidCount", false, error.message);
      }
      
      // Test getAuctionBidHistory
      try {
        const bidHistory = await contract.getAuctionBidHistory(auctionId);
        logTest("getAuctionBidHistory", Array.isArray(bidHistory), 
          `History length: ${bidHistory.length}`);
      } catch (error) {
        logTest("getAuctionBidHistory", false, error.message);
      }
    }
    
    // ========================================
    // 4. TEST DASHBOARD FUNCTIONS
    // ========================================
    console.log("\n📊 4. TESTING DASHBOARD FUNCTIONS");
    console.log("-" * 40);
    
    try {
      const hostDashboard = await contract.getHostDashboardCategorized(owner.address);
      logTest("getHostDashboardCategorized", 
        Array.isArray(hostDashboard.upcomingEvents) && 
        Array.isArray(hostDashboard.eventsInAuction) && 
        Array.isArray(hostDashboard.pastEvents),
        `Upcoming: ${hostDashboard.upcomingEvents.length}, InAuction: ${hostDashboard.eventsInAuction.length}, Past: ${hostDashboard.pastEvents.length}`);
    } catch (error) {
      logTest("getHostDashboardCategorized", false, error.message);
    }
    
    try {
      const userDashboard = await contract.getUserDashboardCategorized(owner.address);
      logTest("getUserDashboardCategorized", 
        Array.isArray(userDashboard.myBids) && 
        Array.isArray(userDashboard.myBidAuctions) && 
        Array.isArray(userDashboard.pastEvents) && 
        Array.isArray(userDashboard.pastEventAuctions),
        `MyBids: ${userDashboard.myBids.length}, MyBidAuctions: ${userDashboard.myBidAuctions.length}`);
    } catch (error) {
      logTest("getUserDashboardCategorized", false, error.message);
    }
    
    // ========================================
    // 5. TEST BIDDING FUNCTIONS
    // ========================================
    console.log("\n💰 5. TESTING BIDDING FUNCTIONS");
    console.log("-" * 40);
    
    if (auctionId) {
      // Test getUserBidStatus
      try {
        const bidStatus = await contract.getUserBidStatus(auctionId, owner.address);
        logTest("getUserBidStatus", typeof bidStatus === "string", `Status: ${bidStatus}`);
      } catch (error) {
        logTest("getUserBidStatus", false, error.message);
      }
      
      // Test getUserBidStatusDetailed
      try {
        const detailedStatus = await contract.getUserBidStatusDetailed(auctionId, owner.address);
        logTest("getUserBidStatusDetailed", 
          typeof detailedStatus.status === "string" && 
          typeof detailedStatus.isWinning === "boolean",
          `Status: ${detailedStatus.status}, Winning: ${detailedStatus.isWinning}`);
      } catch (error) {
        logTest("getUserBidStatusDetailed", false, error.message);
      }
      
      // Test getUserBidAuctions
      try {
        const userBidAuctions = await contract.getUserBidAuctions(owner.address);
        logTest("getUserBidAuctions", Array.isArray(userBidAuctions), 
          `User bid auctions: ${userBidAuctions.length}`);
      } catch (error) {
        logTest("getUserBidAuctions", false, error.message);
      }
    }
    
    // ========================================
    // 6. TEST REFUND FUNCTIONS
    // ========================================
    console.log("\n💸 6. TESTING REFUND FUNCTIONS");
    console.log("-" * 40);
    
    try {
      const pendingReturns = await contract.getPendingReturn(auctionId || 0, owner.address);
      logTest("getPendingReturn", pendingReturns.gte(0), 
        `Pending return: ${ethers.utils.formatEther(pendingReturns)} ETH`);
    } catch (error) {
      logTest("getPendingReturn", false, error.message);
    }
    
    // ========================================
    // 7. TEST NFT FUNCTIONS
    // ========================================
    console.log("\n🎫 7. TESTING NFT FUNCTIONS");
    console.log("-" * 40);
    
    try {
      const nfts = await contract.getNFTsOwnedByUser(owner.address);
      logTest("getNFTsOwnedByUser", 
        Array.isArray(nfts.tokenIds) && Array.isArray(nfts.auctionIds),
        `NFTs owned: ${nfts.tokenIds.length}`);
    } catch (error) {
      logTest("getNFTsOwnedByUser", false, error.message);
    }
    
    if (auctionId) {
      try {
        const nftMetadata = await contract.getNFTMetadata(auctionId);
        logTest("getNFTMetadata", 
          nftMetadata.auctionId.toString() === auctionId.toString(),
          `NFT for auction: ${nftMetadata.auctionId}`);
      } catch (error) {
        logTest("getNFTMetadata", false, error.message);
      }
    }
    
    // ========================================
    // 8. TEST UTILITY FUNCTIONS
    // ========================================
    console.log("\n🔧 8. TESTING UTILITY FUNCTIONS");
    console.log("-" * 40);
    
    try {
      const canAccess = await contract.canAccessMeeting(auctionId || 0, owner.address);
      logTest("canAccessMeeting", typeof canAccess === "boolean", `Can access: ${canAccess}`);
    } catch (error) {
      logTest("canAccessMeeting", false, error.message);
    }
    
    try {
      const canBurn = await contract.canBurnForMeeting(auctionId || 0, owner.address);
      logTest("canBurnForMeeting", typeof canBurn === "boolean", `Can burn: ${canBurn}`);
    } catch (error) {
      logTest("canBurnForMeeting", false, error.message);
    }
    
    try {
      const canCancel = await contract.canCancelAuction(auctionId || 0, owner.address);
      logTest("canCancelAuction", typeof canCancel === "boolean", `Can cancel: ${canCancel}`);
    } catch (error) {
      logTest("canCancelAuction", false, error.message);
    }
    
    // ========================================
    // 9. TEST BATCH OPERATIONS
    // ========================================
    console.log("\n🔄 9. TESTING BATCH OPERATIONS");
    console.log("-" * 40);
    
    try {
      const expiredAuctions = await contract.checkAndEndExpiredAuctions([auctionId || 0]);
      logTest("checkAndEndExpiredAuctions", true, "Batch operation completed");
    } catch (error) {
      logTest("checkAndEndExpiredAuctions", false, error.message);
    }
    
    // ========================================
    // 10. FINAL SUMMARY
    // ========================================
    console.log("\n" + "=" * 60);
    console.log("📊 FRONTEND INTEGRATION TEST SUMMARY");
    console.log("=" * 60);
    console.log(`✅ Passed: ${testResults.passed}`);
    console.log(`❌ Failed: ${testResults.failed}`);
    console.log(`📊 Total: ${testResults.total}`);
    console.log(`🎯 Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`);
    
    if (testResults.failed === 0) {
      console.log("\n🎉 ALL FRONTEND INTEGRATION TESTS PASSED!");
      console.log("✅ Contract is fully compatible with frontend");
      console.log("✅ All functions are working correctly");
      console.log("✅ Ready for production deployment");
    } else {
      console.log(`\n⚠️  ${testResults.failed} tests failed.`);
      console.log("❌ Some functions need attention before production");
    }
    
    console.log("=" * 60);
    
  } catch (error) {
    console.error("💥 Test execution failed:", error);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
