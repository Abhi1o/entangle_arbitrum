#!/usr/bin/env node

/**
 * Authentication Endpoints Verification Script
 * 
 * This script tests the authentication endpoints directly to verify they're working correctly.
 * 
 * Usage:
 *   node scripts/verify-auth-endpoints.js [backend_url]
 * 
 * Example:
 *   node scripts/verify-auth-endpoints.js http://localhost:5009
 */

const https = require('https');
const http = require('http');

// Configuration
const BACKEND_URL = process.argv[2] || 'http://localhost:5009';
const TIMEOUT = 10000; // 10 seconds

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue');
}

function logRequest(method, endpoint) {
  log(`🔄 ${method} ${endpoint}`, 'cyan');
}

// HTTP request helper
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      timeout: TIMEOUT
    };

    const req = client.request(requestOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: jsonData
          });
        } catch (error) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: data
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }

    req.end();
  });
}

// Test functions
async function testHealthCheck() {
  logRequest('GET', '/health');
  
  try {
    const response = await makeRequest(`${BACKEND_URL}/health`);
    
    if (response.status === 200) {
      logSuccess(`Health check passed (${response.status})`);
      logInfo(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return true;
    } else {
      logError(`Health check failed (${response.status})`);
      logInfo(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return false;
    }
  } catch (error) {
    logError(`Health check error: ${error.message}`);
    return false;
  }
}

async function testBasicAuth() {
  logRequest('POST', '/api/auth/para-auth');
  
  try {
    const requestBody = {
      verificationToken: "mock-verification-token-12345"
    };
    
    const response = await makeRequest(`${BACKEND_URL}/api/auth/para-auth`, {
      method: 'POST',
      body: requestBody
    });
    
    logInfo(`Request Body: ${JSON.stringify(requestBody, null, 2)}`);
    
    if (response.status === 200 && response.data.success) {
      logSuccess(`Basic auth passed (${response.status})`);
      logInfo(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return response.data.token;
    } else {
      logError(`Basic auth failed (${response.status})`);
      logInfo(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return null;
    }
  } catch (error) {
    logError(`Basic auth error: ${error.message}`);
    return null;
  }
}

async function testSessionImport() {
  logRequest('POST', '/api/auth/import-session');
  
  try {
    const requestBody = {
      session: {
        user: {
          id: "test-user-id-12345",
          email: "test@example.com",
          name: "Test User"
        },
        wallets: [{
          id: "wallet-id-12345",
          type: "EVM",
          address: "0x161d026cd7855bc783506183546c968cd96b4896",
          publicKey: "0x04872f..."
        }]
      }
    };
    
    const response = await makeRequest(`${BACKEND_URL}/api/auth/import-session`, {
      method: 'POST',
      body: requestBody
    });
    
    logInfo(`Request Body: ${JSON.stringify(requestBody, null, 2)}`);
    
    if (response.status === 200 && response.data.success) {
      logSuccess(`Session import passed (${response.status})`);
      logInfo(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return response.data.token;
    } else {
      logError(`Session import failed (${response.status})`);
      logInfo(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return null;
    }
  } catch (error) {
    logError(`Session import error: ${error.message}`);
    return null;
  }
}

async function testTokenVerification(token) {
  if (!token) {
    logWarning('No token provided for verification test');
    return false;
  }
  
  logRequest('GET', '/api/auth/verify');
  
  try {
    const response = await makeRequest(`${BACKEND_URL}/api/auth/verify`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    logInfo(`Token: ${token.substring(0, 20)}...`);
    
    if (response.status === 200 && response.data.success) {
      logSuccess(`Token verification passed (${response.status})`);
      logInfo(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return true;
    } else {
      logError(`Token verification failed (${response.status})`);
      logInfo(`Response: ${JSON.stringify(response.data, null, 2)}`);
      return false;
    }
  } catch (error) {
    logError(`Token verification error: ${error.message}`);
    return false;
  }
}

// Main test function
async function runTests() {
  log(`🚀 Starting authentication endpoints verification for: ${BACKEND_URL}`, 'bright');
  log('', 'reset');
  
  let healthCheckPassed = false;
  let basicAuthToken = null;
  let sessionImportToken = null;
  let tokenVerificationPassed = false;
  
  // Test 1: Health Check
  log('📋 Test 1: Health Check', 'bright');
  healthCheckPassed = await testHealthCheck();
  log('', 'reset');
  
  if (!healthCheckPassed) {
    logError('Health check failed. Backend may not be running or accessible.');
    logInfo('Please ensure your backend is running and accessible at the specified URL.');
    process.exit(1);
  }
  
  // Test 2: Basic Authentication
  log('📋 Test 2: Basic Authentication', 'bright');
  basicAuthToken = await testBasicAuth();
  log('', 'reset');
  
  // Test 3: Session Import
  log('📋 Test 3: Session Import', 'bright');
  sessionImportToken = await testSessionImport();
  log('', 'reset');
  
  // Test 4: Token Verification (use whichever token we got)
  log('📋 Test 4: Token Verification', 'bright');
  const tokenToVerify = basicAuthToken || sessionImportToken;
  tokenVerificationPassed = await testTokenVerification(tokenToVerify);
  log('', 'reset');
  
  // Summary
  log('📊 Test Summary', 'bright');
  log('', 'reset');
  
  log(`Health Check: ${healthCheckPassed ? '✅ PASSED' : '❌ FAILED'}`);
  log(`Basic Auth: ${basicAuthToken ? '✅ PASSED' : '❌ FAILED'}`);
  log(`Session Import: ${sessionImportToken ? '✅ PASSED' : '❌ FAILED'}`);
  log(`Token Verification: ${tokenVerificationPassed ? '✅ PASSED' : '❌ FAILED'}`);
  
  log('', 'reset');
  
  if (healthCheckPassed && (basicAuthToken || sessionImportToken) && tokenVerificationPassed) {
    logSuccess('🎉 All critical authentication endpoints are working correctly!');
    logInfo('Your backend authentication system is ready for frontend integration.');
  } else {
    logError('❌ Some authentication endpoints are not working correctly.');
    logWarning('Please check your backend implementation and try again.');
    process.exit(1);
  }
}

// Handle command line arguments
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  log('Authentication Endpoints Verification Script', 'bright');
  log('', 'reset');
  log('Usage: node scripts/verify-auth-endpoints.js [backend_url]');
  log('', 'reset');
  log('Examples:');
  log('  node scripts/verify-auth-endpoints.js');
  log('  node scripts/verify-auth-endpoints.js http://localhost:5009');
  log('  node scripts/verify-auth-endpoints.js https://api.yourapp.com');
  log('', 'reset');
  process.exit(0);
}

// Run the tests
runTests().catch((error) => {
  logError(`Test execution failed: ${error.message}`);
  process.exit(1);
});
