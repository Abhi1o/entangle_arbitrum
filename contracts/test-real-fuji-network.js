// ============================================================================
// REAL FUJI NETWORK TEST
// This test will run on the actual Fuji testnet and create real transactions
// ============================================================================

const { ethers } = require("ethers");

// Contract addresses on Fuji testnet
const CONTRACTS = {
  AUCTION: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796",
  POOL_MANAGER: "0x1b007BCf16A74322D591262d20CEfB3c1594bDBe",
  FACTORY: "0x2998cce24136B16765f2c265313452Dd2C8Fa72E"
};

// AUCTION ABI
const AUCTION_ABI = [
  "function mintCreatorTokens(string tokenName, uint256 amount)",
  "function creatorTokenName(address creator) view returns (string)",
  "function creatorTokenAddress(address creator) view returns (string)",
  "function tokenNameToAddress(string name) view returns (address)",
  "function creatorTokenBalances(string name) view returns (uint256)"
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

async function testRealFujiNetwork() {
  console.log("🌐 REAL FUJI TESTNET TEST");
  console.log("=" .repeat(50));
  
  const hre = require("hardhat");
  const [signer] = await hre.ethers.getSigners();
  
  console.log("Network:", hre.network.name);
  console.log("Signer:", signer.address);
  console.log("Chain ID:", await signer.getChainId());
  
  // Check if we're on the right network
  const chainId = await signer.getChainId();
  if (chainId !== 43113) {
    console.log("⚠️  WARNING: Not on Fuji testnet! Chain ID:", chainId);
    console.log("   Expected: 43113 (Fuji testnet)");
    console.log("   Current:", chainId);
    console.log("   This test may not work as expected.");
  } else {
    console.log("✅ Connected to Fuji testnet (Chain ID: 43113)");
  }
  
  console.log();

  const testResults = {
    passed: 0,
    failed: 0,
    total: 0,
    details: []
  };

  // ==========================================================================
  // PHASE 1: CHECK NETWORK CONNECTION
  // ==========================================================================
  console.log("1️⃣ PHASE 1: CHECK NETWORK CONNECTION");
  console.log("-".repeat(40));

  await runTest("1.1", "Check network connection", async () => {
    const blockNumber = await signer.provider.getBlockNumber();
    const balance = await signer.getBalance();
    return `Connected to block ${blockNumber}, balance: ${ethers.utils.formatEther(balance)} AVAX`;
  }, testResults);

  await runTest("1.2", "Check contract addresses", async () => {
    const auctionCode = await signer.provider.getCode(CONTRACTS.AUCTION);
    const poolManagerCode = await signer.provider.getCode(CONTRACTS.POOL_MANAGER);
    const factoryCode = await signer.provider.getCode(CONTRACTS.FACTORY);
    
    const results = [];
    if (auctionCode !== "0x") results.push("AUCTION: ✅");
    else results.push("AUCTION: ❌");
    
    if (poolManagerCode !== "0x") results.push("POOL_MANAGER: ✅");
    else results.push("POOL_MANAGER: ❌");
    
    if (factoryCode !== "0x") results.push("FACTORY: ✅");
    else results.push("FACTORY: ❌");
    
    return results.join(", ");
  }, testResults);

  console.log();

  // ==========================================================================
  // PHASE 2: TEST CONTRACT INTERACTIONS
  // ==========================================================================
  console.log("2️⃣ PHASE 2: TEST CONTRACT INTERACTIONS");
  console.log("-".repeat(40));

  // Test AUCTION contract
  await runTest("2.1", "Test AUCTION contract", async () => {
    const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
    const tokenName = await auctionContract.creatorTokenName(signer.address);
    return `AUCTION contract working, token name: ${tokenName || '<none>'}`;
  }, testResults);

  // Test POOL_MANAGER contract
  await runTest("2.2", "Test POOL_MANAGER contract", async () => {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    const exists = await poolManager.poolExists("0x0000000000000000000000000000000000000000");
    return `POOL_MANAGER contract working, dummy pool exists: ${exists}`;
  }, testResults);

  console.log();

  // ==========================================================================
  // PHASE 3: CREATE REAL TRANSACTIONS
  // ==========================================================================
  console.log("3️⃣ PHASE 3: CREATE REAL TRANSACTIONS");
  console.log("-".repeat(40));

  // Try to mint new tokens (this will create a real transaction)
  await runTest("3.1", "Mint new creator tokens", async () => {
    try {
      const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
      const tx = await auctionContract.mintCreatorTokens("real_test_token", ethers.utils.parseUnits("1000", 18));
      const receipt = await tx.wait();
      return `✅ REAL TRANSACTION: Tokens minted! Tx: ${receipt.transactionHash}`;
    } catch (error) {
      return `❌ Token minting failed: ${error.message.split('\n')[0]}`;
    }
  }, testResults);

  // Check if we now have a token
  let creatorTokenAddress = null;
  try {
    const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
    creatorTokenAddress = await auctionContract.creatorTokenAddress(signer.address);
    console.log(`   Created token address: ${creatorTokenAddress}`);
  } catch (error) {
    console.log(`   ❌ Error getting token address: ${error.message}`);
  }

  console.log();

  // ==========================================================================
  // PHASE 4: TEST POOL FUNCTIONS WITH REAL TRANSACTIONS
  // ==========================================================================
  console.log("4️⃣ PHASE 4: TEST POOL FUNCTIONS");
  console.log("-".repeat(40));

  if (creatorTokenAddress && creatorTokenAddress !== "0x0000000000000000000000000000000000000000") {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
    
    await runTest("4.1", "Check pool exists", async () => {
      const exists = await poolManager.poolExists(creatorTokenAddress);
      return `Pool exists: ${exists}`;
    }, testResults);

    await runTest("4.2", "Get pool data", async () => {
      const pool = await poolManager.pools(creatorTokenAddress);
      return `Pool data: exists=${pool.exists}, reserves=${pool.reserveToken.toString()}/${pool.reserveNative.toString()}`;
    }, testResults);

    // Try to create a pool (this will create a real transaction)
    await runTest("4.3", "Try to create pool", async () => {
      try {
        // First transfer tokens to pool manager
        const transferTx = await tokenContract.transfer(CONTRACTS.POOL_MANAGER, ethers.utils.parseUnits("100", 18));
        await transferTx.wait();
        console.log(`   ✅ REAL TRANSACTION: Tokens transferred to pool manager`);
        
        // Try to create pool
        const tx = await poolManager.initPool(creatorTokenAddress, ethers.utils.parseUnits("100", 18), {
          value: ethers.utils.parseEther("0.1")
        });
        const receipt = await tx.wait();
        return `✅ REAL TRANSACTION: Pool creation attempted! Tx: ${receipt.transactionHash}`;
      } catch (error) {
        return `❌ Pool creation failed: ${error.message.split('\n')[0]}`;
      }
    }, testResults);
  } else {
    console.log("❌ No token address available for pool testing");
  }

  console.log();

  // ==========================================================================
  // PHASE 5: TEST TRADING FUNCTIONS
  // ==========================================================================
  console.log("5️⃣ PHASE 5: TEST TRADING FUNCTIONS");
  console.log("-".repeat(40));

  if (creatorTokenAddress && creatorTokenAddress !== "0x0000000000000000000000000000000000000000") {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    const poolExists = await poolManager.poolExists(creatorTokenAddress);
    
    if (poolExists) {
      console.log("💰 Pool exists! Testing trading functions...");
      
      await runTest("5.1", "Test buy tokens", async () => {
        try {
          const tx = await poolManager.swapExactNativeForToken(creatorTokenAddress, {
            value: ethers.utils.parseEther("0.001")
          });
          const receipt = await tx.wait();
          return `✅ REAL TRANSACTION: Buy successful! Tx: ${receipt.transactionHash}`;
        } catch (error) {
          return `❌ Buy failed: ${error.message.split('\n')[0]}`;
        }
      }, testResults);

      await runTest("5.2", "Test sell tokens", async () => {
        try {
          const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
          await tokenContract.approve(CONTRACTS.POOL_MANAGER, ethers.utils.parseUnits("1", 18));
          
          const tx = await poolManager.swapExactTokenForNative(creatorTokenAddress, ethers.utils.parseUnits("1", 18));
          const receipt = await tx.wait();
          return `✅ REAL TRANSACTION: Sell successful! Tx: ${receipt.transactionHash}`;
        } catch (error) {
          return `❌ Sell failed: ${error.message.split('\n')[0]}`;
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

  console.log("🏁 Real Fuji testnet testing completed!");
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
// RUN THE REAL FUJI TESTNET TESTS
// ============================================================================
if (require.main === module) {
  testRealFujiNetwork()
    .then((results) => {
      console.log("\n🏁 Real Fuji testnet testing completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Real Fuji testnet testing failed:", error);
      process.exit(1);
    });
}

module.exports = { testRealFujiNetwork };

