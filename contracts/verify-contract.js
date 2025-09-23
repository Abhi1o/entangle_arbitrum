const hre = require("hardhat");

async function main() {
  console.log("🔍 Starting Contract Verification Process...\n");
  
  const contractAddress = "0x9Eb470Efcd646dd244caC8c47bCe2Dfe526DBdd9";
  
  console.log("📋 Contract Details:");
  console.log("Address:", contractAddress);
  console.log("Network: Avalanche Fuji Testnet");
  console.log("Explorer: https://testnet.snowtrace.io/address/" + contractAddress);
  console.log("");

  try {
    console.log("🔧 Verifying contract...");
    
    // Verify the contract
    await hre.run("verify:verify", {
      address: contractAddress,
      constructorArguments: [], // No constructor arguments
      contract: "contracts/MeetingAuction.sol:MeetingAuction"
    });
    
    console.log("✅ Contract verification successful!");
    console.log("");
    console.log("🎉 Your contract is now verified!");
    console.log("📖 You can now see:");
    console.log("  ✅ All function names instead of hex codes");
    console.log("  ✅ Complete source code");
    console.log("  ✅ Easy contract interaction");
    console.log("  ✅ Proper event names");
    console.log("");
    console.log("🔗 View your verified contract at:");
    console.log("https://testnet.snowtrace.io/address/" + contractAddress);
    
  } catch (error) {
    if (error.message.includes("Already Verified")) {
      console.log("✅ Contract is already verified!");
      console.log("🔗 View your verified contract at:");
      console.log("https://testnet.snowtrace.io/address/" + contractAddress);
    } else {
      console.log("❌ Verification failed:", error.message);
      console.log("");
      console.log("🔧 Manual verification steps:");
      console.log("1. Go to: https://testnet.snowtrace.io/address/" + contractAddress);
      console.log("2. Click 'Contract' tab");
      console.log("3. Click 'Verify and Publish'");
      console.log("4. Select 'Solidity (Single file)'");
      console.log("5. Upload your MeetingAuction.sol file");
      console.log("6. Set compiler version to 0.8.19");
      console.log("7. Set optimization to 200 runs");
      console.log("8. Click 'Verify and Publish'");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });

