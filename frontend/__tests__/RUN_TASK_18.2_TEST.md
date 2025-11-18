# How to Run Task 18.2 Test: Offer and Acceptance Verification

## Quick Start

### Option 1: Browser Console (Recommended)

1. Start the development server:
```bash
npm run dev
```

2. Open browser and navigate to any page

3. Open browser console (F12)

4. Run the test:
```javascript
// Import and run the test
import('/path/to/__tests__/offer-acceptance-verification.ts').then(module => {
  const suite = new module.OfferAcceptanceTestSuite();
  suite.runTest().then(result => {
    console.log('Test completed:', result);
  });
});

// Or use the convenience function
window.runOfferAcceptanceTest();
```

### Option 2: Node.js Script

Create a test runner script:

```javascript
// test-runner.js
const { OfferAcceptanceTestSuite } = require('./__tests__/offer-acceptance-verification.ts');

async function runTest() {
  const suite = new OfferAcceptanceTestSuite();
  const result = await suite.runTest();
  
  console.log('\n=== Test Result ===');
  console.log('Passed:', result.passed);
  console.log('Duration:', result.duration, 'ms');
  console.log('Summary:', result.summary);
  
  process.exit(result.passed ? 0 : 1);
}

runTest();
```

Then run:
```bash
node test-runner.js
```

### Option 3: Integration Test Suite

The test is also integrated into the main Seaport Fuji integration test suite:

```javascript
// In browser console or test environment
import('/path/to/__tests__/seaport-fuji-integration.test.ts').then(module => {
  const suite = new module.SeaportFujiIntegrationTestSuite();
  suite.test18_2_EndToEndOfferAndAcceptance();
});

// Or run all tests
window.runSeaportFujiTests();
```

## Configuration

### Environment Variables

Set these in `.env.local`:

```bash
# Required for real transactions
NEXT_PUBLIC_MEETING_AUCTION_ADDRESS=0x...
NEXT_PUBLIC_TEST_CREATOR_TOKEN_ADDRESS=0x...
NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT=0x...

# Test accounts
TEST_NFT_OWNER_ADDRESS=0x...
TEST_BUYER_ADDRESS=0x...

# Network
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

### Custom Configuration

You can pass custom configuration to the test:

```javascript
const customConfig = {
  testTokenId: '2',
  offerAmount: '100',
  buyerAddress: '0x...',
  nftOwnerAddress: '0x...'
};

const suite = new OfferAcceptanceTestSuite(customConfig);
await suite.runTest();
```

## Test Steps

The test performs 10 verification steps:

1. ✅ Verify buyer has creator tokens
2. ✅ Check Seaport approval for tokens
3. ✅ Verify NFT ownership
4. ✅ Simulate offer creation
5. ✅ Verify token escrow mechanism
6. ✅ Simulate offer acceptance
7. ✅ Verify NFT transfer logic
8. ✅ Verify token transfer and platform fee
9. ✅ Verify Seaport contract accessibility
10. ✅ Verify SeaportService integration

## Expected Output

```
🧪 TASK 18.2: End-to-End Offer and Acceptance Verification
================================================================================

💰 Step 1: Verify buyer has creator tokens...
✅ Verify buyer token balance: Buyer has 100 TOKEN (required: 80)

🔐 Step 2: Check Seaport approval for tokens...
✅ Check token approval: Tokens approved: 100 (required: 80)

... (more steps)

================================================================================
📊 TEST SUMMARY: Task 18.2 - Offer and Acceptance
================================================================================
Status: ✅ PASSED
Duration: 1234ms
Steps: 10/10 steps passed
```

## Troubleshooting

### Missing Configuration

If you see warnings about missing configuration:
```
⚠️  Missing configuration:
   - NEXT_PUBLIC_MEETING_AUCTION_ADDRESS
   - Test buyer address
```

The test will run in validation mode (structure checks only). To run with real contract checks, configure the missing variables.

### RPC Connection Issues

If you see RPC connection errors:
- Check your internet connection
- Verify NEXT_PUBLIC_FUJI_RPC_URL is correct
- Try alternative RPC endpoints

### Contract Not Found

If contracts are not found:
- Verify contract addresses are correct
- Ensure contracts are deployed on Fuji testnet
- Check network configuration

## Real Transaction Execution

To execute actual offer and acceptance transactions:

### Step 1: Create Offer (as Buyer)

```typescript
import { SeaportService } from '@/lib/seaport-service';

// Connect Para wallet
const paraClient = await connectParaWallet();

// Initialize service
const service = new SeaportService();
await service.initialize(paraClient, accountData);

// Create offer
const orderHash = await service.createOffer({
  nftContract: '0x...',
  tokenId: '1',
  amount: '80',
  creatorToken: '0x...',
  expirationTime: Math.floor(Date.now() / 1000) + 86400,
  buyerAddress: '0x...'
});

console.log('Offer created:', orderHash);
```

### Step 2: Accept Offer (as NFT Owner)

```typescript
// Connect Para wallet with NFT owner account
const paraClient = await connectParaWallet();

// Initialize service
const service = new SeaportService();
await service.initialize(paraClient, accountData);

// Accept offer
const receipt = await service.acceptOffer(orderHash);
console.log('Offer accepted:', receipt.transactionHash);
```

## Monitoring

Monitor transactions on Snowtrace:
- Fuji Testnet: https://testnet.snowtrace.io/tx/{transactionHash}

## Support

For issues or questions:
1. Check the implementation summary: `TASK_18.2_IMPLEMENTATION_SUMMARY.md`
2. Review the test file: `offer-acceptance-verification.ts`
3. Check Seaport integration tests: `seaport-fuji-integration.test.ts`
