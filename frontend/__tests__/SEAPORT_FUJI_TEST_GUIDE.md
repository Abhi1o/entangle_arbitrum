# Seaport Fuji Integration Test Guide

## Overview

This guide provides detailed instructions for running integration tests on Avalanche Fuji testnet for the Seaport marketplace integration. These tests interact with actual deployed contracts and execute real blockchain transactions.

## Prerequisites

### 1. Fuji Testnet AVAX

You need AVAX on Fuji testnet for gas fees. Get free testnet AVAX from:
- **Avalanche Faucet**: https://faucet.avax.network/
- Request AVAX for your test accounts (seller and buyer)

### 2. Deployed Contracts

The following contracts must be deployed on Fuji testnet:

#### MeetingAuction Contract
- **Purpose**: NFT contract for Meeting Pass tokens
- **Required Functions**:
  - `mint()` - Mint test NFTs
  - `getTradingWindowEnd()` - Get trading window expiration
  - `isWithinTradingWindow()` - Check if trading is allowed
  - `approvedMarketplaces` - Mapping of approved marketplace addresses
  - `setApprovedMarketplace()` - Approve Seaport contract

#### Creator Token Contract (ERC-20)
- **Purpose**: Payment token for NFT trades
- **Required Functions**:
  - `mint()` - Mint test tokens
  - `approve()` - Approve Seaport for transfers
  - `balanceOf()` - Check token balance
  - `transfer()` - Transfer tokens

#### Seaport Contract
- **Address**: `0x0000000000000068F116a894984e2DB1123eB395` (already deployed)
- **Version**: Seaport 1.6
- **Purpose**: Marketplace protocol for NFT trading

### 3. Test Accounts

You need two test accounts with private keys:

#### Seller Account
- **Purpose**: Owns NFTs and creates listings
- **Requirements**:
  - Fuji AVAX for gas (~0.5 AVAX)
  - Test NFT ownership
  - Para wallet connection

#### Buyer Account
- **Purpose**: Makes offers and purchases NFTs
- **Requirements**:
  - Fuji AVAX for gas (~0.5 AVAX)
  - Creator tokens for purchases
  - Para wallet connection

### 4. Environment Configuration

Create or update `.env.local` with the following variables:

```bash
# Fuji RPC Configuration
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws

# Contract Addresses (Fuji)
NEXT_PUBLIC_MEETING_AUCTION_ADDRESS=0x... # Your deployed MeetingAuction contract
NEXT_PUBLIC_TEST_CREATOR_TOKEN_ADDRESS=0x... # Your deployed Creator Token contract
NEXT_PUBLIC_SEAPORT_ADDRESS=0x0000000000000068F116a894984e2DB1123eB395

# Platform Fee Configuration
NEXT_PUBLIC_PLATFORM_FEE_BPS=250  # 2.5%
NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT=0x... # Your fee recipient address

# Test Account Addresses (for test configuration)
TEST_SELLER_ADDRESS=0x... # Seller account address
TEST_BUYER_ADDRESS=0x... # Buyer account address
```

## Setup Steps

### Step 1: Deploy Test Contracts

If you haven't deployed the contracts yet:

```bash
cd contracts

# Deploy MeetingAuction contract
npx hardhat run scripts/deploy-meeting-auction.js --network fuji

# Deploy Creator Token contract
npx hardhat run scripts/deploy-creator-token.js --network fuji

# Verify contracts on Snowtrace
npx hardhat verify --network fuji <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

### Step 2: Mint Test Assets

```bash
# Mint test NFT to seller account
npx hardhat run scripts/mint-test-nft.js --network fuji

# Mint creator tokens to buyer account
npx hardhat run scripts/mint-test-tokens.js --network fuji
```

### Step 3: Approve Seaport on MeetingAuction Contract

This is a **one-time configuration** required to allow Seaport to transfer NFTs:

```bash
# Run the approval script
npx hardhat run scripts/approve-seaport-marketplace.js --network fuji
```

Or manually call the function:

```javascript
const meetingAuction = await ethers.getContractAt(
  'MeetingAuction',
  process.env.NEXT_PUBLIC_MEETING_AUCTION_ADDRESS
);

await meetingAuction.setApprovedMarketplace(
  '0x0000000000000068F116a894984e2DB1123eB395', // Seaport address
  true
);
```

### Step 4: Verify Setup

Run the verification script to ensure everything is configured correctly:

```bash
cd frontend
npm run test:verify-fuji-setup
```

This will check:
- ✅ Contracts are deployed and accessible
- ✅ Test accounts have sufficient AVAX
- ✅ Seller owns test NFT
- ✅ Buyer has creator tokens
- ✅ Seaport is approved on MeetingAuction
- ✅ Environment variables are set

## Running the Tests

### Method 1: Interactive Test Runner (Recommended)

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open the test runner in your browser:
   ```
   http://localhost:3000/__tests__/run-seaport-fuji-tests.html
   ```

3. Click "Run All Tests" or run individual tests

4. Monitor the results in the UI

### Method 2: Browser Console

1. Start the development server and open the app

2. Open browser console (F12)

3. Run all tests:
   ```javascript
   await runSeaportFujiTests();
   ```

4. Or run with custom configuration:
   ```javascript
   await runSeaportFujiTests({
     testTokenId: '1',
     sellerAddress: '0x...',
     buyerAddress: '0x...'
   });
   ```

### Method 3: Programmatic

```javascript
import { SeaportFujiIntegrationTestSuite } from './__tests__/seaport-fuji-integration.test';

const suite = new SeaportFujiIntegrationTestSuite({
  testTokenId: '1',
  sellerAddress: '0x...',
  buyerAddress: '0x...'
});

const summary = await suite.runAllTests();
console.log('Test Results:', summary);
```

## Test Scenarios

### Test 18.1: End-to-End Listing Creation

**What it tests:**
- NFT approval for Seaport
- Listing order creation
- Order signing with Para wallet
- On-chain order submission
- UI updates after listing

**Expected outcome:**
- ✅ NFT is approved for Seaport
- ✅ Listing order is created with correct parameters
- ✅ Order is signed and submitted to Seaport
- ✅ Listing appears in marketplace UI
- ✅ Price and expiration are displayed correctly

**Transaction count:** 2 (approval + listing)

### Test 18.2: End-to-End Offer and Acceptance

**What it tests:**
- Creator token approval for Seaport
- Offer order creation
- Token escrow in Seaport
- Offer acceptance by NFT owner
- NFT and token transfers
- Platform fee collection

**Expected outcome:**
- ✅ Tokens are approved for Seaport
- ✅ Offer order is created and tokens are escrowed
- ✅ NFT owner can view and accept offer
- ✅ NFT transfers to buyer
- ✅ Tokens transfer to seller (minus platform fee)
- ✅ Platform fee is collected

**Transaction count:** 3 (approval + offer + acceptance)

### Test 18.3: Buy Now Flow

**What it tests:**
- Instant purchase of listed NFT
- Gas-optimized fulfillBasicOrder function
- Immediate NFT and token transfers
- Platform fee calculation and collection

**Expected outcome:**
- ✅ Buyer can instantly purchase listed NFT
- ✅ NFT transfers immediately to buyer
- ✅ Tokens transfer to seller (97.5%)
- ✅ Platform fee (2.5%) is collected
- ✅ Listing is removed from marketplace

**Transaction count:** 2 (approval + buy now)

### Test 18.4: Order Cancellation

**What it tests:**
- Listing cancellation by seller
- Offer cancellation by buyer
- Token refund on offer cancellation
- On-chain order status updates
- UI updates after cancellation

**Expected outcome:**
- ✅ Seller can cancel listing
- ✅ Buyer can cancel offer
- ✅ Escrowed tokens are refunded to buyer
- ✅ Orders are marked as cancelled on-chain
- ✅ UI removes cancelled orders

**Transaction count:** 2 (cancel listing + cancel offer)

### Test 18.5: Trading Window Enforcement

**What it tests:**
- Trading window calculation
- Order expiration at window end
- Automatic order invalidation
- UI display of expired status

**Expected outcome:**
- ✅ Trading window is calculated correctly
- ✅ Orders expire at window end
- ✅ Expired orders cannot be fulfilled
- ✅ UI shows "Expired" status
- ✅ New orders cannot be created after expiration

**Transaction count:** 1 (create listing with short expiration)

## Troubleshooting

### Issue: "Insufficient AVAX for gas"

**Solution:**
- Get more testnet AVAX from https://faucet.avax.network/
- Each account needs ~0.5 AVAX for multiple transactions

### Issue: "Contract not found"

**Solution:**
- Verify contract addresses in `.env.local`
- Ensure contracts are deployed on Fuji (not mainnet)
- Check Snowtrace: https://testnet.snowtrace.io/

### Issue: "NFT not owned by seller"

**Solution:**
- Mint test NFT to seller account
- Verify ownership on Snowtrace
- Check token ID matches test configuration

### Issue: "Insufficient creator token balance"

**Solution:**
- Mint creator tokens to buyer account
- Verify balance with `balanceOf()` call
- Ensure buyer has enough tokens for offers/purchases

### Issue: "Seaport not approved"

**Solution:**
- Run the approval script (Step 3 in Setup)
- Verify approval with `approvedMarketplaces()` call
- Check transaction was confirmed on Snowtrace

### Issue: "Trading window expired"

**Solution:**
- Create new auction with future meeting time
- Mint new NFT with active trading window
- Update test configuration with new token ID

### Issue: "Para wallet not connected"

**Solution:**
- Ensure Para SDK is initialized
- Connect wallet before running tests
- Check browser console for Para errors

## Monitoring Test Execution

### View Transactions on Snowtrace

All test transactions can be viewed on Fuji Snowtrace:
- **Base URL**: https://testnet.snowtrace.io/
- **Transaction**: https://testnet.snowtrace.io/tx/{txHash}
- **Address**: https://testnet.snowtrace.io/address/{address}

### Check Contract State

Query contract state during tests:

```javascript
// Check NFT ownership
const owner = await meetingAuction.ownerOf(tokenId);

// Check token balance
const balance = await creatorToken.balanceOf(address);

// Check Seaport approval
const isApproved = await meetingAuction.approvedMarketplaces(seaportAddress);

// Check trading window
const windowEnd = await meetingAuction.getTradingWindowEnd(tokenId);
const isActive = await meetingAuction.isWithinTradingWindow(tokenId);
```

### Monitor Gas Usage

Track gas consumption for each test:

```javascript
const receipt = await tx.wait();
console.log('Gas used:', receipt.gasUsed.toString());
console.log('Gas price:', receipt.effectiveGasPrice.toString());
```

## Best Practices

### 1. Use Separate Test Accounts

- Don't use production accounts for testing
- Keep test private keys separate from mainnet keys
- Use dedicated test accounts for seller and buyer roles

### 2. Clean Up After Tests

- Cancel any active orders after testing
- Withdraw escrowed tokens
- Document test NFT token IDs for reuse

### 3. Monitor Gas Costs

- Track gas usage for each operation
- Optimize transaction parameters
- Use gas-efficient functions (e.g., fulfillBasicOrder)

### 4. Verify On-Chain State

- Always verify transactions on Snowtrace
- Check contract state after each operation
- Confirm token transfers and ownership changes

### 5. Handle Test Failures Gracefully

- Log detailed error messages
- Save transaction hashes for debugging
- Implement retry logic for network issues

## Test Data Management

### Reusing Test Assets

You can reuse the same test NFTs and tokens across multiple test runs:

```javascript
// Configuration for reusable test assets
const TEST_CONFIG = {
  nftTokenId: '1',  // Reuse same NFT
  sellerAddress: '0x...',  // Same seller
  buyerAddress: '0x...',  // Same buyer
  creatorTokenAddress: '0x...'  // Same token
};
```

### Creating Fresh Test Data

For tests that require clean state:

```bash
# Mint new NFT
npm run mint:test-nft

# Mint new tokens
npm run mint:test-tokens

# Update test configuration with new IDs
```

## Performance Benchmarks

Expected execution times on Fuji testnet:

| Test | Transactions | Expected Duration |
|------|-------------|-------------------|
| 18.1 Listing Creation | 2 | 10-15 seconds |
| 18.2 Offer & Acceptance | 3 | 15-20 seconds |
| 18.3 Buy Now | 2 | 10-15 seconds |
| 18.4 Cancellation | 2 | 10-15 seconds |
| 18.5 Trading Window | 1 | 5-10 seconds |
| **Total** | **10** | **50-75 seconds** |

*Note: Times may vary based on network congestion*

## Support

For issues or questions:

1. Check the troubleshooting section above
2. Review test logs in browser console
3. Verify transactions on Snowtrace
4. Check contract deployment and configuration
5. Refer to the main test documentation in `README.md`

## Additional Resources

- **Seaport Documentation**: https://docs.opensea.io/reference/seaport-overview
- **Avalanche Fuji Docs**: https://docs.avax.network/quickstart/fuji-workflow
- **Snowtrace Testnet**: https://testnet.snowtrace.io/
- **Avalanche Faucet**: https://faucet.avax.network/
- **Para Wallet Docs**: https://docs.para.space/

---

**Last Updated**: November 2024
**Test Suite Version**: 1.0.0
**Seaport Version**: 1.6
**Network**: Avalanche Fuji Testnet (Chain ID: 43113)
