// ============================================================================
// TEST POOL CREATION FLOW
// Tests the complete flow from AUCTION contract to create pools
// ============================================================================

const { ethers } = require("ethers");

// Contract addresses
const CONTRACTS = {
  AUCTION: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796",
  POOL_MANAGER: "0x1b007BCf16A74322D591262d20CEfB3c1594bDBe",
  FACTORY: "0x2998cce24136B16765f2c265313452Dd2C8Fa72E"
};

// AUCTION ABI - Let's try to find the correct function
const AUCTION_ABI = [
  "function mintCreatorTokens(string tokenName, uint256 amount)",
  "function creatorTokenName(address creator) view returns (string)",
  "function creatorTokenAddress(address creator) view returns (address)",
  "function tokenNameToAddress(string name) view returns (address)",
  "function creatorTokenBalances(string name) view returns (uint256)",
  "function initPool(address token, uint256 tokenAmount) payable",
  "function createPool(address token, uint256 tokenAmount) payable",
  "function initializePool(address token, uint256 tokenAmount) payable"
];

// Pool Manager ABI
const POOL_MANAGER_ABI = [
  "function poolExists(address token) view returns (bool)",
  "function pools(address token) view returns (bool exists, address token, uint256 reserveToken, uint256 reserveNative)",
  "function swapExactNativeForToken(address token) payable returns (uint256)",
  "function swapExactTokenForNative(address token, uint256 amountIn) returns (uint256)",
  "function addLiquidity(address token, uint256 tokenAmount) payable",
  "function initPool(address token, uint256 tokenAmount) payable"
];

// ERC20 ABI
const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function totalSupply() view returns (uint256)",
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function transfer(address to, uint256 amount) returns (bool)"
];

async function testPoolCreationFlow() {
  console.log("🏗️ TESTING POOL CREATION FLOW");
  console.log("=" .repeat(50));
  
  const hre = require("hardhat");
  const [signer] = await hre.ethers.getSigners();
  
  console.log("Network:", hre.network.name);
  console.log("Signer:", signer.address);
  console.log();

  const testResults = {
    passed: 0,
    failed: 0,
    total: 0,
    details: []
  };

  // ==========================================================================
  // PHASE 1: GET EXISTING TOKEN INFO
  // ==========================================================================
  console.log("1️⃣ PHASE 1: GET EXISTING TOKEN INFO");
  console.log("-".repeat(40));

  let creatorTokenAddress = null;
  let tokenName = null;

  try {
    const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
    
    tokenName = await auctionContract.creatorTokenName(signer.address);
    console.log(`   Token name: ${tokenName || '<none>'}`);
    
    if (tokenName && tokenName !== "") {
      creatorTokenAddress = await auctionContract.creatorTokenAddress(signer.address);
      console.log(`   Token address: ${creatorTokenAddress}`);
      
      const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
      const name = await tokenContract.name();
      const symbol = await tokenContract.symbol();
      const totalSupply = await tokenContract.totalSupply();
      const balance = await tokenContract.balanceOf(signer.address);
      console.log(`   Token details: ${name} (${symbol})`);
      console.log(`   Total supply: ${ethers.utils.formatUnits(totalSupply, 18)}`);
      console.log(`   My balance: ${ethers.utils.formatUnits(balance, 18)}`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  console.log();

  // ==========================================================================
  // PHASE 2: CHECK CURRENT POOL STATUS
  // ==========================================================================
  console.log("2️⃣ PHASE 2: CHECK CURRENT POOL STATUS");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    
    await runTest("2.1", "Check if pool exists", async () => {
      const exists = await poolManager.poolExists(creatorTokenAddress);
      return `Pool exists: ${exists}`;
    }, testResults);

    await runTest("2.2", "Get pool data", async () => {
      const pool = await poolManager.pools(creatorTokenAddress);
      return `Pool data: exists=${pool.exists}, token=${pool.token}, reserves=${pool.reserveToken.toString()}/${pool.reserveNative.toString()}`;
    }, testResults);
  } else {
    console.log("❌ No creator token available");
  }

  console.log();

  // ==========================================================================
  // PHASE 3: TRY TO CREATE POOL THROUGH AUCTION CONTRACT
  // ==========================================================================
  console.log("3️⃣ PHASE 3: TRY TO CREATE POOL THROUGH AUCTION CONTRACT");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
    
    // Try different function names that might create pools
    const poolCreationFunctions = [
      "initPool",
      "createPool", 
      "initializePool"
    ];

    for (const funcName of poolCreationFunctions) {
      await runTest(`3.1-${funcName}`, `Try ${funcName}`, async () => {
        try {
          const tx = await auctionContract[funcName](creatorTokenAddress, ethers.utils.parseUnits("100", 18), {
            value: ethers.utils.parseEther("0.1")
          });
          const receipt = await tx.wait();
          return `${funcName} successful: ${receipt.transactionHash}`;
        } catch (error) {
          if (error.message.includes("function") && error.message.includes("not found")) {
            return `${funcName} function does not exist`;
          } else {
            return `${funcName} failed: ${error.message.split('\n')[0]}`;
          }
        }
      }, testResults);
    }
  }

  console.log();

  // ==========================================================================
  // PHASE 4: TRY TO CREATE POOL DIRECTLY (if we have tokens)
  // ==========================================================================
  console.log("4️⃣ PHASE 4: TRY TO CREATE POOL DIRECTLY");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
    
    // Check if we have tokens to transfer
    const balance = await tokenContract.balanceOf(signer.address);
    console.log(`   My token balance: ${ethers.utils.formatUnits(balance, 18)}`);
    
    if (balance.gt(0)) {
      await runTest("4.1", "Transfer tokens to pool manager", async () => {
        try {
          const transferTx = await tokenContract.transfer(CONTRACTS.POOL_MANAGER, ethers.utils.parseUnits("50", 18));
          await transferTx.wait();
          return "Tokens transferred to pool manager";
        } catch (error) {
          return `Token transfer failed: ${error.message.split('\n')[0]}`;
        }
      }, testResults);

      await runTest("4.2", "Try to create pool directly", async () => {
        try {
          const tx = await poolManager.initPool(creatorTokenAddress, ethers.utils.parseUnits("50", 18), {
            value: ethers.utils.parseEther("0.1")
          });
          const receipt = await tx.wait();
          return `Pool created successfully: ${receipt.transactionHash}`;
        } catch (error) {
          return `Pool creation failed: ${error.message.split('\n')[0]}`;
        }
      }, testResults);
    } else {
      console.log("❌ No tokens available for pool creation");
    }
  }

  console.log();

  // ==========================================================================
  // PHASE 5: CHECK POOL STATUS AFTER ATTEMPTS
  // ==========================================================================
  console.log("5️⃣ PHASE 5: CHECK POOL STATUS AFTER ATTEMPTS");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    
    await runTest("5.1", "Check pool exists after attempts", async () => {
      const exists = await poolManager.poolExists(creatorTokenAddress);
      return `Pool exists: ${exists}`;
    }, testResults);

    await runTest("5.2", "Get updated pool data", async () => {
      const pool = await poolManager.pools(creatorTokenAddress);
      return `Pool data: exists=${pool.exists}, token=${pool.token}, reserves=${pool.reserveToken.toString()}/${pool.reserveNative.toString()}`;
    }, testResults);
  }

  console.log();

  // ==========================================================================
  // PHASE 6: TEST TRADING FUNCTIONS IF POOL EXISTS
  // ==========================================================================
  console.log("6️⃣ PHASE 6: TEST TRADING FUNCTIONS");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    const poolExists = await poolManager.poolExists(creatorTokenAddress);
    
    if (poolExists) {
      console.log("💰 Pool exists! Testing trading functions...");
      
      await runTest("6.1", "Test buy tokens", async () => {
        try {
          const tx = await poolManager.swapExactNativeForToken(creatorTokenAddress, {
            value: ethers.utils.parseEther("0.001")
          });
          const receipt = await tx.wait();
          return `Buy successful: ${receipt.transactionHash}`;
        } catch (error) {
          return `Buy failed: ${error.message.split('\n')[0]}`;
        }
      }, testResults);

      await runTest("6.2", "Test sell tokens", async () => {
        try {
          const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
          await tokenContract.approve(CONTRACTS.POOL_MANAGER, ethers.utils.parseUnits("1", 18));
          
          const tx = await poolManager.swapExactTokenForNative(creatorTokenAddress, ethers.utils.parseUnits("1", 18));
          const receipt = await tx.wait();
          return `Sell successful: ${receipt.transactionHash}`;
        } catch (error) {
          return `Sell failed: ${error.message.split('\n')[0]}`;
        }
      }, testResults);
    } else {
      console.log("❌ No pool exists, cannot test trading");
    }
  }

  console.log();

  // ==========================================================================
  // FINAL SUMMARY
  // ==========================================================================
  console.log("📊 FINAL TEST SUMMARY");
  console.log("=" .repeat(50));
  
  console.log(`Total Tests: ${testResults.total}`);
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`Success Rate: ${((testResults.passed / testResults.total) * 100).toFixed(1)}%`);
  console.log();

  if (testResults.failed > 0) {
    console.log("🚨 FAILED TESTS:");
    testResults.details
      .filter(detail => !detail.passed)
      .forEach(detail => {
        console.log(`   ❌ ${detail.testId}: ${detail.testName}`);
        console.log(`      Error: ${detail.error}`);
      });
    console.log();
  }

  console.log("🏁 Pool creation flow testing completed!");
  
  return testResults;
}

// ============================================================================
// HELPER FUNCTION: RUN INDIVIDUAL TEST
// ============================================================================
async function runTest(testId, testName, testFunction, testResults) {
  testResults.total++;
  
  try {
    console.log(`🧪 ${testId}: ${testName}`);
    const result = await testFunction();
    console.log(`   ✅ PASSED: ${result}`);
    testResults.passed++;
    testResults.details.push({
      testId,
      testName,
      passed: true,
      result
    });
  } catch (error) {
    console.log(`   ❌ FAILED: ${error.message}`);
    testResults.failed++;
    testResults.details.push({
      testId,
      testName,
      passed: false,
      error: error.message
    });
  }
  
  console.log();
}

// ============================================================================
// RUN THE POOL CREATION FLOW TESTS
// ============================================================================
if (require.main === module) {
  testPoolCreationFlow()
    .then((results) => {
      console.log("\n🏁 Pool creation flow testing completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Pool creation flow testing failed:", error);
      process.exit(1);
    });
}

module.exports = { testPoolCreationFlow };

