# WebSocket Event Listening Test Suite

This directory contains comprehensive tests for the WebSocket event listening implementation.

## Test Structure

```
__tests__/
├── test-utils/                      # Test utilities and helpers
│   ├── mock-websocket-transport.ts  # Mock WebSocket transport
│   ├── test-helpers.ts              # Test helper functions
│   └── index.ts                     # Exports
├── connection-manager.test.ts       # Connection manager tests
├── event-listener-manager.test.ts   # Event listener manager tests
├── backward-compatibility.test.ts   # Backward compatibility tests
├── performance.test.ts              # Performance tests
├── manual-testing-scenarios.ts      # Manual test scenarios
├── MANUAL_TESTING_GUIDE.md         # Manual testing guide
└── README.md                        # This file
```

## Test Categories

### 1. Unit Tests

**Files**: 
- `connection-manager.test.ts`
- `event-listener-manager.test.ts`

**Purpose**: Test individual components in isolation

**Coverage**:
- Connection state management
- Event subscription management
- Error handling
- Health monitoring
- Reconnection logic

**Run**:
```bash
npm test -- connection-manager.test.ts
npm test -- event-listener-manager.test.ts
```

### 2. Backward Compatibility Tests

**File**: `backward-compatibility.test.ts`

**Purpose**: Ensure WebSocket implementation doesn't break existing functionality

**Coverage**:
- HTTP-only mode (no WebSocket URL)
- Feature flag support
- Existing API interface
- Mixed transport modes
- Migration path

**Requirements**: 10.1, 10.2, 10.3, 10.4, 10.5

**Run**:
```bash
npm test -- backward-compatibility.test.ts
```

### 3. Performance Tests

**File**: `performance.test.ts`

**Purpose**: Verify performance characteristics and resource usage

**Coverage**:
- Multiple concurrent event listeners (up to 50)
- Connection overhead
- Event latency
- Memory usage
- Stress tests

**Requirements**: 8.1, 8.2, 8.3, 8.4, 8.5

**Run**:
```bash
npm test -- performance.test.ts
```

### 4. Manual Testing Scenarios

**File**: `manual-testing-scenarios.ts`

**Purpose**: Automated manual tests with real WebSocket connections

**Coverage**:
- Normal WebSocket connection
- Disconnection and reconnection
- HTTP fallback activation
- WebSocket restoration
- Multiple event listeners
- Connection health monitoring

**Requirements**: 9.1, 9.2, 9.3, 9.4, 9.5

**Run**:
```typescript
import { runManualTests } from './lib/__tests__/manual-testing-scenarios';

const results = await runManualTests({
  wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
  httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
  contractAddress: '0x...',
  abi: [...],
});
```

## Test Utilities

### Mock WebSocket Transport

**File**: `test-utils/mock-websocket-transport.ts`

**Purpose**: Simulate WebSocket behavior without real network connections

**Features**:
- Connection/disconnection simulation
- Message sending/receiving
- Error simulation
- Configurable delays and failures

**Usage**:
```typescript
import { createMockWebSocketTransport } from './test-utils';

const mockTransport = createMockWebSocketTransport({
  connectionDelay: 100,
  shouldFailConnection: false,
});

await mockTransport.connect();
```

### Test Helpers

**File**: `test-utils/test-helpers.ts`

**Purpose**: Helper functions for common test scenarios

**Features**:
- Simulate disconnection
- Simulate reconnection
- Simulate connection failure
- Wait for connection state
- Assert connection metrics
- Create mock events

**Usage**:
```typescript
import { 
  simulateDisconnection,
  waitForConnectionState,
  assertConnectionMetrics 
} from './test-utils';

// Simulate disconnection
await simulateDisconnection(mockTransport, { delay: 1000 });

// Wait for reconnection
await waitForConnectionState(connectionManager, 'connected', 5000);

// Assert metrics
assertConnectionMetrics(connectionManager, {
  status: 'connected',
  reconnectAttempts: 0,
});
```

## Running Tests

### Run All Tests

```bash
npm test
```

### Run Specific Test File

```bash
npm test -- connection-manager.test.ts
```

### Run Tests in Watch Mode

```bash
npm test -- --watch
```

### Run Tests with Coverage

```bash
npm test -- --coverage
```

### Run Performance Tests Only

```bash
npm test -- performance.test.ts
```

## Test Requirements Mapping

### Connection State Tracking (Requirements: 5.1, 5.2, 5.3, 5.4)

**Tests**:
- `connection-manager.test.ts`: "should track connection state with timestamps"
- `connection-manager.test.ts`: "should track disconnection timestamps"
- `connection-manager.test.ts`: "should track reconnection attempts"

### Health Check Mechanism (Requirements: 5.1, 5.2, 5.3, 5.4, 5.5)

**Tests**:
- `connection-manager.test.ts`: "should provide connection metrics"
- `connection-manager.test.ts`: "should record activity to prevent stale detection"
- `connection-manager.test.ts`: "should format uptime correctly"

### Error Handling (Requirements: 6.1, 6.2, 6.3, 6.4, 6.5)

**Tests**:
- `connection-manager.test.ts`: "should track failure count"
- `event-listener-manager.test.ts`: Error handling in event handlers

### Performance Optimization (Requirements: 8.1, 8.2, 8.3, 8.4, 8.5)

**Tests**:
- `performance.test.ts`: "should handle 50 concurrent event listeners"
- `performance.test.ts`: "should enforce maximum concurrent listener limit"
- `performance.test.ts`: "should prevent duplicate subscriptions efficiently"
- `performance.test.ts`: "should cleanup resources properly"

### Testing and Validation (Requirements: 9.1, 9.2, 9.3, 9.4, 9.5)

**Tests**:
- `manual-testing-scenarios.ts`: All manual test scenarios
- Test utilities for simulating various scenarios

### Backward Compatibility (Requirements: 10.1, 10.2, 10.3, 10.4, 10.5)

**Tests**:
- `backward-compatibility.test.ts`: All backward compatibility tests

## Manual Testing

For manual testing with real WebSocket connections, see:
- [MANUAL_TESTING_GUIDE.md](./MANUAL_TESTING_GUIDE.md)

## Troubleshooting Tests

### Tests Failing Due to Timing

Some tests involve asynchronous operations and may fail due to timing issues.

**Solution**: Increase timeout values in test configuration or use `jest.setTimeout()`:

```typescript
jest.setTimeout(10000); // 10 seconds
```

### Mock Transport Not Working

If mock transport tests fail, verify that:
1. Mock transport is properly initialized
2. Callbacks are registered before triggering events
3. Cleanup is called after tests

### Performance Tests Failing

Performance tests may fail on slower machines.

**Solution**: Adjust performance thresholds in `performance.test.ts`:

```typescript
// Instead of:
expect(operationTime).toBeLessThan(100);

// Use:
expect(operationTime).toBeLessThan(200); // More lenient
```

## Best Practices

1. **Always cleanup after tests**: Call `cleanup()` or `clearAll()` in `afterEach`
2. **Use mock transport for unit tests**: Avoid real network calls in unit tests
3. **Use real connections for integration tests**: Test with actual WebSocket endpoints
4. **Test error scenarios**: Don't just test happy paths
5. **Test edge cases**: Empty states, invalid inputs, boundary conditions
6. **Monitor performance**: Run performance tests regularly
7. **Keep tests isolated**: Each test should be independent
8. **Use descriptive test names**: Make it clear what is being tested

## Contributing

When adding new tests:

1. Follow existing test structure and naming conventions
2. Add tests for both success and failure cases
3. Include performance considerations
4. Update this README with new test information
5. Ensure tests are deterministic (no flaky tests)
6. Add appropriate comments and documentation

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Viem Testing Guide](https://viem.sh/docs/testing.html)
- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
- [Performance Testing Best Practices](https://web.dev/performance-testing/)
