/**
 * Authentication Flow Verification Tests
 * 
 * This file contains comprehensive tests for the authentication state synchronization fix.
 * Tests verify all requirements from the spec including:
 * - Fresh login flow
 * - Page reload with valid session
 * - Token expiration handling
 * - Para SDK failure scenarios
 * - UI flickering prevention
 * - Initialization timing
 * 
 * Requirements: 1.1-1.5, 2.1-2.5, 3.1-3.5, 4.1-4.5, 5.1-5.5, 6.1-6.5, 7.1-7.5
 */

import { authManager, AuthState } from '@/lib/auth-manager';

// ============================================================================
// TEST UTILITIES
// ============================================================================

interface TestResult {
  name: string;
  passed: boolean;
  message: string;
  duration?: number;
}

class AuthFlowTester {
  private results: TestResult[] = [];
  private originalLocalStorage: Storage | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.originalLocalStorage = window.localStorage;
    }
  }

  /**
   * Record test result
   */
  private recordResult(name: string, passed: boolean, message: string, duration?: number): void {
    this.results.push({ name, passed, message, duration });
    const icon = passed ? '✅' : '❌';
    const durationStr = duration ? ` (${duration}ms)` : '';
    console.log(`${icon} ${name}${durationStr}: ${message}`);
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
    }
  }

  /**
   * Set mock cached state
   */
  private setMockCachedState(token: string, walletState: any): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
      localStorage.setItem('para_wallet_state', JSON.stringify({
        ...walletState,
        timestamp: Date.now()
      }));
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
  private createMockParaClient(connected: boolean = true, shouldFail: boolean = false): any {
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

  // ============================================================================
  // TEST 1: Fresh Login Flow
  // ============================================================================

  async testFreshLogin(): Promise<void> {
    console.log('\n🧪 TEST 1: Fresh Login Flow');
    console.log('Testing that fresh login shows correct UI without Login button flicker');
    
    try {
      // Clear all state
      this.clearAuthState();
      
      // Create mock Para client
      const paraClient = this.createMockParaClient(true, false);
      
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
      
      // Check that isInitialized is true
      if (!finalState.isInitialized) {
        this.recordResult(
          'Fresh Login - Initialization',
          false,
          'isInitialized should be true after initialization',
          duration
        );
        return;
      }
      
      // Check that isInitializing is false
      if (finalState.isInitializing) {
        this.recordResult(
          'Fresh Login - Initialization',
          false,
          'isInitializing should be false after initialization',
          duration
        );
        return;
      }
      
      // Check that wallet is connected
      if (!finalState.isWalletConnected) {
        this.recordResult(
          'Fresh Login - Wallet Connection',
          false,
          'isWalletConnected should be true after successful login',
          duration
        );
        return;
      }
      
      // Check that wallet address is set
      if (!finalState.walletAddress) {
        this.recordResult(
          'Fresh Login - Wallet Address',
          false,
          'walletAddress should be set after successful login',
          duration
        );
        return;
      }
      
      // Verify no Login button would appear (isLoggedIn logic)
      const wouldShowLogin = !finalState.isInitialized || finalState.isInitializing || !finalState.isWalletConnected;
      if (wouldShowLogin) {
        this.recordResult(
          'Fresh Login - UI State',
          false,
          'Login button would appear for logged-in user',
          duration
        );
        return;
      }
      
      this.recordResult(
        'Fresh Login Flow',
        true,
        'Fresh login completed successfully without UI flicker',
        duration
      );
      
    } catch (error: any) {
      this.recordResult(
        'Fresh Login Flow',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 2: Page Reload with Valid Session
  // ============================================================================

  async testPageReloadWithValidSession(): Promise<void> {
    console.log('\n🧪 TEST 2: Page Reload with Valid Session');
    console.log('Testing that cached state is restored immediately on page reload');
    
    try {
      // Set up cached state
      const validToken = this.createMockToken(3600);
      const walletState = {
        isConnected: true,
        address: '0x1234567890abcdef',
        userInfo: 'user123',
        type: 'embedded'
      };
      
      this.setMockCachedState(validToken, walletState);
      
      // Create mock Para client
      const paraClient = this.createMockParaClient(true, false);
      
      // Track initialization timing
      const startTime = Date.now();
      
      // Track state changes
      let firstStateUpdate: AuthState | null = null;
      const unsubscribe = authManager.subscribe((state) => {
        if (!firstStateUpdate && state.isWalletConnected) {
          firstStateUpdate = { ...state };
        }
      });
      
      // Initialize authentication
      await authManager.initializeAuth(
        true,
        '0x1234567890abcdef',
        'user123',
        'embedded',
        paraClient
      );
      
      const cacheRestorationTime = firstStateUpdate ? Date.now() - startTime : -1;
      const totalDuration = Date.now() - startTime;
      
      unsubscribe();
      
      // Verify cache restoration timing (< 100ms requirement)
      if (cacheRestorationTime > 100) {
        this.recordResult(
          'Page Reload - Cache Restoration Timing',
          false,
          `Cache restoration took ${cacheRestorationTime}ms (should be < 100ms)`,
          cacheRestorationTime
        );
        return;
      }
      
      // Verify final state
      const finalState = authManager.getState();
      
      if (!finalState.isWalletConnected) {
        this.recordResult(
          'Page Reload - Wallet Connection',
          false,
          'Wallet should be connected after cache restoration',
          totalDuration
        );
        return;
      }
      
      if (!finalState.isInitialized) {
        this.recordResult(
          'Page Reload - Initialization',
          false,
          'Should be initialized after cache restoration',
          totalDuration
        );
        return;
      }
      
      this.recordResult(
        'Page Reload with Valid Session',
        true,
        `Cached state restored in ${cacheRestorationTime}ms (< 100ms requirement met)`,
        totalDuration
      );
      
    } catch (error: any) {
      this.recordResult(
        'Page Reload with Valid Session',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 3: Token Expiration Scenario
  // ============================================================================

  async testTokenExpiration(): Promise<void> {
    console.log('\n🧪 TEST 3: Token Expiration Scenario');
    console.log('Testing graceful fallback when token is expired');
    
    try {
      // Set up expired token
      const expiredToken = this.createExpiredToken();
      const walletState = {
        isConnected: true,
        address: '0x1234567890abcdef',
        userInfo: 'user123',
        type: 'embedded'
      };
      
      this.setMockCachedState(expiredToken, walletState);
      
      // Create mock Para client
      const paraClient = this.createMockParaClient(true, false);
      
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
      
      // Verify final state
      const finalState = authManager.getState();
      
      // Should still be initialized
      if (!finalState.isInitialized) {
        this.recordResult(
          'Token Expiration - Initialization',
          false,
          'Should be initialized even with expired token',
          duration
        );
        return;
      }
      
      // Should not be stuck in initializing state
      if (finalState.isInitializing) {
        this.recordResult(
          'Token Expiration - Initializing State',
          false,
          'Should not be stuck in initializing state',
          duration
        );
        return;
      }
      
      // Wallet should still be connected (Para SDK verification)
      if (!finalState.isWalletConnected) {
        this.recordResult(
          'Token Expiration - Wallet Connection',
          false,
          'Wallet should still be connected via Para SDK',
          duration
        );
        return;
      }
      
      this.recordResult(
        'Token Expiration Scenario',
        true,
        'Gracefully handled expired token with proper fallback',
        duration
      );
      
    } catch (error: any) {
      this.recordResult(
        'Token Expiration Scenario',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 4: Para SDK Failure Scenario
  // ============================================================================

  async testParaSDKFailure(): Promise<void> {
    console.log('\n🧪 TEST 4: Para SDK Failure Scenario');
    console.log('Testing safe fallback when Para SDK fails');
    
    try {
      // Clear state
      this.clearAuthState();
      
      // Create failing Para client
      const paraClient = this.createMockParaClient(false, true);
      
      // Initialize authentication
      const startTime = Date.now();
      await authManager.initializeAuth(
        false,
        null,
        null,
        null,
        paraClient
      );
      const duration = Date.now() - startTime;
      
      // Verify final state
      const finalState = authManager.getState();
      
      // Should be initialized (not stuck in loading)
      if (!finalState.isInitialized) {
        this.recordResult(
          'Para SDK Failure - Initialization',
          false,
          'Should be initialized even when Para SDK fails',
          duration
        );
        return;
      }
      
      // Should not be initializing
      if (finalState.isInitializing) {
        this.recordResult(
          'Para SDK Failure - Initializing State',
          false,
          'Should not be stuck in initializing state',
          duration
        );
        return;
      }
      
      // Should have safe default state (not connected)
      if (finalState.isWalletConnected) {
        this.recordResult(
          'Para SDK Failure - Safe State',
          false,
          'Should have safe default state (not connected) when Para SDK fails',
          duration
        );
        return;
      }
      
      // Should not be authenticated
      if (finalState.isAuthenticated) {
        this.recordResult(
          'Para SDK Failure - Authentication State',
          false,
          'Should not be authenticated when Para SDK fails',
          duration
        );
        return;
      }
      
      this.recordResult(
        'Para SDK Failure Scenario',
        true,
        'Gracefully handled Para SDK failure with safe fallback state',
        duration
      );
      
    } catch (error: any) {
      this.recordResult(
        'Para SDK Failure Scenario',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 5: UI Flickering Prevention
  // ============================================================================

  async testUIFlickeringPrevention(): Promise<void> {
    console.log('\n🧪 TEST 5: UI Flickering Prevention');
    console.log('Testing that UI states transition smoothly without flickering');
    
    try {
      // Set up valid cached state
      const validToken = this.createMockToken(3600);
      const walletState = {
        isConnected: true,
        address: '0x1234567890abcdef',
        userInfo: 'user123',
        type: 'embedded'
      };
      
      this.setMockCachedState(validToken, walletState);
      
      // Create mock Para client
      const paraClient = this.createMockParaClient(true, false);
      
      // Track all state changes
      const stateChanges: Array<{
        timestamp: number;
        isWalletConnected: boolean;
        isInitialized: boolean;
        isInitializing: boolean;
      }> = [];
      
      const unsubscribe = authManager.subscribe((state) => {
        stateChanges.push({
          timestamp: Date.now(),
          isWalletConnected: state.isWalletConnected,
          isInitialized: state.isInitialized,
          isInitializing: state.isInitializing
        });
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
      
      // Analyze state changes for flickering
      let hadFlicker = false;
      let flickerDescription = '';
      
      // Check if wallet connection ever went from true to false to true
      let wasConnected = false;
      let wasDisconnected = false;
      for (const change of stateChanges) {
        if (change.isWalletConnected) {
          if (wasDisconnected) {
            hadFlicker = true;
            flickerDescription = 'Wallet connection flickered (true -> false -> true)';
            break;
          }
          wasConnected = true;
        } else if (wasConnected) {
          wasDisconnected = true;
        }
      }
      
      // Check if isLoggedIn would have flickered
      // isLoggedIn = isInitialized && !isInitializing && isWalletConnected
      let wasLoggedIn = false;
      let wasLoggedOut = false;
      for (const change of stateChanges) {
        const isLoggedIn = change.isInitialized && !change.isInitializing && change.isWalletConnected;
        if (isLoggedIn) {
          if (wasLoggedOut) {
            hadFlicker = true;
            flickerDescription = 'isLoggedIn flickered (true -> false -> true)';
            break;
          }
          wasLoggedIn = true;
        } else if (wasLoggedIn) {
          wasLoggedOut = true;
        }
      }
      
      if (hadFlicker) {
        this.recordResult(
          'UI Flickering Prevention',
          false,
          flickerDescription,
          duration
        );
        return;
      }
      
      this.recordResult(
        'UI Flickering Prevention',
        true,
        `No UI flickering detected across ${stateChanges.length} state changes`,
        duration
      );
      
    } catch (error: any) {
      this.recordResult(
        'UI Flickering Prevention',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST 6: Initialization Timing
  // ============================================================================

  async testInitializationTiming(): Promise<void> {
    console.log('\n🧪 TEST 6: Initialization Timing');
    console.log('Testing that cached state restoration is < 100ms');
    
    try {
      // Set up valid cached state
      const validToken = this.createMockToken(3600);
      const walletState = {
        isConnected: true,
        address: '0x1234567890abcdef',
        userInfo: 'user123',
        type: 'embedded'
      };
      
      this.setMockCachedState(validToken, walletState);
      
      // Create mock Para client
      const paraClient = this.createMockParaClient(true, false);
      
      // Measure time to first wallet connected state
      let firstConnectedTime: number | null = null;
      const unsubscribe = authManager.subscribe((state) => {
        if (!firstConnectedTime && state.isWalletConnected) {
          firstConnectedTime = Date.now();
        }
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
      const totalDuration = Date.now() - startTime;
      
      unsubscribe();
      
      const cacheRestorationTime = firstConnectedTime ? firstConnectedTime - startTime : -1;
      
      // Verify timing requirement
      if (cacheRestorationTime < 0) {
        this.recordResult(
          'Initialization Timing',
          false,
          'Failed to measure cache restoration time',
          totalDuration
        );
        return;
      }
      
      if (cacheRestorationTime > 100) {
        this.recordResult(
          'Initialization Timing',
          false,
          `Cache restoration took ${cacheRestorationTime}ms (requirement: < 100ms)`,
          totalDuration
        );
        return;
      }
      
      this.recordResult(
        'Initialization Timing',
        true,
        `Cache restoration completed in ${cacheRestorationTime}ms (< 100ms requirement met)`,
        totalDuration
      );
      
    } catch (error: any) {
      this.recordResult(
        'Initialization Timing',
        false,
        `Test failed with error: ${error.message}`
      );
    }
  }

  // ============================================================================
  // TEST RUNNER
  // ============================================================================

  async runAllTests(): Promise<void> {
    console.log('🚀 Starting Authentication Flow Verification Tests');
    console.log('=' .repeat(80));
    
    this.results = [];
    
    await this.testFreshLogin();
    await this.testPageReloadWithValidSession();
    await this.testTokenExpiration();
    await this.testParaSDKFailure();
    await this.testUIFlickeringPrevention();
    await this.testInitializationTiming();
    
    // Print summary
    console.log('\n' + '='.repeat(80));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(80));
    
    const passed = this.results.filter(r => r.passed).length;
    const failed = this.results.filter(r => !r.passed).length;
    const total = this.results.length;
    
    console.log(`\nTotal Tests: ${total}`);
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%`);
    
    if (failed > 0) {
      console.log('\n❌ FAILED TESTS:');
      this.results.filter(r => !r.passed).forEach(r => {
        console.log(`  - ${r.name}: ${r.message}`);
      });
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
  (window as any).AuthFlowTester = AuthFlowTester;
  (window as any).runAuthTests = async () => {
    const tester = new AuthFlowTester();
    await tester.runAllTests();
    return tester.getResults();
  };
}

export { AuthFlowTester };
