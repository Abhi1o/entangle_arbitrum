"use client";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChevronDown, LogOut, Wallet, User, Settings, Copy, ExternalLink, RefreshCw, Shield } from "lucide-react";
import { toast } from "sonner";
import { useCallback, useState, useEffect, useRef } from "react";
import { useLogout, useAccount, useModal, ModalStep } from "@getpara/react-sdk";
import { useWalletData } from "@/hooks/use-wallet-data";
import { useAuth } from "@/hooks/use-auth";
import { useCachedUserMetadata } from "@/components/auth";

function FundingButtons() {
  const { openModal, isOpen } = useModal();
  const [pendingStep, setPendingStep] = useState<ModalStep | null>(null);
  const wasOpenRef = useRef(false);

  // Handle navigation to specific step once modal is open
  useEffect(() => {
    if (isOpen && !wasOpenRef.current && pendingStep) {
      // Modal just opened, now navigate to the desired step
      const timer = setTimeout(() => {
        try {
          openModal({ step: pendingStep });
          setPendingStep(null);
        } catch (error) {
          console.error('Error navigating to modal step:', error);
          // Fallback: just keep the modal open if navigation fails
          setPendingStep(null);
        }
      }, 100); // Increased delay to ensure full initialization
      
      return () => clearTimeout(timer);
    }
    
    wasOpenRef.current = isOpen;
  }, [isOpen, pendingStep, openModal]);

  const handleAddFunds = useCallback(() => {
    try {
      if (!isOpen) {
        // Modal is closed, so we need to open it first then navigate
        setPendingStep(ModalStep.ADD_FUNDS_BUY);
        openModal();
      } else {
        // Modal is already open, navigate directly with a small delay for safety
        setTimeout(() => {
          try {
            openModal({ step: ModalStep.ADD_FUNDS_BUY });
          } catch (error) {
            console.error('Error opening Add Funds:', error);
            // If navigation fails, just ensure modal is open
            openModal();
          }
        }, 10);
      }
    } catch (error) {
      console.error('Error in handleAddFunds:', error);
      toast.error('Unable to open Add Funds. Please try again.');
    }
  }, [isOpen, openModal]);

  const handleWithdraw = useCallback(() => {
    try {
      if (!isOpen) {
        // Modal is closed, so we need to open it first then navigate
        setPendingStep(ModalStep.ADD_FUNDS_WITHDRAW);
        openModal();
      } else {
        // Modal is already open, navigate directly with a small delay for safety
        setTimeout(() => {
          try {
            openModal({ step: ModalStep.ADD_FUNDS_WITHDRAW });
          } catch (error) {
            console.error('Error opening Withdraw:', error);
            // If navigation fails, just ensure modal is open
            openModal();
          }
        }, 10);
      }
    } catch (error) {
      console.error('Error in handleWithdraw:', error);
      toast.error('Unable to open Withdraw. Please try again.');
    }
  }, [isOpen, openModal]);

  return (
    <div className="px-4 pt-5">
      <div className="grid grid-cols-2 gap-4 w-full">
        <button
          onClick={() => openModal({ step: ModalStep.ACCOUNT_MAIN as ModalStep })}

          className="w-full h-16 rounded-xl bg-[#FEDE9D] text-black hover:bg-[#e3c589] transition-colors flex flex-col items-center justify-center"
        >
          <span className="text-sm font-semibold">Add Funds</span>
          {/* <span className="text-[10px] opacity-70">On-ramp</span> */}
        </button>
        <button
          onClick={handleWithdraw}
          className="w-full h-16 rounded-xl hover:bg-[#1f1f1f] transition-colors flex flex-col items-center justify-center border border-[#FEDE9D]"
        >
          <span className="text-sm font-semibold">Withdraw</span>
          {/* <span className="text-[10px] opacity-70">Off-ramp</span> */}
        </button>
      </div>
    </div>
  );
}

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
        <Button variant="ghost" className="flex items-center gap-2 p-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full">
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
      
      <DropdownMenuContent align="end" className="w-80 bg-[#0B0B0C]/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl">
        {/* User Info Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Avatar className="w-11 h-11">
              <AvatarImage src={currentTwitterData?.profileImageUrl} alt="User" />
              <AvatarFallback className="bg-blue-600 text-white text-sm font-bold">
                {getUserInitials()}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-white tracking-tight">{currentTwitterData?.displayName || 'User'}</span>
                <img src="/assets/home-page/socials/x.svg" alt="X" className="w-3 h-3 opacity-40" />
              </div>
              <span className="text-xs text-gray-400">{currentTwitterData?.username ? `@${currentTwitterData?.username}` : `${account.embedded?.email || 'user'}`}</span>
              
            </div>
          </div>
        </div>


        

        <FundingButtons />

        {/* Real-time Wallet Balance & Account Details */}
        <div className="p-4">
          <div className="space-y-4">
            {/* Balance Section with Refresh */}
            <div className="relative overflow-hidden bg-white/5 hover:bg-white/10 transition-colors rounded-xl p-4 border border-white/10">
              {/* Decorative yellow rectangle */}
              <div className="pointer-events-none absolute -top-6 -right-6 w-40 h-24 bg-[#FEDE9D]/30 rounded-xl blur-3xl"></div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs tracking-wide text-gray-300">Wallet Balance</span>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
                  <button
                    onClick={handleRefresh}
                    disabled={isLoading}
                    className="p-1.5 hover:bg-white/10 rounded-md transition-colors"
                  >
                    <RefreshCw className={`w-3 h-3 text-gray-400 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-semibold text-white leading-none">
                  {isLoading ? '—' : walletData.balance}
                </span>
                <span className="text-xs text-gray-400 mb-1">AVAX</span>
              </div>
              <div className="text-xs text-gray-400 mt-2">≈ {isLoading ? '—' : `$${walletData.balanceUSD}`} USDC</div>
            </div>

            {/* Real-time Account Details */}
            {/* <div className="space-y-3">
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
            </div> */}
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
          {isOpen && (
            <div>
             
            </div>
          )}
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
