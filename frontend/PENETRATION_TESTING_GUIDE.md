# NFT Marketplace Penetration Testing Guide

This guide provides instructions for conducting penetration testing on the NFT Marketplace frontend application.

## Overview

Penetration testing helps identify security vulnerabilities before they can be exploited by malicious actors. This guide covers common attack vectors and testing procedures.

## Prerequisites

- Access to testnet deployment
- Test wallet with testnet tokens
- Browser developer tools
- Burp Suite or similar proxy tool (optional)
- Basic understanding of web security

## Testing Categories

## 1. Input Validation Testing

### 1.1 Price Input Manipulation

**Objective:** Test if malicious price inputs can bypass validation

**Test Cases:**
```javascript
// Test negative prices
Input: "-100"
Expected: Rejected with error message

// Test zero price
Input: "0"
Expected: Rejected with error message

// Test extremely large numbers
Input: "999999999999999999999999999999"
Expected: Rejected or handled gracefully

// Test non-numeric input
Input: "abc123"
Expected: Sanitized to numeric value or rejected

// Test scientific notation
Input: "1e100"
Expected: Rejected or converted safely

// Test special characters
Input: "100<script>alert(1)</script>"
Expected: Sanitized, script tags removed

// Test SQL injection patterns
Input: "100; DROP TABLE listings;--"
Expected: Sanitized, SQL commands removed
```

**How to Test:**
1. Open marketplace listing modal
2. Enter each test case in price input field
3. Attempt to submit form
4. Verify proper validation and sanitization

### 1.2 Address Input Manipulation

**Test Cases:**
```javascript
// Test invalid address format
Input: "not_an_address"
Expected: Rejected with error

// Test address with XSS
Input: "0x<script>alert(1)</script>"
Expected: Sanitized, only hex characters remain

// Test zero address
Input: "0x0000000000000000000000000000000000000000"
Expected: Accepted (valid address)

// Test short address
Input: "0x123"
Expected: Rejected (invalid length)
```

## 2. Cross-Site Scripting (XSS) Testing

### 2.1 Stored XSS

**Objective:** Test if malicious scripts can be stored and executed

**Test Cases:**
```html
<!-- Basic XSS -->
<script>alert('XSS')</script>

<!-- Image XSS -->
<img src=x onerror=alert('XSS')>

<!-- SVG XSS -->
<svg onload=alert('XSS')>

<!-- Event handler XSS -->
<body onload=alert('XSS')>

<!-- JavaScript protocol -->
<a href="javascript:alert('XSS')">Click</a>

<!-- Data URI XSS -->
<iframe src="data:text/html,<script>alert('XSS')</script>">
```

**How to Test:**
1. Attempt to inject scripts in any user input fields
2. Check if scripts are executed when viewing the data
3. Inspect HTML source to verify proper escaping
4. Test with browser developer console

### 2.2 Reflected XSS

**Test Cases:**
```javascript
// URL parameter injection
?tokenId=<script>alert('XSS')</script>

// Search parameter injection
?search="><script>alert('XSS')</script>

// Hash fragment injection
#<script>alert('XSS')</script>
```

**How to Test:**
1. Modify URL parameters with XSS payloads
2. Check if payload is reflected in page without escaping
3. Verify Content Security Policy blocks execution

### 2.3 DOM-based XSS

**Test Cases:**
```javascript
// Test innerHTML usage
document.getElementById('test').innerHTML = userInput;

// Test eval usage
eval(userInput);

// Test document.write
document.write(userInput);
```

**How to Test:**
1. Use browser developer tools to inspect JavaScript
2. Search for dangerous functions (innerHTML, eval, document.write)
3. Test if user input flows to these functions
4. Attempt to inject malicious payloads

## 3. Authorization Testing

### 3.1 Horizontal Privilege Escalation

**Objective:** Test if users can access other users' resources

**Test Cases:**
```javascript
// Attempt to cancel another user's listing
1. User A creates listing
2. User B attempts to cancel User A's listing
Expected: Rejected with authorization error

// Attempt to accept offer for NFT you don't own
1. User A owns NFT
2. User B receives offer
3. User B attempts to accept offer
Expected: Rejected with authorization error
```

**How to Test:**
1. Create two test accounts
2. Perform actions with Account A
3. Attempt to modify Account A's data with Account B
4. Verify proper authorization checks

### 3.2 Vertical Privilege Escalation

**Test Cases:**
```javascript
// Attempt admin actions as regular user
1. Regular user attempts to pause marketplace
Expected: Rejected (only owner can pause)

2. Regular user attempts to update platform fee
Expected: Rejected (only owner can update)

3. Regular user attempts emergency withdrawal
Expected: Rejected (only owner can withdraw)
```

## 4. Session Security Testing

### 4.1 Session Hijacking

**Test Cases:**
```javascript
// Test session token exposure
1. Check if session tokens are in URL
Expected: No sensitive data in URL

2. Check if session tokens are in localStorage
Expected: Properly encrypted or not stored

3. Check if session tokens are in cookies
Expected: HttpOnly and Secure flags set
```

**How to Test:**
1. Open browser developer tools
2. Check Application tab for storage
3. Verify no sensitive data exposed
4. Test session timeout functionality

### 4.2 Session Fixation

**Test Cases:**
```javascript
// Test session ID regeneration
1. Login with Account A
2. Note session ID
3. Logout
4. Login again
Expected: New session ID generated
```

## 5. API Security Testing

### 5.1 Rate Limiting

**Test Cases:**
```javascript
// Test API rate limits
1. Make 100 rapid requests to API endpoint
Expected: Rate limit error after threshold

2. Test different endpoints
Expected: Each endpoint has appropriate limits
```

**How to Test:**
```bash
# Using curl to test rate limiting
for i in {1..100}; do
  curl -X POST https://api.marketplace.com/listings
done
```

### 5.2 CSRF Protection

**Test Cases:**
```javascript
// Test CSRF token validation
1. Submit form without CSRF token
Expected: Rejected with CSRF error

2. Submit form with invalid CSRF token
Expected: Rejected with CSRF error

3. Reuse old CSRF token
Expected: Rejected (token should be single-use)
```

**How to Test:**
1. Intercept request with browser dev tools
2. Remove or modify CSRF token
3. Replay request
4. Verify rejection

## 6. Wallet Security Testing

### 6.1 Transaction Manipulation

**Test Cases:**
```javascript
// Test transaction parameter tampering
1. Initiate listing creation
2. Intercept transaction before signing
3. Modify price parameter
Expected: Signature validation fails

// Test transaction replay
1. Complete a transaction
2. Capture transaction data
3. Attempt to replay transaction
Expected: Rejected (nonce validation)
```

**How to Test:**
1. Use browser dev tools Network tab
2. Intercept Web3 calls
3. Attempt to modify parameters
4. Verify proper validation

### 6.2 Network Validation

**Test Cases:**
```javascript
// Test wrong network detection
1. Connect wallet to Ethereum mainnet
2. Attempt marketplace transaction
Expected: Error message about wrong network

// Test network switching
1. Start on correct network
2. Switch network mid-transaction
Expected: Transaction fails gracefully
```

## 7. Business Logic Testing

### 7.1 Trading Window Bypass

**Test Cases:**
```javascript
// Attempt to trade after window expires
1. Create listing with 1-hour window
2. Wait for expiration
3. Attempt to buy NFT
Expected: Rejected with window expired error

// Attempt to manipulate expiration time
1. Create listing
2. Modify expiration time in frontend
3. Attempt transaction
Expected: Blockchain validation rejects
```

### 7.2 Price Manipulation

**Test Cases:**
```javascript
// Attempt to buy at lower price
1. NFT listed for 100 tokens
2. Modify price to 1 token in frontend
3. Attempt purchase
Expected: Blockchain validation rejects

// Attempt to create offer above balance
1. User has 50 tokens
2. Attempt to offer 100 tokens
Expected: Rejected with insufficient balance
```

## 8. Data Integrity Testing

### 8.1 State Consistency

**Test Cases:**
```javascript
// Test race conditions
1. Create listing
2. Simultaneously attempt to buy and cancel
Expected: Only one operation succeeds

// Test double-spending
1. Create two offers with same tokens
Expected: Second offer fails (insufficient balance)
```

### 8.2 Event Manipulation

**Test Cases:**
```javascript
// Test fake event injection
1. Emit fake TradeExecuted event
2. Check if UI updates incorrectly
Expected: UI validates against blockchain state
```

## 9. Error Handling Testing

### 9.1 Information Disclosure

**Test Cases:**
```javascript
// Test error messages for sensitive info
1. Trigger various errors
2. Check error messages
Expected: No stack traces, file paths, or sensitive data

// Test 404 pages
1. Access non-existent routes
Expected: Generic error page, no system info
```

### 9.2 Error Recovery

**Test Cases:**
```javascript
// Test transaction failure recovery
1. Initiate transaction
2. Reject in wallet
Expected: UI returns to normal state

// Test network error recovery
1. Disconnect network mid-transaction
Expected: Graceful error handling
```

## 10. Performance Testing

### 10.1 Denial of Service

**Test Cases:**
```javascript
// Test large data handling
1. Create 1000 offers on single NFT
Expected: UI remains responsive

// Test rapid requests
1. Click buy button 100 times rapidly
Expected: Proper debouncing, no duplicate transactions
```

## Testing Tools

### Recommended Tools

1. **Browser Developer Tools**
   - Network tab for request inspection
   - Console for JavaScript debugging
   - Application tab for storage inspection

2. **Burp Suite**
   - Intercept and modify requests
   - Automated vulnerability scanning
   - Session management testing

3. **OWASP ZAP**
   - Automated security scanning
   - Spider for crawling application
   - Active and passive scanning

4. **Postman**
   - API endpoint testing
   - Request manipulation
   - Automated test scripts

5. **MetaMask**
   - Transaction testing
   - Network switching
   - Wallet interaction testing

## Reporting Vulnerabilities

### Severity Levels

**Critical:** Immediate exploitation possible, significant impact
- Example: Reentrancy allowing token theft

**High:** Exploitation likely, major impact
- Example: Authorization bypass allowing unauthorized trades

**Medium:** Exploitation possible, moderate impact
- Example: XSS allowing session hijacking

**Low:** Difficult to exploit, minor impact
- Example: Information disclosure in error messages

**Informational:** No immediate security impact
- Example: Missing security headers

### Report Template

```markdown
# Vulnerability Report

## Summary
Brief description of the vulnerability

## Severity
Critical / High / Medium / Low / Informational

## Affected Component
Specific file, function, or endpoint

## Steps to Reproduce
1. Step 1
2. Step 2
3. Step 3

## Expected Behavior
What should happen

## Actual Behavior
What actually happens

## Impact
Potential consequences of exploitation

## Proof of Concept
Code or screenshots demonstrating the issue

## Recommended Fix
Suggested remediation steps

## References
Links to relevant security resources
```

## Best Practices

1. **Always test on testnet first**
2. **Never test on production without permission**
3. **Document all findings thoroughly**
4. **Respect rate limits and system resources**
5. **Report vulnerabilities responsibly**
6. **Retest after fixes are applied**
7. **Keep testing tools updated**
8. **Follow ethical hacking guidelines**

## Conclusion

Regular penetration testing is essential for maintaining security. This guide should be used as part of a comprehensive security program that includes:

- Regular security audits
- Automated vulnerability scanning
- Code reviews
- Security training for developers
- Incident response planning

---

**Last Updated:** November 12, 2025  
**Next Review:** Quarterly or after major updates  
**Contact:** security@marketplace.example.com
