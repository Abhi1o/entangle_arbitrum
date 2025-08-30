# Para Session Management Integration

This document describes the session management integration with Para wallet for the Entangle application.

## Overview

The session management system allows users to:
- Export their Para session data to the backend
- Validate sessions with the backend
- Issue JWT tokens for authenticated operations
- Keep sessions alive automatically
- Store session data locally for persistence

## Components

### 1. SessionManager Service (`lib/session-manager.ts`)

A singleton service that handles all session-related operations:

- **exportAndSendSession()**: Exports session from Para client and sends to backend
- **getVerificationTokenAndValidate()**: Validates session with backend using verification tokens
- **validateAndSyncSession()**: Validates existing session and syncs if needed
- **issueJwtToken()**: Issues JWT tokens from Para client
- **keepSessionAlive()**: Keeps session active
- **storeSessionLocally()**: Stores session data in localStorage
- **getStoredSession()**: Retrieves stored session data
- **clearStoredSession()**: Clears stored session data

### 2. Enhanced Auth Hook (`hooks/use-auth.ts`)

Extended with session management functionality:

- **backendSession**: Current backend session state
- **isSessionSyncing**: Loading state for session operations
- **exportAndSyncSession()**: Export and sync session
- **validateSession()**: Validate session with backend
- **validateAndSyncSession()**: Validate and sync if needed
- **issueJwtToken()**: Issue JWT token
- **keepSessionAlive()**: Keep session alive
- **clearSession()**: Clear session data
- **getStoredSession()**: Get stored session

### 3. SessionManager Component (`components/auth/SessionManager.tsx`)

UI component for session management:

- Shows session status (Connected/Disconnected/Pending)
- Provides buttons for session operations
- Displays session details when `showDetails` is true
- Handles loading states and error messages

### 4. Enhanced UserAccountMenu (`components/auth/UserAccountMenu.tsx`)

Updated with session management features:

- Session status indicator
- Session sync button
- Session validation button
- JWT token issuance button
- Backend session details display

## Backend Integration

### API Endpoints

The backend provides two main endpoints for session management:

#### 1. Session Import (`POST /api/auth/import-session`)

Imports session data from the client:

```javascript
// Request body
{
  "session": "serialized_session_data"
}

// Response
{
  "success": true,
  "token": "jwt_token",
  "user": {
    "id": "user_id",
    "walletAddress": "wallet_address",
    "paraUserId": "para_user_id",
    "role": "user"
  }
}
```

#### 2. Session Verification (`POST /api/auth/verify-session`)

Verifies session using Para verification tokens:

```javascript
// Request body
{
  "verificationToken": "para_verification_token"
}

// Response
{
  "success": true,
  "token": "jwt_token",
  "user": {
    "id": "user_id",
    "authType": "email",
    "identifier": "user_identifier",
    "role": "user"
  }
}
```

## Usage

### Basic Session Management

```typescript
import { useAuth } from '@/hooks/use-auth';

const MyComponent = () => {
  const { 
    isLoggedIn, 
    backendSession, 
    exportAndSyncSession, 
    validateSession 
  } = useAuth();

  const handleSync = async () => {
    if (isLoggedIn) {
      const result = await exportAndSyncSession();
      if (result?.success) {
        console.log('Session synced successfully');
      }
    }
  };

  return (
    <div>
      <p>Backend Session: {backendSession ? 'Connected' : 'Disconnected'}</p>
      <button onClick={handleSync}>Sync Session</button>
    </div>
  );
};
```

### Using the SessionManager Component

```typescript
import { SessionManager } from '@/components/auth';

const Dashboard = () => {
  return (
    <div>
      <h1>Dashboard</h1>
      <SessionManager showDetails={true} />
    </div>
  );
};
```

## Environment Configuration

Add the following environment variables:

```env
# Para Configuration
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key_here

# Backend Configuration
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
```

## Automatic Features

### Auto-Sync on Login

When a user logs in, the session is automatically:
1. Validated with the backend
2. Synced if needed
3. Stored locally for persistence

### Session Keep-Alive

Sessions are automatically kept alive every 5 minutes to prevent expiration.

### Session Cleanup on Logout

When a user logs out:
1. Session data is cleared from localStorage
2. Backend session is invalidated
3. All cached data is cleared

## Security Considerations

1. **Session Exclusions**: Sessions are exported with `excludeSigners: true` by default for security
2. **HTTPS Only**: All backend communication should use HTTPS in production
3. **Token Expiration**: JWT tokens expire after 24 hours
4. **Session Validation**: Sessions are validated before each operation
5. **Local Storage**: Session data is stored locally with expiration checks

## Error Handling

The system includes comprehensive error handling:

- Network errors during session sync
- Invalid session data
- Backend authentication failures
- Session expiration
- Para client unavailability

All errors are logged to console and displayed to users via toast notifications.

## Testing

To test the session management:

1. Log in with Para wallet
2. Check that session syncs automatically
3. Use the SessionManager component to manually sync/validate
4. Test JWT token issuance
5. Verify session persistence across page reloads
6. Test logout and session cleanup

## Troubleshooting

### Common Issues

1. **Session not syncing**: Check backend URL and Para API key
2. **Validation failures**: Ensure Para client is properly initialized
3. **JWT issuance errors**: Verify Para client permissions
4. **Session expiration**: Check session duration settings in Para dashboard

### Debug Information

Enable debug logging by checking the browser console for:
- Session export/import logs
- Backend communication logs
- Error details and stack traces
- Session state changes
