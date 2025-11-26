const hre = require("hardhat");

async function main() {
  console.log("═══════════════════════════════════════════════════════");
  console.log("  ARBITRUM SEPOLIA - REDEPLOY MEETINGAUCTION");
  console.log("  Fix: Correct endBlock calculation");
  console.log("═══════════════════════════════════════════════════════\n");

  const [deployer] = await hre.ethers.getSigners();

  console.log("📋 Deployment Configuration:");
  console.log("   Network:", hre.network.name);
  console.log("   Chain ID:", hre.network.config.chainId);
  console.log("   Deployer:", deployer.address);
  const balance = await deployer.getBalance();
  console.log("   Balance:", hre.ethers.utils.formatEther(balance), "ETH");
  console.log("");

  // Verify network
  if (hre.network.name !== "arbitrumSepolia" && hre.network.name !== "arbitrum") {
    console.error("❌ Error: This script is for Arbitrum networks only!");
    process.exit(1);
  }

  // Existing contract addresses (already deployed)
  const factoryAddress = "0x603D8193Bd2502991Bea5f0779224530fE6602bE";
  const poolManagerAddress = "0x9373f792f41DA7085C9bf1EafB2Dfc31e50f3e7E";

  console.log("📋 Existing Contracts:");
  console.log("   Factory:", factoryAddress);
  console.log("   PoolManager:", poolManagerAddress);
  console.log("");

  console.log("═══════════════════════════════════════════════════════");
  console.log("STEP 1: Deploy NEW MeetingAuction");
  console.log("═══════════════════════════════════════════════════════\n");

  const MeetingAuction = await hre.ethers.getContractFactory("contracts/MeetingAuction.sol:MeetingAuction");

  console.log("📦 Deploying NEW MeetingAuction...");
  const auction = await MeetingAuction.deploy();

  console.log("⏳ Waiting for deployment transaction...");
  await auction.deployed();

  const auctionAddress = auction.address;

  console.log("✅ MeetingAuction deployed!");
  console.log("📍 Address:", auctionAddress);
  console.log("📝 Transaction:", auction.deployTransaction.hash);

  console.log("\n⏳ Waiting for 3 block confirmations...");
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
  const setMinterTx = await factory.setAuthorizedMinter(auctionAddress);
  await setMinterTx.wait();
  console.log("✅ Authorized minter set");

  console.log("🔗 Linking CreatorPoolManager → MeetingAuction...");
  const PoolManager = await hre.ethers.getContractFactory("contracts/CreatorPoolManager.sol:CreatorPoolManager");
  const poolManager = PoolManager.attach(poolManagerAddress);
  const setAuctionTx = await poolManager.setAuctionContract(auctionAddress);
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
  if (factoryMinter !== auctionAddress) {
    console.error("❌ Factory minter linkage failed!");
    allLinked = false;
  } else {
    console.log("✅ Factory → MeetingAuction verified");
  }

  const poolAuction = await poolManager.auctionContract();
  if (poolAuction !== auctionAddress) {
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
  console.log("✅ REDEPLOYMENT COMPLETE!");
  console.log("═══════════════════════════════════════════════════════\n");

  console.log("📋 NEW Contract Address:");
  console.log("   MeetingAuction:", auctionAddress);
  console.log("\n📋 Existing Contracts:");
  console.log("   1. CreatorTokenFactory:", factoryAddress);
  console.log("   2. CreatorPoolManager:", poolManagerAddress);
  console.log("   3. MeetingAuction (NEW):", auctionAddress);
  console.log("\n   Network:", hre.network.name);
  console.log("   All contracts linked: ✅");

  console.log("\n📋 Next Steps:");
  console.log("   1. Update frontend .env.local:");
  console.log(`      NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=${auctionAddress}`);
  console.log(`      NEXT_PUBLIC_NFT_CONTRACT_ADDRESS=${auctionAddress}`);
  console.log("   2. Update backend .env:");
  console.log(`      AUCTION_CONTRACT_ADDRESS=${auctionAddress}`);
  console.log(`      CONTRACT_ADDRESS=${auctionAddress}`);
  console.log("   3. Reset database:");
  console.log("      DELETE FROM auctions;");
  console.log("   4. Test auction creation");

  console.log("\n✨ Contract deployed successfully!");
  console.log("🎉 Ready to test with correct endBlock calculation!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });
