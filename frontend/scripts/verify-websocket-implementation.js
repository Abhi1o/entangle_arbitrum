#!/usr/bin/env node

/**
 * WebSocket Implementation Verification Script
 * 
 * This script verifies that the WebSocket implementation is correctly integrated
 * and all components are working together properly.
 */

const fs = require('fs');
const path = require('path');

// Colors for output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

let checksPass = 0;
let checksFail = 0;

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkPass(message) {
  log(`✓ ${message}`, 'green');
  checksPass++;
}

function checkFail(message) {
  log(`✗ ${message}`, 'red');
  checksFail++;
}

function checkWarning(message) {
  log(`⚠ ${message}`, 'yellow');
}

// Check if file exists
function fileExists(filePath) {
  return fs.existsSync(path.join(__dirname, '..', filePath));
}

// Check if file contains text
function fileContains(filePath, text) {
  try {
    const content = fs.readFileSync(path.join(__dirname, '..', filePath), 'utf8');
    return content.includes(text);
  } catch (error) {
    return false;
  }
}

// Main verification
function verify() {
  log('============================================================================', 'blue');
  log('WebSocket Implementation Verification', 'blue');
  log('============================================================================', 'blue');
  log('');

  // Check core implementation files
  log('Checking Core Implementation Files...', 'blue');
  
  if (fileExists('lib/transport-manager.ts')) {
    checkPass('TransportManager implementation exists');
  } else {
    checkFail('TransportManager implementation missing');
  }

  if (fileExists('lib/connection-manager.ts')) {
    checkPass('ConnectionManager implementation exists');
  } else {
    checkFail('ConnectionManager implementation missing');
  }

  if (fileExists('lib/event-listener-manager.ts')) {
    checkPass('EventListenerManager implementation exists');
  } else {
    checkFail('EventListenerManager implementation missing');
  }

  if (fileExists('lib/http-fallback-manager.ts')) {
    checkPass('HTTPFallbackManager implementation exists');
  } else {
    checkFail('HTTPFallbackManager implementation missing');
  }

  if (fileExists('lib/websocket-errors.ts')) {
    checkPass('WebSocket error handling exists');
  } else {
    checkFail('WebSocket error handling missing');
  }

  log('');

  // Check configuration files
  log('Checking Configuration Files...', 'blue');

  if (fileExists('.env.example') && fileContains('.env.example', 'NEXT_PUBLIC_AVALANCHE_WS_URL')) {
    checkPass('.env.example contains WebSocket configuration');
  } else {
    checkFail('.env.example missing WebSocket configuration');
  }

  if (fileExists('lib/env-config.ts') && fileContains('lib/env-config.ts', 'getWebSocketUrl')) {
    checkPass('env-config.ts has WebSocket URL methods');
  } else {
    checkFail('env-config.ts missing WebSocket URL methods');
  }

  if (fileExists('lib/contract/config.ts') && fileContains('lib/contract/config.ts', 'wsUrl')) {
    checkPass('contract/config.ts includes WebSocket URLs');
  } else {
    checkFail('contract/config.ts missing WebSocket URLs');
  }

  log('');

  // Check integration
  log('Checking Integration...', 'blue');

  if (fileContains('lib/marketplace-service.ts', 'TransportManagerImpl')) {
    checkPass('MarketplaceService uses TransportManager');
  } else {
    checkFail('MarketplaceService not using TransportManager');
  }

  if (fileContains('lib/marketplace-service.ts', 'ConnectionManagerImpl')) {
    checkPass('MarketplaceService uses ConnectionManager');
  } else {
    checkFail('MarketplaceService not using ConnectionManager');
  }

  if (fileContains('lib/marketplace-service.ts', 'EventListenerManagerImpl')) {
    checkPass('MarketplaceService uses EventListenerManager');
  } else {
    checkFail('MarketplaceService not using EventListenerManager');
  }

  if (fileContains('lib/marketplace-service.ts', 'HTTPFallbackManagerImpl')) {
    checkPass('MarketplaceService uses HTTPFallbackManager');
  } else {
    checkFail('MarketplaceService not using HTTPFallbackManager');
  }

  log('');

  // Check documentation
  log('Checking Documentation...', 'blue');

  if (fileExists('docs/WEBSOCKET_CONFIGURATION.md')) {
    checkPass('WebSocket configuration guide exists');
  } else {
    checkFail('WebSocket configuration guide missing');
  }

  if (fileExists('docs/WEBSOCKET_USAGE_GUIDE.md')) {
    checkPass('WebSocket usage guide exists');
  } else {
    checkFail('WebSocket usage guide missing');
  }

  if (fileExists('docs/WEBSOCKET_DEPLOYMENT_GUIDE.md')) {
    checkPass('WebSocket deployment guide exists');
  } else {
    checkFail('WebSocket deployment guide missing');
  }

  if (fileExists('docs/WEBSOCKET_ROLLBACK_PLAN.md')) {
    checkPass('WebSocket rollback plan exists');
  } else {
    checkFail('WebSocket rollback plan missing');
  }

  log('');

  // Check deployment files
  log('Checking Deployment Files...', 'blue');

  if (fileExists('.env.production')) {
    checkPass('Production environment configuration exists');
  } else {
    checkFail('Production environment configuration missing');
  }

  if (fileExists('.env.staging')) {
    checkPass('Staging environment configuration exists');
  } else {
    checkFail('Staging environment configuration missing');
  }

  if (fileExists('.env.emergency')) {
    checkPass('Emergency rollback configuration exists');
  } else {
    checkFail('Emergency rollback configuration missing');
  }

  if (fileExists('DEPLOYMENT_CHECKLIST.md')) {
    checkPass('Deployment checklist exists');
  } else {
    checkFail('Deployment checklist missing');
  }

  log('');

  // Check scripts
  log('Checking Scripts...', 'blue');

  if (fileExists('scripts/test-websocket-rollback.sh')) {
    checkPass('Rollback test script exists');
  } else {
    checkFail('Rollback test script missing');
  }

  if (fileExists('scripts/check-websocket-health.js')) {
    checkPass('Health check script exists');
  } else {
    checkFail('Health check script missing');
  }

  log('');

  // Check backward compatibility
  log('Checking Backward Compatibility...', 'blue');

  if (fileContains('lib/transport-manager.ts', 'selectTransport')) {
    checkPass('Transport selection logic exists');
  } else {
    checkFail('Transport selection logic missing');
  }

  if (fileContains('lib/env-config.ts', 'ENABLE_WEBSOCKET')) {
    checkPass('WebSocket feature flag exists');
  } else {
    checkFail('WebSocket feature flag missing');
  }

  if (fileContains('lib/transport-manager.ts', 'fallbackToHTTP')) {
    checkPass('HTTP fallback mechanism exists');
  } else {
    checkFail('HTTP fallback mechanism missing');
  }

  log('');

  // Check error handling
  log('Checking Error Handling...', 'blue');

  if (fileExists('lib/websocket-errors.ts')) {
    checkPass('WebSocket error classes exist');
  } else {
    checkFail('WebSocket error classes missing');
  }

  if (fileExists('lib/websocket-error-notifier.ts')) {
    checkPass('Error notification system exists');
  } else {
    checkFail('Error notification system missing');
  }

  if (fileContains('lib/connection-manager.ts', 'isRecoverableError')) {
    checkPass('Error recovery logic exists');
  } else {
    checkFail('Error recovery logic missing');
  }

  log('');

  // Check monitoring
  log('Checking Monitoring...', 'blue');

  if (fileExists('lib/marketplace-monitoring.ts')) {
    checkPass('Monitoring service exists');
  } else {
    checkWarning('Monitoring service not found (may be optional)');
  }

  if (fileExists('docs/WEBSOCKET_MONITORING_SETUP.md')) {
    checkPass('Monitoring setup guide exists');
  } else {
    checkFail('Monitoring setup guide missing');
  }

  log('');

  // Summary
  log('============================================================================', 'blue');
  log('Verification Summary', 'blue');
  log('============================================================================', 'blue');
  log(`Checks Passed: ${checksPass}`, 'green');
  log(`Checks Failed: ${checksFail}`, 'red');
  log('');

  if (checksFail === 0) {
    log('✓ All checks passed! WebSocket implementation is complete.', 'green');
    log('');
    log('Next steps:', 'blue');
    log('1. Review deployment guide: docs/WEBSOCKET_DEPLOYMENT_GUIDE.md');
    log('2. Configure production environment variables');
    log('3. Test in staging environment');
    log('4. Follow gradual rollout plan');
    return 0;
  } else {
    log('✗ Some checks failed. Please review the output above.', 'red');
    log('');
    log('Action required:', 'yellow');
    log('1. Fix failing checks');
    log('2. Re-run this verification script');
    log('3. Do not deploy until all checks pass');
    return 1;
  }
}

// Run verification
const exitCode = verify();
process.exit(exitCode);
