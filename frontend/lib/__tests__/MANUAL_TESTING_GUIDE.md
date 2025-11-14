# Manual Testing Guide for WebSocket Event Listening

This guide provides instructions for manually testing the WebSocket event listening implementation.

## Prerequisites

1. **WebSocket RPC Endpoint**: You need access to a WebSocket RPC endpoint (e.g., Alchemy, Infura, or public Avalanche node)
2. **HTTP RPC Endpoint**: You need access to an HTTP RPC endpoint as fallback
3. **Contract Address**: The NFT Marketplace contract address
4. **Contract ABI**: The NFT Marketplace contract ABI

## Test Scenarios

### Test 1: Normal WebSocket Connection and Event Reception

**Objective**: Verify that WebSocket connection establishes successfully and events are received.

**Steps**:
1. Configure WebSocket URL in `.env.local`:
   ```
   NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
   NEXT_PUBLIC_ENABLE_WEBSOCKET=true
   ```

2. Start the application:
   ```bash
   npm run dev
   ```

3. Navigate to the marketplace page

4. Open browser console and look for:
   - `✅ Using WebSocket transport: wss://...`
   - `✅ WebSocket connected`
   - Connection status should be "connected"

5. Perform a marketplace action (create listing, make offer) and verify:
   - Events are logged in console
   - UI updates in real-time
   - No "filter not found" errors

**Expected Result**: 
- WebSocket connects successfully
- Events are received in real-time
- No errors in console

---

### Test 2: Disconnection and Automatic Reconnection

**Objective**: Verify that the system automatically reconnects after disconnection.

**Steps**:
1. Establish WebSocket connection (follow Test 1)

2. Simulate disconnection by:
   - Disabling network in browser DevTools (Network tab → Offline)
   - OR closing laptop lid for 30 seconds
   - OR using browser extension to block WebSocket

3. Wait 5-10 seconds

4. Re-enable network

5. Observe console logs for:
   - `❌ WebSocket disconnected`
   - `🔄 Reconnection attempt 1/10`
   - `✅ WebSocket connected`
   - `🔄 Re-subscribing X event listeners`

**Expected Result**:
- System detects disconnection within 5 seconds
- Reconnection attempts start with exponential backoff
- Connection is restored successfully
- All event listeners are re-subscribed
- Events continue to be received

---

### Test 3: HTTP Fallback Activation

**Objective**: Verify that the system falls back to HTTP when WebSocket fails.

**Steps**:
1. Configure invalid WebSocket URL in `.env.local`:
   ```
   NEXT_PUBLIC_FUJI_WS_URL=wss://invalid-url.example.com
   NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
   NEXT_PUBLIC_ENABLE_WEBSOCKET=true
   ```

2. Start the application

3. Navigate to marketplace page

4. Observe console logs for:
   - `⚠️ WebSocket creation failed, falling back to HTTP`
   - `✅ Using HTTP transport: https://...`
   - `🔄 HTTP fallback mode activated`

5. Perform marketplace actions and verify events still work

**Expected Result**:
- System attempts WebSocket connection
- Falls back to HTTP after failure
- Events are still received via HTTP polling
- No application errors

---

### Test 4: WebSocket Restoration from HTTP Fallback

**Objective**: Verify that the system can restore WebSocket after HTTP fallback.

**Steps**:
1. Start in HTTP fallback mode (follow Test 3)

2. Update `.env.local` with valid WebSocket URL:
   ```
   NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
   ```

3. Wait 60 seconds (restoration attempts run every 60 seconds)

4. Observe console logs for:
   - `🔄 Attempting WebSocket restoration (attempt #1)...`
   - `✅ WebSocket connection restored successfully!`
   - `🔄 Re-subscribing X event listeners`

**Expected Result**:
- System periodically attempts WebSocket restoration
- Successfully restores WebSocket connection
- Switches from HTTP to WebSocket
- All event listeners are re-subscribed

---

### Test 5: Multiple Event Listeners

**Objective**: Verify that multiple event listeners work correctly.

**Steps**:
1. Establish WebSocket connection (follow Test 1)

2. Navigate to marketplace page (automatically subscribes to multiple events)

3. Open browser console and verify subscriptions:
   - `📝 Registered event listener: ListingCreated`
   - `📝 Registered event listener: OfferCreated`
   - `📝 Registered event listener: TradeExecuted`
   - `📝 Registered event listener: ListingCancelled`
   - `📝 Registered event listener: OfferCancelled`

4. Perform various marketplace actions:
   - Create a listing
   - Make an offer
   - Accept an offer
   - Cancel a listing

5. Verify that each action triggers the corresponding event

**Expected Result**:
- All event listeners are registered successfully
- Each event type is received correctly
- No duplicate subscriptions
- No subscription limit errors (max 50)

---

### Test 6: Connection Health Monitoring

**Objective**: Verify that connection health is monitored correctly.

**Steps**:
1. Establish WebSocket connection (follow Test 1)

2. Open browser console

3. Every 30 seconds, observe health check logs:
   - `💚 Connection healthy`
   - Uptime display (e.g., "5m 30s")
   - Total connections count
   - Failure count

4. Simulate a disconnection (follow Test 2)

5. Observe health check logs during disconnection:
   - `⚠️ Connection health check: disconnected`
   - Reconnection attempts count

6. After reconnection, verify:
   - `💚 Connection healthy`
   - Uptime resets
   - Total connections increments

**Expected Result**:
- Health checks run every 30 seconds
- Connection state is accurately reported
- Metrics are tracked correctly
- Stale connections are detected (after 2 minutes of inactivity)

---

## Running Automated Manual Tests

You can run the automated manual test suite:

```typescript
import { runManualTests } from './lib/__tests__/manual-testing-scenarios';

// Configure test environment
const config = {
  wsUrl: 'wss://api.avax-test.network/ext/bc/C/ws',
  httpUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
  contractAddress: '0x...' as Address,
  abi: [...],
};

// Run all tests
const results = await runManualTests(config);

// Check results
console.log('Test Results:', results);
```

## Troubleshooting

### WebSocket Connection Fails

**Symptoms**: `⚠️ WebSocket creation failed`

**Solutions**:
1. Verify WebSocket URL is correct and starts with `wss://` or `ws://`
2. Check if RPC provider supports WebSocket
3. Verify network connectivity
4. Check browser console for CORS errors
5. Try a different RPC provider

### Events Not Received

**Symptoms**: No event logs in console

**Solutions**:
1. Verify contract address is correct
2. Check if events are actually being emitted on-chain
3. Verify event names match contract ABI
4. Check if WebSocket connection is active
5. Look for "filter not found" errors (indicates HTTP fallback issue)

### Reconnection Fails

**Symptoms**: `❌ Max reconnection attempts reached`

**Solutions**:
1. Check if WebSocket URL is still valid
2. Verify network connectivity
3. Check RPC provider status
4. System will automatically fall back to HTTP

### HTTP Fallback Not Working

**Symptoms**: Errors after WebSocket fails

**Solutions**:
1. Verify HTTP URL is configured
2. Check if HTTP RPC endpoint is accessible
3. Verify `NEXT_PUBLIC_ENABLE_WEBSOCKET` is set to `true`
4. Check browser console for HTTP errors

## Performance Metrics

Monitor these metrics during testing:

1. **Connection Uptime**: Should be stable during normal operation
2. **Reconnection Count**: Should be low (< 5 per hour)
3. **Failure Count**: Should be minimal
4. **Event Latency**: WebSocket should be < 1s, HTTP < 5s
5. **Memory Usage**: Should remain stable over time

## Best Practices

1. **Always test with real WebSocket endpoints** - Mock tests don't catch all issues
2. **Test on different networks** - WiFi, cellular, VPN
3. **Test on different browsers** - Chrome, Firefox, Safari
4. **Test with network throttling** - Simulate slow connections
5. **Test for extended periods** - Run for 1+ hours to catch memory leaks
6. **Monitor browser console** - Look for warnings and errors
7. **Test edge cases** - Rapid connect/disconnect, multiple tabs, etc.

## Reporting Issues

When reporting issues, include:

1. **Environment**: Browser, OS, network type
2. **Configuration**: WebSocket URL, HTTP URL, feature flags
3. **Steps to reproduce**: Detailed steps
4. **Console logs**: Full console output
5. **Network logs**: Browser DevTools Network tab
6. **Expected vs actual behavior**: Clear description
7. **Screenshots/videos**: If applicable

## Additional Resources

- [WebSocket API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
- [Viem Transport Documentation](https://viem.sh/docs/clients/transports/websocket.html)
- [Avalanche WebSocket API](https://docs.avax.network/apis/avalanchego/apis/c-chain)
