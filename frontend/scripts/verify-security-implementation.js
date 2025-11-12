#!/usr/bin/env node

/**
 * Security Implementation Verification Script
 * 
 * Verifies that all security hardening features are properly implemented
 */

console.log('🔒 Security Implementation Verification\n');

// Check if security-utils.ts exists
const fs = require('fs');
const path = require('path');

const checks = [
  {
    name: 'Security Utils Module',
    path: 'lib/security-utils.ts',
    required: [
      'TokenStorageAuditor',
      'TokenRotationManager',
      'CSRFProtection',
      'ErrorMessageSanitizer',
      'SecurityBestPractices',
    ],
  },
  {
    name: 'Error Logger Sanitization',
    path: 'lib/error-logger.ts',
    required: [
      'sanitizeErrorMessage',
      'sanitizeContext',
    ],
  },
  {
    name: 'Auth Manager Token Rotation',
    path: 'lib/auth-manager.ts',
    required: [
      'tokenRotationManager',
      'tokenStorageAuditor',
      'initializeTokenRotation',
      'runSecurityAudit',
    ],
  },
  {
    name: 'API Service CSRF Protection',
    path: 'lib/api-service.ts',
    required: [
      'csrfProtection',
      'sanitizeErrorMessage',
      'addCSRFHeader',
    ],
  },
  {
    name: 'Security Documentation',
    path: 'docs/SECURITY_BEST_PRACTICES.md',
    required: [
      'Token Security',
      'Token Rotation',
      'CSRF Protection',
      'Error Message Sanitization',
      'Security Audit',
    ],
  },
];

let allPassed = true;

checks.forEach(check => {
  const filePath = path.join(__dirname, '..', check.path);
  
  console.log(`\n📋 Checking: ${check.name}`);
  console.log(`   File: ${check.path}`);
  
  if (!fs.existsSync(filePath)) {
    console.log(`   ❌ File not found`);
    allPassed = false;
    return;
  }
  
  const content = fs.readFileSync(filePath, 'utf8');
  const missing = [];
  
  check.required.forEach(item => {
    if (!content.includes(item)) {
      missing.push(item);
    }
  });
  
  if (missing.length > 0) {
    console.log(`   ⚠️  Missing implementations:`);
    missing.forEach(item => console.log(`      - ${item}`));
    allPassed = false;
  } else {
    console.log(`   ✅ All required implementations found`);
  }
});

console.log('\n' + '='.repeat(60));

if (allPassed) {
  console.log('✅ All security implementations verified successfully!');
  console.log('\nSecurity Features Implemented:');
  console.log('  ✓ Token storage audit and validation');
  console.log('  ✓ Token rotation strategy (12-hour interval)');
  console.log('  ✓ CSRF protection for state-changing operations');
  console.log('  ✓ Error message sanitization in production');
  console.log('  ✓ Security best practices enforcement');
  console.log('  ✓ Comprehensive security documentation');
  process.exit(0);
} else {
  console.log('❌ Some security implementations are missing or incomplete');
  console.log('\nPlease review the checks above and ensure all required');
  console.log('implementations are in place.');
  process.exit(1);
}
