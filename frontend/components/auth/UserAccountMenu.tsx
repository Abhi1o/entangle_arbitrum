"use client";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChevronDown, LogOut, Wallet, User, Settings, Copy, ExternalLink, RefreshCw, Shield } from "lucide-react";
import { toast } from "sonner";
import { useCallback, useState, useEffect } from "react";
import { useLogout, useAccount, useModal } from "@getpara/react-sdk";
import { useWalletData } from "@/hooks/use-wallet-data";
import { useAuth } from "@/hooks/use-auth";
import { useCachedUserMetadata } from "@/components/auth";

const UserAccountMenu = () => {
  const { openModal, closeModal, isOpen } = useModal();
  const { logout, isPending: isLoggingOut } = useLogout();
  const { walletData, isLoading, lastUpdated, fetchWalletData } = useWalletData();
  const auth = useAuth() as any;
  const { isLoggedIn, walletAddress, backendSession } = auth;
  const account = useAccount();
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [twitterDataVersion, setTwitterDataVersion] = useState(0);
  const { twitterData, isCacheValid, cachedData, rawTwitterJson } = useCachedUserMetadata();

  // Get Twitter data with fallback to localStorage
  const getTwitterData = () => {
    if (twitterData) {
      return twitterData;
    }
    
    // Fallback: try to get from localStorage directly
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('para_user_metadata');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.twitterData) {
            return parsed.twitterData;
          }
        }
      } catch (error) {
        // Silent error handling
      }
    }
    
    return null;
  };

  const currentTwitterData = getTwitterData();
  
  // Re-run getTwitterData when version changes
  useEffect(() => {
    getTwitterData();
  }, [twitterDataVersion]);

  // Refresh Twitter data when component mounts or when hook data changes
  useEffect(() => {
    const refreshTwitterData = () => {
      if (typeof window !== 'undefined') {
        try {
          const cached = localStorage.getItem('para_user_metadata');
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed?.twitterData) {
              setTwitterDataVersion(prev => prev + 1);
            }
          }
        } catch (error) {
          // Silent error handling
        }
      }
    };

    // Refresh on mount
    refreshTwitterData();

    // Listen for custom events
    const handleCustomEvent = () => {
      refreshTwitterData();
    };

    window.addEventListener('para_user_metadata_updated', handleCustomEvent);
    
    return () => {
      window.removeEventListener('para_user_metadata_updated', handleCustomEvent);
    };
  }, [twitterData, isCacheValid]);

  const handleLogout = useCallback(() => {
    try {
      logout(
        { clearPregenWallets: true },
        {
          onSuccess: () => {
            toast.success('Successfully logged out!');
            // Clear session data
            auth.clearSession?.();
            // Clear any cached data
            localStorage.clear();
            sessionStorage.clear();
            // Refresh the page to clear any remaining state
            window.location.reload();
          },
          onError: (error) => {
            toast.error('Failed to logout');
          },
        }
      );
    } catch (error) {
      toast.error('Failed to logout');
    }
  }, [logout, auth]);

  const handleCopyAddress = useCallback(async () => {
    try {
      if (walletAddress) {
        await navigator.clipboard.writeText(walletAddress);
        setCopiedAddress(true);
        setTimeout(() => setCopiedAddress(false), 1200);
        toast.success('Wallet address copied to clipboard!');
      }
    } catch (error) {
      toast.error('Failed to copy address');
    }
  }, [walletAddress]);

  const handleViewOnExplorer = useCallback(() => {
    if (walletAddress) {
      window.open(`https://subnets-test.avax.network/c-chain/address/${walletAddress}`, '_blank');
    }
  }, [walletAddress]);

  

  const handleRefresh = useCallback(() => {
    fetchWalletData(true);
    toast.success('Wallet data refreshed!');
  }, [fetchWalletData]);

  const handleRefreshTwitterData = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('para_user_metadata');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.twitterData) {
            setTwitterDataVersion(prev => prev + 1);
            toast.success('Twitter data refreshed!');
          } else {
            toast.error('No Twitter data available');
          }
        } else {
          toast.error('No cached data found');
        }
      } catch (error) {
        toast.error('Failed to refresh Twitter data');
      }
    }
  }, []);

  
  // JWT issuance removed per simplified session strategy

  const truncateAddress = useCallback((address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }, []);

  const getUserInitials = useCallback(() => {
    if (currentTwitterData?.displayName) {
      return currentTwitterData.displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
    }
    if (currentTwitterData?.username) {
      return currentTwitterData.username.slice(0, 2).toUpperCase();
    }
    if (walletAddress) {
      return walletAddress.slice(2, 4).toUpperCase();
    }
    return 'U';
  }, [currentTwitterData, walletAddress]);

  const formatTimeAgo = useCallback((timestamp: string) => {
    if (!timestamp) return 'Never';
    const date = new Date(parseInt(timestamp) * 1000);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  }, []);

  if (!isLoggedIn || !walletAddress) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="flex items-center gap-2 p-2 bg-black/40 hover:bg-black/60 rounded-full">
          <Avatar className="w-8 h-8">
            <AvatarImage src={currentTwitterData?.profileImageUrl} alt="User" />
            <AvatarFallback className="bg-blue-600 text-white text-xs font-bold">
              {getUserInitials()}
            </AvatarFallback>
          </Avatar>
          <div className="hidden lg:flex flex-col items-start">
            <span className="text-xs text-gray-300 font-mono">
            {truncateAddress(walletAddress)}
         
            </span>
          </div>
          <ChevronDown className="w-4 h-4 text-gray-300" />
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80 bg-surface-level2 border border-border-light rounded-3xl">
        {/* User Info Header */}
        <div className="p-4 border-b border-border-light">
          <div className="flex items-center gap-3">
            <Avatar className="w-11 h-11">
              <AvatarImage src={currentTwitterData?.profileImageUrl} alt="User" />
              <AvatarFallback className="bg-blue-600 text-white text-sm font-bold">
                {getUserInitials()}
              </AvatarFallback>
            </Avatar>
            <div>
              <span className="text-lg font-semibold text-white">{currentTwitterData?.displayName || 'User'} 
                <img src="/assets/home-page/socials/x.svg" alt="User" className="w-3 h-3 inline-block ml-2 opacity-45" />
              </span>

              <span className="text-xs text-gray-400 flex items-center gap-1">
                {currentTwitterData?.username ? `@${currentTwitterData?.username}` : `${account.embedded?.email || 'User'}`}
              </span>
              
            </div>
          </div>
        </div>


        

        {/* Real-time Wallet Balance & Account Details */}
        <div className="p-4 border-b border-border-light">
          <div className="space-y-4">
            {/* Balance Section with Refresh */}
            <div className="bg-black/20 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-300">Wallet Balance</span>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <button
                    onClick={handleRefresh}
                    disabled={isLoading}
                    className="p-1 hover:bg-white/10 rounded transition-colors"
                  >
                    <RefreshCw className={`w-3 h-3 text-gray-400 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-white">
                  {isLoading ? '...' : walletData.balance}
                </span>
                <span className="text-sm text-gray-400">AVAX</span>
              </div>
              <div className="text-xs text-gray-500 mt-1">
                ≈ ${isLoading ? '...' : walletData.balanceUSD} USDC
              </div>
              <div className="text-xs text-gray-600 mt-1">
                Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Never'}
              </div>
            </div>

            {/* Real-time Account Details */}
            <div className="space-y-3">
              {/* Wallet Details */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Wallet Address</span>
                <span
                  className="text-xs text-gray-400 font-mono cursor-pointer relative group"
                  onClick={handleCopyAddress}
                >
                  {truncateAddress(walletAddress)}
                  <span
                    className={`absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2 py-1 rounded bg-black/80 text-white text-xs transition-opacity duration-200 pointer-events-none ${
                      copiedAddress ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    Copied!
                  </span>
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Total Transactions</span>
                <span className="text-xs text-gray-400">{isLoading ? '...' : walletData.transactionCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Last Transaction</span>
                <span className="text-xs text-gray-400">
                  {isLoading ? '...' : (walletData.lastTransaction ? formatTimeAgo(walletData.lastTransaction) : 'Never')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Total Gas Used</span>
                <span className="text-xs text-gray-400">{isLoading ? '...' : `${walletData.gasUsed} AVAX`}</span>
              </div>
            </div>
          </div>
        </div>

        
        {/* Quick Actions */}
        <div className="p-2">
          <DropdownMenuItem 
            onClick={() => openModal()}
            className="flex items-center gap-2 p-2 text-gray-300 hover:text-white hover:bg-yellow-500 rounded-2xl"
          >
            <Settings className="w-4 h-4" />
            <span>Profile</span>
          </DropdownMenuItem>
          {isOpen && (
            <div>
             
            </div>
          )}
          <DropdownMenuItem 
            onClick={handleCopyAddress}
            className="flex items-center gap-2 p-2 text-gray-300 hover:text-white hover:bg-yellow-500 rounded-2xl"
          >
            <Copy className="w-4 h-4" />
            <span>Copy Address</span>
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={handleViewOnExplorer}
            className="flex items-center gap-2 p-2 text-gray-300 hover:text-white hover:bg-yellow-500 rounded-2xl"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View on Snowtrace</span>
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex items-center gap-2 p-2 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded-2xl"
          >
            <LogOut className="w-4 h-4" />
            <span>{isLoggingOut ? 'Logging out...' : 'Logout'}</span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default UserAccountMenu;
