"use client";

import { useAuth } from "@/hooks/use-auth";
import { CheckCircle, AlertCircle, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * AuthStatusIndicator Component
 * 
 * Shows the current authentication status:
 * - Fully authenticated (wallet + backend)
 * - Wallet-only mode (wallet connected but backend auth failed)
 * - Not connected
 */
export function AuthStatusIndicator({ className }: { className?: string }) {
  const { isWalletConnected, isAuthenticated, isApiAvailable } = useAuth();

  // Don't show anything if not connected
  if (!isWalletConnected) {
    return null;
  }

  // Fully authenticated
  if (isAuthenticated && isApiAvailable) {
    return (
      <div className={cn("flex items-center gap-2 text-sm text-green-600", className)}>
        <CheckCircle className="h-4 w-4" />
        <span className="hidden sm:inline">Connected</span>
      </div>
    );
  }

  // Wallet-only mode (backend auth failed)
  if (isWalletConnected && !isAuthenticated) {
    return (
      <div 
        className={cn("flex items-center gap-2 text-sm text-amber-600", className)}
        title="Wallet connected. Some features may be limited."
      >
        <AlertCircle className="h-4 w-4" />
        <span className="hidden sm:inline">Limited Mode</span>
      </div>
    );
  }

  // Backend unavailable
  if (!isApiAvailable) {
    return (
      <div 
        className={cn("flex items-center gap-2 text-sm text-gray-500", className)}
        title="Backend service unavailable"
      >
        <WifiOff className="h-4 w-4" />
        <span className="hidden sm:inline">Offline</span>
      </div>
    );
  }

  return null;
}
