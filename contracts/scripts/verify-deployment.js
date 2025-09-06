const hre = require("hardhat");
const fs = require('fs');

async function main() {
  console.log("🔍 Verifying Contract Deployment on Avalanche Fuji...\n");

  // Load deployment info
  let deploymentInfo;
  try {
    deploymentInfo = JSON.parse(fs.readFileSync('./deployment-fuji.json', 'utf8'));
    console.log("📋 Deployment Info:");
    console.log(`   Address: ${deploymentInfo.address}`);
    console.log(`   Network: ${deploymentInfo.network}`);
    console.log(`   Chain ID: ${deploymentInfo.chainId}`);
    console.log(`   Deployer: ${deploymentInfo.deployer}`);
    console.log(`   Timestamp: ${deploymentInfo.timestamp}`);
    console.log(`   Transaction: ${deploymentInfo.transactionHash}\n`);
  } catch (error) {
    console.error("❌ Could not load deployment-fuji.json:", error.message);
    return;
  }

  try {
    // Get the contract instance
    const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
    const contract = MeetingAuction.attach(deploymentInfo.address);

    console.log("🧪 Testing Contract Functions...\n");

    // Test 1: Check if contract exists (get code)
    console.log("1️⃣ Checking if contract exists...");
    const code = await hre.ethers.provider.getCode(deploymentInfo.address);
    if (code === '0x') {
      console.error("❌ No contract code found at this address!");
      console.log("🔄 Contract needs to be redeployed.");
      return;
    } else {
      console.log("✅ Contract code exists at address");
    }

    // Test 2: Check basic contract state
    console.log("\n2️⃣ Testing basic contract functions...");
    
    try {
      const auctionCounter = await contract.auctionCounter();
      console.log(`✅ auctionCounter(): ${auctionCounter.toString()}`);
    } catch (error) {
      console.error(`❌ auctionCounter() failed: ${error.message}`);
    }

    try {
      const platformFee = await contract.platformFee();
      console.log(`✅ platformFee(): ${platformFee.toString()} basis points`);
    } catch (error) {
      console.error(`❌ platformFee() failed: ${error.message}`);
    }

    try {
      const owner = await contract.owner();
      console.log(`✅ owner(): ${owner}`);
    } catch (error) {
      console.error(`❌ owner() failed: ${error.message}`);
    }

    // Test 3: Test getActiveAuctions (the function that was failing)
    console.log("\n3️⃣ Testing getActiveAuctions function...");
    try {
      const activeAuctions = await contract.getActiveAuctions(10);
      console.log(`✅ getActiveAuctions(10): [${activeAuctions.join(', ')}]`);
      console.log(`   Found ${activeAuctions.length} active auctions`);
    } catch (error) {
      console.error(`❌ getActiveAuctions(10) failed: ${error.message}`);
    }

    // Test 4: Check network and block number
    console.log("\n4️⃣ Network verification...");
    const network = await hre.ethers.provider.getNetwork();
    const blockNumber = await hre.ethers.provider.getBlockNumber();
    console.log(`✅ Network: ${network.name} (Chain ID: ${network.chainId})`);
    console.log(`✅ Current block: ${blockNumber}`);

    // Test 5: Check contract balance
    console.log("\n5️⃣ Contract balance...");
    const balance = await hre.ethers.provider.getBalance(deploymentInfo.address);
    console.log(`✅ Contract balance: ${hre.ethers.utils.formatEther(balance)} AVAX`);

    console.log("\n🎉 Contract verification completed successfully!");
    console.log("🔗 Explorer link:", `https://testnet.snowtrace.io/address/${deploymentInfo.address}`);

  } catch (error) {
    console.error("❌ Contract verification failed:", error.message);
    console.log("\n🔄 Possible solutions:");
    console.log("   1. Contract was not deployed successfully");
    console.log("   2. Network mismatch (check hardhat.config.js)");
    console.log("   3. RPC endpoint issues");
    console.log("   4. Contract needs to be redeployed");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });



