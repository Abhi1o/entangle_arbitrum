# WebSocket Integration Flow Diagram

## Initialization Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                  MarketplaceService.initialize()                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│              TransportManager.selectTransport()                 │
│  • Check if WebSocket URL is configured                         │
│  • Validate WebSocket URL format                                │
│  • Create WebSocket or HTTP transport                           │
└────────────────────────────┬────────────────────────────────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
                ▼                         ▼
    ┌──────────────────┐      ┌──────────────────┐
    │  WebSocket       │      │  HTTP            │
    │  Transport       │      │  Transport       │
    └────────┬─────────┘      └────────┬─────────┘
             │                         │
             ▼                         ▼
┌──────────────────────┐    ┌──────────────────────┐
│ ConnectionManager    │    │ No connection        │
│ • Initialize         │    │ management needed    │
│ • Setup callbacks    │    │                      │
│ • Start health check │    │                      │
└──────────────────────┘    └──────────────────────┘
```

## Event Listener Setup Flow

```
┌─────────────────────────────────────────────────────────────────┐
│            MarketplaceService.setupEventListeners()             │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│              For each event type (5 total):                     │
│  1. ListingCreated                                              │
│  2. OfferCreated                                                │
│  3. TradeExecuted                                               │
│  4. ListingCancelled                                            │
│  5. OfferCancelled                                              │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         publicClient.watchContractEvent()                       │
│  • Subscribe to blockchain events                               │
│  • Return unsubscribe function                                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         EventListenerManager.register()                         │
│  • Store subscription configuration                             │
│  • Store event handler                                          │
│  • Store unsubscribe function                                   │
│  • Return subscription ID                                       │
└─────────────────────────────────────────────────────────────────┘
```

## Reconnection Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                  WebSocket Disconnects                          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         ConnectionManager.handleDisconnect()                    │
│  • Update connection state                                      │
│  • Trigger onDisconnect callbacks                               │
│  • Schedule reconnection                                        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         ConnectionManager.reconnect()                           │
│  • Wait with exponential backoff                                │
│  • Attempt to reconnect                                         │
│  • Retry up to 10 times                                         │
└────────────────────────────┬────────────────────────────────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
                ▼                         ▼
    ┌──────────────────┐      ┌──────────────────┐
    │  Success         │      │  All retries     │
    │                  │      │  failed          │
    └────────┬─────────┘      └────────┬─────────┘
             │                         │
             ▼                         ▼
┌──────────────────────┐    ┌──────────────────────┐
│ handleConnect()      │    │ Activate HTTP        │
│ • Update state       │    │ Fallback             │
│ • Trigger callbacks  │    │                      │
└────────┬─────────────┘    └────────┬─────────────┘
         │                           │
         ▼                           ▼
┌──────────────────────┐    ┌──────────────────────┐
│ resubscribeAll()     │    │ Switch to HTTP       │
│ • Re-create all      │    │ • Create HTTP client │
│   subscriptions      │    │ • Re-subscribe events│
│ • Restore handlers   │    │ • Start restoration  │
└──────────────────────┘    │   attempts           │
                            └──────────────────────┘
```

## HTTP Fallback and Restoration Flow

```
┌─────────────────────────────────────────────────────────────────┐
│              HTTP Fallback Mode Active                          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│    HTTPFallbackManager.startRestorationAttempts()               │
│  • Check every 60 seconds                                       │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│    HTTPFallbackManager.attemptWebSocketRestore()                │
│  • Try to restore WebSocket connection                          │
└────────────────────────────┬────────────────────────────────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
                ▼                         ▼
    ┌──────────────────┐      ┌──────────────────┐
    │  Success         │      │  Failed          │
    │                  │      │                  │
    └────────┬─────────┘      └────────┬─────────┘
             │                         │
             ▼                         │
┌──────────────────────┐              │
│ Restore WebSocket    │              │
│ • Switch transport   │              │
│ • Create WS client   │              │
│ • Re-init connection │              │
│ • Re-subscribe events│              │
│ • Stop restoration   │              │
└──────────────────────┘              │
                                      │
                                      ▼
                            ┌──────────────────┐
                            │ Continue trying  │
                            │ every 60 seconds │
                            └──────────────────┘
```

## Event Handling Flow

```
┌─────────────────────────────────────────────────────────────────┐
│              Blockchain Event Occurs                            │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         RPC Node Sends Event (WebSocket or HTTP)                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         publicClient.watchContractEvent() receives event        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         Event handler function is called                        │
│  • Parse event data                                             │
│  • Transform to application format                              │
│  • Call registered callback                                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         Application updates UI                                  │
│  • Update state                                                 │
│  • Refresh data                                                 │
│  • Show notifications                                           │
└─────────────────────────────────────────────────────────────────┘
```

## Error Handling Flow

```
┌─────────────────────────────────────────────────────────────────┐
│              WebSocket Error Occurs                             │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         ConnectionManager.handleError()                         │
│  • Log error details                                            │
│  • Increment failure count                                      │
│  • Trigger onError callbacks                                    │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│         ConnectionManager.isRecoverableError()                  │
│  • Check error type                                             │
│  • Determine if reconnection should be attempted                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
                ▼                         ▼
    ┌──────────────────┐      ┌──────────────────┐
    │  Recoverable     │      │  Non-recoverable │
    │  (network error) │      │  (auth error)    │
    └────────┬─────────┘      └────────┬─────────┘
             │                         │
             ▼                         ▼
┌──────────────────────┐    ┌──────────────────────┐
│ Trigger reconnection │    │ Mark as failed       │
│ • Schedule retry     │    │ • Activate fallback  │
│ • Exponential backoff│    │ • No reconnection    │
└──────────────────────┘    └──────────────────────┘
```

## Key Components

### TransportManager
- Selects WebSocket or HTTP transport based on configuration
- Handles switching between transports
- Validates WebSocket URLs

### ConnectionManager
- Monitors WebSocket connection health
- Implements reconnection with exponential backoff
- Triggers callbacks for connection events
- Tracks connection metrics

### EventListenerManager
- Stores all event subscriptions
- Re-subscribes events after reconnection
- Prevents duplicate subscriptions
- Manages subscription lifecycle

### HTTPFallbackManager
- Handles HTTP polling when WebSocket fails
- Manages filter recreation for expired filters
- Attempts periodic WebSocket restoration
- Tracks restoration metrics

## Benefits

1. **Resilient:** Automatic reconnection with exponential backoff
2. **Reliable:** HTTP fallback ensures events are never missed
3. **Efficient:** WebSocket provides real-time updates with low latency
4. **Maintainable:** Clear separation of concerns across managers
5. **Observable:** Comprehensive logging and metrics tracking
