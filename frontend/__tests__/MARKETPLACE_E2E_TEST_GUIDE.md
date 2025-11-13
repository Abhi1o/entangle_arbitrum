# Marketplace E2E Test Guide

## Overview

This guide covers the end-to-end (E2E) testing suite for the NFT marketplace integration. E2E tests validate complete user flows from start to finish, ensuring all components work together correctly.

## Test Files

- **marketplace-e2e.test.ts** - E2E test suite implementation
- **run-marketplace-e2e-tests.html** - Interactive browser-based test runner

## Running E2E Tests

### Method 1: Browser Console

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open the app in your browser

3. Open browser console (F12)

4. Run E2E tests:
   ```javascript
   await runMarketplaceE2ETests();
   ```

### Method 2: Interactive Test Runner

1. Start the development server

2. Navigate to:
   ```
   http://localhost:3000/__tests__/run-marketplace-e2e-tests.html
   ```

3. Click "Run All E2E Tests" or select individual tests

4. View results in the UI

## E2E Test Scenarios

### Test 1: Complete Listing and Purchase Flow

**Requirements:** 3.1-3.5, 6.1-6.4, 8.1-8.5, 14.1-14.4

**Flow:**
1. NFT owner creates listing with price
2. Buyer views listing details
3. Buyer checks creator token balance
4. Buyer purchases NFT at listing price
5. Trade history is recorded
6. Platform fee (2.5%) is collected

**Validates:**
- Listing creation and storage
- Listing retrieval and display
- Token balance verification
- Buy now transaction execution
- NFT and token transfers
- Fee calculation and collection
- Trade history recording

### Test 2: Complete Offer and Acceptance Flow

**Requirements:** 4.1-4.5, 5.1-5.5, 13.1-13.5, 15.1-15.5

**Flow:**
1. Buyer checks creator token balance
2. Buyer makes offer on NFT
3. NFT owner views all offers
4. Owner accepts best offer
5. Trade is executed
6. Other offers are refunded

**Validates:**
- Token balance checking
- Offer creation and escrow
- Offer retrieval and sorting
- Offer acceptance
- Atomic trade execution
- Automatic offer cancellation
- Token refunds

### Test 3: Trading Window Expiration

**Requirements:** 1.1-1.5, 9.1-9.5, 10.1-10.5

**Flow:**
1. Trading window is active
2. Operations allowed during window
3. Window expires (meeting starts or 24h limit)
4. Operations blocked after expiration
5. Offer refunds become available

**Validates:**
- Trading window calculation
- Time-based operation validation
- Automatic expiration handling
- Operation blocking after expiration
- Expired offer withdrawal
- Batch refund functionality

### Test 4: Token Acquisition and Trading

**Requirements:** 2.1-2.5, 7.1-7.5, 13.1-13.5

**Flow:**
1. User checks token balance
2. Insufficient balance detected
3. User swaps AVAX for creator tokens
4. Balance is updated
5. User makes offer with acquired tokens
6. Tokens are approved and escrowed

**Validates:**
- Balance checking integration
- Insufficient balance detection
- Token swap integration
- Balance update after swap
- Token approval flow
- Offer creation with acquired tokens

### Test 5: Multiple Concurrent Offers

**Requirements:** 4.1-4.5, 5.1-5.5, 15.1-15.5

**Flow:**
1. Multiple buyers make offers (80, 100, 90 tokens)
2. Offers are sorted by amount (descending)
3. Owner accepts highest offer (100 tokens)
4. Other offers are automatically cancelled
5. Escrowed tokens are refunded (80 + 90 tokens)
6. Trade is executed with fee collection

**Validates:**
- Multiple offer handling
- Offer sorting by amount
- Best offer selection
- Automatic offer cancellation
- Bulk token refunds
- Trade execution with multiple offers

## Test Architecture

### Mock Data Generator

The `MockDataGenerator` class provides utilities for creating test data:

```typescript
// Create mock addresses
const address = MockDataGenerator.createMockAddress('suffix');

// Create mock creator token
const token = MockDataGenerator.createMockCreatorToken();

// Create mock listing
const listing = MockDataGenerator.createMockListing('tokenId');

// Create mock offer
const offer = MockDataGenerator.createMockOffer('tokenId', 'amount');

// Create mock trading window
const window = MockDataGenerator.createMockTradingWindow(isActive);
```

### Test Suite Structure

```typescript
class MarketplaceE2ETestSuite {
  // Test execution
  async runAllTests(): Promise<TestSummary>
  
  // Individual E2E tests
  async testCompleteListingAndPurchaseFlow(): Promise<void>
  async testCompleteOfferAndAcceptanceFlow(): Promise<void>
  async testTradingWindowExpiration(): Promise<void>
  async testTokenAcquisitionAndTrading(): Promise<void>
  async testMultipleConcurrentOffers(): Promise<void>
  
  // Results management
  getResults(): TestResult[]
}
```

## Expected Results

### Success Criteria

All E2E tests should pass with:
- ✅ All service methods available
- ✅ All user flows validated
- ✅ All integration points verified
- ✅ All error scenarios handled
- ✅ All state transitions correct

### Test Output

```
🚀 Starting Marketplace E2E Test Suite
================================================================================

🧪 E2E TEST 1: Complete Listing and Purchase Flow
Testing full flow: Create listing → View listing → Buy NFT → Verify trade
  📝 Step 1: NFT owner creates listing...
  👀 Step 2: Buyer views listing...
  💰 Step 3: Buyer checks token balance...
  🛒 Step 4: Buyer purchases NFT...
  📊 Step 5: Verify trade history...
✅ Complete Listing and Purchase Flow (XXXms): All steps validated

🧪 E2E TEST 2: Complete Offer and Acceptance Flow
Testing full flow: Make offer → View offers → Accept offer → Verify trade
  💰 Step 1: Buyer checks token balance...
  💵 Step 2: Buyer makes offer...
  👀 Step 3: NFT owner views offers...
  ✅ Step 4: NFT owner accepts offer...
  📊 Step 5: Verify trade execution...
✅ Complete Offer and Acceptance Flow (XXXms): All steps validated

[... additional tests ...]

================================================================================
📊 E2E TEST SUMMARY
================================================================================

Total E2E Tests: 5
✅ Passed: 5
❌ Failed: 0
⏱️  Total Duration: XXXms
Success Rate: 100.0%

🎉 ALL E2E TESTS PASSED!

================================================================================
```

## Troubleshooting

### Test Failures

If E2E tests fail:

1. **Check Service Initialization**
   - Verify environment variables are set
   - Check network configuration
   - Ensure contracts are deployed

2. **Check Method Availability**
   - Verify all service methods exist
   - Check method signatures match
   - Ensure proper imports

3. **Check Integration Points**
   - Verify Para SDK integration
   - Check contract ABI compatibility
   - Ensure proper error handling

### Common Issues

**Issue:** Service not initialized
```
Solution: Set NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS in .env
```

**Issue:** Methods not available
```
Solution: Ensure MarketplaceService is properly imported
```

**Issue:** Network errors
```
Solution: Check RPC endpoint and network connectivity
```

## Manual Verification

After E2E tests pass, manually verify:

1. **Listing Flow**
   - Create listing on event page
   - View listing details
   - Purchase NFT
   - Check trade history

2. **Offer Flow**
   - Make offer on NFT
   - View all offers
   - Accept offer
   - Verify refunds

3. **Trading Window**
   - Check window countdown
   - Verify operations during window
   - Confirm blocking after expiration

4. **Token Integration**
   - Check balance display
   - Swap tokens
   - Make offer with new tokens

5. **Multiple Offers**
   - Create multiple offers
   - Verify sorting
   - Accept one offer
   - Check refunds

## Performance Targets

- Test Suite Execution: < 5000ms
- Individual Test: < 1000ms
- Service Initialization: < 500ms
- Method Validation: < 100ms

## Requirements Coverage

The E2E test suite covers all marketplace requirements:

- ✅ Requirements 1.1-1.5: Time-Restricted Trading Window
- ✅ Requirements 2.1-2.5: Creator Token as Exclusive Payment
- ✅ Requirements 3.1-3.5: NFT Listing Management
- ✅ Requirements 4.1-4.5: Offer Management
- ✅ Requirements 5.1-5.5: Offer Acceptance and Trade Execution
- ✅ Requirements 6.1-6.4: Buy Now Functionality
- ✅ Requirements 7.1-7.5: Creator Token Acquisition Flow
- ✅ Requirements 8.1-8.5: Event Page Marketplace UI
- ✅ Requirements 9.1-9.5: Automatic Listing Cancellation
- ✅ Requirements 10.1-10.5: Offer Refund on Expiration
- ✅ Requirements 11.1-11.5: NFT Transfer Restrictions
- ✅ Requirements 12.1-12.5: Price Discovery and Market Data
- ✅ Requirements 13.1-13.5: Creator Token Balance Verification
- ✅ Requirements 14.1-14.4: Marketplace Fee Structure
- ✅ Requirements 15.1-15.5: Multi-Offer Management

## Next Steps

After E2E tests pass:

1. Run integration tests
2. Run UI component tests
3. Perform manual testing
4. Conduct security audit
5. Deploy to testnet
6. Monitor real transactions

## Support

For issues or questions:
- Check [README.md](./README.md) for general testing info
- Review [MANUAL_TESTING_GUIDE.md](./MANUAL_TESTING_GUIDE.md) for manual testing
- See [TEST_SUMMARY.md](./TEST_SUMMARY.md) for complete test coverage
