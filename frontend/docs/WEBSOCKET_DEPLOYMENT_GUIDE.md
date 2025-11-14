# WebSocket Deployment Guide

This guide provides step-by-step instructions for deploying the WebSocket event listening feature to production.

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Configuration](#environment-configuration)
3. [Deployment Phases](#deployment-phases)
4. [Monitoring and Validation](#monitoring-and-validation)
5. [Rollback Procedures](#rollback-procedures)
6. [Troubleshooting](#troubleshooting)

---

## Pre-Deployment Checklist

Before deploying WebSocket functionality to production, ensure all items are completed:

### Development & Testing
- [ ] All unit tests passing
- [ ] Integration tests passing
- [ ] Manual testing completed in development
- [ ] WebSocket connection tested with real RPC provider
- [ ] Reconnection logic tested (simulate disconnections)
- [ ] HTTP fallback tested (block WebSocket connections)
- [ ] WebSocket restoration tested
- [ ] Multiple event listeners tested simultaneously
- [ ] Memory leak testing completed (24+ hour test)

### Configuration
- [ ] Production RPC provider account created (Alchemy/Infura)
- [ ] WebSocket URLs obtained from RPC provider
- [ ] Environment variables prepared for production
- [ ] Feature flags configured for gradual rollout
- [ ] Monitoring and alerting configured

### Documentation
- [ ] Team trained on WebSocket functionality
- [ ] Rollback procedures documented and tested
- [ ] Monitoring dashboards created
- [ ] Incident response plan prepared

---

## Environment Configuration

### 1. RPC Provider Setup

#### Recommended Providers

**Alchemy (Recommended)**
- Sign up: https://www.alchemy.com/
- Create app for Avalanche Mainnet
- Create app for Avalanche Fuji Testnet
- Copy API keys

**Infura (Alternative)**
- Sign up: https://www.infura.io/
- Create project for Avalanche
- Copy project ID

#### WebSocket URL Format

**Alchemy:**
```bash
# Mainnet
wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY

# Testnet (Fuji)
wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
```

**Infura:**
```bash
# Mainnet
wss://avalanche-mainnet.infura.io/ws/v3/YOUR_PROJECT_ID

# Testnet (Fuji)
wss://avalanche-fuji.infura.io/ws/v3/YOUR_PROJECT_ID
```

### 2. Vercel Configuration

#### Add Environment Variables

1. Go to your Vercel project
2. Navigate to **Settings** > **Environment Variables**
3. Add the following variables:

**Production Environment:**
```bash
# WebSocket URLs
NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY

# Feature Flag (start disabled)
NEXT_PUBLIC_ENABLE_WEBSOCKET=false

# HTTP RPC URLs (fallback)
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
NEXT_PUBLIC_FUJI_RPC_URL=https://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
```

**Preview/Staging Environment:**
```bash
# Same as production but can enable WebSocket immediately for testing
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

#### Environment Selection

- **Production**: Select "Production" when adding variables
- **Preview**: Select "Preview" for staging/testing branches
- **Development**: Use local `.env.local` file

### 3. Other Deployment Platforms

#### Netlify
1. Go to **Site settings** > **Environment variables**
2. Add variables listed above
3. Redeploy site

#### AWS Amplify
1. Go to **App settings** > **Environment variables**
2. Add variables
3. Redeploy

#### Docker
Add to `docker-compose.yml`:
```yaml
environment:
  - NEXT_PUBLIC_AVALANCHE_WS_URL=wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY
  - NEXT_PUBLIC_FUJI_WS_URL=wss://avax-fuji.g.alchemy.com/v2/YOUR_API_KEY
  - NEXT_PUBLIC_ENABLE_WEBSOCKET=false
```

---

## Deployment Phases

### Phase 1: Deploy with WebSocket Disabled (Week 1)

**Goal:** Deploy code without activating WebSocket feature

**Steps:**
1. Deploy application with `NEXT_PUBLIC_ENABLE_WEBSOCKET=false`
2. Verify application works normally with HTTP-only mode
3. Monitor for any regressions or issues
4. Confirm backward compatibility

**Success Criteria:**
- No increase in error rates
- All existing functionality works
- HTTP event listening operational
- No user-reported issues

**Duration:** 3-7 days

### Phase 2: Enable in Staging (Week 2)

**Goal:** Test WebSocket in production-like environment

**Steps:**
1. Enable WebSocket in Preview/Staging environment
2. Set `NEXT_PUBLIC_ENABLE_WEBSOCKET=true` for Preview
3. Run comprehensive testing
4. Monitor connection metrics
5. Verify reconnection and fallback behavior

**Testing Checklist:**
- [ ] WebSocket connections establish
- [ ] Events received in real-time
- [ ] Reconnection works after network interruption
- [ ] HTTP fallback activates correctly
- [ ] WebSocket restoration works
- [ ] No memory leaks over 48 hours
- [ ] Performance metrics acceptable

**Success Criteria:**
- Connection success rate > 95%
- Event latency < 500ms
- Reconnection success rate > 90%
- No critical errors

**Duration:** 3-7 days

### Phase 3: Gradual Production Rollout (Week 3-5)

**Goal:** Gradually enable WebSocket for production users

#### 3.1 Enable for 10% of Users (Week 3)

**Implementation Options:**

**Option A: Feature Flag Service (Recommended)**
Use a feature flag service like LaunchDarkly, Split, or Unleash:

```typescript
// In your app initialization
import { useFeatureFlag } from '@/lib/feature-flags';

const isWebSocketEnabled = useFeatureFlag('websocket-enabled', false);
```

**Option B: Environment Variable Toggle**
Simply update Vercel environment variable:
```bash
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

**Monitoring (48 hours):**
- Connection success rate
- Reconnection frequency
- Fallback activation rate
- Event delivery latency
- Error rates
- User feedback

**Rollback Trigger:**
- Connection success rate < 90%
- Error rate increase > 10%
- Critical user-reported issues

#### 3.2 Enable for 50% of Users (Week 4)

**Prerequisites:**
- 10% rollout successful for 48+ hours
- No critical issues identified
- Metrics within acceptable ranges

**Steps:**
1. Increase feature flag to 50%
2. Monitor for 48 hours
3. Compare metrics to 10% phase

**Success Criteria:**
- Metrics consistent with 10% phase
- No new issues discovered
- User feedback positive

#### 3.3 Enable for 100% of Users (Week 5)

**Prerequisites:**
- 50% rollout successful for 48+ hours
- All metrics stable
- Team confident in stability

**Steps:**
1. Enable for all users
2. Monitor for 7 days
3. Document final metrics
4. Celebrate! 🎉

---

## Monitoring and Validation

### Key Metrics to Monitor

#### Connection Metrics
```typescript
// Track these metrics in your monitoring service
{
  "websocket_connection_success_rate": 0.95,  // Target: > 95%
  "websocket_connection_attempts": 1000,
  "websocket_connection_failures": 50,
  "average_connection_time_ms": 150,          // Target: < 500ms
}
```

#### Reconnection Metrics
```typescript
{
  "reconnection_attempts": 100,
  "reconnection_success_rate": 0.92,          // Target: > 90%
  "average_reconnection_time_ms": 2500,       // Target: < 5000ms
  "max_reconnection_attempts_reached": 5,     // Target: < 2%
}
```

#### Fallback Metrics
```typescript
{
  "http_fallback_activations": 20,
  "fallback_activation_rate": 0.02,           // Target: < 2%
  "websocket_restoration_success_rate": 0.85, // Target: > 80%
}
```

#### Event Delivery Metrics
```typescript
{
  "events_received_total": 5000,
  "average_event_latency_ms": 250,            // Target: < 500ms
  "event_delivery_success_rate": 0.99,        // Target: > 99%
}
```

#### Error Metrics
```typescript
{
  "websocket_errors_total": 50,
  "recoverable_errors": 45,
  "non_recoverable_errors": 5,
  "error_rate": 0.01,                         // Target: < 1%
}
```

### Monitoring Implementation

#### 1. Add Monitoring to MarketplaceService

```typescript
// In marketplace-service.ts
private reportMetrics() {
  const state = this.connectionManager?.getState();
  
  // Send to your monitoring service
  analytics.track('websocket_metrics', {
    status: state?.status,
    uptime: state?.uptime,
    reconnectAttempts: state?.reconnectAttempts,
    failureCount: state?.failureCount,
    transportType: this.transportManager?.getCurrentTransportType(),
  });
}
```

#### 2. Set Up Alerts

**Critical Alerts (Immediate Response):**
- Connection success rate < 90%
- Error rate > 5%
- Fallback activation rate > 10%

**Warning Alerts (Monitor Closely):**
- Connection success rate < 95%
- Event latency > 1000ms
- Reconnection success rate < 85%

#### 3. Create Monitoring Dashboard

**Recommended Tools:**
- Grafana
- Datadog
- New Relic
- Custom dashboard with your analytics service

**Dashboard Panels:**
1. Connection Status (real-time)
2. Connection Success Rate (24h)
3. Event Latency (p50, p95, p99)
4. Reconnection Frequency
5. Fallback Activation Rate
6. Error Rate by Type
7. Active Connections Count

### Logging

#### Enable Detailed Logging

```typescript
// In env-config.ts
export const WEBSOCKET_DEBUG = process.env.NEXT_PUBLIC_WEBSOCKET_DEBUG === 'true';

// In connection-manager.ts
if (WEBSOCKET_DEBUG) {
  console.log('[WebSocket] Connection state:', this.state);
}
```

#### Log Aggregation

Send logs to centralized service:
- Sentry (errors)
- LogRocket (session replay)
- CloudWatch (AWS)
- Stackdriver (GCP)

---

## Rollback Procedures

### Emergency Rollback (Immediate)

If critical issues occur, disable WebSocket immediately:

#### Method 1: Environment Variable (Fastest)

**Vercel:**
1. Go to Project Settings > Environment Variables
2. Change `NEXT_PUBLIC_ENABLE_WEBSOCKET` to `false`
3. Redeploy (or wait for automatic redeployment)

**Time to rollback:** 2-5 minutes

#### Method 2: Feature Flag (Instant)

If using feature flag service:
1. Open feature flag dashboard
2. Toggle `websocket-enabled` to OFF
3. Changes take effect immediately (no redeployment)

**Time to rollback:** < 30 seconds

#### Method 3: Code Revert

If environment variable change doesn't work:
1. Revert to previous deployment
2. Or push code change setting default to false

```typescript
// In env-config.ts
export const ENABLE_WEBSOCKET = false; // Force disable
```

**Time to rollback:** 5-10 minutes

### Rollback Verification

After rollback, verify:
- [ ] Application loads successfully
- [ ] HTTP event listening works
- [ ] No WebSocket connection attempts in logs
- [ ] Error rates return to normal
- [ ] User-reported issues stop

### Post-Rollback Actions

1. **Investigate Root Cause**
   - Review error logs
   - Analyze metrics
   - Identify what went wrong

2. **Document Incident**
   - What happened
   - When it happened
   - How it was detected
   - How it was resolved
   - Lessons learned

3. **Fix and Re-test**
   - Fix identified issues
   - Test thoroughly in staging
   - Plan new rollout

---

## Troubleshooting

### Common Issues and Solutions

#### Issue 1: WebSocket Connection Fails

**Symptoms:**
- Logs show "WebSocket connection failed"
- Automatic fallback to HTTP
- High fallback activation rate

**Possible Causes:**
1. Invalid WebSocket URL
2. RPC provider issues
3. Network/firewall blocking WebSocket
4. Rate limiting

**Solutions:**
```bash
# 1. Verify WebSocket URL format
echo $NEXT_PUBLIC_AVALANCHE_WS_URL
# Should start with wss:// or ws://

# 2. Test WebSocket URL manually
wscat -c wss://avax-mainnet.g.alchemy.com/v2/YOUR_API_KEY

# 3. Check RPC provider status
# Visit provider's status page

# 4. Verify rate limits not exceeded
# Check provider dashboard
```

#### Issue 2: High Reconnection Frequency

**Symptoms:**
- Frequent disconnections
- Many reconnection attempts
- Unstable connection

**Possible Causes:**
1. RPC provider instability
2. Network issues
3. Connection timeout too short
4. Server-side disconnections

**Solutions:**
```typescript
// Increase connection timeout
const transport = webSocket(wsUrl, {
  timeout: 30000, // Increase from 10s to 30s
});

// Adjust reconnection parameters
private maxReconnectAttempts = 15; // Increase from 10
private maxDelay = 60000; // Increase from 30s to 60s
```

#### Issue 3: Events Not Received

**Symptoms:**
- WebSocket connected
- No events received
- UI not updating

**Possible Causes:**
1. Event subscription failed
2. Contract address incorrect
3. Network mismatch
4. Event handler not called

**Solutions:**
```typescript
// 1. Verify contract address
console.log('Contract address:', process.env.NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS);

// 2. Check network
console.log('Current network:', await publicClient.getChainId());

// 3. Test event subscription
const unsubscribe = publicClient.watchContractEvent({
  address: contractAddress,
  abi: NFT_MARKETPLACE_ABI,
  eventName: 'ListingCreated',
  onLogs: (logs) => console.log('Event received:', logs),
  onError: (error) => console.error('Subscription error:', error),
});

// 4. Verify events are being emitted
// Check blockchain explorer for recent events
```

#### Issue 4: Memory Leak

**Symptoms:**
- Memory usage increases over time
- Application becomes slow
- Browser tab crashes

**Possible Causes:**
1. Event listeners not cleaned up
2. Reconnection timers not cleared
3. Event history not limited

**Solutions:**
```typescript
// 1. Ensure cleanup on unmount
useEffect(() => {
  const cleanup = marketplaceService.setupEventListeners(handlers);
  
  return () => {
    cleanup(); // Always cleanup
  };
}, []);

// 2. Clear timers
cleanup() {
  if (this.reconnectTimer) {
    clearTimeout(this.reconnectTimer);
  }
  if (this.healthCheckInterval) {
    clearInterval(this.healthCheckInterval);
  }
}

// 3. Limit event history
private maxEventHistory = 1000;
if (this.eventHistory.length > this.maxEventHistory) {
  this.eventHistory = this.eventHistory.slice(-this.maxEventHistory);
}
```

#### Issue 5: HTTP Fallback Not Working

**Symptoms:**
- WebSocket fails
- HTTP fallback doesn't activate
- No events received

**Possible Causes:**
1. HTTP URL not configured
2. Fallback logic not triggered
3. Filter creation fails

**Solutions:**
```typescript
// 1. Verify HTTP URL configured
console.log('HTTP URL:', process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL);

// 2. Test fallback manually
await this.transportManager.fallbackToHTTP();

// 3. Check filter creation
try {
  const filter = await publicClient.createContractEventFilter({
    address: contractAddress,
    abi: NFT_MARKETPLACE_ABI,
    eventName: 'ListingCreated',
  });
  console.log('Filter created:', filter);
} catch (error) {
  console.error('Filter creation failed:', error);
}
```

### Getting Help

If issues persist:

1. **Check Documentation**
   - `docs/WEBSOCKET_CONFIGURATION.md`
   - `docs/WEBSOCKET_USAGE_GUIDE.md`
   - This deployment guide

2. **Review Logs**
   - Browser console
   - Server logs
   - Monitoring service

3. **Contact RPC Provider**
   - Alchemy support
   - Infura support
   - Check status pages

4. **Team Escalation**
   - Document issue thoroughly
   - Include logs and metrics
   - Describe steps to reproduce

---

## Success Criteria Summary

### Deployment is Successful When:

- ✅ Connection success rate > 95%
- ✅ Event latency < 500ms
- ✅ Reconnection success rate > 90%
- ✅ Fallback activation rate < 2%
- ✅ Error rate < 1%
- ✅ No critical user-reported issues
- ✅ Memory usage stable over 7 days
- ✅ All monitoring alerts green

### Ready for Next Phase When:

- ✅ Current phase metrics stable for 48+ hours
- ✅ No critical issues identified
- ✅ Team confident in stability
- ✅ Rollback procedures tested and ready

---

## Additional Resources

- [WebSocket Configuration Guide](./WEBSOCKET_CONFIGURATION.md)
- [WebSocket Usage Guide](./WEBSOCKET_USAGE_GUIDE.md)
- [Marketplace Service Documentation](../lib/MARKETPLACE_SERVICE_README.md)
- [Error Handling Guide](../lib/WEBSOCKET_ERROR_HANDLING_SUMMARY.md)

---

**Last Updated:** 2025-11-13
**Version:** 1.0.0
**Maintained By:** Development Team
