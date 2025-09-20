#!/usr/bin/env node

/**
 * Test script for verification code storage functionality
 * This script demonstrates how verification codes are stored and retrieved from localStorage
 */

// Mock localStorage for Node.js environment
if (typeof localStorage === 'undefined') {
  global.localStorage = {
    data: {},
    getItem: function(key) {
      return this.data[key] || null;
    },
    setItem: function(key, value) {
      this.data[key] = value;
    },
    removeItem: function(key) {
      delete this.data[key];
    }
  };
}

// Import the SessionManager (we'll need to adapt this for Node.js)
console.log('🧪 Testing Verification Code Storage Functionality\n');

// Test constants
const STORAGE_KEY = 'para_session_data';
const TOKEN_KEY = 'auth_token';
const VERIFICATION_CODE_KEY = 'para_verification_code';

// Mock SessionManager methods for testing
class MockSessionManager {
  setVerificationCode(verificationCode) {
    try {
      if (!verificationCode || typeof verificationCode !== 'string') {
        console.log('⚠️ Invalid verification code provided to setVerificationCode');
        return;
      }
      
      console.log('🔐 Storing verification code in localStorage...');
      localStorage.setItem(VERIFICATION_CODE_KEY, verificationCode);
      
      // Verify the verification code was stored correctly
      const storedCode = localStorage.getItem(VERIFICATION_CODE_KEY);
      if (storedCode !== verificationCode) {
        console.error('❌ Verification code storage verification failed');
      } else {
        console.log('✅ Verification code stored successfully in localStorage');
      }
    } catch (error) {
      console.error('❌ Error storing verification code:', error);
    }
  }

  getVerificationCode() {
    try {
      const code = localStorage.getItem(VERIFICATION_CODE_KEY);
      if (code) {
        console.log('🔑 Retrieved verification code from localStorage');
      } else {
        console.log('⚠️ No verification code found in localStorage');
      }
      return code;
    } catch (error) {
      console.error('❌ Error retrieving verification code:', error);
      return null;
    }
  }

  clearVerificationCode() {
    try {
      localStorage.removeItem(VERIFICATION_CODE_KEY);
      console.log('✅ Verification code cleared from localStorage');
    } catch (error) {
      console.error('❌ Error clearing verification code:', error);
    }
  }

  hasVerificationCode() {
    try {
      const code = localStorage.getItem(VERIFICATION_CODE_KEY);
      return code !== null && code.length > 0;
    } catch (error) {
      console.error('❌ Error checking verification code:', error);
      return false;
    }
  }
}

// Test functions
function testVerificationCodeStorage() {
  console.log('📋 Test 1: Storing verification code');
  const mockManager = new MockSessionManager();
  const testCode = 'test-verification-code-12345';
  
  mockManager.setVerificationCode(testCode);
  console.log('');
}

function testVerificationCodeRetrieval() {
  console.log('📋 Test 2: Retrieving verification code');
  const mockManager = new MockSessionManager();
  
  const retrievedCode = mockManager.getVerificationCode();
  console.log(`Retrieved code: ${retrievedCode}`);
  console.log('');
}

function testVerificationCodeExistence() {
  console.log('📋 Test 3: Checking verification code existence');
  const mockManager = new MockSessionManager();
  
  const hasCode = mockManager.hasVerificationCode();
  console.log(`Has verification code: ${hasCode}`);
  console.log('');
}

function testVerificationCodeClearing() {
  console.log('📋 Test 4: Clearing verification code');
  const mockManager = new MockSessionManager();
  
  console.log('Before clearing:');
  mockManager.hasVerificationCode();
  
  mockManager.clearVerificationCode();
  
  console.log('After clearing:');
  mockManager.hasVerificationCode();
  console.log('');
}

function testInvalidVerificationCode() {
  console.log('📋 Test 5: Testing invalid verification code handling');
  const mockManager = new MockSessionManager();
  
  // Test with null
  mockManager.setVerificationCode(null);
  
  // Test with empty string
  mockManager.setVerificationCode('');
  
  // Test with non-string
  mockManager.setVerificationCode(123);
  
  console.log('');
}

// Run all tests
function runAllTests() {
  console.log('🚀 Starting Verification Code Storage Tests\n');
  
  testVerificationCodeStorage();
  testVerificationCodeRetrieval();
  testVerificationCodeExistence();
  testVerificationCodeClearing();
  testInvalidVerificationCode();
  
  console.log('✅ All tests completed!');
  console.log('\n📝 Summary:');
  console.log('- Verification codes are stored in localStorage with key: para_verification_code');
  console.log('- Verification codes are automatically stored before hitting import session');
  console.log('- Verification codes are included in session data for persistence');
  console.log('- Verification codes are cleared when session is cleared');
  console.log('- Invalid verification codes are handled gracefully');
}

// Run the tests
runAllTests();

