const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 COMPREHENSIVE CONTRACT TESTING");
  console.log("=" * 60);
  
  const contractAddress = "0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC";
  const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);
  
  // Get test accounts
  const signers = await ethers.getSigners();
  console.log("📊 Available signers:", signers.length);
  
  if (signers.length < 5) {
    console.log("❌ Not enough signers available. Need at least 5 accounts.");
    console.log("Available signers:", signers.length);
    return;
  }
  
  const [owner, host1, bidder1, bidder2, bidder3] = signers;
  
  console.log("📋 Contract Address:", contractAddress);
  console.log("🌐 Network: Fuji Testnet");
  console.log("👥 Test Accounts:");
  console.log("  Owner:", owner.address);
  console.log("  Host1:", host1.address);
  console.log("  Bidder1:", bidder1.address);
  console.log("  Bidder2:", bidder2.address);
  console.log("  Bidder3:", bidder3.address);
  console.log("=" * 60);
  
  // Test results tracking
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
    // 1. BASIC CONTRACT INFO TESTS
    // ========================================
    console.log("\n📊 1. BASIC CONTRACT INFO TESTS");
    console.log("-" * 40);
    
    try {
      const name = await contract.name();
      logTest("Contract Name", name === "MeetingPass", `Name: ${name}`);
    } catch (error) {
      logTest("Contract Name", false, error.message);
    }
    
    try {
      const symbol = await contract.symbol();
      logTest("Contract Symbol", symbol === "MEET", `Symbol: ${symbol}`);
    } catch (error) {
      logTest("Contract Symbol", false, error.message);
    }
    
    try {
      const platformFee = await contract.platformFee();
      logTest("Platform Fee", platformFee.toString() === "250", `Fee: ${platformFee} basis points`);
    } catch (error) {
      logTest("Platform Fee", false, error.message);
    }
    
    try {
      const maxAuctions = await contract.getMaxAuctionsPerTwitterId();
      logTest("Max Auctions Per Twitter ID", maxAuctions.toString() === "3", `Max: ${maxAuctions}`);
    } catch (error) {
      logTest("Max Auctions Per Twitter ID", false, error.message);
    }
    
    // ========================================
    // 2. AUCTION CREATION LIMIT TESTS
    // ========================================
    console.log("\n🏗️ 2. AUCTION CREATION LIMIT TESTS");
    console.log("-" * 40);
    
    const testTwitterId = "@testuser123";
    
    try {
      const canCreate1 = await contract.canCreateAuction(testTwitterId);
      logTest("Can Create First Auction", canCreate1 === true, `Result: ${canCreate1}`);
    } catch (error) {
      logTest("Can Create First Auction", false, error.message);
    }
    
    try {
      const count1 = await contract.getTwitterIdAuctionCount(testTwitterId);
      logTest("Initial Auction Count", count1.toString() === "0", `Count: ${count1}`);
    } catch (error) {
      logTest("Initial Auction Count", false, error.message);
    }
    
    // Create first auction
    console.log("\n📝 Creating First Auction...");
    try {
      const tx1 = await contract.connect(host1).createAuction(
        host1.address,
        testTwitterId,
        100, // duration in blocks
        ethers.utils.parseEther("0.1"), // reserve price
        "QmTest1", // metadata IPFS
        60, // meeting duration in minutes
        "Test Host 1", // seller name
        "Test Event 1", // event name
        Math.floor(Date.now() / 1000) + 86400, // event date (tomorrow)
        Math.floor(Date.now() / 1000) + 86400 + 3600, // start time
        Math.floor(Date.now() / 1000) + 86400 + 7200, // end time
        "https://example.com/profile1.jpg", // profile picture
        "https://meet.google.com/test1" // meeting URL
      );
      await tx1.wait();
      logTest("First Auction Creation", true, "Auction created successfully");
    } catch (error) {
      logTest("First Auction Creation", false, error.message);
    }
    
    // Check count after first auction
    try {
      const count2 = await contract.getTwitterIdAuctionCount(testTwitterId);
      logTest("Auction Count After First", count2.toString() === "1", `Count: ${count2}`);
    } catch (error) {
      logTest("Auction Count After First", false, error.message);
    }
    
    // Create second auction
    console.log("\n📝 Creating Second Auction...");
    try {
      const tx2 = await contract.connect(host1).createAuction(
        host1.address,
        testTwitterId,
        100,
        ethers.utils.parseEther("0.2"),
        "QmTest2",
        90,
        "Test Host 1",
        "Test Event 2",
        Math.floor(Date.now() / 1000) + 172800, // day after tomorrow
        Math.floor(Date.now() / 1000) + 172800 + 3600,
        Math.floor(Date.now() / 1000) + 172800 + 7200,
        "https://example.com/profile1.jpg",
        "https://meet.google.com/test2"
      );
      await tx2.wait();
      logTest("Second Auction Creation", true, "Auction created successfully");
    } catch (error) {
      logTest("Second Auction Creation", false, error.message);
    }
    
    // Create third auction
    console.log("\n📝 Creating Third Auction...");
    try {
      const tx3 = await contract.connect(host1).createAuction(
        host1.address,
        testTwitterId,
        100,
        ethers.utils.parseEther("0.3"),
        "QmTest3",
        120,
        "Test Host 1",
        "Test Event 3",
        Math.floor(Date.now() / 1000) + 259200, // 3 days from now
        Math.floor(Date.now() / 1000) + 259200 + 3600,
        Math.floor(Date.now() / 1000) + 259200 + 7200,
        "https://example.com/profile1.jpg",
        "https://meet.google.com/test3"
      );
      await tx3.wait();
      logTest("Third Auction Creation", true, "Auction created successfully");
    } catch (error) {
      logTest("Third Auction Creation", false, error.message);
    }
    
    // Check count after third auction
    try {
      const count3 = await contract.getTwitterIdAuctionCount(testTwitterId);
      logTest("Auction Count After Third", count3.toString() === "3", `Count: ${count3}`);
    } catch (error) {
      logTest("Auction Count After Third", false, error.message);
    }
    
    // Try to create fourth auction (should fail)
    console.log("\n📝 Attempting Fourth Auction (Should Fail)...");
    try {
      const tx4 = await contract.connect(host1).createAuction(
        host1.address,
        testTwitterId,
        100,
        ethers.utils.parseEther("0.4"),
        "QmTest4",
        150,
        "Test Host 1",
        "Test Event 4",
        Math.floor(Date.now() / 1000) + 345600, // 4 days from now
        Math.floor(Date.now() / 1000) + 345600 + 3600,
        Math.floor(Date.now() / 1000) + 345600 + 7200,
        "https://example.com/profile1.jpg",
        "https://meet.google.com/test4"
      );
      await tx4.wait();
      logTest("Fourth Auction Creation", false, "Should have failed but succeeded");
    } catch (error) {
      logTest("Fourth Auction Creation", true, `Correctly failed: ${error.message}`);
    }
    
    // Check if can create after reaching limit
    try {
      const canCreate4 = await contract.canCreateAuction(testTwitterId);
      logTest("Can Create After Limit", canCreate4 === false, `Result: ${canCreate4}`);
    } catch (error) {
      logTest("Can Create After Limit", false, error.message);
    }
    
    // ========================================
    // 3. BIDDING TESTS
    // ========================================
    console.log("\n💰 3. BIDDING TESTS");
    console.log("-" * 40);
    
    // Get the first auction ID
    let auctionId;
    try {
      const activeAuctions = await contract.getActiveAuctions(10);
      auctionId = activeAuctions[0];
      logTest("Get Active Auctions", activeAuctions.length > 0, `Found ${activeAuctions.length} auctions`);
    } catch (error) {
      logTest("Get Active Auctions", false, error.message);
    }
    
    if (auctionId) {
      // Test bidding
      console.log(`\n🎯 Testing Bidding on Auction ${auctionId}...`);
      
      try {
        const bidAmount1 = ethers.utils.parseEther("0.15");
        const tx1 = await contract.connect(bidder1).placeBid(auctionId, { value: bidAmount1 });
        await tx1.wait();
        logTest("First Bid", true, `Bid: ${ethers.utils.formatEther(bidAmount1)} ETH`);
      } catch (error) {
        logTest("First Bid", false, error.message);
      }
      
      try {
        const bidAmount2 = ethers.utils.parseEther("0.25");
        const tx2 = await contract.connect(bidder2).placeBid(auctionId, { value: bidAmount2 });
        await tx2.wait();
        logTest("Second Bid", true, `Bid: ${ethers.utils.formatEther(bidAmount2)} ETH`);
      } catch (error) {
        logTest("Second Bid", false, error.message);
      }
      
      try {
        const bidAmount3 = ethers.utils.parseEther("0.35");
        const tx3 = await contract.connect(bidder3).placeBid(auctionId, { value: bidAmount3 });
        await tx3.wait();
        logTest("Third Bid", true, `Bid: ${ethers.utils.formatEther(bidAmount3)} ETH`);
      } catch (error) {
        logTest("Third Bid", false, error.message);
      }
      
      // Check auction details
      try {
        const auction = await contract.getAuction(auctionId);
        logTest("Get Auction Details", auction.highestBid.toString() === ethers.utils.parseEther("0.35").toString(), 
          `Highest Bid: ${ethers.utils.formatEther(auction.highestBid)} ETH`);
      } catch (error) {
        logTest("Get Auction Details", false, error.message);
      }
      
      // Check bid history
      try {
        const bidHistory = await contract.getAuctionBidHistory(auctionId);
        logTest("Get Bid History", bidHistory.length === 3, `History Length: ${bidHistory.length}`);
      } catch (error) {
        logTest("Get Bid History", false, error.message);
      }
      
      // Check bidder status
      try {
        const bidderStatus = await contract.getUserBidStatusDetailed(auctionId, bidder1.address);
        logTest("Get Bidder Status", bidderStatus.isWinning === false, `Bidder1 Winning: ${bidderStatus.isWinning}`);
      } catch (error) {
        logTest("Get Bidder Status", false, error.message);
      }
    }
    
    // ========================================
    // 4. REFUND TESTS
    // ========================================
    console.log("\n💸 4. REFUND TESTS");
    console.log("-" * 40);
    
    // Test pending returns
    try {
      const pendingReturns = await contract.getAllPendingReturns(bidder1.address);
      logTest("Get All Pending Returns", pendingReturns.totalAmount.gt(0), 
        `Total: ${ethers.utils.formatEther(pendingReturns.totalAmount)} ETH`);
    } catch (error) {
      logTest("Get All Pending Returns", false, error.message);
    }
    
    // Test individual pending return
    if (auctionId) {
      try {
        const pendingReturn = await contract.getPendingReturn(auctionId, bidder1.address);
        logTest("Get Individual Pending Return", pendingReturn.gt(0), 
          `Amount: ${ethers.utils.formatEther(pendingReturn)} ETH`);
      } catch (error) {
        logTest("Get Individual Pending Return", false, error.message);
      }
    }
    
    // ========================================
    // 5. DASHBOARD TESTS
    // ========================================
    console.log("\n📊 5. DASHBOARD TESTS");
    console.log("-" * 40);
    
    try {
      const hostDashboard = await contract.getHostDashboardCategorized(host1.address);
      logTest("Get Host Dashboard", hostDashboard.upcomingEvents.length > 0, 
        `Upcoming: ${hostDashboard.upcomingEvents.length}`);
    } catch (error) {
      logTest("Get Host Dashboard", false, error.message);
    }
    
    try {
      const userDashboard = await contract.getUserDashboardCategorized(bidder1.address);
      logTest("Get User Dashboard", userDashboard.myBids.length > 0, 
        `My Bids: ${userDashboard.myBids.length}`);
    } catch (error) {
      logTest("Get User Dashboard", false, error.message);
    }
    
    // ========================================
    // 6. AUCTION ENDING TESTS
    // ========================================
    console.log("\n🏁 6. AUCTION ENDING TESTS");
    console.log("-" * 40);
    
    if (auctionId) {
      try {
        const tx = await contract.connect(host1).endAuction(auctionId);
        await tx.wait();
        logTest("End Auction", true, "Auction ended successfully");
      } catch (error) {
        logTest("End Auction", false, error.message);
      }
      
      // Check if auction count decreased
      try {
        const countAfterEnd = await contract.getTwitterIdAuctionCount(testTwitterId);
        logTest("Auction Count After End", countAfterEnd.toString() === "2", `Count: ${countAfterEnd}`);
      } catch (error) {
        logTest("Auction Count After End", false, error.message);
    }
    
    // Test if can create new auction after ending one
    try {
      const canCreateAfterEnd = await contract.canCreateAuction(testTwitterId);
      logTest("Can Create After Ending", canCreateAfterEnd === true, `Result: ${canCreateAfterEnd}`);
    } catch (error) {
      logTest("Can Create After Ending", false, error.message);
    }
  }
  
  // ========================================
  // 7. FINAL SUMMARY
  // ========================================
  console.log("\n" + "=" * 60);
  console.log("📊 TEST SUMMARY");
  console.log("=" * 60);
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`📊 Total: ${testResults.total}`);
  console.log(`🎯 Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`);
  
  if (testResults.failed === 0) {
    console.log("\n🎉 ALL TESTS PASSED! Contract is working perfectly!");
  } else {
    console.log(`\n⚠️  ${testResults.failed} tests failed. Check the details above.`);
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
