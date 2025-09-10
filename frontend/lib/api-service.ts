// 🚀 COMPREHENSIVE API SERVICE LAYER FOR MEETING AUCTION PLATFORM
// 
// This service provides centralized access to all backend endpoints
// with proper TypeScript types, error handling, and integration
// with the existing frontend architecture.

// Types for API requests and responses
export interface AuthResponse {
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
  note?: string;
  error?: string;
}

export interface AuctionData {
  id: string;
  title: string;
  description: string;
  creatorWallet: string;
  reservePrice: number;
  duration: number;
  meetingDuration: number;
  status: 'active' | 'ended' | 'cancelled';
  createdAt: string;
  bidsCount?: number;
  highestBid?: number;
  transactionHash?: string;
}

export interface MeetingData {
  auctionId: string;
  title: string;
  meetingUrl: string;
  scheduledAt: string;
  status: 'active' | 'completed' | 'cancelled';
}

export interface NFTData {
  tokenId: string;
  auctionId: string;
  title: string;
  canBurnForMeeting: boolean;
}

export interface WinnerAccessData {
  auctionId: string;
  nftTokenId: string;
  title: string;
  meetingUrl: string;
  requiresBurn: boolean;
  message: string;
}

export interface BurnNFTResponse {
  success: boolean;
  message: string;
  meeting?: {
    auctionId: string;
    title: string;
    meetingUrl: string;
  };
  error?: string;
}

export interface HealthCheckResponse {
  status: 'ok' | 'error';
  timestamp: string;
  services: {
    database: string;
    blockchain: string;
    para: string;
    jitsi: string;
  };
}

// API Service Class with Singleton Pattern
export class ApiService {
  private static instance: ApiService | null = null;
  private baseUrl: string;
  private getAuthToken: () => string | null;
  private onError?: (error: Error, endpoint: string) => void;
  private requestCache: Map<string, { data: any; timestamp: number; ttl: number }> = new Map();
  private readonly CACHE_TTL = 30000; // 30 seconds cache

  constructor(
    baseUrl: string = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5009',
    getAuthToken: () => string | null = () => {
      if (typeof window !== 'undefined') {
        return localStorage.getItem('auth_token');
      }
      return null;
    },
    onError?: (error: Error, endpoint: string) => void
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, ''); // Remove trailing slash
    this.getAuthToken = getAuthToken;
    this.onError = onError;
  }

  // Singleton pattern to prevent multiple instances
  static getInstance(
    baseUrl?: string,
    getAuthToken?: () => string | null,
    onError?: (error: Error, endpoint: string) => void
  ): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService(baseUrl, getAuthToken, onError);
    }
    return ApiService.instance;
  }

  // Clear cache method
  clearCache(): void {
    this.requestCache.clear();
  }

  // Get cached data if available and not expired
  private getCachedData(key: string): any | null {
    const cached = this.requestCache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.data;
    }
    if (cached) {
      this.requestCache.delete(key);
    }
    return null;
  }

  // Set cache data
  private setCachedData(key: string, data: any, ttl: number = this.CACHE_TTL): void {
    this.requestCache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  /**
   * Make HTTP request with proper error handling, authentication, and caching
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    useCache: boolean = true
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const token = this.getAuthToken();

    // Check cache for GET requests
    if (useCache && options.method === 'GET' || !options.method) {
      const cacheKey = `${endpoint}_${token ? 'auth' : 'noauth'}`;
      const cachedData = this.getCachedData(cacheKey);
      if (cachedData) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`📦 Cache hit for ${endpoint}`);
        }
        return cachedData;
      }
    }

    // Add debugging for token-related requests (only in development)
    if (process.env.NODE_ENV === 'development' && endpoint === '/api/auth/verify') {
      console.log('🔍 API Service: Making verify request...');
      console.log('🔑 Token retrieved:', token ? 'Token found' : 'No token');
    }

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      // Log request for debugging
      if (process.env.NODE_ENV === 'development') {
        console.group(`🌐 API Call: ${options.method || 'GET'} ${endpoint}`);
        console.log('URL:', url);
        console.log('Headers:', headers);
        if (options.body) console.log('Body:', options.body);
        console.groupEnd();
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ API Error Response (${response.status}):`, errorText);
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
          console.error('❌ Parsed error data:', errorData);
        } catch {
          errorData = { error: errorText };
          console.error('❌ Raw error text:', errorText);
        }

        const error = new Error(
          errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`
        );
        
        if (this.onError) {
          this.onError(error, endpoint);
        }
        
        throw error;
      }

      const data = await response.json();

      // Cache successful GET requests
      if (useCache && (options.method === 'GET' || !options.method) && response.ok) {
        const cacheKey = `${endpoint}_${token ? 'auth' : 'noauth'}`;
        this.setCachedData(cacheKey, data);
      }

      // Log response for debugging (only in development)
      if (process.env.NODE_ENV === 'development') {
        console.group(`📨 API Response: ${options.method || 'GET'} ${endpoint}`);
        console.log('Status:', response.status);
        console.log('Data:', data);
        console.groupEnd();
      }

      return data;
    } catch (error) {
      if (this.onError) {
        this.onError(error as Error, endpoint);
      }
      throw error;
    }
  }

  // ============================================================================
  // AUTHENTICATION ENDPOINTS
  // ============================================================================

  /**
   * Basic Para authentication using verification token
   */
  async paraAuth(verificationToken: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/para-auth', {
      method: 'POST',
      body: JSON.stringify({ verificationToken })
    });
  }

  /**
   * Import complete Para session for wallet operations
   */
  async importSession(session: any): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/import-session', {
      method: 'POST',
      body: JSON.stringify({ session })
    });
  }

  /**
   * Verify JWT token validity with caching
   */
  async verifyToken(): Promise<AuthResponse> {
    return this.request<AuthResponse>('/api/auth/verify', {}, true);
  }

  // ============================================================================
  // AUCTION ENDPOINTS
  // ============================================================================

  /**
   * Record auction creation in backend database after blockchain transaction
   */
  async recordAuctionCreation(auctionData: {
    title: string;
    description: string;
    duration: number;
    reservePrice: number;
    meetingDuration: number;
    creatorWallet: string;
    transactionHash: string;
  }): Promise<{ success: boolean; auction?: AuctionData; error?: string }> {
    return this.request('/api/auctions/created', {
      method: 'POST',
      body: JSON.stringify(auctionData)
    });
  }

  /**
   * Get all active auctions from backend database
   */
  async getActiveAuctions(): Promise<{ success: boolean; auctions: AuctionData[]; error?: string }> {
    return this.request('/api/auctions/active');
  }

  /**
   * Get auctions created by authenticated user
   */
  async getUserAuctions(): Promise<{ success: boolean; auctions: AuctionData[]; error?: string }> {
    return this.request('/api/auctions/user');
  }

  // ============================================================================
  // MEETING ACCESS ENDPOINTS
  // ============================================================================

  /**
   * Get meetings for auctions created by authenticated user
   */
  async getMyMeetings(): Promise<{ success: boolean; meetings: MeetingData[]; error?: string }> {
    return this.request('/api/meetings/my-meetings');
  }

  /**
   * Get NFTs owned by user that can be burned for meeting access
   */
  async getMyAuctionNFTs(): Promise<{ success: boolean; nfts: NFTData[]; error?: string }> {
    return this.request('/api/meetings/my-auction-nfts');
  }

  /**
   * Verify NFT ownership and get meeting access details
   */
  async verifyWinnerAccess(auctionId: string, nftTokenId: string): Promise<{
    success: boolean;
    meeting?: WinnerAccessData;
    error?: string;
  }> {
    return this.request('/api/meetings/access-winner-meeting', {
      method: 'POST',
      body: JSON.stringify({ auctionId, nftTokenId })
    });
  }

  /**
   * Verify NFT burn transaction and provide final meeting access
   */
  async burnNFTForAccess(
    auctionId: string,
    nftTokenId: string,
    transactionHash: string
  ): Promise<BurnNFTResponse> {
    return this.request('/api/meetings/burn-nft-access', {
      method: 'POST',
      body: JSON.stringify({ auctionId, nftTokenId, transactionHash })
    });
  }

  // ============================================================================
  // SYSTEM ENDPOINTS
  // ============================================================================

  /**
   * Check system health and service status with caching
   */
  async healthCheck(): Promise<HealthCheckResponse> {
    return this.request('/health', {}, true);
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Check if the API service is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const health = await this.healthCheck();
      return health.status === 'ok';
    } catch {
      return false;
    }
  }

  /**
   * Get current authentication status
   */
  async getAuthStatus(): Promise<{
    isAuthenticated: boolean;
    hasWallet: boolean;
    user?: AuthResponse['user'];
  }> {
    try {
      const token = this.getAuthToken();
      if (!token) {
        return { isAuthenticated: false, hasWallet: false };
      }

      const response = await this.verifyToken();
      console.log('response', response);
      return {
        isAuthenticated: response.success,
        hasWallet: response.user?.hasWallet || false,
        user: response.user
      };
    } catch {
      return { isAuthenticated: false, hasWallet: false };
    }
  }

  /**
   * Clear authentication token
   */
  clearAuth(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  /**
   * Set authentication token
   */
  setAuthToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }
}

// ============================================================================
// HOOKS FOR REACT INTEGRATION
// ============================================================================

import { useState, useCallback, useEffect, useMemo } from 'react';
import { toast } from 'sonner';

/**
 * Hook for API operations with loading states and error handling
 * Uses singleton pattern to prevent multiple API service instances
 */
export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Use singleton pattern to prevent multiple instances
  const apiService = useMemo(() => {
    return ApiService.getInstance(
      process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5009',
      () => localStorage.getItem('auth_token'),
      (error: Error, endpoint: string) => {
        console.error(`API Error in ${endpoint}:`, error);
        setError(error.message);
      }
    );
  }, []); // Empty dependency array - singleton should only be created once

  const handleApiCall = useCallback(async <T>(
    apiCall: () => Promise<T>,
    successMessage?: string,
    errorMessage?: string
  ): Promise<T | null> => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await apiCall();
      if (successMessage) {
        toast.success(successMessage);
      }
      return result;
    } catch (err) {
      const errorMsg = errorMessage || (err instanceof Error ? err.message : 'Operation failed');
      toast.error(errorMsg);
      setError(errorMsg);
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  return {
    loading,
    error,
    handleApiCall,
    apiService,
    clearError: () => setError(null)
  };
};

/**
 * Hook for authentication operations
 */
export const useAuthApi = () => {
  const { handleApiCall, apiService } = useApi();

  const paraAuth = useCallback(async (verificationToken: string) => {
    return handleApiCall(
      () => apiService.paraAuth(verificationToken),
      'Authentication successful',
      'Authentication failed'
    );
  }, [handleApiCall, apiService]);

  const importSession = useCallback(async (session: any) => {
    return handleApiCall(
      () => apiService.importSession(session),
      'Session imported successfully',
      'Session import failed'
    );
  }, [handleApiCall, apiService]);

  const verifyToken = useCallback(async () => {
    return handleApiCall(
      () => apiService.verifyToken(),
      undefined,
      'Token verification failed'
    );
  }, [handleApiCall, apiService]);

  return {
    paraAuth,
    importSession,
    verifyToken,
    apiService
  };
};

/**
 * Hook for auction operations
 */
export const useAuctionApi = () => {
  const { handleApiCall, apiService } = useApi();

  const recordAuctionCreation = useCallback(async (auctionData: any) => {
    return handleApiCall(
      () => apiService.recordAuctionCreation(auctionData),
      'Auction recorded successfully',
      'Failed to record auction'
    );
  }, [handleApiCall, apiService]);

  const getActiveAuctions = useCallback(async () => {
    return handleApiCall(
      () => apiService.getActiveAuctions(),
      undefined,
      'Failed to load auctions'
    );
  }, [handleApiCall, apiService]);

  const getUserAuctions = useCallback(async () => {
    return handleApiCall(
      () => apiService.getUserAuctions(),
      undefined,
      'Failed to load user auctions'
    );
  }, [handleApiCall, apiService]);

  return {
    recordAuctionCreation,
    getActiveAuctions,
    getUserAuctions,
    apiService
  };
};

/**
 * Hook for meeting operations
 */
export const useMeetingApi = () => {
  const { handleApiCall, apiService } = useApi();

  const getMyMeetings = useCallback(async () => {
    return handleApiCall(
      () => apiService.getMyMeetings(),
      undefined,
      'Failed to load meetings'
    );
  }, [handleApiCall, apiService]);

  const getMyAuctionNFTs = useCallback(async () => {
    return handleApiCall(
      () => apiService.getMyAuctionNFTs(),
      undefined,
      'Failed to load auction NFTs'
    );
  }, [handleApiCall, apiService]);

  const verifyWinnerAccess = useCallback(async (auctionId: string, nftTokenId: string) => {
    return handleApiCall(
      () => apiService.verifyWinnerAccess(auctionId, nftTokenId),
      'Winner access verified',
      'Failed to verify winner access'
    );
  }, [handleApiCall, apiService]);

  const burnNFTForAccess = useCallback(async (auctionId: string, nftTokenId: string, transactionHash: string) => {
    return handleApiCall(
      () => apiService.burnNFTForAccess(auctionId, nftTokenId, transactionHash),
      'NFT burned successfully',
      'Failed to burn NFT for access'
    );
  }, [handleApiCall, apiService]);

  return {
    getMyMeetings,
    getMyAuctionNFTs,
    verifyWinnerAccess,
    burnNFTForAccess,
    apiService
  };
};

// ============================================================================
// DEFAULT EXPORTS
// ============================================================================

// Create default API service instance using singleton
export const apiService = ApiService.getInstance(
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5009',
  () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }
);

// Types are already exported above
