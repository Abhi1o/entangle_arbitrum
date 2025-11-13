# NFTMarketplace Deployment Commands Quick Reference

This document provides quick copy-paste commands for deploying the NFTMarketplace to production.

## Prerequisites

```bash
# Navigate to contracts directory
cd contracts

# Install dependencies (if not already installed)
npm install

# Verify environment variables are set
cat .env | grep -E "PRIVATE_KEY|AVALANCHE_URL|AVALANCHE_API_KEY"
```

## Testnet Deployment (Fuji)

### Deploy to Fuji
```bash
npx hardhat run scripts/deploy-marketplace.js --network fuji
```

### Verify on Fuji
```bash
# Replace addresses with actual values from deployment output
npx hardhat verify --network fuji <MARKETPLACE_ADDRESS> "<MEETING_AUCTION_ADDRESS>" "<FEE_RECIPIENT_ADDRESS>"
```

### Configure on Fuji
```bash
npx hardhat run scripts/configure-marketplace.js --network fuji
```

### Monitor Fuji
```bash
npx hardhat run scripts/monitor-marketplace.js --network fuji
```

## Mainnet Deployment (Avalanche)

### 1. Deploy NFTMarketplace to Mainnet
```bash
npx hardhat run scripts/deploy-marketplace-mainnet.js --network avalanche
```

**⚠️ This will:**
- Deploy to Avalanche mainnet (chain ID 43114)
- Use real AVAX for gas fees
- Wait 10 seconds for confirmation before deploying
- Wait for 10 block confirmations after deployment

### 2. Verify Contract on Snowtrace
```bash
# Get addresses from deployment-marketplace-avalanche.json
# Then run:
npx hardhat verify --network avalanche <MARKETPLACE_ADDRESS> "<MEETING_AUCTION_ADDRESS>" "<FEE_RECIPIENT_ADDRESS>"
```

**Example:**
```bash
npx hardhat verify --network avalanche 0x1234567890abcdef1234567890abcdef12345678 "0xabcdef1234567890abcdef1234567890abcdef12" "0x9876543210fedcba9876543210fedcba98765432"
```

### 3. Configure Marketplace Approval
```bash
npx hardhat run scripts/configure-marketplace-mainnet.js --network avalanche
```

**⚠️ This will:**
- Call `setApprovedMarketplace()` on MeetingAuction
- Use real AVAX for gas fees
- Wait 10 seconds for confirmation before executing
- Wait for 5 block confirmations after execution

### 4. Monitor Marketplace Activity
```bash
npx hardhat run scripts/monitor-marketplace.js --network avalanche
```

**Continuous monitoring:**
```bash
# Update every 60 seconds (requires 'watch' command)
watch -n 60 'npx hardhat run scripts/monitor-marketplace.js --network avalanche'
```

## Testing Commands

### Run All Tests
```bash
npx hardhat test
```

### Run Specific Test File
```bash
npx hardhat test test/NFTMarketplace.test.js
npx hardhat test test/MeetingAuctionMarketplace.test.js
```

### Run Tests with Gas Report
```bash
REPORT_GAS=true npx hardhat test
```

### Run Tests with Coverage
```bash
npx hardhat coverage
```

## Utility Commands

### Check Network Connection
```bash
npx hardhat console --network avalanche
```

Then in console:
```javascript
const [deployer] = await ethers.getSigners();
console.log("Address:", deployer.address);
console.log("Balance:", ethers.utils.formatEther(await deployer.getBalance()), "AVAX");
```

### Get Contract Info
```bash
npx hardhat console --network avalanche
```

Then in console:
```javascript
const marketplace = await ethers.getContractAt("NFTMarketplace", "<MARKETPLACE_ADDRESS>");
console.log("NFT Contract:", await marketplace.nftContract());
console.log("Platform Fee:", (await marketplace.platformFee()).toString());
console.log("Fee Recipient:", await marketplace.feeRecipient());
console.log("Owner:", await marketplace.owner());
console.log("Paused:", await marketplace.paused());
```

### Check Marketplace Approval
```bash
npx hardhat console --network avalanche
```

Then in console:
```javascript
const meetingAuction = await ethers.getContractAt("MeetingAuction", "<MEETING_AUCTION_ADDRESS>");
const isApproved = await meetingAuction.approvedMarketplaces("<MARKETPLACE_ADDRESS>");
console.log("Marketplace Approved:", isApproved);
```

## Emergency Commands

### Pause Marketplace
```bash
npx hardhat console --network avalanche
```

Then in console:
```javascript
const marketplace = await ethers.getContractAt("NFTMarketplace", "<MARKETPLACE_ADDRESS>");
const tx = await marketplace.pause();
await tx.wait();
console.log("Marketplace paused");
```

### Unpause Marketplace
```bash
npx hardhat console --network avalanche
```

Then in console:
```javascript
const marketplace = await ethers.getContractAt("NFTMarketplace", "<MARKETPLACE_ADDRESS>");
const tx = await marketplace.unpause();
await tx.wait();
console.log("Marketplace unpaused");
```

### Remove Marketplace Approval
```bash
npx hardhat console --network avalanche
```

Then in console:
```javascript
const meetingAuction = await ethers.getContractAt("MeetingAuction", "<MEETING_AUCTION_ADDRESS>");
const tx = await meetingAuction.setApprovedMarketplace("<MARKETPLACE_ADDRESS>", false);
await tx.wait();
console.log("Marketplace approval removed");
```

## Frontend Environment Update

After successful deployment, update the frontend environment:

```bash
# Navigate to frontend directory
cd ../frontend

# Edit .env.local
nano .env.local

# Add or update this line:
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=<MARKETPLACE_ADDRESS_FROM_DEPLOYMENT>

# Restart the frontend development server
npm run dev
```

## Verification Links

### Fuji Testnet
- Snowtrace: https://testnet.snowtrace.io
- Contract: https://testnet.snowtrace.io/address/<MARKETPLACE_ADDRESS>
- Transaction: https://testnet.snowtrace.io/tx/<TX_HASH>

### Avalanche Mainnet
- Snowtrace: https://snowtrace.io
- Contract: https://snowtrace.io/address/<MARKETPLACE_ADDRESS>
- Transaction: https://snowtrace.io/tx/<TX_HASH>

## Common Issues and Solutions

### Issue: "insufficient funds for gas"
```bash
# Check balance
npx hardhat console --network avalanche
const [deployer] = await ethers.getSigners();
console.log(ethers.utils.formatEther(await deployer.getBalance()), "AVAX");

# Solution: Add more AVAX to deployment wallet
```

### Issue: "nonce too low"
```bash
# Reset nonce by sending a transaction with correct nonce
# Or wait for pending transactions to complete
```

### Issue: "contract verification failed"
```bash
# Try manual verification on Snowtrace
# Ensure compiler version matches: 0.8.19
# Ensure optimization is enabled with runs: 1
# Ensure viaIR is enabled
```

### Issue: "not the owner"
```bash
# Verify you're using the correct private key
npx hardhat console --network avalanche
const [deployer] = await ethers.getSigners();
const meetingAuction = await ethers.getContractAt("MeetingAuction", "<ADDRESS>");
const owner = await meetingAuction.owner();
console.log("Deployer:", deployer.address);
console.log("Owner:", owner);
```

## Deployment Workflow Summary

```
1. Deploy NFTMarketplace
   ↓
2. Verify on Snowtrace
   ↓
3. Configure Marketplace Approval
   ↓
4. Test Marketplace Functions
   ↓
5. Update Frontend Environment
   ↓
6. Monitor Transactions
   ↓
7. Announce to Users
```

## Important Notes

- **Always test on Fuji first** before deploying to mainnet
- **Double-check all addresses** before executing transactions
- **Keep private keys secure** and never commit them to version control
- **Monitor gas prices** and deploy during low-traffic periods if possible
- **Have a rollback plan** ready in case of issues
- **Test with small amounts** before announcing to users

## Support

For issues or questions:
1. Check the deployment guide: `MAINNET_DEPLOYMENT_GUIDE.md`
2. Review the checklist: `DEPLOYMENT_CHECKLIST.md`
3. Check contract tests: `test/NFTMarketplace.test.js`
4. Review security audit: `SECURITY_AUDIT_REPORT.md`

---

**Last Updated:** 2024-11-12
**Version:** 1.0.0
