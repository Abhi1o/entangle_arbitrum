/**
 * Example React Component: Connection Health Monitor
 * 
 * This component demonstrates how to use the Task 9 health monitoring API
 * to display connection status and metrics to users.
 */

import React, { useEffect, useState } from 'react';
import { MarketplaceService } from '@/lib/marketplace-service';
import type { ConnectionState } from '@/lib/connection-manager';

export function ConnectionHealthMonitor() {
  const [connectionState, setConnectionState] = useState<ConnectionState | null>(null);
  const [metrics, setMetrics] = useState<any>(null);
  const [isWebSocket, setIsWebSocket] = useState(false);

  useEffect(() => {
    const service = MarketplaceService.getInstance();

    // Update connection info every 5 seconds
    const interval = setInterval(() => {
      // Task 9.4: Use public API methods
      setConnectionState(service.getConnectionState());
      setMetrics(service.getConnectionMetrics());
      setIsWebSocket(service.isWebSocketConnected());
    }, 5000);

    // Initial update
    setConnectionState(service.getConnectionState());
    setMetrics(service.getConnectionMetrics());
    setIsWebSocket(service.isWebSocketConnected());

    return () => clearInterval(interval);
  }, []);

  if (!connectionState || !metrics) {
    return <div>Loading connection info...</div>;
  }

  // Determine status color
  const getStatusColor = () => {
    switch (connectionState.status) {
      case 'connected':
        return 'text-green-500';
      case 'connecting':
        return 'text-yellow-500';
      case 'disconnected':
        return 'text-orange-500';
      case 'failed':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  // Determine status icon
  const getStatusIcon = () => {
    switch (connectionState.status) {
      case 'connected':
        return '✅';
      case 'connecting':
        return '🔄';
      case 'disconnected':
        return '⚠️';
      case 'failed':
        return '❌';
      default:
        return '❓';
    }
  };

  return (
    <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md">
      <h3 className="text-lg font-semibold mb-4">Connection Status</h3>

      {/* Connection Status */}
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{getStatusIcon()}</span>
          <span className={`font-medium ${getStatusColor()}`}>
            {connectionState.status.toUpperCase()}
          </span>
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          {isWebSocket ? 'WebSocket' : 'HTTP'} Transport
        </div>
      </div>

      {/* Connection Metrics */}
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600 dark:text-gray-400">Uptime:</span>
          <span className="font-medium">{metrics.metrics.uptimeFormatted}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-600 dark:text-gray-400">Total Connections:</span>
          <span className="font-medium">{metrics.metrics.totalConnections}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-600 dark:text-gray-400">Failures:</span>
          <span className="font-medium">{metrics.metrics.failureCount}</span>
        </div>

        {connectionState.reconnectAttempts > 0 && (
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Reconnect Attempts:</span>
            <span className="font-medium text-orange-500">
              {connectionState.reconnectAttempts}
            </span>
          </div>
        )}

        {metrics.metrics.lastConnected && (
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Last Connected:</span>
            <span className="font-medium text-xs">
              {new Date(metrics.metrics.lastConnected).toLocaleTimeString()}
            </span>
          </div>
        )}

        {metrics.metrics.lastDisconnected && (
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-400">Last Disconnected:</span>
            <span className="font-medium text-xs">
              {new Date(metrics.metrics.lastDisconnected).toLocaleTimeString()}
            </span>
          </div>
        )}
      </div>

      {/* Health Indicator */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Connection Health:
          </span>
          <span className={`text-sm font-medium ${
            metrics.metrics.isHealthy ? 'text-green-500' : 'text-red-500'
          }`}>
            {metrics.metrics.isHealthy ? 'Healthy' : 'Unhealthy'}
          </span>
        </div>
      </div>

      {/* Reconnection Status */}
      {connectionState.status === 'connecting' && connectionState.reconnectAttempts > 0 && (
        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-md">
          <div className="flex items-center gap-2">
            <span className="text-yellow-600 dark:text-yellow-400">🔄</span>
            <span className="text-sm text-yellow-800 dark:text-yellow-200">
              Reconnecting... (Attempt {connectionState.reconnectAttempts}/10)
            </span>
          </div>
        </div>
      )}

      {/* Failed Status */}
      {connectionState.status === 'failed' && (
        <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-md">
          <div className="flex items-center gap-2">
            <span className="text-red-600 dark:text-red-400">❌</span>
            <span className="text-sm text-red-800 dark:text-red-200">
              Connection failed. Using HTTP fallback.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Example: Simple Connection Status Badge
 */
export function ConnectionStatusBadge() {
  const [isHealthy, setIsHealthy] = useState(false);
  const [transportType, setTransportType] = useState<'websocket' | 'http'>('http');

  useEffect(() => {
    const service = MarketplaceService.getInstance();

    const interval = setInterval(() => {
      setIsHealthy(service.isConnectionHealthy());
      setTransportType(service.getTransportType());
    }, 3000);

    // Initial update
    setIsHealthy(service.isConnectionHealthy());
    setTransportType(service.getTransportType());

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800">
      <div className={`w-2 h-2 rounded-full ${
        isHealthy ? 'bg-green-500 animate-pulse' : 'bg-red-500'
      }`} />
      <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
        {transportType === 'websocket' ? 'WebSocket' : 'HTTP'}
      </span>
    </div>
  );
}

/**
 * Example: Hook for accessing connection health
 */
export function useConnectionHealth() {
  const [state, setState] = useState({
    isHealthy: false,
    isWebSocket: false,
    status: 'disconnected' as ConnectionState['status'],
    uptime: 0,
    uptimeFormatted: '0s',
  });

  useEffect(() => {
    const service = MarketplaceService.getInstance();

    const updateState = () => {
      const connectionState = service.getConnectionState();
      const metrics = service.getConnectionMetrics();

      setState({
        isHealthy: service.isConnectionHealthy(),
        isWebSocket: service.isWebSocketConnected(),
        status: connectionState.status,
        uptime: metrics.metrics.uptime,
        uptimeFormatted: metrics.metrics.uptimeFormatted,
      });
    };

    // Update every 5 seconds
    const interval = setInterval(updateState, 5000);
    updateState(); // Initial update

    return () => clearInterval(interval);
  }, []);

  return state;
}

/**
 * Usage in a component:
 * 
 * ```tsx
 * function MyComponent() {
 *   const { isHealthy, isWebSocket, status, uptimeFormatted } = useConnectionHealth();
 * 
 *   return (
 *     <div>
 *       <p>Status: {status}</p>
 *       <p>Transport: {isWebSocket ? 'WebSocket' : 'HTTP'}</p>
 *       <p>Uptime: {uptimeFormatted}</p>
 *       <p>Health: {isHealthy ? 'Healthy' : 'Unhealthy'}</p>
 *     </div>
 *   );
 * }
 * ```
 */
