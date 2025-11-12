import { toast } from 'sonner';
import { apiService, AuthResponse } from './api-service';
import { errorLogger, performanceMonitor, logWarning } from './error-logger';

export interface SessionData {
  session: string;
  timestamp: number;
  userId?: string;
  walletAddress?: string;
  token?: string;
  verificationCode?: string;
}

export interface BackendSessionResponse {
  success: boolean;
  token?: string;
  user?: {
    id: number;
    paraUserId?: string;
    email?: string;
    walletAddress?: string;
    hasWallet?: boolean;
  };
  wallet?: {
    address: string;
    type: string;
  };
  error?: string;
  note?: string;
}

/**
 * Error types for better error handling and recovery
 */
export class SessionError extends Error {
  constructor(
    message: string,
    public code: string,
    public recoverable: boolean = true,
    public originalError?: any
  ) {
    super(message);
    this.name = 'SessionError';
  }
}

class SessionManager {
  private static instance: SessionManager;
  private readonly STORAGE_KEY = 'para_session_data';
  private readonly TOKEN_KEY = 'auth_token';
  private readonly VERIFICATION_CODE_KEY = 'para_verification_code';
  private readonly BACKEND_URL: string;
  
  // Request deduplication
  private pendingRequests = new Map<string, Promise<any>>();

  private constructor() {
    // Import here to avoid circular dependencies
    const { env } = require('./env-config');
    this.BACKEND_URL = env.getBackendUrl();
  }

  public static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  /**
   * Complete authentication flow with Para wallet
   * Simplified with better error handling and request deduplication
   * 
   * @param paraClient - Para SDK client instance
   * @param walletAddress - User's wallet address
   * @returns Authentication response or null on failure
   */
  async authenticateWithPara(paraClient: any, walletAddress: string): Promise<BackendSessionResponse | null> {
    // Request deduplication - prevent multiple simultaneous auth attempts
    const requestKey = `auth:${walletAddress}`;
    if (this.pendingRequests.has(requestKey)) {
      logWarning('Reusing pending authentication request', 'SessionManager', {
        operation: 'authenticateWithPara',
        walletAddress,
      });
      return this.pendingRequests.get(requestKey)!;
    }

    const authPromise = performanceMonitor.measure(
      'para-authentication',
      () => this.performAuthentication(paraClient, walletAddress),
      { walletAddress }
    );
    
    this.pendingRequests.set(requestKey, authPromise);

    try {
      const result = await authPromise;
      return result;
    } finally {
      this.pendingRequests.delete(requestKey);
    }
  }

  /**
   * Internal method to perform the actual authentication
   */
  private async performAuthentication(paraClient: any, walletAddress: string): Promise<BackendSessionResponse | null> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔐 SessionManager: Starting authentication flow');
      }

      // Step 1: Try verification token authentication (faster, preferred method)
      try {
        const verificationToken = await paraClient.getVerificationToken();
        
        if (!verificationToken) {
          throw new SessionError(
            'Failed to obtain verification token from Para',
            'VERIFICATION_TOKEN_MISSING',
            true
          );
        }

        // Store verification code before API call
        this.setVerificationCode(verificationToken);

        const response = await apiService.paraAuth(verificationToken, walletAddress);
        
        if (response.success && response.token) {
          this.setAuthToken(response.token);
          
          if (process.env.NODE_ENV === 'development') {
            console.log('✅ SessionManager: Verification token authentication successful');
          }
          
          toast.success('Authentication successful');
          return response;
        }
      } catch (verificationError) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('⚠️ SessionManager: Verification token auth failed, trying session import', verificationError);
        }
      }

      // Step 2: Fallback to full session import
      try {
        const serializedSession = await paraClient.exportSession({ excludeSigners: true });
        
        if (!serializedSession) {
          throw new SessionError(
            'Failed to export session from Para',
            'SESSION_EXPORT_FAILED',
            true
          );
        }

        // Store session data locally
        const sessionData: SessionData = {
          session: serializedSession,
          timestamp: Date.now(),
          walletAddress,
        };
        this.storeSessionLocally(sessionData);

        const response = await apiService.importSession(serializedSession);
        
        if (response.success && response.token) {
          this.setAuthToken(response.token);
          
          if (process.env.NODE_ENV === 'development') {
            console.log('✅ SessionManager: Session import authentication successful');
          }
          
          toast.success('Authentication successful');
          return response;
        }
      } catch (sessionError) {
        if (process.env.NODE_ENV === 'development') {
          console.error('❌ SessionManager: Session import failed', sessionError);
        }
        
        throw new SessionError(
          'All authentication methods failed',
          'AUTH_FAILED',
          true,
          sessionError
        );
      }

      // If we reach here, both methods failed
      throw new SessionError(
        'Authentication failed - no valid response received',
        'AUTH_NO_RESPONSE',
        true
      );

    } catch (error) {
      const errorMessage = error instanceof SessionError 
        ? error.message 
        : 'Authentication failed. Please try again.';
      
      // Log error with context
      errorLogger.logError(
        error instanceof Error ? error : new Error(String(error)),
        'SessionManager',
        {
          operation: 'performAuthentication',
          walletAddress,
          errorCode: error instanceof SessionError ? error.code : 'UNKNOWN',
          recoverable: error instanceof SessionError ? error.recoverable : true,
        }
      );
      
      toast.error(errorMessage);
      return null;
    }
  }



  /**
   * Verify current authentication status with request deduplication
   * 
   * @returns Authentication status including user data
   */
  async verifyAuthenticationStatus(): Promise<{
    isAuthenticated: boolean;
    hasWallet: boolean;
    user?: any;
  }> {
    // Request deduplication
    const requestKey = 'verify:status';
    if (this.pendingRequests.has(requestKey)) {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 SessionManager: Reusing pending verification request');
      }
      return this.pendingRequests.get(requestKey)!;
    }

    const verifyPromise = this.performVerification();
    this.pendingRequests.set(requestKey, verifyPromise);

    try {
      const result = await verifyPromise;
      return result;
    } finally {
      this.pendingRequests.delete(requestKey);
    }
  }

  /**
   * Internal method to perform the actual verification
   */
  private async performVerification(): Promise<{
    isAuthenticated: boolean;
    hasWallet: boolean;
    user?: any;
  }> {
    try {
      const token = this.getAuthToken();
      
      if (!token) {
        if (process.env.NODE_ENV === 'development') {
          console.log('⚠️ SessionManager: No token found');
        }
        return { isAuthenticated: false, hasWallet: false };
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('🔍 SessionManager: Verifying token with backend');
      }

      const response = await apiService.verifyToken();
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ SessionManager: Verification complete:', response.success);
      }
      
      return {
        isAuthenticated: response.success,
        hasWallet: response.user?.hasWallet || false,
        user: response.user
      };
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Verification failed:', error);
      }
      
      // Clear invalid token
      this.clearAuthToken();
      
      return { isAuthenticated: false, hasWallet: false };
    }
  }

  /**
   * Refresh authentication token
   * Optimized to check existing token validity first
   * 
   * @param paraClient - Para SDK client instance
   * @param walletAddress - User's wallet address
   * @returns Authentication response or null on failure
   */
  async refreshAuthentication(paraClient: any, walletAddress: string): Promise<BackendSessionResponse | null> {
    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 SessionManager: Refreshing authentication');
      }

      // Check if current token is still valid
      const authStatus = await this.verifyAuthenticationStatus();
      
      if (authStatus.isAuthenticated) {
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ SessionManager: Token still valid, no refresh needed');
        }
        return { success: true, user: authStatus.user };
      }

      // Token invalid or expired, re-authenticate
      if (process.env.NODE_ENV === 'development') {
        console.log('🔐 SessionManager: Token invalid, re-authenticating');
      }
      
      return await this.authenticateWithPara(paraClient, walletAddress);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Refresh failed:', error);
      }
      
      toast.error('Failed to refresh authentication');
      return null;
    }
  }

  /**
   * Set authentication token with validation
   * 
   * @param token - JWT token to store
   * @throws SessionError if token is invalid
   */
  setAuthToken(token: string): void {
    try {
      if (!token || typeof token !== 'string' || token.trim().length === 0) {
        throw new SessionError(
          'Invalid token provided',
          'INVALID_TOKEN',
          false
        );
      }
      
      localStorage.setItem(this.TOKEN_KEY, token);
      
      if (process.env.NODE_ENV === 'development') {
        // Verify storage
        const storedToken = localStorage.getItem(this.TOKEN_KEY);
        if (storedToken === token) {
          console.log('✅ SessionManager: Token stored successfully');
        } else {
          console.error('❌ SessionManager: Token storage verification failed');
        }
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error storing token:', error);
      }
      
      throw new SessionError(
        'Failed to store authentication token',
        'TOKEN_STORAGE_FAILED',
        true,
        error
      );
    }
  }

  /**
   * Get authentication token from storage
   * 
   * @returns JWT token or null if not found
   */
  getAuthToken(): string | null {
    try {
      const token = localStorage.getItem(this.TOKEN_KEY);
      
      if (process.env.NODE_ENV === 'development' && token) {
        console.log('🔑 SessionManager: Token retrieved from storage');
      }
      
      return token;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error retrieving token:', error);
      }
      return null;
    }
  }

  /**
   * Clear authentication token from storage
   */
  clearAuthToken(): void {
    try {
      localStorage.removeItem(this.TOKEN_KEY);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🗑️ SessionManager: Token cleared');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error clearing token:', error);
      }
    }
  }

  /**
   * Store verification code with validation
   * 
   * @param verificationCode - Verification code from Para client
   * @throws SessionError if code is invalid
   */
  setVerificationCode(verificationCode: string): void {
    try {
      if (!verificationCode || typeof verificationCode !== 'string' || verificationCode.trim().length === 0) {
        throw new SessionError(
          'Invalid verification code provided',
          'INVALID_VERIFICATION_CODE',
          false
        );
      }
      
      localStorage.setItem(this.VERIFICATION_CODE_KEY, verificationCode);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('✅ SessionManager: Verification code stored');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error storing verification code:', error);
      }
      
      throw new SessionError(
        'Failed to store verification code',
        'VERIFICATION_CODE_STORAGE_FAILED',
        true,
        error
      );
    }
  }

  /**
   * Get stored verification code
   * 
   * @returns Verification code or null if not found
   */
  getVerificationCode(): string | null {
    try {
      const code = localStorage.getItem(this.VERIFICATION_CODE_KEY);
      
      if (process.env.NODE_ENV === 'development' && code) {
        console.log('🔑 SessionManager: Verification code retrieved');
      }
      
      return code;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error retrieving verification code:', error);
      }
      return null;
    }
  }

  /**
   * Clear stored verification code
   */
  clearVerificationCode(): void {
    try {
      localStorage.removeItem(this.VERIFICATION_CODE_KEY);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🗑️ SessionManager: Verification code cleared');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error clearing verification code:', error);
      }
    }
  }

  /**
   * Check if verification code exists
   * 
   * @returns True if code exists and is valid
   */
  hasVerificationCode(): boolean {
    try {
      const code = localStorage.getItem(this.VERIFICATION_CODE_KEY);
      return code !== null && code.trim().length > 0;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error checking verification code:', error);
      }
      return false;
    }
  }

  /**
   * Store session data in localStorage
   * 
   * @param sessionData - Session data to store
   */
  private storeSessionLocally(sessionData: SessionData): void {
    try {
      // Include verification code if available
      const currentVerificationCode = this.getVerificationCode();
      if (currentVerificationCode) {
        sessionData.verificationCode = currentVerificationCode;
      }
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(sessionData));
      
      if (process.env.NODE_ENV === 'development') {
        console.log('💾 SessionManager: Session data stored locally');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error storing session data:', error);
      }
    }
  }

  /**
   * Get stored session data with validation
   * Automatically clears expired sessions (24 hour TTL)
   * 
   * @returns Session data or null if not found/expired
   */
  getStoredSession(): SessionData | null {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (!stored) {
        return null;
      }
      
      const sessionData: SessionData = JSON.parse(stored);
      
      // Validate session age (24 hours)
      const SESSION_TTL = 24 * 60 * 60 * 1000;
      const isValid = Date.now() - sessionData.timestamp < SESSION_TTL;
      
      if (!isValid) {
        if (process.env.NODE_ENV === 'development') {
          console.log('⏰ SessionManager: Session expired, clearing');
        }
        this.clearStoredSession();
        return null;
      }
      
      // Restore verification code if present
      if (sessionData.verificationCode) {
        this.setVerificationCode(sessionData.verificationCode);
      }
      
      if (process.env.NODE_ENV === 'development') {
        console.log('📦 SessionManager: Valid session data retrieved');
      }
      
      return sessionData;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error retrieving session data:', error);
      }
      
      // Clear corrupted data
      this.clearStoredSession();
      return null;
    }
  }

  /**
   * Clear all stored session data
   * Removes token, verification code, and session data
   */
  clearStoredSession(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      this.clearAuthToken();
      this.clearVerificationCode();
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🗑️ SessionManager: All session data cleared');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Error clearing session data:', error);
      }
    }
  }

  /**
   * Check if backend API is available
   * 
   * @returns True if backend is reachable
   */
  async isBackendAvailable(): Promise<boolean> {
    try {
      return await apiService.isAvailable();
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ SessionManager: Backend availability check failed:', error);
      }
      return false;
    }
  }

  /**
   * Clear all pending requests
   * Useful for cleanup on logout or error recovery
   */
  clearPendingRequests(): void {
    this.pendingRequests.clear();
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🗑️ SessionManager: Pending requests cleared');
    }
  }
}

export default SessionManager;
