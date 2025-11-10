// 🚀 ENHANCED API INTEGRATION HOOK
// 
// This hook provides seamless integration between the API service
// and the existing frontend architecture, including Para wallet
// and smart contract services.

import { useState, useCallback, useEffect } from 'react';
import { useAuth } from './use-auth';
import { useMeetingAuction } from './useMeetingAuction';
import { useApi, useAuthApi, useAuctionApi, useMeetingApi } from '@/lib/api-service';
import { toast } from 'sonner';
import { useAccount } from '@getpara/react-sdk';

export interface ApiIntegrationState {
  isApiAvailable: boolean;
  isBackendConnected: boolean;
  authStatus: {
    isAuthenticated: boolean;
    hasWallet: boolean;
    user?: any;
  };
  loading: {
    auth: boolean;
    auctions: boolean;
    meetings: boolean;
    nfts: boolean;
  };
  error: string | null;
}

export const useApiIntegration = () => {
  // 🚀 PROFESSIONAL AUTHENTICATION SYSTEM
  // This hook is now disabled to prevent redundant API calls.
  // Use the centralized authentication system instead.
  console.log('ℹ️ useApiIntegration: Using professional authentication system - no redundant API calls');
  
  const { isLoggedIn, account } = useAuth();
  const { service: contractService, isInitialized: contractInitialized } = useMeetingAuction();
  const paraAccount = useAccount();
  
  // API hooks
  const { loading: apiLoading, error: apiError, handleApiCall, apiService } = useApi();
  const { paraAuth, importSession, verifyToken } = useAuthApi();
  const { recordAuctionCreation, getActiveAuctions, getUserAuctions } = useAuctionApi();
  const { getMyMeetings, getMyAuctionNFTs, verifyWinnerAccess, burnNFTForAccess } = useMeetingApi();

  // State
  const [state, setState] = useState<ApiIntegrationState>({
    isApiAvailable: false,
    isBackendConnected: false,
    authStatus: {
      isAuthenticated: false,
      hasWallet: false
    },
    loading: {
      auth: false,
      auctions: false,
      meetings: false,
      nfts: false
    },
    error: null
  });

  // Check API availability on mount
  useEffect(() => {
    const checkApiAvailability = async () => {
      try {
        const isAvailable = await apiService.isAvailable();
        setState(prev => ({
          ...prev,
          isApiAvailable: isAvailable,
          isBackendConnected: isAvailable
        }));
        
        if (isAvailable) {
          console.log('✅ Backend API is available');
        } else {
          console.warn('⚠️ Backend API is not available');
        }
      } catch (error) {
        console.error('❌ Failed to check API availability:', error);
        setState(prev => ({
          ...prev,
          isApiAvailable: false,
          isBackendConnected: false
        }));
      }
    };

    checkApiAvailability();
  }, [apiService]);

  // 🚀 DISABLED: Auto-sync authentication - now handled by professional auth system
  useEffect(() => {
    console.log('ℹ️ useApiIntegration: Authentication sync disabled - using professional auth system');
    return; // Early return to prevent redundant authentication checks
    
    const syncAuthentication = async () => {
      if (!isLoggedIn || !paraAccount.isConnected || !state.isApiAvailable) {
        return;
      }

      // Skip if already authenticated to prevent unnecessary API calls
      if (state.authStatus?.isAuthenticated) {
        console.log('⏭️ Skipping authentication sync - already authenticated');
        return;
      }

      setState(prev => ({ ...prev, loading: { ...prev.loading, auth: true } }));

      try {
        // First try to validate existing token
        const authStatus = await apiService.getAuthStatus();
        
        if (authStatus.isAuthenticated) {
          setState(prev => ({
            ...prev,
            authStatus,
            loading: { ...prev.loading, auth: false }
          }));
          console.log('✅ Using existing authentication');
          return;
        }

        // If no valid token, try to import session
        if (paraAccount.embedded?.wallets?.length) {
          // Note: exportSession is not available in current Para SDK version
          // Using account data directly instead
          const session = {
            embedded: paraAccount.embedded,
            isConnected: paraAccount.isConnected
          };
          const result = await importSession(session);
          
          if (result?.success && result.token) {
            apiService.setAuthToken(result.token);
            setState(prev => ({
              ...prev,
              authStatus: {
                isAuthenticated: true,
                hasWallet: true,
                user: result.user
              },
              loading: { ...prev.loading, auth: false }
            }));
            console.log('✅ Session imported successfully');
          }
        }
      } catch (error) {
        console.error('❌ Authentication sync failed:', error);
        setState(prev => ({
          ...prev,
          error: 'Failed to sync authentication',
          loading: { ...prev.loading, auth: false }
        }));
      }
    };

    syncAuthentication();
  }, [isLoggedIn, paraAccount.isConnected, state.isApiAvailable, state.authStatus?.isAuthenticated, importSession, apiService]);

  // Enhanced auction creation with backend integration
  const createAuctionWithBackend = useCallback(async (auctionData: any) => {
    // Check if this is a post-blockchain recording (transaction already completed)
    if (auctionData.transactionHash && auctionData.transactionHash !== 'pending') {
      console.log('🔄 Recording already completed blockchain transaction in backend...');

      // Only record in backend database since blockchain transaction is already done
      const backendResult = await recordAuctionCreation({
        title: auctionData.title,
        description: auctionData.description,
        duration: auctionData.duration,
        reservePrice: auctionData.reservePrice,
        meetingDuration: auctionData.meetingDuration,
        creatorWallet: auctionData.creatorWallet || auctionData.host, // Support both field names
        transactionHash: auctionData.transactionHash,
        // NEW: Include additional fields if present
        twitterId: auctionData.twitterId,
        sellerName: auctionData.sellerName,
        profilePicture: auctionData.profilePicture,
        eventDate: auctionData.eventDate,
        eventStartTime: auctionData.eventStartTime,
        eventEndTime: auctionData.eventEndTime
      });

      if (backendResult?.success) {
        console.log('✅ Auction recorded successfully in backend');
        return {
          success: true,
          transactionHash: auctionData.transactionHash
        };
      } else {
        console.error('❌ Failed to record auction in backend:', backendResult?.error);
        return {
          success: false,
          error: backendResult?.error || 'Backend recording failed'
        };
      }
    }

    // Original flow for creating auction from scratch
    if (!contractService || !contractInitialized) {
      toast.error('Contract service not initialized');
      return { success: false, error: 'Contract service not initialized' };
    }

    if (!state.isBackendConnected) {
      toast.error('Backend not connected');
      return { success: false, error: 'Backend not connected' };
    }

    try {
      // 1. Create auction on blockchain
      const blockchainResult = await contractService.createAuction(auctionData);
      
      // Check if transaction was successful (TransactionReceipt has status property)
      if (!blockchainResult || blockchainResult.status !== 'success') {
        toast.error('Failed to create auction on blockchain');
        return { success: false, error: 'Blockchain transaction failed' };
      }

      // 2. Record in backend database
      const backendResult = await recordAuctionCreation({
        title: auctionData.title,
        description: auctionData.description,
        duration: auctionData.duration,
        reservePrice: auctionData.reservePrice,
        meetingDuration: auctionData.meetingDuration,
        creatorWallet: auctionData.creatorWallet || auctionData.host, // Support both field names
        transactionHash: blockchainResult.transactionHash || 'pending',
        // NEW: Include additional fields if present
        twitterId: auctionData.twitterId,
        sellerName: auctionData.sellerName,
        profilePicture: auctionData.profilePicture,
        eventDate: auctionData.eventDate,
        eventStartTime: auctionData.eventStartTime,
        eventEndTime: auctionData.eventEndTime
      });

      if (backendResult?.success) {
        toast.success('Auction created and recorded successfully!');
        return {
          success: true,
          transactionHash: blockchainResult.transactionHash
        };
      } else {
        toast.warning('Auction created on blockchain but failed to record in database');
        return {
          success: true,
          transactionHash: blockchainResult.transactionHash,
          warning: 'Backend recording failed'
        };
      }
    } catch (error) {
      console.error('Auction creation error:', error);
      toast.error('Failed to create auction');
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }, [contractService, contractInitialized, state.isBackendConnected, recordAuctionCreation, toast]);

  // Enhanced auction fetching with fallback
  const fetchAuctionsWithFallback = useCallback(async () => {
    setState(prev => ({ ...prev, loading: { ...prev.loading, auctions: true } }));

    try {
      // Try backend first
      if (state.isBackendConnected) {
        const backendResult = await getActiveAuctions();
        if (backendResult?.success) {
          setState(prev => ({ ...prev, loading: { ...prev.loading, auctions: false } }));
          return backendResult.auctions;
        }
      }

      // Fallback to blockchain
      if (contractService && contractInitialized) {
        console.log('🔄 Falling back to blockchain data');
        const activeAuctions = await contractService.getActiveAuctions(BigInt(0), BigInt(100));
        const auctionDetails = await Promise.all(
          (activeAuctions as bigint[]).map(async (auctionId: bigint) => {
            return await contractService.getAuction(auctionId);
          })
        );
        
        setState(prev => ({ ...prev, loading: { ...prev.loading, auctions: false } }));
        return auctionDetails;
      }

      setState(prev => ({ ...prev, loading: { ...prev.loading, auctions: false } }));
      return [];
    } catch (error) {
      console.error('Error fetching auctions:', error);
      setState(prev => ({
        ...prev,
        error: 'Failed to load auctions',
        loading: { ...prev.loading, auctions: false }
      }));
      return [];
    }
  }, [state.isBackendConnected, state.loading.auctions, getActiveAuctions, contractService, contractInitialized]);

  // Enhanced meeting access for winners
  const accessMeetingAsWinner = useCallback(async (auctionId: string, nftTokenId: string) => {
    if (!state.isBackendConnected) {
      toast.error('Backend not connected for meeting access');
      return null;
    }

    try {
      // 1. Verify winner access
      const accessResult = await verifyWinnerAccess(auctionId, nftTokenId);
      
      if (!accessResult?.success || !accessResult.meeting) {
        toast.error('Failed to verify winner access');
        return null;
      }

      // 2. Burn NFT on blockchain if required
      if (accessResult.meeting.requiresBurn && contractService && contractInitialized) {
        try {
          const burnResult = await contractService.burnNFTForMeeting(BigInt(parseInt(nftTokenId)));
          
          if (burnResult.status === 'success') {
            // 3. Confirm burn with backend
            const finalAccess = await burnNFTForAccess(
              auctionId,
              nftTokenId,
              burnResult.transactionHash || 'pending'
            );
            
            if (finalAccess?.success) {
              toast.success('NFT burned and meeting access granted!');
              return finalAccess.meeting;
            }
          }
        } catch (burnError) {
          console.error('NFT burn error:', burnError);
          toast.error('Failed to burn NFT for meeting access');
          return null;
        }
      } else {
        // No burn required, return meeting access directly
        return accessResult.meeting;
      }
    } catch (error) {
      console.error('Meeting access error:', error);
      toast.error('Failed to access meeting');
      return null;
    }
  }, [state.isBackendConnected, verifyWinnerAccess, burnNFTForAccess, contractService, contractInitialized, toast]);

  // Enhanced meeting access for creators
  const accessMeetingAsCreator = useCallback(async (auctionId: string) => {
    if (!state.isBackendConnected) {
      toast.error('Backend not connected for meeting access');
      return null;
    }

    try {
      const meetingsResult = await getMyMeetings();
      
      if (meetingsResult?.success) {
        const meeting = meetingsResult.meetings.find(m => m.auctionId === auctionId);
        if (meeting) {
          return meeting;
        }
      }
      
      toast.error('Meeting not found or access denied');
      return null;
    } catch (error) {
      console.error('Creator meeting access error:', error);
      toast.error('Failed to access meeting');
      return null;
    }
  }, [state.isBackendConnected, getMyMeetings, toast]);

  // Utility functions
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    if (!state.isApiAvailable) return;
    
    setState(prev => ({ ...prev, loading: { ...prev.loading, auth: true } }));
    
    try {
      const authStatus = await apiService.getAuthStatus();
      setState(prev => ({
        ...prev,
        authStatus,
        loading: { ...prev.loading, auth: false }
      }));
    } catch (error) {
      console.error('Auth status refresh error:', error);
      setState(prev => ({
        ...prev,
        loading: { ...prev.loading, auth: false }
      }));
    }
  }, [state.isApiAvailable, apiService]);

  return {
    // State
    state,
    
    // API availability
    isApiAvailable: state.isApiAvailable,
    isBackendConnected: state.isBackendConnected,
    
    // Authentication
    authStatus: state.authStatus,
    refreshAuthStatus,
    
    // Loading states
    loading: {
      auth: state.loading.auth,
      auctions: state.loading.auctions,
      meetings: state.loading.meetings,
      nfts: state.loading.nfts
    },
    
    // Error handling
    error: state.error || apiError,
    clearError,
    
    // Enhanced operations
    createAuctionWithBackend,
    fetchAuctionsWithFallback,
    accessMeetingAsWinner,
    accessMeetingAsCreator,
    
    // Direct API access
    apiService,
    paraAuth,
    importSession,
    verifyToken,
    recordAuctionCreation,
    getActiveAuctions,
    getUserAuctions,
    getMyMeetings,
    getMyAuctionNFTs,
    verifyWinnerAccess,
    burnNFTForAccess
  };
};
