const hre = require("hardhat");

async function main() {
  console.log("🚀 Testing Existing Contract Before New Deployment...\n");
  
  // Get signers
  const signers = await hre.ethers.getSigners();
  const deployer = signers[0];
  
  console.log("👥 Test Account:");
  console.log("Deployer:", deployer.address);
  console.log("Balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "AVAX");
  console.log("");

  // Contract address from deployment
  const contractAddress = "0x9Eb470Efcd646dd244caC8c47bCe2Dfe526DBdd9";
  const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);

  console.log("📋 Contract Address:", contractAddress);
  console.log("");

  // Test 1: Check contract accessibility
  console.log("🧪 Test 1: Checking Contract Accessibility");
  try {
    const auctionCounter = await contract.auctionCounter();
    console.log("✅ Contract is accessible");
    console.log("Total auctions:", auctionCounter.toString());
  } catch (error) {
    console.log("❌ Contract not accessible:", error.message);
    return;
  }

  // Test 2: Check platform fee
  console.log("\n🧪 Test 2: Checking Platform Fee");
  try {
    const platformFee = await contract.platformFee();
    console.log("✅ Platform fee:", platformFee.toString(), "basis points");
  } catch (error) {
    console.log("❌ Error getting platform fee:", error.message);
  }

  // Test 3: Check contract balance
  console.log("\n🧪 Test 3: Checking Contract Balance");
  try {
    const contractBalance = await contract.getContractBalance();
    console.log("✅ Contract balance:", hre.ethers.utils.formatEther(contractBalance), "AVAX");
  } catch (error) {
    console.log("❌ Error getting contract balance:", error.message);
  }

  console.log("\n✅ Existing contract test completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Test failed:", error);
    process.exit(1);
  });


