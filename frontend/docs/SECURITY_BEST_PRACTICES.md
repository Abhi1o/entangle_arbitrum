# Security Best Practices

This document outlines the security measures implemented in the authentication system and provides guidelines for maintaining security.

## Overview

The authentication system implements comprehensive security hardening including:
- Token storage audit and validation
- Token rotation strategy
- CSRF protection
- Error message sanitization
- Security best practices enforcement

## Token Security (Requirement 8.1, 8.2)

### Token Storage

**Current Implementation:**
- Tokens are stored in `localStorage` (client-side storage)
- Token format is validated before storage
- Token expiration is checked before each use
- Tokens are cleared immediately on logout

**Why localStorage?**
- `httpOnly` cookies are not accessible from client-side JavaScript
- Our application requires client-side access to tokens for API calls
- We implement additional security measures to mitigate localStorage risks

**Security Measures:**
1. **Token Validation**: All tokens are validated for proper JWT format
2. **Expiration Checking**: Token expiration is verified locally before API calls
3. **Secure Transmission**: All API calls use HTTPS in production
4. **Immediate Cleanup**: Tokens are cleared on logout and when invalid

### Token Rotation Strategy

**Implementation:**
- Tokens are automatically rotated every 12 hours
- Grace period of 5 minutes for token transitions
- Maximum token age of 24 hours enforced
- Automatic refresh when rotation is due

**How It Works:**
```typescript
// Token rotation is checked during periodic verification
if (tokenRotationManager.needsRotation(existingToken)) {
  const newToken = await tokenRotationManager.rotateToken(existingToken);
  if (newToken) {
    sessionManager.setAuthToken(newToken);
  }
}
```

**Configuration:**
```typescript
tokenRotationManager.configure({
  enabled: true,
  rotationInterval: 12 * 60 * 60 * 1000, // 12 hours
  gracePeriod: 5 * 60 * 1000, // 5 minutes
  maxTokenAge: 24 * 60 * 60 * 1000, // 24 hours
});
```

## CSRF Protection (Requirement 8.3)

### Implementation

**CSRF Token Generation:**
- CSRF tokens are generated using cryptographically secure random values
- Tokens are included in all state-changing requests (POST, PUT, DELETE)
- GET and HEAD requests do not require CSRF tokens

**Usage:**
```typescript
// CSRF token is automatically added to headers for state-changing operations
const headers = csrfProtection.addCSRFHeader({
  'Content-Type': 'application/json',
});
```

**Server-Side Validation:**
The backend should validate CSRF tokens for all state-changing operations:
1. Check for `X-CSRF-Token` header
2. Validate token matches the session
3. Reject requests with invalid or missing tokens

## Error Message Sanitization (Requirement 8.4)

### Production Error Handling

**Sensitive Data Removal:**
All error messages are sanitized in production to remove:
- JWT tokens (Bearer tokens)
- Wallet addresses (partially redacted)
- Email addresses
- Phone numbers
- Stack traces

**Example:**
```typescript
// Development error:
"Authentication failed: Invalid token Bearer eyJhbGc..."

// Production error:
"Authentication error. Please try logging in again."
```

**Implementation:**
```typescript
// Automatic sanitization in error logger
errorLogger.logError(error, 'Component', context);
// In production, sensitive data is automatically redacted
```

### Error Categories

**Generic Messages by Category:**
- `token`: "Authentication error. Please try logging in again."
- `unauthorized`: "You are not authorized to perform this action."
- `forbidden`: "Access denied."
- `network`: "Network error. Please check your connection."
- `server`: "Server error. Please try again later."

## Security Audit (Requirement 8.1, 8.5)

### Automated Security Checks

The system performs automated security audits on:
1. Token storage mechanisms
2. Token format and validity
3. Token expiration and rotation
4. HTTPS usage in production
5. URL parameter security
6. Environment configuration

**Running Security Audit:**
```typescript
import { runSecurityAudit } from '@/lib/security-utils';

const auditResult = runSecurityAudit();
console.log('Security Audit:', auditResult);
```

**Audit Results:**
```typescript
interface SecurityAuditResult {
  passed: boolean;
  issues: SecurityIssue[];
  recommendations: string[];
  timestamp: string;
}
```

### Security Issues Severity

- **Critical**: Must be fixed immediately (e.g., no HTTPS in production)
- **High**: Should be fixed soon (e.g., invalid token format)
- **Medium**: Should be addressed (e.g., token expired)
- **Low**: Nice to have (e.g., token due for rotation)

## Network Security (Requirement 8.5)

### HTTPS Enforcement

**Production Requirements:**
- All traffic must use HTTPS
- Mixed content is not allowed
- SSL certificates must be valid

**Implementation:**
```typescript
// Automatic check in security audit
if (process.env.NODE_ENV === 'production' && window.location.protocol !== 'https:') {
  // Critical security issue logged
}
```

### Security Headers

**Recommended Headers:**
```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

## Data Validation (Requirement 8.5)

### Input Validation

**Client-Side:**
- All user inputs are validated before submission
- TypeScript provides type safety
- Form validation prevents invalid data

**Server-Side:**
- All inputs must be validated on the server
- Never trust client-side validation alone
- Use parameterized queries to prevent SQL injection

### Output Sanitization

**XSS Prevention:**
- All user-generated content is sanitized before display
- React automatically escapes JSX content
- Use `dangerouslySetInnerHTML` only when necessary and with sanitization

## Authentication Best Practices (Requirement 8.5)

### Password Security (Backend)

**Hashing:**
- Use bcrypt or argon2 for password hashing
- Never store passwords in plain text
- Use appropriate salt rounds (10-12 for bcrypt)

**Example:**
```typescript
// Backend implementation
const hashedPassword = await bcrypt.hash(password, 12);
```

### Account Security

**Recommendations:**
1. Implement rate limiting on authentication endpoints
2. Add account lockout after failed attempts (5-10 attempts)
3. Monitor for suspicious authentication patterns
4. Implement multi-factor authentication where possible
5. Use secure session management

### Token Management

**Best Practices:**
1. Keep tokens short-lived (24 hours maximum)
2. Implement token rotation (12 hours recommended)
3. Clear tokens on logout
4. Validate tokens on every request
5. Use secure token generation (cryptographically random)

## Monitoring and Logging (Requirement 8.5)

### Production Monitoring

**Recommended Services:**
- **Sentry**: Error tracking and monitoring
- **LogRocket**: Session replay and debugging
- **Custom Analytics**: Performance and security metrics

**Integration:**
```typescript
// Configure in error-logger.ts
errorLogger.updateConfig({
  enableProductionLogging: true,
  sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  logRocketAppId: process.env.NEXT_PUBLIC_LOGROCKET_APP_ID,
});
```

### Security Metrics

**Track:**
1. Failed authentication attempts
2. Token validation failures
3. CSRF token mismatches
4. Suspicious activity patterns
5. API error rates

## Development Guidelines

### Security Checklist

**Before Deployment:**
- [ ] All API calls use HTTPS
- [ ] Tokens are validated before use
- [ ] Error messages are sanitized
- [ ] CSRF protection is enabled
- [ ] Security audit passes
- [ ] No sensitive data in logs
- [ ] Token rotation is configured
- [ ] Rate limiting is implemented
- [ ] Security headers are set
- [ ] Input validation is complete

### Code Review Focus

**Security Review Points:**
1. Token handling and storage
2. Error message content
3. Input validation
4. Output sanitization
5. Authentication flows
6. Authorization checks
7. Sensitive data handling
8. Logging practices

## Incident Response

### Security Incident Procedure

**If a security issue is discovered:**

1. **Immediate Actions:**
   - Assess the severity and scope
   - Contain the issue if possible
   - Document the incident

2. **Investigation:**
   - Review logs and audit trails
   - Identify affected users
   - Determine root cause

3. **Remediation:**
   - Fix the vulnerability
   - Deploy the fix
   - Verify the fix works

4. **Communication:**
   - Notify affected users if necessary
   - Update security documentation
   - Conduct post-mortem

5. **Prevention:**
   - Update security practices
   - Add automated checks
   - Train team members

## Resources

### Security Tools

- **Token Auditor**: `tokenStorageAuditor.auditTokenStorage()`
- **Token Rotation**: `tokenRotationManager.rotateToken(token)`
- **CSRF Protection**: `csrfProtection.addCSRFHeader(headers)`
- **Error Sanitization**: `sanitizeErrorMessage(message)`
- **Security Audit**: `runSecurityAudit()`

### Documentation

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)

## Contact

For security concerns or to report vulnerabilities, please contact the security team immediately.

**Remember:** Security is everyone's responsibility. Always think about security implications when writing code.
