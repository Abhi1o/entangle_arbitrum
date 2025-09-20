const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 Testing deployed contract...");
  
  // Get the deployed contract
  const contractAddress = "0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC";
  const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);
  
  console.log("📋 Contract Address:", contractAddress);
  
  // Test basic contract functions
  try {
    // Test 1: Check contract name
    const name = await contract.name();
    console.log("✅ Contract Name:", name);
    
    // Test 2: Check symbol
    const symbol = await contract.symbol();
    console.log("✅ Contract Symbol:", symbol);
    
    // Test 3: Check platform fee
    const platformFee = await contract.platformFee();
    console.log("✅ Platform Fee:", platformFee.toString(), "basis points");
    
    // Test 4: Check max auctions per Twitter ID
    const maxAuctions = await contract.getMaxAuctionsPerTwitterId();
    console.log("✅ Max Auctions per Twitter ID:", maxAuctions.toString());
    
    // Test 5: Check contract balance
    const balance = await contract.getContractBalance();
    console.log("✅ Contract Balance:", ethers.utils.formatEther(balance), "ETH");
    
    // Test 6: Check if contract is paused
    const isPaused = await contract.paused();
    console.log("✅ Contract Paused:", isPaused);
    
    console.log("\n🎉 All basic contract tests passed!");
    console.log("✅ Contract is ready for frontend integration");
    
  } catch (error) {
    console.error("❌ Error testing contract:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
