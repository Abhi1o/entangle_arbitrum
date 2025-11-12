# Authentication Flow Tests

Comprehensive testing suite for the authentication architecture enhancement.

## Quick Start

### 1. Run Integration Tests (Recommended)

Open your browser console on the main app and run:

```javascript
await runIntegrationTests();
```

Or use the interactive test runner:
- Open `__tests__/run-integration-tests.html` in your browser
- Click "Run All Tests"

### 2. Run Auth Flow Tests

```javascript
const tester = new AuthFlowTester();
await tester.runAllTests();
```

### 3. Manual Testing

Follow the step-by-step guide in [MANUAL_TESTING_GUIDE.md](./MANUAL_TESTING_GUIDE.md)

## Files

### Integration Tests (New)
- **integration-test-suite.ts** - Comprehensive integration tests for auth architecture enhancement
- **run-integration-tests.html** - Interactive browser-based integration test runner

### Auth Flow Tests
- **auth-flow-verification.ts** - Automated test suite with 6 comprehensive tests
- **run-auth-tests.html** - Interactive browser-based test runner

### Documentation
- **MANUAL_TESTING_GUIDE.md** - Detailed manual testing instructions
- **TEST_SUMMARY.md** - Complete test coverage summary
- **README.md** - This file

## Integration Test Scenarios

The new integration test suite covers:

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

### Integration Tests Cover:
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

4. Run integration tests:
   ```javascript
   await runIntegrationTests();
   ```

### Interactive Test Runner Method

1. Start the development server

2. Navigate to `http://localhost:3000/__tests__/run-integration-tests.html`

3. Click "Run All Tests"

4. Review results in the UI

## Support

For issues or questions, refer to:
- [MANUAL_TESTING_GUIDE.md](./MANUAL_TESTING_GUIDE.md) for testing instructions
- [TEST_SUMMARY.md](./TEST_SUMMARY.md) for complete test documentation
