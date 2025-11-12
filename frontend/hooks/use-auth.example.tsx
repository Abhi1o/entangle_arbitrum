/**
 * USAGE EXAMPLES FOR ENHANCED useAuth HOOK
 * 
 * This file demonstrates the various ways to use the enhanced useAuth hook
 * with comprehensive TypeScript types and JSDoc documentation.
 * 
 * Requirements: 2.2, 2.5, 7.2, 7.4, 9.1, 9.2, 9.4
 */

import { useAuth, type UseAuthReturn, type WalletInfo, type BackendUser } from './use-auth';

// ============================================================================
// EXAMPLE 1: Basic Authentication Check
// ============================================================================

function BasicAuthExample() {
  const { isLoggedIn, isAuthenticated, walletAddress } = useAuth();

  if (!isLoggedIn) {
    return <div>Please connect your wallet</div>;
  }

  if (!isAuthenticated) {
    return <div>Authenticating with backend...</div>;
  }

  return <div>Welcome! Your wallet: {walletAddress}</div>;
}

// ============================================================================
// EXAMPLE 2: Loading States
// ============================================================================

function LoadingStatesExample() {
  const { isInitializing, isInitialized, isLoggedIn } = useAuth();

  // Show loading spinner during initialization
  if (isInitializing || !isInitialized) {
    return <div>Loading authentication...</div>;
  }

  // Show login prompt after initialization
  if (!isLoggedIn) {
    return <div>Please log in</div>;
  }

  return <div>Authenticated!</div>;
}

// ============================================================================
// EXAMPLE 3: User Profile Display
// ============================================================================

function UserProfileExample() {
  const { user, twitterData, walletAddress, walletType } = useAuth();

  return (
    <div>
      <h2>User Profile</h2>
      
      {/* Wallet Information */}
      <div>
        <p>Wallet: {walletAddress}</p>
        <p>Type: {walletType}</p>
      </div>

      {/* Backend User Data */}
      {user && (
        <div>
          <p>User ID: {user.id}</p>
          <p>Email: {user.email || 'Not provided'}</p>
        </div>
      )}

      {/* Twitter Profile */}
      {twitterData && (
        <div>
          <img src={twitterData.profileImageUrl} alt="Profile" />
          <p>@{twitterData.username}</p>
          <p>{twitterData.displayName}</p>
          <p>Followers: {twitterData.followersCount}</p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// EXAMPLE 4: Authentication Actions
// ============================================================================

function AuthActionsExample() {
  const { refreshAuth, logout, getAuthToken } = useAuth();

  const handleRefresh = async () => {
    const success = await refreshAuth();
    if (success) {
      console.log('Auth refreshed successfully');
    } else {
      console.error('Failed to refresh auth');
    }
  };

  const handleLogout = () => {
    logout();
    // User will be logged out and state cleared
  };

  const handleGetToken = () => {
    const token = getAuthToken();
    if (token) {
      console.log('Current token:', token);
    } else {
      console.log('No token available');
    }
  };

  return (
    <div>
      <button onClick={handleRefresh}>Refresh Auth</button>
      <button onClick={handleLogout}>Logout</button>
      <button onClick={handleGetToken}>Get Token</button>
    </div>
  );
}

// ============================================================================
// EXAMPLE 5: Structured Data Access
// ============================================================================

function StructuredDataExample() {
  const { account, backendSession, authStatus, getUserDetails } = useAuth();

  // Access structured account information
  const wallets: WalletInfo[] = account.embedded.wallets;
  const userId: string | null = account.embedded.userId;

  // Access backend session
  if (backendSession) {
    const user: BackendUser | null = backendSession.user;
    const token: string | null = backendSession.token;
    console.log('Session:', { user, token });
  }

  // Check authentication status
  const { isAuthenticated, hasWallet, user } = authStatus;

  // Get user details
  const details = getUserDetails();
  console.log('User details:', details);

  return (
    <div>
      <p>Connected: {account.isConnected ? 'Yes' : 'No'}</p>
      <p>Wallets: {wallets.length}</p>
      <p>Authenticated: {isAuthenticated ? 'Yes' : 'No'}</p>
    </div>
  );
}

// ============================================================================
// EXAMPLE 6: API Availability Check
// ============================================================================

function ApiAvailabilityExample() {
  const { isApiAvailable, isAuthenticated } = useAuth();

  if (!isApiAvailable) {
    return (
      <div>
        <p>⚠️ Backend API is currently unavailable</p>
        <p>Operating in degraded mode with cached data</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <div>Please authenticate to access API features</div>;
  }

  return <div>✅ API is available and you are authenticated</div>;
}

// ============================================================================
// EXAMPLE 7: Type-Safe Hook Usage
// ============================================================================

function TypeSafeExample() {
  // Get full typed return value
  const auth: UseAuthReturn = useAuth();

  // All properties are fully typed
  const isLoggedIn: boolean = auth.isLoggedIn;
  const walletAddress: string | null = auth.walletAddress;
  const user: BackendUser | null = auth.user;

  // Methods are fully typed
  const refreshAuth: () => Promise<boolean> = auth.refreshAuth;
  const logout: () => void = auth.logout;
  const getAuthToken: () => string | null = auth.getAuthToken;

  return <div>All types are enforced by TypeScript</div>;
}

// ============================================================================
// EXAMPLE 8: Conditional Rendering Based on Auth State
// ============================================================================

function ConditionalRenderingExample() {
  const { 
    isInitializing, 
    isLoggedIn, 
    isAuthenticated, 
    isApiAvailable 
  } = useAuth();

  // Loading state
  if (isInitializing) {
    return <div>Initializing...</div>;
  }

  // Not logged in
  if (!isLoggedIn) {
    return <div>Please connect your wallet</div>;
  }

  // Logged in but not authenticated with backend
  if (!isAuthenticated) {
    return <div>Connecting to backend...</div>;
  }

  // API unavailable
  if (!isApiAvailable) {
    return <div>Backend unavailable - limited functionality</div>;
  }

  // Fully authenticated and ready
  return <div>Welcome! You have full access</div>;
}

// ============================================================================
// EXAMPLE 9: Protected Component
// ============================================================================

function ProtectedComponent() {
  const { isLoggedIn, isAuthenticated, user } = useAuth();

  // Redirect if not authenticated
  if (!isLoggedIn || !isAuthenticated) {
    // In real app, use Next.js router to redirect
    return <div>Access denied. Please log in.</div>;
  }

  return (
    <div>
      <h1>Protected Content</h1>
      <p>Welcome, {user?.email || 'User'}</p>
    </div>
  );
}

// ============================================================================
// EXAMPLE 10: Custom Hook Using useAuth
// ============================================================================

function useAuthenticatedUser() {
  const { isAuthenticated, user, twitterData } = useAuth();

  // Return null if not authenticated
  if (!isAuthenticated || !user) {
    return null;
  }

  // Return combined user data
  return {
    id: user.id,
    email: user.email,
    walletAddress: user.walletAddress,
    twitter: twitterData ? {
      username: twitterData.username,
      displayName: twitterData.displayName,
      profileImage: twitterData.profileImageUrl
    } : null
  };
}

function CustomHookExample() {
  const user = useAuthenticatedUser();

  if (!user) {
    return <div>Not authenticated</div>;
  }

  return (
    <div>
      <p>ID: {user.id}</p>
      <p>Email: {user.email}</p>
      {user.twitter && <p>Twitter: @{user.twitter.username}</p>}
    </div>
  );
}

// ============================================================================
// EXPORT EXAMPLES
// ============================================================================

export {
  BasicAuthExample,
  LoadingStatesExample,
  UserProfileExample,
  AuthActionsExample,
  StructuredDataExample,
  ApiAvailabilityExample,
  TypeSafeExample,
  ConditionalRenderingExample,
  ProtectedComponent,
  CustomHookExample,
  useAuthenticatedUser
};
