# Authentication Flow Manual Testing Guide

This guide provides step-by-step instructions for manually testing the authentication state synchronization fix.

## Prerequisites

1. Start the development server: `npm run dev`
2. Open browser DevTools (F12)
3. Have the application running at `http://localhost:3000`

## Test 1: Fresh Login Flow

**Objective**: Verify that a fresh login shows the correct UI without any Login button flicker.

**Steps**:
1. Open DevTools Console
2. Clear all storage:
   ```javascript
   localStorage.clear();
   sessionStorage.clear();
   ```
3. Reload the page (F5)
4. Click the "Login" button in the header
5. Complete the Para wallet authentication flow
6. **Watch the header carefully** during and after authentication

**Expected Results**:
- ✅ Loading spinner shows during authentication
- ✅ After successful login, UserAccountMenu appears immediately
- ✅ Login button NEVER appears after authentication completes
- ✅ No flickering between Login button and UserAccountMenu
- ✅ Dashboard link appears for logged-in user

**Failure Indicators**:
- ❌ Login button appears briefly after authentication
- ❌ UI flickers between different states
- ❌ UserAccountMenu takes more than 1 second to appear

---

## Test 2: Page Reload with Valid Session

**Objective**: Verify that cached authentication state is restored immediately on page reload.

**Steps**:
1. Ensure you are logged in (complete Test 1 first)
2. Open DevTools Console
3. Note the current time
4. Reload the page (F5)
5. **Watch the header immediately** as the page loads
6. Check console for timing logs

**Expected Results**:
- ✅ UserAccountMenu appears within 100ms of page load
- ✅ No Login button appears at any point
- ✅ No loading spinner (or very brief < 100ms)
- ✅ Console shows "Cache restoration complete (< 50ms)"
- ✅ Wallet address and user info are immediately available

**Failure Indicators**:
- ❌ Login button appears before UserAccountMenu
- ❌ Loading spinner shows for more than 100ms
- ❌ UserAccountMenu takes more than 1 second to appear
- ❌ Console shows cache restoration > 100ms

**Timing Verification**:
```javascript
// Run in console to measure timing
performance.mark('page-load-start');
// Reload page
// Then run:
performance.mark('page-load-end');
performance.measure('page-load', 'page-load-start', 'page-load-end');
console.log(performance.getEntriesByName('page-load'));
```

---

## Test 3: Token Expiration Scenario

**Objective**: Verify graceful fallback when authentication token expires.

**Steps**:
1. Ensure you are logged in
2. Open DevTools Console
3. Manually expire the token:
   ```javascript
   // Create an expired token
   const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIweDEyMzQiLCJleHAiOjE2MDAwMDAwMDAsImlhdCI6MTYwMDAwMDAwMH0.mock';
   localStorage.setItem('auth_token', expiredToken);
   ```
4. Reload the page (F5)
5. **Watch the header** during reload

**Expected Results**:
- ✅ Page loads without getting stuck
- ✅ UserAccountMenu still appears (wallet is still connected)
- ✅ No perpetual loading state
- ✅ Console shows token refresh attempt
- ✅ Application remains functional

**Failure Indicators**:
- ❌ Page gets stuck in loading state
- ❌ Login button appears for logged-in user
- ❌ Application becomes unresponsive
- ❌ Console shows unhandled errors

---

## Test 4: Para SDK Failure Scenario

**Objective**: Verify safe fallback when Para SDK fails to initialize.

**Steps**:
1. Open DevTools Console
2. Clear all storage:
   ```javascript
   localStorage.clear();
   ```
3. Simulate Para SDK failure by blocking network requests:
   - Open DevTools Network tab
   - Enable "Offline" mode
4. Reload the page (F5)
5. **Watch the header** during reload

**Expected Results**:
- ✅ Page loads without crashing
- ✅ Login button appears (safe default state)
- ✅ No perpetual loading state
- ✅ Console shows Para SDK error but continues
- ✅ User can still interact with the page

**Failure Indicators**:
- ❌ Page crashes or shows error screen
- ❌ Stuck in loading state forever
- ❌ Console shows unhandled errors
- ❌ Page becomes unresponsive

**Cleanup**:
```javascript
// Disable offline mode in DevTools Network tab
// Reload page to restore normal operation
```

---

## Test 5: UI Flickering Prevention

**Objective**: Verify that no UI flickering occurs during any authentication state changes.

**Steps**:
1. Open DevTools Console
2. Enable slow 3G network throttling:
   - DevTools Network tab → Throttling → Slow 3G
3. Clear storage and reload:
   ```javascript
   localStorage.clear();
   location.reload();
   ```
4. Click Login and authenticate
5. **Watch the header very carefully** during the entire process
6. Record a video if possible (DevTools → Performance → Record)

**Expected Results**:
- ✅ Smooth transition from loading → Login button
- ✅ Smooth transition from Login button → loading → UserAccountMenu
- ✅ No flickering between states
- ✅ Each state is visible for a reasonable duration
- ✅ No rapid state changes (< 50ms)

**Failure Indicators**:
- ❌ Login button appears and disappears rapidly
- ❌ Multiple state changes in < 50ms
- ❌ UserAccountMenu appears then disappears
- ❌ Visual flickering or jumping

**Cleanup**:
```javascript
// Disable network throttling in DevTools
```

---

## Test 6: Initialization Timing

**Objective**: Measure and verify initialization timing meets < 100ms requirement.

**Steps**:
1. Ensure you are logged in
2. Open DevTools Console
3. Run timing measurement script:
   ```javascript
   // Measure initialization timing
   let startTime;
   let firstStateTime;
   
   // Subscribe to state changes
   const unsubscribe = authManager.subscribe((state) => {
     if (!firstStateTime && state.isWalletConnected) {
       firstStateTime = performance.now();
       console.log(`✅ First wallet connected state: ${(firstStateTime - startTime).toFixed(2)}ms`);
     }
   });
   
   // Clear and reload
   localStorage.clear();
   startTime = performance.now();
   location.reload();
   ```
4. After page loads, check console for timing

**Expected Results**:
- ✅ Cache restoration < 100ms
- ✅ First wallet connected state < 100ms
- ✅ Total initialization < 500ms
- ✅ Console shows timing logs

**Failure Indicators**:
- ❌ Cache restoration > 100ms
- ❌ First state update > 100ms
- ❌ Total initialization > 1000ms

---

## Automated Test Suite

For comprehensive automated testing, run the test suite in the browser console:

```javascript
// Load the test file (if not already loaded)
// Then run:
const tester = new AuthFlowTester();
await tester.runAllTests();
```

This will run all 6 test scenarios automatically and provide a detailed report.

---

## Test Results Checklist

Use this checklist to track your manual testing:

- [ ] Test 1: Fresh Login Flow - PASSED
- [ ] Test 2: Page Reload with Valid Session - PASSED
- [ ] Test 3: Token Expiration Scenario - PASSED
- [ ] Test 4: Para SDK Failure Scenario - PASSED
- [ ] Test 5: UI Flickering Prevention - PASSED
- [ ] Test 6: Initialization Timing - PASSED

---

## Common Issues and Solutions

### Issue: Tests fail due to API unavailability
**Solution**: Ensure the backend API is running and accessible

### Issue: Para SDK not initializing
**Solution**: Check that Para SDK credentials are configured in `.env.local`

### Issue: Timing tests show inconsistent results
**Solution**: Run tests multiple times and take average. Disable browser extensions that might affect performance.

### Issue: Cannot reproduce flickering
**Solution**: Use network throttling and record video to slow down and capture rapid state changes

---

## Performance Benchmarks

Target performance metrics:

| Metric | Target | Acceptable | Unacceptable |
|--------|--------|------------|--------------|
| Cache Restoration | < 50ms | < 100ms | > 100ms |
| First State Update | < 50ms | < 100ms | > 100ms |
| Total Initialization | < 200ms | < 500ms | > 1000ms |
| UI Flicker Duration | 0ms | < 50ms | > 50ms |

---

## Reporting Issues

If any test fails, please report with:

1. Test name and number
2. Browser and version
3. Console logs (screenshot or copy)
4. Network tab screenshot
5. Video recording if UI flickering
6. Steps to reproduce

---

## Success Criteria

All tests must pass with:
- ✅ Zero Login button flickers for logged-in users
- ✅ Cache restoration < 100ms
- ✅ No perpetual loading states
- ✅ Graceful error handling
- ✅ Smooth UI transitions
