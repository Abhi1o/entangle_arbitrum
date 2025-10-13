// ============================================================================
// COMPREHENSIVE INTEGRATION VALIDATION TEST
// Tests all functions against actual deployed contracts
// ============================================================================

const { ethers } = require("ethers");

// ============================================================================
// DEPLOYED CONTRACTS (Fuji Testnet)
// ============================================================================
const CONTRACTS = {
  AUCTION: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796",
  POOL_MANAGER: "0x1b007BCf16A74322D591262d20CEfB3c1594bDBe",
  FACTORY: "0x2998cce24136B16765f2c265313452Dd2C8Fa72E"
};

// ============================================================================
// ABIs (Minimal - only what frontend needs)
// ============================================================================
const ABIS = {
  AUCTION: [
    "function mintCreatorTokens(string tokenName, uint256 amount)",
    "function creatorTokenName(address creator) view returns (string)",
    "function creatorTokenAddress(address creator) view returns (address)",
    "function tokenNameToAddress(string name) view returns (address)",
    "function creatorTokenBalances(string name) view returns (uint256)"
  ],
  POOL_MANAGER: [
    "function poolExists(address token) view returns (bool)",
    "function pools(address token) view returns (bool exists, address token, uint256 reserveToken, uint256 reserveNative)",
    "function swapExactNativeForToken(address token) payable returns (uint256)",
    "function swapExactTokenForNative(address token, uint256 amountIn) returns (uint256)",
    "function addLiquidity(address token, uint256 tokenAmount) payable"
  ],
  ERC20: [
    "function balanceOf(address owner) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function totalSupply() view returns (uint256)",
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)"
  ]
};

// ============================================================================
// MAIN INTEGRATION CLASS
// ============================================================================
class EntangleIntegration {
  constructor(providerOrSigner) {
    this.provider = providerOrSigner.provider || providerOrSigner;
    this.signer = providerOrSigner.getSigner ? providerOrSigner.getSigner() : providerOrSigner;
    
    this.auction = new ethers.Contract(CONTRACTS.AUCTION, ABIS.AUCTION, this.signer);
    this.poolManager = new ethers.Contract(CONTRACTS.POOL_MANAGER, ABIS.POOL_MANAGER, this.signer);
  }

  // ==========================================================================
  // CREATOR TOKEN FUNCTIONS
  // ==========================================================================

  /**
   * Mint creator tokens (first time or add more)
   * @param {string} tokenName - Token name (e.g., "pratik")
   * @param {string} amount - Amount in human readable format (e.g., "100000")
   * @returns {Promise<object>} Transaction receipt
   */
  async mintCreatorTokens(tokenName, amount) {
    const amountWei = ethers.utils.parseUnits(amount, 18);
    const tx = await this.auction.mintCreatorTokens(tokenName, amountWei);
    return await tx.wait();
  }

  /**
   * Get creator's complete token info
   * @param {string} creatorAddress - Creator's wallet address
   * @returns {Promise<object>} Token information
   */
  async getCreatorTokenInfo(creatorAddress) {
    const tokenName = await this.auction.creatorTokenName(creatorAddress);
    
    if (!tokenName || tokenName === "") {
      return { hasToken: false };
    }

    const tokenAddress = await this.auction.creatorTokenAddress(creatorAddress);
    const tokensInContract = await this.auction.creatorTokenBalances(tokenName);

    // Get ERC20 info
    const token = new ethers.Contract(tokenAddress, ABIS.ERC20, this.provider);
    const totalSupply = await token.totalSupply();
    const name = await token.name();
    const symbol = await token.symbol();

    return {
      hasToken: true,
      tokenName,
      tokenAddress,
      name,
      symbol,
      totalSupply: ethers.utils.formatUnits(totalSupply, 18),
      tokensInContract: ethers.utils.formatUnits(tokensInContract, 18)
    };
  }

  // ==========================================================================
  // POOL FUNCTIONS
  // ==========================================================================

  /**
   * Get pool information for a token
   * @param {string} tokenAddress - Token address
   * @returns {Promise<object>} Pool data
   */
  async getPoolInfo(tokenAddress) {
    const exists = await this.poolManager.poolExists(tokenAddress);
    
    if (!exists) {
      return { exists: false };
    }

    const pool = await this.poolManager.pools(tokenAddress);
    const tokenReserve = ethers.utils.formatUnits(pool.reserveToken, 18);
    const nativeReserve = ethers.utils.formatEther(pool.reserveNative);
    const price = parseFloat(nativeReserve) / parseFloat(tokenReserve);

    return {
      exists: true,
      tokenAddress: pool.token,
      tokenReserve,
      nativeReserve,
      price,
      priceFormatted: price.toFixed(10)
    };
  }

  /**
   * Get complete creator info including pool
   * @param {string} creatorAddress - Creator's wallet address
   * @returns {Promise<object>} Complete info
   */
  async getCompleteCreatorInfo(creatorAddress) {
    const tokenInfo = await this.getCreatorTokenInfo(creatorAddress);
    
    if (!tokenInfo.hasToken) {
      return { hasToken: false, hasPool: false };
    }

    const poolInfo = await this.getPoolInfo(tokenInfo.tokenAddress);

    return {
      ...tokenInfo,
      hasPool: poolInfo.exists,
      pool: poolInfo
    };
  }

  // ==========================================================================
  // SWAP FUNCTIONS
  // ==========================================================================

  /**
   * Buy tokens with native currency (AVAX)
   * @param {string} tokenAddress - Token to buy
   * @param {string} nativeAmount - AVAX amount (e.g., "0.1")
   * @returns {Promise<object>} Transaction receipt with tokens received
   */
  async buyTokens(tokenAddress, nativeAmount) {
    const value = ethers.utils.parseEther(nativeAmount);
    const tx = await this.poolManager.swapExactNativeForToken(tokenAddress, { value });
    const receipt = await tx.wait();
    
    // Get tokens received from event or calculate
    const token = new ethers.Contract(tokenAddress, ABIS.ERC20, this.provider);
    const balance = await token.balanceOf(await this.signer.getAddress());
    
    return {
      receipt,
      tokensReceived: ethers.utils.formatUnits(balance, 18)
    };
  }

  /**
   * Sell tokens for native currency
   * @param {string} tokenAddress - Token to sell
   * @param {string} tokenAmount - Token amount (e.g., "100")
   * @returns {Promise<object>} Transaction receipt
   */
  async sellTokens(tokenAddress, tokenAmount) {
    const amount = ethers.utils.parseUnits(tokenAmount, 18);
    const token = new ethers.Contract(tokenAddress, ABIS.ERC20, this.signer);
    
    // Check allowance
    const userAddress = await this.signer.getAddress();
    const allowance = await token.allowance(userAddress, CONTRACTS.POOL_MANAGER);
    
    // Approve if needed
    if (allowance.lt(amount)) {
      const approveTx = await token.approve(CONTRACTS.POOL_MANAGER, ethers.constants.MaxUint256);
      await approveTx.wait();
    }

    const tx = await this.poolManager.swapExactTokenForNative(tokenAddress, amount);
    return await tx.wait();
  }

  /**
   * Get user's token balance
   * @param {string} tokenAddress - Token address
   * @param {string} userAddress - User's wallet address
   * @returns {Promise<string>} Balance in human readable format
   */
  async getUserTokenBalance(tokenAddress, userAddress) {
    const token = new ethers.Contract(tokenAddress, ABIS.ERC20, this.provider);
    const balance = await token.balanceOf(userAddress);
    return ethers.utils.formatUnits(balance, 18);
  }

  /**
   * Calculate tokens out for native in (quote)
   * @param {string} tokenAddress - Token address
   * @param {string} nativeIn - AVAX amount
   * @returns {Promise<string>} Tokens out
   */
  async quoteNativeToToken(tokenAddress, nativeIn) {
    const pool = await this.poolManager.pools(tokenAddress);
    const nativeInWei = ethers.utils.parseEther(nativeIn);
    
    // Formula: out = (reserveToken * dx) / (reserveNative + dx)
    const tokensOut = pool.reserveToken.mul(nativeInWei).div(pool.reserveNative.add(nativeInWei));
    return ethers.utils.formatUnits(tokensOut, 18);
  }

  /**
   * Calculate native out for tokens in (quote)
   * @param {string} tokenAddress - Token address
   * @param {string} tokenIn - Token amount
   * @returns {Promise<string>} Native out
   */
  async quoteTokenToNative(tokenAddress, tokenIn) {
    const pool = await this.poolManager.pools(tokenAddress);
    const tokenInWei = ethers.utils.parseUnits(tokenIn, 18);
    
    // Formula: out = (reserveNative * dx) / (reserveToken + dx)
    const nativeOut = pool.reserveNative.mul(tokenInWei).div(pool.reserveToken.add(tokenInWei));
    return ethers.utils.formatEther(nativeOut);
  }
}

// ============================================================================
// COMPREHENSIVE VALIDATION TEST
// ============================================================================
async function validateIntegration() {
  console.log("🔍 COMPREHENSIVE INTEGRATION VALIDATION");
  console.log("=" .repeat(60));
  
  const hre = require("hardhat");
  const [signer] = await hre.ethers.getSigners();
  const integration = new EntangleIntegration(signer);
  
  const creatorAddress = signer.address;
  console.log("Testing with address:", creatorAddress);
  console.log("Network:", hre.network.name);
  console.log();

  const results = {
    contractConnections: {},
    functionTests: {},
    errors: []
  };

  // ==========================================================================
  // 1. CONTRACT CONNECTION TESTS
  // ==========================================================================
  console.log("1️⃣ TESTING CONTRACT CONNECTIONS");
  console.log("-".repeat(40));

  // Test AUCTION contract connection
  try {
    console.log("🔗 Testing AUCTION contract connection...");
    const auctionCode = await integration.provider.getCode(CONTRACTS.AUCTION);
    if (auctionCode === "0x") {
      throw new Error("No contract deployed at AUCTION address");
    }
    console.log("✅ AUCTION contract found at:", CONTRACTS.AUCTION);
    results.contractConnections.AUCTION = true;
  } catch (error) {
    console.log("❌ AUCTION contract connection failed:", error.message);
    results.contractConnections.AUCTION = false;
    results.errors.push(`AUCTION contract: ${error.message}`);
  }

  // Test POOL_MANAGER contract connection
  try {
    console.log("🔗 Testing POOL_MANAGER contract connection...");
    const poolCode = await integration.provider.getCode(CONTRACTS.POOL_MANAGER);
    if (poolCode === "0x") {
      throw new Error("No contract deployed at POOL_MANAGER address");
    }
    console.log("✅ POOL_MANAGER contract found at:", CONTRACTS.POOL_MANAGER);
    results.contractConnections.POOL_MANAGER = true;
  } catch (error) {
    console.log("❌ POOL_MANAGER contract connection failed:", error.message);
    results.contractConnections.POOL_MANAGER = false;
    results.errors.push(`POOL_MANAGER contract: ${error.message}`);
  }

  // Test FACTORY contract connection
  try {
    console.log("🔗 Testing FACTORY contract connection...");
    const factoryCode = await integration.provider.getCode(CONTRACTS.FACTORY);
    if (factoryCode === "0x") {
      throw new Error("No contract deployed at FACTORY address");
    }
    console.log("✅ FACTORY contract found at:", CONTRACTS.FACTORY);
    results.contractConnections.FACTORY = true;
  } catch (error) {
    console.log("❌ FACTORY contract connection failed:", error.message);
    results.contractConnections.FACTORY = false;
    results.errors.push(`FACTORY contract: ${error.message}`);
  }

  console.log();

  // ==========================================================================
  // 2. AUCTION CONTRACT FUNCTION TESTS
  // ==========================================================================
  console.log("2️⃣ TESTING AUCTION CONTRACT FUNCTIONS");
  console.log("-".repeat(40));

  // Test mintCreatorTokens function
  try {
    console.log("🧪 Testing mintCreatorTokens function...");
    // This will fail if function doesn't exist
    const tx = await integration.auction.mintCreatorTokens("test_token", ethers.utils.parseUnits("1000", 18));
    console.log("✅ mintCreatorTokens function exists and callable");
    results.functionTests.mintCreatorTokens = true;
  } catch (error) {
    console.log("❌ mintCreatorTokens function failed:", error.message);
    results.functionTests.mintCreatorTokens = false;
    results.errors.push(`mintCreatorTokens: ${error.message}`);
  }

  // Test creatorTokenName function
  try {
    console.log("🧪 Testing creatorTokenName function...");
    const tokenName = await integration.auction.creatorTokenName(creatorAddress);
    console.log("✅ creatorTokenName function exists, returned:", tokenName || "<empty>");
    results.functionTests.creatorTokenName = true;
  } catch (error) {
    console.log("❌ creatorTokenName function failed:", error.message);
    results.functionTests.creatorTokenName = false;
    results.errors.push(`creatorTokenName: ${error.message}`);
  }

  // Test creatorTokenAddress function
  try {
    console.log("🧪 Testing creatorTokenAddress function...");
    const tokenAddress = await integration.auction.creatorTokenAddress(creatorAddress);
    console.log("✅ creatorTokenAddress function exists, returned:", tokenAddress || "<empty>");
    results.functionTests.creatorTokenAddress = true;
  } catch (error) {
    console.log("❌ creatorTokenAddress function failed:", error.message);
    results.functionTests.creatorTokenAddress = false;
    results.errors.push(`creatorTokenAddress: ${error.message}`);
  }

  // Test tokenNameToAddress function
  try {
    console.log("🧪 Testing tokenNameToAddress function...");
    const tokenAddress = await integration.auction.tokenNameToAddress("test");
    console.log("✅ tokenNameToAddress function exists, returned:", tokenAddress || "<empty>");
    results.functionTests.tokenNameToAddress = true;
  } catch (error) {
    console.log("❌ tokenNameToAddress function failed:", error.message);
    results.functionTests.tokenNameToAddress = false;
    results.errors.push(`tokenNameToAddress: ${error.message}`);
  }

  // Test creatorTokenBalances function
  try {
    console.log("🧪 Testing creatorTokenBalances function...");
    const balance = await integration.auction.creatorTokenBalances("test");
    console.log("✅ creatorTokenBalances function exists, returned:", balance.toString());
    results.functionTests.creatorTokenBalances = true;
  } catch (error) {
    console.log("❌ creatorTokenBalances function failed:", error.message);
    results.functionTests.creatorTokenBalances = false;
    results.errors.push(`creatorTokenBalances: ${error.message}`);
  }

  console.log();

  // ==========================================================================
  // 3. POOL_MANAGER CONTRACT FUNCTION TESTS
  // ==========================================================================
  console.log("3️⃣ TESTING POOL_MANAGER CONTRACT FUNCTIONS");
  console.log("-".repeat(40));

  // Test poolExists function
  try {
    console.log("🧪 Testing poolExists function...");
    const exists = await integration.poolManager.poolExists("0x0000000000000000000000000000000000000000");
    console.log("✅ poolExists function exists, returned:", exists);
    results.functionTests.poolExists = true;
  } catch (error) {
    console.log("❌ poolExists function failed:", error.message);
    results.functionTests.poolExists = false;
    results.errors.push(`poolExists: ${error.message}`);
  }

  // Test pools function
  try {
    console.log("🧪 Testing pools function...");
    const pool = await integration.poolManager.pools("0x0000000000000000000000000000000000000000");
    console.log("✅ pools function exists, returned:", pool);
    results.functionTests.pools = true;
  } catch (error) {
    console.log("❌ pools function failed:", error.message);
    results.functionTests.pools = false;
    results.errors.push(`pools: ${error.message}`);
  }

  // Test swapExactNativeForToken function (read-only test)
  try {
    console.log("🧪 Testing swapExactNativeForToken function...");
    // Just check if function exists by calling it with zero value (will fail but function exists)
    await integration.poolManager.swapExactNativeForToken("0x0000000000000000000000000000000000000000", { value: 0 });
    console.log("✅ swapExactNativeForToken function exists");
    results.functionTests.swapExactNativeForToken = true;
  } catch (error) {
    if (error.message.includes("No pool") || error.message.includes("Zero input")) {
      console.log("✅ swapExactNativeForToken function exists (failed as expected)");
      results.functionTests.swapExactNativeForToken = true;
    } else {
      console.log("❌ swapExactNativeForToken function failed:", error.message);
      results.functionTests.swapExactNativeForToken = false;
      results.errors.push(`swapExactNativeForToken: ${error.message}`);
    }
  }

  // Test swapExactTokenForNative function (read-only test)
  try {
    console.log("🧪 Testing swapExactTokenForNative function...");
    // Just check if function exists by calling it with zero amount (will fail but function exists)
    await integration.poolManager.swapExactTokenForNative("0x0000000000000000000000000000000000000000", 0);
    console.log("✅ swapExactTokenForNative function exists");
    results.functionTests.swapExactTokenForNative = true;
  } catch (error) {
    if (error.message.includes("No pool") || error.message.includes("Zero input")) {
      console.log("✅ swapExactTokenForNative function exists (failed as expected)");
      results.functionTests.swapExactTokenForNative = true;
    } else {
      console.log("❌ swapExactTokenForNative function failed:", error.message);
      results.functionTests.swapExactTokenForNative = false;
      results.errors.push(`swapExactTokenForNative: ${error.message}`);
  }
  }

  // Test addLiquidity function (read-only test)
  try {
    console.log("🧪 Testing addLiquidity function...");
    // Just check if function exists by calling it with zero amounts (will fail but function exists)
    await integration.poolManager.addLiquidity("0x0000000000000000000000000000000000000000", 0, { value: 0 });
    console.log("✅ addLiquidity function exists");
    results.functionTests.addLiquidity = true;
  } catch (error) {
    if (error.message.includes("No pool") || error.message.includes("Zero amounts")) {
      console.log("✅ addLiquidity function exists (failed as expected)");
      results.functionTests.addLiquidity = true;
    } else {
      console.log("❌ addLiquidity function failed:", error.message);
      results.functionTests.addLiquidity = false;
      results.errors.push(`addLiquidity: ${error.message}`);
    }
  }

  console.log();

  // ==========================================================================
  // 4. INTEGRATION FUNCTION TESTS
  // ==========================================================================
  console.log("4️⃣ TESTING INTEGRATION FUNCTIONS");
  console.log("-".repeat(40));

  // Test getCreatorTokenInfo
  try {
    console.log("🧪 Testing getCreatorTokenInfo...");
    const tokenInfo = await integration.getCreatorTokenInfo(creatorAddress);
    console.log("✅ getCreatorTokenInfo works, returned:", JSON.stringify(tokenInfo, null, 2));
    results.functionTests.getCreatorTokenInfo = true;
  } catch (error) {
    console.log("❌ getCreatorTokenInfo failed:", error.message);
    results.functionTests.getCreatorTokenInfo = false;
    results.errors.push(`getCreatorTokenInfo: ${error.message}`);
  }

  // Test getPoolInfo
  try {
    console.log("🧪 Testing getPoolInfo...");
    const poolInfo = await integration.getPoolInfo("0x0000000000000000000000000000000000000000");
    console.log("✅ getPoolInfo works, returned:", JSON.stringify(poolInfo, null, 2));
    results.functionTests.getPoolInfo = true;
  } catch (error) {
    console.log("❌ getPoolInfo failed:", error.message);
    results.functionTests.getPoolInfo = false;
    results.errors.push(`getPoolInfo: ${error.message}`);
  }

  // Test getCompleteCreatorInfo
  try {
    console.log("🧪 Testing getCompleteCreatorInfo...");
    const completeInfo = await integration.getCompleteCreatorInfo(creatorAddress);
    console.log("✅ getCompleteCreatorInfo works, returned:", JSON.stringify(completeInfo, null, 2));
    results.functionTests.getCompleteCreatorInfo = true;
  } catch (error) {
    console.log("❌ getCompleteCreatorInfo failed:", error.message);
    results.functionTests.getCompleteCreatorInfo = false;
    results.errors.push(`getCompleteCreatorInfo: ${error.message}`);
  }

  console.log();

  // ==========================================================================
  // 5. SUMMARY REPORT
  // ==========================================================================
  console.log("5️⃣ VALIDATION SUMMARY");
  console.log("=" .repeat(60));

  const totalTests = Object.keys(results.functionTests).length;
  const passedTests = Object.values(results.functionTests).filter(Boolean).length;
  const failedTests = totalTests - passedTests;

  console.log(`📊 Test Results: ${passedTests}/${totalTests} passed`);
  console.log(`✅ Passed: ${passedTests}`);
  console.log(`❌ Failed: ${failedTests}`);
  console.log();

  if (results.errors.length > 0) {
    console.log("🚨 ERRORS FOUND:");
    results.errors.forEach((error, index) => {
      console.log(`${index + 1}. ${error}`);
    });
    console.log();
  }

  // Contract connection summary
  console.log("🔗 CONTRACT CONNECTIONS:");
  Object.entries(results.contractConnections).forEach(([contract, connected]) => {
    console.log(`   ${connected ? '✅' : '❌'} ${contract}: ${connected ? 'Connected' : 'Failed'}`);
  });
  console.log();

  // Function test summary
  console.log("🧪 FUNCTION TESTS:");
  Object.entries(results.functionTests).forEach(([function, passed]) => {
    console.log(`   ${passed ? '✅' : '❌'} ${function}: ${passed ? 'Working' : 'Failed'}`);
  });
  console.log();

  if (failedTests === 0) {
    console.log("🎉 ALL TESTS PASSED! Integration is working correctly.");
  } else {
    console.log("⚠️  SOME TESTS FAILED! Check the errors above for details.");
  }

  return results;
}

// ============================================================================
// RUN VALIDATION
// ============================================================================
if (require.main === module) {
  validateIntegration()
    .then((results) => {
      console.log("\n🏁 Validation completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Validation failed:", error);
      process.exit(1);
    });
}

// Export for use in other scripts
module.exports = { EntangleIntegration, CONTRACTS, ABIS, validateIntegration };

