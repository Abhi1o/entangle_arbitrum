# Arbitrum Sepolia Manual Testing Guide

This guide provides step-by-step instructions for manually testing the Arbitrum Sepolia migration.

## Prerequisites

Before starting manual testing, ensure:

1. ✅ All environment variables are configured correctly
2. ✅ Development server is running without errors
3. ✅ MetaMask or compatible wallet is installed
4. ✅ Wallet has Arbitrum Sepolia testnet added
5. ✅ Wallet has test ETH on Arbitrum Sepolia

## Getting Test ETH

To get test ETH for Arbitrum Sepolia:

1. Get Sepolia ETH from a faucet:
   - https://sepoliafaucet.com/
   - https://www.alchemy.com/faucets/ethereum-sepolia

2. Bridge Sepolia ETH to Arbitrum Sepolia:
   - Visit: https://bridge.arbitrum.io/?destinationChain=arbitrum-sepolia&sourceChain=sepolia
   - Connect wallet
   - Bridge ETH from Sepolia to Arbitrum Sepolia

## Pre-Testing Verification

Run the automated verification script:

```bash
cd frontend
npx tsx scripts/verify-arbitrum-migration.ts
```

Ensure all checks pass before proceeding with manual testing.

## Test 1: Development Server Startup

### Steps:
1. Start the development server:
   ```bash
   cd frontend
   npm run dev
   ```

2. Open browser console (F12)

3. Navigate to http://localhost:3000

### Expected Results:
- ✅ Server starts without errors
- ✅ No configuration errors in console
- ✅ No "missing environment variable" warnings
- ✅ Application loads successfully

### Verification Checklist:
- [ ] Server started successfully
- [ ] No console errors related to network configuration
- [ ] No console errors related to contract addresses
- [ ] Application UI loads correctly

---

## Test 2: Wallet Network Configuration

### Steps:
1. Open MetaMask or your wallet
2. Check current network
3. If not on Arbitrum Sepolia, add the network:
   - Network Name: Arbitrum Sepolia
   - RPC URL: https://sepolia-rollup.arbitrum.io/rpc
   - Chain ID: 421614
   - Currency Symbol: ETH
   - Block Explorer: https://sepolia.arbiscan.io

### Expected Results:
- ✅ Arbitrum Sepolia network is available in wallet
- ✅ Wallet can connect to Arbitrum Sepolia
- ✅ Balance shows correctly

### Verification Checklist:
- [ ] Arbitrum Sepolia network added to wallet
- [ ] Wallet connected to Arbitrum Sepolia
- [ ] ETH balance visible

---

## Test 3: Auction Creation Flow

### Steps:
1. Navigate to "Create Event" page
2. Connect wallet (if not already connected)
3. Fill in auction details:
   - Event title
   - Description
   - Duration
   - Starting bid
4. Click "Create Auction"
5. Approve transaction in wallet
6. Wait for transaction confirmation

### Expected Results:
- ✅ Wallet prompts for transaction on Arbitrum Sepolia (Chain ID: 421614)
- ✅ Transaction is submitted successfully
- ✅ Transaction confirmation appears
- ✅ Auction appears in auction list
- ✅ Transaction link opens Arbiscan Sepolia (https://sepolia.arbiscan.io/tx/...)

### Verification Checklist:
- [ ] Wallet shows correct network (Arbitrum Sepolia)
- [ ] Transaction submitted to chain ID 421614
- [ ] Transaction confirmed on-chain
- [ ] Auction visible in UI
- [ ] Transaction link opens Arbiscan Sepolia
- [ ] Transaction details show correct contract address

### Record Transaction Details:
- Transaction Hash: _______________
- Block Number: _______________
- Gas Used: _______________
- Arbiscan Link: _______________

---

## Test 4: Bidding Flow

### Steps:
1. Navigate to an active auction (created in Test 3)
2. Enter bid amount (higher than current bid)
3. Click "Place Bid"
4. Approve transaction in wallet
5. Wait for transaction confirmation

### Expected Results:
- ✅ Wallet prompts for transaction on Arbitrum Sepolia
- ✅ Bid transaction is submitted successfully
- ✅ Transaction confirmation appears
- ✅ Bid appears in auction details
- ✅ Bid amount updates in UI
- ✅ Transaction link opens Arbiscan Sepolia

### Verification Checklist:
- [ ] Wallet shows correct network (Arbitrum Sepolia)
- [ ] Transaction submitted to chain ID 421614
- [ ] Transaction confirmed on-chain
- [ ] Bid visible in auction details
- [ ] Bid amount correct
- [ ] Transaction link opens Arbiscan Sepolia

### Record Transaction Details:
- Transaction Hash: _______________
- Bid Amount: _______________
- Gas Used: _______________
- Arbiscan Link: _______________

---

## Test 5: Marketplace Listing Creation

### Steps:
1. Navigate to "Marketplace" page
2. Ensure you have creator tokens to list
3. Click "Create Listing"
4. Fill in listing details:
   - Token amount
   - Price
   - Expiration
5. Approve Seaport contract (if first time)
6. Sign Seaport order
7. Submit listing

### Expected Results:
- ✅ Seaport approval transaction on Arbitrum Sepolia (if needed)
- ✅ Seaport order signature request
- ✅ Listing created successfully
- ✅ Listing appears in marketplace
- ✅ Order stored with correct chain ID

### Verification Checklist:
- [ ] Approval transaction (if needed) on Arbitrum Sepolia
- [ ] Seaport order signed successfully
- [ ] Listing visible in marketplace
- [ ] Listing details correct
- [ ] Order references Arbitrum Sepolia

### Record Details:
- Approval Transaction (if any): _______________
- Order Hash: _______________
- Listing Price: _______________

---

## Test 6: Marketplace Offer Creation

### Steps:
1. Navigate to "Marketplace" page
2. Find a listing to make an offer on
3. Click "Make Offer"
4. Fill in offer details:
   - Offer amount
   - Expiration
5. Approve tokens for Seaport (if first time)
6. Sign Seaport offer
7. Submit offer

### Expected Results:
- ✅ Token approval transaction on Arbitrum Sepolia (if needed)
- ✅ Seaport offer signature request
- ✅ Offer created successfully
- ✅ Offer appears in marketplace
- ✅ Order stored with correct chain ID

### Verification Checklist:
- [ ] Approval transaction (if needed) on Arbitrum Sepolia
- [ ] Seaport offer signed successfully
- [ ] Offer visible in marketplace
- [ ] Offer details correct
- [ ] Order references Arbitrum Sepolia

### Record Details:
- Approval Transaction (if any): _______________
- Order Hash: _______________
- Offer Amount: _______________

---

## Test 7: Wrong Network Error Handling

### Steps:
1. Switch wallet to a different network (e.g., Ethereum Sepolia or Mainnet)
2. Try to create an auction
3. Observe error message

### Expected Results:
- ✅ Application detects wrong network
- ✅ Clear error message displayed
- ✅ Error message prompts user to switch to Arbitrum Sepolia
- ✅ Error message mentions chain ID 421614
- ✅ Transaction is blocked (not submitted to wrong network)

### Verification Checklist:
- [ ] Wrong network detected
- [ ] Error message clear and helpful
- [ ] Error mentions "Arbitrum Sepolia"
- [ ] Error mentions chain ID 421614
- [ ] Transaction not submitted to wrong network
- [ ] User can easily understand how to fix the issue

### Record Error Message:
```
[Paste error message here]
```

---

## Test 8: Transaction Link Verification

### Steps:
1. From any completed transaction (auction, bid, marketplace)
2. Click the transaction link
3. Verify it opens Arbiscan Sepolia

### Expected Results:
- ✅ Link opens https://sepolia.arbiscan.io/tx/[hash]
- ✅ Transaction details visible on Arbiscan
- ✅ Contract address matches expected address
- ✅ Network shows as Arbitrum Sepolia

### Verification Checklist:
- [ ] Link opens Arbiscan Sepolia (not Etherscan)
- [ ] Transaction found on explorer
- [ ] Contract address correct
- [ ] Network identified as Arbitrum Sepolia

---

## Test 9: Gas Cost Verification

### Steps:
1. Review gas costs from previous transactions
2. Compare to expected Arbitrum Sepolia gas costs

### Expected Results:
- ✅ Gas costs significantly lower than Ethereum mainnet
- ✅ Transaction confirmation times fast (~0.25 seconds)
- ✅ No unexpected gas spikes

### Verification Checklist:
- [ ] Gas costs reasonable for L2
- [ ] Transactions confirm quickly
- [ ] No gas-related errors

### Record Gas Costs:
- Auction Creation: _______________ ETH
- Bid Placement: _______________ ETH
- Marketplace Listing: _______________ ETH
- Marketplace Offer: _______________ ETH

---

## Test 10: Real-time Updates

### Steps:
1. Open application in two browser windows
2. Create an auction in window 1
3. Observe if it appears in window 2
4. Place a bid in window 2
5. Observe if it updates in window 1

### Expected Results:
- ✅ WebSocket connection established (if configured)
- ✅ Real-time updates work across windows
- ✅ No polling delays

### Verification Checklist:
- [ ] WebSocket connected (check console)
- [ ] Auction appears in second window
- [ ] Bid updates in first window
- [ ] Updates are near-instant

---

## Post-Testing Checklist

After completing all tests:

- [ ] All auction flows work correctly
- [ ] All marketplace flows work correctly
- [ ] Error handling works correctly
- [ ] All transactions go to Arbitrum Sepolia
- [ ] All transaction links open Arbiscan Sepolia
- [ ] No console errors during testing
- [ ] Gas costs are reasonable
- [ ] Transaction times are fast

## Issues Found

Document any issues found during testing:

| Issue # | Description | Severity | Steps to Reproduce |
|---------|-------------|----------|-------------------|
| 1       |             |          |                   |
| 2       |             |          |                   |
| 3       |             |          |                   |

## Sign-off

Testing completed by: _______________
Date: _______________
Result: ✅ PASS / ❌ FAIL

Notes:
```
[Add any additional notes here]
```

---

## Troubleshooting

### Issue: "Wrong network" error persists
**Solution**: 
1. Disconnect wallet from application
2. Switch wallet to Arbitrum Sepolia
3. Reconnect wallet to application
4. Refresh page

### Issue: Transactions failing
**Solution**:
1. Check wallet has sufficient ETH
2. Verify wallet is on Arbitrum Sepolia (chain ID 421614)
3. Check console for specific error messages
4. Try increasing gas limit

### Issue: Marketplace not working
**Solution**:
1. Verify Seaport contracts are deployed (run verification script)
2. Check token approvals
3. Verify order signatures are valid
4. Check console for Seaport-specific errors

### Issue: Real-time updates not working
**Solution**:
1. Check WebSocket URL is configured
2. Check browser console for WebSocket errors
3. Verify firewall/proxy allows WebSocket connections
4. Application should fall back to HTTP polling

---

## Additional Resources

- Arbitrum Sepolia Explorer: https://sepolia.arbiscan.io
- Arbitrum Sepolia Bridge: https://bridge.arbitrum.io/?destinationChain=arbitrum-sepolia
- Arbitrum Documentation: https://docs.arbitrum.io
- Seaport Documentation: https://docs.opensea.io/reference/seaport-overview
