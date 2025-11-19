# WebSocket Event Listening Implementation Spec

## Overview

This spec defines the implementation of WebSocket-based event listening for the Entangle marketplace to replace HTTP polling and eliminate "filter not found" errors.

## Problem Statement

The current implementation uses HTTP polling with event filters that expire after ~5 minutes, causing repeated "filter not found" errors and preventing real-time event updates for marketplace activities (listings, offers, trades).

## Solution

Implement WebSocket transport with:
- Automatic reconnection with exponential backoff
- HTTP fallback when WebSocket fails
- Event subscription persistence across reconnections
- Connection health monitoring
- Comprehensive error handling

## Documents

### Specification Documents
- **[requirements.md](./requirements.md)** - Detailed requirements with user stories and acceptance criteria
- **[design.md](./design.md)** - Technical architecture, component designs, and implementation details
- **[tasks.md](./tasks.md)** - Step-by-step implementation task list

### User Documentation
- **[WebSocket Configuration Guide](../../../frontend/docs/WEBSOCKET_CONFIGURATION.md)** - Complete configuration guide with RPC provider examples
- **[WebSocket Usage Guide](../../../frontend/docs/WEBSOCKET_USAGE_GUIDE.md)** - Comprehensive usage guide with examples, troubleshooting, and API reference
- **[Environment Variables Template](../../../frontend/.env.example)** - Updated .env.example with detailed WebSocket documentation

### Code Documentation
All implementation files include comprehensive JSDoc comments:
- `frontend/lib/transport-manager.ts` - Transport selection and switching
- `frontend/lib/connection-manager.ts` - Connection lifecycle and health monitoring
- `frontend/lib/event-listener-manager.ts` - Event subscription management
- `frontend/lib/http-fallback-manager.ts` - HTTP fallback with filter recreation
- `frontend/lib/websocket-errors.ts` - Error categorization and user messages

## Quick Start

### 1. Review Requirements
Read `requirements.md` to understand what we're building and why.

### 2. Study Design
Review `design.md` to understand the technical architecture:
- Transport Manager (WebSocket/HTTP selection)
- Connection Manager (reconnection logic)
- Event Listener Manager (subscription persistence)
- HTTP Fallback Manager (filter recreation)

### 3. Start Implementation
Open `tasks.md` in Kiro and click "Start task" on the first task to begin implementation.

## Key Features

### ✅ WebSocket Support
- Primary transport for event listening
- Real-time push notifications
- No filter expiration issues

### ✅ Automatic Reconnection
- Exponential backoff (1s → 30s)
- Up to 10 reconnection attempts
- Automatic event re-subscription

### ✅ HTTP Fallback
- Activates when WebSocket fails
- Filter recreation on expiration
- Periodic WebSocket restoration attempts

### ✅ Connection Health
- Real-time connection status
- Uptime and metrics tracking
- Error history and diagnostics

### ✅ Backward Compatible
- Works with or without WebSocket URLs
- No breaking changes to existing code
- Feature flag for gradual rollout

## Configuration

### Environment Variables

Add to `.env.local`:

```bash
# WebSocket URLs (optional - falls back to HTTP if not provided)
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://api.avax.network/ext/bc/C/ws

# Or use Alchemy for better reliability (recommended for production)
# NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
# NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY

# Feature flag (optional - defaults to true if WebSocket URL provided)
NEXT_PUBLIC_ENABLE_WEBSOCKET=true

# Fallback behavior (optional - defaults to true)
NEXT_PUBLIC_FALLBACK_TO_HTTP=true
```

## Implementation Order

Follow the tasks in this order for best results:

1. **Configuration** (Tasks 1-2) - Set up environment and network config
2. **Core Managers** (Tasks 3-6) - Build the foundation components
3. **Integration** (Task 7) - Connect everything to MarketplaceService
4. **Error Handling** (Task 8) - Add robust error handling
5. **Monitoring** (Task 9) - Add health checks and metrics
6. **Optimization** (Task 10) - Performance improvements
7. **Compatibility** (Task 11) - Ensure backward compatibility
8. **Documentation** (Task 12)* - Update docs and examples
9. **Testing** (Task 13)* - Validate functionality
10. **Deployment** (Task 14)* - Prepare for production

*Optional tasks - can be done later for faster MVP

## Testing Strategy

### Manual Testing

1. **Normal Operation**
   ```bash
   # Start dev server
   npm run dev
   
   # Open event page
   # Verify WebSocket connection in console
   # Create offer/listing and verify real-time update
   ```

2. **Disconnection Test**
   ```bash
   # Open browser DevTools → Network tab
   # Filter by WS (WebSocket)
   # Right-click WebSocket connection → Close
   # Verify automatic reconnection in console
   # Verify events still work after reconnection
   ```

3. **HTTP Fallback Test**
   ```bash
   # Remove WebSocket URL from .env.local
   # Restart dev server
   # Verify HTTP transport is used
   # Verify events still work
   ```

### Validation Checklist

- [ ] WebSocket connects successfully
- [ ] Events are received in real-time
- [ ] Disconnection triggers reconnection
- [ ] Reconnection restores event listening
- [ ] HTTP fallback works when WebSocket unavailable
- [ ] No "filter not found" errors
- [ ] Connection health is tracked
- [ ] Multiple event listeners work simultaneously
- [ ] Cleanup works on component unmount
- [ ] Backward compatible (works without WebSocket URL)

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                  Event Page Component                   │
│  (Calls setupEventListeners with handlers)              │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              MarketplaceService                         │
│  • Coordinates all managers                             │
│  • Exposes public API                                   │
└──┬──────────────┬──────────────┬──────────────┬─────────┘
   │              │              │              │
   ▼              ▼              ▼              ▼
┌────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│Transport│  │Connection│  │  Event   │  │   HTTP   │
│ Manager│  │ Manager  │  │ Listener │  │ Fallback │
│        │  │          │  │ Manager  │  │ Manager  │
└────┬───┘  └────┬─────┘  └────┬─────┘  └────┬─────┘
     │           │             │             │
     └───────────┴─────────────┴─────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Viem Public Client                         │
│  (WebSocket or HTTP transport)                          │
└─────────────────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│         Avalanche RPC Node (WebSocket/HTTP)             │
└─────────────────────────────────────────────────────────┘
```

## Benefits

### Before (HTTP Polling)
- ❌ Filters expire every 5 minutes
- ❌ "filter not found" errors
- ❌ 0-2 second event delay
- ❌ High bandwidth usage
- ❌ Manual page refresh needed

### After (WebSocket)
- ✅ No filter expiration
- ✅ No filter errors
- ✅ <100ms event latency
- ✅ Low bandwidth usage
- ✅ Real-time updates

## Support

### Common Issues

**Issue: WebSocket connection fails**
- Check WebSocket URL is correct (starts with wss:// or ws://)
- Verify RPC provider supports WebSocket
- Check firewall/proxy settings
- System will automatically fallback to HTTP

**Issue: Events not received**
- Check connection status via `getConnectionState()`
- Verify event listeners are registered
- Check browser console for errors
- Verify smart contract is emitting events

**Issue: Frequent reconnections**
- Check network stability
- Verify RPC provider reliability
- Consider using Alchemy/Infura for better uptime
- Check connection health metrics

### Getting Help

1. Check browser console for detailed logs
2. Review connection state and metrics
3. Check the design document for architecture details
4. Review error codes in WebSocketErrorCode enum

## Next Steps

1. **Read the requirements** - Understand what we're building
2. **Study the design** - Learn the technical architecture
3. **Start task 1** - Begin implementation
4. **Test as you go** - Validate each component
5. **Deploy gradually** - Use feature flags for rollout

## Success Criteria

The implementation is successful when:
- ✅ No "filter not found" errors in console
- ✅ Events are received in real-time (<1 second latency)
- ✅ Automatic reconnection works reliably
- ✅ HTTP fallback activates when needed
- ✅ Connection health is monitored
- ✅ Backward compatible with existing code
- ✅ Production-ready with proper error handling

---

**Ready to start?** Open `tasks.md` and click "Start task" on task 1!
