# Fuji Integration Tests - Quick Start

## 🚀 Quick Start (5 minutes)

### Option 1: Run Tests in Validation Mode (No Setup Required)

```bash
# Start dev server
npm run dev

# Open test runner
http://localhost:3000/__tests__/run-seaport-fuji-tests.html

# Click "Run All Tests"
```

Tests will run in **validation mode** and show you what would be tested with proper setup.

### Option 2: Run Tests with Real Transactions (Requires Setup)

#### Prerequisites Checklist

- [ ] Fuji AVAX in test accounts (get from https://faucet.avax.network/)
- [ ] MeetingAuction contract deployed on Fuji
- [ ] Creator Token contract deployed on Fuji
- [ ] Test NFT minted to seller account
- [ ] Creator tokens minted to buyer account
- [ ] Seaport approved on MeetingAuction contract
- [ ] Environment variables configured

#### Quick Setup Commands

```bash
# 1. Deploy contracts (if not already deployed)
cd contracts
npx hardhat run scripts/deploy-meeting-auction.js --network fuji
npx hardhat run scripts/deploy-creator-token.js --network fuji

# 2. Mint test assets
npx hardhat run scripts/mint-test-nft.js --network fuji
npx hardhat run scripts/mint-test-tokens.js --network fuji

# 3. Approve Seaport
npx hardhat run scripts/approve-seaport-marketplace.js --network fuji

# 4. Configure environment
cd ../frontend
cp .env.example .env.local
# Edit .env.local with your contract addresses

# 5. Run tests
npm run dev
# Open http://localhost:3000/__tests__/run-seaport-fuji-tests.html
```

## 📋 Environment Variables

Add to `frontend/.env.local`:

```bash
# Contract Addresses (Fuji)
NEXT_PUBLIC_MEETING_AUCTION_ADDRESS=0x...
NEXT_PUBLIC_TEST_CREATOR_TOKEN_ADDRESS=0x...
NEXT_PUBLIC_SEAPORT_ADDRESS=0x0000000000000068F116a894984e2DB1123eB395

# Platform Fee
NEXT_PUBLIC_PLATFORM_FEE_BPS=250
NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT=0x...

# RPC (optional - defaults provided)
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

## 🧪 Test Scenarios

| Test | What It Tests | Transactions |
|------|--------------|--------------|
| 18.1 | Listing Creation | 2 |
| 18.2 | Offer & Acceptance | 3 |
| 18.3 | Buy Now | 2 |
| 18.4 | Cancellation | 2 |
| 18.5 | Trading Window | 1 |

## 🎯 Running Individual Tests

### From Browser Console

```javascript
// Run all tests
await runSeaportFujiTests();

// Run with custom config
await runSeaportFujiTests({
  testTokenId: '1',
  sellerAddress: '0x...',
  buyerAddress: '0x...'
});
```

### From Test Runner UI

1. Open `run-seaport-fuji-tests.html`
2. Click individual test buttons:
   - "Test 18.1: Listing Creation"
   - "Test 18.2: Offer & Acceptance"
   - "Test 18.3: Buy Now"
   - "Test 18.4: Cancellation"
   - "Test 18.5: Trading Window"

## 🔍 Monitoring Tests

### View Transactions

All transactions appear on Fuji Snowtrace:
- https://testnet.snowtrace.io/tx/{txHash}

### Check Contract State

```javascript
// In browser console
const meetingAuction = await ethers.getContractAt(
  'MeetingAuction',
  process.env.NEXT_PUBLIC_MEETING_AUCTION_ADDRESS
);

// Check NFT owner
await meetingAuction.ownerOf(tokenId);

// Check trading window
await meetingAuction.getTradingWindowEnd(tokenId);
await meetingAuction.isWithinTradingWindow(tokenId);
```

## ⚠️ Common Issues

### "Insufficient AVAX for gas"
→ Get more from https://faucet.avax.network/

### "Contract not found"
→ Check contract addresses in `.env.local`

### "NFT not owned by seller"
→ Mint test NFT to seller account

### "Insufficient creator token balance"
→ Mint creator tokens to buyer account

### "Seaport not approved"
→ Run approval script: `npx hardhat run scripts/approve-seaport-marketplace.js --network fuji`

## 📚 Full Documentation

For complete setup instructions and troubleshooting:
- **Full Guide**: `SEAPORT_FUJI_TEST_GUIDE.md`
- **Test Summary**: `TASK_18_IMPLEMENTATION_SUMMARY.md`
- **General Tests**: `README.md`

## 💡 Tips

1. **Start with validation mode** - No setup required, see what tests do
2. **Use test runner UI** - Easier than console commands
3. **Monitor Snowtrace** - Watch transactions in real-time
4. **Reuse test assets** - Same NFT/tokens for multiple test runs
5. **Check gas costs** - Track AVAX usage per test

## 🎉 Success Criteria

Tests pass when:
- ✅ All 5 test scenarios complete
- ✅ Transactions confirmed on Fuji
- ✅ NFT and token transfers verified
- ✅ Platform fees collected correctly
- ✅ UI updates reflect on-chain state

## 🆘 Need Help?

1. Check `SEAPORT_FUJI_TEST_GUIDE.md` for detailed troubleshooting
2. Review test logs in browser console
3. Verify transactions on Snowtrace
4. Check contract deployment and configuration

---

**Quick Links**:
- Avalanche Faucet: https://faucet.avax.network/
- Fuji Snowtrace: https://testnet.snowtrace.io/
- Seaport Docs: https://docs.opensea.io/reference/seaport-overview
