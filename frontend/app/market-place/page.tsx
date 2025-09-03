"use client"

import { useState, useEffect } from "react";
import Link from "next/link";
import { MeetingAuctionService, ParaWalletError } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import { ethers } from "ethers";
import type { Address } from "viem";

import Container from "@/components/layout/container";
import TextHeading from "@/components/shared/TextHeading";
import TrendingCard from "@/components/cards/trending-card";

  // Interface for auction data from smart contract
  interface ContractAuction {
    id: bigint;
    host: Address;
    startBlock: bigint;
    endBlock: bigint;
    reservePrice: bigint;
    highestBid: bigint;
    highestBidder: Address;
    meetingMetadataIPFS: string;
    hostTwitterId: string;
    ended: boolean;
    meetingScheduled: boolean;
    duration: bigint;
    nftTokenId: bigint;
  }

  // Interface for formatted auction data for frontend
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
        setError('.');
        return;
      }

      const service = new MeetingAuctionService('FUJI');
      await service.initialize(account);

      // Get all auctions safely (both active and ended)
      const allAuctions = await service.getAllAuctionsSafe();
      
      // Transform contract data to frontend format
      const validAuctions: AuctionData[] = allAuctions
        .filter((auction): auction is ContractAuction => 
          auction && 
          auction.id && 
          auction.host && 
          auction.reservePrice !== undefined
        )
        .map((auction: ContractAuction): AuctionData => ({
          id: Number(auction.id),
          host: auction.host,
          twitterId: auction.hostTwitterId || "anonymous",
          startTime: Number(auction.startBlock), // Convert block to timestamp
          endTime: Number(auction.endBlock), // Convert block to timestamp
          duration: Number(auction.duration),
          reservePrice: ethers.utils.formatEther(auction.reservePrice),
          highestBid: auction.highestBid > BigInt(0) ? ethers.utils.formatEther(auction.highestBid) : "0",
          highestBidder: auction.highestBidder,
          meetingDuration: Number(auction.duration),
          metadataIPFS: auction.meetingMetadataIPFS || "",
          isActive: !auction.ended && auction.endBlock > BigInt(0),
          isEnded: auction.ended,
          nftTokenId: auction.nftTokenId > BigInt(0) ? Number(auction.nftTokenId) : undefined
        }));

      setAuctions(validAuctions);
    } catch (err) {
      console.error('Error fetching auctions:', err);
      if (err instanceof ParaWalletError) {
        setError('.');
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

  // Get active auctions (not ended and not expired)
  const activeAuctions = auctions.filter(auction => auction.isActive);
  
  // Get ended auctions
  const endedAuctions = auctions.filter(auction => auction.isEnded);
  
  // Get trending auctions (first 8 active ones)
  const trendingAuctions = activeAuctions.slice(0, 8);
  
  // Get remaining active auctions
  const remainingActiveAuctions = activeAuctions.slice(8);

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
              <div className="max-w-md mx-auto bg-black-900/20 border border-black-500/30 rounded-lg p-6">
                <p className="text-black-400 mb-4">{error}</p>
                {error.includes('Login') && (
                  <p className="text-black text-sm">
                    .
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
            <TextHeading title="Active Auctions" className="text-h1" />

            <div className="mt-4">
              <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
                {remainingActiveAuctions.length > 0 ? (
                  remainingActiveAuctions.map((auction: AuctionData) => {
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

          {/* Ended Auctions Section */}
          {endedAuctions.length > 0 && (
            <div className="w-full my-8">
              <TextHeading title="Ended Auctions" className="text-h1" />
              
              <div className="mt-4">
                <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
                  {endedAuctions.map((auction: AuctionData) => {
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
                  })}
                </div>
              </div>
            </div>
          )}
        </Container>
      </main>
    </div>
  );
};

export default MarketPlace;