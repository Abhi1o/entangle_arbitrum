import { toast } from 'sonner';

export interface SessionData {
  session: string;
  timestamp: number;
  userId?: string;
  walletAddress?: string;
}

export interface BackendSessionResponse {
  success: boolean;
  token?: string;
  user?: {
    id: string;
    walletAddress: string;
    role: string;
  };
  error?: string;
}

class SessionManager {
  private static instance: SessionManager;
  private readonly STORAGE_KEY = 'para_session_data';
  private readonly BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3001';

  private constructor() {}

  public static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  /**
   * Export session from Para client and send to backend
   */
  async exportAndSendSession(paraClient: any, excludeSigners: boolean = true): Promise<BackendSessionResponse | null> {
    try {
      // Export session from Para client
      const serializedSession = await paraClient.exportSession({ excludeSigners });
      
      // Console log the serialized session for debugging
      console.log('=== PARA SESSION EXPORT ===');
      console.log('Serialized Session:', serializedSession);
      console.log('========================');
      
      // Store session data locally
      const sessionData: SessionData = {
        session: serializedSession,
        timestamp: Date.now(),
      };
      
      this.storeSessionLocally(sessionData);

      // Send session to backend
      const response = await this.sendSessionToBackend(serializedSession);
      
      if (response?.success) {
        toast.success('Session synchronized with backend successfully!');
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
   * Send session to backend for import
   */
  private async sendSessionToBackend(serializedSession: string): Promise<BackendSessionResponse | null> {
    try {
      const response = await fetch(`${this.BACKEND_URL}/api/auth/import-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ session: serializedSession }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: BackendSessionResponse = await response.json();
      return data;
    } catch (error) {
      console.error('Backend session import error:', error);
      return null;
    }
  }

  /**
   * Get verification token and validate with backend
   */
  async getVerificationTokenAndValidate(paraClient: any): Promise<BackendSessionResponse | null> {
    try {
      // Get verification token from Para client
      const verificationToken = await paraClient.getVerificationToken();
      
      // Console log the verification token for debugging
      console.log('=== PARA VERIFICATION TOKEN ===');
      console.log('Verification Token:', verificationToken);
      console.log('============================');
      
      // Send to backend for validation
      const response = await fetch(`${this.BACKEND_URL}/api/auth/verify-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ verificationToken }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: BackendSessionResponse = await response.json();
      
      if (data.success) {
        toast.success('Session verified successfully!');
      } else {
        toast.error('Session verification failed');
      }
      
      return data;
    } catch (error) {
      console.error('Session verification error:', error);
      toast.error('Failed to verify session');
      return null;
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
    } catch (error) {
      console.error('Failed to clear stored session:', error);
    }
  }

  /**
   * Check if session is valid and sync with backend
   */
  async validateAndSyncSession(paraClient: any): Promise<boolean> {
    try {
      const storedSession = this.getStoredSession();
      
      if (!storedSession) {
        return false;
      }

      // Try to verify session with backend
      const verificationResult = await this.getVerificationTokenAndValidate(paraClient);
      
      if (verificationResult?.success) {
        return true;
      }

      // If verification fails, try to re-export and send session
      const exportResult = await this.exportAndSendSession(paraClient);
      return exportResult?.success || false;
    } catch (error) {
      console.error('Session validation error:', error);
      return false;
    }
  }

  /**
   * Issue JWT token from Para client
   */
  async issueJwtToken(paraClient: any): Promise<{ token: string; keyId: string } | null> {
    try {
      const { token, keyId } = await paraClient.issueJwt();
      return { token, keyId };
    } catch (error) {
      console.error('Failed to issue JWT token:', error);
      return null;
    }
  }

  /**
   * Keep session alive
   */
  async keepSessionAlive(paraClient: any): Promise<boolean> {
    try {
      const success = await paraClient.keepSessionAlive();
      return success;
    } catch (error) {
      console.error('Failed to keep session alive:', error);
      return false;
    }
  }
}

export default SessionManager;
