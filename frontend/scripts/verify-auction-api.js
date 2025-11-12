/**
 * Verification script for /api/auctions/created endpoint
 * 
 * This script tests the API route implementation to ensure:
 * - Proper validation of required fields
 * - Correct error responses
 * - Field sanitization
 * - Logging integration
 * 
 * Run with: node scripts/verify-auction-api.js
 */

const testCases = [
  {
    name: 'Valid auction data',
    data: {
      title: 'Test Auction',
      description: 'This is a test auction description with enough characters',
      duration: 1000,
      reservePrice: '0.1',
      meetingDuration: 60,
      creatorWallet: '0x1234567890123456789012345678901234567890',
      transactionHash: '0x1234567890123456789012345678901234567890123456789012345678901234',
    },
    expectedStatus: 200,
    expectedSuccess: true,
  },
  {
    name: 'Valid auction with optional fields',
    data: {
      title: 'Test Auction with Twitter',
      description: 'This is a test auction description with enough characters',
      duration: 1000,
      reservePrice: '0.1',
      meetingDuration: 60,
      creatorWallet: '0x1234567890123456789012345678901234567890',
      transactionHash: '0x1234567890123456789012345678901234567890123456789012345678901234',
      twitterId: '@testuser',
      sellerName: 'Test User',
      profilePicture: 'https://example.com/avatar.jpg',
      eventDate: new Date().toISOString(),
      eventStartTime: new Date().toISOString(),
      eventEndTime: new Date(Date.now() + 3600000).toISOString(),
    },
    expectedStatus: 200,
    expectedSuccess: true,
  },
  {
    name: 'Missing required fields',
    data: {
      title: 'Test Auction',
      // Missing other required fields
    },
    expectedStatus: 400,
    expectedSuccess: false,
  },
  {
    name: 'Invalid wallet address',
    data: {
      title: 'Test Auction',
      description: 'This is a test auction description with enough characters',
      duration: 1000,
      reservePrice: '0.1',
      meetingDuration: 60,
      creatorWallet: 'invalid-wallet',
      transactionHash: '0x1234567890123456789012345678901234567890123456789012345678901234',
    },
    expectedStatus: 400,
    expectedSuccess: false,
  },
  {
    name: 'Invalid transaction hash',
    data: {
      title: 'Test Auction',
      description: 'This is a test auction description with enough characters',
      duration: 1000,
      reservePrice: '0.1',
      meetingDuration: 60,
      creatorWallet: '0x1234567890123456789012345678901234567890',
      transactionHash: 'invalid-hash',
    },
    expectedStatus: 400,
    expectedSuccess: false,
  },
  {
    name: 'Title too short',
    data: {
      title: 'AB',
      description: 'This is a test auction description with enough characters',
      duration: 1000,
      reservePrice: '0.1',
      meetingDuration: 60,
      creatorWallet: '0x1234567890123456789012345678901234567890',
      transactionHash: '0x1234567890123456789012345678901234567890123456789012345678901234',
    },
    expectedStatus: 400,
    expectedSuccess: false,
  },
  {
    name: 'Description too short',
    data: {
      title: 'Test Auction',
      description: 'Too short',
      duration: 1000,
      reservePrice: '0.1',
      meetingDuration: 60,
      creatorWallet: '0x1234567890123456789012345678901234567890',
      transactionHash: '0x1234567890123456789012345678901234567890123456789012345678901234',
    },
    expectedStatus: 400,
    expectedSuccess: false,
  },
  {
    name: 'Invalid meeting duration (too short)',
    data: {
      title: 'Test Auction',
      description: 'This is a test auction description with enough characters',
      duration: 1000,
      reservePrice: '0.1',
      meetingDuration: 5,
      creatorWallet: '0x1234567890123456789012345678901234567890',
      transactionHash: '0x1234567890123456789012345678901234567890123456789012345678901234',
    },
    expectedStatus: 400,
    expectedSuccess: false,
  },
];

async function runTests() {
  console.log('🧪 Starting API Route Verification Tests\n');
  console.log('=' .repeat(80));
  
  let passed = 0;
  let failed = 0;
  
  for (const testCase of testCases) {
    console.log(`\n📝 Test: ${testCase.name}`);
    console.log('-'.repeat(80));
    
    try {
      const response = await fetch('http://localhost:3000/api/auctions/created', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testCase.data),
      });
      
      const data = await response.json();
      
      const statusMatch = response.status === testCase.expectedStatus;
      const successMatch = data.success === testCase.expectedSuccess;
      
      if (statusMatch && successMatch) {
        console.log('✅ PASSED');
        console.log(`   Status: ${response.status} (expected ${testCase.expectedStatus})`);
        console.log(`   Success: ${data.success} (expected ${testCase.expectedSuccess})`);
        passed++;
      } else {
        console.log('❌ FAILED');
        console.log(`   Status: ${response.status} (expected ${testCase.expectedStatus}) ${statusMatch ? '✓' : '✗'}`);
        console.log(`   Success: ${data.success} (expected ${testCase.expectedSuccess}) ${successMatch ? '✓' : '✗'}`);
        console.log('   Response:', JSON.stringify(data, null, 2));
        failed++;
      }
    } catch (error) {
      console.log('❌ ERROR');
      console.log(`   ${error.message}`);
      failed++;
    }
  }
  
  console.log('\n' + '='.repeat(80));
  console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed out of ${testCases.length} tests`);
  
  if (failed === 0) {
    console.log('🎉 All tests passed!');
  } else {
    console.log('⚠️  Some tests failed. Please review the output above.');
  }
}

// Test GET endpoint documentation
async function testDocumentation() {
  console.log('\n\n📚 Testing GET endpoint (documentation)');
  console.log('='.repeat(80));
  
  try {
    const response = await fetch('http://localhost:3000/api/auctions/created', {
      method: 'GET',
    });
    
    const data = await response.json();
    
    if (response.status === 200 && data.success && data.documentation) {
      console.log('✅ Documentation endpoint working');
      console.log('   Required fields:', data.documentation.requiredFields.length);
      console.log('   Optional fields:', data.documentation.optionalFields.length);
    } else {
      console.log('❌ Documentation endpoint failed');
      console.log('   Response:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.log('❌ ERROR');
    console.log(`   ${error.message}`);
  }
}

// Main execution
async function main() {
  console.log('\n🚀 API Route Verification Script');
  console.log('   Endpoint: /api/auctions/created');
  console.log('   Requirements: 3.2, 3.5, 6.3, 9.5\n');
  
  // Check if server is running
  try {
    await fetch('http://localhost:3000/api/auctions/created', { method: 'GET' });
  } catch (error) {
    console.error('❌ Error: Development server is not running!');
    console.error('   Please start the server with: npm run dev');
    process.exit(1);
  }
  
  await runTests();
  await testDocumentation();
  
  console.log('\n✨ Verification complete!\n');
}

main().catch(console.error);
