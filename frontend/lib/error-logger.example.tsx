/**
 * Error Logger and Performance Monitor - Usage Examples
 * 
 * This file demonstrates how to use the error logging and performance
 * monitoring utilities in your components and services.
 */

import {
  errorLogger,
  performanceMonitor,
  logError,
  logWarning,
  logInfo,
  logDebug,
  measurePerformance,
  measurePerformanceSync,
  startTimer,
} from './error-logger';

// ============================================================================
// Example 1: Basic Error Logging
// ============================================================================

function exampleBasicErrorLogging() {
  try {
    // Some operation that might fail
    throw new Error('Something went wrong');
  } catch (error) {
    // Log the error with component context
    logError(error as Error, 'MyComponent', {
      operation: 'fetchData',
      userId: '123',
    });
  }
}

// ============================================================================
// Example 2: Warning and Info Logging
// ============================================================================

function exampleWarningAndInfo() {
  // Log a warning
  logWarning('API rate limit approaching', 'ApiService', {
    remainingRequests: 10,
    resetTime: new Date().toISOString(),
  });

  // Log an info message
  logInfo('User authenticated successfully', 'AuthManager', {
    userId: '123',
    method: 'oauth',
  });

  // Log debug info (development only)
  logDebug('Cache hit for user data', 'MetadataService', {
    cacheKey: 'user:123',
    ttl: 1800,
  });
}

// ============================================================================
// Example 3: Performance Monitoring - Async Operations
// ============================================================================

async function exampleAsyncPerformanceMonitoring() {
  // Measure an async operation
  const result = await measurePerformance(
    'fetch-user-data',
    async () => {
      const response = await fetch('/api/user');
      return response.json();
    },
    { userId: '123' }
  );

  return result;
}

// ============================================================================
// Example 4: Performance Monitoring - Sync Operations
// ============================================================================

function exampleSyncPerformanceMonitoring() {
  // Measure a synchronous operation
  const result = measurePerformanceSync(
    'parse-json',
    () => {
      return JSON.parse('{"key": "value"}');
    },
    { dataSize: 100 }
  );

  return result;
}

// ============================================================================
// Example 5: Manual Timer Control
// ============================================================================

async function exampleManualTimer() {
  // Start a timer
  const endTimer = startTimer('complex-operation');

  try {
    // Perform some operations
    await fetch('/api/data');
    await processData();

    // Mark as successful
    endTimer(true, { itemsProcessed: 100 });
  } catch (error) {
    // Mark as failed
    endTimer(false, { error: (error as Error).message });
    throw error;
  }
}

async function processData() {
  // Simulate processing
  await new Promise(resolve => setTimeout(resolve, 100));
}

// ============================================================================
// Example 6: Using ErrorLogger Class Directly
// ============================================================================

function exampleErrorLoggerClass() {
  const logger = errorLogger;

  // Log different levels
  logger.logError(new Error('Critical error'), 'PaymentService', {
    amount: 100,
    currency: 'USD',
  });

  logger.logWarning('Payment gateway slow', 'PaymentService', {
    responseTime: 5000,
  });

  logger.logInfo('Payment processed', 'PaymentService', {
    transactionId: 'tx_123',
  });

  // Get recent logs
  const recentLogs = logger.getRecentLogs(5);
  console.log('Recent logs:', recentLogs);

  // Clear logs
  logger.clearLogs();
}

// ============================================================================
// Example 7: Using PerformanceMonitor Class Directly
// ============================================================================

async function examplePerformanceMonitorClass() {
  const monitor = performanceMonitor;

  // Measure an operation
  await monitor.measure(
    'database-query',
    async () => {
      // Simulate database query
      await new Promise(resolve => setTimeout(resolve, 50));
      return { rows: [] };
    },
    { query: 'SELECT * FROM users' }
  );

  // Get performance stats
  const stats = monitor.getStats('database-query');
  if (stats) {
    console.log('Average duration:', stats.avgDuration);
    console.log('Success rate:', stats.successRate);
    console.log('Min/Max:', stats.minDuration, stats.maxDuration);
  }

  // Get recent performance logs
  const recentLogs = monitor.getRecentLogs(10);
  console.log('Recent performance logs:', recentLogs);
}

// ============================================================================
// Example 8: React Component Integration
// ============================================================================

import { useEffect } from 'react';

function ExampleReactComponent() {
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await measurePerformance(
          'component-data-fetch',
          async () => {
            const response = await fetch('/api/data');
            if (!response.ok) {
              throw new Error('Failed to fetch data');
            }
            return response.json();
          },
          { component: 'ExampleReactComponent' }
        );

        logInfo('Data fetched successfully', 'ExampleReactComponent', {
          itemCount: data.length,
        });
      } catch (error) {
        logError(error as Error, 'ExampleReactComponent', {
          operation: 'fetchData',
        });
      }
    };

    fetchData();
  }, []);

  return null;
}

// ============================================================================
// Example 9: Error Boundary Integration
// ============================================================================

import React from 'react';

class ExampleErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log the error using ErrorLogger
    errorLogger.logError(error, 'ErrorBoundary', {
      componentStack: errorInfo.componentStack,
    });
  }

  render() {
    if (this.state.hasError) {
      return <div>Something went wrong</div>;
    }
    return this.props.children;
  }
}

// ============================================================================
// Example 10: Configuration and Monitoring
// ============================================================================

function exampleConfiguration() {
  // Update error logger configuration
  errorLogger.updateConfig({
    enableConsoleLogging: true,
    enablePerformanceMonitoring: true,
    enableProductionLogging: true,
  });

  // Enable/disable performance logging
  performanceMonitor.setLogging(true);

  // Get recent logs for debugging
  const errorLogs = errorLogger.getRecentLogs(10);
  const perfLogs = performanceMonitor.getRecentLogs(10);

  console.log('Error logs:', errorLogs);
  console.log('Performance logs:', perfLogs);
}

// ============================================================================
// Example 11: Production Monitoring Integration
// ============================================================================

/**
 * To integrate with production monitoring services like Sentry or LogRocket:
 * 
 * 1. Set environment variables:
 *    NEXT_PUBLIC_SENTRY_DSN=your-sentry-dsn
 *    NEXT_PUBLIC_LOGROCKET_APP_ID=your-logrocket-id
 *    NEXT_PUBLIC_ANALYTICS_ENDPOINT=your-analytics-endpoint
 * 
 * 2. Install the monitoring SDK:
 *    npm install @sentry/nextjs
 *    npm install logrocket
 * 
 * 3. Initialize in your app:
 */

// In _app.tsx or layout.tsx:
/*
import * as Sentry from '@sentry/nextjs';
import LogRocket from 'logrocket';

if (process.env.NODE_ENV === 'production') {
  if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      environment: process.env.NODE_ENV,
    });
  }

  if (process.env.NEXT_PUBLIC_LOGROCKET_APP_ID) {
    LogRocket.init(process.env.NEXT_PUBLIC_LOGROCKET_APP_ID);
  }
}
*/

// The ErrorLogger will automatically send errors to these services
// when they are configured and available on the window object.

export {
  exampleBasicErrorLogging,
  exampleWarningAndInfo,
  exampleAsyncPerformanceMonitoring,
  exampleSyncPerformanceMonitoring,
  exampleManualTimer,
  exampleErrorLoggerClass,
  examplePerformanceMonitorClass,
  ExampleReactComponent,
  ExampleErrorBoundary,
  exampleConfiguration,
};
