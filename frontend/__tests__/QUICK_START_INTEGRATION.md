# Quick Start - Integration Tests

## 🚀 Run Tests in 3 Steps

### Step 1: Start Development Server

```bash
npm run dev
```

### Step 2: Choose Your Testing Method

#### Option A: Browser Console (Fastest)

1. Open `http://localhost:3000` in your browser
2. Open browser console (F12)
3. Run:
   ```javascript
   await runIntegrationTests();
   ```

#### Option B: Interactive Test Runner (Best UX)

1. Open `http://localhost:3000/__tests__/run-integration-tests.html`
2. Click "Run All Tests"
3. View results in the UI

#### Option C: Validate Implementation First

```bash
node frontend/__tests__/validate-integration-implementation.js
```

### Step 3: Review Results

✅ **All tests pass?** Great! The authentication system is working correctly.

❌ **Some tests fail?** Check:
- Backend API is running
- Para SDK credentials in `.env.local`
- Network connectivity
- Browser console for errors

---

## 📊 What Gets Tested

1. **Complete Authentication Flow** - Full auth lifecycle
2. **Token Refresh** - Automatic token refresh
3. **Error Recovery** - Graceful error handling
4. **Twitter Metadata** - Profile data fetching
5. **Wallet Balance** - Balance and transaction data
6. **Logout Cleanup** - Complete data cleanup

---

## 🎯 Expected Results

All 6 tests should pass with:
- ✅ 100% success rate
- ⏱️ Total duration < 10 seconds
- 📊 All requirements validated

---

## 🔧 Troubleshooting

### Tests Won't Run

**Problem**: `runIntegrationTests is not a function`

**Solution**: Make sure you're accessing the test through the running app, not opening the HTML file directly.

### Backend Errors

**Problem**: Tests fail with backend errors

**Solution**: Ensure backend API is running and accessible at the configured URL.

### Twitter API Errors

**Problem**: Twitter metadata test shows null

**Solution**: This is expected if Twitter API is unavailable. The test should still pass with graceful degradation.

### Wallet Balance Errors

**Problem**: Wallet balance shows 0.00

**Solution**: This is expected for test addresses. The test validates the data structure, not actual balance values.

---

## 📖 More Information

- [INTEGRATION_TEST_SUMMARY.md](./INTEGRATION_TEST_SUMMARY.md) - Detailed test documentation
- [README.md](./README.md) - Complete testing guide
- [MANUAL_TESTING_GUIDE.md](./MANUAL_TESTING_GUIDE.md) - Manual testing instructions

---

## ✨ Quick Commands

```bash
# Validate implementation
node frontend/__tests__/validate-integration-implementation.js

# Start dev server
npm run dev

# In browser console
await runIntegrationTests();
```

That's it! Happy testing! 🎉
