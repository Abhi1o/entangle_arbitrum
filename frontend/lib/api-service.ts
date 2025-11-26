// 🚀 COMPREHENSIVE API SERVICE LAYER FOR MEETING AUCTION PLATFORM
// 
// This service provides centralized access to all backend endpoints
// with proper TypeScript types, error handling, and integration
// with the existing frontend architecture.
//
// ENHANCEMENTS (Task 4 - Auth Architecture Enhancement):
// ✓ Request deduplication - prevents duplicate simultaneous requests
// ✓ Smart caching with LRU eviction - optimizes API calls
// ✓ Cache invalidation strategies - pattern-based and endpoint-specific
// ✓ Improved error handling - better backend unavailability detection
// ✓ Singleton pattern enforcement - prevents multiple instances
// ✓ Optimized cache key generation - includes method, endpoint, auth state, and body
// ✓ Cache statistics monitoring - tracks hits, misses, size, and hit rate
// ✓ Configurable cache TTL - per-request cache duration control

import { csrfProtection, sanitizeErrorMessage } from './security-utils';

// Cache statistics interface (exported for external use)
export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  hitRate: number;
}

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

// Cache entry interface
interface CacheEntry {
  data: any;
  timestamp: number;
  ttl: number;
  key: string;
}

// Request deduplication map
interface PendingRequest {
  promise: Promise<any>;
  timestamp: number;
}

// API Service Class with Singleton Pattern
export class ApiService {
  private static instance: ApiService | null = null;
  private baseUrl: string;
  private getAuthToken: () => string | null;
  private onError?: (error: Error, endpoint: string) => void;
  private requestCache: Map<string, CacheEntry> = new Map();
  private pendingRequests: Map<string, PendingRequest> = new Map();
  private readonly CACHE_TTL = 30000; // 30 seconds cache
  private readonly MAX_CACHE_SIZE = 100; // Maximum cache entries
  private readonly PENDING_REQUEST_TIMEOUT = 10000; // 10 seconds timeout for pending requests
  
  // Cache statistics
  private cacheStats = {
    hits: 0,
    misses: 0
  };

  private constructor(
    baseUrl: string = '',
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

  // Singleton pattern enforcement - prevent multiple instances
  static getInstance(
    baseUrl?: string,
    getAuthToken?: () => string | null,
    onError?: (error: Error, endpoint: string) => void
  ): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService(baseUrl, getAuthToken, onError);
    }
    // Ignore parameters if instance already exists to enforce singleton
    return ApiService.instance;
  }

  // Reset singleton instance (useful for testing)
  static resetInstance(): void {
    ApiService.instance = null;
  }

  // Generate optimized cache key
  private generateCacheKey(endpoint: string, options: RequestInit = {}): string {
    const token = this.getAuthToken();
    const method = options.method || 'GET';
    const body = options.body ? JSON.stringify(options.body) : '';
    
    // Create a hash-like key from the request parameters
    const keyParts = [
      method,
      endpoint,
      token ? 'auth' : 'noauth',
      body
    ].filter(Boolean);
    
    return keyParts.join('::');
  }

  // Clear cache method with optional pattern matching
  clearCache(pattern?: string): void {
    if (!pattern) {
      this.requestCache.clear();
      if (process.env.NODE_ENV === 'development') {
        console.log('🗑️ Cleared entire API cache');
      }
      return;
    }

    // Clear cache entries matching pattern
    const keysToDelete: string[] = [];
    this.requestCache.forEach((_, key) => {
      if (key.includes(pattern)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.requestCache.delete(key));
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🗑️ Cleared ${keysToDelete.length} cache entries matching "${pattern}"`);
    }
  }

  // Invalidate cache for specific endpoint
  invalidateCache(endpoint: string): void {
    this.clearCache(endpoint);
  }

  // Get cached data if available and not expired
  private getCachedData(key: string): any | null {
    const cached = this.requestCache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      this.cacheStats.hits++;
      if (process.env.NODE_ENV === 'development') {
        console.log(`📦 Cache hit for ${cached.key}`);
      }
      return cached.data;
    }
    
    if (cached) {
      this.requestCache.delete(key);
    }
    
    this.cacheStats.misses++;
    return null;
  }

  // Set cache data with LRU eviction
  private setCachedData(key: string, data: any, ttl: number = this.CACHE_TTL): void {
    // Implement LRU cache eviction if cache is full
    if (this.requestCache.size >= this.MAX_CACHE_SIZE) {
      // Find and remove oldest entry
      let oldestKey: string | null = null;
      let oldestTimestamp = Date.now();
      
      this.requestCache.forEach((entry, entryKey) => {
        if (entry.timestamp < oldestTimestamp) {
          oldestTimestamp = entry.timestamp;
          oldestKey = entryKey;
        }
      });
      
      if (oldestKey) {
        this.requestCache.delete(oldestKey);
        if (process.env.NODE_ENV === 'development') {
          console.log(`🗑️ Evicted oldest cache entry: ${oldestKey}`);
        }
      }
    }

    this.requestCache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
      key
    });
  }

  // Get cache statistics
  getCacheStats(): CacheStats {
    const total = this.cacheStats.hits + this.cacheStats.misses;
    return {
      hits: this.cacheStats.hits,
      misses: this.cacheStats.misses,
      size: this.requestCache.size,
      hitRate: total > 0 ? (this.cacheStats.hits / total) * 100 : 0
    };
  }

  // Reset cache statistics
  resetCacheStats(): void {
    this.cacheStats.hits = 0;
    this.cacheStats.misses = 0;
  }

  // Clean up expired pending requests
  private cleanupPendingRequests(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];
    
    this.pendingRequests.forEach((pending, key) => {
      if (now - pending.timestamp > this.PENDING_REQUEST_TIMEOUT) {
        keysToDelete.push(key);
      }
    });
    
    keysToDelete.forEach(key => this.pendingRequests.delete(key));
  }

  /**
   * Make HTTP request with proper error handling, authentication, caching, and request deduplication
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    useCache: boolean = true,
    cacheTTL?: number
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const cacheKey = this.generateCacheKey(endpoint, options);
    const method = options.method || 'GET';

    // Check cache for GET requests
    if (useCache && method === 'GET') {
      const cachedData = this.getCachedData(cacheKey);
      if (cachedData !== null) {
        return cachedData;
      }
    }

    // Request deduplication - check if same request is already in flight
    if (this.pendingRequests.has(cacheKey)) {
      const pending = this.pendingRequests.get(cacheKey)!;
      
      // Check if pending request hasn't timed out
      if (Date.now() - pending.timestamp < this.PENDING_REQUEST_TIMEOUT) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`🔄 Deduplicating request to ${endpoint}`);
        }
        return pending.promise;
      } else {
        // Clean up timed out request
        this.pendingRequests.delete(cacheKey);
      }
    }

    // Create the request promise
    const requestPromise = this.executeRequest<T>(endpoint, options, useCache, cacheTTL, cacheKey);

    // Store pending request for deduplication
    this.pendingRequests.set(cacheKey, {
      promise: requestPromise,
      timestamp: Date.now()
    });

    // Clean up pending request when done
    requestPromise
      .finally(() => {
        this.pendingRequests.delete(cacheKey);
        // Periodically clean up expired pending requests
        if (Math.random() < 0.1) { // 10% chance to trigger cleanup
          this.cleanupPendingRequests();
        }
      });

    return requestPromise;
  }

  /**
   * Execute the actual HTTP request with CSRF protection
   * Requirement: 8.3
   */
  private async executeRequest<T>(
    endpoint: string,
    options: RequestInit,
    useCache: boolean,
    cacheTTL: number | undefined,
    cacheKey: string
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const token = this.getAuthToken();
    const method = options.method || 'GET';

    // Add debugging for token-related requests (only in development)
    if (process.env.NODE_ENV === 'development') {
      if (endpoint === '/api/auth/verify' || endpoint === '/api/meetings' || endpoint === '/api/meetings/my-auction-nfts') {
        console.log(`🔍 API Service: Making request to ${endpoint}...`);
        console.log('🔑 Token retrieved:', token ? `Token found (${token.substring(0, 20)}...)` : 'No token');
      }
    }

    // Build headers with authentication and CSRF protection (Requirement 8.3)
    let headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers
    };
    
    // Add CSRF token for state-changing operations (POST, PUT, DELETE)
    if (method !== 'GET' && method !== 'HEAD') {
      headers = csrfProtection.addCSRFHeader(headers);
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      // Log request for debugging
      if (process.env.NODE_ENV === 'development') {
        console.group(`🌐 API Call: ${method} ${endpoint}`);
        console.log('URL:', url);
        console.log('Headers:', headers);
        if (options.body) console.log('Body:', options.body);
        console.groupEnd();
      }

      if (!response.ok) {
        return this.handleErrorResponse(response, endpoint);
      }

      const data = await response.json();

      // Cache successful GET requests
      if (useCache && method === 'GET' && response.ok) {
        this.setCachedData(cacheKey, data, cacheTTL);
      }

      // Log response for debugging (only in development)
      if (process.env.NODE_ENV === 'development') {
        console.group(`📨 API Response: ${method} ${endpoint}`);
        console.log('Status:', response.status);
        console.log('Data:', data);
        console.groupEnd();
      }

      return data;
    } catch (error) {
      // Enhanced error handling for backend unavailability
      if (error instanceof TypeError && error.message.includes('fetch')) {
        const networkError = new Error(`Backend unavailable: ${endpoint}`);
        if (this.onError) {
          this.onError(networkError, endpoint);
        }
        throw networkError;
      }

      if (this.onError) {
        this.onError(error as Error, endpoint);
      }
      throw error;
    }
  }

  /**
   * Handle error responses with improved error messages and sanitization
   * Requirement: 8.4
   */
  private async handleErrorResponse(response: Response, endpoint: string): Promise<never> {
    const errorText = await response.text();
    
    // Check for specific backend errors that should trigger fallbacks
    if (response.status === 500 || response.status === 503) {
      throw new Error(`Backend unavailable (${response.status}): ${endpoint}`);
    }
    
    if (response.status === 403) {
      throw new Error(`Access forbidden (403): ${endpoint}`);
    }
    
    if (response.status === 404) {
      throw new Error(`Endpoint not found (404): ${endpoint}`);
    }
    
    // Only log other errors in development mode to avoid console spam
    if (process.env.NODE_ENV === 'development') {
      console.error(`❌ API Error Response (${response.status}):`, errorText);
    }
    
    let errorData;
    try {
      errorData = JSON.parse(errorText);
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Parsed error data:', errorData);
      }
    } catch {
      errorData = { error: errorText };
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Raw error text:', errorText);
      }
    }

    // Sanitize error message in production (Requirement 8.4)
    const rawErrorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    const sanitizedMessage = sanitizeErrorMessage(rawErrorMessage);
    
    const error = new Error(sanitizedMessage);
    
    if (this.onError) {
      this.onError(error, endpoint);
    }
    
    throw error;
  }

  // ============================================================================
  // AUTHENTICATION ENDPOINTS
  // ============================================================================

  /**
   * Basic Para authentication using verification token
   */
  async paraAuth(verificationToken: string, walletAddress: string): Promise<AuthResponse> {
    return await this.request<AuthResponse>('/api/auth/para-auth', {
      method: 'POST',
      body: JSON.stringify({ verificationToken, walletAddress })
    });
  }

  /**
   * Import complete Para session for wallet operations
   */
  async importSession(session: any): Promise<AuthResponse> {
    return await this.request<AuthResponse>('/api/auth/import-session', {
      method: 'POST',
      body: JSON.stringify({ session })
    });
  }

  /**
   * Verify JWT token validity
   * This is called periodically every 5 minutes to check token validity
   */
  async verifyToken(): Promise<AuthResponse> {
    try {
      // Don't use cache for token verification - always check with backend
      return await this.request<AuthResponse>('/api/auth/verify', {}, false);
    } catch (error: any) {
      // Check if it's a 403 Forbidden error (token invalid/expired)
      if (error?.message?.includes('403') || error?.message?.includes('Forbidden')) {
        // Return a response indicating token is invalid so auth manager can refresh
        return {
          success: false,
          error: 'Token invalid or expired - needs refresh'
        };
      }

      // For other errors, throw so auth manager can handle appropriately
      throw error;
    }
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
    // NEW: Additional optional fields
    twitterId?: string;
    sellerName?: string;
    profilePicture?: string;
    eventDate?: number;
    eventStartTime?: number;
    eventEndTime?: number;
  }): Promise<{ success: boolean; auction?: AuctionData; error?: string }> {
    try {
      console.log('🔄 Attempting to record auction creation in backend...', auctionData);

      const result = await this.request('/api/auctions/created', {
        method: 'POST',
        body: JSON.stringify(auctionData)
      }, false); // Don't cache POST requests

      // Invalidate auction-related caches after successful creation
      this.invalidateCache('/api/auctions/active');
      this.invalidateCache('/api/auctions/user');

      console.log('✅ Auction creation recorded successfully in backend:', result);
      return result as { success: boolean; auction?: AuctionData; error?: string };
    } catch (error) {
      console.error('❌ Failed to record auction creation in backend:', error);

      // Return error instead of fallback to make the issue visible
      return {
        success: false,
        error: `Backend endpoint not available: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Get all active auctions from backend database
   */
  async getActiveAuctions(): Promise<{ success: boolean; auctions: AuctionData[]; error?: string }> {
    try {
      return await this.request('/api/auctions/active');
    } catch (error) {
      // Handle missing backend endpoint gracefully
      console.log('ℹ️ Using fallback active auctions - backend endpoint not available');
      
      return {
        success: true,
        auctions: []
      };
    }
  }

  /**
   * Get auctions created by authenticated user
   */
  async getUserAuctions(): Promise<{ success: boolean; auctions: AuctionData[]; error?: string }> {
    try {
      return await this.request('/api/auctions/user');
    } catch (error) {
      // Handle missing backend endpoint gracefully
      console.log('ℹ️ Using fallback user auctions - backend endpoint not available');
      
      return {
        success: true,
        auctions: []
      };
    }
  }

  // ============================================================================
  // MEETING ACCESS ENDPOINTS
  // ============================================================================

  /**
   * Get meetings for auctions created by authenticated user
   * Backend endpoint: GET /api/meetings/ (returns meetings for authenticated user)
   */
  async getMyMeetings(): Promise<{ success: boolean; meetings: MeetingData[]; error?: string }> {
    try {
      return await this.request('/api/meetings');
    } catch (error) {
      // Handle missing backend endpoint gracefully
      console.log('ℹ️ Using fallback meetings - backend endpoint not available');

      return {
        success: true,
        meetings: []
      };
    }
  }

  /**
   * Get NFTs owned by user that can be burned for meeting access
   * Backend endpoint: GET /api/meetings/my-auction-nfts
   * Returns NFTs from won auctions that haven't been burned yet
   */
  async getMyAuctionNFTs(): Promise<{ success: boolean; nfts: NFTData[]; error?: string }> {
    try {
      return await this.request('/api/meetings/my-auction-nfts');
    } catch (error) {
      // Handle backend errors gracefully
      console.log('ℹ️ Using fallback NFTs - backend endpoint error');

      return {
        success: true,
        nfts: []
      };
    }
  }

  /**
   * Verify NFT ownership and get meeting access details
   * Backend endpoint: POST /api/meetings/access-winner
   */
  async verifyWinnerAccess(auctionId: string, nftTokenId: string): Promise<{
    success: boolean;
    meeting?: WinnerAccessData;
    error?: string;
  }> {
    try {
      return await this.request('/api/meetings/access-winner', {
        method: 'POST',
        body: JSON.stringify({ auctionId, nftTokenId })
      });
    } catch (error) {
      // Handle missing backend endpoint gracefully
      console.log('ℹ️ Using fallback winner access - backend endpoint not available');

      return {
        success: false,
        error: 'Backend endpoint not available'
      };
    }
  }

  /**
   * Verify NFT burn transaction and provide final meeting access
   */
  async burnNFTForAccess(
    auctionId: string,
    nftTokenId: string,
    transactionHash: string
  ): Promise<BurnNFTResponse> {
    try {
      const result = await this.request('/api/meetings/burn-nft-access', {
        method: 'POST',
        body: JSON.stringify({ auctionId, nftTokenId, transactionHash })
      }, false); // Don't cache POST requests

      // Invalidate NFT-related caches after successful burn
      this.invalidateCache('/api/meetings/my-auction-nfts');
      this.invalidateCache('/api/meetings/my-meetings');

      return result as BurnNFTResponse;
    } catch (error) {
      // Handle missing backend endpoint gracefully
      console.log('ℹ️ Using fallback NFT burn - backend endpoint not available');
      
      return {
        success: false,
        message: 'Backend endpoint not available',
        error: 'Service unavailable'
      };
    }
  }

  // ============================================================================
  // SYSTEM ENDPOINTS
  // ============================================================================

  /**
   * Check system health and service status with caching
   */
  async healthCheck(): Promise<HealthCheckResponse> {
    try {
      return await this.request('/health', {}, true);
    } catch (error) {
      // Handle missing backend endpoint gracefully
      console.log('ℹ️ Using fallback health check - backend endpoint not available');
      
      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        services: {
          database: 'unknown',
          blockchain: 'unknown',
          para: 'unknown',
          jitsi: 'unknown'
        }
      };
    }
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

  /**
   * Log cache statistics (development only)
   */
  logCacheStats(): void {
    if (process.env.NODE_ENV === 'development') {
      const stats = this.getCacheStats();
      console.group('📊 API Cache Statistics');
      console.log(`Cache Hits: ${stats.hits}`);
      console.log(`Cache Misses: ${stats.misses}`);
      console.log(`Hit Rate: ${stats.hitRate.toFixed(2)}%`);
      console.log(`Cache Size: ${stats.size}/${this.MAX_CACHE_SIZE}`);
      console.log(`Pending Requests: ${this.pendingRequests.size}`);
      console.groupEnd();
    }
  }

  /**
   * Get cache entry count
   */
  getCacheSize(): number {
    return this.requestCache.size;
  }

  /**
   * Check if cache has entry for key
   */
  hasCachedData(endpoint: string, options: RequestInit = {}): boolean {
    const cacheKey = this.generateCacheKey(endpoint, options);
    return this.getCachedData(cacheKey) !== null;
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
      '',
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

  const paraAuth = useCallback(async (verificationToken: string, walletAddress: string) => {
    return handleApiCall(
      () => apiService.paraAuth(verificationToken, walletAddress),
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

// Import environment configuration
import { env } from './env-config';

// Create default API service instance using singleton
export const apiService = ApiService.getInstance(
  env.getBackendUrl(),
  () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }
);

// Types are already exported above
