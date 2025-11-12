# Authentication System - Quick Reference Guide

## 🎯 What Was Fixed

The authentication system now includes the **complete flow** that was missing:

1. ✅ **JWT Token Generation** - Backend authentication with bearer tokens
2. ✅ **Twitter Profile Fetching** - User profile data from Para SDK
3. ✅ **Periodic Token Verification** - Auto-refresh every 5 minutes
4. ✅ **No Login Button Flickering** - Proper initialization sequence

## 🔑 Key Components

### 1. AuthManager (`frontend/lib/auth-manager.ts`)
**The brain of the authentication system**

```typescript
// Main initialization - called once on app start
authManager.initializeAuth(walletConnected, walletAddress, userInfo, walletType, paraClient)

// Check authentication status
authManager.isFullyAuthenticated() // true if wallet + backend auth
authManager.isReady() // true if initialization complete

// Get current state
const state = authManager.getState()
// Returns: { isWalletConnected, isAuthenticated, user, token, twitterData, ... }
```

### 2. SessionManager (`frontend/lib/session-manager.ts`)
**Handles Para SDK communication**

```typescript
// Authenticate with Para and get JWT
const result = await sessionManager.authenticateWithPara(paraClient, walletAddress)
// Returns: { success: true, token: "JWT...", user: {...} }

// Get stored token
const token = sessionManager.getAuthToken()

// Clear session
sessionManager.clearStoredSession()
```

### 3. ApiService (`frontend/lib/api-service.ts`)
**HTTP client with automatic auth headers**

```typescript
// All requests automatically include Authorization header
const response = await apiService.verifyToken()
const auctions = await apiService.getActiveAuctions()
const meetings = await apiService.getMyMeetings()
```

## 📊 Authentication Flow

### On Login
```
User clicks Login
  ↓
Para Modal (Twitter OAuth)
  ↓
Wallet Created
  ↓
AuthManager.initializeAuth()
  ↓
SessionManager.authenticateWithPara()
  ↓
Backend validates → Returns JWT
  ↓
fetchUserMetadata() → Gets Twitter profile
  ↓
startPeriodicTokenVerification() → Every 5 min
  ↓
✅ User Authenticated
```

### On Page Reload
```
App Starts
  ↓
AuthManager.initializeAuth()
  ↓
Check localStorage for token
  ↓
Token valid? → Use cached state ✅
  ↓
Token invalid? → Re-authenticate
  ↓
✅ Authentication Restored
```

## 🔍 Debugging

### Check Authentication State
```javascript
// In browser console
localStorage.getItem('auth_token') // Should show JWT
localStorage.getItem('para_user_metadata') // Should show Twitter data
```

### Check AuthManager State
```javascript
// In React component
const { isLoggedIn, isAuthenticated, user, twitterData } = useAuth()

console.log('Logged in:', isLoggedIn) // Wallet connected
console.log('Authenticated:', isAuthenticated) // Backend auth
console.log('User:', user) // User object from backend
console.log('Twitter:', twitterData) // Twitter profile
```

### Common Issues

#### Issue: Login button still shows after login
**Solution:** Check if `isInitialized` is true and `isWalletConnected` is true
```javascript
const { isInitialized, isWalletConnected } = useAuth()
console.log({ isInitialized, isWalletConnected })
```

#### Issue: No JWT token
**Solution:** Check backend endpoint is working
```bash
# Test backend
curl -X POST http://localhost:5009/api/auth/para-auth \
  -H "Content-Type: application/json" \
  -d '{"verificationToken":"test","walletAddress":"0x..."}'
```

#### Issue: Twitter profile not loading
**Solution:** Check Para SDK linked accounts
```javascript
// In component with Para client
const linkedAccounts = await paraClient.getLinkedAccounts({ withMetadata: true })
console.log('Linked accounts:', linkedAccounts)
```

## 🛠️ Development Tips

### 1. Test Authentication Flow
```typescript
// Clear all auth data
localStorage.clear()
sessionStorage.clear()
window.location.reload()

// Then login and watch console logs:
// 🚀 AuthManager: Starting authentication...
// 🔐 Authenticating with Para...
// ✅ Authentication successful
// 🐦 Fetching Twitter profile...
// ✅ Twitter profile fetched
// 🕐 Starting periodic token verification
```

### 2. Monitor Token Verification
```typescript
// Token verification runs every 5 minutes
// Watch for these logs:
// 🔄 Token expired, refreshing...
// ✅ Token refreshed
```

### 3. Test Token Expiration
```typescript
// Manually expire token
const token = localStorage.getItem('auth_token')
const parts = token.split('.')
const payload = JSON.parse(atob(parts[1]))
payload.exp = Math.floor(Date.now() / 1000) - 1 // Expired 1 second ago
const newToken = parts[0] + '.' + btoa(JSON.stringify(payload)) + '.' + parts[2]
localStorage.setItem('auth_token', newToken)

// Wait for next verification cycle (5 min) or trigger manually
authManager.refreshAuth()
```

## 📝 Code Examples

### Using Authentication in Components

```typescript
import { useAuth } from '@/hooks/use-auth'

function MyComponent() {
  const { 
    isLoggedIn,        // Wallet connected
    isAuthenticated,   // Backend auth
    user,              // User object
    twitterData,       // Twitter profile
    isInitializing     // Loading state
  } = useAuth()

  if (isInitializing) {
    return <LoadingSpinner />
  }

  if (!isLoggedIn) {
    return <LoginButton />
  }

  return (
    <div>
      <h1>Welcome {twitterData?.displayName || user?.email}</h1>
      <img src={twitterData?.profileImageUrl} alt="Profile" />
    </div>
  )
}
```

### Protected Routes

```typescript
import { useAuthGuard } from '@/contexts/ProfessionalAuthContext'

function ProtectedPage() {
  const { isAuthenticated, isLoading } = useAuthGuard()

  if (isLoading) {
    return <LoadingSpinner />
  }

  if (!isAuthenticated) {
    return <Navigate to="/" />
  }

  return <YourProtectedContent />
}
```

### Making Authenticated API Calls

```typescript
import { apiService } from '@/lib/api-service'

async function createAuction(data) {
  // Authorization header automatically included
  const result = await apiService.recordAuctionCreation(data)
  return result
}
```

## 🚀 Next Steps

1. **Test the complete flow:**
   - Clear localStorage
   - Login with Twitter
   - Verify JWT token is stored
   - Check Twitter profile is fetched
   - Reload page and verify state persists

2. **Monitor in production:**
   - Check token refresh logs every 5 minutes
   - Verify no authentication errors
   - Ensure smooth user experience

3. **Backend integration:**
   - Ensure `/api/auth/para-auth` endpoint works
   - Verify JWT token generation
   - Test token validation endpoint

## 📚 Related Files

- `frontend/lib/auth-manager.ts` - Main authentication logic
- `frontend/lib/session-manager.ts` - Para SDK integration
- `frontend/lib/api-service.ts` - HTTP client with auth
- `frontend/hooks/use-auth.tsx` - React hook for components
- `frontend/contexts/ProfessionalAuthContext.tsx` - React context provider
- `frontend/components/layout/DashHeader.tsx` - Header with login/logout

## 🎉 Success Criteria

Your authentication system is working correctly when:

- ✅ User can login with Twitter
- ✅ JWT token appears in localStorage
- ✅ Twitter profile data is fetched
- ✅ Header shows UserAccountMenu (not Login button)
- ✅ Protected routes are accessible
- ✅ Page reload preserves authentication
- ✅ Token refreshes automatically every 5 minutes
- ✅ No console errors related to authentication
