# Frontend Integration Tests

Comprehensive testing suite for authentication and marketplace functionality.

## Quick Start

### 1. Run Marketplace Tests (New)

Open your browser console on the main app and run:

```javascript
await runMarketplaceTests();
```

Or use the interactive test runner:
- Open `__tests__/run-marketplace-tests.html` in your browser
- Click "Run All Tests"

### 1b. Run Marketplace E2E Tests (New)

Open your browser console on the main app and run:

```javascript
await runMarketplaceE2ETests();
```

Or use the interactive test runner:
- Open `__tests__/run-marketplace-e2e-tests.html` in your browser
- Click "Run All E2E Tests"

### 1c. Run Seaport Fuji Integration Tests (New)

Open your browser console on the main app and run:

```javascript
await runSeaportFujiTests();
```

Or use the interactive test runner:
- Open `__tests__/run-seaport-fuji-tests.html` in your browser
- Click "Run All Tests"

⚠️ **Note:** These tests require actual Fuji testnet setup with deployed contracts and test accounts.

### 2. Run Authentication Tests

```javascript
await runIntegrationTests();
```

Or use the interactive test runner:
- Open `__tests__/run-integration-tests.html` in your browser
- Click "Run All Tests"

### 3. Run Auth Flow Tests

```javascript
const tester = new AuthFlowTester();
await tester.runAllTests();
```

### 4. Manual Testing

Follow the step-by-step guide in [MANUAL_TESTING_GUIDE.md](./MANUAL_TESTING_GUIDE.md)

## Files

### Marketplace Tests (New)
- **marketplace-integration.test.ts** - Comprehensive marketplace service integration tests
- **marketplace-ui-components.test.ts** - UI component and user flow tests
- **marketplace-e2e.test.ts** - End-to-end tests for complete user flows
- **seaport-fuji-integration.test.ts** - Real Fuji testnet integration tests for Seaport
- **run-marketplace-tests.html** - Interactive browser-based marketplace test runner
- **run-marketplace-e2e-tests.html** - Interactive browser-based E2E test runner
- **run-seaport-fuji-tests.html** - Interactive browser-based Fuji integration test runner

### Authentication Tests
- **integration-test-suite.ts** - Comprehensive integration tests for auth architecture enhancement
- **run-integration-tests.html** - Interactive browser-based integration test runner
- **auth-flow-verification.ts** - Automated test suite with 6 comprehensive tests
- **run-auth-tests.html** - Interactive browser-based test runner

### Documentation
- **MANUAL_TESTING_GUIDE.md** - Detailed manual testing instructions
- **TEST_SUMMARY.md** - Complete test coverage summary
- **README.md** - This file

## Marketplace Test Scenarios

The marketplace integration test suite covers:

1. ✅ **Marketplace Service Initialization**
   - Service setup and configuration
   - Singleton pattern validation
   - Environment configuration handling

2. ✅ **Listing Management Methods**
   - Create listing functionality
   - Cancel listing functionality
   - Buy now functionality
   - Listing retrieval and display

3. ✅ **Offer Management Methods**
   - Make offer functionality
   - Cancel offer functionality
   - Accept offer functionality
   - Offer retrieval and sorting

4. ✅ **Trading Window Validation**
   - Trading window calculation
   - Time-based restrictions
   - Expiration handling

5. ✅ **Creator Token Balance Checks**
   - Balance verification
   - Token approval flow
   - Insufficient balance handling

6. ✅ **Query and Helper Methods**
   - Trade history retrieval
   - Market data queries
   - Helper function validation

7. ✅ **Error Handling and Recovery**
   - Error class implementation
   - User-friendly error messages
   - Suggested actions for recovery

8. ✅ **Real-Time Event Listening**
   - Event listener setup
   - Event handler callbacks
   - Cleanup on unmount

9. ✅ **Service Singleton Pattern**
   - Single instance management
   - Instance reset functionality

## Marketplace E2E Test Scenarios

The marketplace E2E test suite covers complete user flows:

1. ✅ **Complete Listing and Purchase Flow**
   - NFT owner creates listing
   - Buyer views listing
   - Buyer checks token balance
   - Buyer purchases NFT
   - Trade history is recorded
   - Platform fee is collected

2. ✅ **Complete Offer and Acceptance Flow**
   - Buyer checks token balance
   - Buyer makes offer
   - NFT owner views all offers
   - Owner accepts best offer
   - Trade is executed
   - Other offers are refunded

3. ✅ **Trading Window Expiration**
   - Trading window is active
   - Operations allowed during window
   - Window expires (meeting starts or 24h limit)
   - Operations blocked after expiration
   - Offer refunds become available

4. ✅ **Token Acquisition and Trading**
   - User checks token balance
   - Insufficient balance detected
   - User swaps AVAX for creator tokens
   - Balance is updated
   - User makes offer with acquired tokens
   - Tokens are approved and escrowed

5. ✅ **Multiple Concurrent Offers**
   - Multiple buyers make offers
   - Offers are sorted by amount
   - Owner accepts highest offer
   - Other offers are automatically cancelled
   - Escrowed tokens are refunded
   - Trade is executed with fee collection

## Marketplace UI Test Scenarios

1. ✅ **MarketplaceSection Component Rendering**
2. ✅ **Listing Flow UI Elements**
3. ✅ **Offer Flow UI Elements**
4. ✅ **Trading Window Display**
5. ✅ **Creator Token Information Display**
6. ✅ **Market Data and Analytics Display**
7. ✅ **Modal Components**
8. ✅ **Loading and Error States**
9. ✅ **Responsive Layout**

## Seaport Fuji Integration Test Scenarios

The Seaport Fuji integration test suite covers real on-chain interactions:

1. ✅ **Test 18.1: End-to-End Listing Creation**
   - Create test NFT on Fuji
   - List NFT with creator token price
   - Verify listing appears on-chain
   - Verify UI updates correctly

2. ✅ **Test 18.2: End-to-End Offer and Acceptance**
   - Create offer on test NFT
   - Verify token escrow
   - Accept offer as NFT owner
   - Verify NFT and token transfers

3. ✅ **Test 18.3: Buy Now Flow**
   - Create listing
   - Execute buy now as different user
   - Verify instant trade execution
   - Verify platform fees collected

4. ✅ **Test 18.4: Order Cancellation**
   - Create listing and offer
   - Cancel both orders
   - Verify on-chain cancellation
   - Verify UI updates

5. ✅ **Test 18.5: Trading Window Enforcement**
   - Create listing near window expiration
   - Wait for window to expire
   - Verify order becomes invalid
   - Verify UI shows expired status

⚠️ **Note:** These tests require:
- Deployed contracts on Fuji testnet
- Test accounts with Fuji AVAX
- Test NFTs and creator tokens
- Proper environment configuration

## Authentication Test Scenarios

The authentication integration test suite covers:

1. ✅ **Complete Authentication Flow End-to-End**
   - Full authentication lifecycle from wallet connection to backend auth
   - State transition validation
   - Atomic state updates verification

2. ✅ **Token Refresh Mechanism**
   - Automatic token refresh when expired
   - Graceful fallback handling
   - Token rotation strategy

3. ✅ **Error Recovery Scenarios**
   - Para SDK failures
   - Network failures
   - Graceful degradation

4. ✅ **Twitter Metadata Fetching**
   - Profile data fetching from Para linked accounts
   - Caching mechanism validation
   - Cache validity checks

5. ✅ **Wallet Balance Display**
   - Balance fetching from Avalanche RPC
   - USD conversion
   - Transaction count
   - Caching performance

6. ✅ **Logout Cleanup**
   - Complete cleanup of sensitive data
   - Token removal
   - Cache clearing
   - State reset verification

## Auth Flow Test Scenarios

1. ✅ Fresh Login Flow
2. ✅ Page Reload with Valid Session
3. ✅ Token Expiration Scenario
4. ✅ Para SDK Failure Scenario
5. ✅ UI Flickering Prevention
6. ✅ Initialization Timing

## Requirements Coverage

### Marketplace Tests Cover:
- Requirements 1.1-1.5: Time-Restricted Trading Window
- Requirements 2.1-2.5: Creator Token as Exclusive Payment
- Requirements 3.1-3.5: NFT Listing Management
- Requirements 4.1-4.5: Offer Management
- Requirements 5.1-5.5: Offer Acceptance and Trade Execution
- Requirements 6.1-6.4: Buy Now Functionality
- Requirements 7.1-7.5: Creator Token Acquisition Flow
- Requirements 8.1-8.5: Event Page Marketplace UI
- Requirements 9.1-9.5: Automatic Listing Cancellation
- Requirements 10.1-10.5: Offer Refund on Expiration
- Requirements 11.1-11.5: NFT Transfer Restrictions
- Requirements 12.1-12.5: Price Discovery and Market Data
- Requirements 13.1-13.5: Creator Token Balance Verification
- Requirements 14.1-14.4: Marketplace Fee Structure
- Requirements 15.1-15.5: Multi-Offer Management

### Authentication Tests Cover:
- Requirements 1.1-1.5: Streamlined Authentication Flow
- Requirements 2.1-2.5: Unified State Management
- Requirements 3.1-3.5: Backend Integration
- Requirements 4.1-4.4: Twitter Profile Integration
- Requirements 5.1-5.5: Wallet Balance and Transaction Data
- Requirements 6.1-6.4: Error Handling and Recovery
- Requirements 8.1-8.3: Security and Privacy

### Auth Flow Tests Cover:
- Requirements 1.1-1.5: Accurate Authentication State Display
- Requirements 2.1-2.5: Synchronous State Updates
- Requirements 3.1-3.5: Reliable isLoggedIn Computation
- Requirements 4.1-4.5: Loading State Management
- Requirements 5.1-5.5: Para SDK Integration Timing
- Requirements 6.1-6.5: State Persistence and Recovery
- Requirements 7.1-7.5: Error Handling and Fallback

## Performance Targets

- Cache Restoration: < 100ms
- Token Refresh: < 1000ms
- Twitter Metadata Fetch: < 2000ms
- Wallet Balance Fetch: < 1000ms
- Cached Wallet Fetch: < 50ms
- Logout Cleanup: < 100ms

## Running Tests

### Browser Console Method

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open the app in your browser

3. Open browser console (F12)

4. Run marketplace tests:
   ```javascript
   await runMarketplaceTests();
   ```

5. Or run authentication tests:
   ```javascript
   await runIntegrationTests();
   ```

### Interactive Test Runner Method

#### Marketplace Tests
1. Start the development server
2. Navigate to `http://localhost:3000/__tests__/run-marketplace-tests.html`
3. Click "Run All Tests" or select specific test suites
4. Review results in the UI

#### Authentication Tests
1. Start the development server
2. Navigate to `http://localhost:3000/__tests__/run-integration-tests.html`
3. Click "Run All Tests"
4. Review results in the UI

## Support

For issues or questions, refer to:
- [MANUAL_TESTING_GUIDE.md](./MANUAL_TESTING_GUIDE.md) for testing instructions
- [TEST_SUMMARY.md](./TEST_SUMMARY.md) for complete test documentation
