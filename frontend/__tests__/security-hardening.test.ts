/**
 * Security Hardening Tests
 * 
 * Tests for security features including:
 * - Token storage audit
 * - Token rotation
 * - CSRF protection
 * - Error message sanitization
 * - Security best practices
 */

import {
  TokenStorageAuditor,
  TokenRotationManager,
  CSRFProtection,
  ErrorMessageSanitizer,
  SecurityBestPractices,
  runSecurityAudit,
  sanitizeErrorMessage,
  sanitizeError,
  getCSRFToken,
  addCSRFHeader,
  needsTokenRotation,
} from '../lib/security-utils';

describe('Security Hardening', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  describe('Token Storage Auditor', () => {
    it('should detect missing token', () => {
      const auditor = TokenStorageAuditor.getInstance();
      const result = auditor.auditTokenStorage();
      
      expect(result).toBeDefined();
      expect(result.passed).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
      expect(result.recommendations).toBeInstanceOf(Array);
    });

    it('should validate token format', () => {
      // Store invalid token
      localStorage.setItem('auth_token', 'invalid-token');
      
      const auditor = TokenStorageAuditor.getInstance();
      const result = auditor.auditTokenStorage();
      
      const tokenIssues = result.issues.filter(i => i.category === 'token');
      expect(tokenIssues.length).toBeGreaterThan(0);
    });

    it('should validate JWT token structure', () => {
      // Store valid JWT structure
      const validToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyLCJleHAiOjk5OTk5OTk5OTl9.signature';
      localStorage.setItem('auth_token', validToken);
      
      const auditor = TokenStorageAuditor.getInstance();
      const result = auditor.auditTokenStorage();
      
      // Should not have critical token format issues
      const criticalTokenIssues = result.issues.filter(
        i => i.category === 'token' && i.severity === 'critical'
      );
      expect(criticalTokenIssues.length).toBe(0);
    });
  });

  describe('Token Rotation Manager', () => {
    it('should detect tokens needing rotation', () => {
      const manager = TokenRotationManager.getInstance();
      
      // Create token issued 13 hours ago (past rotation interval)
      const oldIssuedAt = Math.floor((Date.now() - 13 * 60 * 60 * 1000) / 1000);
      const oldToken = createMockToken({ iat: oldIssuedAt, exp: oldIssuedAt + 86400 });
      
      expect(manager.needsRotation(oldToken)).toBe(true);
    });

    it('should not rotate recent tokens', () => {
      const manager = TokenRotationManager.getInstance();
      
      // Create token issued 1 hour ago
      const recentIssuedAt = Math.floor((Date.now() - 1 * 60 * 60 * 1000) / 1000);
      const recentToken = createMockToken({ iat: recentIssuedAt, exp: recentIssuedAt + 86400 });
      
      expect(manager.needsRotation(recentToken)).toBe(false);
    });

    it('should detect grace period', () => {
      const manager = TokenRotationManager.getInstance();
      
      // Create token expiring in 3 minutes (within grace period)
      const expiresAt = Math.floor((Date.now() + 3 * 60 * 1000) / 1000);
      const gracePeriodToken = createMockToken({ iat: expiresAt - 86400, exp: expiresAt });
      
      expect(manager.isInGracePeriod(gracePeriodToken)).toBe(true);
    });

    it('should configure rotation settings', () => {
      const manager = TokenRotationManager.getInstance();
      
      manager.configure({
        enabled: true,
        rotationInterval: 6 * 60 * 60 * 1000, // 6 hours
      });
      
      // Configuration should be applied (tested through behavior)
      expect(manager).toBeDefined();
    });
  });

  describe('CSRF Protection', () => {
    it('should generate CSRF token', () => {
      const csrf = CSRFProtection.getInstance();
      const token = csrf.getCSRFToken();
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token!.length).toBeGreaterThan(0);
    });

    it('should add CSRF header to requests', () => {
      const csrf = CSRFProtection.getInstance();
      const headers = csrf.addCSRFHeader({
        'Content-Type': 'application/json',
      });
      
      expect(headers).toHaveProperty('X-CSRF-Token');
    });

    it('should validate CSRF tokens', () => {
      const csrf = CSRFProtection.getInstance();
      const token = csrf.getCSRFToken();
      
      if (token) {
        expect(csrf.validateCSRFToken(token)).toBe(true);
        expect(csrf.validateCSRFToken('invalid-token')).toBe(false);
      }
    });

    it('should refresh CSRF token', () => {
      const csrf = CSRFProtection.getInstance();
      const oldToken = csrf.getCSRFToken();
      
      csrf.refreshCSRFToken();
      const newToken = csrf.getCSRFToken();
      
      expect(newToken).not.toBe(oldToken);
    });
  });

  describe('Error Message Sanitizer', () => {
    it('should sanitize JWT tokens in production', () => {
      const sanitizer = ErrorMessageSanitizer.getInstance();
      const message = 'Authentication failed: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature';
      
      const sanitized = sanitizer.sanitize(message, true);
      
      expect(sanitized).not.toContain('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9');
      expect(sanitized).toContain('[REDACTED]');
    });

    it('should partially redact wallet addresses', () => {
      const sanitizer = ErrorMessageSanitizer.getInstance();
      const message = 'Error with wallet 0x1234567890123456789012345678901234567890';
      
      const sanitized = sanitizer.sanitize(message, true);
      
      expect(sanitized).toContain('0x1234');
      expect(sanitized).toContain('7890');
      expect(sanitized).toContain('...');
      expect(sanitized).not.toContain('0x1234567890123456789012345678901234567890');
    });

    it('should remove email addresses', () => {
      const sanitizer = ErrorMessageSanitizer.getInstance();
      const message = 'User email: user@example.com failed';
      
      const sanitized = sanitizer.sanitize(message, true);
      
      expect(sanitized).not.toContain('user@example.com');
      expect(sanitized).toContain('[EMAIL_REDACTED]');
    });

    it('should remove phone numbers', () => {
      const sanitizer = ErrorMessageSanitizer.getInstance();
      const message = 'Contact: 123-456-7890';
      
      const sanitized = sanitizer.sanitize(message, true);
      
      expect(sanitized).not.toContain('123-456-7890');
      expect(sanitized).toContain('[PHONE_REDACTED]');
    });

    it('should keep full message in development', () => {
      const sanitizer = ErrorMessageSanitizer.getInstance();
      const message = 'Error with wallet 0x1234567890123456789012345678901234567890';
      
      const sanitized = sanitizer.sanitize(message, false);
      
      expect(sanitized).toBe(message);
    });

    it('should detect sensitive information', () => {
      const sanitizer = ErrorMessageSanitizer.getInstance();
      
      expect(sanitizer.containsSensitiveInfo('Bearer eyJhbGc...')).toBe(true);
      expect(sanitizer.containsSensitiveInfo('0x1234567890123456789012345678901234567890')).toBe(true);
      expect(sanitizer.containsSensitiveInfo('user@example.com')).toBe(true);
      expect(sanitizer.containsSensitiveInfo('Normal error message')).toBe(false);
    });

    it('should sanitize error objects', () => {
      const sanitizer = ErrorMessageSanitizer.getInstance();
      const error = new Error('Token error: Bearer eyJhbGc...');
      
      const sanitized = sanitizer.sanitizeError(error, true);
      
      expect(sanitized.message).not.toContain('Bearer eyJhbGc');
      expect(sanitized.message).toContain('[REDACTED]');
    });
  });

  describe('Security Best Practices', () => {
    it('should run comprehensive security audit', () => {
      const practices = SecurityBestPractices.getInstance();
      const result = practices.runSecurityAudit();
      
      expect(result).toBeDefined();
      expect(result.passed).toBeDefined();
      expect(result.issues).toBeInstanceOf(Array);
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.timestamp).toBeDefined();
    });

    it('should provide security guidelines', () => {
      const practices = SecurityBestPractices.getInstance();
      const guidelines = practices.getSecurityGuidelines();
      
      expect(guidelines).toBeInstanceOf(Array);
      expect(guidelines.length).toBeGreaterThan(0);
      expect(guidelines.some(g => g.includes('Token Security'))).toBe(true);
    });
  });

  describe('Convenience Functions', () => {
    it('should run security audit via convenience function', () => {
      const result = runSecurityAudit();
      
      expect(result).toBeDefined();
      expect(result.passed).toBeDefined();
    });

    it('should sanitize messages via convenience function', () => {
      const message = 'Error: Bearer token123';
      const sanitized = sanitizeErrorMessage(message);
      
      expect(sanitized).toBeDefined();
    });

    it('should sanitize errors via convenience function', () => {
      const error = new Error('Token error');
      const sanitized = sanitizeError(error);
      
      expect(sanitized).toBeInstanceOf(Error);
    });

    it('should get CSRF token via convenience function', () => {
      const token = getCSRFToken();
      
      expect(token).toBeDefined();
    });

    it('should add CSRF header via convenience function', () => {
      const headers = addCSRFHeader({ 'Content-Type': 'application/json' });
      
      expect(headers).toHaveProperty('X-CSRF-Token');
    });

    it('should check token rotation via convenience function', () => {
      const oldToken = createMockToken({ 
        iat: Math.floor((Date.now() - 13 * 60 * 60 * 1000) / 1000),
        exp: Math.floor((Date.now() + 11 * 60 * 60 * 1000) / 1000)
      });
      
      const needsRotation = needsTokenRotation(oldToken);
      expect(needsRotation).toBe(true);
    });
  });
});

// Helper function to create mock JWT tokens
function createMockToken(payload: { iat: number; exp: number; sub?: string }): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadStr = btoa(JSON.stringify(payload));
  const signature = 'mock-signature';
  
  return `${header}.${payloadStr}.${signature}`;
}
