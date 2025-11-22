# Frontend Integration Guide

## 📦 Contract Addresses (Store in your config)

After deployment, you'll have 3 contract addresses:

```javascript
// config.js or .env
export const CONTRACTS = {
  MEETING_AUCTION: "0x2222...",      // Main contract (users interact with this mostly)
  TOKEN_FACTORY: "0x1111...",        // Background (rarely used directly)
  POOL_MANAGER: "0x3333..."          // For token trading
};
```

---

## 🎯 Frontend Use Cases

### **Use Case 1: Creator Mints Tokens (Before First Auction)**

**What:** Creator creates their own ERC20 token

```javascript
// Creator mints 1 million tokens
const tokenName = "AliceToken";
const amount = ethers.utils.parseEther("1000000");

const tx = await meetingAuctionContract.mintCreatorTokens(tokenName, amount);
await tx.wait();

// ✅ Token is automatically created and stored
// ✅ You don't need to do anything else!
```

**What happens automatically:**
- CreatorTokenFactory deploys new ERC20 token
- Token address stored in MeetingAuction contract
- 1M tokens minted to MeetingAuction contract
- Creator is linked to this token forever

---

### **Use Case 2: Creator Creates Auction**

**What:** Creator hosts a meeting auction

```javascript
const tx = await meetingAuctionContract.createAuction(
  creatorAddress,          // host
  "@creatorTwitter",       // twitter ID
  100,                     // duration in blocks
  ethers.utils.parseEther("0.05"),  // reserve price
  "ipfsHash",             // metadata
  30,                      // meeting duration (minutes)
  "Creator Name",         // seller name
  "Coffee Chat",          // event name
  eventDate,              // timestamp
  startTime,              // timestamp
  endTime,                // timestamp
  "ipfs://profile"        // profile picture
);

const receipt = await tx.wait();
const event = receipt.events.find(e => e.event === "AuctionCreated");
const auctionId = event.args.auctionId;

console.log("Auction created:", auctionId);
```

---

### **Use Case 3: User Places Bid**

**What:** Fan bids on meeting auction

```javascript
const auctionId = 1;
const bidAmount = ethers.utils.parseEther("0.1");

const tx = await meetingAuctionContract.placeBid(auctionId, {
  value: bidAmount
});

await tx.wait();
console.log("Bid placed!");
```

---

### **Use Case 4: End Auction (Automatic Pool Creation)**

**What:** Anyone can end expired auction, pool created automatically

```javascript
const auctionId = 1;

const tx = await meetingAuctionContract.endAuction(auctionId);
await tx.wait();

console.log("Auction ended!");
// ✅ Winner receives NFT
// ✅ Creator receives payment
// ✅ Pool automatically created with platform fees!
```

**What happens automatically:**
- Winner gets NFT
- Creator gets 97.5% of winning bid
- If this is creator's first auction:
  - Pool created with all creator tokens (1M)
  - Pool initialized with 2.5% platform fee as liquidity
  - Pool is now tradeable!

---

### **Use Case 5: Get Creator's Token Address**

**What:** Find out what token a creator has

```javascript
// Method 1: By creator address
const creatorAddress = "0xCreator...";
const tokenAddress = await meetingAuctionContract.creatorTokenAddress(creatorAddress);

console.log("Creator's token:", tokenAddress);
// Returns: 0xAAA... or 0x0000... (if no token yet)

// Method 2: By token name
const tokenName = "AliceToken";
const tokenAddress2 = await meetingAuctionContract.tokenNameToAddress(tokenName);

console.log("Token address:", tokenAddress2);
```

---

### **Use Case 6: Check if Pool Exists**

**What:** See if a creator's token has a liquidity pool

```javascript
const tokenAddress = "0xAAA...";  // From previous step

const poolExists = await poolManagerContract.poolExists(tokenAddress);

if (poolExists) {
  // Get pool details
  const pool = await poolManagerContract.pools(tokenAddress);

  console.log("Pool exists!");
  console.log("Token Reserve:", ethers.utils.formatEther(pool.reserveToken));
  console.log("ETH Reserve:", ethers.utils.formatEther(pool.reserveNative));

  // Calculate price
  const pricePerToken = pool.reserveNative / pool.reserveToken;
  console.log("Price per token:", pricePerToken, "ETH");
} else {
  console.log("Pool doesn't exist yet. Will be created after first auction ends.");
}
```

---

### **Use Case 7: Buy Creator Tokens (Swap ETH for Tokens)**

**What:** User buys creator tokens from the pool

```javascript
const tokenAddress = "0xAAA...";  // Creator's token
const ethAmount = ethers.utils.parseEther("0.001");  // 0.001 ETH

// First, calculate how many tokens you'll get
const pool = await poolManagerContract.pools(tokenAddress);
const tokensOut = pool.reserveToken.mul(ethAmount).div(pool.reserveNative.add(ethAmount));

console.log("You will receive:", ethers.utils.formatEther(tokensOut), "tokens");

// Execute swap
const tx = await poolManagerContract.swapExactNativeForToken(tokenAddress, {
  value: ethAmount
});

await tx.wait();
console.log("✅ Tokens purchased!");
```

---

### **Use Case 8: Sell Creator Tokens (Swap Tokens for ETH)**

**What:** User sells creator tokens back to the pool

```javascript
const tokenAddress = "0xAAA...";  // Creator's token
const tokenAmount = ethers.utils.parseEther("10000");  // 10,000 tokens

// First, approve PoolManager to spend your tokens
const tokenContract = new ethers.Contract(
  tokenAddress,
  ["function approve(address spender, uint256 amount) public returns (bool)"],
  signer
);

let tx = await tokenContract.approve(CONTRACTS.POOL_MANAGER, tokenAmount);
await tx.wait();
console.log("✅ Tokens approved");

// Calculate how much ETH you'll receive
const pool = await poolManagerContract.pools(tokenAddress);
const ethOut = pool.reserveNative.mul(tokenAmount).div(pool.reserveToken.add(tokenAmount));

console.log("You will receive:", ethers.utils.formatEther(ethOut), "ETH");

// Execute swap
tx = await poolManagerContract.swapExactTokenForNative(tokenAddress, tokenAmount);
await tx.wait();
console.log("✅ Tokens sold! ETH received");
```

---

### **Use Case 9: Get User's NFTs**

**What:** See all meeting NFTs a user owns

```javascript
const userAddress = "0xUser...";

const [tokenIds, auctionIds] = await meetingAuctionContract.getUserNFTs(userAddress);

console.log("User has", tokenIds.length, "NFTs");

for (let i = 0; i < tokenIds.length; i++) {
  console.log("NFT #" + tokenIds[i] + " from Auction #" + auctionIds[i]);

  // Get NFT metadata
  const metadata = await meetingAuctionContract.nftMetadata(tokenIds[i]);
  console.log("  Host:", metadata.host);
  console.log("  Duration:", metadata.duration, "minutes");
  console.log("  IPFS:", metadata.metadataIPFS);
}
```

---

### **Use Case 10: Burn NFT to Access Meeting**

**What:** Winner burns NFT to prove meeting access

```javascript
const tokenId = 1;  // NFT token ID

const tx = await meetingAuctionContract.burnNFTForMeeting(tokenId);
const receipt = await tx.wait();

// Get auction ID from event
const event = receipt.events.find(e => e.event === "NFTBurned");
const auctionId = event.args.auctionId;

console.log("✅ NFT burned! Access granted for auction:", auctionId);
```

---

## 📊 Complete React Example

```javascript
import { ethers } from 'ethers';
import { useState, useEffect } from 'react';

const CONTRACTS = {
  MEETING_AUCTION: "0xA494022d1FE2cB0467630fE5F69661c4c9196dEB",
  POOL_MANAGER: "0x3333..."
};

// ABI snippets (get full ABI from artifacts)
const MEETING_AUCTION_ABI = [
  "function mintCreatorTokens(string memory tokenName, uint256 amount) external",
  "function createAuction(...) external returns (uint256)",
  "function placeBid(uint256 auctionId) external payable",
  "function endAuction(uint256 auctionId) external",
  "function creatorTokenAddress(address creator) external view returns (address)",
  "function getAuction(uint256 auctionId) external view returns (tuple)",
];

const POOL_MANAGER_ABI = [
  "function pools(address token) external view returns (tuple)",
  "function swapExactNativeForToken(address token) external payable returns (uint256)",
  "function swapExactTokenForNative(address token, uint256 amountIn) external returns (uint256)"
];

function CreatorTokenDashboard() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [auctionContract, setAuctionContract] = useState(null);
  const [poolContract, setPoolContract] = useState(null);

  useEffect(() => {
    const init = async () => {
      if (window.ethereum) {
        const p = new ethers.providers.Web3Provider(window.ethereum);
        const s = p.getSigner();

        setProvider(p);
        setSigner(s);

        setAuctionContract(
          new ethers.Contract(CONTRACTS.MEETING_AUCTION, MEETING_AUCTION_ABI, s)
        );

        setPoolContract(
          new ethers.Contract(CONTRACTS.POOL_MANAGER, POOL_MANAGER_ABI, s)
        );
      }
    };

    init();
  }, []);

  const mintTokens = async () => {
    try {
      const tx = await auctionContract.mintCreatorTokens(
        "MyToken",
        ethers.utils.parseEther("1000000")
      );
      await tx.wait();
      alert("✅ Tokens minted!");
    } catch (error) {
      alert("❌ Error: " + error.message);
    }
  };

  const buyTokens = async (tokenAddress) => {
    try {
      const tx = await poolContract.swapExactNativeForToken(tokenAddress, {
        value: ethers.utils.parseEther("0.001")
      });
      await tx.wait();
      alert("✅ Tokens purchased!");
    } catch (error) {
      alert("❌ Error: " + error.message);
    }
  };

  return (
    <div>
      <h1>Creator Token Dashboard</h1>
      <button onClick={mintTokens}>Mint My Tokens</button>
      <button onClick={() => buyTokens("0xAAA...")}>Buy Tokens</button>
    </div>
  );
}

export default CreatorTokenDashboard;
```

---

## 🎯 Summary: What You Need

### **Smart Contract Side (Backend):**
1. ✅ Deploy all 3 contracts
2. ✅ Link them using setter functions
3. ✅ Done! Everything else is automatic

### **Frontend Side:**
1. ✅ Store 3 contract addresses
2. ✅ Import contract ABIs
3. ✅ Call functions as shown above
4. ✅ **You NEVER manually handle token addresses or pool creation**
5. ✅ Everything is automatic via MeetingAuction!

### **Key Points:**
- 🔑 **Only interact with MeetingAuction for most operations**
- 🔑 **Token creation is automatic when creator mints**
- 🔑 **Pool creation is automatic when auction ends**
- 🔑 **Query contracts to get token addresses when needed**
- 🔑 **Use PoolManager only for trading operations**

The beauty of this system is that **everything is connected automatically**. You don't manually paste addresses or create pools - the contracts handle it all! 🚀
