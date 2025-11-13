const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("📊 NFTMarketplace Monitoring Dashboard\n");

  // Get network
  const network = hre.network.name;
  console.log("🌐 Network:", network);
  console.log("");

  // Load NFTMarketplace deployment
  let marketplaceAddress;
  try {
    const marketplaceFile = `deployment-marketplace-${network}.json`;
    const marketplaceData = JSON.parse(fs.readFileSync(marketplaceFile, 'utf8'));
    marketplaceAddress = marketplaceData.marketplaceAddress;
    console.log("📋 NFTMarketplace address:", marketplaceAddress);
  } catch (error) {
    console.error("❌ Could not find NFTMarketplace deployment file");
    process.exit(1);
  }

  // Get contract instance
  const NFTMarketplace = await hre.ethers.getContractFactory("NFTMarketplace");
  const marketplace = NFTMarketplace.attach(marketplaceAddress);

  console.log("");
  console.log("═══════════════════════════════════════════════════════════");
  console.log("                    CONTRACT INFORMATION                    ");
  console.log("═══════════════════════════════════════════════════════════");

  // Get contract state
  const nftContract = await marketplace.nftContract();
  const platformFee = await marketplace.platformFee();
  const feeRecipient = await marketplace.feeRecipient();
  const owner = await marketplace.owner();
  const isPaused = await marketplace.paused();
  const listingCounter = await marketplace.listingCounter();
  const offerCounter = await marketplace.offerCounter();

  console.log("NFT Contract:", nftContract);
  console.log("Platform Fee:", platformFee.toString(), "basis points (" + (platformFee / 100) + "%)");
  console.log("Fee Recipient:", feeRecipient);
  console.log("Contract Owner:", owner);
  console.log("Contract Status:", isPaused ? "⏸️  PAUSED" : "✅ ACTIVE");
  console.log("Total Listings Created:", listingCounter.toString());
  console.log("Total Offers Created:", offerCounter.toString());

  console.log("");
  console.log("═══════════════════════════════════════════════════════════");
  console.log("                    RECENT EVENTS                          ");
  console.log("═══════════════════════════════════════════════════════════");

  // Get recent events (last 1000 blocks)
  const currentBlock = await hre.ethers.provider.getBlockNumber();
  const fromBlock = Math.max(0, currentBlock - 1000);

  console.log(`Scanning blocks ${fromBlock} to ${currentBlock}...\n`);

  // Get ListingCreated events
  const listingCreatedFilter = marketplace.filters.ListingCreated();
  const listingCreatedEvents = await marketplace.queryFilter(listingCreatedFilter, fromBlock, currentBlock);
  console.log("📝 Listings Created:", listingCreatedEvents.length);
  
  if (listingCreatedEvents.length > 0) {
    console.log("\nRecent Listings:");
    for (const event of listingCreatedEvents.slice(-5)) {
      console.log(`   Token ID: ${event.args.tokenId}, Price: ${hre.ethers.utils.formatEther(event.args.price)} tokens`);
    }
  }

  // Get OfferCreated events
  const offerCreatedFilter = marketplace.filters.OfferCreated();
  const offerCreatedEvents = await marketplace.queryFilter(offerCreatedFilter, fromBlock, currentBlock);
  console.log("\n💰 Offers Created:", offerCreatedEvents.length);
  
  if (offerCreatedEvents.length > 0) {
    console.log("\nRecent Offers:");
    for (const event of offerCreatedEvents.slice(-5)) {
      console.log(`   Token ID: ${event.args.tokenId}, Amount: ${hre.ethers.utils.formatEther(event.args.amount)} tokens`);
    }
  }

  // Get TradeExecuted events
  const tradeExecutedFilter = marketplace.filters.TradeExecuted();
  const tradeExecutedEvents = await marketplace.queryFilter(tradeExecutedFilter, fromBlock, currentBlock);
  console.log("\n🤝 Trades Executed:", tradeExecutedEvents.length);
  
  let totalVolume = hre.ethers.BigNumber.from(0);
  if (tradeExecutedEvents.length > 0) {
    console.log("\nRecent Trades:");
    for (const event of tradeExecutedEvents.slice(-5)) {
      const price = event.args.price;
      totalVolume = totalVolume.add(price);
      console.log(`   Token ID: ${event.args.tokenId}, Price: ${hre.ethers.utils.formatEther(price)} tokens`);
    }
  }

  // Get FeeCollected events
  const feeCollectedFilter = marketplace.filters.FeeCollected();
  const feeCollectedEvents = await marketplace.queryFilter(feeCollectedFilter, fromBlock, currentBlock);
  console.log("\n💵 Fees Collected:", feeCollectedEvents.length);
  
  let totalFees = hre.ethers.BigNumber.from(0);
  if (feeCollectedEvents.length > 0) {
    for (const event of feeCollectedEvents) {
      totalFees = totalFees.add(event.args.amount);
    }
    console.log(`   Total Fees: ${hre.ethers.utils.formatEther(totalFees)} tokens`);
  }

  console.log("");
  console.log("═══════════════════════════════════════════════════════════");
  console.log("                    STATISTICS                             ");
  console.log("═══════════════════════════════════════════════════════════");

  console.log("Total Trading Volume:", hre.ethers.utils.formatEther(totalVolume), "tokens");
  console.log("Total Fees Collected:", hre.ethers.utils.formatEther(totalFees), "tokens");
  console.log("Average Trade Price:", tradeExecutedEvents.length > 0 
    ? hre.ethers.utils.formatEther(totalVolume.div(tradeExecutedEvents.length)) 
    : "0", "tokens");
  console.log("Conversion Rate:", listingCreatedEvents.length > 0 
    ? ((tradeExecutedEvents.length / listingCreatedEvents.length) * 100).toFixed(2) + "%" 
    : "N/A");

  console.log("");
  console.log("═══════════════════════════════════════════════════════════");
  console.log("                    LINKS                                  ");
  console.log("═══════════════════════════════════════════════════════════");

  if (network === "fuji") {
    console.log(`Marketplace: https://testnet.snowtrace.io/address/${marketplaceAddress}`);
    console.log(`NFT Contract: https://testnet.snowtrace.io/address/${nftContract}`);
  } else if (network === "avalanche") {
    console.log(`Marketplace: https://snowtrace.io/address/${marketplaceAddress}`);
    console.log(`NFT Contract: https://snowtrace.io/address/${nftContract}`);
  }

  console.log("");
  console.log("📊 Monitoring complete!");
  console.log("");
  console.log("💡 Tip: Run this script periodically to track marketplace activity");
  console.log("   Example: watch -n 60 'npx hardhat run scripts/monitor-marketplace.js --network avalanche'");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Monitoring failed:", error);
    process.exit(1);
  });
