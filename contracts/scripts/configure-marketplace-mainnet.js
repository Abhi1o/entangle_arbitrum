const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔧 Configuring marketplace approval on MeetingAuction (MAINNET)...\n");
  console.log("⚠️  WARNING: This will execute a transaction on MAINNET!");
  console.log("⚠️  Make sure you have reviewed the addresses and are ready to proceed.\n");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("👤 Configuring with account:", deployer.address);
  const balance = await deployer.getBalance();
  console.log("💰 Account balance:", hre.ethers.utils.formatEther(balance), "AVAX");
  console.log("🌐 Network:", hre.network.name);
  
  // Verify we're on mainnet
  if (hre.network.config.chainId !== 43114) {
    console.error("❌ ERROR: Not connected to Avalanche mainnet!");
    console.error("   Expected chain ID: 43114");
    console.error("   Current chain ID:", hre.network.config.chainId);
    process.exit(1);
  }
  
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
    console.error("   Expected file: deployment-avalanche.json");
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
    console.error("   Expected file: deployment-marketplace-avalanche.json");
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
    console.log("\n🔗 Avalanche Mainnet Links:");
    console.log(`   MeetingAuction: https://snowtrace.io/address/${meetingAuctionAddress}`);
    console.log(`   NFTMarketplace: https://snowtrace.io/address/${marketplaceAddress}`);
    return;
  }

  // Confirm transaction
  console.log("⚠️  FINAL CONFIRMATION REQUIRED");
  console.log("   You are about to approve the marketplace on MAINNET");
  console.log("   MeetingAuction:", meetingAuctionAddress);
  console.log("   NFTMarketplace:", marketplaceAddress);
  console.log("");
  console.log("   Press Ctrl+C to cancel, or wait 10 seconds to continue...");
  
  // Wait 10 seconds for user to cancel
  await new Promise(resolve => setTimeout(resolve, 10000));

  // Approve the marketplace
  console.log("\n📝 Approving marketplace...");
  const tx = await meetingAuction.setApprovedMarketplace(marketplaceAddress, true);
  
  console.log("⏳ Waiting for transaction to be mined...");
  console.log("   Transaction hash:", tx.hash);
  
  const receipt = await tx.wait(5); // Wait for 5 confirmations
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

  // Save configuration info
  const configInfo = {
    meetingAuctionAddress,
    marketplaceAddress,
    approved: true,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    configuredBy: deployer.address,
    timestamp: new Date().toISOString(),
    transactionHash: tx.hash,
    environment: "PRODUCTION"
  };
  
  const fileName = `marketplace-config-${hre.network.name}.json`;
  fs.writeFileSync(fileName, JSON.stringify(configInfo, null, 2));
  console.log(`\n📄 Configuration info saved to: ${fileName}`);
  
  // Mainnet links
  console.log("\n🔗 Avalanche Mainnet Links:");
  console.log(`   MeetingAuction: https://snowtrace.io/address/${meetingAuctionAddress}`);
  console.log(`   NFTMarketplace: https://snowtrace.io/address/${marketplaceAddress}`);
  console.log(`   Configuration TX: https://snowtrace.io/tx/${tx.hash}`);
  
  console.log("\n🎉 Configuration completed successfully!");
  console.log("\n📋 CRITICAL NEXT STEPS:");
  console.log("   1. ✅ Test marketplace functions with small amounts");
  console.log("   2. ✅ Create a test listing");
  console.log("   3. ✅ Make a test offer");
  console.log("   4. ✅ Execute a test trade");
  console.log("   5. ✅ Update frontend environment variables");
  console.log("   6. ✅ Monitor transactions and gas costs");
  console.log("");
  console.log("📝 Frontend environment variable to update:");
  console.log(`   NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=${marketplaceAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Configuration failed:", error);
    process.exit(1);
  });
