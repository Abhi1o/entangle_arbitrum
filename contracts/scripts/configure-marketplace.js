const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔧 Configuring marketplace approval on MeetingAuction...\n");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("👤 Configuring with account:", deployer.address);
  console.log("💰 Account balance:", (await deployer.getBalance()).toString(), "wei");
  console.log("🌐 Network:", hre.network.name);
  console.log("");

  // Load MeetingAuction deployment
  let meetingAuctionAddress;
  try {
    const deploymentFile = `deployment-${hre.network.name}.json`;
    const deploymentData = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
    meetingAuctionAddress = deploymentData.address;
    console.log("📋 MeetingAuction address:", meetingAuctionAddress);
  } catch (error) {
    console.error("❌ Could not find MeetingAuction deployment file");
    process.exit(1);
  }

  // Load NFTMarketplace deployment
  let marketplaceAddress;
  try {
    const marketplaceFile = `deployment-marketplace-${hre.network.name}.json`;
    const marketplaceData = JSON.parse(fs.readFileSync(marketplaceFile, 'utf8'));
    marketplaceAddress = marketplaceData.marketplaceAddress;
    console.log("📋 NFTMarketplace address:", marketplaceAddress);
  } catch (error) {
    console.error("❌ Could not find NFTMarketplace deployment file");
    console.error("   Please deploy NFTMarketplace first");
    process.exit(1);
  }

  console.log("");

  // Get MeetingAuction contract instance (use fully qualified name)
  const MeetingAuction = await hre.ethers.getContractFactory("contracts/MeetingAuction.sol:MeetingAuction");
  const meetingAuction = MeetingAuction.attach(meetingAuctionAddress);

  // Check current owner
  const owner = await meetingAuction.owner();
  console.log("🔍 MeetingAuction owner:", owner);
  
  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    console.error("❌ Deployer is not the owner of MeetingAuction");
    console.error("   Owner:", owner);
    console.error("   Deployer:", deployer.address);
    process.exit(1);
  }

  // Check if marketplace is already approved
  const isApproved = await meetingAuction.approvedMarketplaces(marketplaceAddress);
  console.log("📋 Current approval status:", isApproved);
  console.log("");

  if (isApproved) {
    console.log("✅ Marketplace is already approved!");
  } else {
    // Approve the marketplace
    console.log("📝 Approving marketplace...");
    const tx = await meetingAuction.setApprovedMarketplace(marketplaceAddress, true);
    
    console.log("⏳ Waiting for transaction to be mined...");
    console.log("   Transaction hash:", tx.hash);
    
    const receipt = await tx.wait();
    console.log("✅ Transaction confirmed!");
    console.log("   Block number:", receipt.blockNumber);
    console.log("   Gas used:", receipt.gasUsed.toString());
    console.log("");

    // Verify approval
    const newApprovalStatus = await meetingAuction.approvedMarketplaces(marketplaceAddress);
    console.log("🔍 New approval status:", newApprovalStatus);
    
    if (newApprovalStatus) {
      console.log("✅ Marketplace successfully approved!");
    } else {
      console.error("❌ Marketplace approval failed");
      process.exit(1);
    }
  }

  // Save configuration info
  const configInfo = {
    meetingAuctionAddress,
    marketplaceAddress,
    approved: true,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    configuredBy: deployer.address,
    timestamp: new Date().toISOString()
  };
  
  const fileName = `marketplace-config-${hre.network.name}.json`;
  fs.writeFileSync(fileName, JSON.stringify(configInfo, null, 2));
  console.log(`\n📄 Configuration info saved to: ${fileName}`);
  
  // Network-specific information
  if (hre.network.name === "fuji") {
    console.log("\n🔗 Avalanche Fuji Testnet Links:");
    console.log(`   MeetingAuction: https://testnet.snowtrace.io/address/${meetingAuctionAddress}`);
    console.log(`   NFTMarketplace: https://testnet.snowtrace.io/address/${marketplaceAddress}`);
  }
  
  console.log("\n🎉 Configuration completed successfully!");
  console.log("\n📋 Next steps:");
  console.log("   1. Test marketplace functions");
  console.log("   2. Create test listings and offers");
  console.log("   3. Update frontend environment variables");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Configuration failed:", error);
    process.exit(1);
  });
