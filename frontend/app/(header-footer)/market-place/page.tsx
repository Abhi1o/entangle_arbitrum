"use client"

import { useState, useEffect } from "react";
import Link from "next/link";
import { MeetingAuctionService, ParaWalletNotConnectedError } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import { ethers } from "ethers";

import Container from "@/components/layout/container";
import TextHeading from "@/components/shared/TextHeading";
import TrendingCard from "@/components/cards/trending-card";

// Interface for auction data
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
}

const MarketPlace = () => {
  const [auctions, setAuctions] = useState<AuctionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isLoggedIn } = useAuth();
  const account = useAccount();

  useEffect(() => {
    fetchAllAuctions();
  }, [isLoggedIn, account.isConnected]);

  const fetchAllAuctions = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if user is logged in with Para wallet
      if (!isLoggedIn || !account.isConnected || !account.embedded?.wallets?.length) {
        // For public data, we can still try to initialize without authentication
        // This will show placeholder data or handle gracefully
        setAuctions([]);
        setError('Login with Para wallet to view live auctions');
        return;
      }

      const service = new MeetingAuctionService('FUJI');
      await service.initialize(account);

      // Get all active auctions (no limit to get all)
      const activeAuctions = await service.getActiveAuctions(0);
      
      // Fetch detailed data for each auction
      const auctionDetails = await Promise.all(
        activeAuctions.map(async (auctionId: any) => {
          const auction = await service.getAuction(auctionId.toNumber());
          return auction;
        })
      );

      setAuctions(auctionDetails);
    } catch (err) {
      console.error('Error fetching auctions:', err);
      if (err instanceof ParaWalletNotConnectedError) {
        setError('Please login with Para wallet to view auctions');
      } else {
        setError('Failed to load auctions');
      }
    } finally {
      setLoading(false);
    }
  };

  // Format auction data for TrendingCard
  const formatAuctionForCard = (auction: AuctionData) => {
    const startTime = new Date(auction.startTime * 1000);
    const endTime = new Date((auction.startTime + auction.meetingDuration * 60) * 1000);
    
    return {
      profileImage: "/assets/home-page/person.png",
      name: `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
      username: auction.twitterId || "anonymous",
      eventTitle: auction.metadataIPFS || `Meeting ${auction.id}`,
      eventDate: startTime.toLocaleDateString('en-US', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      }),
      eventTime: `${startTime.toLocaleTimeString()} - ${endTime.toLocaleTimeString()}`,
      floorPrice: `${ethers.utils.formatEther(auction.reservePrice)} AVAX`,
      currentBid: auction.highestBid ? `${ethers.utils.formatEther(auction.highestBid)} AVAX` : "No bids yet"
    };
  };

  // Get trending auctions (first 8)
  const trendingAuctions = auctions.slice(0, 8);
  
  // Get all auctions (remaining)
  const allAuctions = auctions.slice(8);

  // Show loading state
  if (loading) {
    return (
      <div className="w-full min-h-screen font-sans">
        <main>
          <Container>
            <div className="w-full my-8">
              <TextHeading title="Trending/Top" className="text-h1" />
              <div className="mt-4">
                <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="flex-shrink-0 w-[280px] sm:w-full">
                      <div className="py-8 md:py-12 px-4 md:px-6 border-light bg-surface-level2 rounded-2xl md:rounded-3xl animate-pulse">
                        <div className="h-4 bg-gray-600 rounded w-3/4 mb-4"></div>
                        <div className="h-4 bg-gray-600 rounded w-1/2 mb-4"></div>
                        <div className="h-4 bg-gray-600 rounded w-2/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Container>
        </main>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="w-full min-h-screen font-sans">
        <main>
          <Container>
            <div className="text-center py-12">
              <div className="max-w-md mx-auto bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-6">
                <p className="text-yellow-400 mb-4">{error}</p>
                {error.includes('Login') && (
                  <p className="text-yellow-400/70 text-sm">
                    Connect your Para wallet to view live auction data and interact with the platform.
                  </p>
                )}
              </div>
            </div>
          </Container>
        </main>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen font-sans">
      <main>
        <Container>
          <div className="w-full my-8">
            <TextHeading title="Trending/Top" className="text-h1" />

            <div className="mt-4">
              <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
                {trendingAuctions.length > 0 ? (
                  trendingAuctions.map((auction) => {
                    const cardData = formatAuctionForCard(auction);
                    return (
                      <div className="flex-shrink-0 w-[280px] sm:w-full" key={auction.id}>
                        <Link href={`/event/${auction.id}?auctionId=${auction.id}`}>
                          <TrendingCard
                            profileImage={cardData.profileImage}
                            name={cardData.name}
                            username={cardData.username}
                            eventTitle={cardData.eventTitle}
                            eventDate={cardData.eventDate}
                            eventTime={cardData.eventTime}
                            floorPrice={cardData.floorPrice}
                            currentBid={cardData.currentBid}
                          />
                        </Link>
                      </div>
                    );
                  })
                ) : (
                  // Show placeholder when no trending auctions
                  [...Array(8)].map((_, i) => (
                    <div className="flex-shrink-0 w-[280px] sm:w-full" key={i}>
                      <TrendingCard
                        profileImage="/assets/home-page/person.png"
                        name="No trending auctions"
                        username="Create first"
                        eventTitle="Be the first to create an auction"
                        eventDate="Coming soon"
                        eventTime="TBD"
                        floorPrice="0 AVAX"
                        currentBid="No bids"
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="w-full my-8">
            <TextHeading title="All Events" className="text-h1" />

            <div className="mt-4">
              <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
                {allAuctions.length > 0 ? (
                  allAuctions.map((auction) => {
                    const cardData = formatAuctionForCard(auction);
                    return (
                      <div className="flex-shrink-0 w-[280px] sm:w-full" key={auction.id}>
                        <Link href={`/event/${auction.id}?auctionId=${auction.id}`}>
                          <TrendingCard
                            profileImage={cardData.profileImage}
                            name={cardData.name}
                            username={cardData.username}
                            eventTitle={cardData.eventTitle}
                            eventDate={cardData.eventDate}
                            eventTime={cardData.eventTime}
                            floorPrice={cardData.floorPrice}
                            currentBid={cardData.currentBid}
                          />
                        </Link>
                      </div>
                    );
                  })
                ) : (
                  // Show placeholder when no additional auctions
                  [...Array(8)].map((_, i) => (
                    <div className="flex-shrink-0 w-[280px] sm:w-full" key={i}>
                      <TrendingCard
                        profileImage="/assets/home-page/person.png"
                        name="No additional auctions"
                        username="Create more"
                        eventTitle="Create more auctions to see them here"
                        eventDate="Coming soon"
                        eventTime="TBD"
                        floorPrice="0 AVAX"
                        currentBid="No bids"
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </Container>
      </main>
    </div>
  );
};

export default MarketPlace;