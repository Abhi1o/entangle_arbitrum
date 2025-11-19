# Implementation Plan

- [x] 1. Add WebSocket configuration to environment
  - Add WebSocket URL environment variables for Fuji and Avalanche networks
  - Update env-config.ts to include WebSocket configuration methods
  - Add validation for WebSocket URL format
  - Update .env.local with example WebSocket URLs
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. Extend network configuration with WebSocket support
  - Update NetworkConfig interface to include optional wsUrl field
  - Modify CONTRACT_CONFIG to include WebSocket URLs for each network
  - Update getNetworkConfig to return WebSocket URLs
  - Add helper method to check if WebSocket is available for a network
  - _Requirements: 1.1, 1.2, 10.4_

- [x] 3. Implement Transport Manager
- [x] 3.1 Create TransportManager interface and types
  - Define TransportConfig interface with wsUrl, httpUrl, and network fields
  - Define TransportManager interface with transport selection methods
  - Create TransportType enum for 'websocket' and 'http'
  - _Requirements: 2.1, 2.2_

- [x] 3.2 Implement TransportManager class
  - Implement selectTransport method with WebSocket preference logic
  - Implement getCurrentTransportType method
  - Implement fallbackToHTTP method for switching transports
  - Implement restoreWebSocket method for recovery
  - Implement isWebSocketAvailable check
  - Add WebSocket URL validation (must start with wss:// or ws://)
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 4.1, 4.2_

- [x] 4. Implement Connection Manager
- [x] 4.1 Create ConnectionManager interface and state models
  - Define ConnectionState interface with status, timestamps, and metrics
  - Define ConnectionManager interface with lifecycle methods
  - Create WebSocketErrorCode enum for error categorization
  - Define callback types for connection events
  - _Requirements: 5.1, 5.2, 6.1, 6.2_

- [x] 4.2 Implement ConnectionManager class core functionality
  - Implement initialize method to set up connection monitoring
  - Implement getState method to expose connection state
  - Implement isHealthy method for health checks
  - Implement cleanup method for resource disposal
  - Add event callback registration methods (onConnect, onDisconnect, onError)
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 4.3 Implement reconnection logic with exponential backoff
  - Implement scheduleReconnect with exponential backoff calculation
  - Implement reconnect method with retry logic
  - Set base delay to 1 second, max delay to 30 seconds
  - Set maximum reconnection attempts to 10
  - Track reconnection attempts in state
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [x] 4.4 Implement connection event handlers
  - Implement handleConnect to update state and trigger callbacks
  - Implement handleDisconnect to trigger reconnection
  - Implement handleError with error categorization
  - Implement isRecoverableError to determine reconnection eligibility
  - _Requirements: 3.7, 3.8, 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 4.5 Implement connection health monitoring
  - Implement checkHealth method with periodic health checks
  - Set up health check interval (every 30 seconds)
  - Track connection uptime in state
  - Update connection metrics (failure count, uptime)
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 5. Implement Event Listener Manager
- [x] 5.1 Create EventListenerManager interface and models
  - Define EventSubscription interface with event details and handler
  - Define EventListenerManager interface with subscription methods
  - Create SubscriptionState interface for tracking subscription status
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 5.2 Implement EventListenerManager class
  - Implement register method to store event subscriptions
  - Implement unregister method to remove subscriptions
  - Implement getActiveSubscriptions to list all active listeners
  - Implement clearAll to remove all subscriptions
  - Use Map to store subscriptions with unique IDs
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 5.3 Implement subscription persistence across reconnections
  - Implement resubscribeAll method to restore all listeners
  - Implement resubscribeSingle helper for individual re-subscription
  - Store subscription configuration (eventName, tokenId, handler)
  - Update unsubscribe functions after reconnection
  - Handle re-subscription errors gracefully
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 6. Implement HTTP Fallback Manager
- [x] 6.1 Create HTTPFallbackManager interface and models
  - Define FilterState interface to track filter status
  - Define HTTPFallbackManager interface with filter management methods
  - _Requirements: 4.2, 4.3_

- [x] 6.2 Implement HTTPFallbackManager class
  - Implement initialize method for fallback mode activation
  - Implement handleFilterExpiration to detect and handle expired filters
  - Implement recreateFilter to create new filters after expiration
  - Track filter recreation count and timestamps
  - _Requirements: 4.2, 4.3, 4.4_

- [x] 6.3 Implement periodic WebSocket restoration attempts
  - Add restoration timer (check every 60 seconds)
  - Implement attemptWebSocketRestore method
  - Switch back to WebSocket when available
  - Re-subscribe events after restoration
  - _Requirements: 4.5_

- [x] 7. Integrate components into MarketplaceService
- [x] 7.1 Update MarketplaceService initialization
  - Add TransportManager instance to service
  - Add ConnectionManager instance to service
  - Add EventListenerManager instance to service
  - Add HTTPFallbackManager instance to service
  - Update initialize method to set up all managers
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 7.2 Update public client creation with transport selection
  - Use TransportManager to select appropriate transport
  - Create public client with selected transport (WebSocket or HTTP)
  - Initialize ConnectionManager with transport
  - Set up connection event handlers
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 7.3 Update setupEventListeners to use EventListenerManager
  - Register all event subscriptions with EventListenerManager
  - Store subscription IDs for cleanup
  - Update removeEventListeners to use EventListenerManager
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 7.4 Implement connection event handlers in MarketplaceService
  - Add onConnect handler to log connection success
  - Add onDisconnect handler to trigger reconnection
  - Add onError handler to categorize and handle errors
  - Implement fallback activation when max retries exceeded
  - _Requirements: 3.7, 3.8, 4.1, 4.2, 6.3, 6.4, 6.5_

- [x] 7.5 Update event listener methods to handle reconnection
  - Modify listenForListingCreated to work with EventListenerManager
  - Modify listenForOfferCreated to work with EventListenerManager
  - Modify listenForTradeExecuted to work with EventListenerManager
  - Modify listenForListingCancelled to work with EventListenerManager
  - Modify listenForOfferCancelled to work with EventListenerManager
  - Ensure all listeners are re-subscribed after reconnection
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 8. Add error handling and recovery
- [x] 8.1 Create WebSocket error classes
  - Create WebSocketError class extending Error
  - Define WebSocketErrorCode enum with all error types
  - Add recoverable flag to determine reconnection eligibility
  - _Requirements: 6.1, 6.2, 6.3_

- [x] 8.2 Implement error categorization logic
  - Implement isRecoverableError method
  - Categorize network errors as recoverable
  - Categorize authentication errors as non-recoverable
  - Categorize timeout errors as recoverable
  - _Requirements: 6.2, 6.3, 6.4_

- [x] 8.3 Implement error handling in event listeners
  - Wrap event handlers with try-catch blocks
  - Log errors with context (event name, tokenId)
  - Trigger reconnection for recoverable errors
  - Trigger fallback for non-recoverable errors
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 8.4 Add user-friendly error messages
  - Create error message mapping for common errors
  - Implement getUserMessage method in WebSocketError
  - Add suggested actions for each error type
  - Display errors to users via toast notifications
  - _Requirements: 6.5_

- [x] 9. Add connection health monitoring and metrics
- [x] 9.1 Implement connection state tracking
  - Track connection status (connecting, connected, disconnected, failed)
  - Track last connected timestamp
  - Track reconnection attempts count
  - Track connection uptime
  - Track failure count
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 9.2 Implement health check mechanism
  - Add periodic health check (every 30 seconds)
  - Implement ping/pong if supported by WebSocket
  - Update uptime metrics
  - Detect stale connections
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 9.3 Add connection metrics logging
  - Log connection state changes with timestamps
  - Log reconnection attempts and results
  - Log fallback activations
  - Log error occurrences with details
  - _Requirements: 5.5_

- [x] 9.4 Expose connection health via public API
  - Add getConnectionState method to MarketplaceService
  - Add isWebSocketConnected method
  - Add getConnectionMetrics method
  - Allow components to check connection health
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 10. Implement performance optimizations
- [x] 10.1 Implement connection reuse
  - Ensure single WebSocket connection per network
  - Share connection across multiple event listeners
  - Implement connection pooling for multiple networks
  - _Requirements: 8.1, 8.3_

- [x] 10.2 Optimize event subscription
  - Batch event subscriptions when possible
  - Prevent duplicate subscriptions for same event
  - Limit maximum concurrent listeners to 50
  - _Requirements: 8.2, 8.5_

- [x] 10.3 Implement resource cleanup
  - Close WebSocket connections when no longer needed
  - Clear event listeners on component unmount
  - Clean up timers and intervals
  - Prevent memory leaks
  - _Requirements: 8.4_

- [x] 11. Add backward compatibility support
- [x] 11.1 Ensure HTTP-only mode works without changes
  - Allow WebSocket URL to be optional
  - Default to HTTP when WebSocket URL not provided
  - Maintain existing API interface
  - _Requirements: 10.1, 10.2, 10.3_

- [x] 11.2 Add feature flag for WebSocket
  - Add NEXT_PUBLIC_ENABLE_WEBSOCKET environment variable
  - Check feature flag before using WebSocket
  - Allow gradual rollout of WebSocket feature
  - _Requirements: 10.5_

- [x] 11.3 Support mixed transport modes
  - Allow WebSocket for one network, HTTP for another
  - Handle transport switching per network
  - Maintain separate connection states
  - _Requirements: 10.4_

- [x] 12. Update documentation and examples
- [x] 12.1 Update environment variable documentation
  - Document new WebSocket URL variables
  - Provide examples for different RPC providers
  - Document feature flags
  - Update .env.local template
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 12.2 Add code comments and JSDoc
  - Document all new classes and interfaces
  - Add usage examples in comments
  - Document error codes and recovery strategies
  - Add inline comments for complex logic
  - _Requirements: All_

- [x] 12.3 Create usage guide
  - Document how to configure WebSocket
  - Explain reconnection behavior
  - Document fallback mechanism
  - Provide troubleshooting guide
  - _Requirements: All_

- [x] 13. Testing and validation
- [x] 13.1 Create test utilities
  - Create mock WebSocket transport for testing
  - Create test helpers for simulating disconnections
  - Create test helpers for simulating reconnections
  - _Requirements: 9.1, 9.2, 9.3_

- [x] 13.2 Manual testing scenarios
  - Test normal WebSocket connection and event reception
  - Test disconnection and automatic reconnection
  - Test HTTP fallback activation
  - Test WebSocket restoration from HTTP fallback
  - Test multiple event listeners
  - Test connection health monitoring
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 13.3 Verify backward compatibility
  - Test with WebSocket URL not configured (HTTP only)
  - Test with WebSocket disabled via feature flag
  - Test existing event listener code without modifications
  - Verify no breaking changes to API
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 13.4 Performance testing
  - Test with multiple concurrent event listeners
  - Measure connection overhead
  - Measure event latency (WebSocket vs HTTP)
  - Test memory usage over time
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 14. Deployment preparation
- [x] 14.1 Update deployment configuration
  - Add WebSocket URLs to production environment variables
  - Configure feature flags for gradual rollout
  - Set up monitoring and alerting
  - _Requirements: All_

- [x] 14.2 Create rollback plan
  - Document steps to disable WebSocket
  - Test rollback procedure
  - Prepare emergency configuration
  - _Requirements: 10.5_

- [x] 14.3 Monitor and validate in production
  - Monitor connection success rate
  - Monitor reconnection frequency
  - Monitor fallback activation rate
  - Track event delivery latency
  - Collect user feedback
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_
