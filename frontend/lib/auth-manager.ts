/**
 * 🚀 PROFESSIONAL AUTHENTICATION MANAGER
 * 
 * This is the SINGLE source of truth for authentication state.
 * It performs authentication checks ONLY ONCE and caches the result.
 * 
 * CRITICAL FEATURES:
 * - Single authentication check on app initialization
 * - Cached authentication state across the entire app
 * - No redundant API calls on page navigation
 * - Professional token management with JWT validation
 * - Automatic token refresh before expiration
 */

import { apiService } from './api-service';
import SessionManager from './session-manager';

export interface AuthState {
  // Wallet state
  isWalletConnected: boolean;
  walletAddress: string | null;
  userInfo: any;
  walletType: string | null;
  
  // Backend authentication state
  isAuthenticated: boolean;
  user: any;
  token: string | null;
  
  // System state
  isInitialized: boolean;
  isApiAvailable: boolean;
  lastCheck: number;
  
  // Metadata
  twitterData: any;
}

class AuthManager {
  private static instance: AuthManager;
  private state: AuthState;
  private listeners: Set<(state: AuthState) => void> = new Set();
  private sessionManager: SessionManager;
  private isChecking = false;
  private tokenVerificationInterval: NodeJS.Timeout | null = null;
  private readonly TOKEN_CHECK_INTERVAL = 30 * 60 * 1000; // 30 minutes in milliseconds
  private paraClient: any = null; // Store Para client for token refresh
  
  private constructor() {
    this.sessionManager = SessionManager.getInstance();
    this.state = {
      isWalletConnected: false,
      walletAddress: null,
      userInfo: null,
      walletType: null,
      isAuthenticated: false,
      user: null,
      token: null,
      isInitialized: false,
      isApiAvailable: false,
      lastCheck: 0,
      twitterData: null
    };
  }
  
  public static getInstance(): AuthManager {
    if (!AuthManager.instance) {
      AuthManager.instance = new AuthManager();
    }
    return AuthManager.instance;
  }
  
  /**
   * Get current authentication state
   */
  public getState(): AuthState {
    return { ...this.state };
  }
  
  /**
   * Subscribe to authentication state changes
   */
  public subscribe(listener: (state: AuthState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  
  /**
   * Update state and notify listeners
   */
  private updateState(updates: Partial<AuthState>): void {
    this.state = { ...this.state, ...updates };
    this.listeners.forEach(listener => listener(this.state));
  }
  
  /**
   * Check if token is valid and not expired
   */
  private isTokenValid(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      
      const payload = JSON.parse(atob(parts[1]));
      const now = Math.floor(Date.now() / 1000);
      return payload.exp > now;
    } catch {
      return false;
    }
  }
  
  /**
   * SMART AUTHENTICATION CHECK - Only fetches when needed
   */
  public async initializeAuth(
    walletConnected: boolean,
    walletAddress: string | null,
    userInfo: any,
    walletType: string | null,
    paraClient: any
  ): Promise<void> {
    // Prevent multiple simultaneous checks
    if (this.isChecking) {
      return;
    }

    this.isChecking = true;
    this.updateState({ isInitialized: false });

    try {
      console.log('🚀 AuthManager: Starting SMART authentication check...');

      // Store Para client for future token refreshes
      this.paraClient = paraClient;

      // Update wallet state
      this.updateState({
        isWalletConnected: walletConnected,
        walletAddress,
        userInfo,
        walletType
      });
      
      // Check API availability (only once)
      const isApiAvailable = await apiService.isAvailable();
      this.updateState({ isApiAvailable });
      
      if (!isApiAvailable) {
        console.log('⚠️ AuthManager: API not available, skipping authentication');
        this.updateState({ isInitialized: true });
        return;
      }
      
      // Check if we have cached data first
      const cachedTwitterData = this.getCachedTwitterData();
      const existingToken = this.sessionManager.getAuthToken();
      
      if (existingToken && this.isTokenValid(existingToken)) {
        console.log('✅ AuthManager: Valid token found, checking if expired...');
        
        // Check if token is close to expiration (within 1 hour)
        const tokenPayload = JSON.parse(atob(existingToken.split('.')[1]));
        const now = Math.floor(Date.now() / 1000);
        const timeUntilExpiry = tokenPayload.exp - now;
        
        if (timeUntilExpiry > 3600) { // More than 1 hour left
          console.log('✅ AuthManager: Token still valid, using cached authentication');
          
          // Use cached data - no API calls needed
          this.updateState({
            isAuthenticated: true,
            user: this.getCachedUserData(),
            token: existingToken,
            twitterData: cachedTwitterData,
            lastCheck: Date.now()
          });
          
          console.log('✅ AuthManager: Using cached data - no API calls made');
        } else {
          console.log('⚠️ AuthManager: Token expiring soon, refreshing...');
          await this.refreshTokenOnly();
        }
      } else if (existingToken) {
        console.log('⚠️ AuthManager: Token expired, refreshing...');
        await this.refreshTokenOnly();
      } else if (walletConnected && walletAddress && paraClient) {
        console.log('🔐 AuthManager: No token found, performing first-time authentication...');
        await this.performFirstTimeAuth(paraClient, walletAddress);
      }
      
      console.log('✅ AuthManager: Smart authentication check complete');

      // Start periodic token verification if authenticated
      if (this.state.isAuthenticated) {
        this.startPeriodicTokenVerification();
      }

    } catch (error) {
      console.error('❌ AuthManager: Initialization failed:', error);
    } finally {
      this.isChecking = false;
      this.updateState({ isInitialized: true });
    }
  }
  
  /**
   * Get cached Twitter data from localStorage
   */
  private getCachedTwitterData(): any {
    try {
      if (typeof window !== 'undefined') {
        const cached = localStorage.getItem('para_user_metadata');
        if (cached) {
          const data = JSON.parse(cached);
          return data.twitterData || null;
        }
      }
    } catch (error) {
      console.log('⚠️ AuthManager: Failed to get cached Twitter data:', error);
    }
    return null;
  }
  
  /**
   * Get cached user data from localStorage
   */
  private getCachedUserData(): any {
    try {
      if (typeof window !== 'undefined') {
        const cached = localStorage.getItem('para_user_metadata');
        if (cached) {
          const data = JSON.parse(cached);
          return data.user || null;
        }
      }
    } catch (error) {
      console.log('⚠️ AuthManager: Failed to get cached user data:', error);
    }
    return null;
  }
  
  /**
   * Refresh token only (no Twitter data fetching)
   */
  private async refreshTokenOnly(): Promise<void> {
    try {
      console.log('🔄 AuthManager: Refreshing token only...');

      // Try to validate existing token first
      const authStatus = await apiService.getAuthStatus();

      if (authStatus.isAuthenticated) {
        this.updateState({
          isAuthenticated: true,
          user: authStatus.user,
          lastCheck: Date.now()
        });
        console.log('✅ AuthManager: Token refreshed successfully');
      } else {
        console.log('⚠️ AuthManager: Token refresh failed, need full authentication');
      }
    } catch (error) {
      console.error('❌ AuthManager: Token refresh failed:', error);
    }
  }

  /**
   * Periodic token verification - checks token every 30 minutes
   * Calls /api/auth/verify endpoint and refreshes if needed
   */
  private async verifyTokenPeriodically(): Promise<void> {
    try {
      console.log('🔍 AuthManager: Running periodic token verification...');

      // Check if we have a token
      const existingToken = this.sessionManager.getAuthToken();
      if (!existingToken) {
        console.log('⚠️ AuthManager: No token found during periodic check');
        this.stopPeriodicTokenVerification();
        return;
      }

      // Call /api/auth/verify endpoint
      const verifyResponse = await apiService.verifyToken();

      if (verifyResponse.success) {
        // Token is still valid
        console.log('✅ AuthManager: Token verified successfully during periodic check');
        this.updateState({
          isAuthenticated: true,
          user: verifyResponse.user,
          lastCheck: Date.now()
        });
      } else {
        // Token is invalid or expired, need to refresh
        console.log('⚠️ AuthManager: Token invalid during periodic check, refreshing...');
        await this.refreshTokenWithParaAuth();
      }
    } catch (error) {
      console.error('❌ AuthManager: Periodic token verification failed:', error);
      // Try to refresh token on error
      await this.refreshTokenWithParaAuth();
    }
  }

  /**
   * Refresh token by calling /api/auth/para-auth with Para client
   */
  private async refreshTokenWithParaAuth(): Promise<void> {
    try {
      console.log('🔄 AuthManager: Refreshing token with Para auth...');

      if (!this.state.isWalletConnected || !this.state.walletAddress) {
        console.log('⚠️ AuthManager: Cannot refresh - wallet not connected');
        return;
      }

      if (!this.paraClient) {
        console.log('⚠️ AuthManager: Para client not available for token refresh');
        console.log('💡 AuthManager: User will need to re-authenticate manually');

        // Clear authentication state
        this.updateState({
          isAuthenticated: false,
          user: null,
          token: null
        });

        // Stop periodic verification since we lost auth
        this.stopPeriodicTokenVerification();
        return;
      }

      // Call /api/auth/para-auth to get new bearer token
      // The authenticateWithPara method will get the verification token internally
      console.log('📡 AuthManager: Calling /api/auth/para-auth to refresh token...');
      const result = await this.sessionManager.authenticateWithPara(this.paraClient, this.state.walletAddress);

      if (result?.success && result.token) {
        console.log('✅ AuthManager: Token refresh successful!');

        // Update state with new token
        this.updateState({
          isAuthenticated: true,
          user: result.user,
          token: result.token,
          lastCheck: Date.now()
        });

        // Continue periodic verification
        console.log('🕐 AuthManager: Continuing periodic token verification');
      } else {
        console.log('❌ AuthManager: Token refresh failed, clearing authentication');

        // Clear authentication state
        this.updateState({
          isAuthenticated: false,
          user: null,
          token: null
        });

        // Stop periodic verification since we lost auth
        this.stopPeriodicTokenVerification();
      }
    } catch (error) {
      console.error('❌ AuthManager: Failed to refresh token with Para auth:', error);

      // Clear authentication state on error
      this.updateState({
        isAuthenticated: false,
        user: null,
        token: null
      });

      // Stop periodic verification since we lost auth
      this.stopPeriodicTokenVerification();
    }
  }

  /**
   * Start periodic token verification (every 30 minutes)
   */
  private startPeriodicTokenVerification(): void {
    // Clear any existing interval
    this.stopPeriodicTokenVerification();

    console.log('🕐 AuthManager: Starting periodic token verification (every 30 minutes)');

    // Set up interval for periodic checks
    this.tokenVerificationInterval = setInterval(() => {
      this.verifyTokenPeriodically();
    }, this.TOKEN_CHECK_INTERVAL);

    // Also run immediately to verify current token
    this.verifyTokenPeriodically();
  }

  /**
   * Stop periodic token verification
   */
  private stopPeriodicTokenVerification(): void {
    if (this.tokenVerificationInterval) {
      console.log('🛑 AuthManager: Stopping periodic token verification');
      clearInterval(this.tokenVerificationInterval);
      this.tokenVerificationInterval = null;
    }
  }
  
  /**
   * Perform first-time authentication (fetch everything)
   */
  private async performFirstTimeAuth(paraClient: any, walletAddress: string): Promise<void> {
    try {
      console.log('🔐 AuthManager: Performing first-time authentication...');
      
      const result = await this.sessionManager.authenticateWithPara(paraClient, walletAddress);
      
      if (result?.success && result.token) {
        this.updateState({
          isAuthenticated: true,
          user: result.user,
          token: result.token,
          lastCheck: Date.now()
        });
        console.log('✅ AuthManager: First-time authentication successful');
        
        // Fetch user metadata (Twitter data) only on first login
        await this.fetchUserMetadata(paraClient);
      }
    } catch (error) {
      console.error('❌ AuthManager: First-time authentication failed:', error);
    }
  }
  
  /**
   * Fetch user metadata (Twitter data) - only called once after successful authentication
   */
  private async fetchUserMetadata(paraClient: any): Promise<void> {
    try {
      console.log('🐦 AuthManager: Fetching user metadata...');
      
      const linkedAccountsData = await paraClient.getLinkedAccounts({ withMetadata: true });
      
      if (linkedAccountsData) {
        // Extract Twitter username
        let twitterUsername: string | null = null;
        
        try {
          const linkedData = linkedAccountsData as any;
          
          if (linkedData && typeof linkedData === 'object') {
            // Structure 1: Direct linked array
            if (linkedData.linked && Array.isArray(linkedData.linked)) {
              const twitterAccount = linkedData.linked.find((acc: any) => 
                acc.type === 'TWITTER' || acc.provider === 'TWITTER'
              );
              if (twitterAccount) {
                twitterUsername = twitterAccount.username || twitterAccount.displayName || twitterAccount.name;
              }
            }
            
            // Structure 2: Nested accounts
            if (!twitterUsername && linkedData.accounts && Array.isArray(linkedData.accounts)) {
              const twitterAccount = linkedData.accounts.find((acc: any) => 
                acc.type === 'TWITTER' || acc.provider === 'TWITTER'
              );
              if (twitterAccount) {
                twitterUsername = twitterAccount.username || twitterAccount.displayName || twitterAccount.name;
              }
            }
            
            // Structure 3: Direct properties
            if (!twitterUsername && linkedData.twitter) {
              twitterUsername = linkedData.twitter.username || linkedData.twitter.displayName;
            }
          }
        } catch (error) {
          console.error('Error extracting Twitter username:', error);
        }
        
        // Fetch Twitter user data if username found
        let twitterData: any = null;
        if (twitterUsername) {
          try {
            const cleanUsername = twitterUsername.replace('@', '');
            const response = await fetch(`https://entangle-twitter.vercel.app/api/twitter/user/${cleanUsername}`);
            
            if (response.ok) {
              const apiResponse = await response.json();
              
              if (apiResponse.success && apiResponse.user) {
                const twitterApiData = apiResponse.user;
                const profileImageUrl = twitterApiData.profileImageUrl?.replace('_normal', '_400x400') || twitterApiData.profileImageUrl;
                
                twitterData = {
                  username: cleanUsername,
                  displayName: twitterApiData.name,
                  profileImageUrl: profileImageUrl,
                  followersCount: twitterApiData.followersCount,
                  followingCount: twitterApiData.followingCount,
                  tweetCount: twitterApiData.tweetCount,
                  bio: twitterApiData.bio,
                  verified: twitterApiData.verified,
                  twitterId: twitterApiData.id,
                  source: twitterApiData.source,
                  timestamp: apiResponse.timestamp,
                  rawJson: apiResponse
                };
              }
            }
          } catch (error) {
            console.error('Error fetching Twitter data:', error);
          }
        }
        
        // Store metadata
        const userData = {
          linkedAccounts: [{
            type: 'linked_accounts',
            metadata: linkedAccountsData,
            timestamp: Date.now()
          }],
          twitterData,
          lastUpdated: Date.now(),
          userId: this.state.userInfo
        };
        
        if (typeof window !== 'undefined') {
          localStorage.setItem('para_user_metadata', JSON.stringify(userData));
          
          window.dispatchEvent(new CustomEvent('para_user_metadata_updated', {
            detail: { success: true, data: userData }
          }));
        }
        
        this.updateState({ twitterData });
        console.log('✅ AuthManager: User metadata fetched and stored');
      }
    } catch (error) {
      console.error('❌ AuthManager: Failed to fetch user metadata:', error);
    }
  }
  
  /**
   * SMART REFRESH - Only refreshes when token is actually expired
   */
  public async refreshAuth(): Promise<boolean> {
    if (!this.state.isWalletConnected || !this.state.walletAddress) {
      return false;
    }
    
    try {
      // Check if token needs refresh
      if (this.state.token && this.isTokenValid(this.state.token)) {
        console.log('✅ AuthManager: Token is still valid, no refresh needed');
        return true;
      }
      
      console.log('🔄 AuthManager: Token expired, refreshing...');
      
      // Only refresh token, don't fetch Twitter data again
      await this.refreshTokenOnly();
      
      return this.state.isAuthenticated;
      
    } catch (error) {
      console.error('❌ AuthManager: Token refresh failed:', error);
      return false;
    }
  }
  
  /**
   * Logout and clear all authentication data
   */
  public logout(): void {
    console.log('🚪 AuthManager: Logging out...');

    // Stop periodic token verification
    this.stopPeriodicTokenVerification();

    this.sessionManager.clearStoredSession();

    this.updateState({
      isWalletConnected: false,
      walletAddress: null,
      userInfo: null,
      walletType: null,
      isAuthenticated: false,
      user: null,
      token: null,
      twitterData: null,
      lastCheck: 0
    });

    console.log('✅ AuthManager: Logout complete');
  }
  
  /**
   * Get authentication token
   */
  public getAuthToken(): string | null {
    return this.sessionManager.getAuthToken();
  }
  
  /**
   * Check if user is fully authenticated (wallet + backend)
   */
  public isFullyAuthenticated(): boolean {
    return this.state.isWalletConnected && this.state.isAuthenticated;
  }
  
  /**
   * Check if authentication is ready (initialized)
   */
  public isReady(): boolean {
    return this.state.isInitialized;
  }
}

// Export singleton instance
export const authManager = AuthManager.getInstance();
