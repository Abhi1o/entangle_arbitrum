const hre = require("hardhat");

async function main() {
  console.log("═══════════════════════════════════════════════════════");
  console.log("  DEPLOY BLOCKTEST HELPER CONTRACT");
  console.log("  Purpose: Get L2 block numbers on Arbitrum");
  console.log("═══════════════════════════════════════════════════════\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("📋 Deployer:", deployer.address);
  console.log("💰 Balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "ETH\n");

  console.log("📦 Deploying BlockTest...");
  const BlockTest = await hre.ethers.getContractFactory("BlockTest");
  const blockTest = await BlockTest.deploy();
  await blockTest.deployed();

  console.log("✅ BlockTest deployed!");
  console.log("📍 Address:", blockTest.address);
  console.log("📝 Transaction:", blockTest.deployTransaction.hash);

  // Test it
  const l2BlockNumber = await blockTest.getBlockNumber();
  console.log("\n🧪 Testing BlockTest...");
  console.log("   L2 Block Number:", l2BlockNumber.toString());

  console.log("\n✅ Deployment complete!");
  console.log("\nℹ️  Save this address to your .env file:");
  console.log("   BLOCKTEST_CONTRACT_ADDRESS=" + blockTest.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
