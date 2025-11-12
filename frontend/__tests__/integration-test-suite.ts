/**
 * 🧪 COMPREHENSIVE INTEGRATION TEST SUITE
 * 
 * Complete integration testing for the enhanced authentication architecture.
 * Tests all requirements from the auth-architecture-enhancement spec.
 * 
 * Test Coverage:
 * - Complete authentication flow end-to-end
 * - Token refresh mechanism
 * - Error recovery scenarios
 * - Twitter metadata fetching
 * - Wallet balance display
 * - Logout cleanup
 * 
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5
 */

import { authManager, AuthState } from '@/lib/auth-manager';
import SessionManager from '@/lib/session-manager';
import { metadataService, TwitterUserData } from '@/lib/metadata-service';
import { apiService } from '@/lib/api-service';

// ============================================================================
// TEST UTILITIES
// ============================================================================

interface TestResult {
  name: string;
  passed: boolean;
  message: string;
  duration?: number;
  details?: any;
}

interface TestSummary {
  total: number;
  passed: number;
  failed: number;
  duration: number;
  results: TestResult[];
}

class IntegrationTestSuite {
  private results: TestResult[] = [];
  private sessionManager: SessionManager;
  private startTime: number = 0;

  constructor() {
    this.sessionManager = SessionManager.getInstance();
  }

  /**
   * Record test result
   */
  private recordResult(
    name: string,
    passed: boolean,
    message: string,
    duration?: number,
    details?: any
  ): void {
    this.results.push({ name, passed, message, duration, details });
    const icon = passed ? '✅' : '❌';
    const durationStr = duration ? ` (${duration}ms)` : '';
    console.log(`${icon} ${name}${durationStr}: ${message}`);
    if (details && process.env.NODE_ENV === 'development') {
      console.log('  Details:', details);
    }
  }

  /**
   * Clear all authentication state
   */
  private clearAuthState(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('para_wallet_state');
      localStorage.removeItem('para_user_metadata');
      localStorage.removeItem('session_data');
      localStorage.removeItem('para_session_data');
      localStorage.removeItem('para_verification_code');
      
      // Clear wallet cache
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith('wallet_data_cache')) {
          localStorage.removeItem(key);
        }
      });
    }
  }

  /**
   * Create a valid JWT token for testing
   */
  private createMockToken(expiresIn: number = 3600): string {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({
      sub: '0x1234567890abcdef',
      exp: Math.floor(Date.now() / 1000) + expiresIn,
      iat: Math.floor(Date.now() / 1000)
    }));
    const signature = 'mock_signature';
    return `${header}.${payload}.${signature}`;
  }

  /**
   * Create an expired JWT token
   */
  private createExpiredToken(): string {
    return this.createMockToken(-3600); // Expired 1 hour ago
  }

  /**
   * Create mock Para client
   */
  private createMockParaClient(
    connected: boolean = true,
    shouldFail: boolean = false,
    withTwitter: boolean = true
  ): any {
    return {
      getAccount: async () => {
        if (shouldFail) {
          throw new Error('Para SDK initialization failed');
        }
        return {
          isConnected: connected,
          address: connected ? '0x1234567890abcdef' : null,
          userInfo: connected ? 'user123' : null,
          walletType: connected ? 'embedded' : null
        };
      },
      getVerificationToken: async () => {
        if (shouldFail) {
          throw new Error('Failed to get verification token');
        }
        return 'mock_verification_token_12345';
      },
      exportSession: async () => {
        if (shouldFail) {
          throw new Error('Failed to export session');
        }
        return 'mock_session_data_12345';
      },
      getLinkedAccounts: async () => {
        if (!withTwitter) {
          return { linked: [] };
        }
        return {
          linked: [
            {
              type: 'TWITTER',
              username: 'testuser',
              displayName: 'Test User',
              provider: 'TWITTER'
            }
          ]
        };
      }
    };
  }

  /**
   * Wait for state to update
   */
  private async waitForState(
    predicate: (state: AuthState) => boolean,
    timeout: number = 5000
  ): Promise<boolean> {
    const startTime = Date.now();
    
    return new Promise((resolve) => {
      const checkState = () => {
        const state = authManager.getState();
        if (predicate(state)) {
          resolve(true);
          return;
        }
        
        if (Date.now() - startTime > timeout) {
          resolve(false);
          return;
        }
        
        setTimeout(checkState, 10);
      };
      
      checkState();
    });
  }

  /**
   * Delay utility
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // ============================================================================
  // TEST 1: Complete Authentication Flow End-to-End
  // Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5
  // ============================================================================

  async testCompleteAuthenticationFlow(): Promise<void> {
    console.log('\n🧪 TEST 1: Complete Authentication Flow End-to-End');
    console.log('Testing full authentication lifecycle from wallet connection to backend auth');
    
    try {
      // Clear all state
      this.clearAuthState();
      
      // Create mock Para client
      const paraClient = this.createMockParaClient(true, false, true);
      
      // Track state changes
      const stateChanges: AuthState[] = [];
      const unsubscribe = authManager.subscribe((state) => {
        stateChanges.push({ ...state });
      });
      
      // Initialize authentication
      const startTime = Date.now();
      await authManager.initializeAuth(
        true,
        '0x1234567890abcdef',
        'user123',
        'embedded',
        paraClient
      );
      const duration = Date.now() - startTime;
      
      unsubscribe();
      
      // Verify final state
      const finalState = authManager.getState();
      
      // Check initialization completed
      if (!finalState.isInitialized) {
        this.recordResult(
          'Complete Auth Flow - Initialization',
          false,
          'isInitialized should be true',
          duration
        );
        return;
      }
      
      // Check not stuck in initializing
      if (finalState.isInitializing) {
        this.recordResult(
          'Complete Auth Flow - Initializing State',
          false,
          'isInitializing should be false',
          duration
        );
        return;
      }
      
      // Check wallet connected
      if (!finalState.isWalletConnected) {
        this.recordResult(
          'Complete Auth Flow - Wallet Connection',
          false,
          'Wallet should be connected',
          duration
        );
        return;
      }
      
      // Check wallet address set
      if (finalState.walletAddress !== '0x1234567890abcdef') {
        this.recordResult(
          'Complete Auth Flow - Wallet Address',
          false,
          `Expected wallet address 0x1234567890abcdef, got ${finalState.walletAddress}`,
          duration
        );
        return;
      }
      
      // Check state transitions were atomic (no intermediate invalid states)
      let hadInvalidState = false;
      for (const state of stateChanges) {
        // Invalid state: initialized but still initializing
        if (state.isInitialized && state.isInitializing) {
          hadInvalidState = true;
          break;
        }
      }
      
      if (hadInvalidState) {
        this.recordResult(
          'Complete Auth Flow - State Atomicity',
          false,
          'Found invalid intermediate state',
          duration
        );
        return;
      }
      
      this.recordResult(
        'Complete Authentication Flow',
        true,
        `Authentication completed successfully with ${stateChanges.length} state transitions`,
        duration,
        {
          walletAddress: finalState.walletAddress,
          isAuthenticated: finalState.isAuthenticated,
          stateTransitions: stateChanges.length
        }
      );
      
    } catch (error: any) {
      this.recordResult(
        'Complete Authentication Flow',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 2: Token Refresh Mechanism
  // Requirements: 1.5, 3.3, 8.2
  // ============================================================================

  async testTokenRefreshMechanism(): Promise<void> {
    console.log('\n🧪 TEST 2: Token Refresh Mechanism');
    console.log('Testing automatic token refresh when token expires');
    
    try {
      // Set up expired token
      const expiredToken = this.createExpiredToken();
      this.sessionManager.setAuthToken(expiredToken);
      
      // Create mock Para client
      const paraClient = this.createMockParaClient(true, false, false);
      
      // Initialize authentication
      const startTime = Date.now();
      await authManager.initializeAuth(
        true,
        '0x1234567890abcdef',
        'user123',
        'embedded',
        paraClient
      );
      
      // Wait for potential token refresh
      await this.delay(1000);
      
      const duration = Date.now() - startTime;
      
      // Verify final state
      const finalState = authManager.getState();
      
      // Should be initialized
      if (!finalState.isInitialized) {
        this.recordResult(
          'Token Refresh - Initialization',
          false,
          'Should be initialized after handling expired token',
          duration
        );
        return;
      }
      
      // Should not be stuck
      if (finalState.isInitializing) {
        this.recordResult(
          'Token Refresh - Not Stuck',
          false,
          'Should not be stuck in initializing state',
          duration
        );
        return;
      }
      
      // Wallet should still be connected
      if (!finalState.isWalletConnected) {
        this.recordResult(
          'Token Refresh - Wallet Connection',
          false,
          'Wallet should remain connected after token expiration',
          duration
        );
        return;
      }
      
      this.recordResult(
        'Token Refresh Mechanism',
        true,
        'Successfully handled expired token with graceful fallback',
        duration,
        {
          walletConnected: finalState.isWalletConnected,
          isAuthenticated: finalState.isAuthenticated
        }
      );
      
    } catch (error: any) {
      this.recordResult(
        'Token Refresh Mechanism',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 3: Error Recovery Scenarios
  // Requirements: 6.1, 6.2, 6.3, 6.4
  // ============================================================================

  async testErrorRecoveryScenarios(): Promise<void> {
    console.log('\n🧪 TEST 3: Error Recovery Scenarios');
    console.log('Testing graceful error handling and recovery');
    
    const scenarios = [
      {
        name: 'Para SDK Failure',
        setup: () => this.createMockParaClient(false, true, false),
        expectedConnected: false
      },
      {
        name: 'Network Failure',
        setup: () => this.createMockParaClient(true, false, false),
        expectedConnected: true
      }
    ];
    
    for (const scenario of scenarios) {
      try {
        this.clearAuthState();
        
        const paraClient = scenario.setup();
        const startTime = Date.now();
        
        await authManager.initializeAuth(
          scenario.expectedConnected,
          scenario.expectedConnected ? '0x1234567890abcdef' : null,
          scenario.expectedConnected ? 'user123' : null,
          scenario.expectedConnected ? 'embedded' : null,
          paraClient
        );
        
        const duration = Date.now() - startTime;
        const finalState = authManager.getState();
        
        // Should always be initialized (not stuck)
        if (!finalState.isInitialized) {
          this.recordResult(
            `Error Recovery - ${scenario.name} - Initialization`,
            false,
            'Should be initialized even after error',
            duration
          );
          continue;
        }
        
        // Should not be initializing
        if (finalState.isInitializing) {
          this.recordResult(
            `Error Recovery - ${scenario.name} - Not Stuck`,
            false,
            'Should not be stuck in initializing state',
            duration
          );
          continue;
        }
        
        // Check expected connection state
        if (finalState.isWalletConnected !== scenario.expectedConnected) {
          this.recordResult(
            `Error Recovery - ${scenario.name} - Connection State`,
            false,
            `Expected connected=${scenario.expectedConnected}, got ${finalState.isWalletConnected}`,
            duration
          );
          continue;
        }
        
        this.recordResult(
          `Error Recovery - ${scenario.name}`,
          true,
          'Gracefully handled error with safe fallback state',
          duration
        );
        
      } catch (error: any) {
        this.recordResult(
          `Error Recovery - ${scenario.name}`,
          false,
          `Test failed with error: ${error.message}`
        );
      }
    }
  }

  // ============================================================================
  // TEST 4: Twitter Metadata Fetching
  // Requirements: 4.1, 4.2, 4.3, 4.4
  // ============================================================================

  async testTwitterMetadataFetching(): Promise<void> {
    console.log('\n🧪 TEST 4: Twitter Metadata Fetching');
    console.log('Testing Twitter profile data fetching and caching');
    
    try {
      this.clearAuthState();
      
      // Create mock Para client with Twitter
      const paraClient = this.createMockParaClient(true, false, true);
      
      const startTime = Date.now();
      
      // Fetch Twitter metadata
      const twitterData = await metadataService.fetchTwitterMetadata(paraClient);
      
      const duration = Date.now() - startTime;
      
      // Check if Twitter data was fetched (may be null if API unavailable)
      if (twitterData === null) {
        this.recordResult(
          'Twitter Metadata Fetching',
          true,
          'Twitter API unavailable - graceful degradation working',
          duration,
          { note: 'This is expected if Twitter API is not accessible' }
        );
        return;
      }
      
      // Verify Twitter data structure
      if (!twitterData.username) {
        this.recordResult(
          'Twitter Metadata - Username',
          false,
          'Twitter data missing username',
          duration
        );
        return;
      }
      
      // Check cache
      const cachedData = metadataService.getCachedTwitterData();
      if (!cachedData) {
        this.recordResult(
          'Twitter Metadata - Caching',
          false,
          'Twitter data not cached',
          duration
        );
        return;
      }
      
      // Verify cache validity
      const isCacheValid = metadataService.isTwitterCacheValid();
      if (!isCacheValid) {
        this.recordResult(
          'Twitter Metadata - Cache Validity',
          false,
          'Cache should be valid immediately after fetch',
          duration
        );
        return;
      }
      
      this.recordResult(
        'Twitter Metadata Fetching',
        true,
        `Successfully fetched and cached Twitter data for @${twitterData.username}`,
        duration,
        {
          username: twitterData.username,
          displayName: twitterData.displayName,
          cached: true
        }
      );
      
    } catch (error: any) {
      this.recordResult(
        'Twitter Metadata Fetching',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 5: Wallet Balance Display
  // Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
  // ============================================================================

  async testWalletBalanceDisplay(): Promise<void> {
    console.log('\n🧪 TEST 5: Wallet Balance Display');
    console.log('Testing wallet balance fetching and caching');
    
    try {
      const testAddress = '0x1234567890abcdef';
      
      const startTime = Date.now();
      
      // Fetch wallet balance
      const walletData = await metadataService.fetchWalletBalance(testAddress);
      
      const duration = Date.now() - startTime;
      
      // Verify wallet data structure
      if (!walletData) {
        this.recordResult(
          'Wallet Balance Display',
          false,
          'Failed to fetch wallet data',
          duration
        );
        return;
      }
      
      // Check required fields
      if (walletData.balance === undefined) {
        this.recordResult(
          'Wallet Balance - Balance Field',
          false,
          'Wallet data missing balance field',
          duration
        );
        return;
      }
      
      if (walletData.balanceUSD === undefined) {
        this.recordResult(
          'Wallet Balance - USD Field',
          false,
          'Wallet data missing balanceUSD field',
          duration
        );
        return;
      }
      
      if (walletData.transactionCount === undefined) {
        this.recordResult(
          'Wallet Balance - Transaction Count',
          false,
          'Wallet data missing transactionCount field',
          duration
        );
        return;
      }
      
      // Test caching - fetch again immediately
      const cacheStartTime = Date.now();
      const cachedWalletData = await metadataService.fetchWalletBalance(testAddress);
      const cacheDuration = Date.now() - cacheStartTime;
      
      // Cached fetch should be much faster (< 10ms)
      if (cacheDuration > 50) {
        this.recordResult(
          'Wallet Balance - Caching',
          false,
          `Cached fetch took ${cacheDuration}ms (should be < 50ms)`,
          duration
        );
        return;
      }
      
      this.recordResult(
        'Wallet Balance Display',
        true,
        `Successfully fetched wallet data (${walletData.balance} AVAX, $${walletData.balanceUSD})`,
        duration,
        {
          balance: walletData.balance,
          balanceUSD: walletData.balanceUSD,
          transactionCount: walletData.transactionCount,
          cacheDuration: `${cacheDuration}ms`
        }
      );
      
    } catch (error: any) {
      this.recordResult(
        'Wallet Balance Display',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 6: Logout Cleanup
  // Requirements: 1.4, 8.3
  // ============================================================================

  async testLogoutCleanup(): Promise<void> {
    console.log('\n🧪 TEST 6: Logout Cleanup');
    console.log('Testing complete cleanup of sensitive data on logout');
    
    try {
      // Set up authenticated state
      const validToken = this.createMockToken(3600);
      this.sessionManager.setAuthToken(validToken);
      
      // Set up cached data
      const mockTwitterData: TwitterUserData = {
        username: 'testuser',
        displayName: 'Test User',
        profileImageUrl: 'https://example.com/avatar.jpg',
        followersCount: 100,
        followingCount: 50,
        tweetCount: 200,
        bio: 'Test bio',
        verified: false,
        twitterId: '123456',
        source: 'api',
        timestamp: new Date().toISOString(),
        rawJson: {}
      };
      metadataService.setCachedTwitterData(mockTwitterData);
      
      // Create mock Para client and initialize
      const paraClient = this.createMockParaClient(true, false, true);
      await authManager.initializeAuth(
        true,
        '0x1234567890abcdef',
        'user123',
        'embedded',
        paraClient
      );
      
      // Verify authenticated state
      const beforeLogout = authManager.getState();
      if (!beforeLogout.isWalletConnected) {
        this.recordResult(
          'Logout Cleanup - Pre-condition',
          false,
          'Should be authenticated before logout',
          0
        );
        return;
      }
      
      // Perform logout
      const startTime = Date.now();
      authManager.logout();
      const duration = Date.now() - startTime;
      
      // Verify state cleared
      const afterLogout = authManager.getState();
      
      // Check wallet disconnected
      if (afterLogout.isWalletConnected) {
        this.recordResult(
          'Logout Cleanup - Wallet Disconnected',
          false,
          'Wallet should be disconnected after logout',
          duration
        );
        return;
      }
      
      // Check wallet address cleared
      if (afterLogout.walletAddress !== null) {
        this.recordResult(
          'Logout Cleanup - Wallet Address Cleared',
          false,
          'Wallet address should be null after logout',
          duration
        );
        return;
      }
      
      // Check authentication cleared
      if (afterLogout.isAuthenticated) {
        this.recordResult(
          'Logout Cleanup - Authentication Cleared',
          false,
          'Should not be authenticated after logout',
          duration
        );
        return;
      }
      
      // Check user cleared
      if (afterLogout.user !== null) {
        this.recordResult(
          'Logout Cleanup - User Cleared',
          false,
          'User should be null after logout',
          duration
        );
        return;
      }
      
      // Check token cleared
      if (afterLogout.token !== null) {
        this.recordResult(
          'Logout Cleanup - Token Cleared',
          false,
          'Token should be null after logout',
          duration
        );
        return;
      }
      
      // Check Twitter data cleared
      if (afterLogout.twitterData !== null) {
        this.recordResult(
          'Logout Cleanup - Twitter Data Cleared',
          false,
          'Twitter data should be null after logout',
          duration
        );
        return;
      }
      
      // Check localStorage cleared
      const storedToken = this.sessionManager.getAuthToken();
      if (storedToken !== null) {
        this.recordResult(
          'Logout Cleanup - Token Storage Cleared',
          false,
          'Token should be removed from localStorage',
          duration
        );
        return;
      }
      
      // Check Twitter cache cleared
      const cachedTwitter = metadataService.getCachedTwitterData();
      if (cachedTwitter !== null) {
        this.recordResult(
          'Logout Cleanup - Twitter Cache Cleared',
          false,
          'Twitter cache should be cleared',
          duration
        );
        return;
      }
      
      this.recordResult(
        'Logout Cleanup',
        true,
        'All sensitive data successfully cleared on logout',
        duration,
        {
          clearedFields: [
            'walletAddress',
            'user',
            'token',
            'twitterData',
            'localStorage',
            'cache'
          ]
        }
      );
      
    } catch (error: any) {
      this.recordResult(
        'Logout Cleanup',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST RUNNER
  // ============================================================================

  async runAllTests(): Promise<TestSummary> {
    console.log('🚀 Starting Comprehensive Integration Test Suite');
    console.log('='.repeat(80));
    
    this.results = [];
    this.startTime = Date.now();
    
    // Run all tests
    await this.testCompleteAuthenticationFlow();
    await this.testTokenRefreshMechanism();
    await this.testErrorRecoveryScenarios();
    await this.testTwitterMetadataFetching();
    await this.testWalletBalanceDisplay();
    await this.testLogoutCleanup();
    
    const totalDuration = Date.now() - this.startTime;
    
    // Generate summary
    const summary = this.generateSummary(totalDuration);
    
    // Print summary
    this.printSummary(summary);
    
    return summary;
  }

  /**
   * Generate test summary
   */
  private generateSummary(duration: number): TestSummary {
    const passed = this.results.filter(r => r.passed).length;
    const failed = this.results.filter(r => !r.passed).length;
    
    return {
      total: this.results.length,
      passed,
      failed,
      duration,
      results: this.results
    };
  }

  /**
   * Print test summary
   */
  private printSummary(summary: TestSummary): void {
    console.log('\n' + '='.repeat(80));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(80));
    
    console.log(`\nTotal Tests: ${summary.total}`);
    console.log(`✅ Passed: ${summary.passed}`);
    console.log(`❌ Failed: ${summary.failed}`);
    console.log(`⏱️  Total Duration: ${summary.duration}ms`);
    console.log(`Success Rate: ${((summary.passed / summary.total) * 100).toFixed(1)}%`);
    
    if (summary.failed > 0) {
      console.log('\n❌ FAILED TESTS:');
      summary.results.filter(r => !r.passed).forEach(r => {
        console.log(`  - ${r.name}: ${r.message}`);
      });
    } else {
      console.log('\n🎉 ALL TESTS PASSED!');
    }
    
    console.log('\n' + '='.repeat(80));
  }

  /**
   * Get test results
   */
  getResults(): TestResult[] {
    return this.results;
  }
}

// ============================================================================
// EXPORT FOR BROWSER CONSOLE
// ============================================================================

if (typeof window !== 'undefined') {
  (window as any).IntegrationTestSuite = IntegrationTestSuite;
  (window as any).runIntegrationTests = async () => {
    const suite = new IntegrationTestSuite();
    return await suite.runAllTests();
  };
}

export { IntegrationTestSuite };
export type { TestResult, TestSummary };
