
 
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
// TEST SCRIPT (Run with: node frontend-integration.js)
// ============================================================================
async function test() {
  console.log("\n🧪 Testing Frontend Integration Module\n");
 
  const hre = require("hardhat");
  const [signer] = await hre.ethers.getSigners();
  const integration = new EntangleIntegration(signer);
 
  const creatorAddress = signer.address;
  console.log("Testing with address:", creatorAddress, "\n");
 
  // Test 1: Get creator token info
  console.log("1️⃣ Get Creator Token Info");
  const tokenInfo = await integration.getCreatorTokenInfo(creatorAddress);
  console.log(JSON.stringify(tokenInfo, null, 2));
  console.log();
 
  if (tokenInfo.hasToken) {
    // Test 2: Get complete info including pool
    console.log("2️⃣ Get Complete Creator Info (with Pool)");
    const completeInfo = await integration.getCompleteCreatorInfo(creatorAddress);
    console.log(JSON.stringify(completeInfo, null, 2));
    console.log();
 
    // Test 3: Get pool info
    console.log("3️⃣ Get Pool Info");
    const poolInfo = await integration.getPoolInfo(tokenInfo.tokenAddress);
    console.log(JSON.stringify(poolInfo, null, 2));
    console.log();
 
    if (poolInfo.exists) {
      // Test 4: Quote swap
      console.log("4️⃣ Quote: 0.01 AVAX → Tokens");
      const quote = await integration.quoteNativeToToken(tokenInfo.tokenAddress, "0.01");
      console.log("You will receive:", quote, "tokens");
      console.log();
 
      // Test 5: Get user balance
      console.log("5️⃣ Get User Token Balance");
      const balance = await integration.getUserTokenBalance(tokenInfo.tokenAddress, creatorAddress);
      console.log("Balance:", balance, "tokens");
      console.log();
 
      // Test 6: Small buy test
      console.log("6️⃣ Buy Tokens (0.005 AVAX)");
      try {
        const buyResult = await integration.buyTokens(tokenInfo.tokenAddress, "0.005");
        console.log("✅ Buy successful!");
        console.log("Tx:", buyResult.receipt.transactionHash);
        console.log();
      } catch (e) {
        console.log("Buy test:", e.message.split('\n')[0]);
        console.log();
      }
    }
  }
 
  console.log("✅ All tests completed!\n");
}
 
// Run tests if executed directly
if (require.main === module) {
  test().then(() => process.exit(0)).catch(e => {
    console.error("❌", e);
    process.exit(1);
  });
}
 
// Export for use in other scripts or frontend
module.exports = { EntangleIntegration, CONTRACTS, ABIS };