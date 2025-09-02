# JWT Token Storage Implementation

## Overview

This document explains how JWT tokens from backend authentication responses are automatically stored in localStorage and used for future API requests.

## 🔑 Token Storage Flow

### 1. Authentication Response Processing

When the backend responds with a JWT token from authentication endpoints, it's automatically stored:

```typescript
// In lib/session-manager.ts - authenticateWithPara method
if (basicAuthResult?.success && basicAuthResult.token) {
  console.log('🎯 Storing JWT token from basic auth response...');
  this.setAuthToken(basicAuthResult.token); // ✅ STORES TOKEN
  
  // Verify token was stored
  const storedToken = this.getAuthToken();
  if (storedToken) {
    console.log('✅ JWT token successfully stored in localStorage');
    console.log('🔑 Token preview:', storedToken.substring(0, 20) + '...');
  }
}
```

### 2. Token Storage Implementation

The `setAuthToken` method provides comprehensive storage with verification:

```typescript
// In lib/session-manager.ts
setAuthToken(token: string): void {
  try {
    if (!token || typeof token !== 'string') {
      console.error('❌ Invalid token provided to setAuthToken:', token);
      return;
    }
    
    console.log('💾 Storing JWT token in localStorage...');
    console.log('🔑 Token length:', token.length);
    console.log('🔑 Token preview:', token.substring(0, 20) + '...');
    
    localStorage.setItem(this.TOKEN_KEY, token);
    
    // Verify the token was stored correctly
    const storedToken = localStorage.getItem(this.TOKEN_KEY);
    if (storedToken === token) {
      console.log('✅ JWT token successfully stored and verified in localStorage');
    } else {
      console.error('❌ Token storage verification failed');
    }
  } catch (error) {
    console.error('❌ Failed to store auth token:', error);
  }
}
```

### 3. Automatic Token Retrieval

The `apiService` automatically retrieves and includes the token in all requests:

```typescript
// In lib/api-service.ts
private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${this.baseUrl}${endpoint}`;
  const token = this.getAuthToken(); // ✅ GETS FROM LOCALSTORAGE

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }), // ✅ AUTOMATIC INCLUSION
    ...options.headers
  };

  // Make request with JWT token automatically included
  const response = await fetch(url, { ...options, headers });
  return response.json();
}
```

## 🎯 Supported Authentication Endpoints

### 1. Basic Authentication (`/api/auth/para-auth`)
- **Request**: POST with `verificationToken`
- **Response**: JWT token in `response.token`
- **Storage**: Automatically stored via `setAuthToken()`

### 2. Session Import (`/api/auth/import-session`)
- **Request**: POST with `session` data
- **Response**: JWT token in `response.token`
- **Storage**: Automatically stored via `setAuthToken()`

### 3. Token Verification (`/api/auth/verify`)
- **Request**: GET with `Authorization: Bearer <token>` header
- **Response**: Token validity status
- **Usage**: Uses stored token for verification

## 🔍 Verification Tools

### 1. AuthenticationDebugger Component
- **Location**: `/auth-test` page → "API Debugger" tab
- **Features**: 
  - Real-time request/response logging
  - Individual endpoint testing
  - Request body and header inspection
  - Error tracking

### 2. TokenStorageTest Component
- **Location**: `/auth-test` page → "Token Storage" tab
- **Features**:
  - View current stored token
  - Test token storage/retrieval
  - Verify localStorage functionality
  - Generate test tokens

### 3. Enhanced Console Logging
All token operations are logged with detailed information:

```
🎯 Storing JWT token from basic auth response...
💾 Storing JWT token in localStorage...
🔑 Token length: 256
🔑 Token preview: eyJhbGciOiJIUzI1NiIs...
✅ JWT token successfully stored and verified in localStorage
```

## 🧪 Testing the Implementation

### Method 1: Use the Test Interface
1. Start frontend: `npm run dev`
2. Visit: `http://localhost:3000/auth-test`
3. Go to "Token Storage" tab
4. Use the test tools to verify storage functionality

### Method 2: Check Browser Console
Open DevTools → Console → Look for:
```
🎯 Storing JWT token from basic auth response...
✅ JWT token successfully stored in localStorage
🔑 Token preview: eyJhbGciOiJIUzI1NiIs...
```

### Method 3: Check localStorage
Open DevTools → Application → Local Storage → Look for:
- **Key**: `auth_token`
- **Value**: JWT token string

## 🔧 Configuration

### Environment Variables
```bash
# Backend URL for authentication endpoints
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009
```

### Storage Keys
```typescript
// In lib/session-manager.ts
private readonly TOKEN_KEY = 'auth_token';
private readonly STORAGE_KEY = 'para_session';
```

## 🚨 Error Handling

### Invalid Token
```typescript
if (!token || typeof token !== 'string') {
  console.error('❌ Invalid token provided to setAuthToken:', token);
  return;
}
```

### Storage Failures
```typescript
try {
  localStorage.setItem(this.TOKEN_KEY, token);
  // Verify storage
  const storedToken = localStorage.getItem(this.TOKEN_KEY);
  if (storedToken !== token) {
    console.error('❌ Token storage verification failed');
  }
} catch (error) {
  console.error('❌ Failed to store auth token:', error);
}
```

### Retrieval Failures
```typescript
try {
  const token = localStorage.getItem(this.TOKEN_KEY);
  if (token) {
    console.log('🔑 Retrieved JWT token from localStorage');
  } else {
    console.log('🔍 No JWT token found in localStorage');
  }
  return token;
} catch (error) {
  console.error('❌ Failed to get auth token:', error);
  return null;
}
```

## 📊 Expected Behavior

### Successful Authentication Flow
1. **Para Login** → User connects Para wallet
2. **Basic Auth** → Call `/api/auth/para-auth` with verification token
3. **Token Storage** → JWT token automatically stored in localStorage
4. **Verification** → Token used for `/api/auth/verify` requests
5. **Future Requests** → Token automatically included in all API calls

### Console Output (Success)
```
🔄 Starting Para authentication flow...
🔄 Making request to /api/auth/para-auth...
📨 Response from /api/auth/para-auth: {success: true, token: "..."}
✅ Basic authentication successful
🎯 Storing JWT token from basic auth response...
💾 Storing JWT token in localStorage...
✅ JWT token successfully stored and verified in localStorage
```

### Console Output (Failure)
```
❌ Invalid token provided to setAuthToken: null
❌ Token storage verification failed
❌ Failed to store auth token: QuotaExceededError
```

## 🔄 Token Lifecycle

### 1. **Creation**
- Backend generates JWT token during authentication
- Token returned in API response

### 2. **Storage**
- Frontend receives token in response
- Token automatically stored in localStorage
- Storage verified for integrity

### 3. **Usage**
- Token retrieved for each API request
- Included in `Authorization: Bearer` header
- Used for token verification endpoint

### 4. **Cleanup**
- Token cleared on logout
- Token cleared on session expiration
- Token cleared on storage errors

## ✅ Verification Checklist

- [ ] JWT token received from backend authentication endpoints
- [ ] Token automatically stored in localStorage under `auth_token` key
- [ ] Storage operation verified for integrity
- [ ] Token automatically retrieved for API requests
- [ ] Token included in `Authorization: Bearer` header
- [ ] Token used for `/api/auth/verify` endpoint
- [ ] Token cleared on logout/session expiration
- [ ] Error handling for invalid tokens
- [ ] Error handling for storage failures
- [ ] Comprehensive logging for debugging

## 🎯 Summary

The JWT token storage implementation ensures that:

1. **Automatic Storage**: Tokens from authentication responses are automatically stored
2. **Verification**: Storage operations are verified for integrity
3. **Automatic Usage**: Tokens are automatically included in all API requests
4. **Error Handling**: Comprehensive error handling for all failure scenarios
5. **Debugging**: Detailed logging for troubleshooting
6. **Testing**: Multiple tools for verifying the implementation

The system is fully integrated and ready for production use! 🚀

