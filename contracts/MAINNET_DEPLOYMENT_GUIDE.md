# NFTMarketplace Mainnet Deployment Guide

This guide provides step-by-step instructions for deploying the NFTMarketplace contract to Avalanche mainnet.

## Prerequisites

### 1. Environment Setup

Ensure your `.env` file has the following variables:

```bash
# Avalanche Mainnet Configuration
PRIVATE_KEY=your_private_key_here
AVALANCHE_URL=https://api.avax.network/ext/bc/C/rpc
AVALANCHE_API_KEY=your_snowtrace_api_key_here
```

**⚠️ SECURITY WARNING:**
- Never commit your `.env` file to version control
- Use a dedicated deployment wallet with only the necessary funds
- Keep your private key secure and never share it

### 2. Account Requirements

- Deployer account must have at least **0.5 AVAX** for deployment
- Deployer account must be the owner of the MeetingAuction contract
- Verify you have the correct private key for the deployment account

### 3. Pre-Deployment Checklist

- [ ] Smart contract code has been audited
- [ ] All tests pass successfully
- [ ] Contract has been tested thoroughly on Fuji testnet
- [ ] MeetingAuction contract is already deployed on mainnet
- [ ] You have the MeetingAuction mainnet address
- [ ] Snowtrace API key is configured for verification
- [ ] Deployment wallet has sufficient AVAX balance

## Deployment Steps

### Step 1: Verify Network Configuration

Check that your Hardhat configuration is correct:

```bash
# Test connection to Avalanche mainnet
npx hardhat console --network avalanche
```

In the console, verify:
```javascript
const [deployer] = await ethers.getSigners();
console.log("Deployer:", deployer.address);
console.log("Balance:", ethers.utils.formatEther(await deployer.getBalance()), "AVAX");
```

### Step 2: Deploy NFTMarketplace Contract

Run the mainnet deployment script:

```bash
npx hardhat run scripts/deploy-marketplace-mainnet.js --network avalanche
```

**What happens:**
1. Script verifies you're on mainnet (chain ID 43114)
2. Checks deployer balance (minimum 0.5 AVAX required)
3. Loads existing MeetingAuction address from `deployment-avalanche.json`
4. Waits 10 seconds for final confirmation (Ctrl+C to cancel)
5. Deploys NFTMarketplace contract
6. Waits for 10 block confirmations
7. Verifies contract state
8. Saves deployment info to `deployment-marketplace-avalanche.json`

**Expected Output:**
```
🚀 Starting NFTMarketplace deployment to Avalanche MAINNET...
⚠️  WARNING: This will deploy to MAINNET and use real AVAX!

👤 Deploying contracts with account: 0x...
💰 Account balance: 1.5 AVAX
🌐 Network: avalanche
🔗 Chain ID: 43114

📋 Found existing MeetingAuction at: 0x...
💵 Fee recipient: 0x...

⚠️  FINAL CONFIRMATION REQUIRED
   Press Ctrl+C to cancel, or wait 10 seconds to continue...

📦 Deploying NFTMarketplace contract...
⏳ Waiting for deployment to be mined...
✅ NFTMarketplace deployed to: 0x...
📝 Deployment transaction hash: 0x...
⏳ Waiting for 10 confirmations...
✅ Deployment confirmed!

🔍 Verifying contract state...
   NFT Contract: 0x...
   Platform Fee: 250 basis points (2.5%)
   Fee Recipient: 0x...
   Contract Owner: 0x...
   ✅ Contract state verified!

📄 Deployment info saved to: deployment-marketplace-avalanche.json

🔗 Avalanche Mainnet Links:
   Marketplace Contract: https://snowtrace.io/address/0x...
   Transaction: https://snowtrace.io/tx/0x...
   NFT Contract: https://snowtrace.io/address/0x...

🎉 NFTMarketplace deployment completed successfully!
```

### Step 3: Verify Contract on Snowtrace

Verify the contract source code on Snowtrace:

```bash
npx hardhat verify --network avalanche <MARKETPLACE_ADDRESS> "<MEETING_AUCTION_ADDRESS>" "<FEE_RECIPIENT_ADDRESS>"
```

Replace the placeholders with actual addresses from the deployment output.

**Example:**
```bash
npx hardhat verify --network avalanche 0x1234... "0x5678..." "0x9abc..."
```

**Expected Output:**
```
Nothing to compile
Successfully submitted source code for contract
contracts/NFTMarketplace.sol:NFTMarketplace at 0x...
for verification on the block explorer. Waiting for verification result...

Successfully verified contract NFTMarketplace on Snowtrace.
https://snowtrace.io/address/0x...#code
```

### Step 4: Configure Marketplace Approval

Approve the marketplace to transfer NFTs:

```bash
npx hardhat run scripts/configure-marketplace-mainnet.js --network avalanche
```

**What happens:**
1. Script verifies you're on mainnet
2. Loads MeetingAuction and NFTMarketplace addresses
3. Checks if deployer is the owner of MeetingAuction
4. Checks current approval status
5. Waits 10 seconds for final confirmation (Ctrl+C to cancel)
6. Calls `setApprovedMarketplace(marketplaceAddress, true)`
7. Waits for 5 block confirmations
8. Verifies approval was successful
9. Saves configuration info to `marketplace-config-avalanche.json`

**Expected Output:**
```
🔧 Configuring marketplace approval on MeetingAuction (MAINNET)...
⚠️  WARNING: This will execute a transaction on MAINNET!

👤 Configuring with account: 0x...
💰 Account balance: 1.4 AVAX
🌐 Network: avalanche

📋 MeetingAuction address: 0x...
📋 NFTMarketplace address: 0x...

🔍 MeetingAuction owner: 0x...
📋 Current approval status: false

⚠️  FINAL CONFIRMATION REQUIRED
   Press Ctrl+C to cancel, or wait 10 seconds to continue...

📝 Approving marketplace...
⏳ Waiting for transaction to be mined...
   Transaction hash: 0x...
✅ Transaction confirmed!
   Block number: 12345678
   Gas used: 45000

🔍 New approval status: true
✅ Marketplace successfully approved!

📄 Configuration info saved to: marketplace-config-avalanche.json

🔗 Avalanche Mainnet Links:
   MeetingAuction: https://snowtrace.io/address/0x...
   NFTMarketplace: https://snowtrace.io/address/0x...
   Configuration TX: https://snowtrace.io/tx/0x...

🎉 Configuration completed successfully!
```

### Step 5: Update Frontend Environment Variables

Update the frontend `.env.local` file with the mainnet marketplace address:

```bash
# In frontend/.env.local
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=<MARKETPLACE_ADDRESS_FROM_DEPLOYMENT>
```

**Example:**
```bash
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0x1234567890abcdef1234567890abcdef12345678
```

### Step 6: Test Marketplace Functions

Before announcing to users, test all marketplace functions with small amounts:

#### 6.1 Create a Test Listing

```bash
# Use the frontend or create a test script
# List an NFT for a small amount (e.g., 10 creator tokens)
```

#### 6.2 Make a Test Offer

```bash
# Make an offer on the listed NFT
# Use a small amount to minimize risk
```

#### 6.3 Execute a Test Trade

```bash
# Either buy now or accept the offer
# Verify tokens and NFT transfer correctly
# Verify platform fee is collected
```

#### 6.4 Verify Trading Window Logic

```bash
# Test that trades are blocked after trading window expires
# Test that expired offers can be withdrawn
```

### Step 7: Monitor Initial Transactions

Set up monitoring for the marketplace:

1. **Watch Contract Events:**
   - ListingCreated
   - OfferCreated
   - TradeExecuted
   - FeeCollected

2. **Monitor Gas Costs:**
   - Track average gas usage per function
   - Optimize if costs are too high

3. **Track Metrics:**
   - Number of listings created
   - Number of offers made
   - Number of trades executed
   - Total trading volume
   - Total fees collected

4. **Set Up Alerts:**
   - Failed transactions
   - Unusual activity
   - High gas costs
   - Contract paused/unpaused

## Post-Deployment Checklist

- [ ] Contract deployed successfully to mainnet
- [ ] Contract verified on Snowtrace
- [ ] Marketplace approved in MeetingAuction contract
- [ ] Frontend environment variables updated
- [ ] Test listing created and executed successfully
- [ ] Test offer created and accepted successfully
- [ ] Trading window logic verified
- [ ] Platform fees collected correctly
- [ ] Monitoring and alerts configured
- [ ] Documentation updated with mainnet addresses
- [ ] Team notified of successful deployment
- [ ] Users notified of new marketplace feature

## Deployment Artifacts

After successful deployment, you should have these files:

```
contracts/
├── deployment-marketplace-avalanche.json  # Marketplace deployment info
├── marketplace-config-avalanche.json      # Configuration info
└── MAINNET_DEPLOYMENT_GUIDE.md           # This guide
```

## Rollback Plan

If issues are discovered after deployment:

### Option 1: Pause the Contract

```javascript
// Call pause() function (only owner)
const marketplace = await ethers.getContractAt("NFTMarketplace", marketplaceAddress);
await marketplace.pause();
```

### Option 2: Remove Marketplace Approval

```javascript
// Remove approval from MeetingAuction (only owner)
const meetingAuction = await ethers.getContractAt("MeetingAuction", meetingAuctionAddress);
await meetingAuction.setApprovedMarketplace(marketplaceAddress, false);
```

### Option 3: Deploy New Version

1. Fix the issue in the contract code
2. Deploy a new version
3. Approve the new marketplace
4. Remove approval from the old marketplace
5. Update frontend to use new address

## Troubleshooting

### Issue: Deployment fails with "insufficient funds"

**Solution:**
- Check deployer account balance
- Ensure at least 0.5 AVAX is available
- Account for gas price fluctuations

### Issue: "Not the owner" error during configuration

**Solution:**
- Verify deployer address matches MeetingAuction owner
- Check that you're using the correct private key
- Verify ownership with: `await meetingAuction.owner()`

### Issue: Contract verification fails

**Solution:**
- Ensure constructor arguments match deployment
- Use exact compiler version and settings
- Try manual verification on Snowtrace if automatic fails

### Issue: Marketplace approval transaction fails

**Solution:**
- Check that marketplace address is correct
- Verify deployer is the owner of MeetingAuction
- Ensure sufficient gas limit

## Security Considerations

### Smart Contract Security

1. **Reentrancy Protection:** Contract uses OpenZeppelin's ReentrancyGuard
2. **Access Control:** Only NFT owners can list/accept offers
3. **Pausable:** Owner can pause contract in emergency
4. **Fee Limits:** Platform fee capped at 10%

### Operational Security

1. **Private Key Management:**
   - Use hardware wallet for production deployments
   - Never share or commit private keys
   - Use multi-sig for contract ownership

2. **Monitoring:**
   - Set up real-time alerts for unusual activity
   - Monitor contract balance and fee collection
   - Track failed transactions

3. **Incident Response:**
   - Have a plan to pause the contract quickly
   - Maintain communication channels with users
   - Document all incidents and responses

## Support and Resources

- **Snowtrace:** https://snowtrace.io
- **Avalanche Docs:** https://docs.avax.network
- **Hardhat Docs:** https://hardhat.org/docs
- **OpenZeppelin:** https://docs.openzeppelin.com

## Mainnet Addresses

After deployment, record the addresses here:

```
Network: Avalanche Mainnet (C-Chain)
Chain ID: 43114

MeetingAuction: 0x...
NFTMarketplace: 0x...
Fee Recipient: 0x...

Deployment Date: YYYY-MM-DD
Deployer: 0x...
```

## Change Log

| Date | Version | Changes | Deployed By |
|------|---------|---------|-------------|
| 2024-XX-XX | 1.0.0 | Initial mainnet deployment | 0x... |

---

**⚠️ IMPORTANT REMINDERS:**

1. Always test on Fuji testnet first
2. Double-check all addresses before deployment
3. Verify contract source code on Snowtrace
4. Test with small amounts before full rollout
5. Monitor transactions closely after deployment
6. Have a rollback plan ready
7. Keep private keys secure at all times

**Good luck with your deployment! 🚀**
