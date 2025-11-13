# Marketplace Integration Tests Guide

Complete guide for running and understanding the marketplace integration tests.

## Overview

The marketplace integration test suite provides comprehensive testing for the NFT marketplace functionality, covering:

- **Service Layer Tests**: MarketplaceService initialization, methods, and error handling
- **UI Component Tests**: Component rendering, user interactions, and state management
- **User Flow Tests**: Complete workflows for listing, offering, and buying NFTs
- **Error Handling Tests**: Edge cases, validation, and recovery scenarios

## Test Files

### 1. marketplace-integration.test.ts

**Purpose**: Tests the MarketplaceService class and all marketplace operations.

**Test Coverage**:
- ✅ Service initialization and configuration
- ✅ Listing management (create, cancel, buy now, get listing)
- ✅ Offer management (make, cancel, accept, get offers)
- ✅ Trading window validation and calculation
- ✅ Creator token balance checks and approvals
- ✅ Trade history and market data queries
- ✅ Error handling with MarketplaceError class
- ✅ Real-time event listening setup and cleanup
- ✅ Singleton pattern implementation

**Requirements Covered**: All marketplace requirements (1.1-15.5)

### 2. marketplace-ui-components.test.ts

**Purpose**: Tests UI components, rendering, and user interactions.

**Test Coverage**:
- ✅ MarketplaceSection component structure
- ✅ Listing flow UI elements (buttons, forms, modals)
- ✅ Offer flow UI elements (offer table, accept buttons)
- ✅ Trading window countdown display
- ✅ Creator token information display
- ✅ Market data and analytics display
- ✅ Modal components (ListForSale, MakeOffer, BuyNow, AcceptOffer)
- ✅ Loading and error state indicators
- ✅ Responsive layout and mobile compatibility

**Requirements Covered**: UI requirements (8.1-8.5, 14.1-14.4)

### 3. run-marketplace-tests.html

**Purpose**: Interactive browser-based test runner with visual results.

**Features**:
- Run all tests or specific test suites
- Visual test results with pass/fail indicators
- Test duration tracking
- Detailed error messages and debugging info
- Tabbed interface for different test categories
- Real-time progress indicators

## Running the Tests

### Method 1: Browser Console (Quick)

1. Start the development server:
   ```bash
   cd frontend
   npm run dev
   ```

2. Open your browser to `http://localhost:3000`

3. Open the browser console (F12 or Cmd+Option+I)

4. Run marketplace tests:
   ```javascript
   // Run all marketplace tests
   await runMarketplaceTests();
   
   // Or run specific test suites
   const serviceTests = new MarketplaceIntegrationTestSuite();
   await serviceTests.runAllTests();
   
   const uiTests = new MarketplaceUITestSuite();
   await uiTests.runAllTests();
   ```

### Method 2: Interactive Test Runner (Recommended)

1. Start the development server:
   ```bash
   cd frontend
   npm run dev
   ```

2. Navigate to the test runner:
   ```
   http://localhost:3000/__tests__/run-marketplace-tests.html
   ```

3. Use the interactive interface:
   - Click "Run All Tests" to run both service and UI tests
   - Click "Service Tests" to run only service layer tests
   - Click "UI Tests" to run only UI component tests
   - View results in real-time with visual indicators
   - Switch between tabs to see different test categories

### Method 3: On Event Page (Contextual)

1. Navigate to an event page with marketplace functionality:
   ```
   http://localhost:3000/event/[id]
   ```

2. Open browser console (F12)

3. Run tests in context:
   ```javascript
   // Run UI tests on the actual marketplace page
   await runMarketplaceUITests();
   ```

## Test Scenarios

### Service Layer Tests

#### Test 1: Marketplace Service Initialization
- **What it tests**: Service setup, configuration, and singleton pattern
- **Expected result**: Service initializes correctly or handles missing config gracefully
- **Requirements**: All requirements

#### Test 2: Listing Management Methods
- **What it tests**: createListing, cancelListing, buyNow, getListing methods
- **Expected result**: All methods are available and properly typed
- **Requirements**: 3.1, 3.2, 3.3, 3.4, 3.5, 6.1, 6.2, 6.3, 6.4

#### Test 3: Offer Management Methods
- **What it tests**: makeOffer, cancelOffer, acceptOffer, getOffers methods
- **Expected result**: All methods are available and properly typed
- **Requirements**: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5

#### Test 4: Trading Window Validation
- **What it tests**: getTradingWindow, isWithinTradingWindow methods
- **Expected result**: Trading window calculation and validation work correctly
- **Requirements**: 1.1, 1.2, 1.3, 1.4, 1.5, 9.1, 9.2, 9.3, 9.4, 9.5

#### Test 5: Creator Token Balance Checks
- **What it tests**: checkCreatorTokenBalance, approveCreatorTokens methods
- **Expected result**: Balance checks and token approvals work correctly
- **Requirements**: 13.1, 13.2, 13.3, 13.4, 13.5

#### Test 6: Query and Helper Methods
- **What it tests**: getTradeHistory and other query methods
- **Expected result**: Market data queries return correct format
- **Requirements**: 12.1, 12.2, 12.3, 12.4

#### Test 7: Error Handling and Recovery
- **What it tests**: MarketplaceError class, error codes, user messages
- **Expected result**: Errors are properly categorized with helpful messages
- **Requirements**: All requirements

#### Test 8: Real-Time Event Listening
- **What it tests**: setupEventListeners, removeEventListeners methods
- **Expected result**: Event listeners can be set up and cleaned up
- **Requirements**: 8.5, 12.4

#### Test 9: Service Singleton Pattern
- **What it tests**: getInstance, resetInstance methods
- **Expected result**: Only one instance exists, can be reset for testing
- **Requirements**: All requirements

### UI Component Tests

#### Test 1: MarketplaceSection Component Rendering
- **What it tests**: Main marketplace section structure and components
- **Expected result**: Marketplace components are present when on event page
- **Requirements**: 8.1, 8.2, 8.3, 8.4

#### Test 2: Listing Flow UI Elements
- **What it tests**: List for Sale, Cancel Listing, Buy Now buttons
- **Expected result**: Appropriate buttons are visible based on user role
- **Requirements**: 3.1, 3.2, 3.3, 3.4, 3.5, 8.2

#### Test 3: Offer Flow UI Elements
- **What it tests**: Make Offer, Accept Offer buttons and offers table
- **Expected result**: Offer UI elements are present and functional
- **Requirements**: 4.1, 4.2, 4.3, 4.4, 4.5, 8.3

#### Test 4: Trading Window Display
- **What it tests**: Countdown timer and trading window status
- **Expected result**: Trading window is displayed with time remaining
- **Requirements**: 1.5, 9.4, 9.5

#### Test 5: Creator Token Information Display
- **What it tests**: Token name, symbol, balance, and "Get Tokens" button
- **Expected result**: Token information is displayed correctly
- **Requirements**: 2.1, 2.2, 2.3, 2.4, 2.5, 7.1, 7.2, 7.3, 7.4, 7.5

#### Test 6: Market Data Display
- **What it tests**: Last sale price, highest offer, trade history
- **Expected result**: Market data is displayed when available
- **Requirements**: 12.1, 12.2, 12.3, 12.4, 12.5

#### Test 7: Modal Components
- **What it tests**: Modal dialogs for listing, offering, buying
- **Expected result**: Modals have proper structure with forms and buttons
- **Requirements**: 8.2, 8.3, 14.4

#### Test 8: Loading and Error States
- **What it tests**: Loading spinners and error messages
- **Expected result**: Loading and error states are properly displayed
- **Requirements**: All requirements

#### Test 9: Responsive Layout
- **What it tests**: Mobile, tablet, and desktop layouts
- **Expected result**: Layout adapts to different screen sizes
- **Requirements**: 14.1, 14.2, 14.3

## Understanding Test Results

### Success Indicators

✅ **Green checkmark**: Test passed successfully
- All assertions passed
- No errors thrown
- Expected behavior confirmed

### Failure Indicators

❌ **Red X**: Test failed
- Assertion failed
- Error thrown
- Unexpected behavior

### Test Result Details

Each test result includes:
- **Test Name**: Descriptive name of what was tested
- **Status**: Pass or fail indicator
- **Message**: Description of the result
- **Duration**: Time taken to run the test (in milliseconds)
- **Details**: Additional debugging information (when available)

### Common Test Outcomes

#### "Service not initialized - skipping test"
- **Meaning**: Environment variables not configured
- **Expected**: Normal in test environment without full setup
- **Action**: No action needed, this is expected behavior

#### "Not in browser environment - skipping DOM tests"
- **Meaning**: Tests require browser DOM
- **Expected**: Normal when running outside browser
- **Action**: Run tests in browser console or test runner

#### "No marketplace components found"
- **Meaning**: Not on a page with marketplace
- **Expected**: Normal when not viewing event page
- **Action**: Navigate to event page to test UI components

## Troubleshooting

### Tests Not Running

**Problem**: `runMarketplaceTests is not defined`

**Solution**:
1. Make sure you're on a page that loads the test files
2. Check browser console for import errors
3. Verify development server is running

### Import Errors

**Problem**: `Failed to load test suites`

**Solution**:
1. Ensure you're running from a development server (not file://)
2. Check that test files exist in `__tests__` directory
3. Verify TypeScript compilation is working

### Environment Configuration

**Problem**: Tests fail with "NOT_INITIALIZED" error

**Solution**:
1. This is expected if environment variables aren't set
2. Tests should handle this gracefully
3. For full testing, configure `.env.local` with:
   ```
   NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0x...
   ```

### UI Tests Not Finding Elements

**Problem**: UI tests report "No elements found"

**Solution**:
1. Navigate to an event page with marketplace
2. Ensure marketplace section is rendered
3. Check that trading window is active
4. Verify you're connected with a wallet

## Best Practices

### When to Run Tests

1. **After Code Changes**: Run relevant test suite
2. **Before Committing**: Run all tests
3. **During Development**: Run specific tests frequently
4. **Before Deployment**: Full test suite with manual verification

### Test-Driven Development

1. Write tests for new features first
2. Implement feature to pass tests
3. Refactor while keeping tests green
4. Add edge case tests as needed

### Debugging Failed Tests

1. Read the error message carefully
2. Check the test details for context
3. Run the specific test in isolation
4. Add console.log statements if needed
5. Use browser debugger to step through code

## Performance Targets

- **Service Initialization**: < 100ms
- **Method Availability Checks**: < 10ms per test
- **Error Handling Tests**: < 50ms
- **UI Component Detection**: < 100ms
- **Full Test Suite**: < 2000ms

## Contributing

### Adding New Tests

1. Identify the requirement being tested
2. Create a descriptive test method
3. Follow existing test patterns
4. Include proper error handling
5. Add documentation comments
6. Update this guide

### Test Naming Convention

```typescript
async testFeatureNameScenario(): Promise<void> {
  console.log('\n🧪 TEST X: Feature Name Scenario');
  console.log('Testing specific aspect of feature');
  // Test implementation
}
```

### Recording Results

```typescript
this.recordResult(
  'Test Name',
  passed,
  'Descriptive message',
  duration,
  { additionalDetails: 'if needed' }
);
```

## Support

For issues or questions:
- Check this guide first
- Review test output and error messages
- Check the main README.md
- Review the spec requirements documents
- Ask in team chat or create an issue

## Related Documentation

- [Main Test README](./README.md)
- [Marketplace Requirements](../.kiro/specs/opensea-nft-marketplace-integration/requirements.md)
- [Marketplace Design](../.kiro/specs/opensea-nft-marketplace-integration/design.md)
- [Marketplace Tasks](../.kiro/specs/opensea-nft-marketplace-integration/tasks.md)
