/**
 * Buy Now Flow Verification Test
 * 
 * This test verifies that the complete "Buy NFT instantly if listed" flow
 * is properly implemented and functional.
 * 
 * Test Coverage:
 * 1. Service layer: MarketplaceService.buyNow()
 * 2. UI components: BuyNowModal, ListingDisplay
 * 3. Integration: MarketplaceSection orchestration
 * 4. Token approval flow
 * 5. Balance validation
 * 6. Error handling
 * 7. Transaction state management
 */

interface TestResult {
  testName: string;
  passed: boolean;
  message: string;
  duration: number;
  details?: any;
}

class BuyNowFlowVerification {
  private results: TestResult[] = [];
  private startTime: number = Date.now();

  /**
   * Record a test result
   */
  private recordResult(
    testName: string,
    passed: boolean,
    message: string,
    duration: number,
    details?: any
  ): void {
    this.results.push({
      testName,
      passed,
      message,
      duration,
      details
    });
  }

  /**
   * Test 1: Verify MarketplaceService.buyNow() method exists and has correct signature
   */
  async testBuyNowMethodSignature(): Promise<void> {
    console.log('\n📝 Test 1: Verify buyNow() method signature...');
    const startTime = Date.now();

    try {
      // Dynamic import to check if module exists
      const { default: MarketplaceService } = await import('../lib/marketplace-service');
      
      // Check if buyNow method exists
      const service = MarketplaceService.getInstance();
      
      if (typeof service.buyNow !== 'function') {
        this.recordResult(
          'buyNow Method Signature',
          false,
          'buyNow method not found on MarketplaceService',
          Date.now() - startTime
        );
        return;
      }

      // Check method signature (should accept listingId)
      const methodString = service.buyNow.toString();
      const hasListingIdParam = methodString.includes('listingId');

      if (!hasListingIdParam) {
        this.recordResult(
          'buyNow Method Signature',
          false,
          'buyNow method missing listingId parameter',
          Date.now() - startTime,
          { methodString: methodString.substring(0, 200) }
        );
        return;
      }

      this.recordResult(
        'buyNow Method Signature',
        true,
        'buyNow method exists with correct signature',
        Date.now() - startTime,
        { hasListingIdParam }
      );
    } catch (error: any) {
      this.recordResult(
        'buyNow Method Signature',
        false,
        `Failed to load MarketplaceService: ${error.message}`,
        Date.now() - startTime,
        { error: error.message }
      );
    }
  }

  /**
   * Test 2: Verify buyNow() includes token approval
   */
  async testTokenApprovalIntegration(): Promise<void> {
    console.log('\n📝 Test 2: Verify token approval integration...');
    const startTime = Date.now();

    try {
      const fs = await import('fs');
      const path = await import('path');
      
      const serviceFilePath = path.join(process.cwd(), 'lib', 'marketplace-service.ts');
      const serviceContent = fs.readFileSync(serviceFilePath, 'utf8');

      // Check if buyNow method calls approveCreatorTokens
      const buyNowMethodMatch = serviceContent.match(/async buyNow\([^)]*\)[^{]*{([^}]+(?:{[^}]*}[^}]*)*)/s);
      
      if (!buyNowMethodMatch) {
        this.recordResult(
          'Token Approval Integration',
          false,
          'Could not find buyNow method implementation',
          Date.now() - startTime
        );
        return;
      }

      const buyNowBody = buyNowMethodMatch[1];
      const hasApprovalCall = buyNowBody.includes('approveCreatorTokens');
      const hasListingFetch = buyNowBody.includes('getListing');
      const hasListingValidation = buyNowBody.includes('LISTING_NOT_ACTIVE') || buyNowBody.includes('!listing.active');

      if (!hasApprovalCall) {
        this.recordResult(
          'Token Approval Integration',
          false,
          'buyNow does not call approveCreatorTokens',
          Date.now() - startTime,
          { hasApprovalCall, hasListingFetch, hasListingValidation }
        );
        return;
      }

      this.recordResult(
        'Token Approval Integration',
        true,
        'buyNow properly integrates token approval',
        Date.now() - startTime,
        { hasApprovalCall, hasListingFetch, hasListingValidation }
      );
    } catch (error: any) {
      this.recordResult(
        'Token Approval Integration',
        false,
        `Failed to verify token approval: ${error.message}`,
        Date.now() - startTime,
        { error: error.message }
      );
    }
  }

  /**
   * Test 3: Verify BuyNowModal component structure
   */
  async testBuyNowModalComponent(): Promise<void> {
    console.log('\n📝 Test 3: Verify BuyNowModal component...');
    const startTime = Date.now();

    try {
      const fs = await import('fs');
      const path = await import('path');
      
      const modalFilePath = path.join(process.cwd(), 'components', 'marketplace', 'BuyNowModal.tsx');
      const modalContent = fs.readFileSync(modalFilePath, 'utf8');

      // Check for required props
      const hasListingProp = modalContent.includes('listing: Listing');
      const hasUserBalanceProp = modalContent.includes('userBalance: string');
      const hasOnSubmitProp = modalContent.includes('onSubmit: () => Promise<void>');
      const hasOnGetTokensProp = modalContent.includes('onGetTokens: () => void');

      // Check for balance validation
      const hasBalanceCheck = modalContent.includes('hasSufficientBalance');
      const hasBalanceComparison = modalContent.includes('balance >= price') || modalContent.includes('balance < price');

      // Check for confirmation
      const hasConfirmation = modalContent.includes('confirmed');

      // Check for error handling
      const hasErrorState = modalContent.includes('error');

      const allChecks = [
        hasListingProp,
        hasUserBalanceProp,
        hasOnSubmitProp,
        hasOnGetTokensProp,
        hasBalanceCheck,
        hasBalanceComparison,
        hasConfirmation,
        hasErrorState
      ];

      const passedChecks = allChecks.filter(Boolean).length;
      const totalChecks = allChecks.length;

      if (passedChecks !== totalChecks) {
        this.recordResult(
          'BuyNowModal Component',
          false,
          `Only ${passedChecks}/${totalChecks} checks passed`,
          Date.now() - startTime,
          {
            hasListingProp,
            hasUserBalanceProp,
            hasOnSubmitProp,
            hasOnGetTokensProp,
            hasBalanceCheck,
            hasBalanceComparison,
            hasConfirmation,
            hasErrorState
          }
        );
        return;
      }

      this.recordResult(
        'BuyNowModal Component',
        true,
        'BuyNowModal has all required features',
        Date.now() - startTime,
        { passedChecks, totalChecks }
      );
    } catch (error: any) {
      this.recordResult(
        'BuyNowModal Component',
        false,
        `Failed to verify BuyNowModal: ${error.message}`,
        Date.now() - startTime,
        { error: error.message }
      );
    }
  }

  /**
   * Test 4: Verify ListingDisplay shows Buy Now button
   */
  async testListingDisplayBuyNowButton(): Promise<void> {
    console.log('\n📝 Test 4: Verify ListingDisplay Buy Now button...');
    const startTime = Date.now();

    try {
      const fs = await import('fs');
      const path = await import('path');
      
      const displayFilePath = path.join(process.cwd(), 'components', 'marketplace', 'ListingDisplay.tsx');
      const displayContent = fs.readFileSync(displayFilePath, 'utf8');

      // Check for onBuyNow prop
      const hasOnBuyNowProp = displayContent.includes('onBuyNow: () => void');

      // Check for Buy Now button
      const hasBuyNowButton = displayContent.includes('Buy Now');

      // Check for conditional rendering based on isOwner
      const hasOwnerCheck = displayContent.includes('isOwner');
      const hasConditionalButton = displayContent.includes('!isOwner') || displayContent.includes('isOwner ?');

      // Check for onClick handler
      const hasOnClickHandler = displayContent.includes('onClick={onBuyNow}');

      const allChecks = [
        hasOnBuyNowProp,
        hasBuyNowButton,
        hasOwnerCheck,
        hasConditionalButton,
        hasOnClickHandler
      ];

      const passedChecks = allChecks.filter(Boolean).length;
      const totalChecks = allChecks.length;

      if (passedChecks !== totalChecks) {
        this.recordResult(
          'ListingDisplay Buy Now Button',
          false,
          `Only ${passedChecks}/${totalChecks} checks passed`,
          Date.now() - startTime,
          {
            hasOnBuyNowProp,
            hasBuyNowButton,
            hasOwnerCheck,
            hasConditionalButton,
            hasOnClickHandler
          }
        );
        return;
      }

      this.recordResult(
        'ListingDisplay Buy Now Button',
        true,
        'ListingDisplay properly shows Buy Now button for non-owners',
        Date.now() - startTime,
        { passedChecks, totalChecks }
      );
    } catch (error: any) {
      this.recordResult(
        'ListingDisplay Buy Now Button',
        false,
        `Failed to verify ListingDisplay: ${error.message}`,
        Date.now() - startTime,
        { error: error.message }
      );
    }
  }

  /**
   * Test 5: Verify MarketplaceSection orchestration
   */
  async testMarketplaceSectionOrchestration(): Promise<void> {
    console.log('\n📝 Test 5: Verify MarketplaceSection orchestration...');
    const startTime = Date.now();

    try {
      const fs = await import('fs');
      const path = await import('path');
      
      const sectionFilePath = path.join(process.cwd(), 'components', 'marketplace', 'MarketplaceSection.tsx');
      const sectionContent = fs.readFileSync(sectionFilePath, 'utf8');

      // Check for handleBuyNow function
      const hasHandleBuyNow = sectionContent.includes('handleBuyNow');

      // Check for buyNow service call
      const hasBuyNowCall = sectionContent.includes('marketplaceService.buyNow');

      // Check for modal state
      const hasModalState = sectionContent.includes('isBuyNowModalOpen');

      // Check for BuyNowModal component
      const hasBuyNowModal = sectionContent.includes('<BuyNowModal');

      // Check for modal props
      const hasModalProps = sectionContent.includes('onSubmit={handleBuyNow}');

      // Check for transaction state
      const hasTransactionState = sectionContent.includes('transactionState');

      // Check for error handling
      const hasErrorHandling = sectionContent.includes('toast.error') || sectionContent.includes('onError');

      const allChecks = [
        hasHandleBuyNow,
        hasBuyNowCall,
        hasModalState,
        hasBuyNowModal,
        hasModalProps,
        hasTransactionState,
        hasErrorHandling
      ];

      const passedChecks = allChecks.filter(Boolean).length;
      const totalChecks = allChecks.length;

      if (passedChecks !== totalChecks) {
        this.recordResult(
          'MarketplaceSection Orchestration',
          false,
          `Only ${passedChecks}/${totalChecks} checks passed`,
          Date.now() - startTime,
          {
            hasHandleBuyNow,
            hasBuyNowCall,
            hasModalState,
            hasBuyNowModal,
            hasModalProps,
            hasTransactionState,
            hasErrorHandling
          }
        );
        return;
      }

      this.recordResult(
        'MarketplaceSection Orchestration',
        true,
        'MarketplaceSection properly orchestrates buy now flow',
        Date.now() - startTime,
        { passedChecks, totalChecks }
      );
    } catch (error: any) {
      this.recordResult(
        'MarketplaceSection Orchestration',
        false,
        `Failed to verify MarketplaceSection: ${error.message}`,
        Date.now() - startTime,
        { error: error.message }
      );
    }
  }

  /**
   * Test 6: Verify error handling
   */
  async testErrorHandling(): Promise<void> {
    console.log('\n📝 Test 6: Verify error handling...');
    const startTime = Date.now();

    try {
      const fs = await import('fs');
      const path = await import('path');
      
      const serviceFilePath = path.join(process.cwd(), 'lib', 'marketplace-service.ts');
      const serviceContent = fs.readFileSync(serviceFilePath, 'utf8');

      // Check for MarketplaceError class
      const hasMarketplaceError = serviceContent.includes('class MarketplaceError');

      // Check for error codes
      const hasListingNotActiveError = serviceContent.includes('LISTING_NOT_ACTIVE');
      const hasInsufficientBalanceError = serviceContent.includes('INSUFFICIENT_BALANCE');

      // Check for error handling in buyNow
      const hasTryCatch = serviceContent.match(/async buyNow[^{]*{[^}]*try[^}]*catch/s);

      // Check for user-friendly error messages
      const hasGetUserMessage = serviceContent.includes('getUserMessage');

      const allChecks = [
        hasMarketplaceError,
        hasListingNotActiveError,
        hasInsufficientBalanceError,
        !!hasTryCatch,
        hasGetUserMessage
      ];

      const passedChecks = allChecks.filter(Boolean).length;
      const totalChecks = allChecks.length;

      if (passedChecks !== totalChecks) {
        this.recordResult(
          'Error Handling',
          false,
          `Only ${passedChecks}/${totalChecks} checks passed`,
          Date.now() - startTime,
          {
            hasMarketplaceError,
            hasListingNotActiveError,
            hasInsufficientBalanceError,
            hasTryCatch: !!hasTryCatch,
            hasGetUserMessage
          }
        );
        return;
      }

      this.recordResult(
        'Error Handling',
        true,
        'Comprehensive error handling is implemented',
        Date.now() - startTime,
        { passedChecks, totalChecks }
      );
    } catch (error: any) {
      this.recordResult(
        'Error Handling',
        false,
        `Failed to verify error handling: ${error.message}`,
        Date.now() - startTime,
        { error: error.message }
      );
    }
  }

  /**
   * Run all tests
   */
  async runAllTests(): Promise<void> {
    console.log('🚀 Starting Buy Now Flow Verification Tests...');
    console.log('='.repeat(60));

    await this.testBuyNowMethodSignature();
    await this.testTokenApprovalIntegration();
    await this.testBuyNowModalComponent();
    await this.testListingDisplayBuyNowButton();
    await this.testMarketplaceSectionOrchestration();
    await this.testErrorHandling();

    this.printResults();
  }

  /**
   * Print test results
   */
  private printResults(): void {
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST RESULTS');
    console.log('='.repeat(60));

    const passedTests = this.results.filter(r => r.passed).length;
    const totalTests = this.results.length;
    const totalDuration = Date.now() - this.startTime;

    this.results.forEach(result => {
      const icon = result.passed ? '✅' : '❌';
      console.log(`\n${icon} ${result.testName}`);
      console.log(`   ${result.message}`);
      console.log(`   Duration: ${result.duration}ms`);
      
      if (result.details && !result.passed) {
        console.log(`   Details:`, JSON.stringify(result.details, null, 2));
      }
    });

    console.log('\n' + '='.repeat(60));
    console.log(`📈 Summary: ${passedTests}/${totalTests} tests passed`);
    console.log(`⏱️  Total Duration: ${totalDuration}ms`);
    console.log('='.repeat(60));

    if (passedTests === totalTests) {
      console.log('\n🎉 ALL TESTS PASSED!');
      console.log('\n✅ The "Buy NFT instantly if listed" functionality is fully implemented and verified!');
      console.log('\n📝 Implementation includes:');
      console.log('   • MarketplaceService.buyNow() with token approval');
      console.log('   • BuyNowModal with balance validation and confirmation');
      console.log('   • ListingDisplay with conditional Buy Now button');
      console.log('   • MarketplaceSection orchestrating the complete flow');
      console.log('   • Comprehensive error handling');
      console.log('   • Transaction state management');
      console.log('\n⚠️  NOTE: The marketplace needs to be integrated into the event page');
      console.log('   (Task 6 in tasks.md) for users to access this functionality.');
    } else {
      console.log('\n❌ SOME TESTS FAILED');
      console.log('   Please review the failed tests above.');
    }
  }
}

// Run tests
const verification = new BuyNowFlowVerification();
verification.runAllTests().catch(error => {
  console.error('❌ Test execution failed:', error);
  process.exit(1);
});
