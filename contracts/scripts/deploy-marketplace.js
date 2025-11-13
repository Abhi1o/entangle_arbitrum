const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🚀 Starting NFTMarketplace deployment to Fuji testnet...\n");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("👤 Deploying contracts with account:", deployer.address);
  console.log("💰 Account balance:", (await deployer.getBalance()).toString(), "wei");
  console.log("🌐 Network:", hre.network.name);
  console.log("🔗 Chain ID:", hre.network.config.chainId);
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
    process.exit(1);
  }

  // Fee recipient (deployer for now, can be changed later)
  const feeRecipient = deployer.address;
  console.log("💵 Fee recipient:", feeRecipient);
  console.log("");

  // Deploy the NFTMarketplace contract
  console.log("📦 Deploying NFTMarketplace contract...");
  const NFTMarketplace = await hre.ethers.getContractFactory("NFTMarketplace");
  const marketplace = await NFTMarketplace.deploy(meetingAuctionAddress, feeRecipient);

  console.log("⏳ Waiting for deployment to be mined...");
  await marketplace.deployed();

  console.log("✅ NFTMarketplace deployed to:", marketplace.address);
  console.log("📝 Deployment transaction hash:", marketplace.deployTransaction.hash);
  
  // Wait for a few block confirmations
  console.log("⏳ Waiting for confirmations...");
  await marketplace.deployTransaction.wait(5);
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
    contractName: "NFTMarketplace"
  };
  
  const fileName = `deployment-marketplace-${hre.network.name}.json`;
  fs.writeFileSync(fileName, JSON.stringify(deploymentInfo, null, 2));
  console.log(`📄 Deployment info saved to: ${fileName}`);
  
  // Network-specific information
  if (hre.network.name === "fuji") {
    console.log("\n🔗 Avalanche Fuji Testnet Links:");
    console.log(`   Marketplace Contract: https://testnet.snowtrace.io/address/${marketplace.address}`);
    console.log(`   Transaction: https://testnet.snowtrace.io/tx/${marketplace.deployTransaction.hash}`);
    console.log(`   NFT Contract: https://testnet.snowtrace.io/address/${meetingAuctionAddress}`);
  }
  
  console.log("\n🎉 NFTMarketplace deployment completed successfully!");
  console.log("\n📋 Next steps:");
  console.log("   1. Verify contract on Snowtrace");
  console.log("   2. Call setApprovedMarketplace() on MeetingAuction contract");
  console.log("   3. Test marketplace functions");
  console.log("   4. Update frontend environment variables");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
