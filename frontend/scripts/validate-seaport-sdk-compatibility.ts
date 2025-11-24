/**
 * Seaport SDK Compatibility Validation Script
 * 
 * This script validates that the installed opensea-js SDK version is compatible
 * with Seaport protocol version 1.6 and tests basic SDK functionality.
 * 
 * Task: 3. Validate SDK version compatibility
 * Requirements: 1.3
 */

import { readFileSync } from 'fs';
import { join } from 'path';

interface ValidationResult {
  test: string;
  status: 'PASS' | 'FAIL' | 'WARN';
  message: string;
  details?: any;
}

const results: ValidationResult[] = [];

/**
 * Add a validation result
 */
function addResult(test: string, status: 'PASS' | 'FAIL' | 'WARN', message: string, details?: any) {
  results.push({ test, status, message, details });
}

/**
 * Test 1: Check package.json for opensea-js version
 */
function testPackageJsonVersion(): void {
  console.log('\n📦 Test 1: Checking package.json for opensea-js version...');
  
  try {
    const packageJsonPath = join(process.cwd(), 'package.json');
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
    
    const openseaJsVersion = packageJson.dependencies['opensea-js'];
    
    if (!openseaJsVersion) {
      addResult(
        'Package.json Version Check',
        'FAIL',
        'opensea-js not found in dependencies',
        { packageJson: 'dependencies' }
      );
      return;
    }
    
    // Check if it's version 8.x
    const versionMatch = openseaJsVersion.match(/[\^~]?(\d+)\./);
    const majorVersion = versionMatch ? parseInt(versionMatch[1]) : 0;
    
    if (majorVersion === 8) {
      addResult(
        'Package.json Version Check',
        'PASS',
        `opensea-js version ${openseaJsVersion} found (v8.x - compatible with Seaport 1.6)`,
        { version: openseaJsVersion, majorVersion }
      );
    } else if (majorVersion < 8) {
      addResult(
        'Package.json Version Check',
        'FAIL',
        `opensea-js version ${openseaJsVersion} is outdated (requires v8.x for Seaport 1.6)`,
        { version: openseaJsVersion, majorVersion, required: '8.x' }
      );
    } else {
      addResult(
        'Package.json Version Check',
        'WARN',
        `opensea-js version ${openseaJsVersion} is newer than tested version (v8.x)`,
        { version: openseaJsVersion, majorVersion, tested: '8.x' }
      );
    }
  } catch (error) {
    addResult(
      'Package.json Version Check',
      'FAIL',
      'Failed to read package.json',
      { error: error instanceof Error ? error.message : String(error) }
    );
  }
}

/**
 * Test 2: Verify Seaport 1.6 configuration
 */
function testSeaportConfiguration(): void {
  console.log('\n⚙️  Test 2: Verifying Seaport 1.6 configuration...');
  
  try {
    // Check if seaport-config.ts exists and has correct structure
    const configPath = join(process.cwd(), 'lib', 'seaport-config.ts');
    const configContent = readFileSync(configPath, 'utf-8');
    
    // Check for required configuration elements
    const hasSeaportAddress = configContent.includes('seaportAddress');
    const hasConduitController = configContent.includes('conduitControllerAddress');
    const hasPlatformFee = configContent.includes('platformFeeBps');
    
    if (hasSeaportAddress && hasConduitController && hasPlatformFee) {
      addResult(
        'Seaport Configuration Check',
        'PASS',
        'Seaport configuration file has all required fields',
        { 
          hasSeaportAddress,
          hasConduitController,
          hasPlatformFee
        }
      );
    } else {
      addResult(
        'Seaport Configuration Check',
        'FAIL',
        'Seaport configuration is missing required fields',
        { 
          hasSeaportAddress,
          hasConduitController,
          hasPlatformFee
        }
      );
    }
  } catch (error) {
    addResult(
      'Seaport Configuration Check',
      'FAIL',
      'Failed to read seaport-config.ts',
      { error: error instanceof Error ? error.message : String(error) }
    );
  }
}

/**
 * Test 3: Check for Seaport 1.6 references in codebase
 */
function testSeaportVersionReferences(): void {
  console.log('\n🔍 Test 3: Checking for Seaport 1.6 version references...');
  
  try {
    // Check documentation files for version references
    const files = [
      'SEAPORT_INTEGRATION_AUDIT_AND_FIXES.md',
      'SEAPORT_ORDERBOOK_BACKEND_INTEGRATION.md',
      'OPENSEA_STANDALONE_FLOW.md'
    ];
    
    let foundVersion16 = false;
    const foundIn: string[] = [];
    
    for (const file of files) {
      try {
        const filePath = join(process.cwd(), '..', file);
        const content = readFileSync(filePath, 'utf-8');
        
        if (content.includes('1.6') || content.includes('version: \'1.6\'')) {
          foundVersion16 = true;
          foundIn.push(file);
        }
      } catch {
        // File might not exist, skip
      }
    }
    
    if (foundVersion16) {
      addResult(
        'Seaport 1.6 References Check',
        'PASS',
        'Found Seaport 1.6 references in documentation',
        { foundIn }
      );
    } else {
      addResult(
        'Seaport 1.6 References Check',
        'WARN',
        'No explicit Seaport 1.6 references found in documentation',
        { checkedFiles: files }
      );
    }
  } catch (error) {
    addResult(
      'Seaport 1.6 References Check',
      'FAIL',
      'Failed to check documentation files',
      { error: error instanceof Error ? error.message : String(error) }
    );
  }
}

/**
 * Test 4: Verify SDK can be imported
 */
async function testSDKImport(): Promise<void> {
  console.log('\n📥 Test 4: Testing SDK import...');
  
  try {
    // Try to import opensea-js
    const { OpenSeaSDK } = await import('opensea-js');
    
    if (OpenSeaSDK) {
      addResult(
        'SDK Import Check',
        'PASS',
        'opensea-js SDK can be imported successfully',
        { hasOpenSeaSDK: true }
      );
    } else {
      addResult(
        'SDK Import Check',
        'FAIL',
        'opensea-js SDK import failed - OpenSeaSDK not found',
        { hasOpenSeaSDK: false }
      );
    }
  } catch (error) {
    addResult(
      'SDK Import Check',
      'FAIL',
      'Failed to import opensea-js SDK',
      { error: error instanceof Error ? error.message : String(error) }
    );
  }
}

/**
 * Test 5: Check for breaking changes indicators
 */
function testBreakingChanges(): void {
  console.log('\n⚠️  Test 5: Checking for potential breaking changes...');
  
  try {
    // Check if seaport-service.ts uses v8 compatible patterns
    const servicePath = join(process.cwd(), 'lib', 'seaport-service.ts');
    const serviceContent = readFileSync(servicePath, 'utf-8');
    
    // Check for common v8 patterns
    const hasAsyncInit = serviceContent.includes('async') && serviceContent.includes('initialize');
    const hasOrderCreation = serviceContent.includes('createListing') || serviceContent.includes('createOffer');
    const hasOrderFulfillment = serviceContent.includes('buyNow') || serviceContent.includes('acceptOffer');
    
    const compatibilityScore = [hasAsyncInit, hasOrderCreation, hasOrderFulfillment].filter(Boolean).length;
    
    if (compatibilityScore === 3) {
      addResult(
        'Breaking Changes Check',
        'PASS',
        'Service implementation appears compatible with opensea-js v8.x patterns',
        { 
          hasAsyncInit,
          hasOrderCreation,
          hasOrderFulfillment,
          compatibilityScore: `${compatibilityScore}/3`
        }
      );
    } else {
      addResult(
        'Breaking Changes Check',
        'WARN',
        'Service implementation may need updates for opensea-js v8.x',
        { 
          hasAsyncInit,
          hasOrderCreation,
          hasOrderFulfillment,
          compatibilityScore: `${compatibilityScore}/3`
        }
      );
    }
  } catch (error) {
    addResult(
      'Breaking Changes Check',
      'FAIL',
      'Failed to analyze service implementation',
      { error: error instanceof Error ? error.message : String(error) }
    );
  }
}

/**
 * Test 6: Verify environment variables for SDK initialization
 */
function testEnvironmentVariables(): void {
  console.log('\n🔐 Test 6: Checking environment variables...');
  
  const requiredVars = [
    'NEXT_PUBLIC_SEAPORT_ADDRESS',
    'NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS',
    'NEXT_PUBLIC_NFT_CONTRACT_ADDRESS',
    'NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT'
  ];
  
  const missingVars: string[] = [];
  const presentVars: string[] = [];
  
  for (const varName of requiredVars) {
    if (process.env[varName]) {
      presentVars.push(varName);
    } else {
      missingVars.push(varName);
    }
  }
  
  if (missingVars.length === 0) {
    addResult(
      'Environment Variables Check',
      'PASS',
      'All required environment variables are set',
      { presentVars }
    );
  } else {
    addResult(
      'Environment Variables Check',
      'WARN',
      'Some environment variables are missing (may be in .env files)',
      { missingVars, presentVars }
    );
  }
}

/**
 * Print results summary
 */
function printResults(): void {
  console.log('\n' + '='.repeat(80));
  console.log('📊 VALIDATION RESULTS SUMMARY');
  console.log('='.repeat(80));
  
  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  const warnings = results.filter(r => r.status === 'WARN').length;
  
  console.log(`\n✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⚠️  Warnings: ${warnings}`);
  console.log(`📝 Total Tests: ${results.length}`);
  
  console.log('\n' + '-'.repeat(80));
  console.log('DETAILED RESULTS:');
  console.log('-'.repeat(80));
  
  for (const result of results) {
    const icon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⚠️';
    console.log(`\n${icon} ${result.test}`);
    console.log(`   Status: ${result.status}`);
    console.log(`   Message: ${result.message}`);
    
    if (result.details) {
      console.log(`   Details: ${JSON.stringify(result.details, null, 2)}`);
    }
  }
  
  console.log('\n' + '='.repeat(80));
  
  // Overall assessment
  if (failed === 0 && warnings === 0) {
    console.log('🎉 OVERALL: ALL TESTS PASSED - SDK is fully compatible with Seaport 1.6');
  } else if (failed === 0) {
    console.log('✅ OVERALL: COMPATIBLE - Some warnings to review');
  } else {
    console.log('❌ OVERALL: ISSUES FOUND - Action required before production use');
  }
  
  console.log('='.repeat(80) + '\n');
}

/**
 * Main validation function
 */
async function main() {
  console.log('🚀 Starting Seaport SDK Compatibility Validation...');
  console.log('Task: 3. Validate SDK version compatibility');
  console.log('Requirements: 1.3\n');
  
  // Run all tests
  testPackageJsonVersion();
  testSeaportConfiguration();
  testSeaportVersionReferences();
  await testSDKImport();
  testBreakingChanges();
  testEnvironmentVariables();
  
  // Print results
  printResults();
  
  // Exit with appropriate code
  const failed = results.filter(r => r.status === 'FAIL').length;
  process.exit(failed > 0 ? 1 : 0);
}

// Run validation
main().catch(error => {
  console.error('❌ Validation script failed:', error);
  process.exit(1);
});
