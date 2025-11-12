# Environment Variables Setup Guide

## Issue Resolution

If you're seeing an error about missing environment variables like:
```
❌ Missing required environment variables:
- NEXT_PUBLIC_PARA_API_KEY
- NEXT_PUBLIC_BACKEND_URL
...
```

## Solution

**You MUST restart the Next.js development server** after adding or modifying environment variables in `.env.local`.

### Steps to Fix:

1. **Stop the current dev server** (Ctrl+C in the terminal where it's running)

2. **Verify your `.env.local` file exists** in the `frontend/` directory with all required variables:
   ```bash
   ls -la frontend/.env.local
   ```

3. **Check that variables are set** (should show the actual values):
   ```bash
   grep "^NEXT_PUBLIC_" frontend/.env.local
   ```

4. **Restart the dev server**:
   ```bash
   cd frontend
   npm run dev
   ```

## Why This Happens

Next.js loads environment variables when the dev server starts. If you:
- Add new variables to `.env.local`
- Modify existing variables
- Create `.env.local` for the first time

...you MUST restart the dev server for Next.js to pick up these changes.

## Required Environment Variables

Your `.env.local` file must contain these variables:

```bash
# Para SDK
NEXT_PUBLIC_PARA_API_KEY=your_api_key_here

# Backend API
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009

# Blockchain RPCs
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Smart Contracts
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_BETA_CREATOR_TOKEN=0x...
NEXT_PUBLIC_BETA_POOL_MANAGER=0x...
```

## Verification

After restarting, you should see:
- ✅ No error messages about missing environment variables
- ✅ The app loads successfully
- ✅ Console shows "✅ Environment variables validated successfully" (in development mode)

## Still Having Issues?

1. **Check file location**: `.env.local` must be in the `frontend/` directory (same level as `package.json`)

2. **Check file format**: 
   - No spaces around `=` sign
   - No quotes around values (unless the value itself contains spaces)
   - One variable per line

3. **Check for typos**: Variable names must match exactly (case-sensitive)

4. **Clear Next.js cache**:
   ```bash
   rm -rf frontend/.next
   npm run dev
   ```

5. **Check that `.env.local` is not in `.gitignore`**: It should be ignored by git but must exist locally

## Changes Made

The validation logic has been updated to:
- ✅ Only log warnings instead of throwing errors (prevents app crash)
- ✅ Provide helpful message to restart dev server
- ✅ Work correctly during build time and runtime
- ✅ Handle missing variables gracefully

## For Production

In production, environment variables are injected at build time. Make sure to:
1. Set all required variables in your deployment platform (Vercel, Netlify, etc.)
2. Run `npm run build` to create the production bundle
3. Variables are baked into the bundle at build time
