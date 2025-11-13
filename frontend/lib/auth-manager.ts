/**
 * 🚀 ENHANCED AUTHENTICATION MANAGER
 * 
 * Streamlined authentication flow with improved initialization, error handling,
 * and integration with MetadataService for user data management.
 * 
 * FEATURES:
 * - Single entry point initialization with atomic state updates
 * - Integrated MetadataService for Twitter profile fetching
 * - Optimized periodic token verification (every 5 minutes)
 * - Specific error types for better error handling
 * - Development-only state transition logging
 * - Eliminated race conditions and redundant checks
 * 
 * Requirements: 1.1, 1.2, 1.3, 1.5, 2.1, 2.3, 2.4, 3.3, 3.4, 6.1, 6.2, 7.2, 9.3
 */

import { apiService } from './api-service';
import SessionManager from './session-manager';
import { metadataService, TwitterUserData } from './metadata-service';
import { errorLogger, performanceMonitor, logWarning, logInfo } from './error-logger';
import { tokenRotationManager, tokenStorageAuditor } from './security-utils';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface AuthState {
  // Wallet connection state
  isWalletConnected: boolean;
  walletAddress: string | null;
  userInfo: any;
  walletType: string | null; // Flexible to support various wallet types (EMBEDDED, EXTERNAL, EVM, SOLANA, etc.)
  
  // Backend authentication state
  isAuthenticated: boolean;
  user: any;
  token: string | null;
  
  // Initialization state
  isInitialized: boolean;
  isInitializing: boolean;
  
  // Service availability
  isApiAvailable: boolean;
  lastCheck: number;
  
  // User metadata
  twitterData: TwitterUserData | null;
}

/**
 * Authentication error types for better error handling
 * Requirement: 6.1, 6.2
 */
export class AuthError extends Error {
  constructor(
    message: string,
    public code: string,
    public recoverable: boolean = true
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class ParaError extends AuthError {
  constructor(message: string, public originalError?: any) {
    super(message, 'PARA_ERROR', true);
  }
}

export class BackendError extends AuthError {
  constructor(message: string, public statusCode?: number) {
    super(message, 'BACKEND_ERROR', true);
  }
}

export class TokenError extends AuthError {
  constructor(message: string) {
    super(message, 'TOKEN_ERROR', true);
  }
}

// ============================================================================
// AUTHENTICATION MANAGER CLASS
// ============================================================================

class AuthManager {
  private static instance: AuthManager;
  private state: AuthState;
  private listeners: Set<(state: AuthState) => void> = new Set();
  private sessionManager: SessionManager;
  private initializationLock = false; // Prevents race conditions
  private tokenVerificationInterval: NodeJS.Timeout | null = null;
  private readonly TOKEN_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes
  private paraClient: any = null;
  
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
      isInitializing: false,
      isApiAvailable: false,
      lastCheck: 0,
      twitterData: null
    };
    
    // Initialize token rotation callback (Requirement 8.2)
    this.initializeTokenRotation();
    
    // Run security audit in development (Requirement 8.1)
    if (process.env.NODE_ENV === 'development') {
      this.runSecurityAudit();
    }
  }
  
  /**
   * Initialize token rotation strategy
   * Requirement: 8.2
   */
  private initializeTokenRotation(): void {
    tokenRotationManager.setRotationCallback(async () => {
      try {
        // Use Para client to get new verification token
        if (!this.paraClient || !this.state.walletAddress) {
          return null;
        }
        
        const result = await this.sessionManager.authenticateWithPara(
          this.paraClient,
          this.state.walletAddress
        );
        
        return result?.token || null;
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.error('❌ Token rotation failed:', error);
        }
        return null;
      }
    });
  }
  
  /**
   * Run security audit on token storage
   * Requirement: 8.1
   */
  private runSecurityAudit(): void {
    try {
      const auditResult = tokenStorageAuditor.auditTokenStorage();
      
      if (!auditResult.passed) {
        console.group('🔒 Security Audit Results');
        console.warn('Security issues detected:');
        auditResult.issues.forEach(issue => {
          console.warn(`[${issue.severity.toUpperCase()}] ${issue.message}`);
          console.log(`  → ${issue.recommendation}`);
        });
        console.groupEnd();
      } else {
        console.log('✅ Security audit passed');
      }
    } catch (error) {
      console.error('❌ Security audit failed:', error);
    }
  }
  
  // ============================================================================
  // SINGLETON PATTERN
  // ============================================================================
  
  public static getInstance(): AuthManager {
    if (!AuthManager.instance) {
      AuthManager.instance = new AuthManager();
    }
    return AuthManager.instance;
  }
  
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================
  
  public getState(): AuthState {
    return { ...this.state };
  }
  
  public subscribe(listener: (state: AuthState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  
  /**
   * Atomic state update with notification
   * Requirement: 2.4
   */
  private updateState(updates: Partial<AuthState>): void {
    const previousState = { ...this.state };
    this.state = Object.assign({}, this.state, updates);
    
    // Development-only state transition logging
    // Requirement: 9.3
    if (process.env.NODE_ENV === 'development') {
      this.logStateTransition(previousState, this.state, updates);
    }
    
    // Notify all subscribers within 100ms (synchronous)
    // Requirement: 2.3
    this.listeners.forEach(listener => listener(this.state));
  }
  
  /**
   * Log state transitions in development mode
   * Requirement: 9.3
   */
  private logStateTransition(
    previousState: AuthState,
    newState: AuthState,
    updates: Partial<AuthState>
  ): void {
    const changedKeys = Object.keys(updates);
    if (changedKeys.length === 0) return;
    
    console.group('🔄 AuthManager State Transition');
    console.log('Changed fields:', changedKeys.join(', '));
    
    changedKeys.forEach(key => {
      const typedKey = key as keyof AuthState;
      const oldValue = previousState[typedKey];
      const newValue = newState[typedKey];
      
      if (oldValue !== newValue) {
        console.log(`  ${key}:`, oldValue, '→', newValue);
      }
    });
    
    console.groupEnd();
  }
  
  // ============================================================================
  // TOKEN VALIDATION
  // ============================================================================
  
  /**
   * Simplified token validation logic
   * Requirement: 3.3, 8.2
   */
  private isTokenValid(token: string): boolean {
    if (!token || typeof token !== 'string') {
      return false;
    }
    
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new TokenError('Invalid token format');
      }
      
      const payload = JSON.parse(atob(parts[1]));
      
      if (!payload.exp) {
        throw new TokenError('Token missing expiration');
      }
      
      const now = Math.floor(Date.now() / 1000);
      const isValid = payload.exp > now;
      
      if (!isValid && process.env.NODE_ENV === 'development') {
        console.log('⚠️ Token expired:', new Date(payload.exp * 1000).toISOString());
      }
      
      return isValid;
    } catch (error) {
      if (process.env.NODE_ENV === 'development' && error instanceof AuthError) {
        console.error('❌ Token validation error:', error.message);
      }
      return false;
    }
  }
  
  // ============================================================================
  // AUTHENTICATION INITIALIZATION (SINGLE ENTRY POINT)
  // ============================================================================
  
  /**
   * Single entry point for authentication initialization
   * Eliminates race conditions and redundant checks
   * Requirements: 1.1, 1.2, 1.3, 2.1, 2.4, 6.1, 6.2
   */
  public async initializeAuth(
    walletConnected: boolean,
    walletAddress: string | null,
    userInfo: any,
    walletType: string | null,
    paraClient: any
  ): Promise<void> {
    // Prevent race conditions with initialization lock
    // Requirement: 2.4
    if (this.initializationLock) {
      logWarning('Initialization already in progress, skipping', 'AuthManager', {
        operation: 'initializeAuth',
        walletAddress: walletAddress || undefined,
      });
      return;
    }

    this.initializationLock = true;
    this.updateState({ isInitializing: true, isInitialized: false });

    // Start performance monitoring
    const endTimer = performanceMonitor.startTimer('auth-initialization');

    try {
      logInfo('Starting authentication initialization', 'AuthManager', {
        operation: 'initializeAuth',
        walletConnected,
        walletAddress: walletAddress || undefined,
      });
      
      // Store Para client reference
      this.paraClient = paraClient;
      
      // Update wallet connection state atomically
      // Requirement: 2.4
      this.updateState({
        isWalletConnected: walletConnected,
        walletAddress,
        userInfo,
        walletType
      });
      
      // Check API availability
      // Requirement: 3.4
      const isApiAvailable = await this.checkApiAvailability();
      this.updateState({ isApiAvailable });
      
      if (!isApiAvailable) {
        if (process.env.NODE_ENV === 'development') {
          console.log('⚠️ AuthManager: Backend API not available, operating in degraded mode');
        }
        return;
      }
      
      // Attempt to restore existing session
      // Requirement: 1.2
      const sessionRestored = await this.restoreExistingSession();
      
      if (!sessionRestored && walletConnected && walletAddress && paraClient) {
        // No valid session, perform first-time authentication
        // Requirement: 1.1
        await this.performFirstTimeAuth(paraClient, walletAddress);
      }
      
      // Load cached Twitter data immediately for faster UI
      // Requirement: 7.2
      const cachedTwitterData = metadataService.getCachedTwitterData();
      if (cachedTwitterData) {
        this.updateState({ twitterData: cachedTwitterData });
      }
      
      // Start periodic token verification if authenticated
      // Requirement: 1.5, 3.3
      if (this.state.isAuthenticated) {
        this.startPeriodicTokenVerification();
        
        // Refresh Twitter metadata in background if cache is stale
        // Requirement: 4.4
        if (!metadataService.isTwitterCacheValid() && paraClient) {
          this.refreshTwitterMetadata(paraClient);
        }
      }
      
      logInfo('Authentication initialization complete', 'AuthManager', {
        operation: 'initializeAuth',
        isAuthenticated: this.state.isAuthenticated,
      });
      
      // Mark performance timer as successful
      endTimer(true, { isAuthenticated: this.state.isAuthenticated });
      
    } catch (error) {
      // Improved error handling with specific error types
      // Requirement: 6.1, 6.2
      errorLogger.logError(
        error instanceof Error ? error : new Error(String(error)),
        'AuthManager',
        {
          operation: 'initializeAuth',
          walletAddress: walletAddress || undefined,
          walletConnected,
        }
      );
      
      this.handleInitializationError(error);
      
      // Mark performance timer as failed
      endTimer(false, { error: error instanceof Error ? error.message : String(error) });
    } finally {
      this.initializationLock = false;
      this.updateState({ isInitialized: true, isInitializing: false });
    }
  }
  
  /**
   * Check API availability with error handling
   * Requirement: 3.4
   */
  private async checkApiAvailability(): Promise<boolean> {
    try {
      return await apiService.isAvailable();
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ AuthManager: API availability check failed:', error);
      }
      return false;
    }
  }
  
  /**
   * Restore existing session from cache
   * Requirement: 1.2, 3.3
   */
  private async restoreExistingSession(): Promise<boolean> {
    try {
      const existingToken = this.sessionManager.getAuthToken();
      
      if (!existingToken) {
        if (process.env.NODE_ENV === 'development') {
          console.log('⚠️ AuthManager: No existing token found');
        }
        return false;
      }
      
      // Simplified token validation
      // Requirement: 3.3
      if (!this.isTokenValid(existingToken)) {
        if (process.env.NODE_ENV === 'development') {
          console.log('⚠️ AuthManager: Existing token is invalid or expired');
        }
        this.sessionManager.clearAuthToken();
        return false;
      }
      
      // Verify token with backend
      const authStatus = await apiService.getAuthStatus();
      
      if (authStatus.isAuthenticated) {
        this.updateState({
          isAuthenticated: true,
          user: authStatus.user,
          token: existingToken,
          lastCheck: Date.now()
        });
        
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ AuthManager: Session restored from cache');
        }
        
        return true;
      }
      
      // Token invalid on backend, clear it
      this.sessionManager.clearAuthToken();
      return false;
      
    } catch (error) {
      if (error instanceof BackendError) {
        if (process.env.NODE_ENV === 'development') {
          console.error('❌ AuthManager: Backend error during session restore:', error.message);
        }
      }
      return false;
    }
  }
  
  /**
   * Handle initialization errors with specific error types
   * Requirement: 6.1, 6.2
   */
  private handleInitializationError(error: any): void {
    if (error instanceof ParaError) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ AuthManager: Para SDK error:', error.message);
      }
    } else if (error instanceof BackendError) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ AuthManager: Backend error:', error.message, `(Status: ${error.statusCode})`);
      }
    } else if (error instanceof TokenError) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ AuthManager: Token error:', error.message);
      }
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ AuthManager: Initialization failed:', error);
      }
    }
  }
  
  // ============================================================================
  // FIRST-TIME AUTHENTICATION
  // ============================================================================
  
  /**
   * Perform first-time authentication with Para
   * Requirement: 1.1, 3.1, 6.1
   * 
   * Enhanced with graceful fallback mode - allows app to continue
   * even if backend authentication fails
   */
  private async performFirstTimeAuth(paraClient: any, walletAddress: string): Promise<void> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔐 AuthManager: Performing first-time authentication...');
      }
      
      const result = await this.sessionManager.authenticateWithPara(paraClient, walletAddress);
      
      if (!result?.success || !result.token) {
        // GRACEFUL FALLBACK: Continue without backend auth
        if (process.env.NODE_ENV === 'development') {
          console.warn('⚠️ AuthManager: Backend authentication failed, continuing in wallet-only mode');
        }
        
        // Update state to show wallet is connected but backend auth failed
        this.updateState({
          isAuthenticated: false, // Backend not authenticated
          user: null,
          token: null,
          lastCheck: Date.now()
        });
        
        // Still try to fetch Twitter metadata
        try {
          await this.fetchTwitterMetadata(paraClient);
        } catch (metadataError) {
          // Ignore metadata errors in fallback mode
          if (process.env.NODE_ENV === 'development') {
            console.warn('⚠️ AuthManager: Twitter metadata fetch failed in fallback mode');
          }
        }
        
        // Don't throw error - allow app to continue
        return;
      }
      
      // Update state atomically
      // Requirement: 2.4
      this.updateState({
        isAuthenticated: true,
        user: result.user,
        token: result.token,
        lastCheck: Date.now()
      });
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ AuthManager: First-time authentication successful');
      }
      
      // Fetch Twitter metadata using MetadataService
      // Requirement: 4.1, 4.2
      await this.fetchTwitterMetadata(paraClient);
      
    } catch (error) {
      // GRACEFUL FALLBACK: Log error but don't crash the app
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ AuthManager: Authentication error, continuing in wallet-only mode:', error);
      }
      
      // Update state to reflect wallet-only mode
      this.updateState({
        isAuthenticated: false,
        user: null,
        token: null,
        lastCheck: Date.now()
      });
      
      // Don't throw - allow app to continue with wallet functionality
    }
  }
  
  // ============================================================================
  // TWITTER METADATA INTEGRATION
  // ============================================================================
  
  /**
   * Fetch Twitter metadata using MetadataService
   * Integrated MetadataService for better separation of concerns
   * Requirements: 4.1, 4.2, 4.3, 7.1
   */
  private async fetchTwitterMetadata(paraClient: any): Promise<void> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('🐦 AuthManager: Fetching Twitter metadata...');
      }
      
      // Use MetadataService for Twitter data fetching
      // Requirement: 4.1, 4.2
      const twitterData = await metadataService.fetchTwitterMetadata(paraClient);
      
      if (twitterData) {
        this.updateState({ twitterData });
        
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ AuthManager: Twitter metadata fetched successfully');
        }
      } else {
        if (process.env.NODE_ENV === 'development') {
          console.log('⚠️ AuthManager: No Twitter data available');
        }
      }
    } catch (error) {
      // Non-blocking error - Twitter data is optional
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ AuthManager: Failed to fetch Twitter metadata:', error);
      }
    }
  }
  
  /**
   * Refresh Twitter metadata in background
   * Requirement: 4.4, 7.2
   */
  private async refreshTwitterMetadata(paraClient: any): Promise<void> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 AuthManager: Refreshing Twitter metadata in background...');
      }
      
      const twitterData = await metadataService.fetchTwitterMetadata(paraClient);
      
      if (twitterData) {
        this.updateState({ twitterData });
      }
    } catch (error) {
      // Silent failure for background refresh
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ AuthManager: Background Twitter refresh failed:', error);
      }
    }
  }
  
  // ============================================================================
  // PERIODIC TOKEN VERIFICATION (OPTIMIZED)
  // ============================================================================
  
  /**
   * Start optimized periodic token verification
   * Requirement: 1.5, 3.3, 7.2
   */
  private startPeriodicTokenVerification(): void {
    // Stop any existing interval to prevent duplicates
    this.stopPeriodicTokenVerification();
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🕐 AuthManager: Starting periodic token verification (every 5 minutes)');
    }
    
    this.tokenVerificationInterval = setInterval(() => {
      this.verifyTokenPeriodically();
    }, this.TOKEN_CHECK_INTERVAL);
  }
  
  /**
   * Stop periodic token verification
   * Requirement: 1.5
   */
  private stopPeriodicTokenVerification(): void {
    if (this.tokenVerificationInterval) {
      clearInterval(this.tokenVerificationInterval);
      this.tokenVerificationInterval = null;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🛑 AuthManager: Stopped periodic token verification');
      }
    }
  }
  
  /**
   * Optimized periodic token verification with rotation
   * Reduces redundant checks and improves error handling
   * Requirements: 1.5, 3.3, 6.1, 7.2, 8.2
   */
  private async verifyTokenPeriodically(): Promise<void> {
    try {
      // Quick check: if no token, stop verification
      const existingToken = this.sessionManager.getAuthToken();
      if (!existingToken) {
        this.stopPeriodicTokenVerification();
        return;
      }
      
      // Check if token needs rotation (Requirement 8.2)
      if (tokenRotationManager.needsRotation(existingToken)) {
        if (process.env.NODE_ENV === 'development') {
          console.log('🔄 AuthManager: Token due for rotation...');
        }
        const newToken = await tokenRotationManager.rotateToken(existingToken);
        if (newToken) {
          this.sessionManager.setAuthToken(newToken);
          this.updateState({ token: newToken, lastCheck: Date.now() });
          return;
        }
      }
      
      // Optimized: Check token validity locally first before API call
      // Requirement: 7.2
      if (!this.isTokenValid(existingToken)) {
        if (process.env.NODE_ENV === 'development') {
          console.log('🔄 AuthManager: Token expired locally, refreshing...');
        }
        await this.refreshTokenWithParaAuth();
        return;
      }
      
      // Verify with backend only if local validation passes
      // Requirement: 3.3
      const verifyResponse = await apiService.verifyToken();

      if (verifyResponse.success) {
        // Update state only if user data changed
        // Requirement: 7.2
        if (JSON.stringify(this.state.user) !== JSON.stringify(verifyResponse.user)) {
          this.updateState({
            isAuthenticated: true,
            user: verifyResponse.user,
            lastCheck: Date.now()
          });
        } else {
          // Just update lastCheck without triggering full state update
          this.state.lastCheck = Date.now();
        }
      } else {
        if (process.env.NODE_ENV === 'development') {
          console.log('🔄 AuthManager: Backend token verification failed, refreshing...');
        }
        await this.refreshTokenWithParaAuth();
      }
    } catch (error: any) {
      // Improved error handling with specific error types
      // Requirement: 6.1, 6.2
      if (error?.message?.includes('403') || error?.message?.includes('Forbidden')) {
        if (process.env.NODE_ENV === 'development') {
          console.log('🔄 AuthManager: Token forbidden, refreshing...');
        }
        await this.refreshTokenWithParaAuth();
      } else if (process.env.NODE_ENV === 'development') {
        console.error('❌ AuthManager: Periodic verification error:', error);
      }
    }
  }
  
  /**
   * Refresh token with Para authentication
   * Requirement: 3.3, 6.1
   */
  private async refreshTokenWithParaAuth(): Promise<void> {
    try {
      // Validate prerequisites
      if (!this.state.isWalletConnected || !this.state.walletAddress || !this.paraClient) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('⚠️ AuthManager: Cannot refresh token - missing wallet or Para client');
        }
        return;
      }

      const result = await this.sessionManager.authenticateWithPara(
        this.paraClient,
        this.state.walletAddress
      );

      if (!result?.success || !result.token) {
        throw new BackendError('Token refresh failed: No token received');
      }

      // Update state atomically
      // Requirement: 2.4
      this.updateState({
        isAuthenticated: true,
        user: result.user,
        token: result.token,
        lastCheck: Date.now()
      });

      if (process.env.NODE_ENV === 'development') {
        console.log('✅ AuthManager: Token refreshed successfully');
      }
    } catch (error: any) {
      if (error instanceof BackendError) {
        if (process.env.NODE_ENV === 'development') {
          console.error('❌ AuthManager: Token refresh failed:', error.message);
        }
      } else if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ AuthManager: Token refresh error:', error?.message);
      }
    }
  }
  
  // ============================================================================
  // PUBLIC API METHODS
  // ============================================================================
  
  /**
   * Refresh authentication state
   * Requirement: 1.3, 3.3
   */
  public async refreshAuth(): Promise<boolean> {
    if (!this.state.isWalletConnected || !this.state.walletAddress) {
      return false;
    }
    
    return await performanceMonitor.measure(
      'auth-refresh',
      async () => {
        try {
          // Check local token validity first
          // Requirement: 7.2
          if (this.state.token && this.isTokenValid(this.state.token)) {
            return true;
          }
          
          // Verify with backend
          const authStatus = await apiService.getAuthStatus();
          if (authStatus.isAuthenticated) {
            this.updateState({
              isAuthenticated: true,
              user: authStatus.user
            });
            return true;
          }
        } catch (error) {
          errorLogger.logError(
            error instanceof Error ? error : new Error(String(error)),
            'AuthManager',
            {
              operation: 'refreshAuth',
              walletAddress: this.state.walletAddress || undefined,
            }
          );
        }
        
        return false;
      },
      { walletAddress: this.state.walletAddress || undefined }
    );
  }
  
  /**
   * Logout and cleanup
   * Clears all sensitive data securely
   * Requirements: 1.4, 8.3
   */
  public logout(): void {
    if (process.env.NODE_ENV === 'development') {
      console.log('🚪 AuthManager: Logging out...');
    }
    
    // Stop periodic verification
    this.stopPeriodicTokenVerification();
    
    // Clear session data (Requirement 8.3)
    this.sessionManager.clearStoredSession();
    
    // Clear metadata cache
    metadataService.clearCache();
    
    // Clear API cache to prevent data leakage
    apiService.clearCache();
    
    // Reset state atomically
    // Requirement: 2.4
    this.updateState({
      isWalletConnected: false,
      walletAddress: null,
      userInfo: null,
      walletType: null,
      isAuthenticated: false,
      user: null,
      token: null,
      twitterData: null
    });
    
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ AuthManager: Logout complete - all sensitive data cleared');
    }
  }
  
  /**
   * Get current authentication token
   * Requirement: 3.3
   */
  public getAuthToken(): string | null {
    return this.sessionManager.getAuthToken();
  }
  
  /**
   * Check if user is fully authenticated
   * Requirement: 2.1
   */
  public isFullyAuthenticated(): boolean {
    return this.state.isWalletConnected && this.state.isAuthenticated;
  }
  
  /**
   * Check if AuthManager is ready
   * Requirement: 2.1
   */
  public isReady(): boolean {
    return this.state.isInitialized;
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export const authManager = AuthManager.getInstance();
export default AuthManager;
