const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying MeetingAuction Contract (Optimized)...\n");
  
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("👤 Deploying contracts with account:", deployer.address);
  console.log("💰 Account balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "ETH");
  console.log("🌐 Network:", hre.network.name);
  console.log("");

  try {
    console.log("📦 Deploying MeetingAuction contract...");
    
    const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
    
    // Deploy with reasonable gas settings
    const meetingAuction = await MeetingAuction.deploy({
      gasLimit: 6000000, // 6M gas limit (lower than before)
      gasPrice: hre.ethers.utils.parseUnits("2", "gwei") // Lower gas price
    });

    console.log("⏳ Waiting for deployment to be mined...");
    await meetingAuction.deployed();

    console.log("✅ MeetingAuction deployed successfully!");
    console.log("📍 Contract Address:", meetingAuction.address);
    console.log("📝 Transaction Hash:", meetingAuction.deployTransaction.hash);
    
    // Wait for confirmations
    console.log("⏳ Waiting for confirmations...");
    await meetingAuction.deployTransaction.wait(2);
    console.log("✅ Deployment confirmed!\n");

    // Verify contract state
    console.log("🔍 Verifying contract state...");
    try {
      const platformFee = await meetingAuction.platformFee();
      const auctionCounter = await meetingAuction.auctionCounter();
      const owner = await meetingAuction.owner();
      const maxAuctions = await meetingAuction.getMaxAuctionsPerTwitterId();
      
      console.log("   ✅ Platform Fee:", platformFee.toString(), "basis points (2.5%)");
      console.log("   ✅ Auction Counter:", auctionCounter.toString());
      console.log("   ✅ Contract Owner:", owner);
      console.log("   ✅ Max Auctions per Twitter ID:", maxAuctions.toString());
      console.log("   ✅ Contract state verified!\n");
      
    } catch (error) {
      console.log("   ⚠️ Warning: Could not verify contract state:", error.message);
    }
    
    // Save deployment info
    const fs = require('fs');
    const deploymentInfo = {
      address: meetingAuction.address,
      network: hre.network.name,
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      transactionHash: meetingAuction.deployTransaction.hash,
      gasUsed: meetingAuction.deployTransaction.gasLimit?.toString(),
      contractSize: "Large contract - deployed successfully"
    };
    
    fs.writeFileSync(
      './deployment-info.json', 
      JSON.stringify(deploymentInfo, null, 2)
    );
    
    console.log("📄 Deployment info saved to deployment-info.json");
    console.log("🎉 Deployment completed successfully!");
    
    return meetingAuction.address;
    
  } catch (error) {
    console.error("❌ Deployment failed:", error.message);
    
    if (error.message.includes("CreateContractSizeLimit")) {
      console.log("\n💡 The contract is too large for direct deployment.");
      console.log("   This is a common issue with large Solidity contracts.");
      console.log("   Solutions:");
      console.log("   1. Use OpenZeppelin Upgradeable contracts");
      console.log("   2. Split contract into smaller modules");
      console.log("   3. Further optimize the contract code");
      console.log("   4. Deploy to a network with higher contract size limits");
    }
    
    if (error.message.includes("insufficient funds")) {
      console.log("\n💡 Insufficient funds for deployment.");
      console.log("   Current balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "ETH");
      console.log("   Please add more ETH to your account for deployment.");
    }
    
    throw error;
  }
}

main()
  .then((address) => {
    console.log("\n🎯 Contract Address:", address);
    console.log("🌐 Network:", hre.network.name);
    console.log("📋 Next Steps:");
    console.log("   1. Verify contract on Etherscan");
    console.log("   2. Update frontend configuration");
    console.log("   3. Test contract functionality");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });



