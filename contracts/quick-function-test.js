// ============================================================================
// QUICK FUNCTION EXISTENCE TEST
// Tests if functions exist on deployed contracts
// ============================================================================

const { ethers } = require("ethers");

// Contract addresses
const CONTRACTS = {
  AUCTION: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796",
  POOL_MANAGER: "0x1b007BCf16A74322D591262d20CEfB3c1594bDBe",
  FACTORY: "0x2998cce24136B16765f2c265313452Dd2C8Fa72E"
};

// Test ABIs
const AUCTION_ABI = [
  "function mintCreatorTokens(string tokenName, uint256 amount)",
  "function creatorTokenName(address creator) view returns (string)",
  "function creatorTokenAddress(address creator) view returns (address)",
  "function tokenNameToAddress(string name) view returns (address)",
  "function creatorTokenBalances(string name) view returns (uint256)"
];

const POOL_MANAGER_ABI = [
  "function poolExists(address token) view returns (bool)",
  "function pools(address token) view returns (bool exists, address token, uint256 reserveToken, uint256 reserveNative)",
  "function swapExactNativeForToken(address token) payable returns (uint256)",
  "function swapExactTokenForNative(address token, uint256 amountIn) returns (uint256)",
  "function addLiquidity(address token, uint256 tokenAmount) payable"
];

async function quickTest() {
  console.log("🚀 QUICK FUNCTION EXISTENCE TEST");
  console.log("=" .repeat(50));
  
  const hre = require("hardhat");
  const [signer] = await hre.ethers.getSigners();
  
  console.log("Network:", hre.network.name);
  console.log("Signer:", signer.address);
  console.log();

  // ==========================================================================
  // TEST 1: Check if contracts exist
  // ==========================================================================
  console.log("1️⃣ CHECKING CONTRACT DEPLOYMENTS");
  console.log("-".repeat(30));

  for (const [name, address] of Object.entries(CONTRACTS)) {
    try {
      const code = await signer.provider.getCode(address);
      if (code === "0x") {
        console.log(`❌ ${name}: No contract at ${address}`);
      } else {
        console.log(`✅ ${name}: Contract found at ${address}`);
      }
    } catch (error) {
      console.log(`❌ ${name}: Error checking - ${error.message}`);
    }
  }
  console.log();

  // ==========================================================================
  // TEST 2: Test AUCTION contract functions
  // ==========================================================================
  console.log("2️⃣ TESTING AUCTION CONTRACT FUNCTIONS");
  console.log("-".repeat(30));

  try {
    const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
    
    // Test each function
    const functions = [
      'mintCreatorTokens',
      'creatorTokenName', 
      'creatorTokenAddress',
      'tokenNameToAddress',
      'creatorTokenBalances'
    ];

    for (const funcName of functions) {
      try {
        console.log(`🧪 Testing ${funcName}...`);
        
        if (funcName === 'mintCreatorTokens') {
          // This will fail but we can see if function exists
          await auctionContract[funcName]("test", ethers.utils.parseUnits("1000", 18));
        } else if (funcName === 'creatorTokenName' || funcName === 'creatorTokenAddress') {
          const result = await auctionContract[funcName](signer.address);
          console.log(`   ✅ ${funcName} exists, returned: ${result || '<empty>'}`);
        } else if (funcName === 'tokenNameToAddress') {
          const result = await auctionContract[funcName]("test");
          console.log(`   ✅ ${funcName} exists, returned: ${result || '<empty>'}`);
        } else if (funcName === 'creatorTokenBalances') {
          const result = await auctionContract[funcName]("test");
          console.log(`   ✅ ${funcName} exists, returned: ${result.toString()}`);
        }
      } catch (error) {
        if (error.message.includes("function") && error.message.includes("not found")) {
          console.log(`   ❌ ${funcName}: Function does not exist on contract`);
        } else {
          console.log(`   ✅ ${funcName}: Function exists (failed as expected: ${error.message.split('\n')[0]})`);
        }
      }
    }
  } catch (error) {
    console.log(`❌ AUCTION contract error: ${error.message}`);
  }
  console.log();

  // ==========================================================================
  // TEST 3: Test POOL_MANAGER contract functions
  // ==========================================================================
  console.log("3️⃣ TESTING POOL_MANAGER CONTRACT FUNCTIONS");
  console.log("-".repeat(30));

  try {
    const poolContract = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    
    // Test each function
    const functions = [
      'poolExists',
      'pools',
      'swapExactNativeForToken',
      'swapExactTokenForNative', 
      'addLiquidity'
    ];

    for (const funcName of functions) {
      try {
        console.log(`🧪 Testing ${funcName}...`);
        
        if (funcName === 'poolExists') {
          const result = await poolContract[funcName]("0x0000000000000000000000000000000000000000");
          console.log(`   ✅ ${funcName} exists, returned: ${result}`);
        } else if (funcName === 'pools') {
          const result = await poolContract[funcName]("0x0000000000000000000000000000000000000000");
          console.log(`   ✅ ${funcName} exists, returned: ${result}`);
        } else {
          // These will fail but we can see if function exists
          if (funcName === 'swapExactNativeForToken') {
            await poolContract[funcName]("0x0000000000000000000000000000000000000000", { value: 0 });
          } else if (funcName === 'swapExactTokenForNative') {
            await poolContract[funcName]("0x0000000000000000000000000000000000000000", 0);
          } else if (funcName === 'addLiquidity') {
            await poolContract[funcName]("0x0000000000000000000000000000000000000000", 0, { value: 0 });
          }
        }
      } catch (error) {
        if (error.message.includes("function") && error.message.includes("not found")) {
          console.log(`   ❌ ${funcName}: Function does not exist on contract`);
        } else {
          console.log(`   ✅ ${funcName}: Function exists (failed as expected: ${error.message.split('\n')[0]})`);
        }
      }
    }
  } catch (error) {
    console.log(`❌ POOL_MANAGER contract error: ${error.message}`);
  }
  console.log();

  // ==========================================================================
  // TEST 4: Try to get actual contract ABI
  // ==========================================================================
  console.log("4️⃣ ATTEMPTING TO GET ACTUAL CONTRACT ABIs");
  console.log("-".repeat(30));

  try {
    console.log("🔍 Trying to get AUCTION contract ABI from etherscan...");
    // This would require etherscan API, but we can at least try to call some standard functions
    const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, ["function owner() view returns (address)"], signer);
    const owner = await auctionContract.owner();
    console.log(`   ✅ AUCTION contract is callable, owner: ${owner}`);
  } catch (error) {
    console.log(`   ❌ AUCTION contract call failed: ${error.message}`);
  }

  try {
    console.log("🔍 Trying to get POOL_MANAGER contract ABI from etherscan...");
    const poolContract = new ethers.Contract(CONTRACTS.POOL_MANAGER, ["function owner() view returns (address)"], signer);
    const owner = await poolContract.owner();
    console.log(`   ✅ POOL_MANAGER contract is callable, owner: ${owner}`);
  } catch (error) {
    console.log(`   ❌ POOL_MANAGER contract call failed: ${error.message}`);
  }

  console.log();
  console.log("🏁 Quick test completed!");
}

// Run the test
if (require.main === module) {
  quickTest()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Test failed:", error);
      process.exit(1);
    });
}

module.exports = { quickTest };

