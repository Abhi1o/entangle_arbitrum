# Quick Start: Manual Testing

## 🚀 Start Testing in 3 Steps

### Step 1: Verify Configuration
```bash
cd frontend
npx tsx scripts/verify-arbitrum-migration.ts
```
**Expected:** All checks pass ✅

### Step 2: Start Development Server
```bash
cd frontend
./scripts/start-manual-testing.sh
```
**Or manually:**
```bash
npm run dev
```

### Step 3: Test the Application
Open http://localhost:3000 and follow the testing guide.

---

## 📋 What to Test

### Critical Tests (Must Complete)

1. **Auction Creation** - Create an auction, verify it goes to Arbitrum Sepolia
2. **Bidding** - Place a bid, verify transaction on Arbitrum Sepolia
3. **Marketplace Listing** - Create a listing using Seaport
4. **Marketplace Offer** - Make an offer using Seaport
5. **Error Handling** - Test with wrong network, verify error messages

### Verification Points

For each test, verify:
- ✅ Transaction submitted to Chain ID **421614**
- ✅ Transaction link opens **Arbiscan Sepolia**
- ✅ Gas costs are low (L2 benefits)
- ✅ Transactions confirm quickly (~0.25s)

---

## 🔧 Wallet Setup

### Add Arbitrum Sepolia Network

| Setting | Value |
|---------|-------|
| Network Name | Arbitrum Sepolia |
| RPC URL | https://sepolia-rollup.arbitrum.io/rpc |
| Chain ID | 421614 |
| Currency Symbol | ETH |
| Block Explorer | https://sepolia.arbiscan.io |

### Get Test ETH

1. Get Sepolia ETH: https://sepoliafaucet.com/
2. Bridge to Arbitrum Sepolia: https://bridge.arbitrum.io/?destinationChain=arbitrum-sepolia

---

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| `MANUAL_TESTING_GUIDE.md` | Detailed step-by-step testing instructions |
| `MANUAL_TESTING_RESULTS.md` | Template for recording test results |
| `TASK_8_MANUAL_TESTING_SETUP.md` | Complete setup and troubleshooting guide |
| `MANUAL_TESTING_SUMMARY.md` | Summary of what was prepared |

---

## ✅ Pre-Flight Checklist

Before starting manual testing:

- [ ] Wallet installed (MetaMask or compatible)
- [ ] Arbitrum Sepolia network added to wallet
- [ ] Test ETH available in wallet
- [ ] Verification script passed all checks
- [ ] Development server running
- [ ] Testing guide open for reference
- [ ] Results template ready for recording

---

## 🆘 Quick Troubleshooting

### "Wrong network" error
1. Disconnect wallet
2. Switch to Arbitrum Sepolia (Chain ID: 421614)
3. Reconnect wallet
4. Refresh page

### Transactions failing
1. Check wallet has ETH
2. Verify on Arbitrum Sepolia network
3. Check console for errors
4. Try increasing gas limit

### Marketplace not working
1. Run verification script
2. Check token approvals
3. Verify Seaport contracts deployed
4. Check console for Seaport errors

---

## 📊 Expected Results

### Network Configuration
- Chain ID: **421614**
- Network: **Arbitrum Sepolia**
- Explorer: **https://sepolia.arbiscan.io**

### Contract Addresses
- Meeting Auction: `0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486`
- Pool Manager: `0x75051050c53D69d6f238dD23b42Ca5Eb37cc4E99`
- Token Factory: `0x603D8193Bd2502991Bea5f0779224530fE6602bE`
- Seaport: `0x0000000000000068F116a894984e2DB1123eB395`

### Performance
- Gas Price: ~0.00000002 ETH
- Confirmation Time: ~0.25 seconds
- Transaction Links: Open Arbiscan Sepolia

---

## 🎯 Success Criteria

Testing is successful when:

✅ All auctions created on Arbitrum Sepolia  
✅ All bids placed on Arbitrum Sepolia  
✅ All marketplace orders on Arbitrum Sepolia  
✅ All transaction links open Arbiscan Sepolia  
✅ Error messages clear and helpful  
✅ No console errors during normal operation  

---

## 📝 Recording Results

As you test, record in `MANUAL_TESTING_RESULTS.md`:
- Transaction hashes
- Block numbers
- Gas costs
- Any issues found
- Screenshots (optional)

---

## ⏭️ After Testing

1. Complete all test scenarios
2. Fill out results template
3. Document any issues
4. Provide sign-off
5. Proceed to Task 9

---

**Need Help?** See `MANUAL_TESTING_GUIDE.md` for detailed instructions.

**Ready to Start?** Run: `./scripts/start-manual-testing.sh`
