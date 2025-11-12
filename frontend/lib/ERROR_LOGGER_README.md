# Error Logger and Performance Monitor

A comprehensive error logging and performance monitoring utility for the Entangle authentication system and other critical operations.

## Features

- **Environment-Aware Logging**: Detailed logs in development, minimal in production
- **Performance Monitoring**: Track operation timing and success rates
- **Error Categorization**: Structured error logging with context
- **Production Integration**: Hooks for Sentry, LogRocket, and custom analytics
- **Singleton Pattern**: Consistent logging across the application
- **TypeScript Support**: Full type safety and IntelliSense

## Installation

The error logger is already integrated into the project. No additional installation required.

## Quick Start

### Basic Error Logging

```typescript
import { logError, logWarning, logInfo } from '@/lib/error-logger';

// Log an error
try {
  await someOperation();
} catch (error) {
  logError(error as Error, 'MyComponent', {
    operation: 'someOperation',
    userId: '123',
  });
}

// Log a warning
logWarning('API rate limit approaching', 'ApiService', {
  remainingRequests: 10,
});

// Log info
logInfo('User authenticated', 'AuthManager', {
  userId: '123',
});
```

### Performance Monitoring

```typescript
import { measurePerformance, startTimer } from '@/lib/error-logger';

// Measure async operation
const result = await measurePerformance(
  'fetch-user-data',
  async () => {
    const response = await fetch('/api/user');
    return response.json();
  },
  { userId: '123' }
);

// Manual timer control
const endTimer = startTimer('complex-operation');
try {
  await doWork();
  endTimer(true, { itemsProcessed: 100 });
} catch (error) {
  endTimer(false, { error: error.message });
  throw error;
}
```

## API Reference

### Error Logging Functions

#### `logError(error, component, context?)`
Log an error with component context.

**Parameters:**
- `error`: Error | string - The error to log
- `component`: string - Component or service name
- `context?`: ErrorContext - Additional context (optional)

**Example:**
```typescript
logError(new Error('Failed to fetch'), 'UserService', {
  operation: 'fetchUser',
  userId: '123',
});
```

#### `logWarning(message, component, context?)`
Log a warning message.

**Parameters:**
- `message`: string - Warning message
- `component`: string - Component or service name
- `context?`: ErrorContext - Additional context (optional)

#### `logInfo(message, component, context?)`
Log an informational message.

#### `logDebug(message, component, context?)`
Log a debug message (development only).

### Performance Monitoring Functions

#### `measurePerformance<T>(operation, fn, context?)`
Measure the performance of an async operation.

**Parameters:**
- `operation`: string - Operation name
- `fn`: () => Promise<T> - Async function to measure
- `context?`: any - Additional context (optional)

**Returns:** Promise<T> - Result of the function

**Example:**
```typescript
const data = await measurePerformance(
  'database-query',
  async () => {
    return await db.query('SELECT * FROM users');
  },
  { query: 'users' }
);
```

#### `measurePerformanceSync<T>(operation, fn, context?)`
Measure the performance of a synchronous operation.

#### `startTimer(operation)`
Start a manual performance timer.

**Returns:** (success?: boolean, context?: any) => void

**Example:**
```typescript
const endTimer = startTimer('batch-process');
try {
  processBatch();
  endTimer(true, { itemsProcessed: 100 });
} catch (error) {
  endTimer(false, { error: error.message });
}
```

### ErrorLogger Class

#### `ErrorLogger.getInstance()`
Get the singleton instance.

#### `errorLogger.logError(error, component, context?)`
Log an error.

#### `errorLogger.logWarning(message, component, context?)`
Log a warning.

#### `errorLogger.logInfo(message, component, context?)`
Log an info message.

#### `errorLogger.logDebug(message, component, context?)`
Log a debug message.

#### `errorLogger.getRecentLogs(count?)`
Get recent error logs.

**Parameters:**
- `count?`: number - Number of logs to retrieve (default: 10)

**Returns:** ErrorLog[]

#### `errorLogger.clearLogs()`
Clear the error log buffer.

#### `errorLogger.updateConfig(config)`
Update logger configuration.

**Parameters:**
- `config`: Partial<MonitoringConfig>

**Example:**
```typescript
errorLogger.updateConfig({
  enableConsoleLogging: true,
  enableProductionLogging: true,
});
```

### PerformanceMonitor Class

#### `PerformanceMonitor.getInstance()`
Get the singleton instance.

#### `performanceMonitor.measure<T>(operation, fn, context?)`
Measure async operation performance.

#### `performanceMonitor.measureSync<T>(operation, fn, context?)`
Measure sync operation performance.

#### `performanceMonitor.startTimer(operation)`
Start a performance timer.

#### `performanceMonitor.getStats(operation)`
Get performance statistics for an operation.

**Returns:**
```typescript
{
  count: number;
  avgDuration: number;
  minDuration: number;
  maxDuration: number;
  successRate: number;
} | null
```

**Example:**
```typescript
const stats = performanceMonitor.getStats('database-query');
if (stats) {
  console.log('Average:', stats.avgDuration, 'ms');
  console.log('Success rate:', stats.successRate, '%');
}
```

#### `performanceMonitor.getRecentLogs(count?)`
Get recent performance logs.

#### `performanceMonitor.clearLogs()`
Clear the performance log buffer.

#### `performanceMonitor.setLogging(enabled)`
Enable or disable performance logging.

## Integration Examples

### React Component

```typescript
import { useEffect } from 'react';
import { logError, measurePerformance } from '@/lib/error-logger';

function MyComponent() {
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await measurePerformance(
          'component-data-fetch',
          async () => {
            const response = await fetch('/api/data');
            return response.json();
          },
          { component: 'MyComponent' }
        );
        // Use data
      } catch (error) {
        logError(error as Error, 'MyComponent', {
          operation: 'fetchData',
        });
      }
    };
    fetchData();
  }, []);

  return <div>My Component</div>;
}
```

### Error Boundary

```typescript
import React from 'react';
import { errorLogger } from '@/lib/error-logger';

class ErrorBoundary extends React.Component {
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    errorLogger.logError(error, 'ErrorBoundary', {
      componentStack: errorInfo.componentStack,
    });
  }

  render() {
    // Render error UI or children
  }
}
```

### Service Class

```typescript
import { errorLogger, performanceMonitor } from '@/lib/error-logger';

class UserService {
  async fetchUser(userId: string) {
    return await performanceMonitor.measure(
      'user-service-fetch',
      async () => {
        try {
          const response = await fetch(`/api/users/${userId}`);
          return response.json();
        } catch (error) {
          errorLogger.logError(
            error as Error,
            'UserService',
            { operation: 'fetchUser', userId }
          );
          throw error;
        }
      },
      { userId }
    );
  }
}
```

## Production Monitoring Integration

### Sentry

1. Install Sentry:
```bash
npm install @sentry/nextjs
```

2. Set environment variable:
```env
NEXT_PUBLIC_SENTRY_DSN=your-sentry-dsn
```

3. Initialize Sentry in your app:
```typescript
import * as Sentry from '@sentry/nextjs';

if (process.env.NODE_ENV === 'production') {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NODE_ENV,
  });
}
```

The ErrorLogger will automatically send errors to Sentry when configured.

### LogRocket

1. Install LogRocket:
```bash
npm install logrocket
```

2. Set environment variable:
```env
NEXT_PUBLIC_LOGROCKET_APP_ID=your-logrocket-id
```

3. Initialize LogRocket:
```typescript
import LogRocket from 'logrocket';

if (process.env.NODE_ENV === 'production') {
  LogRocket.init(process.env.NEXT_PUBLIC_LOGROCKET_APP_ID);
}
```

### Custom Analytics Endpoint

Set environment variable:
```env
NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://your-analytics-endpoint.com/logs
```

The ErrorLogger will POST logs to this endpoint in production.

## Configuration

### Environment Variables

- `NODE_ENV`: Controls logging verbosity (development vs production)
- `NEXT_PUBLIC_SENTRY_DSN`: Sentry DSN for error tracking
- `NEXT_PUBLIC_LOGROCKET_APP_ID`: LogRocket app ID
- `NEXT_PUBLIC_ANALYTICS_ENDPOINT`: Custom analytics endpoint

### Runtime Configuration

```typescript
import { errorLogger, performanceMonitor } from '@/lib/error-logger';

// Update error logger config
errorLogger.updateConfig({
  enableConsoleLogging: true,
  enablePerformanceMonitoring: true,
  enableProductionLogging: true,
});

// Enable/disable performance logging
performanceMonitor.setLogging(true);
```

## Best Practices

1. **Always provide context**: Include relevant information like user IDs, operation names, etc.

2. **Use appropriate log levels**:
   - `logError`: For errors that need attention
   - `logWarning`: For potential issues
   - `logInfo`: For important events
   - `logDebug`: For detailed debugging (dev only)

3. **Measure critical operations**: Use performance monitoring for operations that impact user experience.

4. **Don't log sensitive data**: Avoid logging passwords, tokens, or PII.

5. **Use consistent component names**: Makes it easier to filter and search logs.

6. **Provide recovery context**: Include information that helps with error recovery.

## Troubleshooting

### Logs not appearing in production

Check that:
- `NODE_ENV` is set to 'production'
- Monitoring services (Sentry/LogRocket) are properly initialized
- Environment variables are set correctly

### Performance monitoring not working

Check that:
- `enablePerformanceMonitoring` is true in config
- Performance API is available in the browser

### Too many logs in development

Use `logDebug` for verbose logging that you only need occasionally.

## Examples

See `frontend/lib/error-logger.example.tsx` for comprehensive usage examples.

## Requirements Satisfied

This implementation satisfies the following requirements:

- **6.1**: Error logging with context for debugging
- **6.2**: Environment-aware logging (detailed in dev, minimal in production)
- **6.3**: Integration with error boundaries
- **9.3**: Development-only detailed logging

## License

Part of the Entangle project.
