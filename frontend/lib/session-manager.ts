import { toast } from 'sonner';
import { apiService, AuthResponse } from './api-service';

export interface SessionData {
  session: string;
  timestamp: number;
  userId?: string;
  walletAddress?: string;
  token?: string;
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

class SessionManager {
  private static instance: SessionManager;
  private readonly STORAGE_KEY = 'para_session_data';
  private readonly TOKEN_KEY = 'auth_token';
  private readonly BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5009';

  private constructor() {}

  public static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  /**
   * Complete authentication flow with Para wallet
   */
  async authenticateWithPara(paraClient: any): Promise<BackendSessionResponse | null> {
    try {
      console.log('🔄 Starting Para authentication flow...');

      // Step 1: Try basic authentication with verification token
      const basicAuthResult = await this.basicAuthentication(paraClient);
      
      if (basicAuthResult?.success && basicAuthResult.token) {
        console.log('✅ Basic authentication successful');
        console.log('🎯 Storing JWT token from basic auth response...');
        this.setAuthToken(basicAuthResult.token);
        
        // Verify token was stored
        const storedToken = this.getAuthToken();
        if (storedToken) {
          console.log('✅ JWT token successfully stored in localStorage');
          console.log('🔑 Token preview:', storedToken.substring(0, 20) + '...');
        } else {
          console.error('❌ Failed to store JWT token in localStorage');
        }
        
        return basicAuthResult;
      }

      // Step 2: If basic auth fails, try full session import
      console.log('🔄 Basic auth failed, trying session import...');
      const sessionResult = await this.fullSessionImport(paraClient);
      
      if (sessionResult?.success && sessionResult.token) {
        console.log('✅ Session import successful');
        console.log('🎯 Storing JWT token from session import response...');
        this.setAuthToken(sessionResult.token);
        
        // Verify token was stored
        const storedToken = this.getAuthToken();
        if (storedToken) {
          console.log('✅ JWT token successfully stored in localStorage');
          console.log('🔑 Token preview:', storedToken.substring(0, 20) + '...');
        } else {
          console.error('❌ Failed to store JWT token in localStorage');
        }
        
        return sessionResult;
      }

      console.error('❌ All authentication methods failed');
      return null;
    } catch (error) {
      console.error('Authentication flow error:', error);
      toast.error('Authentication failed');
      return null;
    }
  }

  /**
   * Step 1: Basic authentication using verification token
   */
  private async basicAuthentication(paraClient: any): Promise<BackendSessionResponse | null> {
    try {
      const verificationToken = await paraClient.getVerificationToken();
      
      console.log('=== PARA VERIFICATION TOKEN ===');
      console.log('Verification Token:', verificationToken);
      console.log('============================');
      
      console.log('🔄 Making request to /api/auth/para-auth...');
      const response = await apiService.paraAuth(verificationToken);
      console.log('📨 Response from /api/auth/para-auth:', response);
      
      if (response.success) {
        toast.success('Basic authentication successful');
        return response;
      } else {
        console.log('Basic authentication failed:', response.error);
        return null;
      }
    } catch (error) {
      console.error('Basic authentication error:', error);
      return null;
    }
  }

  /**
   * Step 2: Full session import for wallet operations
   */
  private async fullSessionImport(paraClient: any): Promise<BackendSessionResponse | null> {
    try {
      const serializedSession = await paraClient.exportSession({ excludeSigners: true });
      
      console.log('=== PARA SESSION EXPORT ===');
      console.log('Serialized Session:', serializedSession);
      console.log('========================');
      
      // Store session data locally
      const sessionData: SessionData = {
        session: serializedSession,
        timestamp: Date.now(),
      };
      
      this.storeSessionLocally(sessionData);

      console.log('🔄 Making request to /api/auth/import-session...');
      const response = await apiService.importSession(serializedSession);
      console.log('📨 Response from /api/auth/import-session:', response);
      
      if (response.success) {
        toast.success('Session imported successfully!');
        return response;
      } else {
        console.log('Session import failed:', response.error);
        return null;
      }
    } catch (error) {
      console.error('Session import error:', error);
      return null;
    }
  }

  /**
   * Export session from Para client and send to backend (legacy method)
   */
  async exportAndSendSession(paraClient: any, excludeSigners: boolean = true): Promise<BackendSessionResponse | null> {
    try {
      // Export session from Para client
      const serializedSession = await paraClient.exportSession({ excludeSigners });
      
      console.log('=== PARA SESSION EXPORT ===');
      console.log('Serialized Session:', serializedSession);
      console.log('========================');
      
      // Store session data locally
      const sessionData: SessionData = {
        session: serializedSession,
        timestamp: Date.now(),
      };
      
      this.storeSessionLocally(sessionData);

      // Send session to backend using API service
      const response = await apiService.importSession(serializedSession);
      
      if (response.success) {
        toast.success('Session synchronized with backend successfully!');
        if (response.token) {
          this.setAuthToken(response.token);
        }
        return response;
      } else {
        toast.error('Failed to sync session with backend');
        return null;
      }
    } catch (error) {
      console.error('Session export error:', error);
      toast.error('Failed to export session');
      return null;
    }
  }

  /**
   * Get verification token and validate with backend (legacy method)
   */
  async getVerificationTokenAndValidate(paraClient: any): Promise<BackendSessionResponse | null> {
    try {
      const verificationToken = await paraClient.getVerificationToken();
      
      console.log('=== PARA VERIFICATION TOKEN ===');
      console.log('Verification Token:', verificationToken);
      console.log('============================');
      
      const response = await apiService.paraAuth(verificationToken);
      
      if (response.success) {
        toast.success('Session verified successfully!');
        if (response.token) {
          this.setAuthToken(response.token);
        }
      } else {
        toast.error('Session verification failed');
      }
      
      return response;
    } catch (error) {
      console.error('Session verification error:', error);
      toast.error('Failed to verify session');
      return null;
    }
  }

  /**
   * Verify current authentication status
   */
  async verifyAuthenticationStatus(): Promise<{
    isAuthenticated: boolean;
    hasWallet: boolean;
    user?: any;
  }> {
    try {
      const token = this.getAuthToken();
      if (!token) {
        console.log('❌ No auth token found for verification');
        return { isAuthenticated: false, hasWallet: false };
      }

      console.log('🔄 Making request to /api/auth/verify...');
      const response = await apiService.verifyToken();
      console.log('📨 Response from /api/auth/verify:', response);
      
      
      return {
        isAuthenticated: response.success,
        hasWallet: response.user?.hasWallet || false,
        user: response.user
      };
    } catch (error) {
      console.error('Authentication status verification error:', error);
      return { isAuthenticated: false, hasWallet: false };
    }
  }

  /**
   * Refresh authentication token
   */
  async refreshAuthentication(paraClient: any): Promise<BackendSessionResponse | null> {
    try {
      console.log('🔄 Refreshing authentication...');
      
      // Try to validate existing token first
      const authStatus = await this.verifyAuthenticationStatus();
      
      if (authStatus.isAuthenticated) {
        console.log('✅ Existing token is valid');
        return { success: true, user: authStatus.user };
      }

      // If token is invalid, re-authenticate
      console.log('🔄 Token invalid, re-authenticating...');
      return await this.authenticateWithPara(paraClient);
    } catch (error) {
      console.error('Authentication refresh error:', error);
      return null;
    }
  }

  /**
   * Set authentication token
   */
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
        console.error('Expected:', token.substring(0, 20) + '...');
        console.error('Stored:', storedToken ? storedToken.substring(0, 20) + '...' : 'null');
      }
    } catch (error) {
      console.error('❌ Failed to store auth token:', error);
    }
  }

  /**
   * Get authentication token
   */
  getAuthToken(): string | null {
    try {
      const token = localStorage.getItem(this.TOKEN_KEY);
      if (token) {
        console.log('🔑 Retrieved JWT token from localStorage');
        console.log('🔑 Token preview:', token.substring(0, 20) + '...');
      } else {
        console.log('🔍 No JWT token found in localStorage');
      }
      return token;
    } catch (error) {
      console.error('❌ Failed to get auth token:', error);
      return null;
    }
  }

  /**
   * Clear authentication token
   */
  clearAuthToken(): void {
    try {
      localStorage.removeItem(this.TOKEN_KEY);
      console.log('✅ Auth token cleared');
    } catch (error) {
      console.error('Failed to clear auth token:', error);
    }
  }

  /**
   * Store session data in localStorage
   */
  private storeSessionLocally(sessionData: SessionData): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(sessionData));
    } catch (error) {
      console.error('Failed to store session locally:', error);
    }
  }

  /**
   * Get stored session data from localStorage
   */
  getStoredSession(): SessionData | null {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (!stored) return null;
      
      const sessionData: SessionData = JSON.parse(stored);
      
      // Check if session is still valid (24 hours)
      const isValid = Date.now() - sessionData.timestamp < 24 * 60 * 60 * 1000;
      
      if (!isValid) {
        this.clearStoredSession();
        return null;
      }
      
      return sessionData;
    } catch (error) {
      console.error('Failed to get stored session:', error);
      return null;
    }
  }

  /**
   * Clear stored session data
   */
  clearStoredSession(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      this.clearAuthToken();
    } catch (error) {
      console.error('Failed to clear stored session:', error);
    }
  }

  /**
   * Check if backend is available
   */
  async isBackendAvailable(): Promise<boolean> {
    try {
      return await apiService.isAvailable();
    } catch (error) {
      console.error('Backend availability check failed:', error);
      return false;
    }
  }
}

export default SessionManager;
