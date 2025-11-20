# Browser Cache Clear Instructions

## The Problem

You're seeing the error:
```
Specified accountAddress is not available through wallet or provider: 
0x61Ce0aFC9FDeF4b3248dcbaCEb69373037c8A98a
```

This means your browser is still running the **OLD cached version** of the code, even though the fix has been applied to the source files.

## Solution: Clear Browser Cache

### Method 1: Hard Refresh (Recommended)

**Chrome / Edge / Brave:**
- Windows/Linux: `Ctrl + Shift + R`
- Mac: `Cmd + Shift + R`

**Firefox:**
- Windows/Linux: `Ctrl + F5`
- Mac: `Cmd + Shift + R`

**Safari:**
- Mac: `Cmd + Option + R`

### Method 2: Empty Cache and Hard Reload

1. Open DevTools (F12)
2. Right-click the refresh button (⟳) in the browser toolbar
3. Select "Empty Cache and Hard Reload"

### Method 3: Clear All Browser Data

**Chrome / Edge / Brave:**
1. Press `Ctrl + Shift + Delete` (Windows/Linux) or `Cmd + Shift + Delete` (Mac)
2. Select "Cached images and files"
3. Click "Clear data"
4. Refresh the page

**Firefox:**
1. Press `Ctrl + Shift + Delete` (Windows/Linux) or `Cmd + Shift + Delete` (Mac)
2. Select "Cache"
3. Click "Clear Now"
4. Refresh the page

## Verify the Fix is Loaded

After clearing the cache, open the browser console and check:

1. **Look for the updated log message** when creating an offer:
   ```
   💰 Creating offer... {nftContract: '0x...', ...}
   ```

2. **The error should NOT appear**:
   - ❌ OLD: "Specified accountAddress is not available"
   - ✅ NEW: Offer created successfully

3. **Check the webpack bundle**:
   - In DevTools, go to Sources tab
   - Find `seaport-service.ts` in the file tree
   - Search for `accountAddress: params.buyerAddress.toLowerCase()`
   - If you see `.toLowerCase()`, the fix is loaded!

## Still Not Working?

If you still see the error after clearing cache:

### 1. Check Dev Server
- Look at your terminal where `npm run dev` is running
- Verify you see "Compiled successfully"
- If you see errors, fix them first

### 2. Restart Dev Server
```bash
# Stop the dev server (Ctrl + C)
# Then restart it
npm run dev
```

### 3. Check for Multiple Tabs
- Close all tabs with your app open
- Open a fresh new tab
- Navigate to your app

### 4. Try Incognito/Private Mode
- Open an incognito/private window
- This ensures no cache is used
- Navigate to your app

### 5. Check the Build Output
Look for these files to confirm they were rebuilt:
- `.next/` directory should have recent timestamps
- Check file modification times

## How to Prevent This in the Future

### Enable Auto-Reload
Most dev servers auto-reload, but you can force it:

**Next.js:**
- The dev server should auto-reload on file changes
- If it doesn't, check your `next.config.js` for any custom webpack config

**Disable Browser Cache (Dev Only):**
1. Open DevTools (F12)
2. Go to Network tab
3. Check "Disable cache" checkbox
4. Keep DevTools open while developing

## Verification Checklist

- [ ] Hard refreshed the browser (`Ctrl + Shift + R` or `Cmd + Shift + R`)
- [ ] Cleared browser cache completely
- [ ] Verified dev server shows "Compiled successfully"
- [ ] Checked Sources tab in DevTools for `.toLowerCase()`
- [ ] Closed all tabs and opened a fresh one
- [ ] Tried incognito/private mode
- [ ] Restarted dev server if needed

## Expected Behavior After Fix

When you try to create an offer:
1. ✅ No address mismatch error
2. ✅ Offer creation proceeds normally
3. ✅ You may see token approval prompts
4. ✅ Offer is created successfully

The error message should **completely disappear**.
