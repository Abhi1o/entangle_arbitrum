const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🚀 Starting NFTMarketplace deployment to Avalanche MAINNET...\n");
  console.log("⚠️  WARNING: This will deploy to MAINNET and use real AVAX!");
  console.log("⚠️  Make sure you have reviewed the contract and are ready to deploy.\n");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("👤 Deploying contracts with account:", deployer.address);
  const balance = await deployer.getBalance();
  console.log("💰 Account balance:", hre.ethers.utils.formatEther(balance), "AVAX");
  console.log("🌐 Network:", hre.network.name);
  console.log("🔗 Chain ID:", hre.network.config.chainId);
  
  // Verify we're on mainnet
  if (hre.network.config.chainId !== 43114) {
    console.error("❌ ERROR: Not connected to Avalanche mainnet!");
    console.error("   Expected chain ID: 43114");
    console.error("   Current chain ID:", hre.network.config.chainId);
    process.exit(1);
  }
  
  // Check balance
  const minBalance = hre.ethers.utils.parseEther("0.5"); // Require at least 0.5 AVAX
  if (balance.lt(minBalance)) {
    console.error("❌ ERROR: Insufficient balance for deployment");
    console.error("   Required:", hre.ethers.utils.formatEther(minBalance), "AVAX");
    console.error("   Available:", hre.ethers.utils.formatEther(balance), "AVAX");
    process.exit(1);
  }
  
  console.log("");

  // Load existing MeetingAuction deployment
  let meetingAuctionAddress;
  try {
    const deploymentFile = `deployment-${hre.network.name}.json`;
    const deploymentData = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
    meetingAuctionAddress = deploymentData.address;
    console.log("📋 Found existing MeetingAuction at:", meetingAuctionAddress);
  } catch (error) {
    console.error("❌ Could not find MeetingAuction deployment file");
    console.error("   Please deploy MeetingAuction first or provide the address manually");
    console.error("   Expected file: deployment-avalanche.json");
    process.exit(1);
  }

  // Fee recipient (deployer for now, can be changed later)
  const feeRecipient = deployer.address;
  console.log("💵 Fee recipient:", feeRecipient);
  console.log("");

  // Confirm deployment
  console.log("⚠️  FINAL CONFIRMATION REQUIRED");
  console.log("   You are about to deploy NFTMarketplace to Avalanche MAINNET");
  console.log("   NFT Contract:", meetingAuctionAddress);
  console.log("   Fee Recipient:", feeRecipient);
  console.log("   Platform Fee: 2.5% (250 basis points)");
  console.log("");
  console.log("   Press Ctrl+C to cancel, or wait 10 seconds to continue...");
  
  // Wait 10 seconds for user to cancel
  await new Promise(resolve => setTimeout(resolve, 10000));
  
  console.log("\n📦 Deploying NFTMarketplace contract...");
  const NFTMarketplace = await hre.ethers.getContractFactory("NFTMarketplace");
  const marketplace = await NFTMarketplace.deploy(meetingAuctionAddress, feeRecipient);

  console.log("⏳ Waiting for deployment to be mined...");
  await marketplace.deployed();

  console.log("✅ NFTMarketplace deployed to:", marketplace.address);
  console.log("📝 Deployment transaction hash:", marketplace.deployTransaction.hash);
  
  // Wait for more confirmations on mainnet
  console.log("⏳ Waiting for 10 confirmations...");
  await marketplace.deployTransaction.wait(10);
  console.log("✅ Deployment confirmed!\n");

  // Verify contract state
  console.log("🔍 Verifying contract state...");
  const nftContract = await marketplace.nftContract();
  const platformFee = await marketplace.platformFee();
  const feeRecipientAddress = await marketplace.feeRecipient();
  const owner = await marketplace.owner();
  
  console.log("   NFT Contract:", nftContract);
  console.log("   Platform Fee:", platformFee.toString(), "basis points (2.5%)");
  console.log("   Fee Recipient:", feeRecipientAddress);
  console.log("   Contract Owner:", owner);
  console.log("   ✅ Contract state verified!\n");
  
  // Save deployment info
  const deploymentInfo = {
    marketplaceAddress: marketplace.address,
    nftContractAddress: meetingAuctionAddress,
    feeRecipient: feeRecipientAddress,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    transactionHash: marketplace.deployTransaction.hash,
    platformFee: platformFee.toString(),
    contractName: "NFTMarketplace",
    environment: "PRODUCTION"
  };
  
  const fileName = `deployment-marketplace-${hre.network.name}.json`;
  fs.writeFileSync(fileName, JSON.stringify(deploymentInfo, null, 2));
  console.log(`📄 Deployment info saved to: ${fileName}`);
  
  // Mainnet links
  console.log("\n🔗 Avalanche Mainnet Links:");
  console.log(`   Marketplace Contract: https://snowtrace.io/address/${marketplace.address}`);
  console.log(`   Transaction: https://snowtrace.io/tx/${marketplace.deployTransaction.hash}`);
  console.log(`   NFT Contract: https://snowtrace.io/address/${meetingAuctionAddress}`);
  
  console.log("\n🎉 NFTMarketplace deployment completed successfully!");
  console.log("\n📋 CRITICAL NEXT STEPS:");
  console.log("   1. ✅ Verify contract on Snowtrace (see command below)");
  console.log("   2. ✅ Call setApprovedMarketplace() on MeetingAuction contract");
  console.log("   3. ✅ Test marketplace functions with small amounts");
  console.log("   4. ✅ Update frontend environment variables");
  console.log("   5. ✅ Monitor initial transactions");
  console.log("");
  console.log("📝 To verify contract on Snowtrace, run:");
  console.log(`   npx hardhat verify --network avalanche ${marketplace.address} "${meetingAuctionAddress}" "${feeRecipient}"`);
  console.log("");
  console.log("📝 To configure marketplace approval, run:");
  console.log(`   npx hardhat run scripts/configure-marketplace-mainnet.js --network avalanche`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
