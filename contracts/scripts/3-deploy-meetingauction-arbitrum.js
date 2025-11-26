const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("═══════════════════════════════════════════════════════");
  console.log("  ARBITRUM DEPLOYMENT - CONTRACT 3/3");
  console.log("  MeetingAuction (WITH Factory Integration)");
  console.log("═══════════════════════════════════════════════════════\n");

  const [deployer] = await hre.ethers.getSigners();
  
  console.log("📋 Deployment Configuration:");
  console.log("   Network:", hre.network.name);
  console.log("   Chain ID:", hre.network.config.chainId);
  console.log("   Deployer:", deployer.address);
  console.log("   Balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "ETH");
  console.log("");

  // Verify network
  if (hre.network.name !== "arbitrumSepolia" && hre.network.name !== "arbitrum") {
    console.error("❌ Error: This script is for Arbitrum networks only!");
    process.exit(1);
  }

  // Load existing deployment info
  const fileName = `deployment-${hre.network.name}.json`;
  if (!fs.existsSync(fileName)) {
    console.error(`❌ Error: ${fileName} not found!`);
    console.error("   Please deploy CreatorTokenFactory and CreatorPoolManager first.");
    process.exit(1);
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(fileName, "utf8"));
  
  if (!deploymentInfo.contracts?.creatorTokenFactory || !deploymentInfo.contracts?.creatorPoolManager) {
    console.error("❌ Error: Factory or PoolManager not deployed!");
    console.error("   Please deploy them first.");
    process.exit(1);
  }

  const factoryAddress = deploymentInfo.contracts.creatorTokenFactory.address;
  const poolManagerAddress = deploymentInfo.contracts.creatorPoolManager.address;

  console.log("📋 Existing Contracts:");
  console.log("   Factory:", factoryAddress);
  console.log("   PoolManager:", poolManagerAddress);
  console.log("");

  console.log("═══════════════════════════════════════════════════════");
  console.log("STEP 1: Deploy MeetingAuction");
  console.log("═══════════════════════════════════════════════════════\n");

  const MeetingAuction = await hre.ethers.getContractFactory("contracts/MeetingAuction.sol:MeetingAuction");
  
  console.log("📦 Deploying MeetingAuction...");
  const auction = await MeetingAuction.deploy();
  
  console.log("⏳ Waiting for deployment transaction...");
  await auction.deployed();
  
  console.log("✅ MeetingAuction deployed!");
  console.log("📍 Address:", auction.address);
  console.log("📝 Transaction:", auction.deployTransaction.hash);
  
  console.log("\n⏳ Waiting for block confirmations...");
  await auction.deployTransaction.wait(3);
  console.log("✅ Confirmed!\n");

  console.log("═══════════════════════════════════════════════════════");
  console.log("STEP 2: Link with Factory and PoolManager");
  console.log("═══════════════════════════════════════════════════════\n");

  console.log("🔗 Linking MeetingAuction → CreatorTokenFactory...");
  const setFactoryTx = await auction.setCreatorTokenFactory(factoryAddress);
  await setFactoryTx.wait();
  console.log("✅ Factory linked");

  console.log("🔗 Linking MeetingAuction → CreatorPoolManager...");
  const setPoolTx = await auction.setPoolManager(poolManagerAddress);
  await setPoolTx.wait();
  console.log("✅ PoolManager linked");

  console.log("\n🔗 Linking CreatorTokenFactory → MeetingAuction...");
  const Factory = await hre.ethers.getContractFactory("contracts/CreatorTokenFactory.sol:CreatorTokenFactory");
  const factory = Factory.attach(factoryAddress);
  const setMinterTx = await factory.setAuthorizedMinter(auction.address);
  await setMinterTx.wait();
  console.log("✅ Authorized minter set");

  console.log("🔗 Linking CreatorPoolManager → MeetingAuction...");
  const PoolManager = await hre.ethers.getContractFactory("contracts/CreatorPoolManager.sol:CreatorPoolManager");
  const poolManager = PoolManager.attach(poolManagerAddress);
  const setAuctionTx = await poolManager.setAuctionContract(auction.address);
  await setAuctionTx.wait();
  console.log("✅ Auction contract set\n");

  console.log("═══════════════════════════════════════════════════════");
  console.log("STEP 3: Verify Contract State");
  console.log("═══════════════════════════════════════════════════════\n");

  const owner = await auction.owner();
  const auctionCounter = await auction.auctionCounter();
  const platformFee = await auction.platformFee();
  const linkedFactory = await auction.creatorTokenFactory();
  const linkedPoolManager = await auction.poolManager();
  
  console.log("📊 MeetingAuction State:");
  console.log("   Owner:", owner);
  console.log("   Auction Counter:", auctionCounter.toString());
  console.log("   Platform Fee:", platformFee.toString(), "basis points");
  console.log("   Factory:", linkedFactory);
  console.log("   PoolManager:", linkedPoolManager);
  
  // Verify linkages
  console.log("\n🔍 Verifying linkages...");
  let allLinked = true;
  
  if (linkedFactory !== factoryAddress) {
    console.error("❌ Factory linkage failed!");
    allLinked = false;
  } else {
    console.log("✅ MeetingAuction → Factory verified");
  }
  
  if (linkedPoolManager !== poolManagerAddress) {
    console.error("❌ PoolManager linkage failed!");
    allLinked = false;
  } else {
    console.log("✅ MeetingAuction → PoolManager verified");
  }
  
  const factoryMinter = await factory.authorizedMinter();
  if (factoryMinter !== auction.address) {
    console.error("❌ Factory minter linkage failed!");
    allLinked = false;
  } else {
    console.log("✅ Factory → MeetingAuction verified");
  }
  
  const poolAuction = await poolManager.auctionContract();
  if (poolAuction !== auction.address) {
    console.error("❌ PoolManager auction linkage failed!");
    allLinked = false;
  } else {
    console.log("✅ PoolManager → MeetingAuction verified");
  }
  
  if (!allLinked) {
    console.error("\n❌ Contract linkage verification failed!");
    process.exit(1);
  }
  
  console.log("\n✅ All linkages verified!\n");

  console.log("═══════════════════════════════════════════════════════");
  console.log("STEP 4: Update Deployment Information");
  console.log("═══════════════════════════════════════════════════════\n");

  deploymentInfo.contracts.meetingAuction = {
    address: auction.address,
    transactionHash: auction.deployTransaction.hash,
    deployedAt: new Date().toISOString(),
    blockNumber: auction.deployTransaction.blockNumber
  };
  
  deploymentInfo.verification = deploymentInfo.verification || {};
  deploymentInfo.verification.meetingAuction = 
    `https://${hre.network.name === 'arbitrumSepolia' ? 'sepolia.' : ''}arbiscan.io/address/${auction.address}`;
  
  deploymentInfo.lastUpdated = new Date().toISOString();
  deploymentInfo.fullyLinked = true;
  
  fs.writeFileSync(fileName, JSON.stringify(deploymentInfo, null, 2));
  console.log(`📄 Deployment info updated in: ${fileName}\n`);

  console.log("═══════════════════════════════════════════════════════");
  console.log("✅ DEPLOYMENT COMPLETE - ALL 3/3 CONTRACTS DEPLOYED!");
  console.log("═══════════════════════════════════════════════════════\n");

  console.log("📋 Complete System:");
  console.log("   1. CreatorTokenFactory:", factoryAddress);
  console.log("   2. CreatorPoolManager:", poolManagerAddress);
  console.log("   3. MeetingAuction:", auction.address);
  console.log("\n   Network:", hre.network.name);
  console.log("   All contracts linked: ✅");
  
  console.log("\n📋 Next Steps:");
  console.log("   1. Run comprehensive tests:");
  console.log(`      npx hardhat run scripts/3-test-meetingauction-arbitrum.js --network ${hre.network.name}`);
  console.log("   2. Run integration tests:");
  console.log(`      npx hardhat run scripts/test-integration-arbitrum.js --network ${hre.network.name}`);
  console.log("   3. Verify on Arbiscan (optional):");
  console.log(`      npx hardhat verify --network ${hre.network.name} ${auction.address}`);
  
  console.log("\n✨ Complete system deployed and linked successfully!");
  console.log("🎉 Ready for testing and production use!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });
