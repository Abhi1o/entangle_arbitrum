# WebSocket Rollback Plan

This document provides detailed procedures for rolling back the WebSocket feature in case of critical issues.

## Table of Contents

1. [When to Rollback](#when-to-rollback)
2. [Rollback Methods](#rollback-methods)
3. [Rollback Procedures](#rollback-procedures)
4. [Verification Steps](#verification-steps)
5. [Post-Rollback Actions](#post-rollback-actions)
6. [Emergency Contacts](#emergency-contacts)

---

## When to Rollback

### Critical Issues (Immediate Rollback Required)

Rollback immediately if any of these occur:

- ❌ **Connection success rate < 85%**
  - Most users cannot establish WebSocket connections
  - Widespread connection failures

- ❌ **Error rate > 10%**
  - Significant increase in application errors
  - Errors directly related to WebSocket implementation

- ❌ **Application crashes or freezes**
  - Browser tabs crashing
  - Application becomes unresponsive
  - Memory leaks causing performance degradation

- ❌ **Data loss or corruption**
  - Events not being received
  - Incorrect event data
  - Missing critical marketplace updates

- ❌ **Security vulnerability discovered**
  - WebSocket connection security issue
  - Data exposure risk
  - Authentication bypass

- ❌ **Multiple user reports of critical issues**
  - Users unable to use marketplace
  - Transactions failing
  - Widespread user complaints

### Warning Issues (Consider Rollback)

Monitor closely and consider rollback if:

- ⚠️ Connection success rate 85-90%
- ⚠️ Error rate 5-10%
- ⚠️ Event latency > 2000ms
- ⚠️ Fallback activation rate > 20%
- ⚠️ Reconnection success rate < 70%

### Non-Critical Issues (No Rollback Needed)

These can be fixed without rollback:

- ✅ Connection success rate > 90%
- ✅ Minor UI glitches
- ✅ Isolated user reports
- ✅ Performance slightly degraded but acceptable
- ✅ Logging or monitoring issues

---

## Rollback Methods

### Method 1: Environment Variable Toggle (Recommended)

**Pros:**
- Fast (2-5 minutes)
- No code changes required
- Easy to re-enable
- Preserves all code

**Cons:**
- Requires redeployment
- Brief downtime during deployment

**Use When:**
- Standard rollback needed
- Time allows for redeployment
- Want to keep code in place

### Method 2: Feature Flag Toggle (Fastest)

**Pros:**
- Instant (< 30 seconds)
- No redeployment needed
- No downtime
- Can target specific users

**Cons:**
- Requires feature flag service
- May not be set up yet

**Use When:**
- Emergency rollback needed
- Feature flag service available
- Need instant response

### Method 3: Code Revert (Last Resort)

**Pros:**
- Complete removal of WebSocket code
- Guaranteed to work
- Clean state

**Cons:**
- Slowest (10-30 minutes)
- Requires git operations
- Loses all WebSocket code
- More complex

**Use When:**
- Environment variable toggle fails
- Code has critical bug
- Need complete removal

---

## Rollback Procedures

### Procedure 1: Environment Variable Toggle

#### For Vercel Deployment

**Step 1: Access Vercel Dashboard**
```bash
# Navigate to:
https://vercel.com/[your-team]/[your-project]/settings/environment-variables
```

**Step 2: Disable WebSocket**
1. Find `NEXT_PUBLIC_ENABLE_WEBSOCKET` variable
2. Click "Edit" button
3. Change value from `true` to `false`
4. Click "Save"

**Step 3: Trigger Redeployment**

Option A: Automatic (if configured)
- Vercel will automatically redeploy
- Wait 2-5 minutes

Option B: Manual
1. Go to Deployments tab
2. Click "Redeploy" on latest deployment
3. Select "Use existing Build Cache" for faster deployment
4. Click "Redeploy"

**Step 4: Verify Rollback**
```bash
# Check deployment status
vercel ls

# Check environment variable
vercel env ls

# Test application
curl https://your-app.vercel.app/api/health
```

**Estimated Time:** 2-5 minutes

#### For Netlify Deployment

**Step 1: Access Netlify Dashboard**
```bash
# Navigate to:
https://app.netlify.com/sites/[your-site]/settings/deploys#environment
```

**Step 2: Disable WebSocket**
1. Find `NEXT_PUBLIC_ENABLE_WEBSOCKET`
2. Click "Options" > "Edit"
3. Change value to `false`
4. Click "Save"

**Step 3: Trigger Redeploy**
1. Go to Deploys tab
2. Click "Trigger deploy" > "Deploy site"
3. Wait for deployment to complete

**Estimated Time:** 3-7 minutes

#### For AWS Amplify

**Step 1: Access AWS Console**
```bash
# Navigate to:
AWS Console > AWS Amplify > [Your App] > Environment variables
```

**Step 2: Update Variable**
1. Find `NEXT_PUBLIC_ENABLE_WEBSOCKET`
2. Click "Manage variables"
3. Change value to `false`
4. Click "Save"

**Step 3: Redeploy**
1. Go to "App settings" > "Build settings"
2. Click "Redeploy this version"
3. Wait for deployment

**Estimated Time:** 5-10 minutes

#### For Docker Deployment

**Step 1: Update Environment File**
```bash
# Edit .env.production
nano .env.production

# Change:
NEXT_PUBLIC_ENABLE_WEBSOCKET=false
```

**Step 2: Restart Container**
```bash
# Stop container
docker-compose down

# Rebuild and start
docker-compose up -d --build

# Or without rebuild (faster)
docker-compose up -d
```

**Step 3: Verify**
```bash
# Check container status
docker-compose ps

# Check logs
docker-compose logs -f frontend
```

**Estimated Time:** 2-5 minutes

### Procedure 2: Feature Flag Toggle

#### Using LaunchDarkly

**Step 1: Access Dashboard**
```bash
# Navigate to:
https://app.launchdarkly.com/[your-project]/[environment]/features
```

**Step 2: Toggle Flag**
1. Find `websocket-enabled` flag
2. Click toggle to OFF
3. Confirm change

**Step 3: Verify**
- Changes take effect immediately
- No redeployment needed
- Monitor metrics

**Estimated Time:** < 30 seconds

#### Using Split.io

**Step 1: Access Dashboard**
```bash
# Navigate to:
https://app.split.io/[workspace]/splits
```

**Step 2: Kill Switch**
1. Find `websocket-enabled` split
2. Click "Kill"
3. Select "Off" treatment
4. Confirm

**Estimated Time:** < 30 seconds

#### Using Custom Feature Flag Service

```typescript
// Update feature flag in your database/service
await featureFlagService.updateFlag('websocket-enabled', false);

// Or via API
curl -X POST https://your-api.com/feature-flags/websocket-enabled \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"enabled": false}'
```

**Estimated Time:** < 1 minute

### Procedure 3: Code Revert

#### Step 1: Identify Last Good Commit

```bash
# View recent commits
git log --oneline -10

# Find commit before WebSocket implementation
# Look for commit message like "Add WebSocket support"
```

#### Step 2: Create Revert Branch

```bash
# Create new branch for revert
git checkout -b revert-websocket

# Revert to last good commit
git revert [commit-hash]

# Or revert multiple commits
git revert [start-commit]..[end-commit]

# Or hard reset (use with caution)
git reset --hard [last-good-commit]
```

#### Step 3: Test Locally

```bash
# Install dependencies
npm install

# Run tests
npm test

# Start development server
npm run dev

# Verify application works
```

#### Step 4: Deploy Revert

```bash
# Push revert branch
git push origin revert-websocket

# Create pull request
# Or deploy directly if emergency

# For Vercel
vercel --prod

# For Netlify
netlify deploy --prod

# For other platforms, follow their deployment process
```

**Estimated Time:** 10-30 minutes

---

## Verification Steps

After rollback, verify the following:

### 1. Application Loads Successfully

```bash
# Test homepage
curl -I https://your-app.com

# Should return 200 OK
```

### 2. WebSocket Disabled

```bash
# Check browser console
# Should NOT see:
# "✅ Using WebSocket transport"
# "✅ WebSocket connected"

# Should see:
# "✅ Using HTTP transport"
```

### 3. HTTP Event Listening Works

```typescript
// In browser console
// Check that events are still received via HTTP polling
// Look for filter creation logs
```

### 4. No WebSocket Connection Attempts

```bash
# Check network tab in browser DevTools
# Filter by "WS" (WebSocket)
# Should see no WebSocket connections
```

### 5. Error Rates Return to Normal

```bash
# Check monitoring dashboard
# Error rate should decrease to pre-WebSocket levels
# Connection failures should stop
```

### 6. User-Reported Issues Stop

- Monitor support channels
- Check for new issue reports
- Verify existing issues resolved

### 7. Metrics Stabilize

Monitor for 30 minutes after rollback:

```typescript
{
  "error_rate": "< 1%",           // Should return to normal
  "connection_failures": 0,        // Should be zero
  "http_requests": "normal",       // Should continue
  "event_delivery": "working",     // Should still work
  "user_complaints": "stopped"     // Should stop
}
```

---

## Post-Rollback Actions

### Immediate Actions (Within 1 Hour)

1. **Notify Stakeholders**
   ```
   Subject: WebSocket Feature Rolled Back
   
   The WebSocket feature has been rolled back due to [reason].
   
   Status: Application is stable and functioning normally
   Impact: Users are now using HTTP-only mode
   Next Steps: Investigation in progress
   
   Timeline:
   - Issue detected: [time]
   - Rollback initiated: [time]
   - Rollback completed: [time]
   - Verification completed: [time]
   ```

2. **Document Incident**
   - What happened
   - When it was detected
   - What metrics triggered rollback
   - How rollback was performed
   - Current status

3. **Preserve Evidence**
   - Save error logs
   - Export metrics/graphs
   - Screenshot monitoring dashboards
   - Save user reports

### Short-Term Actions (Within 24 Hours)

1. **Root Cause Analysis**
   - Review error logs
   - Analyze metrics
   - Identify what went wrong
   - Determine if issue was:
     - Configuration error
     - Code bug
     - Infrastructure issue
     - RPC provider issue

2. **Create Fix Plan**
   - Document required fixes
   - Estimate time to fix
   - Plan testing approach
   - Schedule re-deployment

3. **Update Documentation**
   - Add incident to runbook
   - Update rollback procedures if needed
   - Document lessons learned

### Long-Term Actions (Within 1 Week)

1. **Implement Fixes**
   - Fix identified issues
   - Add additional tests
   - Improve error handling
   - Add more monitoring

2. **Test Thoroughly**
   - Test in development
   - Test in staging
   - Extended testing period
   - Load testing

3. **Plan Re-Deployment**
   - More conservative rollout
   - Better monitoring
   - Clearer success criteria
   - Improved rollback procedures

---

## Emergency Contacts

### On-Call Engineers

**Primary:**
- Name: [Engineer Name]
- Phone: [Phone Number]
- Email: [Email]
- Slack: @[username]

**Secondary:**
- Name: [Engineer Name]
- Phone: [Phone Number]
- Email: [Email]
- Slack: @[username]

### Team Leads

**Engineering Lead:**
- Name: [Lead Name]
- Phone: [Phone Number]
- Email: [Email]

**Product Lead:**
- Name: [Lead Name]
- Phone: [Phone Number]
- Email: [Email]

### External Contacts

**RPC Provider (Alchemy):**
- Support: https://www.alchemy.com/support
- Status: https://status.alchemy.com
- Emergency: [Contact info if available]

**RPC Provider (Infura):**
- Support: https://infura.io/contact
- Status: https://status.infura.io

**Hosting Provider (Vercel):**
- Support: https://vercel.com/support
- Status: https://www.vercel-status.com

---

## Rollback Decision Matrix

| Metric | Green (No Action) | Yellow (Monitor) | Red (Rollback) |
|--------|------------------|------------------|----------------|
| Connection Success Rate | > 95% | 90-95% | < 90% |
| Error Rate | < 1% | 1-5% | > 5% |
| Event Latency | < 500ms | 500-1000ms | > 1000ms |
| Fallback Activation | < 2% | 2-10% | > 10% |
| User Complaints | 0-2 | 3-5 | > 5 |
| Application Crashes | 0 | 1-2 | > 2 |

---

## Testing Rollback Procedure

### Pre-Production Testing

Test rollback procedure in staging before production deployment:

**Step 1: Enable WebSocket in Staging**
```bash
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
```

**Step 2: Verify WebSocket Working**
- Check connection established
- Verify events received

**Step 3: Perform Rollback**
```bash
NEXT_PUBLIC_ENABLE_WEBSOCKET=false
```

**Step 4: Verify Rollback Successful**
- Check HTTP mode active
- Verify events still work
- Confirm no errors

**Step 5: Document Time Taken**
- Record rollback duration
- Note any issues
- Update procedures if needed

### Rollback Drill

Schedule regular rollback drills:

**Frequency:** Quarterly

**Participants:**
- On-call engineers
- Team leads
- DevOps team

**Procedure:**
1. Simulate critical issue
2. Execute rollback procedure
3. Verify success
4. Document lessons learned
5. Update procedures

---

## Rollback Checklist

Use this checklist during actual rollback:

### Pre-Rollback
- [ ] Critical issue confirmed
- [ ] Stakeholders notified
- [ ] Rollback method selected
- [ ] Backup of current state taken

### During Rollback
- [ ] Environment variable changed / Feature flag toggled / Code reverted
- [ ] Redeployment triggered (if needed)
- [ ] Deployment completed successfully
- [ ] No deployment errors

### Post-Rollback Verification
- [ ] Application loads successfully
- [ ] WebSocket disabled confirmed
- [ ] HTTP event listening works
- [ ] No WebSocket connection attempts
- [ ] Error rates returned to normal
- [ ] User issues stopped
- [ ] Metrics stabilized

### Post-Rollback Actions
- [ ] Stakeholders notified of completion
- [ ] Incident documented
- [ ] Evidence preserved
- [ ] Root cause analysis started
- [ ] Fix plan created

---

## Appendix: Quick Reference Commands

### Check Current WebSocket Status

```bash
# In browser console
console.log('WebSocket enabled:', process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET);

# Check network tab for WebSocket connections
# Filter by "WS"
```

### Force HTTP Mode Locally

```bash
# In .env.local
NEXT_PUBLIC_ENABLE_WEBSOCKET=false

# Restart dev server
npm run dev
```

### Test Rollback Locally

```bash
# 1. Enable WebSocket
NEXT_PUBLIC_ENABLE_WEBSOCKET=true npm run dev

# 2. Verify WebSocket working
# Check browser console for "Using WebSocket transport"

# 3. Disable WebSocket
NEXT_PUBLIC_ENABLE_WEBSOCKET=false npm run dev

# 4. Verify HTTP working
# Check browser console for "Using HTTP transport"
```

---

**Last Updated:** 2025-11-13
**Version:** 1.0.0
**Review Schedule:** After each rollback event or quarterly
