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
      // Step 1: Try basic authentication with verification token
      const basicAuthResult = await this.basicAuthentication(paraClient);
      
      if (basicAuthResult?.success && basicAuthResult.token) {
        console.log('🎯 SessionManager: Basic auth successful, storing token...');
        this.setAuthToken(basicAuthResult.token);
        
        // Verify token was stored
        const storedToken = this.getAuthToken();
        if (!storedToken) {
          console.error('❌ Token storage verification failed - no token retrieved after storage');
        } else {
          console.log('✅ Token storage verification successful - token retrieved:', storedToken.substring(0, 20) + '...');
        }
        
        return basicAuthResult;
      }

      // Step 2: If basic auth fails, try full session import
      const sessionResult = await this.fullSessionImport(paraClient);
      
      if (sessionResult?.success && sessionResult.token) {
        this.setAuthToken(sessionResult.token);
        
        // Verify token was stored
        const storedToken = this.getAuthToken();
        if (!storedToken) {
          console.error('❌ Token storage verification failed - no token retrieved after storage');
        } else {
          console.log('✅ Token storage verification successful - token retrieved:', storedToken.substring(0, 20) + '...');
        }
        
        return sessionResult;
      }

      return null;
    } catch (error) {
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
      
      const response = await apiService.paraAuth(verificationToken);
      
      if (response.success) {
        toast.success('Basic authentication successful');
        return response;
      } else {
        return null;
      }
    } catch (error) {
      return null;
    }
  }

  /**
   * Step 2: Full session import for wallet operations
   */
  private async fullSessionImport(paraClient: any): Promise<BackendSessionResponse | null> {
    try {
      const serializedSession = await paraClient.exportSession({ excludeSigners: true });
      
      // Store session data locally
      const sessionData: SessionData = {
        session: serializedSession,
        timestamp: Date.now(),
      };
      
      this.storeSessionLocally(sessionData);

      const response = await apiService.importSession(serializedSession);
      
      if (response.success) {
        toast.success('Session imported successfully!');
        return response;
      } else {
        return null;
      }
    } catch (error) {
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
      console.log('🔍 SessionManager: Starting authentication verification...');
      const token = this.getAuthToken();
      if (!token) {
        console.log('⚠️ SessionManager: No token found, returning unauthenticated');
        return { isAuthenticated: false, hasWallet: false };
      }

      console.log('🔍 SessionManager: Token found, calling API to verify...');
      const response = await apiService.verifyToken();
      console.log('✅ SessionManager: API verification response:', response);
      
      return {
        isAuthenticated: response.success,
        hasWallet: response.user?.hasWallet || false,
        user: response.user
      };
    } catch (error) {
      console.error('❌ SessionManager: Authentication verification failed:', error);
      return { isAuthenticated: false, hasWallet: false };
    }
  }

  /**
   * Refresh authentication token
   */
  async refreshAuthentication(paraClient: any): Promise<BackendSessionResponse | null> {
    try {
      // Try to validate existing token first
      const authStatus = await this.verifyAuthenticationStatus();
      
      if (authStatus.isAuthenticated) {
        return { success: true, user: authStatus.user };
      }

      // If token is invalid, re-authenticate
      return await this.authenticateWithPara(paraClient);
    } catch (error) {
      return null;
    }
  }

  /**
   * Set authentication token
   */
  setAuthToken(token: string): void {
    try {
      if (!token || typeof token !== 'string') {
        console.log('⚠️ Invalid token provided to setAuthToken');
        return;
      }
      
      console.log('🔐 Storing auth token in localStorage...');
      localStorage.setItem(this.TOKEN_KEY, token);
      
      // Verify the token was stored correctly
      const storedToken = localStorage.getItem(this.TOKEN_KEY);
      if (storedToken !== token) {
        console.error('❌ Token storage verification failed');
      } else {
        console.log('✅ Auth token stored successfully in localStorage');
      }
    } catch (error) {
      console.error('❌ Error storing auth token:', error);
    }
  }

  /**
   * Get authentication token
   */
  getAuthToken(): string | null {
    try {
      const token = localStorage.getItem(this.TOKEN_KEY);
      if (token) {
        console.log('🔑 Retrieved auth token from localStorage');
      } else {
        console.log('⚠️ No auth token found in localStorage');
      }
      return token;
    } catch (error) {
      console.error('❌ Error retrieving auth token:', error);
      return null;
    }
  }

  /**
   * Clear authentication token
   */
  clearAuthToken(): void {
    try {
      localStorage.removeItem(this.TOKEN_KEY);
    } catch (error) {
      // Silent error handling
    }
  }

  /**
   * Store session data in localStorage
   */
  private storeSessionLocally(sessionData: SessionData): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(sessionData));
    } catch (error) {
      // Silent error handling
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
      // Silent error handling
    }
  }

  /**
   * Check if backend is available
   */
  async isBackendAvailable(): Promise<boolean> {
    try {
      return await apiService.isAvailable();
    } catch (error) {
      return false;
    }
  }
}

export default SessionManager;
