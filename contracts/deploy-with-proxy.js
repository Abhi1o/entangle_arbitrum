const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying MeetingAuction with Proxy Pattern...\n");
  
  // Get signers
  const signers = await hre.ethers.getSigners();
  const deployer = signers[0];
  
  console.log("👥 Deployer Account:");
  console.log("Address:", deployer.address);
  console.log("Balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "AVAX");
  console.log("");

  // Step 1: Deploy the implementation contract
  console.log("📦 Step 1: Deploying Implementation Contract...");
  const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
  
  // Deploy implementation with higher gas limit
  const implementation = await MeetingAuction.deploy({
    gasLimit: 8000000 // Higher gas limit for large contract
  });
  await implementation.deployed();
  
  console.log("✅ Implementation deployed successfully!");
  console.log("Implementation Address:", implementation.address);
  console.log("");

  // Step 2: Deploy the proxy contract
  console.log("📦 Step 2: Deploying Proxy Contract...");
  const MeetingAuctionProxy = await hre.ethers.getContractFactory("MeetingAuctionProxy");
  
  const proxy = await MeetingAuctionProxy.deploy(implementation.address);
  await proxy.deployed();
  
  console.log("✅ Proxy deployed successfully!");
  console.log("Proxy Address:", proxy.address);
  console.log("");

  // Step 3: Test the proxy
  console.log("🧪 Step 3: Testing Proxy Functionality...");
  
  // Create a contract instance pointing to the proxy
  const contract = MeetingAuction.attach(proxy.address);
  
  // Test basic functionality through proxy
  try {
    const platformFee = await contract.platformFee();
    console.log("✅ Platform fee through proxy:", platformFee.toString(), "basis points");
    
    const auctionCounter = await contract.auctionCounter();
    console.log("✅ Auction counter through proxy:", auctionCounter.toString());
    
    const contractBalance = await contract.getContractBalance();
    console.log("✅ Contract balance through proxy:", hre.ethers.utils.formatEther(contractBalance), "AVAX");
    
    const owner = await contract.owner();
    console.log("✅ Owner through proxy:", owner);
    
  } catch (error) {
    console.log("❌ Error testing proxy:", error.message);
  }
  
  console.log("\n🎉 Proxy Deployment Completed Successfully!");
  console.log("\n📋 Deployment Summary:");
  console.log("Implementation Address:", implementation.address);
  console.log("Proxy Address (Use This):", proxy.address);
  console.log("Network: Avalanche Fuji Testnet");
  console.log("Deployer:", deployer.address);
  
  console.log("\n🎯 Next Steps:");
  console.log("1. Use the PROXY ADDRESS for frontend integration");
  console.log("2. Verify both contracts on Snowtrace");
  console.log("3. Test all functionalities through proxy");
  console.log("4. Update frontend with proxy address");
  
  return {
    implementation: implementation.address,
    proxy: proxy.address
  };
}

main()
  .then((addresses) => {
    console.log("\n🎉 Deployment completed successfully!");
    console.log("Implementation:", addresses.implementation);
    console.log("Proxy (Use This):", addresses.proxy);
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });






