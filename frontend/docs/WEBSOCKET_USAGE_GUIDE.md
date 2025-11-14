# WebSocket Event Listening - Usage Guide

## Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [Configuration](#configuration)
4. [Reconnection Behavior](#reconnection-behavior)
5. [HTTP Fallback Mechanism](#http-fallback-mechanism)
6. [Error Handling](#error-handling)
7. [Monitoring and Debugging](#monitoring-and-debugging)
8. [Troubleshooting](#troubleshooting)
9. [Best Practices](#best-practices)
10. [API Reference](#api-reference)

## Overview

The WebSocket event listening system provides real-time updates for marketplace activities without the filter expiration issues of HTTP polling. It features:

- **Automatic Reconnection**: Exponential backoff with up to 10 retry attempts
- **HTTP Fallback**: Seamless switch to HTTP when WebSocket fails
- **Connection Health Monitoring**: Track connection status and metrics
- **Event Persistence**: Subscriptions survive reconnections
- **Backward Compatible**: Works with existing HTTP-only configurations

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  Your Application Code                      │
│  (Components using marketplace events)                      │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              MarketplaceService API                         │
│  • setupEventListeners()                                    │
│  • getConnectionState()                                     │
│  • getConnectionMetrics()                                   │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ▼                         ▼
┌──────────────┐          ┌──────────────┐
│  WebSocket   │          │     HTTP     │
│  Transport   │◄────────►│   Fallback   │
│  (Primary)   │          │  (Backup)    │
└──────────────┘          └──────────────┘
```

## Quick Start

### 1. Configure Environment Variables

Add WebSocket URLs to your `.env.local`:

```bash
# Enable WebSocket feature
NEXT_PUBLIC_ENABLE_WEBSOCKET=true

# Configure WebSocket URLs
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
```

### 2. Use Marketplace Service

The marketplace service automatically handles WebSocket connections:

```typescript
import { marketplaceService } from '@/lib/marketplace-service';

// Initialize service (done automatically on first use)
await marketplaceService.initialize();

// Set up event listeners
const cleanup = marketplaceService.setupEventListeners({
  onListingCreated: (listing) => {
    console.log('New listing:', listing);
  },
  onOfferCreated: (offer) => {
    console.log('New offer:', offer);
  },
  onTradeExecuted: (trade) => {
    console.log('Trade executed:', trade);
  },
});

// Clean up when done
cleanup();
```

### 3. Monitor Connection Status

Check connection health in your components:

```typescript
import { marketplaceService } from '@/lib/marketplace-service';

function ConnectionStatus() {
  const [state, setState] = useState(marketplaceService.getConnectionState());
  
  useEffect(() => {
    const interval = setInterval(() => {
      setState(marketplaceService.getConnectionState());
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div>
      <p>Status: {state.status}</p>
      <p>Transport: {state.transportType}</p>
      <p>Uptime: {Math.floor(state.uptime / 1000)}s</p>
    </div>
  );
}
```

## Configuration

### Environment Variables

#### Required Variables

```bash
# HTTP RPC URLs (always required)
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

#### Optional WebSocket Variables

```bash
# WebSocket URLs (optional - enables WebSocket transport)
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY

# Feature flag (optional - default: false)
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

### Configuration Modes

#### Mode 1: HTTP-Only (Default)

No WebSocket configuration needed:

```bash
# Only HTTP URLs configured
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# WebSocket disabled (default)
# NEXT_PUBLIC_ENABLE_WEBSOCKET=false
```

**Behavior:**
- Uses HTTP polling for events
- Filter recreation on expiration
- No WebSocket overhead

#### Mode 2: WebSocket with HTTP Fallback (Recommended)

Enable WebSocket with automatic fallback:

```bash
# HTTP URLs (required)
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# WebSocket URLs (optional)
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY

# Enable WebSocket
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

**Behavior:**
- Prefers WebSocket for events
- Automatic reconnection on disconnect
- Falls back to HTTP if WebSocket fails
- Attempts WebSocket restoration every 60s

#### Mode 3: Mixed Transport

Use WebSocket for one network, HTTP for another:

```bash
# HTTP URLs (required for both)
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# WebSocket only for Fuji
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
# NEXT_PUBLIC_AVALANCHE_WS_URL not configured

# Enable WebSocket
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

**Behavior:**
- Fuji uses WebSocket transport
- Avalanche uses HTTP transport
- Independent connection management

## Reconnection Behavior

### Automatic Reconnection

When WebSocket disconnects, the system automatically attempts to reconnect:

```
Disconnect Detected
       │
       ▼
┌──────────────────┐
│ Attempt 1: 1s    │──► Success? ──► Connected
├──────────────────┤         │
│ Attempt 2: 2s    │         │
├──────────────────┤         │
│ Attempt 3: 4s    │         │
├──────────────────┤         │
│ Attempt 4: 8s    │         │
├──────────────────┤         │
│ Attempt 5: 16s   │         │
├──────────────────┤         │
│ Attempts 6-10:   │         │
│ 30s each         │         │
└──────────────────┘         │
       │                     │
       ▼                     │
   All Failed               │
       │                     │
       ▼                     │
  HTTP Fallback ◄───────────┘
```

### Reconnection Strategy

1. **Exponential Backoff**: Wait time doubles with each attempt
2. **Maximum Delay**: Capped at 30 seconds
3. **Maximum Attempts**: 10 attempts before giving up
4. **Event Persistence**: All subscriptions restored after reconnection

### Example Reconnection Timeline

```
00:00 - Disconnect detected
00:01 - Attempt 1 (wait 1s)
00:03 - Attempt 2 (wait 2s)
00:07 - Attempt 3 (wait 4s)
00:15 - Attempt 4 (wait 8s)
00:31 - Attempt 5 (wait 16s)
01:01 - Attempt 6 (wait 30s)
01:31 - Attempt 7 (wait 30s)
02:01 - Attempt 8 (wait 30s)
02:31 - Attempt 9 (wait 30s)
03:01 - Attempt 10 (wait 30s)
03:31 - Give up, activate HTTP fallback
```

### Console Output During Reconnection

```
❌ WebSocket disconnected
⏳ Scheduling reconnection attempt 1 in 1000ms
🔄 Reconnection attempt 1/10
❌ Reconnection failed
⏳ Scheduling reconnection attempt 2 in 2000ms
🔄 Reconnection attempt 2/10
✅ Reconnection successful
🔄 Re-subscribing 5 event listeners
✅ All event listeners re-subscribed
```

## HTTP Fallback Mechanism

### When Fallback Activates

HTTP fallback activates when:

1. WebSocket URL is not configured
2. WebSocket URL is invalid
3. WebSocket connection fails during initialization
4. All 10 reconnection attempts fail
5. Non-recoverable error occurs (auth failure, invalid URL)

### Fallback Behavior

```
WebSocket Failed
       │
       ▼
┌──────────────────────────────┐
│  Switch to HTTP Transport    │
├──────────────────────────────┤
│  • Create HTTP client        │
│  • Recreate event filters    │
│  • Continue event listening  │
└──────────────────────────────┘
       │
       ▼
┌──────────────────────────────┐
│  Periodic Restoration        │
├──────────────────────────────┤
│  Every 60 seconds:           │
│  • Check WebSocket available │
│  • Attempt to restore        │
│  • Switch back if successful │
└──────────────────────────────┘
```

### Filter Recreation

HTTP filters expire after ~5 minutes. The system automatically recreates them:

```typescript
// Automatic filter recreation on expiration
try {
  // Listen for events
  await watchContractEvent(...);
} catch (error) {
  if (error.message.includes('filter not found')) {
    // Recreate filter automatically
    await httpFallbackManager.handleFilterExpiration(eventName);
  }
}
```

### WebSocket Restoration

While in HTTP fallback mode, the system attempts to restore WebSocket:

```
HTTP Fallback Active
       │
       ▼
┌──────────────────────────────┐
│  Wait 60 seconds             │
└──────────────────────────────┘
       │
       ▼
┌──────────────────────────────┐
│  Attempt WebSocket Restore   │
├──────────────────────────────┤
│  • Check URL configured      │
│  • Validate URL format       │
│  • Try to connect            │
└──────────────────────────────┘
       │
       ├──► Success ──► Switch to WebSocket
       │                Re-subscribe events
       │
       └──► Failed ──► Continue HTTP
                       Retry in 60s
```

## Error Handling

### Error Categories

The system categorizes errors into two types:

#### Recoverable Errors (Trigger Reconnection)

- `CONNECTION_TIMEOUT`: Connection timed out
- `CONNECTION_CLOSED`: Connection was closed
- `CONNECTION_FAILED`: Failed to establish connection
- `NETWORK_ERROR`: Network error occurred
- `SUBSCRIPTION_FAILED`: Failed to subscribe to event

#### Non-Recoverable Errors (Trigger HTTP Fallback)

- `INVALID_URL`: Invalid WebSocket URL
- `AUTHENTICATION_FAILED`: Authentication failed
- `MAX_RETRIES_EXCEEDED`: Maximum reconnection attempts reached

### Error Messages

Each error provides:

1. **Technical Message**: For logging and debugging
2. **User Message**: User-friendly explanation
3. **Suggested Action**: What the user should do

Example:

```typescript
const error = new WebSocketError(
  WebSocketErrorCode.CONNECTION_TIMEOUT,
  'Connection timed out after 10 seconds',
  true // recoverable
);

console.log(error.getUserMessage());
// "WebSocket connection timed out. Attempting to reconnect..."

console.log(error.getSuggestedAction());
// "The connection will be automatically restored. No action needed."
```

### Handling Errors in Your Code

```typescript
import { marketplaceService } from '@/lib/marketplace-service';

// Listen for connection errors
marketplaceService.onConnectionError((error) => {
  console.error('Connection error:', error);
  
  // Show user-friendly message
  toast.error(error.getUserMessage());
  
  // Show suggested action if available
  const action = error.getSuggestedAction();
  if (action) {
    toast.info(action);
  }
});
```

### Error Recovery Strategies

```typescript
// Strategy 1: Automatic (Default)
// System handles all errors automatically
// No code changes needed

// Strategy 2: Manual Intervention
// Provide manual reconnect button
function ManualReconnect() {
  const handleReconnect = async () => {
    const success = await marketplaceService.reconnect();
    if (success) {
      toast.success('Reconnected successfully!');
    } else {
      toast.error('Reconnection failed. Using HTTP fallback.');
    }
  };
  
  return <button onClick={handleReconnect}>Reconnect</button>;
}

// Strategy 3: Graceful Degradation
// Show different UI based on connection status
function EventList() {
  const state = marketplaceService.getConnectionState();
  
  return (
    <div>
      {state.transportType === 'http' && (
        <Alert>
          Using HTTP polling. Updates may be delayed by a few seconds.
        </Alert>
      )}
      {/* Event list */}
    </div>
  );
}
```

## Monitoring and Debugging

### Connection State

Monitor connection status in real-time:

```typescript
import { marketplaceService } from '@/lib/marketplace-service';

const state = marketplaceService.getConnectionState();

console.log('Connection State:', {
  status: state.status,              // 'connected' | 'disconnected' | 'connecting' | 'failed'
  transportType: state.transportType, // 'websocket' | 'http'
  lastConnected: state.lastConnected, // timestamp
  reconnectAttempts: state.reconnectAttempts,
  uptime: state.uptime,              // milliseconds
  failureCount: state.failureCount,
});
```

### Connection Metrics

Track connection performance:

```typescript
const metrics = marketplaceService.getConnectionMetrics();

console.log('Connection Metrics:', {
  uptime: metrics.uptime,                    // milliseconds
  uptimeFormatted: metrics.uptimeFormatted,  // "2h 15m 30s"
  totalConnections: metrics.totalConnections,
  failureCount: metrics.failureCount,
  reconnectAttempts: metrics.reconnectAttempts,
  isHealthy: metrics.isHealthy,
  lastConnected: metrics.lastConnected,      // ISO string
  lastDisconnected: metrics.lastDisconnected, // ISO string
});
```

### Event Subscription State

Monitor active event subscriptions:

```typescript
const subscriptions = marketplaceService.getActiveSubscriptions();

console.log('Active Subscriptions:', subscriptions.length);

subscriptions.forEach(sub => {
  console.log('Subscription:', {
    id: sub.id,
    eventName: sub.eventName,
    tokenId: sub.tokenId,
    createdAt: sub.createdAt,
    lastEventAt: sub.lastEventAt,
    eventCount: sub.eventCount,
    isActive: sub.isActive,
  });
});
```

### Console Logging

The system provides detailed console logs:

```
✅ Using WebSocket transport: wss://...
🔌 Initializing connection manager
✅ WebSocket connected
📝 Registered event listener: ListingCreated (sub_1)
💚 Connection healthy (uptime: 5m 30s)
❌ WebSocket disconnected
🔄 Reconnection attempt 1/10
✅ Reconnection successful
🔄 Re-subscribing 5 event listeners
✅ All event listeners re-subscribed
```

### Debug Mode

Enable verbose logging for debugging:

```typescript
// In development, all logs are shown
// In production, only warnings and errors

// Force verbose logging
localStorage.setItem('DEBUG_WEBSOCKET', 'true');

// Disable verbose logging
localStorage.removeItem('DEBUG_WEBSOCKET');
```

### Health Check Dashboard

Create a monitoring dashboard:

```typescript
function WebSocketDashboard() {
  const [state, setState] = useState(marketplaceService.getConnectionState());
  const [metrics, setMetrics] = useState(marketplaceService.getConnectionMetrics());
  
  useEffect(() => {
    const interval = setInterval(() => {
      setState(marketplaceService.getConnectionState());
      setMetrics(marketplaceService.getConnectionMetrics());
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div className="dashboard">
      <h2>WebSocket Connection Status</h2>
      
      <div className="status">
        <span className={`indicator ${state.status}`} />
        <span>{state.status}</span>
      </div>
      
      <div className="transport">
        Transport: {state.transportType}
      </div>
      
      <div className="metrics">
        <div>Uptime: {metrics.uptimeFormatted}</div>
        <div>Total Connections: {metrics.totalConnections}</div>
        <div>Failures: {metrics.failureCount}</div>
        <div>Reconnect Attempts: {metrics.reconnectAttempts}</div>
      </div>
      
      <div className="timestamps">
        <div>Last Connected: {metrics.lastConnected || 'Never'}</div>
        <div>Last Disconnected: {metrics.lastDisconnected || 'Never'}</div>
      </div>
    </div>
  );
}
```

## Troubleshooting

### Problem: WebSocket Not Connecting

**Symptoms:**
- Console shows "Using HTTP transport"
- No WebSocket connection established

**Solutions:**

1. **Check Environment Variables**
   ```bash
   # Verify variables are set
   echo $NEXT_PUBLIC_ENABLE_WEBSOCKET
   echo $NEXT_PUBLIC_FUJI_WS_URL
   ```

2. **Verify URL Format**
   ```bash
   # Correct format
   NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
   
   # Wrong format
   NEXT_PUBLIC_FUJI_WS_URL=https://... # Wrong protocol
   ```

3. **Check Feature Flag**
   ```bash
   # Must be explicitly enabled
   NEXT_PUBLIC_ENABLE_WEBSOCKET=true
   ```

4. **Restart Development Server**
   ```bash
   # Environment changes require restart
   npm run dev
   ```

### Problem: Frequent Disconnections

**Symptoms:**
- Repeated reconnection attempts
- Connection unstable

**Solutions:**

1. **Check Network Stability**
   - Verify internet connection
   - Check for VPN issues
   - Test with different network

2. **Verify RPC Provider**
   - Check provider status page
   - Verify API key is valid
   - Check rate limits

3. **Review Error Logs**
   ```typescript
   const state = marketplaceService.getConnectionState();
   console.log('Errors:', state.errorHistory);
   ```

### Problem: Events Not Received

**Symptoms:**
- WebSocket connected but no events
- Missing marketplace updates

**Solutions:**

1. **Verify Contract Address**
   ```bash
   # Check contract address is correct
   echo $NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS
   ```

2. **Check Event Subscriptions**
   ```typescript
   const subs = marketplaceService.getActiveSubscriptions();
   console.log('Active subscriptions:', subs.length);
   ```

3. **Test Event Emission**
   - Trigger marketplace action
   - Check blockchain explorer
   - Verify event is emitted

### Problem: HTTP Fallback Activated

**Symptoms:**
- Console shows "HTTP fallback mode activated"
- Transport type is 'http'

**Solutions:**

1. **Review Failure Reason**
   - Check console for error messages
   - Look for "Max reconnection attempts reached"

2. **Wait for Restoration**
   - System attempts restoration every 60s
   - Monitor console logs

3. **Manual Restart**
   - Refresh page to retry
   - Check if issue persists

## Best Practices

### Development

```bash
# Use testnet for development
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_ENABLE_WEBSOCKET=true

# Keep mainnet on HTTP during development
# NEXT_PUBLIC_AVALANCHE_WS_URL not configured
```

### Production

```bash
# Use reliable RPC provider
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_ENABLE_WEBSOCKET=true

# Always configure HTTP fallback
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

### Error Handling

```typescript
// Always handle connection errors
marketplaceService.onConnectionError((error) => {
  // Log for monitoring
  console.error('Connection error:', error);
  
  // Show user-friendly message
  if (error.isRecoverable()) {
    toast.info(error.getUserMessage());
  } else {
    toast.error(error.getUserMessage());
  }
});
```

### Resource Cleanup

```typescript
// Always clean up event listeners
useEffect(() => {
  const cleanup = marketplaceService.setupEventListeners({
    onListingCreated: handleListing,
  });
  
  // Clean up on unmount
  return cleanup;
}, []);
```

### Connection Monitoring

```typescript
// Monitor connection health
useEffect(() => {
  const interval = setInterval(() => {
    const state = marketplaceService.getConnectionState();
    
    if (state.status === 'failed') {
      // Alert user or take action
      console.warn('Connection failed');
    }
  }, 5000);
  
  return () => clearInterval(interval);
}, []);
```

## API Reference

### MarketplaceService

#### `initialize(): Promise<void>`

Initialize the marketplace service with WebSocket or HTTP transport.

```typescript
await marketplaceService.initialize();
```

#### `setupEventListeners(handlers): () => void`

Set up event listeners for marketplace events.

```typescript
const cleanup = marketplaceService.setupEventListeners({
  onListingCreated: (listing) => console.log(listing),
  onOfferCreated: (offer) => console.log(offer),
  onTradeExecuted: (trade) => console.log(trade),
  onListingCancelled: (listing) => console.log(listing),
  onOfferCancelled: (offer) => console.log(offer),
});

// Clean up when done
cleanup();
```

#### `getConnectionState(): ConnectionState`

Get current connection state.

```typescript
const state = marketplaceService.getConnectionState();
// Returns: { status, transportType, lastConnected, ... }
```

#### `getConnectionMetrics(): ConnectionMetrics`

Get connection performance metrics.

```typescript
const metrics = marketplaceService.getConnectionMetrics();
// Returns: { uptime, totalConnections, failureCount, ... }
```

#### `getActiveSubscriptions(): SubscriptionState[]`

Get all active event subscriptions.

```typescript
const subscriptions = marketplaceService.getActiveSubscriptions();
// Returns: [{ id, eventName, tokenId, ... }]
```

#### `reconnect(): Promise<boolean>`

Manually trigger reconnection.

```typescript
const success = await marketplaceService.reconnect();
if (success) {
  console.log('Reconnected!');
}
```

#### `onConnectionError(callback): void`

Register callback for connection errors.

```typescript
marketplaceService.onConnectionError((error) => {
  console.error('Error:', error.getUserMessage());
});
```

### WebSocketError

#### `getUserMessage(): string`

Get user-friendly error message.

```typescript
const message = error.getUserMessage();
// Returns: "WebSocket connection timed out. Attempting to reconnect..."
```

#### `getSuggestedAction(): string | null`

Get suggested action for user.

```typescript
const action = error.getSuggestedAction();
// Returns: "The connection will be automatically restored. No action needed."
```

#### `isRecoverable(): boolean`

Check if error is recoverable.

```typescript
if (error.isRecoverable()) {
  // Will trigger reconnection
} else {
  // Will trigger HTTP fallback
}
```

#### `getDetailedInfo(): object`

Get detailed error information for logging.

```typescript
const info = error.getDetailedInfo();
// Returns: { code, message, recoverable, userMessage, suggestedAction, details }
```

---

## Additional Resources

- [WebSocket Configuration Guide](./WEBSOCKET_CONFIGURATION.md)
- [WebSocket Integration Flow](./WEBSOCKET_INTEGRATION_FLOW.md)
- [Error Handling Summary](./WEBSOCKET_ERROR_HANDLING_SUMMARY.md)
- [Viem WebSocket Transport](https://viem.sh/docs/clients/transports/websocket.html)
