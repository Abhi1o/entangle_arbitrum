# WebSocket Configuration Guide

## Overview

The Entangle marketplace supports WebSocket connections for real-time event listening, providing instant updates for marketplace activities (listings, offers, trades) without the filter expiration issues of HTTP polling.

## Features

- **Real-time Events**: Instant notifications for marketplace activities
- **Automatic Reconnection**: Exponential backoff strategy with up to 10 retry attempts
- **HTTP Fallback**: Seamless fallback to HTTP polling when WebSocket fails
- **Connection Health Monitoring**: Track connection status and metrics
- **Backward Compatible**: Works with existing HTTP-only configurations

## Environment Variables

### WebSocket RPC URLs

Configure WebSocket endpoints for blockchain networks:

```bash
# Avalanche Mainnet WebSocket URL
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY

# Fuji Testnet WebSocket URL
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
```

**Requirements:**
- URLs must start with `wss://` (secure) or `ws://` (development only)
- Must be valid WebSocket endpoints from your RPC provider
- Optional - if not provided, HTTP transport will be used

### Feature Flag

Enable or disable WebSocket functionality:

```bash
# Enable WebSocket connections (default: false)
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

**Values:**
- `true` - Enable WebSocket with automatic fallback to HTTP
- `false` or unset - Use HTTP-only mode (backward compatible)

## RPC Provider Examples

### Alchemy

Alchemy provides WebSocket endpoints for Avalanche networks:

```bash
# Get your API key from https://www.alchemy.com/
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
```

**Features:**
- Reliable WebSocket connections
- Automatic reconnection support
- High availability
- Free tier available

### Infura

Infura supports Avalanche C-Chain WebSocket connections:

```bash
# Get your project ID from https://infura.io/
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avalanche-mainnet.infura.io/ws/v3/YOUR_PROJECT_ID
NEXT_PUBLIC_FUJI_WS_URL=wss://avalanche-fuji.infura.io/ws/v3/YOUR_PROJECT_ID
```

### Public Endpoints

Public Avalanche endpoints (use with caution in production):

```bash
# Public endpoints may have rate limits and lower reliability
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://api.avax.network/ext/bc/C/ws
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
```

**Warning:** Public endpoints may have:
- Rate limiting
- Lower reliability
- No guaranteed uptime
- Recommended for development only

### Custom RPC Nodes

If you run your own Avalanche node:

```bash
# Replace with your node's WebSocket endpoint
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://your-node.example.com:9650/ext/bc/C/ws
NEXT_PUBLIC_FUJI_WS_URL=wss://your-fuji-node.example.com:9650/ext/bc/C/ws
```

## Configuration Modes

### HTTP-Only Mode (Default)

No WebSocket configuration needed - works with existing setup:

```bash
# Only HTTP URLs configured
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# WebSocket disabled or not configured
# NEXT_PUBLIC_ENABLE_WEBSOCKET=false
```

**Behavior:**
- Uses HTTP polling for events
- Filter recreation on expiration
- Backward compatible with existing code

### WebSocket-Enabled Mode

Enable WebSocket with automatic HTTP fallback:

```bash
# HTTP URLs (required)
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# WebSocket URLs (optional)
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY

# Enable WebSocket
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

**Behavior:**
- Prefers WebSocket for event listening
- Automatic reconnection on disconnect
- Falls back to HTTP if WebSocket fails
- Attempts to restore WebSocket periodically

### Mixed Transport Mode

Use WebSocket for one network, HTTP for another:

```bash
# HTTP URLs (required for both)
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# WebSocket only for Fuji testnet
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
# NEXT_PUBLIC_AVALANCHE_WS_URL not configured

# Enable WebSocket
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

**Behavior:**
- Fuji uses WebSocket transport
- Avalanche uses HTTP transport
- Independent connection management per network

## Validation

The system validates WebSocket URLs before use:

- ✅ `wss://api.example.com/ws` - Valid (secure)
- ✅ `ws://localhost:8545` - Valid (development)
- ❌ `https://api.example.com` - Invalid (not WebSocket)
- ❌ `wss://` - Invalid (incomplete URL)
- ❌ `invalid-url` - Invalid (malformed)

Invalid URLs will trigger automatic fallback to HTTP.

## Connection Behavior

### Initial Connection

1. System checks if WebSocket URL is configured
2. Validates URL format
3. Attempts WebSocket connection
4. Falls back to HTTP if connection fails

### Reconnection Strategy

When WebSocket disconnects:

1. **Attempt 1**: Wait 1 second, reconnect
2. **Attempt 2**: Wait 2 seconds, reconnect
3. **Attempt 3**: Wait 4 seconds, reconnect
4. **Attempt 4**: Wait 8 seconds, reconnect
5. **Attempt 5**: Wait 16 seconds, reconnect
6. **Attempts 6-10**: Wait 30 seconds each
7. **After 10 attempts**: Fall back to HTTP

### HTTP Fallback

When WebSocket fails permanently:

1. Switch to HTTP transport
2. Recreate event filters
3. Continue event listening via HTTP polling
4. Attempt WebSocket restoration every 60 seconds

### WebSocket Restoration

While in HTTP fallback mode:

1. Check WebSocket availability every 60 seconds
2. Attempt to restore WebSocket connection
3. If successful, switch back to WebSocket
4. Re-subscribe all event listeners

## Monitoring

### Connection Status

Check connection health in your application:

```typescript
import { marketplaceService } from '@/lib/marketplace-service';

// Get connection state
const state = marketplaceService.getConnectionState();
console.log('Status:', state.status); // 'connected' | 'disconnected' | 'connecting' | 'failed'
console.log('Transport:', state.transportType); // 'websocket' | 'http'
console.log('Uptime:', state.uptime); // milliseconds
console.log('Reconnect attempts:', state.reconnectAttempts);
```

### Connection Metrics

Track connection performance:

```typescript
const metrics = marketplaceService.getConnectionMetrics();
console.log('Failure count:', metrics.failureCount);
console.log('Last connected:', new Date(metrics.lastConnected));
console.log('Error history:', metrics.errorHistory);
```

### Console Logging

The system logs connection events to console:

```
✅ Using WebSocket transport: wss://avax-fuji.g.alchemy.com/v2/...
✅ WebSocket connected
📝 Registered event listener: ListingCreated (sub_1)
❌ WebSocket disconnected
⏳ Scheduling reconnection attempt 1 in 1000ms
🔄 Reconnection attempt 1/10
✅ WebSocket connected
🔄 Re-subscribing 5 event listeners
✅ All event listeners re-subscribed
```

## Troubleshooting

### WebSocket Not Connecting

**Symptoms:**
- Console shows "Using HTTP transport" instead of "Using WebSocket transport"
- Events work but with delays

**Solutions:**

1. **Check URL Configuration**
   ```bash
   # Verify WebSocket URL is set
   echo $NEXT_PUBLIC_FUJI_WS_URL
   ```

2. **Verify URL Format**
   - Must start with `wss://` or `ws://`
   - Must be complete URL with protocol

3. **Check Feature Flag**
   ```bash
   # Ensure WebSocket is enabled
   NEXT_PUBLIC_ENABLE_WEBSOCKET=true
   ```

4. **Test RPC Provider**
   ```bash
   # Test WebSocket endpoint with wscat
   wscat -c wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
   ```

### Frequent Reconnections

**Symptoms:**
- Console shows repeated reconnection attempts
- Connection status fluctuates

**Solutions:**

1. **Check Network Stability**
   - Verify internet connection
   - Check for firewall blocking WebSocket

2. **Verify RPC Provider Status**
   - Check provider status page
   - Verify API key is valid
   - Check rate limits

3. **Review Error Logs**
   ```typescript
   const state = marketplaceService.getConnectionState();
   console.log('Errors:', state.errorHistory);
   ```

### Events Not Received

**Symptoms:**
- WebSocket connected but no events
- Missing marketplace updates

**Solutions:**

1. **Verify Event Listeners**
   ```typescript
   // Check active subscriptions
   const subscriptions = marketplaceService.getActiveSubscriptions();
   console.log('Active listeners:', subscriptions.length);
   ```

2. **Check Contract Address**
   - Verify `NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS` is correct
   - Ensure contract is deployed on the network

3. **Test Event Emission**
   - Trigger a marketplace action (create listing)
   - Check if event is emitted on blockchain
   - Verify event name matches contract ABI

### HTTP Fallback Activated

**Symptoms:**
- Console shows "HTTP fallback mode activated"
- Transport type is 'http' instead of 'websocket'

**Solutions:**

1. **Review Failure Reason**
   - Check console logs for error messages
   - Look for "Max reconnection attempts reached"

2. **Wait for Restoration**
   - System attempts WebSocket restoration every 60 seconds
   - Monitor console for "Attempting to restore WebSocket connection"

3. **Manual Restart**
   - Refresh the page to retry WebSocket connection
   - Check if issue persists

### Invalid WebSocket URL

**Symptoms:**
- Console shows "WebSocket creation failed, falling back to HTTP"
- Error message about invalid URL

**Solutions:**

1. **Verify URL Format**
   ```bash
   # Correct format
   NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
   
   # Incorrect formats
   # NEXT_PUBLIC_FUJI_WS_URL=https://... (wrong protocol)
   # NEXT_PUBLIC_FUJI_WS_URL=wss:// (incomplete)
   ```

2. **Check for Typos**
   - Verify no extra spaces
   - Check protocol is `wss://` not `ws://` for production

3. **Test URL Separately**
   ```bash
   # Use wscat to test
   npm install -g wscat
   wscat -c $NEXT_PUBLIC_FUJI_WS_URL
   ```

## Best Practices

### Development

```bash
# Use testnet WebSocket for development
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_ENABLE_WEBSOCKET=true

# Keep mainnet on HTTP during development
# NEXT_PUBLIC_AVALANCHE_WS_URL not configured
```

### Staging

```bash
# Enable WebSocket for both networks
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_ENABLE_WEBSOCKET=true

# Monitor connection stability
# Test reconnection scenarios
```

### Production

```bash
# Use reliable RPC provider (Alchemy, Infura)
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_ENABLE_WEBSOCKET=true

# Ensure HTTP URLs are also configured for fallback
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

### Gradual Rollout

```bash
# Phase 1: Enable for testnet only
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_ENABLE_WEBSOCKET=true

# Phase 2: Enable for mainnet after testing
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

## Security Considerations

### Use Secure WebSocket (WSS)

Always use `wss://` in production:

```bash
# ✅ Secure (production)
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY

# ❌ Insecure (development only)
NEXT_PUBLIC_AVALANCHE_WS_URL=ws://localhost:8545
```

### Protect API Keys

Never commit API keys to version control:

```bash
# ✅ Use .env.local (gitignored)
# .env.local
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/abc123...

# ❌ Don't hardcode in code
const wsUrl = 'wss://avax-fuji.g.alchemy.com/v2/abc123...'; // BAD!
```

### Rate Limiting

Be aware of RPC provider rate limits:

- Free tiers typically have lower limits
- WebSocket connections count toward limits
- Monitor usage in provider dashboard
- Implement connection pooling (already done)

## Migration Guide

### From HTTP-Only to WebSocket

1. **Add WebSocket URLs**
   ```bash
   # Add to .env.local
   NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
   ```

2. **Enable Feature Flag**
   ```bash
   NEXT_PUBLIC_ENABLE_WEBSOCKET=true
   ```

3. **Restart Application**
   ```bash
   npm run dev
   ```

4. **Verify Connection**
   - Check console for "Using WebSocket transport"
   - Monitor for connection stability
   - Test event reception

5. **No Code Changes Required**
   - Existing event listeners work automatically
   - API interface unchanged
   - Backward compatible

### Rollback to HTTP-Only

If issues occur, disable WebSocket:

```bash
# Option 1: Disable feature flag
NEXT_PUBLIC_ENABLE_WEBSOCKET=false

# Option 2: Remove WebSocket URLs
# Comment out or remove:
# NEXT_PUBLIC_FUJI_WS_URL=...
# NEXT_PUBLIC_AVALANCHE_WS_URL=...
```

Restart application - no code changes needed.

## Performance Impact

### WebSocket Benefits

- **Lower Latency**: Events received instantly (< 100ms)
- **Reduced Polling**: No repeated HTTP requests
- **Better UX**: Real-time updates without delays
- **No Filter Expiration**: Persistent connection eliminates filter issues

### Resource Usage

- **Memory**: ~1-2 MB per WebSocket connection
- **Network**: Persistent connection, minimal data transfer
- **CPU**: Negligible overhead for event handling

### Comparison

| Metric | HTTP Polling | WebSocket |
|--------|-------------|-----------|
| Event Latency | 5-30 seconds | < 100ms |
| Network Requests | Continuous polling | Single connection |
| Filter Issues | Expires every 5 min | No expiration |
| Server Load | High (repeated requests) | Low (persistent) |
| Client Resources | Moderate | Low |

## Support

### Getting Help

1. **Check Console Logs**
   - Look for error messages
   - Check connection status
   - Review reconnection attempts

2. **Review Documentation**
   - This configuration guide
   - [WebSocket Integration Flow](./WEBSOCKET_INTEGRATION_FLOW.md)
   - [Error Handling Summary](./WEBSOCKET_ERROR_HANDLING_SUMMARY.md)

3. **Test Configuration**
   - Verify environment variables
   - Test RPC provider endpoints
   - Check network connectivity

4. **Contact Support**
   - Provide console logs
   - Include configuration (without API keys)
   - Describe observed behavior

## Additional Resources

- [Viem WebSocket Transport Documentation](https://viem.sh/docs/clients/transports/websocket.html)
- [Alchemy WebSocket API](https://docs.alchemy.com/reference/websocket-api)
- [Avalanche C-Chain RPC](https://docs.avax.network/apis/avalanchego/apis/c-chain)
- [WebSocket Protocol Specification](https://datatracker.ietf.org/doc/html/rfc6455)
