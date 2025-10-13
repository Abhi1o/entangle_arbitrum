const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying MeetingAuction using Factory Pattern...\n");
  
  // Get signers
  const signers = await hre.ethers.getSigners();
  const deployer = signers[0];
  
  console.log("👥 Deployer Account:");
  console.log("Address:", deployer.address);
  console.log("Balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "AVAX");
  console.log("");

  // Step 1: Deploy the factory contract
  console.log("📦 Step 1: Deploying Factory Contract...");
  const MeetingAuctionFactory = await hre.ethers.getContractFactory("MeetingAuctionFactory");
  
  const factory = await MeetingAuctionFactory.deploy();
  await factory.deployed();
  
  console.log("✅ Factory deployed successfully!");
  console.log("Factory Address:", factory.address);
  console.log("");

  // Step 2: Deploy MeetingAuction through factory
  console.log("📦 Step 2: Deploying MeetingAuction through Factory...");
  
  try {
    const deployTx = await factory.deployMeetingAuction();
    const deployReceipt = await deployTx.wait();
    
    const deployedEvent = deployReceipt.events.find(e => e.event === 'MeetingAuctionDeployed');
    const auctionContractAddress = deployedEvent.args.auctionContract;
    
    console.log("✅ MeetingAuction deployed successfully!");
    console.log("Auction Contract Address:", auctionContractAddress);
    console.log("");

    // Step 3: Test the deployed contract
    console.log("🧪 Step 3: Testing Deployed Contract...");
    
    const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
    const contract = MeetingAuction.attach(auctionContractAddress);
    
    // Test basic functionality
    const platformFee = await contract.platformFee();
    console.log("✅ Platform fee:", platformFee.toString(), "basis points");
    
    const auctionCounter = await contract.auctionCounter();
    console.log("✅ Auction counter:", auctionCounter.toString());
    
    const contractBalance = await contract.getContractBalance();
    console.log("✅ Contract balance:", hre.ethers.utils.formatEther(contractBalance), "AVAX");
    
    const owner = await contract.owner();
    console.log("✅ Contract owner:", owner);
    
    // Test auction creation
    console.log("\n🧪 Testing Auction Creation...");
    const createTx = await contract.createAuction(
      deployer.address,
      "factory_test_123",
      100,
      hre.ethers.utils.parseEther("0.1"),
      "QmFactoryTestMetadata",
      30,
      "Factory Test Host",
      "Factory Test Meeting",
      Math.floor(Date.now() / 1000) + 1800,
      Math.floor(Date.now() / 1000) + 1800,
      Math.floor(Date.now() / 1000) + 3600,
      "https://example.com/factory-test.jpg",
      "https://meet.example.com/factory-test"
    );
    
    const createReceipt = await createTx.wait();
    const auctionCreatedEvent = createReceipt.events.find(e => e.event === 'AuctionCreated');
    const auctionId = auctionCreatedEvent.args.auctionId;
    
    console.log("✅ Test auction created with ID:", auctionId.toString());
    
    console.log("\n🎉 Factory Deployment Completed Successfully!");
    console.log("\n📋 Deployment Summary:");
    console.log("Factory Address:", factory.address);
    console.log("Auction Contract Address (Use This):", auctionContractAddress);
    console.log("Network: Avalanche Fuji Testnet");
    console.log("Deployer:", deployer.address);
    
    return {
      factory: factory.address,
      auctionContract: auctionContractAddress
    };
    
  } catch (error) {
    console.log("❌ Error deploying through factory:", error.message);
    
    // If factory deployment fails, try direct deployment with different approach
    console.log("\n🔄 Trying Direct Deployment with Different Approach...");
    
    try {
      const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
      
      // Try with different gas settings
      const contract = await MeetingAuction.deploy({
        gasLimit: 15000000, // Very high gas limit
        gasPrice: hre.ethers.utils.parseUnits("25", "gwei") // Lower gas price
      });
      await contract.deployed();
      
      console.log("✅ Direct deployment successful!");
      console.log("Contract Address:", contract.address);
      
      return {
        factory: null,
        auctionContract: contract.address
      };
      
    } catch (directError) {
      console.log("❌ Direct deployment also failed:", directError.message);
      throw directError;
    }
  }
}

main()
  .then((addresses) => {
    console.log("\n🎉 Deployment completed successfully!");
    if (addresses.factory) {
      console.log("Factory:", addresses.factory);
    }
    console.log("Auction Contract (Use This):", addresses.auctionContract);
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ All deployment methods failed:", error);
    process.exit(1);
  });






