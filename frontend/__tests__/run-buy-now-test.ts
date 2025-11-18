#!/usr/bin/env tsx
/**
 * Test Runner for Buy Now Flow (Task 18.3)
 * 
 * This script runs the buy now flow test from the Seaport Fuji integration test suite.
 * It validates all components needed for the buy now functionality.
 */

import { SeaportFujiIntegrationTestSuite } from './seaport-fuji-integration.test';

async function runBuyNowTest() {
  console.log('🚀 Running Buy Now Flow Test (Task 18.3)');
  console.log('='.repeat(80));
  
  const suite = new SeaportFujiIntegrationTestSuite();
  
  // Run only the buy now test
  await suite.test18_3_BuyNowFlow();
  
  const results = suite.getResults();
  
  console.log('\n' + '='.repeat(80));
  console.log('📊 TEST RESULTS');
  console.log('='.repeat(80));
  
  results.forEach(result => {
    const icon = result.passed ? '✅' : '❌';
    console.log(`\n${icon} ${result.name}`);
    console.log(`   ${result.message}`);
    
    if (result.details) {
      console.log('\n   Details:');
      if (result.details.verified) {
        console.log('   Verified:');
        result.details.verified.forEach((item: string) => {
          console.log(`     ✓ ${item}`);
        });
      }
      
      if (result.details.feeCalculation) {
        console.log('\n   Fee Calculation:');
        console.log(`     Formula: ${result.details.feeCalculation.formula}`);
        console.log(`     Percentage: ${result.details.feeCalculation.percentage}`);
      }
      
      if (result.details.executionFlow) {
        console.log('\n   Execution Flow:');
        result.details.executionFlow.forEach((step: string, index: number) => {
          console.log(`     ${index + 1}. ${step}`);
        });
      }
      
      if (result.details.nextSteps) {
        console.log('\n   Next Steps for Real Execution:');
        result.details.nextSteps.forEach((step: string) => {
          console.log(`     • ${step}`);
        });
      }
    }
  });
  
  console.log('\n' + '='.repeat(80));
  
  const allPassed = results.every(r => r.passed);
  if (allPassed) {
    console.log('✅ BUY NOW FLOW TEST PASSED');
    console.log('\nTask 18.3 is complete. All buy now flow components have been verified:');
    console.log('  • Contract accessibility on Fuji testnet');
    console.log('  • Platform fee calculation (2.5%)');
    console.log('  • Instant trade execution flow');
    console.log('  • Gas optimization strategy');
    console.log('  • Security checks');
    console.log('  • UI update flow');
    process.exit(0);
  } else {
    console.log('❌ BUY NOW FLOW TEST FAILED');
    process.exit(1);
  }
}

// Run the test
runBuyNowTest().catch(error => {
  console.error('❌ Test execution failed:', error);
  process.exit(1);
});
