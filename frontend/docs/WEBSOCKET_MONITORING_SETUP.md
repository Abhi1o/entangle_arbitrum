# WebSocket Monitoring and Alerting Setup

This guide provides instructions for setting up comprehensive monitoring and alerting for the WebSocket event listening feature.

## Table of Contents

1. [Monitoring Overview](#monitoring-overview)
2. [Metrics to Track](#metrics-to-track)
3. [Monitoring Implementation](#monitoring-implementation)
4. [Alert Configuration](#alert-configuration)
5. [Dashboard Setup](#dashboard-setup)
6. [Log Aggregation](#log-aggregation)

---

## Monitoring Overview

### Why Monitor WebSocket Connections?

WebSocket connections are stateful and can fail in various ways:
- Network interruptions
- RPC provider issues
- Client-side errors
- Server-side disconnections
- Rate limiting

Proper monitoring helps:
- Detect issues before users report them
- Understand connection stability
- Optimize reconnection logic
- Plan capacity and scaling
- Measure feature success

### Monitoring Stack

**Recommended Tools:**
- **Metrics:** Datadog, New Relic, or Grafana
- **Errors:** Sentry
- **Logs:** CloudWatch, Stackdriver, or Elasticsearch
- **Session Replay:** LogRocket or FullStory
- **Uptime:** Pingdom or UptimeRobot

---

## Metrics to Track

### 1. Connection Metrics

#### Connection Success Rate
```typescript
{
  metric: "websocket.connection.success_rate",
  type: "gauge",
  unit: "percentage",
  target: "> 95%",
  critical: "< 90%",
  description: "Percentage of successful WebSocket connections"
}
```

**Calculation:**
```typescript
const successRate = (successfulConnections / totalConnectionAttempts) * 100;
```

#### Connection Attempts
```typescript
{
  metric: "websocket.connection.attempts",
  type: "counter",
  unit: "count",
  description: "Total number of WebSocket connection attempts"
}
```

#### Connection Failures
```typescript
{
  metric: "websocket.connection.failures",
  type: "counter",
  unit: "count",
  description: "Total number of failed connection attempts"
}
```

#### Average Connection Time
```typescript
{
  metric: "websocket.connection.time",
  type: "histogram",
  unit: "milliseconds",
  target: "< 500ms",
  warning: "> 1000ms",
  description: "Time taken to establish WebSocket connection"
}
```

### 2. Reconnection Metrics

#### Reconnection Attempts
```typescript
{
  metric: "websocket.reconnection.attempts",
  type: "counter",
  unit: "count",
  description: "Number of reconnection attempts"
}
```

#### Reconnection Success Rate
```typescript
{
  metric: "websocket.reconnection.success_rate",
  type: "gauge",
  unit: "percentage",
  target: "> 90%",
  critical: "< 70%",
  description: "Percentage of successful reconnections"
}
```

#### Average Reconnection Time
```typescript
{
  metric: "websocket.reconnection.time",
  type: "histogram",
  unit: "milliseconds",
  target: "< 5000ms",
  warning: "> 10000ms",
  description: "Time taken to successfully reconnect"
}
```

#### Max Retries Reached
```typescript
{
  metric: "websocket.reconnection.max_retries",
  type: "counter",
  unit: "count",
  target: "< 2% of connections",
  critical: "> 5%",
  description: "Connections that exhausted all retry attempts"
}
```

### 3. Fallback Metrics

#### HTTP Fallback Activations
```typescript
{
  metric: "websocket.fallback.activations",
  type: "counter",
  unit: "count",
  description: "Number of times HTTP fallback was activated"
}
```

#### Fallback Activation Rate
```typescript
{
  metric: "websocket.fallback.rate",
  type: "gauge",
  unit: "percentage",
  target: "< 2%",
  warning: "> 5%",
  critical: "> 10%",
  description: "Percentage of connections using HTTP fallback"
}
```

#### WebSocket Restoration Success Rate
```typescript
{
  metric: "websocket.restoration.success_rate",
  type: "gauge",
  unit: "percentage",
  target: "> 80%",
  description: "Percentage of successful WebSocket restorations from HTTP"
}
```

### 4. Event Delivery Metrics

#### Events Received
```typescript
{
  metric: "websocket.events.received",
  type: "counter",
  unit: "count",
  description: "Total number of events received via WebSocket"
}
```

#### Event Latency
```typescript
{
  metric: "websocket.events.latency",
  type: "histogram",
  unit: "milliseconds",
  target: "< 500ms",
  warning: "> 1000ms",
  critical: "> 2000ms",
  description: "Time from event emission to receipt"
}
```

#### Event Delivery Success Rate
```typescript
{
  metric: "websocket.events.delivery_rate",
  type: "gauge",
  unit: "percentage",
  target: "> 99%",
  critical: "< 95%",
  description: "Percentage of events successfully delivered"
}
```

### 5. Error Metrics

#### Total Errors
```typescript
{
  metric: "websocket.errors.total",
  type: "counter",
  unit: "count",
  description: "Total number of WebSocket errors"
}
```

#### Error Rate
```typescript
{
  metric: "websocket.errors.rate",
  type: "gauge",
  unit: "percentage",
  target: "< 1%",
  warning: "> 2%",
  critical: "> 5%",
  description: "Percentage of operations resulting in errors"
}
```

#### Errors by Type
```typescript
{
  metric: "websocket.errors.by_type",
  type: "counter",
  unit: "count",
  tags: ["error_type"],
  description: "Errors grouped by type (connection, timeout, auth, etc.)"
}
```

### 6. Performance Metrics

#### Active Connections
```typescript
{
  metric: "websocket.connections.active",
  type: "gauge",
  unit: "count",
  description: "Number of currently active WebSocket connections"
}
```

#### Connection Uptime
```typescript
{
  metric: "websocket.connection.uptime",
  type: "gauge",
  unit: "seconds",
  description: "Duration of current connection"
}
```

#### Memory Usage
```typescript
{
  metric: "websocket.memory.usage",
  type: "gauge",
  unit: "megabytes",
  warning: "> 100MB",
  critical: "> 200MB",
  description: "Memory used by WebSocket connections and event listeners"
}
```

#### Event Listener Count
```typescript
{
  metric: "websocket.listeners.count",
  type: "gauge",
  unit: "count",
  target: "< 50",
  warning: "> 50",
  description: "Number of active event listeners"
}
```

---

## Monitoring Implementation

### 1. Add Metrics Collection to MarketplaceService

```typescript
// lib/marketplace-monitoring.ts (extend existing)

export class WebSocketMetricsCollector {
  private metrics: Map<string, number> = new Map();
  
  // Connection metrics
  recordConnectionAttempt() {
    this.increment('websocket.connection.attempts');
  }
  
  recordConnectionSuccess(durationMs: number) {
    this.increment('websocket.connection.successes');
    this.recordHistogram('websocket.connection.time', durationMs);
    this.updateGauge('websocket.connection.success_rate', this.calculateSuccessRate());
  }
  
  recordConnectionFailure(errorType: string) {
    this.increment('websocket.connection.failures');
    this.increment(`websocket.errors.by_type.${errorType}`);
    this.updateGauge('websocket.connection.success_rate', this.calculateSuccessRate());
  }
  
  // Reconnection metrics
  recordReconnectionAttempt() {
    this.increment('websocket.reconnection.attempts');
  }
  
  recordReconnectionSuccess(durationMs: number) {
    this.increment('websocket.reconnection.successes');
    this.recordHistogram('websocket.reconnection.time', durationMs);
    this.updateGauge('websocket.reconnection.success_rate', this.calculateReconnectionSuccessRate());
  }
  
  recordReconnectionFailure() {
    this.increment('websocket.reconnection.failures');
    this.updateGauge('websocket.reconnection.success_rate', this.calculateReconnectionSuccessRate());
  }
  
  recordMaxRetriesReached() {
    this.increment('websocket.reconnection.max_retries');
  }
  
  // Fallback metrics
  recordFallbackActivation(reason: string) {
    this.increment('websocket.fallback.activations');
    this.increment(`websocket.fallback.reason.${reason}`);
    this.updateGauge('websocket.fallback.rate', this.calculateFallbackRate());
  }
  
  recordWebSocketRestoration(success: boolean) {
    if (success) {
      this.increment('websocket.restoration.successes');
    } else {
      this.increment('websocket.restoration.failures');
    }
    this.updateGauge('websocket.restoration.success_rate', this.calculateRestorationSuccessRate());
  }
  
  // Event metrics
  recordEventReceived(eventName: string, latencyMs: number) {
    this.increment('websocket.events.received');
    this.increment(`websocket.events.by_type.${eventName}`);
    this.recordHistogram('websocket.events.latency', latencyMs);
  }
  
  recordEventDeliveryFailure(eventName: string) {
    this.increment('websocket.events.delivery_failures');
    this.updateGauge('websocket.events.delivery_rate', this.calculateEventDeliveryRate());
  }
  
  // Performance metrics
  updateActiveConnections(count: number) {
    this.updateGauge('websocket.connections.active', count);
  }
  
  updateConnectionUptime(seconds: number) {
    this.updateGauge('websocket.connection.uptime', seconds);
  }
  
  updateMemoryUsage(megabytes: number) {
    this.updateGauge('websocket.memory.usage', megabytes);
  }
  
  updateListenerCount(count: number) {
    this.updateGauge('websocket.listeners.count', count);
  }
  
  // Helper methods
  private increment(metric: string, value: number = 1) {
    const current = this.metrics.get(metric) || 0;
    this.metrics.set(metric, current + value);
    this.sendToMonitoringService(metric, current + value, 'counter');
  }
  
  private updateGauge(metric: string, value: number) {
    this.metrics.set(metric, value);
    this.sendToMonitoringService(metric, value, 'gauge');
  }
  
  private recordHistogram(metric: string, value: number) {
    this.sendToMonitoringService(metric, value, 'histogram');
  }
  
  private calculateSuccessRate(): number {
    const attempts = this.metrics.get('websocket.connection.attempts') || 0;
    const successes = this.metrics.get('websocket.connection.successes') || 0;
    return attempts > 0 ? (successes / attempts) * 100 : 100;
  }
  
  private calculateReconnectionSuccessRate(): number {
    const attempts = this.metrics.get('websocket.reconnection.attempts') || 0;
    const successes = this.metrics.get('websocket.reconnection.successes') || 0;
    return attempts > 0 ? (successes / attempts) * 100 : 100;
  }
  
  private calculateFallbackRate(): number {
    const total = this.metrics.get('websocket.connection.attempts') || 0;
    const fallbacks = this.metrics.get('websocket.fallback.activations') || 0;
    return total > 0 ? (fallbacks / total) * 100 : 0;
  }
  
  private calculateRestorationSuccessRate(): number {
    const attempts = (this.metrics.get('websocket.restoration.successes') || 0) + 
                    (this.metrics.get('websocket.restoration.failures') || 0);
    const successes = this.metrics.get('websocket.restoration.successes') || 0;
    return attempts > 0 ? (successes / attempts) * 100 : 100;
  }
  
  private calculateEventDeliveryRate(): number {
    const received = this.metrics.get('websocket.events.received') || 0;
    const failures = this.metrics.get('websocket.events.delivery_failures') || 0;
    const total = received + failures;
    return total > 0 ? (received / total) * 100 : 100;
  }
  
  private sendToMonitoringService(metric: string, value: number, type: string) {
    // Send to your monitoring service
    // Examples below for different services
  }
}
```

### 2. Integrate with Monitoring Services

#### Datadog

```typescript
// lib/monitoring/datadog.ts
import { StatsD } from 'hot-shots';

const dogstatsd = new StatsD({
  host: process.env.DATADOG_AGENT_HOST || 'localhost',
  port: 8125,
  prefix: 'entangle.',
  globalTags: {
    env: process.env.NODE_ENV,
    service: 'marketplace',
  },
});

export function sendToDatadog(metric: string, value: number, type: string) {
  switch (type) {
    case 'counter':
      dogstatsd.increment(metric, value);
      break;
    case 'gauge':
      dogstatsd.gauge(metric, value);
      break;
    case 'histogram':
      dogstatsd.histogram(metric, value);
      break;
  }
}
```

#### New Relic

```typescript
// lib/monitoring/newrelic.ts
import newrelic from 'newrelic';

export function sendToNewRelic(metric: string, value: number, type: string) {
  switch (type) {
    case 'counter':
      newrelic.recordMetric(`Custom/WebSocket/${metric}`, value);
      break;
    case 'gauge':
      newrelic.recordMetric(`Custom/WebSocket/${metric}`, value);
      break;
    case 'histogram':
      newrelic.recordMetric(`Custom/WebSocket/${metric}`, value);
      break;
  }
}
```

#### Custom Analytics Endpoint

```typescript
// lib/monitoring/custom.ts
export async function sendToCustomEndpoint(metric: string, value: number, type: string) {
  try {
    await fetch(process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metric,
        value,
        type,
        timestamp: Date.now(),
        environment: process.env.NODE_ENV,
      }),
    });
  } catch (error) {
    console.error('Failed to send metric:', error);
  }
}
```

### 3. Add Metrics to Connection Manager

```typescript
// lib/connection-manager.ts (extend existing)

export class ConnectionManagerImpl implements ConnectionManager {
  private metricsCollector: WebSocketMetricsCollector;
  
  constructor(metricsCollector: WebSocketMetricsCollector) {
    this.metricsCollector = metricsCollector;
  }
  
  initialize(transport: Transport): void {
    const startTime = Date.now();
    this.metricsCollector.recordConnectionAttempt();
    
    // ... existing initialization code ...
    
    // On successful connection
    const duration = Date.now() - startTime;
    this.metricsCollector.recordConnectionSuccess(duration);
    this.metricsCollector.updateActiveConnections(1);
  }
  
  private handleDisconnect(): void {
    this.metricsCollector.updateActiveConnections(0);
    this.metricsCollector.recordReconnectionAttempt();
    
    // ... existing disconnect handling ...
  }
  
  private handleError(error: Error): void {
    const errorType = this.categorizeError(error);
    this.metricsCollector.recordConnectionFailure(errorType);
    
    // ... existing error handling ...
  }
  
  async reconnect(): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      // ... existing reconnection logic ...
      
      const duration = Date.now() - startTime;
      this.metricsCollector.recordReconnectionSuccess(duration);
      return true;
    } catch (error) {
      this.metricsCollector.recordReconnectionFailure();
      
      if (this.state.reconnectAttempts >= this.maxReconnectAttempts) {
        this.metricsCollector.recordMaxRetriesReached();
      }
      
      return false;
    }
  }
}
```

---

## Alert Configuration

### Critical Alerts (Immediate Response)

#### 1. Connection Success Rate < 90%

**Datadog:**
```yaml
name: "WebSocket Connection Success Rate Critical"
query: "avg(last_5m):avg:entangle.websocket.connection.success_rate{*} < 90"
message: |
  WebSocket connection success rate is below 90%!
  Current: {{value}}%
  
  This indicates widespread connection issues.
  
  Action Required:
  1. Check RPC provider status
  2. Review error logs
  3. Consider rollback if issue persists
  
  @pagerduty-websocket-oncall
  @slack-engineering-alerts
priority: "P1"
```

**New Relic:**
```sql
SELECT average(websocket.connection.success_rate) 
FROM Metric 
WHERE appName = 'entangle-marketplace'
FACET environment
SINCE 5 minutes ago
```

Alert condition: `< 90`

#### 2. Error Rate > 5%

```yaml
name: "WebSocket Error Rate Critical"
query: "avg(last_5m):avg:entangle.websocket.errors.rate{*} > 5"
message: |
  WebSocket error rate is above 5%!
  Current: {{value}}%
  
  High error rate detected.
  
  Action Required:
  1. Check error logs for patterns
  2. Identify error types
  3. Consider rollback
  
  @pagerduty-websocket-oncall
priority: "P1"
```

#### 3. Fallback Activation Rate > 10%

```yaml
name: "WebSocket Fallback Rate Critical"
query: "avg(last_10m):avg:entangle.websocket.fallback.rate{*} > 10"
message: |
  WebSocket fallback activation rate is above 10%!
  Current: {{value}}%
  
  Many connections falling back to HTTP.
  
  Action Required:
  1. Check WebSocket connectivity
  2. Verify RPC provider status
  3. Review fallback reasons
  
  @pagerduty-websocket-oncall
priority: "P1"
```

### Warning Alerts (Monitor Closely)

#### 1. Connection Success Rate 90-95%

```yaml
name: "WebSocket Connection Success Rate Warning"
query: "avg(last_10m):avg:entangle.websocket.connection.success_rate{*} < 95"
message: |
  WebSocket connection success rate is below 95%
  Current: {{value}}%
  
  Monitor closely. May need intervention.
  
  @slack-engineering-alerts
priority: "P2"
```

#### 2. Event Latency > 1000ms

```yaml
name: "WebSocket Event Latency High"
query: "avg(last_10m):avg:entangle.websocket.events.latency{*} > 1000"
message: |
  WebSocket event latency is high
  Current: {{value}}ms
  
  Events are delayed. Check network and RPC provider.
  
  @slack-engineering-alerts
priority: "P2"
```

#### 3. Memory Usage > 100MB

```yaml
name: "WebSocket Memory Usage High"
query: "avg(last_15m):avg:entangle.websocket.memory.usage{*} > 100"
message: |
  WebSocket memory usage is high
  Current: {{value}}MB
  
  Possible memory leak. Monitor for increase.
  
  @slack-engineering-alerts
priority: "P3"
```

### Info Alerts (Awareness)

#### 1. WebSocket Enabled/Disabled

```yaml
name: "WebSocket Feature Toggle"
query: "change(avg(last_1h),last_5m):avg:entangle.websocket.connections.active{*}"
message: |
  WebSocket feature state changed
  
  Active connections changed significantly.
  This may indicate feature toggle or deployment.
  
  @slack-engineering-info
priority: "P4"
```

---

## Dashboard Setup

### Grafana Dashboard

```json
{
  "dashboard": {
    "title": "WebSocket Monitoring",
    "panels": [
      {
        "title": "Connection Success Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "avg(websocket_connection_success_rate)",
            "legendFormat": "Success Rate"
          }
        ],
        "alert": {
          "conditions": [
            {
              "evaluator": { "params": [90], "type": "lt" },
              "operator": { "type": "and" },
              "query": { "params": ["A", "5m", "now"] },
              "reducer": { "params": [], "type": "avg" },
              "type": "query"
            }
          ]
        }
      },
      {
        "title": "Active Connections",
        "type": "stat",
        "targets": [
          {
            "expr": "websocket_connections_active",
            "legendFormat": "Active"
          }
        ]
      },
      {
        "title": "Event Latency (p50, p95, p99)",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.50, websocket_events_latency)",
            "legendFormat": "p50"
          },
          {
            "expr": "histogram_quantile(0.95, websocket_events_latency)",
            "legendFormat": "p95"
          },
          {
            "expr": "histogram_quantile(0.99, websocket_events_latency)",
            "legendFormat": "p99"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(websocket_errors_total[5m])",
            "legendFormat": "Errors/sec"
          }
        ]
      },
      {
        "title": "Fallback Activations",
        "type": "graph",
        "targets": [
          {
            "expr": "increase(websocket_fallback_activations[1h])",
            "legendFormat": "Fallbacks/hour"
          }
        ]
      }
    ]
  }
}
```

### Datadog Dashboard

Create dashboard at: https://app.datadoghq.com/dashboard/lists

**Widgets:**
1. Timeseries: Connection Success Rate
2. Query Value: Active Connections
3. Timeseries: Event Latency (p50, p95, p99)
4. Timeseries: Error Rate
5. Timeseries: Reconnection Attempts
6. Heatmap: Connection Duration Distribution
7. Top List: Errors by Type
8. Query Value: Fallback Activation Rate

---

## Log Aggregation

### Structured Logging

```typescript
// lib/logger.ts
export interface WebSocketLogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  event: string;
  details: Record<string, any>;
  userId?: string;
  sessionId?: string;
}

export function logWebSocketEvent(entry: WebSocketLogEntry) {
  const logEntry = {
    ...entry,
    timestamp: new Date().toISOString(),
    service: 'marketplace',
    component: 'websocket',
  };
  
  // Send to log aggregation service
  if (process.env.NODE_ENV === 'production') {
    sendToLogService(logEntry);
  }
  
  // Also log to console
  console.log(JSON.stringify(logEntry));
}

// Usage examples
logWebSocketEvent({
  level: 'info',
  event: 'connection_established',
  details: {
    transportType: 'websocket',
    duration: 150,
  },
});

logWebSocketEvent({
  level: 'error',
  event: 'connection_failed',
  details: {
    error: 'Connection timeout',
    errorCode: 'WS_CONNECTION_TIMEOUT',
    retryAttempt: 3,
  },
});
```

### CloudWatch Logs

```typescript
// lib/monitoring/cloudwatch.ts
import AWS from 'aws-sdk';

const cloudwatchlogs = new AWS.CloudWatchLogs({
  region: process.env.AWS_REGION,
});

export async function sendToCloudWatch(logEntry: WebSocketLogEntry) {
  const params = {
    logGroupName: '/entangle/websocket',
    logStreamName: `${process.env.NODE_ENV}/${new Date().toISOString().split('T')[0]}`,
    logEvents: [
      {
        message: JSON.stringify(logEntry),
        timestamp: Date.now(),
      },
    ],
  };
  
  try {
    await cloudwatchlogs.putLogEvents(params).promise();
  } catch (error) {
    console.error('Failed to send logs to CloudWatch:', error);
  }
}
```

---

**Last Updated:** 2025-11-13
**Version:** 1.0.0
