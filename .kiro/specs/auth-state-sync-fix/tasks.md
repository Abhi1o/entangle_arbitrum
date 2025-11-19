# Implementation Plan: Authentication State Synchronization Fix

- [x] 1. Add new state properties and cache management to AuthManager
  - Add `isInitializing` boolean property to AuthState interface
  - Implement `getCachedWalletState()` method to read wallet state from localStorage
  - Implement `setCachedWalletState()` method to persist wallet state to localStorage
  - Add state validation method `validateState()` to check state consistency
  - Add `resetToSafeState()` method for error recovery
  - _Requirements: 1.1, 2.1, 6.1, 7.4_

- [x] 2. Implement two-phase initialization in AuthManager
  - [x] 2.1 Implement Phase 1: Synchronous cache restoration
    - Set `isInitializing: true` and `isInitialized: false` at start
    - Read cached token and wallet state from localStorage synchronously
    - If valid cached state exists, apply it immediately with atomic update
    - Store Para client reference for future use
    - _Requirements: 1.1, 2.1, 6.1, 6.2_
  
  - [x] 2.2 Implement Phase 2: Para SDK verification
    - Create `verifyParaWalletConnection()` method with 2-second timeout
    - Compare Para SDK wallet state with cached state
    - Update wallet state atomically if Para SDK reports different values
    - Handle Para SDK initialization failures gracefully
    - _Requirements: 1.1, 5.1, 5.2, 5.3, 7.3_
  
  - [x] 2.3 Implement Phase 3: Token verification
    - Check if cached token is expired
    - Call `refreshTokenOnly()` if token needs refresh
    - Validate final state consistency before completing
    - Set `isInitialized: true` and `isInitializing: false` only after all checks
    - _Requirements: 2.5, 6.2, 6.4, 7.1_

- [x] 3. Update state management for atomic updates
  - Refactor `updateState()` to use Object.assign for atomic updates
  - Ensure all wallet-related properties update together in single operation
  - Add state change batching to prevent multiple re-renders
  - Update all `updateState()` calls to use atomic updates
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 4. Enhance useAuth hook with proper memoization
  - Add `isInitializing` to return value from useProfessionalAuth
  - Update `isLoggedIn` computation to check `!isInitializing` before returning true
  - Use `useMemo` for `isLoggedIn` computation with proper dependencies
  - Ensure `isLoggedIn` returns false when `isInitialized` is false
  - Add `isInitializing` to hook return value for component use
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 5. Update DashHeader component for proper loading states
  - Import `isInitializing` from useAuth hook
  - Update loading condition to check `isInitializing || !isInitialized`
  - Ensure loading spinner shows during entire initialization process
  - Remove `isHydrated` check in favor of `isInitializing`
  - Test that Login button never appears for logged-in users
  - _Requirements: 1.3, 1.4, 1.5, 4.1, 4.2, 4.3, 4.4_

- [x] 6. Add error handling and recovery mechanisms
  - Wrap `initializeAuth()` in try-catch with safe state fallback
  - Implement timeout handling for Para SDK verification
  - Add state validation before setting `isInitialized: true`
  - Implement `resetToSafeState()` for inconsistent state recovery
  - Ensure initialization never leaves app in perpetual loading state
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 7. Update ProfessionalAuthProvider for proper initialization timing
  - Ensure Para SDK state is available before calling `initializeAuth()`
  - Add null checks for Para client before passing to AuthManager
  - Update useEffect dependencies to prevent multiple initialization calls
  - Verify state synchronization happens within 50ms requirement
  - _Requirements: 1.2, 5.1, 5.4, 5.5_

- [x] 8. Add wallet state caching on authentication success
  - Update `performFirstTimeAuth()` to cache wallet state after success
  - Update `refreshTokenWithParaAuth()` to update cached wallet state
  - Ensure cached state includes timestamp for expiration checks
  - Clear cached wallet state on logout
  - _Requirements: 6.1, 6.3, 6.4_

- [x] 9. Update AuthButton component to use new loading states
  - Import `isInitializing` from useAuth hook
  - Show loading spinner when `isInitializing` is true
  - Ensure button doesn't flicker between Login and Logout states
  - _Requirements: 1.4, 4.3_

- [x] 10. Verify and test the complete authentication flow
  - Test fresh login flow (clear storage, login, verify no Login button appears)
  - Test page reload with valid session (verify immediate UserAccountMenu display)
  - Test token expiration scenario (verify graceful fallback to Login button)
  - Test Para SDK failure scenario (verify safe fallback state)
  - Verify no UI flickering occurs during any authentication state changes
  - Measure initialization time to ensure < 100ms for cached state restoration
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 7.5_
