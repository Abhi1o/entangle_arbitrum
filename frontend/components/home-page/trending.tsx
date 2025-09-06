"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MeetingAuctionService, ParaWalletError } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import { formatEther } from "viem";

import Container from "../layout/container";
import TrendingCard from "../cards/trending-card";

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

const Trending = () => {
  const [auctions, setAuctions] = useState<AuctionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isLoggedIn } = useAuth();
  const account = useAccount();

  useEffect(() => {
    fetchTrendingAuctions();
  }, [isLoggedIn, account.isConnected]);

  const fetchTrendingAuctions = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if user is logged in with Para wallet
      if (!isLoggedIn || !account.isConnected || !account.embedded?.wallets?.length) {
        // Show placeholder data when not authenticated
        setAuctions([]);
        return;
      }

      const service = new MeetingAuctionService('FUJI');
      await service.initializeReadOnly();

      // Get active auctions (limit to 8 for trending)
      const activeAuctions = await service.getActiveAuctions(BigInt(8));
      
      // Fetch detailed data for each auction
      const auctionDetails = await Promise.all(
        (activeAuctions as bigint[]).map(async (auctionId: bigint) => {
          const auction = await service.getAuctionSafeWithoutBooleans(auctionId);
          if (!auction) return null;
          
          // Transform the auction data to match AuctionData interface
          return {
            id: Number(auction.id),
            host: auction.host,
            twitterId: auction.hostTwitterId || `user_${auction.id}`,
            startTime: Number(auction.startBlock),
            endTime: Number(auction.endBlock),
            duration: Number(auction.duration),
            reservePrice: auction.reservePrice.toString(),
            highestBid: auction.highestBid.toString(),
            highestBidder: auction.highestBidder,
            meetingDuration: Number(auction.duration),
            metadataIPFS: auction.meetingMetadataIPFS || "",
            isActive: !auction.ended,
            isEnded: auction.ended,
            nftTokenId: auction.nftTokenId > BigInt(0) ? Number(auction.nftTokenId) : undefined
          } as AuctionData;
        })
      );

      // Filter out null values
      const validAuctions = auctionDetails.filter(auction => auction !== null) as AuctionData[];

      setAuctions(validAuctions);
    } catch (err) {
      console.error('Error fetching trending auctions:', err);
      if (err instanceof ParaWalletError) {
        setError('Login with Para wallet to view auctions');
      } else {
        setError('Failed to load trending auctions');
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
      username: auction.twitterId || `user_${auction.id}`,
      eventTitle: auction.metadataIPFS || `Event #${auction.id}`,
      eventDate: startTime.toLocaleDateString('en-US', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      }),
      eventTime: `${startTime.toLocaleTimeString()} - ${endTime.toLocaleTimeString()}`,
      floorPrice: `${(Number(auction.reservePrice) / Math.pow(10, 18)).toFixed(3)} AVAX`,
      currentBid: auction.highestBid && Number(auction.highestBid) > 0 ? `${(Number(auction.highestBid) / Math.pow(10, 18)).toFixed(3)} AVAX` : "No bids yet"
    };
  };

  // Show loading state
  if (loading) {
    return (
      <section className="mt-8 md:mt-16 w-full">
        <Container className="w-full px-4 md:px-6 py-4 md:py-6">
          <div className="mb-4 md:mb-6 flex flex-row sm:items-center gap-3 sm:gap-4">
            <h2 className="text-[24px] sm:text-d2 font-bold text-gradient-headings font-[700]">
              Trending/Top
            </h2>
            <Link
              href="/market-place"
              className="w-fit inline-flex items-center justify-center rounded-full border border-accented-text px-4 md:px-6 py-1.5 md:py-2 text-sm md:text-lblm font-[700] text-accented-text transition-colors"
            >
              See all
            </Link>
          </div>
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
        </Container>
      </section>
    );
  }

  // Show error state
  if (error) {
    return (
      <section className="mt-8 md:mt-16 w-full">
        <Container className="w-full px-4 md:px-6 py-4 md:py-6">
          <div className="mb-4 md:mb-6 flex flex-row sm:items-center gap-3 sm:gap-4">
            <h2 className="text-[24px] sm:text-d2 font-bold text-gradient-headings font-[700]">
              Trending/Top
            </h2>
            <Link
              href="/market-place"
              className="w-fit inline-flex items-center justify-center rounded-full border border-accented-text px-4 md:px-6 py-1.5 md:py-2 text-sm md:text-lblm font-[700] text-accented-text transition-colors"
            >
              See all
            </Link>
          </div>
          <div className="text-center py-8">
            <p className="text-gray-400">{error}</p>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="mt-8 md:mt-16 w-full">
      <Container className="w-full px-4 md:px-6 py-4 md:py-6">
        <div className="mb-4 md:mb-6 flex flex-row sm:items-center gap-3 sm:gap-4">
          <h2 className="text-[24px] sm:text-d2 font-bold text-gradient-headings font-[700]">
            Trending/Top
          </h2>
          <Link
            href="/market-place"
            className="w-fit inline-flex items-center justify-center rounded-full border border-accented-text px-4 md:px-6 py-1.5 md:py-2 text-sm md:text-lblm font-[700] text-accented-text transition-colors"
          >
            See all
          </Link>
        </div>

        {/* Mobile: Horizontal scrolling container */}
        <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
          {auctions.length > 0 ? (
            auctions.map((auction) => {
              const cardData = formatAuctionForCard(auction);
              return (
                <div className="flex-shrink-0 w-[280px] sm:w-full" key={auction.id}>
                  <Link
                    href={`/event/${auction.id}?auctionId=${auction.id}`}
                    className="w-full"
                  >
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
            // Show placeholder cards when no auctions
            [...Array(8)].map((_, i) => (
              <div className="flex-shrink-0 w-[280px] sm:w-full" key={i}>
                <TrendingCard
                  profileImage="/assets/home-page/person.png"
                  name="No auctions yet"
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
      </Container>
    </section>
  );
};

export default Trending;
