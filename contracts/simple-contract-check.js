// ============================================================================
// SIMPLE CONTRACT CHECK
// Just checks what's actually deployed at the addresses
// ============================================================================

const { ethers } = require("ethers");

const CONTRACTS = {
  AUCTION: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796",
  POOL_MANAGER: "0x1b007BCf16A74322D591262d20CEfB3c1594bDBe",
  FACTORY: "0x2998cce24136B16765f2c265313452Dd2C8Fa72E"
};

async function checkContracts() {
  console.log("🔍 SIMPLE CONTRACT CHECK");
  console.log("=" .repeat(40));
  
  const hre = require("hardhat");
  const [signer] = await hre.ethers.getSigners();
  
  console.log("Network:", hre.network.name);
  console.log("Signer:", signer.address);
  console.log();

  for (const [name, address] of Object.entries(CONTRACTS)) {
    console.log(`🔍 Checking ${name} at ${address}...`);
    
    try {
      // Check if contract exists
      const code = await signer.provider.getCode(address);
      if (code === "0x") {
        console.log(`   ❌ No contract deployed`);
        continue;
      }
      
      console.log(`   ✅ Contract exists (${code.length} bytes)`);
      
      // Try to call a basic function to see what we can access
      try {
        // Try to get owner (most contracts have this)
        const basicContract = new ethers.Contract(address, ["function owner() view returns (address)"], signer);
        const owner = await basicContract.owner();
        console.log(`   👤 Owner: ${owner}`);
      } catch (e) {
        console.log(`   ⚠️  Could not get owner: ${e.message.split('\n')[0]}`);
      }
      
      // Try to get some basic info
      try {
        const infoContract = new ethers.Contract(address, [
          "function name() view returns (string)",
          "function symbol() view returns (string)",
          "function totalSupply() view returns (uint256)"
        ], signer);
        
        const name = await infoContract.name();
        const symbol = await infoContract.symbol();
        console.log(`   📝 Name: ${name}, Symbol: ${symbol}`);
      } catch (e) {
        console.log(`   ⚠️  Could not get name/symbol: ${e.message.split('\n')[0]}`);
      }
      
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
    
    console.log();
  }
  
  console.log("🏁 Contract check completed!");
}

if (require.main === module) {
  checkContracts()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Check failed:", error);
      process.exit(1);
    });
}

module.exports = { checkContracts };

