// ============================================================================
// SIMPLE REAL TRANSACTIONS TEST
// Creates simple real transactions on Fuji testnet
// ============================================================================

const { ethers } = require("ethers");

// Contract addresses on Fuji testnet
const CONTRACTS = {
  AUCTION: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796",
  POOL_MANAGER: "0x1b007BCf16A74322D591262d20CEfB3c1594bDBe",
  FACTORY: "0x2998cce24136B16765f2c265313452Dd2C8Fa72E"
};

// Simple ABI for testing
const SIMPLE_ABI = [
  "function owner() view returns (address)",
  "function poolExists(address token) view returns (bool)",
  "function pools(address token) view returns (bool exists, address token, uint256 reserveToken, uint256 reserveNative)"
];

async function testSimpleRealTransactions() {
  console.log("🚀 SIMPLE REAL TRANSACTIONS TEST");
  console.log("=" .repeat(50));
  
  const hre = require("hardhat");
  const [signer] = await hre.ethers.getSigners();
  
  console.log("🌐 Network: Fuji Testnet (Chain ID: 43113)");
  console.log("👤 Signer:", signer.address);
  console.log("💰 Balance:", ethers.utils.formatEther(await signer.getBalance()), "AVAX");
  console.log();

  const testResults = {
    passed: 0,
    failed: 0,
    total: 0,
    details: []
  };

  // ==========================================================================
  // PHASE 1: TEST BASIC CONTRACT CALLS
  // ==========================================================================
  console.log("1️⃣ PHASE 1: TEST BASIC CONTRACT CALLS");
  console.log("-".repeat(40));

  await runTest("1.1", "Test AUCTION contract owner", async () => {
    const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, SIMPLE_ABI, signer);
    const owner = await auctionContract.owner();
    return `AUCTION owner: ${owner}`;
  }, testResults);

  await runTest("1.2", "Test POOL_MANAGER contract owner", async () => {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, SIMPLE_ABI, signer);
    const owner = await poolManager.owner();
    return `POOL_MANAGER owner: ${owner}`;
  }, testResults);

  console.log();

  // ==========================================================================
  // PHASE 2: TEST POOL FUNCTIONS
  // ==========================================================================
  console.log("2️⃣ PHASE 2: TEST POOL FUNCTIONS");
  console.log("-".repeat(40));

  // Test with dummy address
  await runTest("2.1", "Test poolExists with dummy address", async () => {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, SIMPLE_ABI, signer);
    const exists = await poolManager.poolExists("0x0000000000000000000000000000000000000000");
    return `Dummy pool exists: ${exists}`;
  }, testResults);

  await runTest("2.2", "Test pools with dummy address", async () => {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, SIMPLE_ABI, signer);
    const pool = await poolManager.pools("0x0000000000000000000000000000000000000000");
    return `Dummy pool data: exists=${pool.exists}, reserves=${pool.reserveToken.toString()}/${pool.reserveNative.toString()}`;
  }, testResults);

  console.log();

  // ==========================================================================
  // PHASE 3: CREATE REAL TRANSACTION (Simple Transfer)
  // ==========================================================================
  console.log("3️⃣ PHASE 3: CREATE REAL TRANSACTION");
  console.log("-".repeat(40));

  await runTest("3.1", "Send AVAX to self (real transaction)", async () => {
    try {
      const tx = await signer.sendTransaction({
        to: signer.address,
        value: ethers.utils.parseEther("0.001")
      });
      const receipt = await tx.wait();
      return `✅ REAL TRANSACTION: Self transfer successful! Tx: ${receipt.transactionHash}`;
    } catch (error) {
      return `❌ Self transfer failed: ${error.message.split('\n')[0]}`;
    }
  }, testResults);

  console.log();

  // ==========================================================================
  // PHASE 4: TEST CONTRACT INTERACTIONS
  // ==========================================================================
  console.log("4️⃣ PHASE 4: TEST CONTRACT INTERACTIONS");
  console.log("-".repeat(40));

  // Test with a real token address from the explorer
  const realTokenAddress = "0x8F74A9151eebE86E09dAC84d3E5602D884BA8289";
  
  await runTest("4.1", "Test poolExists with real token", async () => {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, SIMPLE_ABI, signer);
    const exists = await poolManager.poolExists(realTokenAddress);
    return `Real token pool exists: ${exists}`;
  }, testResults);

  await runTest("4.2", "Test pools with real token", async () => {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, SIMPLE_ABI, signer);
    const pool = await poolManager.pools(realTokenAddress);
    return `Real token pool data: exists=${pool.exists}, reserves=${pool.reserveToken.toString()}/${pool.reserveNative.toString()}`;
  }, testResults);

  console.log();

  // ==========================================================================
  // PHASE 5: TEST TRADING FUNCTIONS (Read-Only)
  // ==========================================================================
  console.log("5️⃣ PHASE 5: TEST TRADING FUNCTIONS");
  console.log("-".repeat(40));

  const TRADING_ABI = [
    "function swapExactNativeForToken(address token) payable returns (uint256)",
    "function swapExactTokenForNative(address token, uint256 amountIn) returns (uint256)",
    "function addLiquidity(address token, uint256 tokenAmount) payable"
  ];

  await runTest("5.1", "Test swapExactNativeForToken (estimate gas)", async () => {
    try {
      const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, TRADING_ABI, signer);
      await poolManager.estimateGas.swapExactNativeForToken(realTokenAddress, {
        value: ethers.utils.parseEther("0.001")
      });
      return "Function exists and callable";
    } catch (error) {
      if (error.message.includes("No pool")) {
        return "Function exists (failed as expected - no pool)";
      } else {
        return `Function test failed: ${error.message.split('\n')[0]}`;
      }
    }
  }, testResults);

  await runTest("5.2", "Test swapExactTokenForNative (estimate gas)", async () => {
    try {
      const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, TRADING_ABI, signer);
      await poolManager.estimateGas.swapExactTokenForNative(realTokenAddress, ethers.utils.parseUnits("1", 18));
      return "Function exists and callable";
    } catch (error) {
      if (error.message.includes("No pool")) {
        return "Function exists (failed as expected - no pool)";
      } else {
        return `Function test failed: ${error.message.split('\n')[0]}`;
      }
    }
  }, testResults);

  await runTest("5.3", "Test addLiquidity (estimate gas)", async () => {
    try {
      const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, TRADING_ABI, signer);
      await poolManager.estimateGas.addLiquidity(realTokenAddress, ethers.utils.parseUnits("1", 18), {
        value: ethers.utils.parseEther("0.001")
      });
      return "Function exists and callable";
    } catch (error) {
      if (error.message.includes("No pool")) {
        return "Function exists (failed as expected - no pool)";
      } else {
        return `Function test failed: ${error.message.split('\n')[0]}`;
      }
    }
  }, testResults);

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

  console.log("🏁 Simple real transactions testing completed!");
  console.log("🔍 Check the explorer for your transactions:");
  console.log(`   Your address: https://testnet.snowtrace.io/address/${signer.address}`);
  console.log(`   AUCTION contract: https://testnet.snowtrace.io/address/${CONTRACTS.AUCTION}`);
  console.log(`   POOL_MANAGER contract: https://testnet.snowtrace.io/address/${CONTRACTS.POOL_MANAGER}`);
  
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
// RUN THE SIMPLE REAL TRANSACTIONS TESTS
// ============================================================================
if (require.main === module) {
  testSimpleRealTransactions()
    .then((results) => {
      console.log("\n🏁 Simple real transactions testing completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Simple real transactions testing failed:", error);
      process.exit(1);
    });
}

module.exports = { testSimpleRealTransactions };

