/**
 * Security Utilities for Authentication System
 * 
 * Provides security hardening features including:
 * - Token storage audit and validation
 * - Token rotation strategy
 * - CSRF protection considerations
 * - Error message sanitization
 * - Security best practices enforcement
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
 */

// ============================================================================
// Types and Interfaces
// ============================================================================

export interface TokenMetadata {
  token: string;
  issuedAt: number;
  expiresAt: number;
  rotationDue: boolean;
  isValid: boolean;
  userId?: string;
  walletAddress?: string;
}

export interface SecurityAuditResult {
  passed: boolean;
  issues: SecurityIssue[];
  recommendations: string[];
  timestamp: string;
}

export interface SecurityIssue {
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'token' | 'storage' | 'network' | 'validation';
  message: string;
  recommendation: string;
}

export interface TokenRotationConfig {
  enabled: boolean;
  rotationInterval: number; // milliseconds
  gracePeriod: number; // milliseconds
  maxTokenAge: number; // milliseconds
}

// ============================================================================
// Constants
// ============================================================================

const SECURITY_CONSTANTS = {
  // Token rotation settings (Requirement 8.1, 8.2)
  TOKEN_ROTATION_INTERVAL: 12 * 60 * 60 * 1000, // 12 hours
  TOKEN_GRACE_PERIOD: 5 * 60 * 1000, // 5 minutes
  MAX_TOKEN_AGE: 24 * 60 * 60 * 1000, // 24 hours
  
  // Storage keys
  TOKEN_KEY: 'auth_token',
  TOKEN_METADATA_KEY: 'auth_token_metadata',
  TOKEN_ROTATION_KEY: 'token_rotation_timestamp',
  
  // Security headers
  CSRF_HEADER: 'X-CSRF-Token',
  
  // Sensitive data patterns to sanitize
  SENSITIVE_PATTERNS: [
    /Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi, // JWT tokens
    /0x[a-fA-F0-9]{40}/g, // Ethereum addresses (partial)
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, // Email addresses
    /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, // Phone numbers
  ],
} as const;

// ============================================================================
// Token Storage Audit (Requirement 8.1)
// ============================================================================

export class TokenStorageAuditor {
  private static instance: TokenStorageAuditor;

  private constructor() {}

  public static getInstance(): TokenStorageAuditor {
    if (!TokenStorageAuditor.instance) {
      TokenStorageAuditor.instance = new TokenStorageAuditor();
    }
    return TokenStorageAuditor.instance;
  }

  /**
   * Audit token storage mechanisms
   * Checks for security issues in how tokens are stored
   */
  public auditTokenStorage(): SecurityAuditResult {
    const issues: SecurityIssue[] = [];
    const recommendations: string[] = [];

    // Check 1: Verify localStorage is available and secure
    if (typeof window === 'undefined' || !window.localStorage) {
      issues.push({
        severity: 'critical',
        category: 'storage',
        message: 'localStorage is not available',
        recommendation: 'Ensure application runs in a browser environment with localStorage support',
      });
    }

    // Check 2: Verify token exists and is properly formatted
    const token = this.getStoredToken();
    if (token) {
      const tokenValidation = this.validateTokenFormat(token);
      if (!tokenValidation.isValid) {
        issues.push({
          severity: 'high',
          category: 'token',
          message: `Invalid token format: ${tokenValidation.reason}`,
          recommendation: 'Clear invalid token and re-authenticate',
        });
      }

      // Check 3: Verify token expiration
      const tokenMetadata = this.extractTokenMetadata(token);
      if (tokenMetadata && tokenMetadata.expiresAt < Date.now()) {
        issues.push({
          severity: 'medium',
          category: 'token',
          message: 'Token has expired',
          recommendation: 'Implement automatic token refresh',
        });
      }

      // Check 4: Check token age for rotation
      if (tokenMetadata && this.shouldRotateToken(tokenMetadata)) {
        issues.push({
          severity: 'low',
          category: 'token',
          message: 'Token is due for rotation',
          recommendation: 'Rotate token to maintain security',
        });
      }
    }

    // Check 5: Verify HTTPS in production
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'production') {
      if (window.location.protocol !== 'https:') {
        issues.push({
          severity: 'critical',
          category: 'network',
          message: 'Application not served over HTTPS in production',
          recommendation: 'Always use HTTPS in production to protect tokens in transit',
        });
      }
    }

    // Check 6: Verify no token in URL parameters
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.has('token') || urlParams.has('auth')) {
        issues.push({
          severity: 'high',
          category: 'token',
          message: 'Token found in URL parameters',
          recommendation: 'Never pass tokens in URL parameters - use headers or secure storage',
        });
      }
    }

    // Generate recommendations based on findings
    if (issues.length === 0) {
      recommendations.push('Token storage is secure and follows best practices');
    } else {
      recommendations.push('Address identified security issues immediately');
      recommendations.push('Implement token rotation strategy');
      recommendations.push('Enable HTTPS in production');
      recommendations.push('Regular security audits recommended');
    }

    return {
      passed: issues.filter(i => i.severity === 'critical' || i.severity === 'high').length === 0,
      issues,
      recommendations,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Get stored token from localStorage
   */
  private getStoredToken(): string | null {
    try {
      return localStorage.getItem(SECURITY_CONSTANTS.TOKEN_KEY);
    } catch {
      return null;
    }
  }

  /**
   * Validate token format (JWT structure)
   */
  private validateTokenFormat(token: string): { isValid: boolean; reason?: string } {
    if (!token || typeof token !== 'string') {
      return { isValid: false, reason: 'Token is empty or not a string' };
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      return { isValid: false, reason: 'Token does not have 3 parts (header.payload.signature)' };
    }

    try {
      // Validate base64 encoding of header and payload
      atob(parts[0]);
      atob(parts[1]);
      return { isValid: true };
    } catch {
      return { isValid: false, reason: 'Token parts are not valid base64' };
    }
  }

  /**
   * Extract metadata from JWT token
   */
  private extractTokenMetadata(token: string): TokenMetadata | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;

      const payload = JSON.parse(atob(parts[1]));
      
      return {
        token,
        issuedAt: payload.iat ? payload.iat * 1000 : 0,
        expiresAt: payload.exp ? payload.exp * 1000 : 0,
        rotationDue: false,
        isValid: payload.exp ? payload.exp * 1000 > Date.now() : false,
        userId: payload.sub || payload.userId,
        walletAddress: payload.walletAddress,
      };
    } catch {
      return null;
    }
  }

  /**
   * Check if token should be rotated
   */
  private shouldRotateToken(metadata: TokenMetadata): boolean {
    const tokenAge = Date.now() - metadata.issuedAt;
    return tokenAge > SECURITY_CONSTANTS.TOKEN_ROTATION_INTERVAL;
  }

  /**
   * Get detailed token information for debugging (development only)
   */
  public getTokenInfo(): TokenMetadata | null {
    if (process.env.NODE_ENV !== 'development') {
      return null;
    }

    const token = this.getStoredToken();
    if (!token) return null;

    return this.extractTokenMetadata(token);
  }
}

// ============================================================================
// Token Rotation Manager (Requirement 8.2)
// ============================================================================

export class TokenRotationManager {
  private static instance: TokenRotationManager;
  private config: TokenRotationConfig;
  private rotationCallback?: (oldToken: string) => Promise<string | null>;

  private constructor() {
    this.config = {
      enabled: true,
      rotationInterval: SECURITY_CONSTANTS.TOKEN_ROTATION_INTERVAL,
      gracePeriod: SECURITY_CONSTANTS.TOKEN_GRACE_PERIOD,
      maxTokenAge: SECURITY_CONSTANTS.MAX_TOKEN_AGE,
    };
  }

  public static getInstance(): TokenRotationManager {
    if (!TokenRotationManager.instance) {
      TokenRotationManager.instance = new TokenRotationManager();
    }
    return TokenRotationManager.instance;
  }

  /**
   * Configure token rotation settings
   */
  public configure(config: Partial<TokenRotationConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Set callback for token rotation
   * This callback should handle the actual token refresh with the backend
   */
  public setRotationCallback(callback: (oldToken: string) => Promise<string | null>): void {
    this.rotationCallback = callback;
  }

  /**
   * Check if token needs rotation
   */
  public needsRotation(token: string): boolean {
    if (!this.config.enabled) return false;

    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;

      const payload = JSON.parse(atob(parts[1]));
      const issuedAt = payload.iat ? payload.iat * 1000 : 0;
      const tokenAge = Date.now() - issuedAt;

      return tokenAge > this.config.rotationInterval;
    } catch {
      return false;
    }
  }

  /**
   * Check if token is within grace period
   */
  public isInGracePeriod(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;

      const payload = JSON.parse(atob(parts[1]));
      const expiresAt = payload.exp ? payload.exp * 1000 : 0;
      const timeUntilExpiry = expiresAt - Date.now();

      return timeUntilExpiry > 0 && timeUntilExpiry <= this.config.gracePeriod;
    } catch {
      return false;
    }
  }

  /**
   * Attempt to rotate token
   */
  public async rotateToken(currentToken: string): Promise<string | null> {
    if (!this.config.enabled) {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Token rotation is disabled');
      }
      return null;
    }

    if (!this.rotationCallback) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ Token rotation callback not set');
      }
      return null;
    }

    try {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔄 Rotating token...');
      }

      const newToken = await this.rotationCallback(currentToken);
      
      if (newToken) {
        // Store rotation timestamp
        this.recordRotation();
        
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ Token rotated successfully');
        }
      }

      return newToken;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Token rotation failed:', error);
      }
      return null;
    }
  }

  /**
   * Record token rotation timestamp
   */
  private recordRotation(): void {
    try {
      localStorage.setItem(
        SECURITY_CONSTANTS.TOKEN_ROTATION_KEY,
        Date.now().toString()
      );
    } catch {
      // Silently fail
    }
  }

  /**
   * Get last rotation timestamp
   */
  public getLastRotation(): number | null {
    try {
      const timestamp = localStorage.getItem(SECURITY_CONSTANTS.TOKEN_ROTATION_KEY);
      return timestamp ? parseInt(timestamp, 10) : null;
    } catch {
      return null;
    }
  }
}

// ============================================================================
// CSRF Protection (Requirement 8.3)
// ============================================================================

export class CSRFProtection {
  private static instance: CSRFProtection;
  private csrfToken: string | null = null;

  private constructor() {
    this.initializeCSRFToken();
  }

  public static getInstance(): CSRFProtection {
    if (!CSRFProtection.instance) {
      CSRFProtection.instance = new CSRFProtection();
    }
    return CSRFProtection.instance;
  }

  /**
   * Initialize CSRF token
   * In a real implementation, this would be fetched from the server
   */
  private initializeCSRFToken(): void {
    // Check if token exists in meta tag (common pattern)
    if (typeof document !== 'undefined') {
      const metaTag = document.querySelector('meta[name="csrf-token"]');
      if (metaTag) {
        this.csrfToken = metaTag.getAttribute('content');
      }
    }

    // Generate client-side token if not provided by server
    // Note: This is a fallback - server-side CSRF tokens are preferred
    if (!this.csrfToken) {
      this.csrfToken = this.generateCSRFToken();
    }
  }

  /**
   * Generate a CSRF token
   */
  private generateCSRFToken(): string {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Get CSRF token for requests
   */
  public getCSRFToken(): string | null {
    return this.csrfToken;
  }

  /**
   * Add CSRF token to request headers
   */
  public addCSRFHeader(headers: HeadersInit = {}): HeadersInit {
    if (this.csrfToken) {
      return {
        ...headers,
        [SECURITY_CONSTANTS.CSRF_HEADER]: this.csrfToken,
      };
    }
    return headers;
  }

  /**
   * Validate CSRF token (for form submissions)
   */
  public validateCSRFToken(token: string): boolean {
    return token === this.csrfToken;
  }

  /**
   * Refresh CSRF token
   */
  public refreshCSRFToken(): void {
    this.csrfToken = this.generateCSRFToken();
  }
}

// ============================================================================
// Error Message Sanitizer (Requirement 8.4)
// ============================================================================

export class ErrorMessageSanitizer {
  private static instance: ErrorMessageSanitizer;

  private constructor() {}

  public static getInstance(): ErrorMessageSanitizer {
    if (!ErrorMessageSanitizer.instance) {
      ErrorMessageSanitizer.instance = new ErrorMessageSanitizer();
    }
    return ErrorMessageSanitizer.instance;
  }

  /**
   * Sanitize error message for production
   * Removes sensitive information like tokens, addresses, emails
   */
  public sanitize(message: string, isProduction: boolean = process.env.NODE_ENV === 'production'): string {
    if (!isProduction) {
      // In development, return full error message
      return message;
    }

    let sanitized = message;

    // Remove sensitive patterns
    SECURITY_CONSTANTS.SENSITIVE_PATTERNS.forEach(pattern => {
      sanitized = sanitized.replace(pattern, '[REDACTED]');
    });

    // Remove stack traces in production
    const stackTraceIndex = sanitized.indexOf('\n    at ');
    if (stackTraceIndex !== -1) {
      sanitized = sanitized.substring(0, stackTraceIndex);
    }

    // Generic error messages for common issues
    const genericMessages: Record<string, string> = {
      'token': 'Authentication error. Please try logging in again.',
      'unauthorized': 'You are not authorized to perform this action.',
      'forbidden': 'Access denied.',
      'network': 'Network error. Please check your connection.',
      'server': 'Server error. Please try again later.',
    };

    // Replace with generic message if it contains sensitive keywords
    for (const [keyword, genericMessage] of Object.entries(genericMessages)) {
      if (sanitized.toLowerCase().includes(keyword)) {
        return genericMessage;
      }
    }

    return sanitized;
  }

  /**
   * Sanitize error object for logging
   */
  public sanitizeError(error: Error, isProduction: boolean = process.env.NODE_ENV === 'production'): Error {
    const sanitizedMessage = this.sanitize(error.message, isProduction);
    const sanitizedError = new Error(sanitizedMessage);
    sanitizedError.name = error.name;
    
    if (!isProduction) {
      sanitizedError.stack = error.stack;
    }
    
    return sanitizedError;
  }

  /**
   * Check if message contains sensitive information
   */
  public containsSensitiveInfo(message: string): boolean {
    return SECURITY_CONSTANTS.SENSITIVE_PATTERNS.some(pattern => pattern.test(message));
  }
}

// ============================================================================
// Security Best Practices Validator (Requirement 8.5)
// ============================================================================

export class SecurityBestPractices {
  private static instance: SecurityBestPractices;

  private constructor() {}

  public static getInstance(): SecurityBestPractices {
    if (!SecurityBestPractices.instance) {
      SecurityBestPractices.instance = new SecurityBestPractices();
    }
    return SecurityBestPractices.instance;
  }

  /**
   * Run comprehensive security audit
   */
  public runSecurityAudit(): SecurityAuditResult {
    const issues: SecurityIssue[] = [];
    const recommendations: string[] = [];

    // Run all security checks
    const tokenAudit = TokenStorageAuditor.getInstance().auditTokenStorage();
    issues.push(...tokenAudit.issues);
    recommendations.push(...tokenAudit.recommendations);

    // Check environment configuration
    this.auditEnvironmentConfig(issues, recommendations);

    // Check network security
    this.auditNetworkSecurity(issues, recommendations);

    // Check data validation
    this.auditDataValidation(issues, recommendations);

    return {
      passed: issues.filter(i => i.severity === 'critical' || i.severity === 'high').length === 0,
      issues,
      recommendations: [...new Set(recommendations)], // Remove duplicates
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Audit environment configuration
   */
  private auditEnvironmentConfig(issues: SecurityIssue[], recommendations: string[]): void {
    // Check if running in production mode
    if (process.env.NODE_ENV === 'production') {
      // Verify no debug flags are enabled
      if (process.env.DEBUG === 'true') {
        issues.push({
          severity: 'high',
          category: 'validation',
          message: 'Debug mode enabled in production',
          recommendation: 'Disable debug mode in production',
        });
      }

      // Verify console logging is minimal
      recommendations.push('Minimize console logging in production');
      recommendations.push('Use proper logging service for production errors');
    }
  }

  /**
   * Audit network security
   */
  private auditNetworkSecurity(issues: SecurityIssue[], recommendations: string[]): void {
    if (typeof window !== 'undefined') {
      // Check HTTPS
      if (process.env.NODE_ENV === 'production' && window.location.protocol !== 'https:') {
        issues.push({
          severity: 'critical',
          category: 'network',
          message: 'Application not served over HTTPS',
          recommendation: 'Always use HTTPS in production',
        });
      }

      // Check for mixed content
      if (window.location.protocol === 'https:') {
        recommendations.push('Ensure all resources are loaded over HTTPS');
      }
    }

    recommendations.push('Implement Content Security Policy (CSP) headers');
    recommendations.push('Use Subresource Integrity (SRI) for external scripts');
  }

  /**
   * Audit data validation
   */
  private auditDataValidation(issues: SecurityIssue[], recommendations: string[]): void {
    recommendations.push('Validate all user inputs on both client and server');
    recommendations.push('Sanitize data before displaying to prevent XSS');
    recommendations.push('Use parameterized queries to prevent SQL injection');
    recommendations.push('Implement rate limiting on authentication endpoints');
  }

  /**
   * Get security recommendations for developers
   */
  public getSecurityGuidelines(): string[] {
    return [
      '1. Token Security:',
      '   - Store tokens in localStorage (httpOnly cookies not available for client-side)',
      '   - Validate token expiration before each request',
      '   - Implement token rotation every 12 hours',
      '   - Clear tokens immediately on logout',
      '',
      '2. Network Security:',
      '   - Always use HTTPS in production',
      '   - Implement CSRF protection for state-changing operations',
      '   - Add security headers (CSP, X-Frame-Options, etc.)',
      '   - Validate SSL certificates',
      '',
      '3. Error Handling:',
      '   - Sanitize error messages in production',
      '   - Never expose sensitive data in errors',
      '   - Log detailed errors server-side only',
      '   - Use generic error messages for users',
      '',
      '4. Data Validation:',
      '   - Validate all inputs on client and server',
      '   - Sanitize data before display',
      '   - Use TypeScript for type safety',
      '   - Implement rate limiting',
      '',
      '5. Authentication:',
      '   - Implement multi-factor authentication where possible',
      '   - Use secure password hashing (bcrypt, argon2)',
      '   - Implement account lockout after failed attempts',
      '   - Monitor for suspicious authentication patterns',
    ];
  }
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Run security audit
 */
export function runSecurityAudit(): SecurityAuditResult {
  return SecurityBestPractices.getInstance().runSecurityAudit();
}

/**
 * Sanitize error message
 */
export function sanitizeErrorMessage(message: string): string {
  return ErrorMessageSanitizer.getInstance().sanitize(message);
}

/**
 * Sanitize error object
 */
export function sanitizeError(error: Error): Error {
  return ErrorMessageSanitizer.getInstance().sanitizeError(error);
}

/**
 * Get CSRF token
 */
export function getCSRFToken(): string | null {
  return CSRFProtection.getInstance().getCSRFToken();
}

/**
 * Add CSRF header to request
 */
export function addCSRFHeader(headers: HeadersInit = {}): HeadersInit {
  return CSRFProtection.getInstance().addCSRFHeader(headers);
}

/**
 * Check if token needs rotation
 */
export function needsTokenRotation(token: string): boolean {
  return TokenRotationManager.getInstance().needsRotation(token);
}

/**
 * Rotate token
 */
export async function rotateToken(currentToken: string): Promise<string | null> {
  return TokenRotationManager.getInstance().rotateToken(currentToken);
}

// ============================================================================
// Export Singleton Instances
// ============================================================================

export const tokenStorageAuditor = TokenStorageAuditor.getInstance();
export const tokenRotationManager = TokenRotationManager.getInstance();
export const csrfProtection = CSRFProtection.getInstance();
export const errorMessageSanitizer = ErrorMessageSanitizer.getInstance();
export const securityBestPractices = SecurityBestPractices.getInstance();
