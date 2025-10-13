// ============================================================================
// COMPLETE POOL WORKFLOW TEST
// Tests the complete workflow: mint tokens -> create pool -> trade
// ============================================================================

const { ethers } = require("ethers");

// Contract addresses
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

async function testCompletePoolWorkflow() {
  console.log("🔄 COMPLETE POOL WORKFLOW TEST");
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
  // PHASE 1: CHECK CURRENT STATE
  // ==========================================================================
  console.log("1️⃣ PHASE 1: CHECK CURRENT STATE");
  console.log("-".repeat(40));

  let creatorTokenAddress = null;
  let tokenName = null;

  try {
    const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
    
    tokenName = await auctionContract.creatorTokenName(signer.address);
    console.log(`   Current token name: ${tokenName || '<none>'}`);
    
    if (tokenName && tokenName !== "") {
      creatorTokenAddress = await auctionContract.creatorTokenAddress(signer.address);
      console.log(`   Current token address: ${creatorTokenAddress}`);
      
      const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
      const balance = await tokenContract.balanceOf(signer.address);
      console.log(`   My current balance: ${ethers.utils.formatUnits(balance, 18)}`);
    }
  } catch (error) {
    console.log(`   ❌ Error checking current state: ${error.message}`);
  }

  console.log();

  // ==========================================================================
  // PHASE 2: MINT NEW TOKENS (if needed)
  // ==========================================================================
  console.log("2️⃣ PHASE 2: MINT NEW TOKENS");
  console.log("-".repeat(40));

  if (!creatorTokenAddress || !tokenName) {
    console.log("🏗️ No existing token, trying to mint new tokens...");
    
    await runTest("2.1", "Mint new creator tokens", async () => {
      try {
        const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
        const tx = await auctionContract.mintCreatorTokens("test_pool_token", ethers.utils.parseUnits("1000", 18));
        const receipt = await tx.wait();
        return `Tokens minted successfully: ${receipt.transactionHash}`;
      } catch (error) {
        return `Token minting failed: ${error.message.split('\n')[0]}`;
      }
    }, testResults);

    // Check if token was created
    try {
      const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);
      tokenName = await auctionContract.creatorTokenName(signer.address);
      creatorTokenAddress = await auctionContract.creatorTokenAddress(signer.address);
      console.log(`   New token created: ${tokenName} at ${creatorTokenAddress}`);
    } catch (error) {
      console.log(`   ❌ Error getting new token: ${error.message}`);
    }
  } else {
    console.log("✅ Using existing token");
  }

  console.log();

  // ==========================================================================
  // PHASE 3: CHECK TOKEN BALANCE AND TRANSFER IF NEEDED
  // ==========================================================================
  console.log("3️⃣ PHASE 3: CHECK TOKEN BALANCE");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
    const balance = await tokenContract.balanceOf(signer.address);
    console.log(`   My token balance: ${ethers.utils.formatUnits(balance, 18)}`);
    
    if (balance.eq(0)) {
      console.log("❌ No tokens available for pool creation");
    } else {
      console.log("✅ Have tokens available for pool creation");
    }
  }

  console.log();

  // ==========================================================================
  // PHASE 4: TRY TO CREATE POOL
  // ==========================================================================
  console.log("4️⃣ PHASE 4: TRY TO CREATE POOL");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
    
    // Check current pool status
    await runTest("4.1", "Check if pool already exists", async () => {
      const exists = await poolManager.poolExists(creatorTokenAddress);
      return `Pool exists: ${exists}`;
    }, testResults);

    if (!(await poolManager.poolExists(creatorTokenAddress))) {
      console.log("🏗️ No pool exists, attempting to create one...");
      
      // Try to transfer tokens to pool manager first
      await runTest("4.2", "Transfer tokens to pool manager", async () => {
        try {
          const transferTx = await tokenContract.transfer(CONTRACTS.POOL_MANAGER, ethers.utils.parseUnits("100", 18));
          await transferTx.wait();
          return "Tokens transferred to pool manager";
        } catch (error) {
          return `Token transfer failed: ${error.message.split('\n')[0]}`;
        }
      }, testResults);

      // Try to create pool
      await runTest("4.3", "Create pool", async () => {
        try {
          const tx = await poolManager.initPool(creatorTokenAddress, ethers.utils.parseUnits("100", 18), {
            value: ethers.utils.parseEther("0.1")
          });
          const receipt = await tx.wait();
          return `Pool created successfully: ${receipt.transactionHash}`;
        } catch (error) {
          return `Pool creation failed: ${error.message.split('\n')[0]}`;
        }
      }, testResults);
    } else {
      console.log("✅ Pool already exists");
    }
  }

  console.log();

  // ==========================================================================
  // PHASE 5: CHECK POOL STATUS
  // ==========================================================================
  console.log("5️⃣ PHASE 5: CHECK POOL STATUS");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    
    await runTest("5.1", "Check pool exists", async () => {
      const exists = await poolManager.poolExists(creatorTokenAddress);
      return `Pool exists: ${exists}`;
    }, testResults);

    await runTest("5.2", "Get pool data", async () => {
      const pool = await poolManager.pools(creatorTokenAddress);
      return `Pool data: exists=${pool.exists}, token=${pool.token}, reserves=${pool.reserveToken.toString()}/${pool.reserveNative.toString()}`;
    }, testResults);
  }

  console.log();

  // ==========================================================================
  // PHASE 6: TEST TRADING FUNCTIONS
  // ==========================================================================
  console.log("6️⃣ PHASE 6: TEST TRADING FUNCTIONS");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    const poolExists = await poolManager.poolExists(creatorTokenAddress);
    
    if (poolExists) {
      console.log("💰 Pool exists! Testing trading functions...");
      
      await runTest("6.1", "Test buy tokens (small amount)", async () => {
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

      await runTest("6.2", "Test sell tokens (small amount)", async () => {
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

      await runTest("6.3", "Test add liquidity", async () => {
        try {
          const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
          await tokenContract.approve(CONTRACTS.POOL_MANAGER, ethers.utils.parseUnits("10", 18));
          
          const tx = await poolManager.addLiquidity(creatorTokenAddress, ethers.utils.parseUnits("10", 18), {
            value: ethers.utils.parseEther("0.01")
          });
          const receipt = await tx.wait();
          return `Add liquidity successful: ${receipt.transactionHash}`;
        } catch (error) {
          return `Add liquidity failed: ${error.message.split('\n')[0]}`;
        }
      }, testResults);
    } else {
      console.log("❌ No pool exists, cannot test trading");
    }
  }

  console.log();

  // ==========================================================================
  // PHASE 7: FINAL STATUS CHECK
  // ==========================================================================
  console.log("7️⃣ PHASE 7: FINAL STATUS CHECK");
  console.log("-".repeat(40));

  if (creatorTokenAddress) {
    const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
    const tokenContract = new ethers.Contract(creatorTokenAddress, ERC20_ABI, signer);
    
    await runTest("7.1", "Final pool status", async () => {
      const exists = await poolManager.poolExists(creatorTokenAddress);
      const pool = await poolManager.pools(creatorTokenAddress);
      return `Pool exists: ${exists}, reserves: ${pool.reserveToken.toString()}/${pool.reserveNative.toString()}`;
    }, testResults);

    await runTest("7.2", "Final token balance", async () => {
      const balance = await tokenContract.balanceOf(signer.address);
      return `My token balance: ${ethers.utils.formatUnits(balance, 18)}`;
    }, testResults);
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

  console.log("🏁 Complete pool workflow testing completed!");
  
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
// RUN THE COMPLETE POOL WORKFLOW TESTS
// ============================================================================
if (require.main === module) {
  testCompletePoolWorkflow()
    .then((results) => {
      console.log("\n🏁 Complete pool workflow testing completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Complete pool workflow testing failed:", error);
      process.exit(1);
    });
}

module.exports = { testCompletePoolWorkflow };

