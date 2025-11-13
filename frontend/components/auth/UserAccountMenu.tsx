"use client";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronDown, LogOut, User, Copy, ExternalLink, RefreshCw, Coins } from "lucide-react";
import { toast } from "sonner";
import { useCallback, useState, useEffect, useMemo, memo } from "react";
import { useLogout, useAccount, useModal } from "@getpara/react-sdk";
import type { ModalStep } from "@getpara/react-sdk";
import { metadataService } from "@/lib/metadata-service";
import type { TwitterUserData, WalletData } from "@/lib/metadata-service";
import { useAuth } from "@/hooks/use-auth";
import { useCreatorTrading } from "@/hooks/use-creator-trading";
import Link from "next/link";

/**
 * FundingButtons Component
 * Provides Add Funds and Withdraw buttons with Para modal integration
 * Memoized to prevent unnecessary re-renders
 */
const FundingButtons = memo(() => {
  const { openModal } = useModal();
  const account = useAccount();

  // Check if wallet is ready before opening modal
  const isWalletReady = useCallback(() => {
    const isReady = !!(
      account?.isConnected &&
      account?.embedded?.wallets &&
      Array.isArray(account.embedded.wallets) &&
      account.embedded.wallets.length > 0
    );
    
    if (!isReady) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('⚠️ Wallet not ready for funding operations');
      }
      toast.error('Wallet is not ready. Please wait a moment and try again.');
    }
    
    return isReady;
  }, [account]);

  // Add Funds - Open Para modal with ADD_FUNDS_BUY step
  const handleAddFunds = useCallback(() => {
    if (!isWalletReady()) return;

    try {
      openModal({ step: "ADD_FUNDS_BUY" as ModalStep });
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error opening Add Funds modal:', error);
      }
      toast.error('Unable to open Add Funds. Showing wallet options instead.');
      try {
        openModal();
      } catch (fallbackError) {
        toast.error('Unable to open wallet modal. Please try again.');
      }
    }
  }, [openModal, isWalletReady]);

  // Withdraw Funds - Open Para modal with ADD_FUNDS_WITHDRAW step
  const handleWithdraw = useCallback(() => {
    if (!isWalletReady()) return;

    try {
      openModal({ step: "ADD_FUNDS_WITHDRAW" as ModalStep });
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error opening Withdraw modal:', error);
      }
      toast.error('Unable to open Withdraw. Showing wallet options instead.');
      try {
        openModal();
      } catch (fallbackError) {
        toast.error('Unable to open wallet modal. Please try again.');
      }
    }
  }, [openModal, isWalletReady]);

  return (
    <div className="px-4 pt-5">
      <div className="grid grid-cols-2 gap-4 w-full">
        <button
          onClick={handleAddFunds}
          className="w-full h-16 rounded-xl bg-[#FEDE9D] text-black hover:bg-[#e3c589] transition-colors flex flex-col items-center justify-center"
        >
          <span className="text-sm font-semibold">Add Funds</span>
        </button>

        <button
          onClick={handleWithdraw}
          className="w-full h-16 rounded-xl hover:bg-[#1f1f1f] transition-colors flex flex-col items-center justify-center border border-[#FEDE9D]"
        >
          <span className="text-sm font-semibold">Withdraw</span>
        </button>
      </div>
    </div>
  );
});

FundingButtons.displayName = 'FundingButtons';

/**
 * UserAccountMenu Component
 * Enhanced with MetadataService integration, loading skeletons, and optimized re-renders
 * Requirements: 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 7.3, 7.4
 */
const UserAccountMenu = () => {
  const { openModal } = useModal();
  const { logout, isPending: isLoggingOut } = useLogout();
  const auth = useAuth() as any;
  const { isLoggedIn, walletAddress } = auth;
  const account = useAccount();
  
  // State management
  const [twitterData, setTwitterData] = useState<TwitterUserData | null>(null);
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [isLoadingTwitter, setIsLoadingTwitter] = useState(false);
  const [isLoadingWallet, setIsLoadingWallet] = useState(false);
  const [twitterError, setTwitterError] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  
  // Creator token trading hook
  const { tokenService, isInitializing: isLoadingTokenService } = useCreatorTrading();

  // Fetch Twitter data using MetadataService
  const fetchTwitterData = useCallback(async () => {
    // First, try to get cached data
    const cached = metadataService.getCachedTwitterData();
    if (cached) {
      setTwitterData(cached);
      
      // If cache is valid, don't fetch again
      if (metadataService.isTwitterCacheValid()) {
        return;
      }
    }
    
    // Fetch fresh data if cache is stale or missing
    setIsLoadingTwitter(true);
    setTwitterError(null);
    
    try {
      const paraClient = (auth as any).paraClient || (window as any).paraClient;
      if (!paraClient) {
        throw new Error('Para client not available');
      }
      
      const freshData = await metadataService.fetchTwitterMetadata(paraClient);
      if (freshData) {
        setTwitterData(freshData);
        setTwitterError(null);
      } else if (!cached) {
        setTwitterError('Unable to load Twitter profile');
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error fetching Twitter data:', error);
      }
      if (!cached) {
        setTwitterError('Failed to load Twitter profile');
      }
    } finally {
      setIsLoadingTwitter(false);
    }
  }, [auth]);

  // Fetch wallet data using MetadataService
  const fetchWalletData = useCallback(async (forceRefresh = false) => {
    if (!walletAddress) return;
    
    setIsLoadingWallet(true);
    setWalletError(null);
    
    try {
      const data = await metadataService.fetchWalletBalance(walletAddress);
      setWalletData(data);
      setWalletError(null);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error fetching wallet data:', error);
      }
      setWalletError('Failed to load wallet balance');
    } finally {
      setIsLoadingWallet(false);
    }
  }, [walletAddress]);

  // Initial data fetch on mount
  useEffect(() => {
    if (isLoggedIn && walletAddress) {
      fetchTwitterData();
      fetchWalletData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, walletAddress]);

  // Listen for metadata updates
  useEffect(() => {
    const handleMetadataUpdate = () => {
      const cached = metadataService.getCachedTwitterData();
      if (cached) {
        setTwitterData(cached);
      }
    };

    window.addEventListener('para_user_metadata_updated', handleMetadataUpdate);
    
    return () => {
      window.removeEventListener('para_user_metadata_updated', handleMetadataUpdate);
    };
  }, []);

  // Handlers
  const handleLogout = useCallback(() => {
    try {
      logout(
        { clearPregenWallets: true },
        {
          onSuccess: () => {
            toast.success('Successfully logged out!');
            auth.clearSession?.();
            metadataService.clearCache();
            localStorage.clear();
            sessionStorage.clear();
            window.location.reload();
          },
          onError: () => {
            toast.error('Failed to logout');
          },
        }
      );
    } catch {
      toast.error('Failed to logout');
    }
  }, [logout, auth]);

  const handleCopyAddress = useCallback(async () => {
    try {
      if (walletAddress) {
        await navigator.clipboard.writeText(walletAddress);
        toast.success('Wallet address copied to clipboard!');
      }
    } catch {
      toast.error('Failed to copy address');
    }
  }, [walletAddress]);

  const handleViewOnExplorer = useCallback(() => {
    if (walletAddress) {
      window.open(`https://subnets-test.avax.network/c-chain/address/${walletAddress}`, '_blank');
    }
  }, [walletAddress]);

  const handleRefreshWallet = useCallback(() => {
    fetchWalletData(true);
    toast.success('Wallet data refreshed!');
  }, [fetchWalletData]);

  const handleRefreshTwitter = useCallback(() => {
    fetchTwitterData();
    toast.success('Refreshing Twitter data...');
  }, [fetchTwitterData]);

  // Memoized computed values
  const truncateAddress = useCallback((address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }, []);

  const getUserInitials = useMemo(() => {
    if (twitterData?.displayName) {
      return twitterData.displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
    }
    if (twitterData?.username) {
      return twitterData.username.slice(0, 2).toUpperCase();
    }
    if (walletAddress) {
      return walletAddress.slice(2, 4).toUpperCase();
    }
    return 'U';
  }, [twitterData, walletAddress]);

  if (!isLoggedIn || !walletAddress) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="flex items-center gap-2 p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full">
          <Avatar className="w-8 h-8">
            {isLoadingTwitter ? (
              <Skeleton className="w-8 h-8 rounded-full" />
            ) : (
              <>
                <AvatarImage src={twitterData?.profileImageUrl} alt="User" />
                <AvatarFallback className="bg-blue-600 text-white text-xs font-bold">
                  {getUserInitials}
                </AvatarFallback>
              </>
            )}
          </Avatar>
          <div className="hidden lg:flex flex-col items-start">
            <span className="text-xs text-gray-300 font-mono">
              {truncateAddress(walletAddress)}
            </span>
          </div>
          <ChevronDown className="w-4 h-4 text-gray-300" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80 bg-[#0B0B0C]/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl">
        {/* User Info Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Avatar className="w-11 h-11">
              {isLoadingTwitter ? (
                <Skeleton className="w-11 h-11 rounded-full" />
              ) : (
                <>
                  <AvatarImage src={twitterData?.profileImageUrl} alt="User" />
                  <AvatarFallback className="bg-blue-600 text-white text-sm font-bold">
                    {getUserInitials}
                  </AvatarFallback>
                </>
              )}
            </Avatar>
            <div className="flex-1 min-w-0">
              {isLoadingTwitter ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-20" />
                </div>
              ) : twitterError ? (
                <div className="space-y-1">
                  <span className="text-base font-semibold text-white tracking-tight">User</span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-red-400">{twitterError}</span>
                    <button
                      onClick={handleRefreshTwitter}
                      className="text-xs text-blue-400 hover:text-blue-300"
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-semibold text-white tracking-tight">
                      {twitterData?.displayName || 'User'}
                    </span>
                    <img src="/assets/home-page/socials/x.svg" alt="X" className="w-3 h-3 opacity-40" />
                  </div>
                  <span className="text-xs text-gray-400">
                    {twitterData?.username ? `@${twitterData.username}` : account.embedded?.email || 'user'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <FundingButtons />

        {/* Wallet Balance Section */}
        <div className="p-4">
          <div className="space-y-4">
            <div className="relative overflow-hidden bg-white/5 hover:bg-white/10 transition-colors rounded-xl p-4 border border-white/10">
              <div className="pointer-events-none absolute -top-6 -right-6 w-40 h-24 bg-[#FEDE9D]/30 rounded-xl blur-3xl"></div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs tracking-wide text-gray-300">Wallet Balance</span>
                <div className="flex items-center gap-2">
                  {!isLoadingWallet && !walletError && (
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
                  )}
                  <button
                    onClick={handleRefreshWallet}
                    disabled={isLoadingWallet}
                    className="p-1.5 hover:bg-white/10 rounded-md transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 text-gray-400 ${isLoadingWallet ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
              
              {isLoadingWallet ? (
                <div className="space-y-2">
                  <Skeleton className="h-9 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ) : walletError ? (
                <div className="space-y-2">
                  <div className="text-sm text-red-400">{walletError}</div>
                  <button
                    onClick={() => fetchWalletData(true)}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-end gap-2">
                    <span className="text-3xl font-semibold text-white leading-none">
                      {walletData?.balance || '0.00'}
                    </span>
                    <span className="text-xs text-gray-400 mb-1">AVAX</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-2">
                    ≈ {walletData?.balanceUSD || '0.00'} USDC
                  </div>
                </>
              )}
            </div>

            {/* Creator Token Balance - Link to marketplace */}
            {tokenService && !isLoadingTokenService && (
              <Link href="/market-place">
                <div className="relative overflow-hidden bg-gradient-to-br from-primary/10 to-primary/5 hover:from-primary/15 hover:to-primary/10 transition-colors rounded-xl p-4 border border-primary/20 cursor-pointer group">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs tracking-wide text-gray-300">Creator Tokens</span>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-primary">Trade</span>
                      <ExternalLink className="w-3 h-3 text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-primary/60" />
                    <span className="text-sm font-medium text-white">
                      View & Trade Creator Tokens
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    Buy and sell creator tokens on the marketplace
                  </p>
                </div>
              </Link>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="p-2">
          <DropdownMenuItem 
            onClick={() => openModal()}
            className="flex items-center gap-2 p-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-xl"
          >
            <User className="w-4 h-4" />
            <span>Profile</span>
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={handleCopyAddress}
            className="flex items-center gap-2 p-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-xl"
          >
            <Copy className="w-4 h-4" />
            <span>Copy Address</span>
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={handleViewOnExplorer}
            className="flex items-center gap-2 p-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-xl"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Explorer</span>
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex items-center gap-2 p-2 text-red-400 hover:text-red-300 hover:bg-white/5 rounded-xl"
          >
            <LogOut className="w-4 h-4" />
            <span>{isLoggingOut ? 'Logging out…' : 'Logout'}</span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default UserAccountMenu;
