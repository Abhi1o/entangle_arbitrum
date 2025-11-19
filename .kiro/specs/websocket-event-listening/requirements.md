# Requirements Document

## Introduction

This specification defines the requirements for implementing WebSocket-based event listening in the Entangle marketplace to replace the current HTTP polling approach that suffers from filter expiration issues. The implementation will provide real-time event notifications for marketplace activities (listings, offers, trades) with automatic reconnection and fallback mechanisms.

## Glossary

- **WebSocket**: A communication protocol providing full-duplex communication channels over a single TCP connection, enabling real-time data push from server to client
- **RPC Node**: Remote Procedure Call node that provides blockchain data access via HTTP or WebSocket endpoints
- **Event Filter**: A subscription mechanism to receive notifications when specific blockchain events occur
- **Transport**: The underlying communication mechanism (HTTP or WebSocket) used by the blockchain client library
- **Viem**: TypeScript library for Ethereum-compatible blockchain interactions
- **Public Client**: Read-only blockchain client for querying data and listening to events
- **Marketplace Service**: Service class managing NFT marketplace operations including event listening
- **Filter Expiration**: Automatic deletion of event filters by RPC nodes after ~5 minutes of inactivity
- **Reconnection Logic**: Automatic mechanism to re-establish WebSocket connections after disconnection
- **Fallback Mechanism**: Automatic switch to alternative transport (HTTP) when primary transport (WebSocket) fails
- **Connection Health**: Status indicator showing whether WebSocket connection is active and functioning

## Requirements

### Requirement 1: WebSocket Configuration

**User Story:** As a developer, I want to configure WebSocket RPC endpoints for different networks, so that the application can use WebSocket connections for event listening.

#### Acceptance Criteria

1. THE System SHALL provide configuration options for WebSocket URLs for Fuji testnet
2. THE System SHALL provide configuration options for WebSocket URLs for Avalanche mainnet
3. THE System SHALL validate WebSocket URL format (must start with "wss://" or "ws://")
4. THE System SHALL store WebSocket URLs in environment variables with prefix "NEXT_PUBLIC_"
5. WHERE WebSocket URL is not provided, THE System SHALL use HTTP URL as fallback

### Requirement 2: WebSocket Transport Implementation

**User Story:** As a developer, I want the marketplace service to use WebSocket transport for blockchain connections, so that event listening works reliably without filter expiration.

#### Acceptance Criteria

1. WHEN WebSocket URL is available, THE Marketplace Service SHALL create public client with WebSocket transport
2. THE Marketplace Service SHALL initialize WebSocket connection during service initialization
3. THE Marketplace Service SHALL maintain a single WebSocket connection per network
4. THE Marketplace Service SHALL use the WebSocket connection for all event listening operations
5. WHERE WebSocket connection fails during initialization, THE Marketplace Service SHALL fall back to HTTP transport

### Requirement 3: Automatic Reconnection Logic

**User Story:** As a user, I want the application to automatically reconnect when WebSocket connection drops, so that I continue receiving real-time updates without manual intervention.

#### Acceptance Criteria

1. WHEN WebSocket connection is lost, THE System SHALL detect the disconnection within 5 seconds
2. WHEN disconnection is detected, THE System SHALL attempt to reconnect with exponential backoff strategy
3. THE System SHALL wait 1 second before first reconnection attempt
4. THE System SHALL double the wait time for each subsequent attempt (1s, 2s, 4s, 8s, 16s)
5. THE System SHALL cap maximum wait time at 30 seconds between reconnection attempts
6. THE System SHALL attempt reconnection up to 10 times before giving up
7. WHEN reconnection succeeds, THE System SHALL re-establish all active event listeners
8. WHEN all reconnection attempts fail, THE System SHALL fall back to HTTP transport

### Requirement 4: HTTP Fallback Mechanism

**User Story:** As a user, I want the application to continue functioning with HTTP polling when WebSocket fails, so that I still receive updates even if WebSocket is unavailable.

#### Acceptance Criteria

1. WHEN WebSocket connection fails after all reconnection attempts, THE System SHALL switch to HTTP transport
2. WHEN using HTTP fallback, THE System SHALL implement filter recreation logic to handle filter expiration
3. WHEN HTTP filter expires (returns "filter not found" error), THE System SHALL recreate the filter automatically
4. THE System SHALL log fallback activation with reason for WebSocket failure
5. THE System SHALL periodically attempt to restore WebSocket connection (every 60 seconds) while in fallback mode

### Requirement 5: Connection Health Monitoring

**User Story:** As a developer, I want to monitor WebSocket connection health, so that I can diagnose issues and track connection stability.

#### Acceptance Criteria

1. THE System SHALL track WebSocket connection state (connecting, connected, disconnected, failed)
2. THE System SHALL expose connection health status via public method
3. THE System SHALL emit connection state change events for monitoring
4. THE System SHALL track connection metrics (uptime, reconnection count, failure count)
5. THE System SHALL log connection state changes with timestamps

### Requirement 6: Error Handling and Recovery

**User Story:** As a user, I want the application to handle WebSocket errors gracefully, so that temporary network issues don't break the application.

#### Acceptance Criteria

1. WHEN WebSocket error occurs, THE System SHALL log error details with error code and message
2. THE System SHALL categorize errors as recoverable or non-recoverable
3. WHEN error is recoverable (network timeout, connection reset), THE System SHALL trigger reconnection logic
4. WHEN error is non-recoverable (invalid URL, authentication failure), THE System SHALL fall back to HTTP immediately
5. THE System SHALL provide user-friendly error messages for common error scenarios

### Requirement 7: Event Listener Management

**User Story:** As a developer, I want event listeners to persist across reconnections, so that the application continues receiving events after connection recovery.

#### Acceptance Criteria

1. THE System SHALL store active event listener configurations in memory
2. WHEN WebSocket reconnects, THE System SHALL automatically re-subscribe to all stored event listeners
3. THE System SHALL preserve event handler callbacks across reconnections
4. THE System SHALL prevent duplicate event subscriptions during reconnection
5. WHEN event listener is removed, THE System SHALL remove it from stored configurations

### Requirement 8: Performance Optimization

**User Story:** As a user, I want WebSocket connections to be efficient, so that the application performs well and doesn't waste resources.

#### Acceptance Criteria

1. THE System SHALL reuse single WebSocket connection for multiple event listeners
2. THE System SHALL batch event subscriptions when possible
3. THE System SHALL implement connection pooling for multiple networks
4. THE System SHALL close WebSocket connections when no longer needed
5. THE System SHALL limit maximum number of concurrent event listeners to 50

### Requirement 9: Testing and Validation

**User Story:** As a developer, I want to test WebSocket functionality, so that I can verify it works correctly before deployment.

#### Acceptance Criteria

1. THE System SHALL provide test mode that simulates WebSocket disconnections
2. THE System SHALL provide test mode that simulates reconnection scenarios
3. THE System SHALL provide test mode that simulates fallback to HTTP
4. THE System SHALL log detailed connection events in development mode
5. THE System SHALL provide manual reconnection trigger for testing purposes

### Requirement 10: Backward Compatibility

**User Story:** As a developer, I want the WebSocket implementation to be backward compatible, so that existing code continues working without modifications.

#### Acceptance Criteria

1. WHERE WebSocket URL is not configured, THE System SHALL use HTTP transport without errors
2. THE System SHALL maintain existing API interface for marketplace service
3. THE System SHALL not break existing event listener implementations
4. THE System SHALL support both WebSocket and HTTP transports simultaneously for different networks
5. THE System SHALL provide migration path from HTTP to WebSocket without code changes
