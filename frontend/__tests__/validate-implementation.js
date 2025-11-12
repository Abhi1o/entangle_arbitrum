#!/usr/bin/env node

/**
 * Implementation Validation Script
 * 
 * This script validates that all required changes from the spec have been implemented.
 * It checks for the presence of key methods, properties, and patterns in the codebase.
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
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function readFile(filePath) {
  try {
    return fs.readFileSync(path.join(__dirname, '..', filePath), 'utf8');
  } catch (error) {
    log(`❌ Failed to read ${filePath}: ${error.message}`, 'red');
    return null;
  }
}

function checkPattern(content, pattern, description) {
  const regex = new RegExp(pattern, 's');
  const found = regex.test(content);
  
  if (found) {
    log(`  ✅ ${description}`, 'green');
  } else {
    log(`  ❌ ${description}`, 'red');
  }
  
  return found;
}

function validateAuthManager() {
  log('\n📋 Validating AuthManager (lib/auth-manager.ts)', 'cyan');
  
  const content = readFile('lib/auth-manager.ts');
  if (!content) return false;
  
  let allPassed = true;
  
  // Check for new state properties
  allPassed &= checkPattern(
    content,
    'isInitializing:\\s*boolean',
    'isInitializing property in AuthState'
  );
  
  // Check for cache management methods
  allPassed &= checkPattern(
    content,
    'getCachedWalletState\\(\\)',
    'getCachedWalletState() method'
  );
  
  allPassed &= checkPattern(
    content,
    'setCachedWalletState\\(',
    'setCachedWalletState() method'
  );
  
  // Check for state validation
  allPassed &= checkPattern(
    content,
    'validateState\\(\\)',
    'validateState() method'
  );
  
  allPassed &= checkPattern(
    content,
    'resetToSafeState\\(\\)',
    'resetToSafeState() method'
  );
  
  // Check for two-phase initialization
  allPassed &= checkPattern(
    content,
    'PHASE 1.*SYNCHRONOUS CACHE RESTORATION',
    'Phase 1: Synchronous cache restoration'
  );
  
  allPassed &= checkPattern(
    content,
    'PHASE 2.*PARA SDK VERIFICATION',
    'Phase 2: Para SDK verification'
  );
  
  allPassed &= checkPattern(
    content,
    'PHASE 3.*TOKEN VERIFICATION',
    'Phase 3: Token verification'
  );
  
  // Check for Para SDK verification with timeout
  allPassed &= checkPattern(
    content,
    'verifyParaWalletConnection\\(',
    'verifyParaWalletConnection() method'
  );
  
  allPassed &= checkPattern(
    content,
    'setTimeout.*2000',
    'Para SDK timeout (2 seconds)'
  );
  
  // Check for atomic state updates
  allPassed &= checkPattern(
    content,
    'Object\\.assign\\(\\{\\},\\s*this\\.state',
    'Atomic state updates with Object.assign'
  );
  
  // Check for error handling
  allPassed &= checkPattern(
    content,
    'try\\s*\\{[\\s\\S]*catch\\s*\\([\\s\\S]*error',
    'Error handling in initializeAuth'
  );
  
  return allPassed;
}

function validateUseAuthHook() {
  log('\n📋 Validating useAuth Hook (hooks/use-auth.tsx)', 'cyan');
  
  const content = readFile('hooks/use-auth.tsx');
  if (!content) return false;
  
  let allPassed = true;
  
  // Check for isInitializing in return value
  allPassed &= checkPattern(
    content,
    'isInitializing:\\s*auth\\.isInitializing',
    'isInitializing in return value'
  );
  
  // Check for proper isLoggedIn computation
  allPassed &= checkPattern(
    content,
    'useMemo\\(\\(\\)\\s*=>\\s*\\{[\\s\\S]*isInitialized[\\s\\S]*isInitializing[\\s\\S]*isWalletConnected',
    'isLoggedIn computed with useMemo and proper checks'
  );
  
  // Check for isInitialized check
  allPassed &= checkPattern(
    content,
    'if\\s*\\(!auth\\.isInitialized\\)\\s*return\\s*false',
    'isInitialized check in isLoggedIn'
  );
  
  // Check for isInitializing check
  allPassed &= checkPattern(
    content,
    'if\\s*\\(auth\\.isInitializing\\)\\s*return\\s*false',
    'isInitializing check in isLoggedIn'
  );
  
  return allPassed;
}

function validateProfessionalAuthContext() {
  log('\n📋 Validating ProfessionalAuthContext (contexts/ProfessionalAuthContext.tsx)', 'cyan');
  
  const content = readFile('contexts/ProfessionalAuthContext.tsx');
  if (!content) return false;
  
  let allPassed = true;
  
  // Check for Para SDK availability check
  allPassed &= checkPattern(
    content,
    'if\\s*\\(!para\\)',
    'Para SDK availability check before initialization'
  );
  
  // Check for proper dependencies
  allPassed &= checkPattern(
    content,
    'useEffect.*\\[isHydrated,\\s*para\\]',
    'useEffect dependencies include para'
  );
  
  return allPassed;
}

function validateDashHeader() {
  log('\n📋 Validating DashHeader (components/layout/DashHeader.tsx)', 'cyan');
  
  const content = readFile('components/layout/DashHeader.tsx');
  if (!content) return false;
  
  let allPassed = true;
  
  // Check for isInitializing import
  allPassed &= checkPattern(
    content,
    'isInitializing.*=.*useAuth',
    'isInitializing from useAuth hook'
  );
  
  // Check for loading condition
  allPassed &= checkPattern(
    content,
    'isInitializing\\s*\\|\\|\\s*!isInitialized',
    'Loading condition checks both isInitializing and isInitialized'
  );
  
  // Check for loading spinner
  allPassed &= checkPattern(
    content,
    'animate-spin',
    'Loading spinner in header'
  );
  
  return allPassed;
}

function validateTests() {
  log('\n📋 Validating Test Files', 'cyan');
  
  let allPassed = true;
  
  // Check for test file existence
  const testFile = path.join(__dirname, 'auth-flow-verification.ts');
  if (fs.existsSync(testFile)) {
    log('  ✅ auth-flow-verification.ts exists', 'green');
    
    const content = fs.readFileSync(testFile, 'utf8');
    
    // Check for all required tests
    allPassed &= checkPattern(content, 'testFreshLogin', 'Test: Fresh Login Flow');
    allPassed &= checkPattern(content, 'testPageReloadWithValidSession', 'Test: Page Reload');
    allPassed &= checkPattern(content, 'testTokenExpiration', 'Test: Token Expiration');
    allPassed &= checkPattern(content, 'testParaSDKFailure', 'Test: Para SDK Failure');
    allPassed &= checkPattern(content, 'testUIFlickeringPrevention', 'Test: UI Flickering');
    allPassed &= checkPattern(content, 'testInitializationTiming', 'Test: Initialization Timing');
  } else {
    log('  ❌ auth-flow-verification.ts not found', 'red');
    allPassed = false;
  }
  
  // Check for manual testing guide
  const guideFile = path.join(__dirname, 'MANUAL_TESTING_GUIDE.md');
  if (fs.existsSync(guideFile)) {
    log('  ✅ MANUAL_TESTING_GUIDE.md exists', 'green');
  } else {
    log('  ❌ MANUAL_TESTING_GUIDE.md not found', 'red');
    allPassed = false;
  }
  
  return allPassed;
}

function main() {
  log('\n╔════════════════════════════════════════════════════════════════╗', 'blue');
  log('║                                                                ║', 'blue');
  log('║  🔍 Authentication Implementation Validation                   ║', 'blue');
  log('║                                                                ║', 'blue');
  log('╚════════════════════════════════════════════════════════════════╝', 'blue');
  
  const results = {
    authManager: validateAuthManager(),
    useAuthHook: validateUseAuthHook(),
    professionalAuthContext: validateProfessionalAuthContext(),
    dashHeader: validateDashHeader(),
    tests: validateTests(),
  };
  
  log('\n' + '═'.repeat(68), 'blue');
  log('📊 VALIDATION SUMMARY', 'cyan');
  log('═'.repeat(68), 'blue');
  
  const allPassed = Object.values(results).every(r => r);
  
  Object.entries(results).forEach(([name, passed]) => {
    const icon = passed ? '✅' : '❌';
    const color = passed ? 'green' : 'red';
    const label = name.replace(/([A-Z])/g, ' $1').trim();
    log(`${icon} ${label}`, color);
  });
  
  log('\n' + '═'.repeat(68), 'blue');
  
  if (allPassed) {
    log('\n✅ All validation checks passed!', 'green');
    log('The implementation appears to be complete and correct.', 'green');
    log('\nNext steps:', 'cyan');
    log('1. Run the manual tests from MANUAL_TESTING_GUIDE.md', 'yellow');
    log('2. Test in the browser with the test runner', 'yellow');
    log('3. Verify all requirements are met', 'yellow');
    process.exit(0);
  } else {
    log('\n❌ Some validation checks failed!', 'red');
    log('Please review the failed checks above and fix the issues.', 'red');
    process.exit(1);
  }
}

// Run validation
main();
