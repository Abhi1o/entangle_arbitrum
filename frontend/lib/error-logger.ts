/**
 * Error Logging and Performance Monitoring Utilities
 * 
 * Provides environment-aware error logging and performance monitoring
 * for the authentication system and other critical operations.
 * 
 * Features:
 * - Environment-aware logging (detailed in dev, minimal in production)
 * - Performance monitoring with operation timing
 * - Error categorization and context tracking
 * - Hooks for production monitoring services (Sentry, LogRocket, etc.)
 */

// ============================================================================
// Types and Interfaces
// ============================================================================

export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export interface ErrorContext {
  component?: string;
  operation?: string;
  userId?: string;
  walletAddress?: string;
  timestamp?: string;
  blockRange?: { from: number | string; to: number | string };
  errorType?: string;
  errorMessage?: string;
  [key: string]: any;
}

export interface ErrorLog {
  timestamp: string;
  level: LogLevel;
  component: string;
  message: string;
  stack?: string;
  context?: ErrorContext;
  errorCode?: string;
}

export interface PerformanceLog {
  operation: string;
  duration: number;
  success: boolean;
  timestamp: string;
  context?: any;
}

export interface MonitoringConfig {
  enableConsoleLogging: boolean;
  enablePerformanceMonitoring: boolean;
  enableProductionLogging: boolean;
  sentryDsn?: string;
  logRocketAppId?: string;
}

// ============================================================================
// Error Logger Class
// ============================================================================

export class ErrorLogger {
  private static instance: ErrorLogger;
  private config: MonitoringConfig;
  private errorBuffer: ErrorLog[] = [];
  private maxBufferSize = 100;

  private constructor() {
    // Import here to avoid circular dependencies
    const { env } = require('./env-config');
    this.config = {
      enableConsoleLogging: env.isDevelopment(),
      enablePerformanceMonitoring: true,
      enableProductionLogging: env.isProduction(),
      sentryDsn: env.getSentryDsn(),
      logRocketAppId: env.getLogRocketAppId(),
    };
  }

  /**
   * Get singleton instance of ErrorLogger
   */
  public static getInstance(): ErrorLogger {
    if (!ErrorLogger.instance) {
      ErrorLogger.instance = new ErrorLogger();
    }
    return ErrorLogger.instance;
  }

  /**
   * Log an RPC error with structured context including operation name, block range, and details
   * Requirement 4.1: Ensure all RPC errors include operation name, block range, and details
   * 
   * @param error - The error object or message
   * @param operation - Name of the RPC operation (e.g., 'getTradeHistory', 'queryFilter')
   * @param blockRange - Block range being queried (optional)
   * @param additionalContext - Additional context information
   */
  public logRpcError(
    error: Error | string,
    operation: string,
    blockRange?: { from: number | string; to: number | string },
    additionalContext?: ErrorContext
  ): void {
    const errorMessage = typeof error === 'string' ? error : error.message;
    const errorCode = (error as any).code;
    const errorName = (error as any).name;

    // Build structured context for RPC errors
    const rpcContext: ErrorContext = {
      ...additionalContext,
      operation,
      blockRange: blockRange ? {
        from: blockRange.from.toString(),
        to: blockRange.to.toString(),
      } : undefined,
      errorType: errorName || 'RpcError',
      errorMessage,
      errorCode,
      rpcOperation: true, // Flag to identify RPC errors
    };

    // Log using standard error logging with enhanced context
    this.logError(error, 'RPC', rpcContext);
  }

  /**
   * Log an error with context
   * Automatically sanitizes error messages in production (Requirement 8.4)
   */
  public logError(
    error: Error | string,
    component: string,
    context?: ErrorContext
  ): void {
    const errorMessage = typeof error === 'string' ? error : error.message;
    const errorStack = typeof error === 'string' ? undefined : error.stack;
    const errorCode = (error as any).code;

    // Sanitize error message in production
    const sanitizedMessage = this.sanitizeErrorMessage(errorMessage);
    const sanitizedContext = this.sanitizeContext(context);

    const errorLog: ErrorLog = {
      timestamp: new Date().toISOString(),
      level: 'error',
      component,
      message: sanitizedMessage,
      stack: this.config.enableConsoleLogging ? errorStack : undefined, // Only include stack in development
      context: sanitizedContext,
      errorCode,
    };

    this.addToBuffer(errorLog);

    // Console logging in development
    if (this.config.enableConsoleLogging) {
      console.group(`🚨 ${component} Error`);
      console.error('Message:', errorMessage); // Show full message in dev
      if (errorStack) console.error('Stack:', errorStack);
      if (errorCode) console.error('Code:', errorCode);
      if (context) console.error('Context:', context);
      console.groupEnd();
    }

    // Production logging with sanitized data
    if (this.config.enableProductionLogging) {
      this.sendToMonitoringService(errorLog);
    }
  }

  /**
   * Sanitize error message for production
   * Removes sensitive information (Requirement 8.4)
   */
  private sanitizeErrorMessage(message: string): string {
    if (this.config.enableConsoleLogging) {
      // Development mode - return full message
      return message;
    }

    // Production mode - sanitize sensitive data
    let sanitized = message;

    // Remove JWT tokens
    sanitized = sanitized.replace(/Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi, 'Bearer [REDACTED]');
    
    // Partially redact wallet addresses (show first 6 and last 4 chars)
    sanitized = sanitized.replace(/0x[a-fA-F0-9]{40}/g, (match) => {
      return `${match.substring(0, 6)}...${match.substring(match.length - 4)}`;
    });
    
    // Remove email addresses
    sanitized = sanitized.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_REDACTED]');
    
    // Remove phone numbers
    sanitized = sanitized.replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, '[PHONE_REDACTED]');

    return sanitized;
  }

  /**
   * Sanitize context object for production
   * Removes sensitive fields (Requirement 8.4)
   */
  private sanitizeContext(context?: ErrorContext): ErrorContext | undefined {
    if (!context) return undefined;
    
    if (this.config.enableConsoleLogging) {
      // Development mode - return full context
      return context;
    }

    // Production mode - sanitize sensitive fields
    const sanitized: ErrorContext = { ...context };

    // Redact sensitive fields
    const sensitiveFields = ['token', 'password', 'secret', 'apiKey', 'privateKey'];
    sensitiveFields.forEach(field => {
      if (field in sanitized) {
        sanitized[field] = '[REDACTED]';
      }
    });

    // Partially redact wallet address
    if (sanitized.walletAddress && typeof sanitized.walletAddress === 'string') {
      const addr = sanitized.walletAddress;
      sanitized.walletAddress = `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
    }

    return sanitized;
  }

  /**
   * Log a warning
   */
  public logWarning(
    message: string,
    component: string,
    context?: ErrorContext
  ): void {
    const warningLog: ErrorLog = {
      timestamp: new Date().toISOString(),
      level: 'warn',
      component,
      message,
      context,
    };

    this.addToBuffer(warningLog);

    if (this.config.enableConsoleLogging) {
      console.warn(`⚠️ ${component}:`, message, context || '');
    }

    if (this.config.enableProductionLogging) {
      this.sendToMonitoringService(warningLog);
    }
  }

  /**
   * Log an info message
   */
  public logInfo(
    message: string,
    component: string,
    context?: ErrorContext
  ): void {
    const infoLog: ErrorLog = {
      timestamp: new Date().toISOString(),
      level: 'info',
      component,
      message,
      context,
    };

    this.addToBuffer(infoLog);

    if (this.config.enableConsoleLogging) {
      console.info(`ℹ️ ${component}:`, message, context || '');
    }
  }

  /**
   * Log a debug message (development only)
   */
  public logDebug(
    message: string,
    component: string,
    context?: ErrorContext
  ): void {
    if (!this.config.enableConsoleLogging) return;

    const debugLog: ErrorLog = {
      timestamp: new Date().toISOString(),
      level: 'debug',
      component,
      message,
      context,
    };

    this.addToBuffer(debugLog);
    console.debug(`🔍 ${component}:`, message, context || '');
  }

  /**
   * Get recent error logs
   */
  public getRecentLogs(count: number = 10): ErrorLog[] {
    return this.errorBuffer.slice(-count);
  }

  /**
   * Clear error buffer
   */
  public clearLogs(): void {
    this.errorBuffer = [];
  }

  /**
   * Update configuration
   */
  public updateConfig(config: Partial<MonitoringConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Add log to buffer
   */
  private addToBuffer(log: ErrorLog): void {
    this.errorBuffer.push(log);
    if (this.errorBuffer.length > this.maxBufferSize) {
      this.errorBuffer.shift();
    }
  }

  /**
   * Send error to production monitoring service
   */
  private sendToMonitoringService(log: ErrorLog): void {
    // Hook for Sentry
    if (this.config.sentryDsn && typeof window !== 'undefined') {
      try {
        // @ts-ignore - Sentry may not be typed
        if ((window as any).Sentry) {
          (window as any).Sentry.captureException(new Error(log.message), {
            level: log.level,
            tags: {
              component: log.component,
              errorCode: log.errorCode,
            },
            extra: log.context,
          });
        }
      } catch (e) {
        // Silently fail if Sentry is not available
      }
    }

    // Hook for LogRocket
    if (this.config.logRocketAppId && typeof window !== 'undefined') {
      try {
        // @ts-ignore - LogRocket may not be typed
        if ((window as any).LogRocket) {
          (window as any).LogRocket.captureException(new Error(log.message), {
            tags: {
              component: log.component,
            },
            extra: log.context,
          });
        }
      } catch (e) {
        // Silently fail if LogRocket is not available
      }
    }

    // Custom analytics endpoint (if configured)
    const { env } = require('./env-config');
    if (env.getAnalyticsEndpoint()) {
      this.sendToCustomEndpoint(log);
    }
  }

  /**
   * Send to custom analytics endpoint
   */
  private async sendToCustomEndpoint(log: ErrorLog): Promise<void> {
    try {
      const { env } = require('./env-config');
      const endpoint = env.getAnalyticsEndpoint();
      if (!endpoint) return;
      
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(log),
      });
    } catch (e) {
      // Silently fail - don't want logging to break the app
    }
  }
}

// ============================================================================
// Performance Monitor Class
// ============================================================================

export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private performanceBuffer: PerformanceLog[] = [];
  private maxBufferSize = 100;
  private enableLogging: boolean;

  private constructor() {
    const { env } = require('./env-config');
    this.enableLogging = env.isDevelopment();
  }

  /**
   * Get singleton instance of PerformanceMonitor
   */
  public static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  /**
   * Measure the performance of an async operation
   */
  public async measure<T>(
    operation: string,
    fn: () => Promise<T>,
    context?: any
  ): Promise<T> {
    const start = performance.now();
    let success = true;

    try {
      const result = await fn();
      return result;
    } catch (error) {
      success = false;
      throw error;
    } finally {
      const duration = performance.now() - start;
      this.logPerformance({
        operation,
        duration,
        success,
        timestamp: new Date().toISOString(),
        context,
      });
    }
  }

  /**
   * Measure the performance of a synchronous operation
   */
  public measureSync<T>(
    operation: string,
    fn: () => T,
    context?: any
  ): T {
    const start = performance.now();
    let success = true;

    try {
      const result = fn();
      return result;
    } catch (error) {
      success = false;
      throw error;
    } finally {
      const duration = performance.now() - start;
      this.logPerformance({
        operation,
        duration,
        success,
        timestamp: new Date().toISOString(),
        context,
      });
    }
  }

  /**
   * Start a performance timer
   */
  public startTimer(operation: string): (success?: boolean, context?: any) => void {
    const start = performance.now();

    return (success: boolean = true, context?: any) => {
      const duration = performance.now() - start;
      this.logPerformance({
        operation,
        duration,
        success,
        timestamp: new Date().toISOString(),
        context,
      });
    };
  }

  /**
   * Get performance statistics for an operation
   */
  public getStats(operation: string): {
    count: number;
    avgDuration: number;
    minDuration: number;
    maxDuration: number;
    successRate: number;
  } | null {
    const logs = this.performanceBuffer.filter(log => log.operation === operation);
    
    if (logs.length === 0) return null;

    const durations = logs.map(log => log.duration);
    const successCount = logs.filter(log => log.success).length;

    return {
      count: logs.length,
      avgDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
      minDuration: Math.min(...durations),
      maxDuration: Math.max(...durations),
      successRate: (successCount / logs.length) * 100,
    };
  }

  /**
   * Get recent performance logs
   */
  public getRecentLogs(count: number = 10): PerformanceLog[] {
    return this.performanceBuffer.slice(-count);
  }

  /**
   * Clear performance buffer
   */
  public clearLogs(): void {
    this.performanceBuffer = [];
  }

  /**
   * Enable or disable logging
   */
  public setLogging(enabled: boolean): void {
    this.enableLogging = enabled;
  }

  /**
   * Log performance data
   */
  private logPerformance(log: PerformanceLog): void {
    this.performanceBuffer.push(log);
    if (this.performanceBuffer.length > this.maxBufferSize) {
      this.performanceBuffer.shift();
    }

    if (this.enableLogging) {
      const emoji = log.success ? '⏱️' : '❌';
      const color = log.success ? 'color: green' : 'color: red';
      console.log(
        `${emoji} %c${log.operation}: ${log.duration.toFixed(2)}ms`,
        color,
        log.context || ''
      );
    }

    // Send to analytics in production
    const { env } = require('./env-config');
    if (env.isProduction() && env.getAnalyticsEndpoint()) {
      this.sendToAnalytics(log);
    }
  }

  /**
   * Send performance data to analytics
   */
  private async sendToAnalytics(log: PerformanceLog): Promise<void> {
    try {
      const { env } = require('./env-config');
      const endpoint = env.getAnalyticsEndpoint();
      if (!endpoint) return;
      
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'performance',
          ...log,
        }),
      });
    } catch (e) {
      // Silently fail
    }
  }
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Log an RPC error with structured context (convenience function)
 * Requirement 4.1: Ensure all RPC errors include operation name, block range, and details
 */
export function logRpcError(
  error: Error | string,
  operation: string,
  blockRange?: { from: number | string; to: number | string },
  additionalContext?: ErrorContext
): void {
  ErrorLogger.getInstance().logRpcError(error, operation, blockRange, additionalContext);
}

/**
 * Log an error (convenience function)
 */
export function logError(
  error: Error | string,
  component: string,
  context?: ErrorContext
): void {
  ErrorLogger.getInstance().logError(error, component, context);
}

/**
 * Log a warning (convenience function)
 */
export function logWarning(
  message: string,
  component: string,
  context?: ErrorContext
): void {
  ErrorLogger.getInstance().logWarning(message, component, context);
}

/**
 * Log an info message (convenience function)
 */
export function logInfo(
  message: string,
  component: string,
  context?: ErrorContext
): void {
  ErrorLogger.getInstance().logInfo(message, component, context);
}

/**
 * Log a debug message (convenience function)
 */
export function logDebug(
  message: string,
  component: string,
  context?: ErrorContext
): void {
  ErrorLogger.getInstance().logDebug(message, component, context);
}

/**
 * Measure async operation performance (convenience function)
 */
export async function measurePerformance<T>(
  operation: string,
  fn: () => Promise<T>,
  context?: any
): Promise<T> {
  return PerformanceMonitor.getInstance().measure(operation, fn, context);
}

/**
 * Measure sync operation performance (convenience function)
 */
export function measurePerformanceSync<T>(
  operation: string,
  fn: () => T,
  context?: any
): T {
  return PerformanceMonitor.getInstance().measureSync(operation, fn, context);
}

/**
 * Start a performance timer (convenience function)
 */
export function startTimer(operation: string): (success?: boolean, context?: any) => void {
  return PerformanceMonitor.getInstance().startTimer(operation);
}

// ============================================================================
// Export Singleton Instances
// ============================================================================

export const errorLogger = ErrorLogger.getInstance();
export const performanceMonitor = PerformanceMonitor.getInstance();
