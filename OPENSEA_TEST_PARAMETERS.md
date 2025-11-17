# 🧪 OpenSea-Style NFT Marketplace - Test Parameters

## 📋 Quick Reference for Testing

Use these parameters to test the "Create ERC20 Listing" functionality on your NFT Marketplace.

---

## 🎯 TEST SCENARIO 1: Basic Listing (Recommended for First Test)

### Form Input Values:

```
NFT Contract:
0x6fD65aE833C9679cBC571581CE0f5Cd73D565796

Token ID:
1

Accepted ERC20 (Creator Token):
0x1234567890123456789012345678901234567890

ERC20 Decimals:
18

Price (in ERC20 units):
100

Fee (bps):
[LEAVE EMPTY OR IGNORE - Not used]

Fee recipient:
[LEAVE EMPTY OR IGNORE - Not used]
```

### Calculated Backend Values:

```javascript
// What gets sent to smart contract:
{
  tokenId: "1",
  price: "100000000000000000000", // 100 * 10^18 (converted from user input)
  creatorToken: "0x1234567890123456789012345678901234567890",
  expiresAt: 1731801600 // Unix timestamp (calculate: current time + 24 hours)
}
```

---

## 🎯 TEST SCENARIO 2: Real Auction Data (If you have a completed auction)

### Prerequisites:
1. You need a completed auction
2. You must own the NFT (be the winner)
3. Trading window must still be active (within 24 hours of auction end)

### Step 1: Get Your Auction Data

Run this in your browser console on the event page:

```javascript
// Get auction data
const auctionId = 1; // Replace with your auction ID
const auction = await contractService.getAuction(auctionId);

console.log("Auction Data:", {
  tokenId: auction.tokenId,
  creatorToken: auction.creatorToken,
  endTime: auction.endTime,
  meetingStartTime: auction.meetingStartTime,
  winner: auction.winner
});
```

### Step 2: Calculate Expiration

```javascript
// Calculate expiration timestamp
const auctionEndTime = auction.endTime; // Unix timestamp
const meetingStartTime = auction.meetingStartTime; // Unix timestamp
const twentyFourHoursInSeconds = 24 * 60 * 60;

const expiresAt = Math.min(
  auctionEndTime + twentyFourHoursInSeconds,
  meetingStartTime
);

console.log("Listing will expire at:", new Date(expiresAt * 1000));
console.log("Expiration timestamp:", expiresAt);
```

### Step 3: Fill Form

```
NFT Contract:
0x6fD65aE833C9679cBC571581CE0f5Cd73D565796

Token ID:
[Use auction.tokenId from Step 1]

Accepted ERC20:
[Use auction.creatorToken from Step 1]

ERC20 Decimals:
18

Price (in ERC20 units):
[Your desired price, e.g., 100]
```

---

## 🎯 TEST SCENARIO 3: Different Price Points

### Test Case A: Small Price
```
Token ID: 1
Price: 0.1
Decimals: 18
Result: 100000000000000000 wei (0.1 * 10^18)
```

### Test Case B: Medium Price
```
Token ID: 1
Price: 50
Decimals: 18
Result: 50000000000000000000 wei (50 * 10^18)
```

### Test Case C: Large Price
```
Token ID: 1
Price: 1000
Decimals: 18
Result: 1000000000000000000000 wei (1000 * 10^18)
```

### Test Case D: Fractional Price
```
Token ID: 1
Price: 0.5
Decimals: 18
Result: 500000000000000000 wei (0.5 * 10^18)
```

---

## 🔧 COMPLETE TEST PARAMETERS TABLE

| Parameter | Test Value | Type | Notes |
|-----------|------------|------|-------|
| **NFT Contract** | `0x6fD65aE833C9679cBC571581CE0f5Cd73D565796` | address | Your MeetingAuction contract |
| **Token ID** | `1` | uint256 | Must own this NFT |
| **Accepted ERC20** | `0x1234567890123456789012345678901234567890` | address | Replace with real creator token |
| **ERC20 Decimals** | `18` | uint8 | Standard for most tokens |
| **Price** | `100` | string | Human-readable (will be converted) |
| **expiresAt** | `1731801600` | uint256 | Calculate: now + 24h |

---

## 📝 HOW TO GET REAL VALUES

### 1. Get NFT Contract Address
```bash
# From your .env.local
echo $NEXT_PUBLIC_BETA_CONTRACT_ADDRESS
# Result: 0x6fD65aE833C9679cBC571581CE0f5Cd73D565796
```

### 2. Get Your Token IDs
```javascript
// In browser console
const userAddress = "YOUR_WALLET_ADDRESS";
const nftContract = "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796";

// Get your NFTs (pseudo-code - implement based on your contract)
const balance = await nftContract.balanceOf(userAddress);
console.log("You own", balance, "NFTs");

// Get token IDs
for (let i = 0; i < balance; i++) {
  const tokenId = await nftContract.tokenOfOwnerByIndex(userAddress, i);
  console.log("Token ID:", tokenId);
}
```

### 3. Get Creator Token Address
```javascript
// From auction data
const auctionId = 1; // Your auction ID
const auction = await contractService.getAuction(auctionId);
console.log("Creator Token:", auction.creatorToken);
```

### 4. Get Token Decimals
```javascript
// Query ERC20 contract
const erc20Contract = new ethers.Contract(
  creatorTokenAddress,
  ["function decimals() view returns (uint8)"],
  provider
);
const decimals = await erc20Contract.decimals();
console.log("Decimals:", decimals);
```

### 5. Calculate Expiration Timestamp
```javascript
// Current time + 24 hours
const now = Math.floor(Date.now() / 1000); // Current Unix timestamp
const expiresAt = now + (24 * 60 * 60); // Add 24 hours
console.log("Expires at:", expiresAt);
console.log("Expires at (human):", new Date(expiresAt * 1000));
```

---

## 🧪 TESTING CHECKLIST

### Before Testing:
- [ ] You own the NFT (check with `nftContract.ownerOf(tokenId)`)
- [ ] Trading window is active (within 24 hours of auction end)
- [ ] You have creator tokens for testing offers/purchases
- [ ] Wallet is connected to Fuji testnet
- [ ] You have AVAX for gas fees

### During Testing:
- [ ] Form accepts all input values
- [ ] Price is converted correctly (check console logs)
- [ ] Transaction is sent to correct contract
- [ ] MetaMask/Para shows correct transaction details
- [ ] Gas estimation succeeds

### After Testing:
- [ ] Transaction confirms on blockchain
- [ ] Listing appears in marketplace
- [ ] Listing details are correct
- [ ] NFT is locked (can't transfer while listed)
- [ ] Can cancel listing if needed

---

## 🎬 STEP-BY-STEP TEST PROCEDURE

### Step 1: Prepare Test Data
```javascript
// Copy this into browser console
const testData = {
  nftContract: "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796",
  tokenId: "1",
  creatorToken: "0x1234567890123456789012345678901234567890", // Replace with real
  decimals: 18,
  price: "100",
  expiresAt: Math.floor(Date.now() / 1000) + (24 * 60 * 60)
};

console.log("Test Data:", testData);
```

### Step 2: Fill Form
1. Open your marketplace UI
2. Navigate to "Create Listing" or "List for Sale"
3. Fill in the form with test data
4. Click "List" or "Create Listing"

### Step 3: Verify Transaction
```javascript
// After transaction is sent
const txHash = "0x..."; // Your transaction hash
const receipt = await provider.waitForTransaction(txHash);
console.log("Transaction confirmed:", receipt);

// Check if listing was created
const listing = await marketplaceContract.getListing(testData.tokenId);
console.log("Listing created:", listing);
```

### Step 4: Verify on Blockchain
1. Go to Snowtrace: https://testnet.snowtrace.io
2. Search for your transaction hash
3. Verify:
   - Transaction succeeded
   - `ListingCreated` event was emitted
   - Correct parameters in event logs

---

## 🔍 EXPECTED RESULTS

### Successful Listing Creation:

**Transaction Receipt:**
```javascript
{
  status: 1, // Success
  events: [
    {
      event: "ListingCreated",
      args: {
        tokenId: "1",
        listingId: "1",
        seller: "0xYourAddress",
        price: "100000000000000000000",
        expiresAt: 1731801600
      }
    }
  ]
}
```

**Listing Data:**
```javascript
{
  listingId: "1",
  tokenId: "1",
  seller: "0xYourAddress",
  creatorToken: "0x1234567890123456789012345678901234567890",
  price: "100000000000000000000",
  expiresAt: 1731801600,
  active: true
}
```

---

## ⚠️ COMMON ERRORS & SOLUTIONS

### Error: "Not NFT Owner"
```
Solution: Make sure you own the NFT
Check: await nftContract.ownerOf(tokenId)
```

### Error: "Trading Window Expired"
```
Solution: Listing expired or meeting already started
Check: expiresAt must be in the future
```

### Error: "Invalid Price"
```
Solution: Price must be greater than 0
Check: price > 0
```

### Error: "Listing Already Exists"
```
Solution: Cancel existing listing first
Check: await marketplaceContract.getListing(tokenId)
```

---

## 🎯 QUICK COPY-PASTE VALUES

### For Immediate Testing (Mock Data):

```
NFT Contract:
0x6fD65aE833C9679cBC571581CE0f5Cd73D565796

Token ID:
1

Accepted ERC20:
0x1111111111111111111111111111111111111111

ERC20 Decimals:
18

Price:
100
```

### JavaScript Object for API Call:

```javascript
const listingParams = {
  tokenId: "1",
  price: "100000000000000000000", // 100 tokens with 18 decimals
  creatorToken: "0x1111111111111111111111111111111111111111",
  expiresAt: Math.floor(Date.now() / 1000) + 86400 // 24 hours from now
};
```

### cURL Command for API Testing:

```bash
curl -X POST http://localhost:3000/api/marketplace/create-listing \
  -H "Content-Type: application/json" \
  -d '{
    "tokenId": "1",
    "price": "100000000000000000000",
    "creatorToken": "0x1111111111111111111111111111111111111111",
    "expiresAt": 1731801600
  }'
```

---

## 📊 PRICE CONVERSION REFERENCE

| User Input | Decimals | Wei Value | Calculation |
|------------|----------|-----------|-------------|
| 0.1 | 18 | 100000000000000000 | 0.1 × 10^18 |
| 1 | 18 | 1000000000000000000 | 1 × 10^18 |
| 10 | 18 | 10000000000000000000 | 10 × 10^18 |
| 100 | 18 | 100000000000000000000 | 100 × 10^18 |
| 1000 | 18 | 1000000000000000000000 | 1000 × 10^18 |

### JavaScript Conversion:

```javascript
import { parseUnits, formatUnits } from 'viem';

// User input to wei
const userInput = "100";
const decimals = 18;
const weiValue = parseUnits(userInput, decimals);
console.log(weiValue); // 100000000000000000000n

// Wei to user display
const displayValue = formatUnits(weiValue, decimals);
console.log(displayValue); // "100"
```

---

## 🚀 READY-TO-USE TEST SCRIPT

Save this as `test-listing.js` and run with `node test-listing.js`:

```javascript
const { ethers } = require('ethers');

// Configuration
const RPC_URL = "https://api.avax-test.network/ext/bc/C/rpc";
const MARKETPLACE_ADDRESS = "0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9";
const NFT_CONTRACT = "0x6fD65aE833C9679cBC571581CE0f5Cd73D565796";
const PRIVATE_KEY = "YOUR_PRIVATE_KEY"; // ⚠️ Never commit this!

// Test parameters
const TEST_PARAMS = {
  tokenId: 1,
  price: ethers.parseUnits("100", 18), // 100 tokens
  creatorToken: "0x1111111111111111111111111111111111111111",
  expiresAt: Math.floor(Date.now() / 1000) + 86400 // 24 hours
};

async function testCreateListing() {
  // Setup provider and signer
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const signer = new ethers.Wallet(PRIVATE_KEY, provider);
  
  // Load marketplace contract
  const marketplace = new ethers.Contract(
    MARKETPLACE_ADDRESS,
    ["function createListing(uint256,uint256,address,uint256) returns (uint256)"],
    signer
  );
  
  console.log("Creating listing with params:", TEST_PARAMS);
  
  // Create listing
  const tx = await marketplace.createListing(
    TEST_PARAMS.tokenId,
    TEST_PARAMS.price,
    TEST_PARAMS.creatorToken,
    TEST_PARAMS.expiresAt
  );
  
  console.log("Transaction sent:", tx.hash);
  
  // Wait for confirmation
  const receipt = await tx.wait();
  console.log("Transaction confirmed:", receipt.hash);
  console.log("Gas used:", receipt.gasUsed.toString());
  
  // Get listing
  const listing = await marketplace.getListing(TEST_PARAMS.tokenId);
  console.log("Listing created:", listing);
}

testCreateListing().catch(console.error);
```

---

## 📞 SUPPORT

If you encounter issues:

1. **Check console logs** for error messages
2. **Verify wallet connection** to Fuji testnet
3. **Confirm NFT ownership** with `ownerOf(tokenId)`
4. **Check trading window** hasn't expired
5. **Ensure sufficient gas** (AVAX) in wallet

---

**Ready to test!** Start with Test Scenario 1 for the simplest test case. 🚀

