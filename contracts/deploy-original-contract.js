const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying Original MeetingAuction Contract with Higher Gas Limit...\n");
  
  // Get signers
  const signers = await hre.ethers.getSigners();
  const deployer = signers[0];
  
  console.log("👥 Deployer Account:");
  console.log("Address:", deployer.address);
  console.log("Balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "AVAX");
  console.log("");

  // Deploy the contract with higher gas limit
  console.log("📦 Deploying Contract with Higher Gas Limit...");
  const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
  
  // Try with very high gas limit
  const contract = await MeetingAuction.deploy({
    gasLimit: 10000000 // Very high gas limit
  });
  await contract.deployed();
  
  console.log("✅ Contract deployed successfully!");
  console.log("Contract Address:", contract.address);
  console.log("Deployer:", deployer.address);
  console.log("");

  // Test basic functionality
  console.log("🧪 Testing Basic Functionality...");
  
  try {
    // Test 1: Check platform fee
    const platformFee = await contract.platformFee();
    console.log("✅ Platform fee:", platformFee.toString(), "basis points (", (platformFee.toNumber() / 100).toFixed(2), "%)");
    
    // Test 2: Check auction counter
    const auctionCounter = await contract.auctionCounter();
    console.log("✅ Auction counter:", auctionCounter.toString());
    
    // Test 3: Check contract balance
    const contractBalance = await contract.getContractBalance();
    console.log("✅ Contract balance:", hre.ethers.utils.formatEther(contractBalance), "AVAX");
    
    // Test 4: Check owner
    const owner = await contract.owner();
    console.log("✅ Contract owner:", owner);
    console.log("Owner matches deployer:", owner === deployer.address);
    
    // Test 5: Create a test auction
    console.log("\n🧪 Testing Auction Creation...");
    const createTx = await contract.createAuction(
      deployer.address,
      "test_twitter_123",
      100, // 100 blocks duration
      hre.ethers.utils.parseEther("0.1"), // 0.1 AVAX reserve price
      "QmTestMetadata",
      30, // 30 minutes meeting duration
      "Test Host",
      "Test Meeting",
      Math.floor(Date.now() / 1000) + 1800, // 30 minutes from now
      Math.floor(Date.now() / 1000) + 1800, // Start time
      Math.floor(Date.now() / 1000) + 3600, // End time
      "https://example.com/test.jpg",
      "https://meet.example.com/test"
    );
    
    const createReceipt = await createTx.wait();
    const auctionCreatedEvent = createReceipt.events.find(e => e.event === 'AuctionCreated');
    const auctionId = auctionCreatedEvent.args.auctionId;
    
    console.log("✅ Test auction created with ID:", auctionId.toString());
    
  } catch (error) {
    console.log("❌ Error during testing:", error.message);
  }
  
  console.log("\n✅ Basic functionality test completed!");
  console.log("\n📋 Deployment Summary:");
  console.log("Contract Address:", contract.address);
  console.log("Network: Avalanche Fuji Testnet");
  console.log("Deployer:", deployer.address);
  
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
    console.log("Contract Address:", contractAddress);
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });















