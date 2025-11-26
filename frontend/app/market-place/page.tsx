"use client"
import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

import Container from "@/components/layout/container";
import TextHeading from "@/components/shared/TextHeading";
import TrendingCard from "@/components/cards/trending-card";
import TrendingCreatorCoins from "@/components/marketplace/TrendingCreatorCoins";
import TradingDashboard from "@/components/marketplace/TradingDashboard";
import NoActiveAuctions from "@/components/auction/NoActiveAuctions";
import { useActiveAuctions, useEndedAuctions } from "@/hooks/use-auction-db";

// Auction data interface (transformed from database)
interface AuctionData {
  id: number;
  host: string;
  twitterId: string;
  startTime: number;
  endTime: number;
  duration: number;
  reservePrice: string;
  highestBid: string;
  highestBidder: string;
  meetingDuration: number;
  metadataIPFS: string;
  isActive: boolean;
  isEnded: boolean;
  nftTokenId?: number;
  eventName?: string;
  sellerName?: string;
  dateOfEvent?: string;
  startTimeFormatted?: string;
  endTimeFormatted?: string;
  profilePicture?: string;
  endTimeMs?: number;
  startTimeMs?: number;
  timeRemaining?: string;
  bidCount?: number;
  status?: 'active' | 'ending-soon' | 'hot' | 'new';
  category?: string;
  verified?: boolean;
  endedAgo?: string;
  hasWinner?: boolean;
  winner?: string | null;
}

const MarketPlace = () => {
  const [showAllAuctions, setShowAllAuctions] = useState(false);
  
  // Use custom hooks for fetching auction data from database
  const {
    auctions: activeAuctions,
    loading: activeLoading,
    error: activeError,
    pagination: activePagination,
    loadMore: loadMoreActive,
    refresh: refreshActive,
  } = useActiveAuctions({ initialLimit: 20, autoLoad: true });

  const {
    auctions: endedAuctions,
    loading: endedLoading,
    error: endedError,
    pagination: endedPagination,
    loadMore: loadMoreEnded,
    refresh: refreshEnded,
    loadAuctions: loadEndedAuctions,
  } = useEndedAuctions({ initialLimit: 20, autoLoad: false });

  // Handle loading ended auctions on demand
  const handleLoadEndedAuctions = useCallback(async () => {
    if (endedAuctions.length === 0) {
      await loadEndedAuctions(0);
    } else {
      await refreshEnded();
    }
  }, [endedAuctions.length, loadEndedAuctions, refreshEnded]);

  // Format auction data for TrendingCard - simplified since data is already transformed
  const formatAuctionForCard = useCallback((auction: AuctionData) => {
    return {
      profileImage: auction.profilePicture || "/assets/home-page/person.png",
      name: auction.sellerName || `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
      username: auction.twitterId || `user_${auction.id}`,
      eventTitle: auction.eventName || `Event #${auction.id}`,
      eventDate: auction.dateOfEvent || new Date().toLocaleDateString('en-US', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      }),
      eventTime: auction.startTimeFormatted && auction.endTimeFormatted 
        ? `${auction.startTimeFormatted} - ${auction.endTimeFormatted}`
        : '00:00 - 01:00',
      floorPrice: `${auction.reservePrice} USDC`,
      currentBid: auction.highestBid && Number(auction.highestBid) > Number(auction.reservePrice)
        ? `${auction.highestBid} USDC`
        : "No bids yet",
      displayedPrice: auction.highestBid && Number(auction.highestBid) > Number(auction.reservePrice)
        ? `${auction.highestBid} USDC`
        : `${auction.reservePrice} USDC`,
      timeRemaining: auction.timeRemaining || 'Ended',
      bidCount: auction.bidCount || 0,
      status: auction.status || 'active',
      category: auction.category || "Meeting",
      verified: auction.verified || false,
      followers: 0,
      posts: 0,
      bidderCount: auction.bidCount || 0,
      endTime: auction.endTimeMs,
      startTime: auction.startTimeMs,
      onBid: () => {
        console.log(`Bidding on auction ${auction.id}`);
      }
    };
  }, []);



  // Get trending auctions (first 8 active auctions)
  const trendingAuctions = showAllAuctions ? activeAuctions : activeAuctions.slice(0, 8);
  
  // Debug logging
  console.log('🔍 Marketplace: Current auctions state:', {
    totalActiveAuctions: activeAuctions.length,
    endedAuctions: endedAuctions.length,
    trendingAuctions: trendingAuctions.length,
    activeLoading,
    endedLoading,
  });

  return (
    <div className="w-full min-h-screen font-sans">
      <main>
        <Container>
          {/* Trading Dashboard Section - HIDDEN FOR NOW */}
          {/* <div className="w-full my-8 mb-14">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Trading Dashboard</h2>
              
            </div>
            <TradingDashboard />
          </div> */}


          {/* Trending Creator Coins Section - HIDDEN FOR NOW */}
          {/* <div className="w-full my-8 mb-14">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Trending Creator Coins</h2>
            </div>
            <TrendingCreatorCoins />
          </div> */}

          {/* Active Auctions from Database */}
          <div className="w-full my-8 mb-14">
            <div className="flex items-center justify-between mb-6">
              <TextHeading title="Active Auctions" className="text-h1" />
              <div className="flex items-center gap-3">
                {activeAuctions.length > 8 && (
                  <button
                    onClick={() => setShowAllAuctions(!showAllAuctions)}
                    className="px-4 py-2 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black font-semibold rounded-xl hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all duration-300 text-sm"
                  >
                    {showAllAuctions ? 'Show Less' : `View All (${activeAuctions.length})`}
                  </button>
                )}
                <button
                  onClick={refreshActive}
                  disabled={activeLoading}
                  className="px-4 py-2 bg-gray-800 text-white font-semibold rounded-xl hover:bg-gray-700 transition-all duration-300 text-sm disabled:opacity-50"
                >
                  {activeLoading ? 'Loading...' : 'Refresh'}
                </button>
              </div>
            </div>

            <div className="mt-6">
              {activeLoading && activeAuctions.length === 0 ? (
                <div className="flex justify-center items-center py-20">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500"></div>
                </div>
              ) : activeError ? (
                <div className="text-center py-20">
                  <p className="text-red-500 mb-4">{activeError}</p>
                  <button
                    onClick={refreshActive}
                    className="px-6 py-3 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black font-semibold rounded-xl hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all duration-300"
                  >
                    Try Again
                  </button>
                </div>
              ) : trendingAuctions.length > 0 ? (
                <>
                  <div className="flex overflow-x-auto p-5 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-8 sm:gap-10 md:gap-12 lg:gap-14 xl:gap-16 scrollbar-hide">
                    {trendingAuctions.map((auction) => {
                      const cardData = formatAuctionForCard(auction);
                      return (
                        <div className="flex-shrink-0 w-[380px] sm:w-full xl:w-auto" key={auction.id}>
                          <TrendingCard
                            profileImage={cardData.profileImage}
                            name={cardData.name}
                            username={cardData.username}
                            eventTitle={cardData.eventTitle}
                            eventDate={cardData.eventDate}
                            eventTime={cardData.eventTime}
                            floorPrice={cardData.floorPrice}
                            currentBid={cardData.currentBid}
                            timeRemaining={cardData.timeRemaining}
                            bidCount={cardData.bidCount}
                            status={cardData.status}
                            category={cardData.category}
                            verified={cardData.verified}
                            endTime={cardData.endTime}
                            startTime={cardData.startTime}
                            auctionId={auction.id}
                          />
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Load More Button */}
                  {activePagination?.hasMore && showAllAuctions && (
                    <div className="flex justify-center mt-8">
                      <button
                        onClick={loadMoreActive}
                        disabled={activeLoading}
                        className="px-6 py-3 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black font-semibold rounded-xl hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all duration-300 disabled:opacity-50"
                      >
                        {activeLoading ? 'Loading...' : `Load More (${(activePagination?.total || 0) - activeAuctions.length} remaining)`}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <NoActiveAuctions onRefresh={refreshActive} />
              )}
            </div>
          </div>

          {/* Past Auctions Section - Lazy Loaded */}
          <div className="w-full my-8">
            <div className="flex items-center justify-between mb-6">
              <TextHeading title="Past Auctions" className="text-h1" />
              <button
                onClick={handleLoadEndedAuctions}
                disabled={endedLoading}
                className="px-4 py-2 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black font-semibold rounded-xl hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all duration-300 text-sm disabled:opacity-50"
              >
                {endedLoading ? 'Loading...' : (endedAuctions.length > 0 ? 'Refresh Past Auctions' : 'Load Past Auctions')}
              </button>
            </div>

            {endedLoading && endedAuctions.length === 0 ? (
              <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500"></div>
              </div>
            ) : endedError ? (
              <div className="text-center py-20">
                <p className="text-red-500 mb-4">{endedError}</p>
                <button
                  onClick={handleLoadEndedAuctions}
                  className="px-6 py-3 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black font-semibold rounded-xl hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all duration-300"
                >
                  Try Again
                </button>
              </div>
            ) : endedAuctions.length > 0 ? (
              <>
                <div className="mt-6">
                  <div className="flex overflow-x-auto p-5 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-8 sm:gap-10 md:gap-12 lg:gap-14 xl:gap-16 scrollbar-hide">
                    {endedAuctions.map((auction) => {
                      const cardData = formatAuctionForCard(auction);
                      return (
                        <div className="flex-shrink-0 w-[380px] sm:w-full xl:w-auto" key={auction.id}>
                          <TrendingCard
                            profileImage={cardData.profileImage}
                            name={cardData.name}
                            username={cardData.username}
                            eventTitle={cardData.eventTitle}
                            eventDate={cardData.eventDate}
                            eventTime={cardData.eventTime}
                            floorPrice={cardData.floorPrice}
                            currentBid={cardData.currentBid}
                            timeRemaining="Ended"
                            bidCount={cardData.bidCount}
                            status="active"
                            category={cardData.category}
                            verified={cardData.verified}
                            endTime={cardData.endTime}
                            startTime={cardData.startTime}
                            auctionId={auction.id}
                          />
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Load More Button for Ended Auctions */}
                  {endedPagination?.hasMore && (
                    <div className="flex justify-center mt-8">
                      <button
                        onClick={loadMoreEnded}
                        disabled={endedLoading}
                        className="px-6 py-3 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black font-semibold rounded-xl hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all duration-300 disabled:opacity-50"
                      >
                        {endedLoading ? 'Loading...' : `Load More (${(endedPagination?.total || 0) - endedAuctions.length} remaining)`}
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </Container>
      </main>
    </div>
  );
};

export default MarketPlace;