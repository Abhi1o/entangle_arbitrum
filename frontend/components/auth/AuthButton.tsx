"use client";

// ============================================================================
// ENHANCED AUTH BUTTON COMPONENT
// Requirements: 1.1, 1.2, 6.3, 7.3, 7.4, 9.5
// ============================================================================

import React, { useCallback, memo } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useModal, useLogout } from "@getpara/react-sdk";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

// ============================================================================
// TYPE DEFINITIONS
// Requirement: 9.5 - Clear interfaces for component props
// ============================================================================

/**
 * Props for the AuthButton component
 */
interface AuthButtonProps {
  /** Optional CSS class name for styling */
  className?: string;
}

// ============================================================================
// COMPONENT IMPLEMENTATION
// Requirements: 1.1, 1.2, 6.3, 7.3, 7.4, 9.5
// ============================================================================

/**
 * Enhanced authentication button with improved loading states and error handling
 * 
 * Features:
 * - Skeleton loading during initialization (Requirement 1.1, 1.2)
 * - Improved button disabled states (Requirement 6.3)
 * - Better error feedback with toast notifications (Requirement 6.3)
 * - Optimized re-renders with React.memo (Requirement 7.3, 7.4)
 * - Clean, minimal implementation (Requirement 9.5)
 * 
 * @param {AuthButtonProps} props - Component props
 * @returns {JSX.Element} Rendered authentication button
 * 
 * @example
 * ```tsx
 * // Basic usage
 * <AuthButton />
 * 
 * // With custom styling
 * <AuthButton className="custom-class" />
 * ```
 */
const AuthButton = memo(({ className }: AuthButtonProps) => {
  // ============================================================================
  // HOOKS
  // ============================================================================
  
  const { openModal } = useModal();
  const { logout, isPending: isLoggingOut } = useLogout();
  const { isLoggedIn, isInitializing, isInitialized } = useAuth();

  // ============================================================================
  // EVENT HANDLERS
  // Requirement: 7.3, 7.4 - Memoized callbacks for performance
  // ============================================================================

  /**
   * Handle login button click
   * Opens Para wallet modal for authentication
   */
  const handleLoginClick = useCallback((e: React.MouseEvent): void => {
    e.preventDefault();
    openModal();
  }, [openModal]);

  /**
   * Handle logout with comprehensive cleanup
   * Requirement: 6.3 - Better error feedback
   */
  const handleLogout = useCallback(() => {
    try {
      logout(
        { clearPregenWallets: true },
        {
          onSuccess: () => {
            toast.success('Successfully logged out!');
            // Clear any cached data
            localStorage.clear();
            sessionStorage.clear();
            // Refresh the page to clear any remaining state
            window.location.reload();
          },
          onError: () => {
            toast.error('Failed to logout. Please try again.');
          },
        }
      );
    } catch {
      toast.error('An error occurred during logout. Please refresh the page.');
    }
  }, [logout]);

  // ============================================================================
  // RENDER LOGIC
  // Requirements: 1.1, 1.2, 6.3, 7.3, 7.4
  // ============================================================================

  /**
   * Show skeleton loading during initialization
   * Requirement: 1.1, 1.2 - Seamless authentication experience
   * Prevents layout shift and provides visual feedback
   */
  if (isInitializing || !isInitialized) {
    return (
      <Skeleton 
        className={`h-10 w-20 ${className || ''}`}
        aria-label="Loading authentication status"
      />
    );
  }

  /**
   * Show logout button when user is logged in
   * Requirement: 6.3 - Improved disabled states
   */
  if (isLoggedIn) {
    return (
      <Button
        onClick={handleLogout}
        disabled={isLoggingOut}
        variant="ghost"
        className={`text-lblm hover:text-white transition-colors ${className || ''}`}
        aria-label={isLoggingOut ? "Logging out" : "Logout"}
      >
        {isLoggingOut ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-white" />
            Logging out...
          </span>
        ) : (
          "Logout"
        )}
      </Button>
    );
  }

  /**
   * Show login button when user is not logged in
   */
  return (
    <Button
      onClick={handleLoginClick}
      variant="ghost"
      className={`text-lblm hover:text-white transition-colors ${className || ''}`}
      aria-label="Login"
    >
      Login
    </Button>
  );
});

// Set display name for debugging
// Requirement: 9.5 - Developer experience
AuthButton.displayName = "AuthButton";

export default AuthButton;
