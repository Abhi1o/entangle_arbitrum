const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🚀 Deploying UPDATED MeetingAuction with marketplace integration to Fuji testnet...\n");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("👤 Deploying contracts with account:", deployer.address);
  console.log("💰 Account balance:", (await deployer.getBalance()).toString(), "wei");
  console.log("🌐 Network:", hre.network.name);
  console.log("🔗 Chain ID:", hre.network.config.chainId);
  console.log("");

  console.log("⚠️  WARNING: This will deploy a NEW MeetingAuction contract");
  console.log("   The old contract will remain on the blockchain but won't be used");
  console.log("   Make sure to update all references to the new address");
  console.log("");

  // Deploy the updated MeetingAuction contract
  console.log("📦 Deploying updated MeetingAuction contract...");
  const MeetingAuction = await hre.ethers.getContractFactory("contracts/MeetingAuction.sol:MeetingAuction");
  const meetingAuction = await MeetingAuction.deploy();

  console.log("⏳ Waiting for deployment to be mined...");
  await meetingAuction.deployed();

  console.log("✅ Updated MeetingAuction deployed to:", meetingAuction.address);
  console.log("📝 Deployment transaction hash:", meetingAuction.deployTransaction.hash);
  
  // Wait for a few block confirmations
  console.log("⏳ Waiting for confirmations...");
  await meetingAuction.deployTransaction.wait(5);
  console.log("✅ Deployment confirmed!\n");

  // Verify contract state
  console.log("🔍 Verifying contract state...");
  const platformFee = await meetingAuction.platformFee();
  const auctionCounter = await meetingAuction.auctionCounter();
  const owner = await meetingAuction.owner();
  const defaultTradingWindow = await meetingAuction.DEFAULT_TRADING_WINDOW();
  
  console.log("   Platform Fee:", platformFee.toString(), "basis points (2.5%)");
  console.log("   Auction Counter:", auctionCounter.toString());
  console.log("   Contract Owner:", owner);
  console.log("   Default Trading Window:", defaultTradingWindow.toString(), "seconds");
  console.log("   Default Trading Window:", (defaultTradingWindow / 3600).toString(), "hours");
  console.log("   ✅ Contract state verified!\n");
  
  // Save deployment info
  const deploymentInfo = {
    address: meetingAuction.address,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    transactionHash: meetingAuction.deployTransaction.hash,
    platformFee: platformFee.toString(),
    contractName: "MeetingAuction",
    version: "v2-with-marketplace",
    features: [
      "marketplace-integration",
      "trading-window",
      "transfer-restrictions"
    ]
  };
  
  // Save with a different name to preserve old deployment
  const fileName = `deployment-${hre.network.name}-v2.json`;
  fs.writeFileSync(fileName, JSON.stringify(deploymentInfo, null, 2));
  console.log(`📄 Deployment info saved to: ${fileName}`);
  
  // Also update the main deployment file
  fs.writeFileSync(`deployment-${hre.network.name}.json`, JSON.stringify(deploymentInfo, null, 2));
  console.log(`📄 Main deployment file updated: deployment-${hre.network.name}.json`);
  
  // Network-specific information
  if (hre.network.name === "fuji") {
    console.log("\n🔗 Avalanche Fuji Testnet Links:");
    console.log(`   Contract: https://testnet.snowtrace.io/address/${meetingAuction.address}`);
    console.log(`   Transaction: https://testnet.snowtrace.io/tx/${meetingAuction.deployTransaction.hash}`);
  }
  
  console.log("\n🎉 Updated MeetingAuction deployment completed successfully!");
  console.log("\n📋 Next steps:");
  console.log("   1. Verify contract on Snowtrace");
  console.log("   2. Deploy or redeploy NFTMarketplace with new MeetingAuction address");
  console.log("   3. Call setApprovedMarketplace() to whitelist marketplace");
  console.log("   4. Test contract functions");
  console.log("   5. Update frontend/backend environment variables");
  console.log("\n⚠️  IMPORTANT: Update all references from old address to new address:");
  console.log("   Old address: (check deployment-fuji.json backup)");
  console.log("   New address:", meetingAuction.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
