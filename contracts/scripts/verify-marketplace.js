const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔍 Verifying NFTMarketplace contract on Snowtrace...\n");

  // Load deployment info
  let marketplaceAddress, nftContractAddress, feeRecipient;
  try {
    const marketplaceFile = `deployment-marketplace-${hre.network.name}.json`;
    const marketplaceData = JSON.parse(fs.readFileSync(marketplaceFile, 'utf8'));
    marketplaceAddress = marketplaceData.marketplaceAddress;
    nftContractAddress = marketplaceData.nftContractAddress;
    feeRecipient = marketplaceData.feeRecipient;

    console.log("📋 Contract details:");
    console.log("   Marketplace:", marketplaceAddress);
    console.log("   NFT Contract:", nftContractAddress);
    console.log("   Fee Recipient:", feeRecipient);
    console.log("");
  } catch (error) {
    console.error("❌ Could not find deployment file");
    process.exit(1);
  }

  console.log("📝 Verifying contract...");
  console.log("   This may take a few moments...\n");

  try {
    await hre.run("verify:verify", {
      address: marketplaceAddress,
      constructorArguments: [
        nftContractAddress,
        feeRecipient
      ],
    });

    console.log("\n✅ Contract verified successfully!");
    console.log(`🔗 View on Snowtrace: https://testnet.snowtrace.io/address/${marketplaceAddress}#code`);
  } catch (error) {
    if (error.message.includes("Already Verified")) {
      console.log("\n✅ Contract is already verified!");
      console.log(`🔗 View on Snowtrace: https://testnet.snowtrace.io/address/${marketplaceAddress}#code`);
    } else {
      console.error("\n❌ Verification failed:", error.message);
      console.log("\n📋 Manual verification:");
      console.log("   1. Go to https://testnet.snowtrace.io/address/" + marketplaceAddress + "#code");
      console.log("   2. Click 'Verify and Publish'");
      console.log("   3. Select:");
      console.log("      - Compiler: v0.8.19");
      console.log("      - Optimization: Yes, runs: 1");
      console.log("      - Via IR: Yes");
      console.log("   4. Constructor arguments:");
      console.log("      - _nftContract:", nftContractAddress);
      console.log("      - _feeRecipient:", feeRecipient);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Verification script failed:", error);
    process.exit(1);
  });
