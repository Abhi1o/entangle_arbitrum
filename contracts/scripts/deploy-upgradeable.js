const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying MeetingAuction Upgradeable Contract...\n");
  
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("👤 Deploying contracts with account:", deployer.address);
  console.log("💰 Account balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "ETH");
  console.log("🌐 Network:", hre.network.name);
  console.log("");

  try {
    console.log("📦 Step 1: Deploying Implementation Contract...");
    
    const MeetingAuctionUpgradeable = await hre.ethers.getContractFactory("MeetingAuctionUpgradeable");
    
    // Deploy implementation contract
    const implementation = await MeetingAuctionUpgradeable.deploy();
    await implementation.deployed();
    
    console.log("✅ Implementation deployed successfully!");
    console.log("📍 Implementation Address:", implementation.address);
    console.log("");

    console.log("📦 Step 2: Deploying Proxy Contract...");
    
    // Deploy proxy contract
    const SimpleProxy = await hre.ethers.getContractFactory("SimpleProxy");
    
    const proxy = await SimpleProxy.deploy(implementation.address);
    await proxy.deployed();
    
    console.log("✅ Proxy deployed successfully!");
    console.log("📍 Proxy Address:", proxy.address);
    console.log("");

    console.log("📦 Step 3: Connecting to Proxy...");
    
    // Connect to the proxy as if it were the implementation
    const contract = MeetingAuctionUpgradeable.attach(proxy.address);
    
    console.log("✅ Connected to proxy successfully!");
    console.log("");

    console.log("🧪 Step 4: Testing Contract Functionality...");
    
    try {
      // Test basic functionality through proxy
      const platformFee = await contract.platformFee();
      const auctionCounter = await contract.auctionCounter();
      const owner = await contract.owner();
      const maxAuctions = await contract.getMaxAuctionsPerTwitterId();
      
      console.log("   ✅ Platform Fee:", platformFee.toString(), "basis points (2.5%)");
      console.log("   ✅ Auction Counter:", auctionCounter.toString());
      console.log("   ✅ Contract Owner:", owner);
      console.log("   ✅ Max Auctions per Twitter ID:", maxAuctions.toString());
      console.log("   ✅ Contract functionality verified!\n");
      
    } catch (error) {
      console.log("   ⚠️ Warning: Could not verify contract state:", error.message);
    }
    
    // Save deployment info
    const fs = require('fs');
    const deploymentInfo = {
      implementationAddress: implementation.address,
      proxyAddress: proxy.address,
      network: hre.network.name,
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      implementationTxHash: implementation.deployTransaction.hash,
      proxyTxHash: proxy.deployTransaction.hash,
      contractType: "Upgradeable MeetingAuction",
      note: "Use PROXY ADDRESS for frontend integration"
    };
    
    fs.writeFileSync(
      './deployment-upgradeable.json', 
      JSON.stringify(deploymentInfo, null, 2)
    );
    
    console.log("📄 Deployment info saved to deployment-upgradeable.json");
    console.log("🎉 Upgradeable deployment completed successfully!");
    
    console.log("\n🎯 IMPORTANT ADDRESSES:");
    console.log("📍 Implementation Address:", implementation.address);
    console.log("📍 Proxy Address (USE THIS):", proxy.address);
    console.log("🌐 Network:", hre.network.name);
    
    console.log("\n📋 Next Steps:");
    console.log("   1. Use the PROXY ADDRESS for frontend integration");
    console.log("   2. Verify both contracts on Etherscan");
    console.log("   3. Test all functionalities through proxy");
    console.log("   4. Update frontend with proxy address");
    
    return {
      implementation: implementation.address,
      proxy: proxy.address
    };
    
  } catch (error) {
    console.error("❌ Deployment failed:", error.message);
    
    if (error.message.includes("CreateContractSizeLimit")) {
      console.log("\n💡 The contract is still too large even for upgradeable deployment.");
      console.log("   Consider further optimization or splitting the contract.");
    }
    
    throw error;
  }
}

main()
  .then((addresses) => {
    console.log("\n🎉 Upgradeable deployment completed successfully!");
    console.log("Implementation:", addresses.implementation);
    console.log("Proxy (Use This):", addresses.proxy);
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
