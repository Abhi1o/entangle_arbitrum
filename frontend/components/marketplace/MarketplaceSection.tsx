'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Store, AlertCircle, ExternalLink, TrendingUp, Coins } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import Link from 'next/link';
import { usePara } from '@/components/providers/para-provider';
import { useAccount } from '@getpara/react-sdk';
import TradingWindowDisplay from './TradingWindowDisplay';
import ListingDisplay from './ListingDisplay';
import OffersDisplay from './OffersDisplay';
import ListForSaleModal from './ListForSaleModal';
import MakeOfferModal from './MakeOfferModal';
import BuyNowModal from './BuyNowModal';
import AcceptOfferModal from './AcceptOfferModal';
import TradeHistoryTable from './TradeHistoryTable';
import MarketDataDisplay from './MarketDataDisplay';
import BatchWithdrawModal from './BatchWithdrawModal';
import TransactionStateManager from './TransactionStateManager';
import {
  MarketplaceService,
  type Offer,
  type CreatorTokenInfo,
  MarketplaceError
} from '@/lib/marketplace-service';
import { CreatorTokenService, type CompleteCreatorInfo } from '@/lib/contract/creator-token-service';
import { useMarketplaceData } from '@/hooks/use-marketplace-data';
import { useTransactionState } from '@/hooks/use-transaction-state';

interface MarketplaceSectionProps {
  tokenId: string;
  auctionId: string;
  auctionEndTime: number;
  meetingStartTime: number;
  creatorToken: CreatorTokenInfo;
  creatorAddress: string; // Add creator address to fetch token info
  userAddress: string | null;
  nftOwnerAddress: string | null;
  isConnected: boolean;
}

export default function MarketplaceSection({
  tokenId,
  auctionId,
  auctionEndTime,
  meetingStartTime,
  creatorToken,
  creatorAddress,
  userAddress,
  nftOwnerAddress,
  isConnected
}: MarketplaceSectionProps) {
  // Creator token info - fetch this first
  const [creatorTokenInfo, setCreatorTokenInfo] = useState<CompleteCreatorInfo | null>(null);
  const [isLoadingTokenInfo, setIsLoadingTokenInfo] = useState(true);
  
  // Use fetched creator token info if available, otherwise use prop
  // This ensures we always have the most accurate token data
  const activeCreatorToken = useMemo(() => {
    console.log('🔍 [activeCreatorToken] Computing...');
    console.log('🔍 [activeCreatorToken] creatorTokenInfo:', creatorTokenInfo);
    console.log('🔍 [activeCreatorToken] creatorToken prop:', creatorToken);
    
    if (creatorTokenInfo && creatorTokenInfo.hasToken) {
      console.log('✅ [activeCreatorToken] Using fetched creatorTokenInfo');
      return creatorTokenInfo;
    }
    console.log('⚠️ [activeCreatorToken] Using creatorToken prop (fallback)');
    return creatorToken;
  }, [creatorTokenInfo, creatorToken]);

  // Use performance-optimized marketplace data hook with active creator token
  const {
    listing,
    offers,
    tradeHistory,
    tradingWindow,
    userTokenBalance,
    isLoading,
    isRefreshing,
    error: dataError,
    refresh,
    refreshListing,
    refreshOffers,
    refreshBalance,
    loadMoreHistory,
    hasMoreHistory
  } = useMarketplaceData({
    tokenId,
    auctionEndTime,
    meetingStartTime,
    creatorToken: activeCreatorToken,
    userAddress,
    isConnected,
    enableCache: true,
    enableRealtime: true,
    autoRefresh: false // Manual refresh on user actions
  });
  
  // User role (memoized)
  const isOwner = useMemo(() => {
    console.log('🔍 [MarketplaceSection] Checking isOwner:', {
      userAddress,
      nftOwnerAddress,
      isOwner: userAddress && nftOwnerAddress && userAddress.toLowerCase() === nftOwnerAddress.toLowerCase()
    });
    
    if (!userAddress || !nftOwnerAddress) {
      console.log('⚠️ [MarketplaceSection] Missing address for owner check');
      return false;
    }
    
    const owner = userAddress.toLowerCase() === nftOwnerAddress.toLowerCase();
    console.log('✅ [MarketplaceSection] isOwner result:', owner);
    return owner;
  }, [userAddress, nftOwnerAddress]);
  
  // Modal states
  const [isListForSaleModalOpen, setIsListForSaleModalOpen] = useState(false);
  const [isMakeOfferModalOpen, setIsMakeOfferModalOpen] = useState(false);
  const [isBuyNowModalOpen, setIsBuyNowModalOpen] = useState(false);
  const [isAcceptOfferModalOpen, setIsAcceptOfferModalOpen] = useState(false);
  const [isBatchWithdrawModalOpen, setIsBatchWithdrawModalOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  
  // Transaction state management
  const transactionState = useTransactionState();
  
  // Para wallet integration
  const { paraClient } = usePara();
  const account = useAccount();
  
  // Marketplace service instance
  const [marketplaceService, setMarketplaceService] = useState<MarketplaceService | null>(null);

  // Initialize marketplace service with Para wallet
  useEffect(() => {
    const initService = async () => {
      try {
        console.log('🔧 Initializing marketplace service with Para wallet...');
        console.log('🔧 Para client available:', !!paraClient);
        console.log('🔧 Account connected:', account.isConnected);
        console.log('🔧 Wallets:', account.embedded?.wallets);
        
        const service = MarketplaceService.getInstance();
        if (!service.isInitialized()) {
          // Initialize with Para wallet data if available
          if (paraClient && account.isConnected && account.embedded?.wallets && account.embedded.wallets.length > 0) {
            console.log('✅ Initializing with Para wallet support');
            await service.initialize(paraClient, account);
          } else {
            console.log('⚠️ Initializing without Para wallet (read-only mode)');
            await service.initialize();
          }
        }
        setMarketplaceService(service);
        console.log('✅ Marketplace service initialized');
      } catch (error) {
        console.error('❌ Failed to initialize marketplace service:', error);
        toast.error('Failed to initialize marketplace');
      }
    };

    initService();
  }, [paraClient, account.isConnected, account.embedded?.wallets]);

  // Fetch creator token info
  useEffect(() => {
    const fetchCreatorTokenInfo = async () => {
      if (!creatorAddress) return;
      
      setIsLoadingTokenInfo(true);
      try {
        const tokenService = CreatorTokenService.getInstance();
        await tokenService.initializeReadOnly();
        
        const info = await tokenService.getCompleteCreatorInfo(creatorAddress as `0x${string}`);
        setCreatorTokenInfo(info);
        
        console.log('✅ Creator token info loaded:', info);
        
        // Refresh balance with the correct token address
        if (info.tokenAddress) {
          console.log('🔄 Refreshing balance with correct token address:', info.tokenAddress);
          refreshBalance();
        }
      } catch (error) {
        console.error('Failed to fetch creator token info:', error);
        // Don't show error toast, just log it
      } finally {
        setIsLoadingTokenInfo(false);
      }
    };

    fetchCreatorTokenInfo();
  }, [creatorAddress, refreshBalance]);

  // Show error toast if data fetch fails
  useEffect(() => {
    if (dataError) {
      console.error('Marketplace data error:', dataError);
      toast.error('Failed to load marketplace data');
    }
  }, [dataError]);

  // Debug: Log component state
  useEffect(() => {
    console.log('📊 [MarketplaceSection] Component State:', {
      tokenId,
      isOwner,
      isConnected,
      userAddress,
      nftOwnerAddress,
      hasListing: !!listing,
      listingDetails: listing,
      offersCount: offers.length,
      marketplaceServiceInitialized: !!marketplaceService,
      tradingWindowActive: tradingWindow?.isActive,
      creatorTokenAddress: creatorToken.tokenAddress
    });
  }, [tokenId, isOwner, isConnected, userAddress, nftOwnerAddress, listing, offers, marketplaceService, tradingWindow, creatorToken]);

  // Handler functions with transaction state management
  const handleCreateListing = async (price: string) => {
    console.log('🎯 [MarketplaceSection] handleCreateListing CALLED');
    console.log('🎯 [MarketplaceSection] Price:', price);
    console.log('🎯 [MarketplaceSection] Active Creator Token:', activeCreatorToken);
    
    if (!marketplaceService || !tradingWindow || !activeCreatorToken.tokenAddress) {
      console.error('❌ [MarketplaceSection] Missing required data for createListing');
      return;
    }

    const receipt = await transactionState.execute(
      () => marketplaceService.createListing(
        tokenId,
        price,
        activeCreatorToken.tokenAddress as `0x${string}`,
        tradingWindow.expiresAt
      ) as any,
      {
        operationType: 'listing',
        onSuccess: async () => {
          toast.success('Listing created successfully!');
          await refreshListing();
        },
        onError: (error) => {
          if (error instanceof MarketplaceError) {
            toast.error(error.getUserMessage());
            const suggestedAction = error.getSuggestedAction();
            if (suggestedAction) {
              toast.info(suggestedAction);
            }
          } else {
            toast.error('Failed to create listing');
          }
        }
      }
    );
    
    if (receipt) {
      setIsListForSaleModalOpen(false);
    }
  };

  const handleCancelListing = async () => {
    if (!marketplaceService || !listing) return;

    await transactionState.execute(
      () => marketplaceService.cancelListing(listing.listingId) as any,
      {
        operationType: 'cancel listing',
        onSuccess: async () => {
          toast.success('Listing cancelled successfully!');
          await refreshListing();
        },
        onError: (error) => {
          if (error instanceof MarketplaceError) {
            toast.error(error.getUserMessage());
          } else {
            toast.error('Failed to cancel listing');
          }
        }
      }
    );
  };

  const handleMakeOffer = async (amount: string) => {
    console.log('🎯 [MarketplaceSection] handleMakeOffer CALLED');
    console.log('🎯 [MarketplaceSection] Amount:', amount);
    console.log('🎯 [MarketplaceSection] Token ID:', tokenId);
    console.log('🎯 [MarketplaceSection] Marketplace Service:', !!marketplaceService);
    console.log('🎯 [MarketplaceSection] Trading Window:', tradingWindow);
    console.log('🎯 [MarketplaceSection] Creator Token (prop):', creatorToken);
    console.log('🎯 [MarketplaceSection] Active Creator Token:', activeCreatorToken);
    console.log('🎯 [MarketplaceSection] Active Creator Token Address:', activeCreatorToken.tokenAddress);
    
    if (!marketplaceService) {
      console.error('❌ [MarketplaceSection] Marketplace service not initialized!');
      toast.error('Marketplace service not initialized. Please refresh the page.');
      return;
    }
    
    if (!tradingWindow) {
      console.error('❌ [MarketplaceSection] Trading window not available!');
      toast.error('Trading window information not available. Please refresh the page.');
      return;
    }
    
    if (!activeCreatorToken.tokenAddress) {
      console.error('❌ [MarketplaceSection] Creator token address not available!');
      console.error('❌ [MarketplaceSection] Active creator token object:', activeCreatorToken);
      toast.error('Creator token address not available. Please refresh the page.');
      return;
    }
    
    console.log('✅ [MarketplaceSection] All checks passed, executing transaction...');

    const receipt = await transactionState.execute(
      (() => {
        console.log('🚀 [MarketplaceSection] Calling marketplaceService.makeOffer...');
        console.log('🚀 [MarketplaceSection] Using token address:', activeCreatorToken.tokenAddress);
        return marketplaceService.makeOffer(
          tokenId,
          amount,
          activeCreatorToken.tokenAddress as `0x${string}`,
          tradingWindow.expiresAt
        );
      }) as any,
      {
        operationType: 'offer',
        onSuccess: async () => {
          console.log('✅ [MarketplaceSection] Offer successful!');
          toast.success('Offer made successfully!');
          await Promise.all([
            refreshOffers(),
            refreshBalance()
          ]);
        },
        onError: (error) => {
          console.error('❌ [MarketplaceSection] Offer failed:', error);
          if (error instanceof MarketplaceError) {
            toast.error(error.getUserMessage());
            const suggestedAction = error.getSuggestedAction();
            if (suggestedAction) {
              toast.info(suggestedAction);
            }
          } else {
            toast.error('Failed to make offer');
          }
        }
      }
    );
    
    if (receipt) {
      setIsMakeOfferModalOpen(false);
    }
  };

  const handleBuyNow = async () => {
    if (!marketplaceService || !listing) return;

    const receipt = await transactionState.execute(
      () => marketplaceService.buyNow(listing.listingId, listing) as any,
      {
        operationType: 'purchase',
        onSuccess: async () => {
          toast.success('NFT purchased successfully!');
          await refresh();
        },
        onError: (error) => {
          if (error instanceof MarketplaceError) {
            toast.error(error.getUserMessage());
            const suggestedAction = error.getSuggestedAction();
            if (suggestedAction) {
              toast.info(suggestedAction);
            }
          } else {
            toast.error('Failed to buy NFT');
          }
        }
      }
    );
    
    if (receipt) {
      setIsBuyNowModalOpen(false);
    }
  };

  const handleAcceptOffer = async (offerId: string) => {
    if (!marketplaceService) return;

    const receipt = await transactionState.execute(
      () => marketplaceService.acceptOffer(tokenId, offerId) as any,
      {
        operationType: 'accept offer',
        onSuccess: async () => {
          toast.success('Offer accepted successfully!');
          await refresh();
        },
        onError: (error) => {
          if (error instanceof MarketplaceError) {
            toast.error(error.getUserMessage());
            const suggestedAction = error.getSuggestedAction();
            if (suggestedAction) {
              toast.info(suggestedAction);
            }
          } else {
            toast.error('Failed to accept offer');
          }
        }
      }
    );
    
    if (receipt) {
      setIsAcceptOfferModalOpen(false);
      setSelectedOffer(null);
    }
  };

  const handleCancelOffer = async (offerId: string) => {
    if (!marketplaceService) return;

    await transactionState.execute(
      () => marketplaceService.cancelOffer(tokenId, offerId) as any,
      {
        operationType: 'cancel offer',
        onSuccess: async () => {
          toast.success('Offer cancelled successfully! Tokens have been refunded.');
          await Promise.all([
            refreshOffers(),
            refreshBalance()
          ]);
        },
        onError: (error) => {
          if (error instanceof MarketplaceError) {
            toast.error(error.getUserMessage());
            const suggestedAction = error.getSuggestedAction();
            if (suggestedAction) {
              toast.info(suggestedAction);
            }
          } else {
            toast.error('Failed to cancel offer');
          }
        }
      }
    );
  };

  const handleWithdrawOffer = async (offerId: string) => {
    if (!marketplaceService) return;

    await transactionState.execute(
      () => marketplaceService.withdrawExpiredOffer(tokenId, offerId) as any,
      {
        operationType: 'withdraw offer',
        onSuccess: async () => {
          toast.success('Expired offer withdrawn successfully! Tokens have been refunded.');
          await Promise.all([
            refreshOffers(),
            refreshBalance()
          ]);
        },
        onError: (error) => {
          if (error instanceof MarketplaceError) {
            toast.error(error.getUserMessage());
            const suggestedAction = error.getSuggestedAction();
            if (suggestedAction) {
              toast.info(suggestedAction);
            }
          } else {
            toast.error('Failed to withdraw expired offer');
          }
        }
      }
    );
  };

  const handleGetTokens = () => {
    // Navigate to marketplace page for token swap with creator token info
    // Pass creator address as query parameter so the marketplace can pre-select the token
    const params = new URLSearchParams();
    params.append('creator', creatorAddress);
    if (creatorToken.symbol) {
      params.append('token', creatorToken.symbol);
    }
    params.append('returnTo', window.location.pathname);
    window.location.href = `/market-place?${params.toString()}`;
  };

  const handleBatchWithdrawSuccess = async () => {
    // Refresh offers and balance after batch withdrawal
    await Promise.all([
      refreshOffers(),
      refreshBalance()
    ]);
  };

  // Check if user has any expired offers
  const hasExpiredOffers = useMemo(() => {
    if (!userAddress) return false;
    const now = Math.floor(Date.now() / 1000);
    return offers.some(offer => 
      offer.active && 
      offer.expiresAt <= now &&
      offer.buyer.toLowerCase() === userAddress.toLowerCase()
    );
  }, [offers, userAddress]);

  // Don't show marketplace if trading window is expired
  if (tradingWindow && !tradingWindow.isActive) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent className="p-6">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-3 text-destructive" />
            <h3 className="text-lg font-semibold mb-2">Trading Closed</h3>
            <p className="text-sm text-muted-foreground">
              The trading window for this NFT has expired. The meeting has started.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="w-5 h-5" />
            NFT Marketplace
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Loading marketplace data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!isConnected) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="w-5 h-5" />
            NFT Marketplace
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <AlertCircle className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Connect your wallet to access the marketplace
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6" role="region" aria-label="NFT Marketplace">
      {/* Transaction State Display */}
      {transactionState.state !== 'idle' && (
        <TransactionStateManager
          state={transactionState.state}
          metadata={transactionState.metadata}
          operationType={transactionState.metadata.retryCount ? 'transaction' : undefined}
          onRetry={transactionState.retry}
          onDismiss={transactionState.reset}
          showInline={true}
        />
      )}
      
      {/* Marketplace Header */}
      <Card className="transition-shadow hover:shadow-md">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <Store className="w-5 h-5" aria-hidden="true" />
              <span>NFT Marketplace</span>
            </CardTitle>
            {hasExpiredOffers && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsBatchWithdrawModalOpen(true)}
                className="border-destructive/30 text-destructive hover:bg-destructive/10 transition-all hover:scale-105 min-h-[44px] w-full sm:w-auto"
                aria-label="Withdraw all expired offers"
              >
                <AlertCircle className="w-4 h-4 mr-2" aria-hidden="true" />
                <span className="truncate">Withdraw Expired Offers</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Trade this meeting NFT using {creatorTokenInfo?.name || creatorToken.name} ({creatorTokenInfo?.symbol || creatorToken.symbol}) tokens.
            {isOwner ? ' You own this NFT.' : ' Make an offer or buy it now.'}
          </p>
        </CardContent>
      </Card>

      {/* Creator Token Info Card */}
      {creatorTokenInfo && creatorTokenInfo.hasToken && (
        <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Coins className="w-4 h-4" />
              Creator Token Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Token Details */}
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Token Name</p>
                  <p className="font-semibold">{creatorTokenInfo.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Symbol</p>
                  <p className="font-semibold">{creatorTokenInfo.symbol}</p>
                </div>
                {creatorTokenInfo.tokenAddress && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Token Address</p>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-mono">
                        {creatorTokenInfo.tokenAddress.slice(0, 6)}...{creatorTokenInfo.tokenAddress.slice(-4)}
                      </p>
                      <a
                        href={`https://testnet.snowtrace.io/token/${creatorTokenInfo.tokenAddress}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:text-primary/80"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Pool & Price Info */}
              <div className="space-y-3">
                {creatorTokenInfo.hasPool && creatorTokenInfo.pool ? (
                  <>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Current Price</p>
                      <p className="font-semibold text-base sm:text-lg break-all">
                        {creatorTokenInfo.pool.priceFormatted ? 
                          `${parseFloat(creatorTokenInfo.pool.priceFormatted).toFixed(6)} AVAX` : 
                          'N/A'
                        }
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Liquidity</p>
                      <div className="space-y-1">
                        <p className="text-sm break-all">
                          {creatorTokenInfo.pool.tokenReserve ? 
                            `${parseFloat(creatorTokenInfo.pool.tokenReserve).toFixed(2)} ${creatorTokenInfo.symbol}` : 
                            'N/A'
                          }
                        </p>
                        <p className="text-sm break-all">
                          {creatorTokenInfo.pool.nativeReserve ? 
                            `${parseFloat(creatorTokenInfo.pool.nativeReserve).toFixed(4)} AVAX` : 
                            'N/A'
                          }
                        </p>
                      </div>
                    </div>
                    <Link href="/market-place" className="block">
                      <Button variant="outline" size="sm" className="w-full min-h-[44px]">
                        <TrendingUp className="w-4 h-4 mr-2" />
                        Trade {creatorTokenInfo.symbol}
                      </Button>
                    </Link>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground mb-2">No liquidity pool available</p>
                      <Link href="/market-place" className="block">
                        <Button variant="outline" size="sm" className="min-h-[44px]">
                          View Marketplace
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* User Balance Display */}
            {userAddress && isConnected && userTokenBalance !== '0' && (
              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Your Balance</p>
                  <p className="font-semibold">
                    {parseFloat(userTokenBalance).toFixed(2)} {creatorTokenInfo.symbol}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Loading state for token info */}
      {isLoadingTokenInfo && (
        <Card className="border-primary/30">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-muted-foreground">Loading creator token information...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trading Window Display */}
      {tradingWindow && (
        <TradingWindowDisplay
          expiresAt={tradingWindow.expiresAt}
          meetingStartTime={meetingStartTime}
        />
      )}

      {/* Market Data and Analytics */}
      {(tradeHistory.length > 0 || offers.length > 0) && (
        <MarketDataDisplay
          tradeHistory={tradeHistory}
          offers={offers}
          creatorToken={activeCreatorToken}
        />
      )}

      {/* Listing and Offers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Listing Display */}
        <ListingDisplay
          listing={listing}
          creatorToken={activeCreatorToken}
          isOwner={isOwner}
          onBuyNow={() => setIsBuyNowModalOpen(true)}
          onCancelListing={handleCancelListing}
          isLoading={transactionState.isLoading}
        />

        {/* Offers Display */}
        <OffersDisplay
          offers={offers}
          creatorToken={activeCreatorToken}
          isOwner={isOwner}
          userAddress={userAddress}
          onAcceptOffer={(offerId) => {
            const offer = offers.find(o => o.offerId === offerId);
            if (offer) {
              setSelectedOffer(offer);
              setIsAcceptOfferModalOpen(true);
            }
          }}
          onMakeOffer={() => setIsMakeOfferModalOpen(true)}
          onCancelOffer={handleCancelOffer}
          onWithdrawOffer={handleWithdrawOffer}
          isLoading={transactionState.isLoading}
        />
      </div>

      {/* Owner Actions */}
      {isOwner && !listing && (
        <Card 
          className="border-primary/30 bg-primary/5 transition-shadow hover:shadow-md"
          role="region"
          aria-label="List NFT for sale"
        >
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="font-semibold mb-1">List Your NFT</h3>
                <p className="text-sm text-muted-foreground">
                  Set a fixed price to sell your NFT instantly
                </p>
              </div>
              <Button 
                onClick={() => setIsListForSaleModalOpen(true)}
                className="transition-all hover:scale-105 w-full sm:w-auto min-h-[44px]"
                aria-label="Open list for sale dialog"
              >
                List for Sale
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Trade History */}
      {tradeHistory.length > 0 && (
        <TradeHistoryTable
          trades={tradeHistory}
          creatorToken={activeCreatorToken}
          onLoadMore={loadMoreHistory}
          hasMore={hasMoreHistory}
          isLoadingMore={isRefreshing}
        />
      )}

      {/* Modals */}
      <ListForSaleModal
        isOpen={isListForSaleModalOpen}
        onClose={() => setIsListForSaleModalOpen(false)}
        tokenId={tokenId}
        creatorToken={activeCreatorToken}
        currentOffers={offers}
        onSubmit={handleCreateListing}
        isSubmitting={transactionState.isLoading}
      />

      <MakeOfferModal
        isOpen={isMakeOfferModalOpen}
        onClose={() => setIsMakeOfferModalOpen(false)}
        tokenId={tokenId}
        creatorTokenSymbol={activeCreatorToken.symbol || 'TOKEN'}
        userBalance={userTokenBalance}
        tradingWindowExpiresAt={tradingWindow?.expiresAt || 0}
        onSubmit={async (amount: string, expirationTime: number) => {
          await handleMakeOffer(amount);
        }}
        isSubmitting={transactionState.isLoading}
      />

      <BuyNowModal
        isOpen={isBuyNowModalOpen}
        onClose={() => setIsBuyNowModalOpen(false)}
        listing={listing}
        creatorToken={activeCreatorToken}
        userBalance={userTokenBalance}
        onSubmit={handleBuyNow}
        onGetTokens={handleGetTokens}
        isSubmitting={transactionState.isLoading}
      />

      <AcceptOfferModal
        isOpen={isAcceptOfferModalOpen}
        onClose={() => {
          setIsAcceptOfferModalOpen(false);
          setSelectedOffer(null);
        }}
        offer={selectedOffer}
        creatorToken={activeCreatorToken}
        onSubmit={handleAcceptOffer}
        isSubmitting={transactionState.isLoading}
      />

      <BatchWithdrawModal
        isOpen={isBatchWithdrawModalOpen}
        onClose={() => setIsBatchWithdrawModalOpen(false)}
        userAddress={userAddress as `0x${string}` | null}
        onSuccess={handleBatchWithdrawSuccess}
      />
    </div>
  );
}
