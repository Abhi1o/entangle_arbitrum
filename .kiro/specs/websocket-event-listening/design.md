# Design Document

## Overview

This design document outlines the technical architecture for implementing WebSocket-based event listening in the Entangle marketplace. The solution replaces HTTP polling with WebSocket connections to eliminate filter expiration issues while providing automatic reconnection and HTTP fallback capabilities.

The implementation focuses on three core components:
1. **Transport Manager** - Handles WebSocket/HTTP transport selection and switching
2. **Connection Manager** - Manages WebSocket lifecycle, reconnection, and health monitoring
3. **Event Listener Manager** - Maintains event subscriptions across connection changes

## Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     Marketplace Service                         │
│  (Existing service with enhanced transport management)          │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Transport Manager                           │
│  • Selects WebSocket or HTTP transport                          │
│  • Handles transport switching                                  │
│  • Manages fallback logic                                       │
└────────┬───────────────────────────────────┬────────────────────┘
         │                                   │
         ▼                                   ▼
┌──────────────────────┐          ┌──────────────────────┐
│  Connection Manager  │          │  HTTP Fallback       │
│  (WebSocket)         │          │  Manager             │
│                      │          │                      │
│  • Lifecycle mgmt    │          │  • Filter recreation │
│  • Reconnection      │          │  • Expiration handle │
│  • Health monitoring │          │  • Polling logic     │
└──────────┬───────────┘          └──────────┬───────────┘
           │                                 │
           └────────────┬────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Event Listener Manager                         │
│  • Stores active subscriptions                                  │
│  • Re-subscribes on reconnection                                │
│  • Prevents duplicate subscriptions                             │
│  • Routes events to handlers                                    │
└────────────────┬────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Viem Public Client                           │
│  • WebSocket or HTTP transport                                  │
│  • Event watching (watchContractEvent)                          │
│  • Contract read operations                                     │
└─────────────────────────────────────────────────────────────────┘
```

### Component Interaction Flow

```
Initialization Flow:
──────────────────────

1. MarketplaceService.initialize()
   │
   ├─> TransportManager.selectTransport()
   │   │
   │   ├─> Check if WebSocket URL configured
   │   │   ├─> Yes: Create WebSocket transport
   │   │   └─> No: Create HTTP transport
   │   │
   │   └─> Return selected transport
   │
   ├─> Create PublicClient with transport
   │
   └─> ConnectionManager.initialize()
       │
       ├─> Set up connection monitoring
       ├─> Set up reconnection handlers
       └─> Start health check interval


Event Listening Flow:
─────────────────────

1. setupEventListeners(handlers)
   │
   ├─> EventListenerManager.register(eventName, handler)
   │   │
   │   └─> Store subscription config
   │
   ├─> PublicClient.watchContractEvent()
   │   │
   │   └─> Subscribe via WebSocket/HTTP
   │
   └─> Return unsubscribe function


Reconnection Flow:
──────────────────

1. WebSocket disconnects
   │
   ├─> ConnectionManager.onDisconnect()
   │   │
   │   ├─> Update connection state
   │   ├─> Log disconnection
   │   └─> Trigger reconnection
   │
   ├─> ConnectionManager.reconnect()
   │   │
   │   ├─> Wait (exponential backoff)
   │   ├─> Attempt reconnection
   │   │   │
   │   │   ├─> Success:
   │   │   │   ├─> Update state
   │   │   │   └─> Re-subscribe events
   │   │   │
   │   │   └─> Failure:
   │   │       ├─> Increment retry count
   │   │       └─> Retry or fallback
   │   │
   │   └─> EventListenerManager.resubscribeAll()
   │       │
   │       └─> Re-create all subscriptions
   │
   └─> If all retries fail:
       │
       └─> TransportManager.fallbackToHTTP()
           │
           ├─> Create HTTP transport
           ├─> Create new PublicClient
           └─> Re-subscribe events
```

## Components and Interfaces

### 1. Transport Manager

**Purpose:** Manages transport selection and switching between WebSocket and HTTP.

**Interface:**

```typescript
interface TransportConfig {
  wsUrl?: string;
  httpUrl: string;
  network: SupportedNetwork;
}

interface TransportManager {
  // Select appropriate transport based on configuration
  selectTransport(config: TransportConfig): Transport;
  
  // Get current transport type
  getCurrentTransportType(): 'websocket' | 'http';
  
  // Switch to HTTP fallback
  fallbackToHTTP(): Promise<void>;
  
  // Attempt to restore WebSocket
  restoreWebSocket(): Promise<boolean>;
  
  // Check if WebSocket is available
  isWebSocketAvailable(): boolean;
}
```

**Implementation Details:**

```typescript
class TransportManagerImpl implements TransportManager {
  private currentTransport: Transport | null = null;
  private transportType: 'websocket' | 'http' = 'http';
  private config: TransportConfig | null = null;
  
  selectTransport(config: TransportConfig): Transport {
    this.config = config;
    
    // Prefer WebSocket if available
    if (config.wsUrl && this.validateWebSocketUrl(config.wsUrl)) {
      try {
        this.currentTransport = webSocket(config.wsUrl, {
          reconnect: false, // We handle reconnection ourselves
          timeout: 10000,
        });
        this.transportType = 'websocket';
        console.log('✅ Using WebSocket transport:', config.wsUrl);
        return this.currentTransport;
      } catch (error) {
        console.warn('⚠️ WebSocket creation failed, falling back to HTTP:', error);
      }
    }
    
    // Fallback to HTTP
    this.currentTransport = http(config.httpUrl, {
      timeout: 10000,
      retryCount: 3,
    });
    this.transportType = 'http';
    console.log('✅ Using HTTP transport:', config.httpUrl);
    return this.currentTransport;
  }
  
  private validateWebSocketUrl(url: string): boolean {
    return url.startsWith('wss://') || url.startsWith('ws://');
  }
  
  async fallbackToHTTP(): Promise<void> {
    if (!this.config) throw new Error('Transport not configured');
    
    console.log('🔄 Falling back to HTTP transport');
    this.currentTransport = http(this.config.httpUrl);
    this.transportType = 'http';
  }
  
  async restoreWebSocket(): Promise<boolean> {
    if (!this.config?.wsUrl) return false;
    
    try {
      console.log('🔄 Attempting to restore WebSocket connection');
      this.currentTransport = webSocket(this.config.wsUrl);
      this.transportType = 'websocket';
      return true;
    } catch (error) {
      console.warn('⚠️ WebSocket restoration failed:', error);
      return false;
    }
  }
}
```

### 2. Connection Manager

**Purpose:** Manages WebSocket connection lifecycle, health monitoring, and reconnection logic.

**Interface:**

```typescript
interface ConnectionState {
  status: 'connecting' | 'connected' | 'disconnected' | 'failed';
  lastConnected: number | null;
  reconnectAttempts: number;
  uptime: number;
  failureCount: number;
}

interface ConnectionManager {
  // Initialize connection monitoring
  initialize(transport: Transport): void;
  
  // Get current connection state
  getState(): ConnectionState;
  
  // Manually trigger reconnection
  reconnect(): Promise<boolean>;
  
  // Check connection health
  isHealthy(): boolean;
  
  // Clean up resources
  cleanup(): void;
  
  // Event handlers
  onConnect(callback: () => void): void;
  onDisconnect(callback: () => void): void;
  onError(callback: (error: Error) => void): void;
}
```

**Implementation Details:**

```typescript
class ConnectionManagerImpl implements ConnectionManager {
  private state: ConnectionState = {
    status: 'disconnected',
    lastConnected: null,
    reconnectAttempts: 0,
    uptime: 0,
    failureCount: 0,
  };
  
  private reconnectTimer: NodeJS.Timeout | null = null;
  private healthCheckInterval: NodeJS.Timeout | null = null;
  private maxReconnectAttempts = 10;
  private baseDelay = 1000; // 1 second
  private maxDelay = 30000; // 30 seconds
  
  private callbacks = {
    onConnect: [] as (() => void)[],
    onDisconnect: [] as (() => void)[],
    onError: [] as ((error: Error) => void)[],
  };
  
  initialize(transport: Transport): void {
    this.state.status = 'connecting';
    
    // Set up health check (ping every 30 seconds)
    this.healthCheckInterval = setInterval(() => {
      this.checkHealth();
    }, 30000);
    
    // Simulate connection success (WebSocket connects automatically)
    setTimeout(() => {
      this.handleConnect();
    }, 100);
  }
  
  private handleConnect(): void {
    this.state.status = 'connected';
    this.state.lastConnected = Date.now();
    this.state.reconnectAttempts = 0;
    
    console.log('✅ WebSocket connected');
    this.callbacks.onConnect.forEach(cb => cb());
  }
  
  private handleDisconnect(): void {
    if (this.state.status === 'disconnected') return;
    
    this.state.status = 'disconnected';
    console.log('❌ WebSocket disconnected');
    
    this.callbacks.onDisconnect.forEach(cb => cb());
    
    // Trigger reconnection
    this.scheduleReconnect();
  }
  
  private handleError(error: Error): void {
    console.error('❌ WebSocket error:', error);
    this.state.failureCount++;
    
    this.callbacks.onError.forEach(cb => cb(error));
    
    // Trigger reconnection for recoverable errors
    if (this.isRecoverableError(error)) {
      this.handleDisconnect();
    } else {
      this.state.status = 'failed';
    }
  }
  
  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    if (this.state.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Max reconnection attempts reached');
      this.state.status = 'failed';
      return;
    }
    
    // Exponential backoff
    const delay = Math.min(
      this.baseDelay * Math.pow(2, this.state.reconnectAttempts),
      this.maxDelay
    );
    
    console.log(`⏳ Scheduling reconnection attempt ${this.state.reconnectAttempts + 1} in ${delay}ms`);
    
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnect();
    }, delay);
  }
  
  async reconnect(): Promise<boolean> {
    this.state.reconnectAttempts++;
    this.state.status = 'connecting';
    
    console.log(`🔄 Reconnection attempt ${this.state.reconnectAttempts}/${this.maxReconnectAttempts}`);
    
    try {
      // Attempt to reconnect (handled by transport manager)
      // This is a simplified version - actual implementation would
      // coordinate with TransportManager
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      this.handleConnect();
      return true;
    } catch (error) {
      console.error('❌ Reconnection failed:', error);
      this.scheduleReconnect();
      return false;
    }
  }
  
  private checkHealth(): void {
    // Simple health check - in production, this would ping the server
    if (this.state.status === 'connected') {
      this.state.uptime = Date.now() - (this.state.lastConnected || Date.now());
    }
  }
  
  private isRecoverableError(error: Error): boolean {
    const recoverableErrors = [
      'ECONNRESET',
      'ETIMEDOUT',
      'ECONNREFUSED',
      'network timeout',
      'connection reset',
    ];
    
    return recoverableErrors.some(msg => 
      error.message.toLowerCase().includes(msg.toLowerCase())
    );
  }
  
  isHealthy(): boolean {
    return this.state.status === 'connected';
  }
  
  cleanup(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }
  
  // Event registration methods
  onConnect(callback: () => void): void {
    this.callbacks.onConnect.push(callback);
  }
  
  onDisconnect(callback: () => void): void {
    this.callbacks.onDisconnect.push(callback);
  }
  
  onError(callback: (error: Error) => void): void {
    this.callbacks.onError.push(callback);
  }
}
```

### 3. Event Listener Manager

**Purpose:** Maintains event subscriptions and re-subscribes them after reconnection.

**Interface:**

```typescript
interface EventSubscription {
  eventName: string;
  tokenId?: string;
  handler: (data: any) => void;
  unsubscribe?: () => void;
}

interface EventListenerManager {
  // Register a new event listener
  register(subscription: EventSubscription): string;
  
  // Unregister an event listener
  unregister(subscriptionId: string): void;
  
  // Re-subscribe all active listeners
  resubscribeAll(publicClient: PublicClient): Promise<void>;
  
  // Get all active subscriptions
  getActiveSubscriptions(): EventSubscription[];
  
  // Clear all subscriptions
  clearAll(): void;
}
```

**Implementation Details:**

```typescript
class EventListenerManagerImpl implements EventListenerManager {
  private subscriptions = new Map<string, EventSubscription>();
  private subscriptionCounter = 0;
  
  register(subscription: EventSubscription): string {
    const id = `sub_${++this.subscriptionCounter}`;
    this.subscriptions.set(id, subscription);
    console.log(`📝 Registered event listener: ${subscription.eventName} (${id})`);
    return id;
  }
  
  unregister(subscriptionId: string): void {
    const subscription = this.subscriptions.get(subscriptionId);
    if (subscription?.unsubscribe) {
      subscription.unsubscribe();
    }
    this.subscriptions.delete(subscriptionId);
    console.log(`🗑️ Unregistered event listener: ${subscriptionId}`);
  }
  
  async resubscribeAll(publicClient: PublicClient): Promise<void> {
    console.log(`🔄 Re-subscribing ${this.subscriptions.size} event listeners`);
    
    const resubscribePromises: Promise<void>[] = [];
    
    for (const [id, subscription] of this.subscriptions.entries()) {
      const promise = this.resubscribeSingle(id, subscription, publicClient);
      resubscribePromises.push(promise);
    }
    
    await Promise.allSettled(resubscribePromises);
    console.log('✅ All event listeners re-subscribed');
  }
  
  private async resubscribeSingle(
    id: string,
    subscription: EventSubscription,
    publicClient: PublicClient
  ): Promise<void> {
    try {
      // Unsubscribe old listener if exists
      if (subscription.unsubscribe) {
        subscription.unsubscribe();
      }
      
      // Create new subscription
      const unsubscribe = publicClient.watchContractEvent({
        address: process.env.NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS as Address,
        abi: NFT_MARKETPLACE_ABI,
        eventName: subscription.eventName,
        args: subscription.tokenId ? { tokenId: BigInt(subscription.tokenId) } : undefined,
        onLogs: (logs) => {
          logs.forEach(log => subscription.handler(log));
        },
        onError: (error) => {
          console.error(`❌ Error in ${subscription.eventName} listener:`, error);
        }
      });
      
      // Update subscription with new unsubscribe function
      subscription.unsubscribe = unsubscribe;
      this.subscriptions.set(id, subscription);
      
      console.log(`✅ Re-subscribed: ${subscription.eventName} (${id})`);
    } catch (error) {
      console.error(`❌ Failed to re-subscribe ${subscription.eventName}:`, error);
    }
  }
  
  getActiveSubscriptions(): EventSubscription[] {
    return Array.from(this.subscriptions.values());
  }
  
  clearAll(): void {
    for (const subscription of this.subscriptions.values()) {
      if (subscription.unsubscribe) {
        subscription.unsubscribe();
      }
    }
    this.subscriptions.clear();
    console.log('🗑️ Cleared all event listeners');
  }
}
```

### 4. HTTP Fallback Manager

**Purpose:** Handles HTTP polling with filter recreation when WebSocket is unavailable.

**Interface:**

```typescript
interface FilterState {
  filterId: string | null;
  lastRecreated: number;
  recreationCount: number;
}

interface HTTPFallbackManager {
  // Initialize HTTP fallback mode
  initialize(publicClient: PublicClient): void;
  
  // Handle filter expiration
  handleFilterExpiration(eventName: string): Promise<void>;
  
  // Recreate expired filter
  recreateFilter(eventName: string): Promise<string>;
  
  // Clean up filters
  cleanup(): void;
}
```

**Implementation Details:**

```typescript
class HTTPFallbackManagerImpl implements HTTPFallbackManager {
  private filters = new Map<string, FilterState>();
  private publicClient: PublicClient | null = null;
  
  initialize(publicClient: PublicClient): void {
    this.publicClient = publicClient;
    console.log('🔄 HTTP fallback mode activated');
  }
  
  async handleFilterExpiration(eventName: string): Promise<void> {
    console.log(`⚠️ Filter expired for ${eventName}, recreating...`);
    
    try {
      const newFilterId = await this.recreateFilter(eventName);
      
      const state = this.filters.get(eventName) || {
        filterId: null,
        lastRecreated: 0,
        recreationCount: 0,
      };
      
      state.filterId = newFilterId;
      state.lastRecreated = Date.now();
      state.recreationCount++;
      
      this.filters.set(eventName, state);
      
      console.log(`✅ Filter recreated for ${eventName}: ${newFilterId}`);
    } catch (error) {
      console.error(`❌ Failed to recreate filter for ${eventName}:`, error);
    }
  }
  
  async recreateFilter(eventName: string): Promise<string> {
    if (!this.publicClient) {
      throw new Error('Public client not initialized');
    }
    
    // This is a simplified version - actual implementation would
    // use viem's filter creation methods
    return `filter_${Date.now()}`;
  }
  
  cleanup(): void {
    this.filters.clear();
    console.log('🗑️ Cleaned up HTTP fallback filters');
  }
}
```

## Data Models

### Configuration Models

```typescript
// Environment configuration extension
interface WebSocketConfig {
  fujiWsUrl?: string;
  avalancheWsUrl?: string;
  enableWebSocket: boolean;
  fallbackToHTTP: boolean;
  reconnectAttempts: number;
  reconnectDelay: number;
  maxReconnectDelay: number;
}

// Network configuration extension
interface NetworkConfig {
  chain: Chain;
  contractAddress: Address;
  rpcUrl: string;
  wsUrl?: string;  // NEW: WebSocket URL
  explorer: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}
```

### State Models

```typescript
// Connection state
interface ConnectionState {
  status: 'connecting' | 'connected' | 'disconnected' | 'failed';
  transportType: 'websocket' | 'http';
  lastConnected: number | null;
  reconnectAttempts: number;
  uptime: number;
  failureCount: number;
  errorHistory: Array<{
    timestamp: number;
    error: string;
    recoverable: boolean;
  }>;
}

// Event subscription state
interface SubscriptionState {
  id: string;
  eventName: string;
  tokenId?: string;
  createdAt: number;
  lastEventAt: number | null;
  eventCount: number;
  isActive: boolean;
}
```

## Error Handling

### Error Categories

```typescript
enum WebSocketErrorCode {
  CONNECTION_FAILED = 'WS_CONNECTION_FAILED',
  CONNECTION_TIMEOUT = 'WS_CONNECTION_TIMEOUT',
  CONNECTION_CLOSED = 'WS_CONNECTION_CLOSED',
  INVALID_URL = 'WS_INVALID_URL',
  AUTHENTICATION_FAILED = 'WS_AUTH_FAILED',
  MAX_RETRIES_EXCEEDED = 'WS_MAX_RETRIES',
  SUBSCRIPTION_FAILED = 'WS_SUBSCRIPTION_FAILED',
}

class WebSocketError extends Error {
  code: WebSocketErrorCode;
  recoverable: boolean;
  
  constructor(code: WebSocketErrorCode, message: string, recoverable: boolean = true) {
    super(message);
    this.name = 'WebSocketError';
    this.code = code;
    this.recoverable = recoverable;
  }
}
```

### Error Handling Strategy

```typescript
class ErrorHandler {
  handleWebSocketError(error: WebSocketError): void {
    console.error(`❌ WebSocket Error [${error.code}]:`, error.message);
    
    switch (error.code) {
      case WebSocketErrorCode.CONNECTION_FAILED:
      case WebSocketErrorCode.CONNECTION_TIMEOUT:
      case WebSocketErrorCode.CONNECTION_CLOSED:
        // Recoverable - trigger reconnection
        this.triggerReconnection();
        break;
        
      case WebSocketErrorCode.INVALID_URL:
      case WebSocketErrorCode.AUTHENTICATION_FAILED:
        // Non-recoverable - fallback to HTTP
        this.fallbackToHTTP();
        break;
        
      case WebSocketErrorCode.MAX_RETRIES_EXCEEDED:
        // Give up on WebSocket, use HTTP
        this.fallbackToHTTP();
        this.notifyUser('Using HTTP fallback due to connection issues');
        break;
        
      case WebSocketErrorCode.SUBSCRIPTION_FAILED:
        // Retry subscription
        this.retrySubscription();
        break;
    }
  }
}
```

## Testing Strategy

### Unit Tests

```typescript
describe('TransportManager', () => {
  it('should select WebSocket when URL is provided', () => {
    const manager = new TransportManagerImpl();
    const transport = manager.selectTransport({
      wsUrl: 'wss://test.example.com',
      httpUrl: 'https://test.example.com',
      network: 'FUJI'
    });
    expect(manager.getCurrentTransportType()).toBe('websocket');
  });
  
  it('should fallback to HTTP when WebSocket URL is invalid', () => {
    const manager = new TransportManagerImpl();
    const transport = manager.selectTransport({
      wsUrl: 'invalid-url',
      httpUrl: 'https://test.example.com',
      network: 'FUJI'
    });
    expect(manager.getCurrentTransportType()).toBe('http');
  });
});

describe('ConnectionManager', () => {
  it('should reconnect with exponential backoff', async () => {
    const manager = new ConnectionManagerImpl();
    // Test implementation
  });
  
  it('should give up after max retries', async () => {
    const manager = new ConnectionManagerImpl();
    // Test implementation
  });
});

describe('EventListenerManager', () => {
  it('should re-subscribe all listeners after reconnection', async () => {
    const manager = new EventListenerManagerImpl();
    // Test implementation
  });
  
  it('should prevent duplicate subscriptions', () => {
    const manager = new EventListenerManagerImpl();
    // Test implementation
  });
});
```

### Integration Tests

```typescript
describe('WebSocket Integration', () => {
  it('should receive events via WebSocket', async () => {
    // Test with real WebSocket connection
  });
  
  it('should fallback to HTTP when WebSocket fails', async () => {
    // Test fallback mechanism
  });
  
  it('should restore WebSocket after HTTP fallback', async () => {
    // Test restoration logic
  });
});
```

### Manual Testing Scenarios

1. **Normal Operation**
   - Connect to WebSocket
   - Subscribe to events
   - Verify events are received
   - Check connection health

2. **Disconnection Recovery**
   - Disconnect WebSocket manually
   - Verify reconnection attempts
   - Verify events resume after reconnection

3. **HTTP Fallback**
   - Block WebSocket connection
   - Verify HTTP fallback activates
   - Verify events still work via HTTP

4. **WebSocket Restoration**
   - Start in HTTP fallback mode
   - Restore WebSocket availability
   - Verify automatic restoration

## Performance Considerations

### Connection Pooling

- Reuse single WebSocket connection per network
- Avoid creating multiple connections for same endpoint
- Implement connection sharing across components

### Memory Management

- Limit maximum event listeners (50 per connection)
- Clean up subscriptions when components unmount
- Clear event history after threshold (1000 events)

### Network Efficiency

- Batch event subscriptions when possible
- Use binary protocol if supported
- Implement message compression

### Monitoring Metrics

```typescript
interface PerformanceMetrics {
  connectionUptime: number;
  reconnectionCount: number;
  averageReconnectionTime: number;
  eventLatency: number;
  eventsReceived: number;
  subscriptionCount: number;
  memoryUsage: number;
}
```

## Security Considerations

### WebSocket Security

- Always use WSS (WebSocket Secure) in production
- Validate WebSocket URLs before connection
- Implement connection timeout (10 seconds)
- Rate limit reconnection attempts

### Data Validation

- Validate all incoming event data
- Sanitize event parameters
- Verify event signatures if available

### Error Information

- Don't expose sensitive connection details in errors
- Log detailed errors server-side only
- Show user-friendly messages to clients

## Migration Path

### Phase 1: Add WebSocket Support (Backward Compatible)

1. Add WebSocket URL configuration
2. Implement transport selection logic
3. Keep HTTP as default
4. Test WebSocket in development

### Phase 2: Enable WebSocket by Default

1. Set WebSocket as primary transport
2. Keep HTTP fallback active
3. Monitor connection stability
4. Gather performance metrics

### Phase 3: Optimize and Harden

1. Implement advanced reconnection strategies
2. Add connection pooling
3. Optimize event subscription
4. Add comprehensive monitoring

## Deployment Strategy

### Development Environment

```bash
# .env.local
NEXT_PUBLIC_FUJI_WS_URL=wss://api.avax-test.network/ext/bc/C/ws
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

### Production Environment

```bash
# .env.production
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_KEY
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_KEY
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_FALLBACK_TO_HTTP=true
```

### Rollout Plan

1. **Week 1**: Deploy to development, test thoroughly
2. **Week 2**: Deploy to staging, monitor for 3 days
3. **Week 3**: Deploy to 10% of production users
4. **Week 4**: Deploy to 50% of production users
5. **Week 5**: Deploy to 100% of production users

### Rollback Plan

If issues occur:
1. Set `NEXT_PUBLIC_ENABLE_WEBSOCKET=false`
2. Redeploy application
3. All connections will use HTTP
4. No code changes required
