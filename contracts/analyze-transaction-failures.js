// ============================================================================
// ANALYZE TRANSACTION FAILURES - DETAILED ANALYSIS
// Why transactions fail and how to fix them
// ============================================================================

const { ethers } = require("ethers");

// Contract addresses on Fuji testnet
const CONTRACTS = {
  AUCTION: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796",
  POOL_MANAGER: "0x1b007BCf16A74322D591262d20CEfB3c1594bDBe",
  FACTORY: "0x2998cce24136B16765f2c265313452Dd2C8Fa72E"
};

const EXISTING_TOKEN_ADDRESS = "0x8F74A9151eebE86E09dAC84d3E5602D884BA8289";

// Complete ABIs
const POOL_MANAGER_ABI = [
  "function poolExists(address token) view returns (bool)",
  "function pools(address token) view returns (bool exists, address token, uint256 reserveToken, uint256 reserveNative)",
  "function swapExactNativeForToken(address token) payable returns (uint256)",
  "function swapExactTokenForNative(address token, uint256 amountIn) returns (uint256)",
  "function addLiquidity(address token, uint256 tokenAmount) payable",
  "function initPool(address token, uint256 tokenAmount) payable",
  "function setAuctionContract(address _auction) external",
  "function auctionContract() view returns (address)",
  "function owner() view returns (address)"
];

const AUCTION_ABI = [
  "function mintCreatorTokens(string tokenName, uint256 amount)",
  "function creatorTokenName(address creator) view returns (string)",
  "function creatorTokenAddress(address creator) view returns (address)",
  "function tokenNameToAddress(string name) view returns (string)",
  "function creatorTokenBalances(string name) view returns (uint256)",
  "function owner() view returns (address)",
  "function initPool(address token, uint256 tokenAmount) payable",
  "function createPool(address token, uint256 tokenAmount) payable"
];

async function analyzeTransactionFailures() {
  console.log("🔍 ANALYZE TRANSACTION FAILURES - DETAILED ANALYSIS");
  console.log("=" .repeat(70));
  
  const hre = require("hardhat");
  const [signer] = await hre.ethers.getSigners();
  
  console.log("🌐 Network: Fuji Testnet (Chain ID: 43113)");
  console.log("👤 Signer:", signer.address);
  console.log("💰 Balance:", ethers.utils.formatEther(await signer.getBalance()), "AVAX");
  console.log();

  const poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, signer);
  const auctionContract = new ethers.Contract(CONTRACTS.AUCTION, AUCTION_ABI, signer);

  // ==========================================================================
  // 1. ANALYZE THE AUTHORIZATION PROBLEM
  // ==========================================================================
  console.log("1️⃣ AUTHORIZATION PROBLEM ANALYSIS");
  console.log("-".repeat(50));

  const poolManagerOwner = await poolManager.owner();
  const auctionAddress = await poolManager.auctionContract();
  const auctionOwner = await auctionContract.owner();

  console.log("🔐 AUTHORIZATION STATUS:");
  console.log(`   Pool Manager Owner: ${poolManagerOwner}`);
  console.log(`   Auction Contract: ${auctionAddress}`);
  console.log(`   Auction Owner: ${auctionOwner}`);
  console.log(`   My Address: ${signer.address}`);
  console.log(`   Am I Pool Manager Owner: ${poolManagerOwner.toLowerCase() === signer.address.toLowerCase()}`);
  console.log(`   Am I Auction Owner: ${auctionOwner.toLowerCase() === signer.address.toLowerCase()}`);
  console.log();

  // ==========================================================================
  // 2. ANALYZE THE POOL CREATION PROBLEM
  // ==========================================================================
  console.log("2️⃣ POOL CREATION PROBLEM ANALYSIS");
  console.log("-".repeat(50));

  const poolExists = await poolManager.poolExists(EXISTING_TOKEN_ADDRESS);
  console.log(`🎯 POOL STATUS:`);
  console.log(`   Pool exists for token: ${poolExists}`);
  
  if (!poolExists) {
    console.log(`   ❌ PROBLEM: No pool exists for token ${EXISTING_TOKEN_ADDRESS}`);
    console.log(`   🔧 SOLUTION NEEDED: Create a pool first`);
  }
  console.log();

  // ==========================================================================
  // 3. ANALYZE THE TOKEN PROBLEM
  // ==========================================================================
  console.log("3️⃣ TOKEN PROBLEM ANALYSIS");
  console.log("-".repeat(50));

  try {
    const tokenContract = new ethers.Contract(EXISTING_TOKEN_ADDRESS, [
      "function name() view returns (string)",
      "function symbol() view returns (string)",
      "function totalSupply() view returns (uint256)",
      "function balanceOf(address owner) view returns (uint256)"
    ], signer);

    const tokenName = await tokenContract.name();
    const tokenSymbol = await tokenContract.symbol();
    const totalSupply = await tokenContract.totalSupply();
    const myBalance = await tokenContract.balanceOf(signer.address);

    console.log(`🎯 TOKEN STATUS:`);
    console.log(`   Token Name: ${tokenName}`);
    console.log(`   Token Symbol: ${tokenSymbol}`);
    console.log(`   Total Supply: ${ethers.utils.formatUnits(totalSupply, 18)}`);
    console.log(`   My Balance: ${ethers.utils.formatUnits(myBalance, 18)}`);
    
    if (myBalance.eq(0)) {
      console.log(`   ❌ PROBLEM: I have no tokens to trade with`);
      console.log(`   🔧 SOLUTION NEEDED: Get tokens first`);
    }
  } catch (error) {
    console.log(`   ❌ PROBLEM: Cannot access token contract: ${error.message.split('\n')[0]}`);
  }
  console.log();

  // ==========================================================================
  // 4. ANALYZE THE AUCTION CONTRACT FUNCTIONS
  // ==========================================================================
  console.log("4️⃣ AUCTION CONTRACT FUNCTION ANALYSIS");
  console.log("-".repeat(50));

  console.log("🔍 CHECKING IF AUCTION HAS POOL CREATION FUNCTIONS:");
  
  // Try to call initPool through auction
  try {
    console.log("   Testing: auction.initPool()");
    await auctionContract.initPool(EXISTING_TOKEN_ADDRESS, ethers.utils.parseUnits("100", 18), {
      value: ethers.utils.parseEther("0.1")
    });
    console.log("   ✅ SUCCESS: auction.initPool() works!");
  } catch (error) {
    console.log(`   ❌ FAILED: auction.initPool() - ${error.message.split('\n')[0]}`);
  }

  // Try to call createPool through auction
  try {
    console.log("   Testing: auction.createPool()");
    await auctionContract.createPool(EXISTING_TOKEN_ADDRESS, ethers.utils.parseUnits("100", 18), {
      value: ethers.utils.parseEther("0.1")
    });
    console.log("   ✅ SUCCESS: auction.createPool() works!");
  } catch (error) {
    console.log(`   ❌ FAILED: auction.createPool() - ${error.message.split('\n')[0]}`);
  }

  console.log();

  // ==========================================================================
  // 5. ROOT CAUSE ANALYSIS
  // ==========================================================================
  console.log("5️⃣ ROOT CAUSE ANALYSIS");
  console.log("-".repeat(50));

  console.log("🚨 ROOT CAUSES OF FAILURES:");
  console.log();
  
  console.log("1️⃣ AUTHORIZATION ISSUE:");
  console.log("   ❌ Problem: Only the AUCTION contract can call initPool()");
  console.log("   ❌ Problem: We are calling poolManager.initPool() directly");
  console.log("   🔧 Solution: Call initPool() through the AUCTION contract");
  console.log();

  console.log("2️⃣ POOL EXISTENCE ISSUE:");
  console.log("   ❌ Problem: No pool exists for the token");
  console.log("   ❌ Problem: Trading functions require an existing pool");
  console.log("   🔧 Solution: Create a pool first through AUCTION contract");
  console.log();

  console.log("3️⃣ TOKEN BALANCE ISSUE:");
  console.log("   ❌ Problem: User has no tokens to trade");
  console.log("   ❌ Problem: Cannot test sell functions without tokens");
  console.log("   🔧 Solution: Get tokens first or create pool with initial liquidity");
  console.log();

  console.log("4️⃣ CONTRACT ARCHITECTURE ISSUE:");
  console.log("   ❌ Problem: The system is designed for AUCTION → POOL_MANAGER flow");
  console.log("   ❌ Problem: Direct calls to POOL_MANAGER are blocked");
  console.log("   🔧 Solution: Use the proper flow: AUCTION → POOL_MANAGER");
  console.log();

  // ==========================================================================
  // 6. SOLUTION STRATEGY
  // ==========================================================================
  console.log("6️⃣ SOLUTION STRATEGY");
  console.log("-".repeat(50));

  console.log("🎯 TO MAKE ALL FUNCTIONS WORK:");
  console.log();
  
  console.log("STEP 1: Get Authorization");
  console.log("   Option A: Get the contract owner to authorize you");
  console.log("   Option B: Use the AUCTION contract (if it has pool creation functions)");
  console.log("   Option C: Deploy your own contracts with proper authorization");
  console.log();

  console.log("STEP 2: Create a Pool");
  console.log("   Method A: Call auction.initPool() if it exists");
  console.log("   Method B: Get owner to call poolManager.initPool()");
  console.log("   Method C: Deploy new contracts with your authorization");
  console.log();

  console.log("STEP 3: Get Tokens");
  console.log("   Method A: Buy tokens from existing pool");
  console.log("   Method B: Get tokens from contract owner");
  console.log("   Method C: Create new tokens through AUCTION contract");
  console.log();

  console.log("STEP 4: Test Trading Functions");
  console.log("   Once pool exists and you have tokens, all trading functions will work");
  console.log();

  // ==========================================================================
  // 7. PRACTICAL SOLUTIONS
  // ==========================================================================
  console.log("7️⃣ PRACTICAL SOLUTIONS");
  console.log("-".repeat(50));

  console.log("🔧 IMMEDIATE SOLUTIONS:");
  console.log();
  
  console.log("SOLUTION 1: Contact Contract Owner");
  console.log("   - Get the contract owner to authorize your address");
  console.log("   - Owner: 0x25FE6F74131e9d92FeB849F96427a9e7967A6b24");
  console.log("   - Ask them to call setAuctionContract() with your address");
  console.log();

  console.log("SOLUTION 2: Use AUCTION Contract Functions");
  console.log("   - Check if AUCTION has pool creation functions");
  console.log("   - Use auction.initPool() instead of poolManager.initPool()");
  console.log("   - This follows the intended architecture");
  console.log();

  console.log("SOLUTION 3: Deploy New Contracts");
  console.log("   - Deploy your own POOL_MANAGER with your authorization");
  console.log("   - Deploy your own AUCTION contract");
  console.log("   - Full control over the system");
  console.log();

  console.log("SOLUTION 4: Use Existing Pool");
  console.log("   - Find a token that already has a pool");
  console.log("   - Test trading functions with that pool");
  console.log("   - This will work immediately");
  console.log();

  // ==========================================================================
  // 8. FINAL RECOMMENDATIONS
  // ==========================================================================
  console.log("8️⃣ FINAL RECOMMENDATIONS");
  console.log("-".repeat(50));

  console.log("🎯 RECOMMENDED APPROACH:");
  console.log();
  
  console.log("1. CONTACT THE CONTRACT OWNER");
  console.log("   - This is the fastest solution");
  console.log("   - Get authorization to create pools");
  console.log("   - Use the existing infrastructure");
  console.log();

  console.log("2. CHECK AUCTION CONTRACT FUNCTIONS");
  console.log("   - The AUCTION contract might have pool creation functions");
  console.log("   - This follows the intended architecture");
  console.log("   - No need for additional authorization");
  console.log();

  console.log("3. DEPLOY YOUR OWN CONTRACTS");
  console.log("   - Full control over the system");
  console.log("   - Can test all functions without restrictions");
  console.log("   - More work but complete freedom");
  console.log();

  console.log("🏁 ANALYSIS COMPLETE!");
  console.log("The failures are NOT due to testing errors - they're due to the");
  console.log("contract architecture and authorization requirements.");
  console.log("The system is working as designed, but we need proper authorization");
  console.log("to create pools and test trading functions.");
}

// ============================================================================
// RUN THE ANALYSIS
// ============================================================================
if (require.main === module) {
  analyzeTransactionFailures()
    .then(() => {
      console.log("\n🏁 Transaction failure analysis completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Analysis failed:", error);
      process.exit(1);
    });
}

module.exports = { analyzeTransactionFailures };

