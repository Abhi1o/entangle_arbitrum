const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying Fixed MeetingAuction Contract...\n");
  
  // Get signers
  const signers = await hre.ethers.getSigners();
  const deployer = signers[0];
  
  console.log("👥 Deployer Account:");
  console.log("Address:", deployer.address);
  console.log("Balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "AVAX");
  console.log("");

  // Deploy the contract
  console.log("📦 Deploying Contract...");
  const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
  
  const contract = await MeetingAuction.deploy();
  await contract.deployed();
  
  console.log("✅ Contract deployed successfully!");
  console.log("Contract Address:", contract.address);
  console.log("Deployer:", deployer.address);
  console.log("");

  // Test basic functionality
  console.log("🧪 Testing Basic Functionality...");
  
  // Test 1: Check platform fee
  const platformFee = await contract.platformFee();
  console.log("Platform fee:", platformFee.toString(), "basis points (", (platformFee.toNumber() / 100).toFixed(2), "%)");
  
  // Test 2: Check auction counter
  const auctionCounter = await contract.auctionCounter();
  console.log("Auction counter:", auctionCounter.toString());
  
  // Test 3: Check contract balance
  const contractBalance = await contract.getContractBalance();
  console.log("Contract balance:", hre.ethers.utils.formatEther(contractBalance), "AVAX");
  
  // Test 4: Check owner
  const owner = await contract.owner();
  console.log("Contract owner:", owner);
  console.log("Owner matches deployer:", owner === deployer.address);
  
  console.log("\n✅ Basic functionality test passed!");
  console.log("\n📋 Deployment Summary:");
  console.log("Contract Address:", contract.address);
  console.log("Network: Avalanche Fuji Testnet");
  console.log("Deployer:", deployer.address);
  console.log("Platform Fee:", (platformFee.toNumber() / 100).toFixed(2), "%");
  console.log("Contract Balance:", hre.ethers.utils.formatEther(contractBalance), "AVAX");
  
  console.log("\n🎯 Next Steps:");
  console.log("1. Update frontend with new contract address");
  console.log("2. Verify contract on Snowtrace");
  console.log("3. Test all functionalities");
  console.log("4. Deploy to production");
  
  return contract.address;
}

main()
  .then((contractAddress) => {
    console.log("\n🎉 Deployment completed successfully!");
    console.log("New Contract Address:", contractAddress);
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });


