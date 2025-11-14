# WebSocket Backward Compatibility Guide

This document explains the backward compatibility features implemented for WebSocket event listening in the marketplace service.

## Overview

The WebSocket implementation is fully backward compatible with existing HTTP-only deployments. No code changes are required to continue using HTTP transport.

## Features

### 1. HTTP-Only Mode (Requirements: 10.1, 10.2, 10.3)

**Default Behavior**: If WebSocket URLs are not configured, the system automatically uses HTTP transport.

**Configuration**:
```bash
# .env.local - HTTP-only mode (backward compatible)
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
# No WebSocket URLs configured - will use HTTP
```

**Benefits**:
- No breaking changes to existing deployments
- Existing API interface maintained
- Works with all existing code without modifications

### 2. Feature Flag (Requirements: 10.5)

**Environment Variable**: `NEXT_PUBLIC_ENABLE_WEBSOCKET`

**Purpose**: Allows gradual rollout of WebSocket feature

**Configuration**:
```bash
# .env.local - Disable WebSocket feature
NEXT_PUBLIC_ENABLE_WEBSOCKET=false

# Even if WebSocket URLs are configured, they won't be used
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
```

**Use Cases**:
- Testing WebSocket in development before production rollout
- Gradual rollout to percentage of users
- Quick rollback if issues occur
- A/B testing WebSocket vs HTTP performance

### 3. Mixed Transport Mode (Requirements: 10.4)

**Capability**: Different networks can use different transports simultaneously

**Configuration Example**:
```bash
# .env.local - Mixed transport mode
# Fuji uses WebSocket
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Avalanche uses HTTP only
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
# No WebSocket URL for Avalanche
```

**Benefits**:
- Test WebSocket on testnet before mainnet
- Use WebSocket where available, HTTP elsewhere
- Independent transport configuration per network
- Separate connection states per network

## Migration Path

### Phase 1: HTTP-Only (Current State)
```bash
# .env.local
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
```

### Phase 2: Enable WebSocket for Testnet
```bash
# .env.local
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
```

### Phase 3: Enable WebSocket for All Networks
```bash
# .env.local
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://api.avax.network/ext/bc/C/ws
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
```

## Rollback Procedure

If issues occur with WebSocket, you can quickly rollback:

### Option 1: Disable Feature Flag
```bash
# .env.local
NEXT_PUBLIC_ENABLE_WEBSOCKET=false
```
Redeploy application - all connections will use HTTP.

### Option 2: Remove WebSocket URLs
```bash
# .env.local
# Comment out or remove WebSocket URLs
# NEXT_PUBLIC_FUJI_WS_URL=wss://...
# NEXT_PUBLIC_AVALANCHE_WS_URL=wss://...
```
Redeploy application - will fallback to HTTP.

### Option 3: Per-Network Rollback
```bash
# .env.local
# Keep WebSocket for Fuji
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws

# Disable for Avalanche by removing URL
# NEXT_PUBLIC_AVALANCHE_WS_URL=wss://...
```

## API Compatibility

### No Breaking Changes

The following code continues to work without modifications:

```typescript
// Existing code - no changes needed
const service = MarketplaceService.getInstance('FUJI');
await service.initialize(paraClient, accountData);

// Event listening works the same way
service.setupEventListeners({
  onListingCreated: (listing) => {
    console.log('New listing:', listing);
  },
  onOfferCreated: (offer) => {
    console.log('New offer:', offer);
  },
});
```

### Transport Selection is Automatic

The transport manager automatically selects the appropriate transport based on configuration:

```typescript
// Internal logic - handled automatically
// 1. Check feature flag
// 2. Check if WebSocket URL is configured
// 3. Validate WebSocket URL format
// 4. Try WebSocket, fallback to HTTP if fails
// 5. Use HTTP if WebSocket not available
```

## Connection Pool Support

The connection pool manages connections per network with independent transports:

```typescript
// Each network gets its own connection
const fujiConnection = await connectionPool.acquire('FUJI');
// May use WebSocket

const avalancheConnection = await connectionPool.acquire('AVALANCHE');
// May use HTTP

// Check if using mixed transport mode
const isMixed = connectionPool.isMixedTransportMode();
console.log('Mixed transport mode:', isMixed);
```

## Monitoring

### Check Transport Type

```typescript
const service = MarketplaceService.getInstance();
const transportType = service.getTransportType();
console.log('Using transport:', transportType); // 'websocket' or 'http'
```

### Check Connection Health

```typescript
const metrics = service.getConnectionMetrics();
console.log('Transport:', metrics.transportType);
console.log('Connection state:', metrics.connectionState.status);
console.log('Is healthy:', metrics.metrics.isHealthy);
```

### Pool Statistics

```typescript
const pool = getConnectionPool();
const stats = pool.getStats();
console.log('Total connections:', stats.totalConnections);
console.log('Networks:', stats.networks);

// Check each network's transport
stats.networks.forEach(network => {
  console.log(`${network.network}: ${network.transportType}`);
});
```

## Testing

### Test HTTP-Only Mode

```bash
# .env.local
# No WebSocket URLs configured
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

Expected: All connections use HTTP transport.

### Test Feature Flag

```bash
# .env.local
NEXT_PUBLIC_ENABLE_WEBSOCKET=false
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

Expected: WebSocket URL is ignored, HTTP transport is used.

### Test Mixed Transport Mode

```bash
# .env.local
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
```

Expected: Fuji uses WebSocket, Avalanche uses HTTP.

## Troubleshooting

### WebSocket Not Working

1. Check feature flag is enabled:
   ```bash
   NEXT_PUBLIC_ENABLE_WEBSOCKET=true
   ```

2. Check WebSocket URL is configured:
   ```bash
   NEXT_PUBLIC_FUJI_WS_URL=wss://...
   ```

3. Check WebSocket URL format (must start with `ws://` or `wss://`)

4. Check RPC provider supports WebSocket

5. Check browser console for connection errors

### Fallback to HTTP

If WebSocket fails, the system automatically falls back to HTTP. Check logs:
```
⚠️ [FUJI] WebSocket creation failed, falling back to HTTP
✅ [FUJI] Using HTTP transport
```

### Mixed Transport Not Working

Ensure each network has independent configuration:
- Each network can have its own WebSocket URL
- Each network can have its own HTTP URL
- Transport selection is independent per network

## Best Practices

1. **Start with HTTP-only**: Test existing functionality
2. **Enable WebSocket on testnet first**: Validate before mainnet
3. **Use feature flag for gradual rollout**: Enable for percentage of users
4. **Monitor connection health**: Track metrics and errors
5. **Have rollback plan ready**: Know how to quickly disable WebSocket
6. **Test mixed transport mode**: Ensure different networks work independently

## Summary

The WebSocket implementation is designed to be:
- **Backward compatible**: Works with existing HTTP-only deployments
- **Flexible**: Feature flag and per-network configuration
- **Reliable**: Automatic fallback to HTTP if WebSocket fails
- **Gradual**: Can be rolled out incrementally
- **Safe**: Easy rollback if issues occur

No code changes are required to maintain HTTP-only mode. WebSocket is an opt-in enhancement that can be enabled when ready.
