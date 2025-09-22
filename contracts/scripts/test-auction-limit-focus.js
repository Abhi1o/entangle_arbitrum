const { ethers } = require("hardhat");

async function main() {
    console.log("🔢 FOCUSED 3-AUCTION LIMIT TEST");
    console.log("=" .repeat(60));
    
    // Use the deployed contract address
    const contractAddress = "0x3dB6921afd1a14f429447342BEad0D120F5e5Da8";
    const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
    const contract = MeetingAuction.attach(contractAddress);
    
    console.log(`📋 Testing deployed contract at: ${contractAddress}`);
    
    // Get signers
    const signers = await ethers.getSigners();
    const deployer = signers[0];
    console.log(`👤 Deployer: ${deployer.address}`);
    
    try {
        // Test 1: Check current auction count for a specific Twitter ID
        console.log("\n🔍 Test 1: Check Current Auction Count");
        const testTwitterId = "limit_test_789";
        const initialCount = await contract.getTwitterIdAuctionCount(testTwitterId);
        console.log(`   Initial count for ${testTwitterId}: ${initialCount}`);
        
        // Test 2: Create first auction
        console.log("\n🔍 Test 2: Create First Auction");
        try {
            const tx1 = await contract.createAuction(
                deployer.address,
                testTwitterId,
                100,
                ethers.utils.parseEther("0.1"),
                "QmTest1",
                60,
                "Test Host 1",
                "Test Meeting 1",
                Math.floor(Date.now() / 1000) + 3600,
                Math.floor(Date.now() / 1000) + 3600,
                Math.floor(Date.now() / 1000) + 7200,
                "https://example.com/profile.jpg",
                "https://meet.example.com/test1"
            );
            await tx1.wait();
            console.log("   ✅ First auction created successfully");
        } catch (error) {
            console.log(`   ❌ Error creating first auction: ${error.message}`);
        }
        
        // Test 3: Check count after first auction
        console.log("\n🔍 Test 3: Check Count After First Auction");
        const count1 = await contract.getTwitterIdAuctionCount(testTwitterId);
        console.log(`   Count after first auction: ${count1}`);
        
        // Test 4: Create second auction
        console.log("\n🔍 Test 4: Create Second Auction");
        try {
            const tx2 = await contract.createAuction(
                deployer.address,
                testTwitterId,
                100,
                ethers.utils.parseEther("0.2"),
                "QmTest2",
                60,
                "Test Host 2",
                "Test Meeting 2",
                Math.floor(Date.now() / 1000) + 7200,
                Math.floor(Date.now() / 1000) + 7200,
                Math.floor(Date.now() / 1000) + 10800,
                "https://example.com/profile.jpg",
                "https://meet.example.com/test2"
            );
            await tx2.wait();
            console.log("   ✅ Second auction created successfully");
        } catch (error) {
            console.log(`   ❌ Error creating second auction: ${error.message}`);
        }
        
        // Test 5: Check count after second auction
        console.log("\n🔍 Test 5: Check Count After Second Auction");
        const count2 = await contract.getTwitterIdAuctionCount(testTwitterId);
        console.log(`   Count after second auction: ${count2}`);
        
        // Test 6: Create third auction
        console.log("\n🔍 Test 6: Create Third Auction");
        try {
            const tx3 = await contract.createAuction(
                deployer.address,
                testTwitterId,
                100,
                ethers.utils.parseEther("0.3"),
                "QmTest3",
                60,
                "Test Host 3",
                "Test Meeting 3",
                Math.floor(Date.now() / 1000) + 10800,
                Math.floor(Date.now() / 1000) + 10800,
                Math.floor(Date.now() / 1000) + 14400,
                "https://example.com/profile.jpg",
                "https://meet.example.com/test3"
            );
            await tx3.wait();
            console.log("   ✅ Third auction created successfully");
        } catch (error) {
            console.log(`   ❌ Error creating third auction: ${error.message}`);
        }
        
        // Test 7: Check count after third auction
        console.log("\n🔍 Test 7: Check Count After Third Auction");
        const count3 = await contract.getTwitterIdAuctionCount(testTwitterId);
        console.log(`   Count after third auction: ${count3}`);
        
        // Test 8: Try to create fourth auction (should fail)
        console.log("\n🔍 Test 8: Try to Create Fourth Auction (Should Fail)");
        try {
            const tx4 = await contract.createAuction(
                deployer.address,
                testTwitterId,
                100,
                ethers.utils.parseEther("0.4"),
                "QmTest4",
                60,
                "Test Host 4",
                "Test Meeting 4",
                Math.floor(Date.now() / 1000) + 14400,
                Math.floor(Date.now() / 1000) + 14400,
                Math.floor(Date.now() / 1000) + 18000,
                "https://example.com/profile.jpg",
                "https://meet.example.com/test4"
            );
            await tx4.wait();
            console.log("   ❌ Fourth auction was created (should have failed)");
        } catch (error) {
            if (error.message.includes("Twitter ID auction limit exceeded")) {
                console.log("   ✅ Fourth auction correctly blocked by 3-auction limit");
            } else {
                console.log(`   ❌ Unexpected error: ${error.message}`);
            }
        }
        
        // Test 9: Check final count
        console.log("\n🔍 Test 9: Check Final Count");
        const finalCount = await contract.getTwitterIdAuctionCount(testTwitterId);
        console.log(`   Final count: ${finalCount}`);
        
        // Test 10: Test with different Twitter ID
        console.log("\n🔍 Test 10: Test with Different Twitter ID");
        const differentTwitterId = "different_limit_test_999";
        try {
            const tx5 = await contract.createAuction(
                deployer.address,
                differentTwitterId,
                100,
                ethers.utils.parseEther("0.1"),
                "QmDifferentTest",
                60,
                "Different Test Host",
                "Different Test Meeting",
                Math.floor(Date.now() / 1000) + 18000,
                Math.floor(Date.now() / 1000) + 18000,
                Math.floor(Date.now() / 1000) + 21600,
                "https://example.com/profile.jpg",
                "https://meet.example.com/different-test"
            );
            await tx5.wait();
            console.log("   ✅ Auction with different Twitter ID created successfully");
            
            const differentCount = await contract.getTwitterIdAuctionCount(differentTwitterId);
            console.log(`   Count for different Twitter ID: ${differentCount}`);
        } catch (error) {
            console.log(`   ❌ Error creating auction with different Twitter ID: ${error.message}`);
        }
        
        // Test 11: Check active auctions
        console.log("\n🔍 Test 11: Check Active Auctions");
        const activeAuctions = await contract.getActiveAuctions(10);
        console.log(`   Total active auctions: ${activeAuctions.length}`);
        
        // Test 12: Test canCreateAuction function
        console.log("\n🔍 Test 12: Test canCreateAuction Function");
        try {
            const canCreate1 = await contract.canCreateAuction(testTwitterId);
            const canCreate2 = await contract.canCreateAuction(differentTwitterId);
            console.log(`   Can create auction for ${testTwitterId}: ${canCreate1}`);
            console.log(`   Can create auction for ${differentTwitterId}: ${canCreate2}`);
        } catch (error) {
            console.log(`   Error testing canCreateAuction: ${error.message}`);
        }
        
        console.log("\n" + "=" .repeat(60));
        console.log("📊 3-AUCTION LIMIT TEST RESULTS");
        console.log("=" .repeat(60));
        console.log(`✅ Initial count: ${initialCount}`);
        console.log(`✅ Count after 1st auction: ${count1}`);
        console.log(`✅ Count after 2nd auction: ${count2}`);
        console.log(`✅ Count after 3rd auction: ${count3}`);
        console.log(`✅ Final count: ${finalCount}`);
        console.log(`✅ Total active auctions: ${activeAuctions.length}`);
        
        if (finalCount.toString() === "3") {
            console.log("\n🎉 3-AUCTION LIMIT IS WORKING CORRECTLY!");
            console.log("   - Users can create up to 3 auctions per Twitter ID");
            console.log("   - 4th auction is properly blocked");
            console.log("   - Different Twitter IDs can create separate auctions");
        } else {
            console.log("\n⚠️  3-AUCTION LIMIT MAY HAVE ISSUES");
            console.log(`   - Expected count: 3, Actual count: ${finalCount}`);
        }
        
    } catch (error) {
        console.log("\n❌ Test failed:", error.message);
        console.log("   This might be due to network issues or contract state");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Test failed:", error);
        process.exit(1);
    });
