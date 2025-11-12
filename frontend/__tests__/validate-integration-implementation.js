#!/usr/bin/env node

/**
 * Validation Script for Integration Testing Implementation
 * 
 * This script validates that all required components for integration testing
 * are properly implemented according to task 17 requirements.
 */

const fs = require('fs');
const path = require('path');

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkFileExists(filePath, description) {
  const fullPath = path.join(__dirname, '..', filePath);
  const exists = fs.existsSync(fullPath);
  
  if (exists) {
    log(`✅ ${description}`, 'green');
    return true;
  } else {
    log(`❌ ${description} - File not found: ${filePath}`, 'red');
    return false;
  }
}

function checkFileContains(filePath, searchStrings, description) {
  const fullPath = path.join(__dirname, '..', filePath);
  
  if (!fs.existsSync(fullPath)) {
    log(`❌ ${description} - File not found: ${filePath}`, 'red');
    return false;
  }
  
  const content = fs.readFileSync(fullPath, 'utf8');
  const missingStrings = searchStrings.filter(str => !content.includes(str));
  
  if (missingStrings.length === 0) {
    log(`✅ ${description}`, 'green');
    return true;
  } else {
    log(`❌ ${description} - Missing: ${missingStrings.join(', ')}`, 'red');
    return false;
  }
}

function main() {
  log('\n🧪 Validating Integration Testing Implementation', 'cyan');
  log('='.repeat(80), 'cyan');
  
  let allPassed = true;
  
  // Check test files exist
  log('\n📁 Checking Test Files...', 'blue');
  allPassed &= checkFileExists(
    '__tests__/integration-test-suite.ts',
    'Integration test suite file exists'
  );
  allPassed &= checkFileExists(
    '__tests__/run-integration-tests.html',
    'Interactive test runner HTML exists'
  );
  allPassed &= checkFileExists(
    '__tests__/README.md',
    'Updated README exists'
  );
  
  // Check integration test suite content
  log('\n🔍 Checking Integration Test Suite Content...', 'blue');
  allPassed &= checkFileContains(
    '__tests__/integration-test-suite.ts',
    [
      'testCompleteAuthenticationFlow',
      'testTokenRefreshMechanism',
      'testErrorRecoveryScenarios',
      'testTwitterMetadataFetching',
      'testWalletBalanceDisplay',
      'testLogoutCleanup'
    ],
    'All required test methods are present'
  );
  
  allPassed &= checkFileContains(
    '__tests__/integration-test-suite.ts',
    [
      'authManager',
      'SessionManager',
      'metadataService',
      'apiService'
    ],
    'All required service imports are present'
  );
  
  allPassed &= checkFileContains(
    '__tests__/integration-test-suite.ts',
    [
      'Requirements: 1.1',
      'Requirements: 4.1',
      'Requirements: 5.1'
    ],
    'Requirements documentation is present'
  );
  
  // Check core authentication files
  log('\n🔧 Checking Core Authentication Files...', 'blue');
  allPassed &= checkFileExists(
    'lib/auth-manager.ts',
    'AuthManager exists'
  );
  allPassed &= checkFileExists(
    'lib/session-manager.ts',
    'SessionManager exists'
  );
  allPassed &= checkFileExists(
    'lib/metadata-service.ts',
    'MetadataService exists'
  );
  allPassed &= checkFileExists(
    'lib/api-service.ts',
    'ApiService exists'
  );
  
  // Check AuthManager implementation
  log('\n🔐 Checking AuthManager Implementation...', 'blue');
  allPassed &= checkFileContains(
    'lib/auth-manager.ts',
    [
      'initializeAuth',
      'refreshAuth',
      'logout',
      'getAuthToken',
      'isFullyAuthenticated'
    ],
    'AuthManager has required methods'
  );
  
  allPassed &= checkFileContains(
    'lib/auth-manager.ts',
    [
      'isWalletConnected',
      'isAuthenticated',
      'isInitialized',
      'isInitializing',
      'twitterData'
    ],
    'AuthManager has required state properties'
  );
  
  // Check SessionManager implementation
  log('\n📦 Checking SessionManager Implementation...', 'blue');
  allPassed &= checkFileContains(
    'lib/session-manager.ts',
    [
      'authenticateWithPara',
      'verifyAuthenticationStatus',
      'setAuthToken',
      'getAuthToken',
      'clearAuthToken',
      'clearStoredSession'
    ],
    'SessionManager has required methods'
  );
  
  // Check MetadataService implementation
  log('\n🐦 Checking MetadataService Implementation...', 'blue');
  allPassed &= checkFileContains(
    'lib/metadata-service.ts',
    [
      'fetchTwitterMetadata',
      'fetchWalletBalance',
      'getCachedTwitterData',
      'setCachedTwitterData',
      'isTwitterCacheValid',
      'clearCache'
    ],
    'MetadataService has required methods'
  );
  
  // Check test runner HTML
  log('\n🌐 Checking Test Runner HTML...', 'blue');
  allPassed &= checkFileContains(
    '__tests__/run-integration-tests.html',
    [
      'runIntegrationTests',
      'Run All Tests',
      'Integration Test Suite',
      'status-bar'
    ],
    'Test runner HTML has required elements'
  );
  
  // Check README updates
  log('\n📖 Checking README Updates...', 'blue');
  allPassed &= checkFileContains(
    '__tests__/README.md',
    [
      'Integration Tests',
      'integration-test-suite.ts',
      'run-integration-tests.html',
      'Complete Authentication Flow End-to-End',
      'Token Refresh Mechanism',
      'Error Recovery Scenarios',
      'Twitter Metadata Fetching',
      'Wallet Balance Display',
      'Logout Cleanup'
    ],
    'README documents all integration tests'
  );
  
  // Summary
  log('\n' + '='.repeat(80), 'cyan');
  if (allPassed) {
    log('✅ All validation checks passed!', 'green');
    log('\n📋 Next Steps:', 'cyan');
    log('1. Start the development server: npm run dev', 'yellow');
    log('2. Open browser console and run: await runIntegrationTests()', 'yellow');
    log('3. Or open: http://localhost:3000/__tests__/run-integration-tests.html', 'yellow');
    log('4. Review test results and ensure all tests pass', 'yellow');
    process.exit(0);
  } else {
    log('❌ Some validation checks failed. Please review the errors above.', 'red');
    process.exit(1);
  }
}

main();
