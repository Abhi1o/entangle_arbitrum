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
    // NEW: Marketplace display fields from contract
    sellerName: string;
    eventName: string;
    eventDate: bigint;
    eventStartTime: bigint;
    eventEndTime: bigint;
    profilePicture: string;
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
    // NEW: Marketplace display fields from contract
    eventName?: string;
    sellerName?: string;
    dateOfEvent?: string;
    startTimeFormatted?: string;
    endTimeFormatted?: string;
    profilePicture?: string;
  }

const MarketPlace = () => {
  const [auctions, setAuctions] = useState<AuctionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isLoggedIn } = useAuth();
  const account = useAccount();

  useEffect(() => {
    fetchAllAuctions();
  }, [isLoggedIn]);

  const fetchAllAuctions = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🌐 Initializing MeetingAuctionService for market-place...');
      const service = new MeetingAuctionService('FUJI');
      
      // Try to initialize with Para wallet if available, otherwise use read-only mode
      if (account.isConnected && account.embedded?.wallets?.length && account.embedded.wallets.length > 0) {
        console.log('🔗 Initializing with Para wallet connection...');
        // For now, we'll use read-only mode for market-place display
        // In the future, we could use Para wallet for enhanced features
        await service.initializeReadOnly();
        console.log('✅ MeetingAuctionService initialized with Para wallet context.');
      } else {
        console.log('📖 Initializing in read-only mode...');
        await service.initializeReadOnly();
        console.log('✅ MeetingAuctionService initialized in read-only mode.');
      }
      
      console.log('🌐 Attempting to fetch all auctions from the blockchain...');

      // First, let's check the auction counter
      const auctionCounter = await service.getAuctionCounter();
      console.log('📊 Auction counter from blockchain:', auctionCounter?.toString() || '0');

      // Get active auctions safely (using the working getActiveAuctions function)
      const allAuctions = await service.getActiveAuctionsSafe();
      console.log('📋 Active auctions fetched from blockchain:', allAuctions.length);
      
      if (allAuctions.length === 0) {
        // Check if there are any auctions on the blockchain at all
        const auctionCounter = await service.getAuctionCounter();
        if (auctionCounter && typeof auctionCounter === 'bigint' && auctionCounter > BigInt(0)) {
          setError(`Found ${auctionCounter.toString()} auctions on the blockchain, but no active auctions are currently available. All auctions may have ended or there may be a data issue. Please try creating a new auction.`);
          console.warn('⚠️ No active auctions found, all may have ended or have data issues.');
        } else {
          setError('No auctions found on the blockchain. Be the first to create one!');
          console.log('ℹ️ No auctions exist on the blockchain yet.');
        }
        setAuctions([]);
        return;
      }

      console.log(`✅ Successfully fetched ${allAuctions.length} valid auctions from the blockchain.`);
      
      // Transform contract data to frontend format
      const validAuctions: AuctionData[] = allAuctions
        .filter((auction: any): auction is ContractAuction => 
          auction && 
          auction.id && 
          auction.host && 
          auction.reservePrice !== undefined
        )
        .map((auction: ContractAuction): AuctionData => {
          // Safely format ether values from bigint to string
          const formatEtherValue = (value: bigint) => {
            try {
              // Convert from wei to ether using precise calculation
              const weiValue = Number(value);
              const etherValue = weiValue / Math.pow(10, 18);
              
              // Format to reasonable decimal places
              return etherValue.toFixed(6);
            } catch (error) {
              console.warn('Error formatting ether value in transformation:', value, error);
              return '0.00';
            }
          };

          // Use marketplace fields directly from contract (no IPFS parsing needed!)
          const formatTimestamp = (timestamp: bigint) => {
            try {
              return new Date(Number(timestamp) * 1000).toISOString().split('T')[0];
            } catch (error) {
              return new Date().toISOString().split('T')[0];
            }
          };

          const formatTime = (timestamp: bigint) => {
            try {
              return new Date(Number(timestamp) * 1000).toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: false 
              });
            } catch (error) {
              return "00:00";
            }
          };

          // Convert block numbers to approximate timestamps (assuming 2 second block time)
          const blockToTimestamp = (blockNumber: bigint) => {
            // This is an approximation - in production you'd want to get actual block timestamps
            const currentBlock = 50000000; // Approximate current block
            const blockDiff = Number(blockNumber) - currentBlock;
            const timeDiff = blockDiff * 2; // 2 seconds per block
            return Date.now() + (timeDiff * 1000);
          };

          return {
            id: Number(auction.id),
            host: auction.host,
            twitterId: auction.hostTwitterId || `user_${auction.id}`,
            startTime: blockToTimestamp(auction.startBlock),
            endTime: blockToTimestamp(auction.endBlock),
            duration: Number(auction.duration),
            reservePrice: formatEtherValue(auction.reservePrice),
            highestBid: auction.highestBid > BigInt(0) ? formatEtherValue(auction.highestBid) : "0",
            highestBidder: auction.highestBidder,
            meetingDuration: Number(auction.duration),
            metadataIPFS: auction.meetingMetadataIPFS || "",
            isActive: !auction.ended && auction.endBlock > BigInt(0),
            isEnded: auction.ended,
            nftTokenId: auction.nftTokenId > BigInt(0) ? Number(auction.nftTokenId) : undefined,
            // NEW: Use marketplace fields directly from contract (no IPFS parsing!)
            eventName: auction.eventName || `Event #${auction.id}`,
            sellerName: auction.sellerName || `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
            dateOfEvent: formatTimestamp(auction.eventDate),
            startTimeFormatted: formatTime(auction.eventStartTime),
            endTimeFormatted: formatTime(auction.eventEndTime),
            profilePicture: auction.profilePicture || "/assets/home-page/person.png"
          };
        });

      setAuctions(validAuctions);
      console.log(`✅ Successfully processed ${validAuctions.length} auctions for display.`);
      console.log('📊 Auction data for debugging:', validAuctions.map(auction => ({
        id: auction.id,
        isActive: auction.isActive,
        isEnded: auction.isEnded,
        reservePrice: auction.reservePrice,
        host: auction.host
      })));
    } catch (err) {
      console.error('❌ Error fetching auctions:', err);
      if (err instanceof ParaWalletError) {
        setError('Blockchain connection or Para wallet issue. Please ensure your wallet is configured and try again.');
      } else if (err instanceof Error) {
        setError(`Failed to load auctions: ${err.message}. Please try again.`);
      } else {
        setError('Failed to load auctions due to an unknown error.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Format auction data for TrendingCard
  const formatAuctionForCard = (auction: AuctionData) => {
    // Use parsed metadata if available, otherwise fallback to generated data
    const eventName = auction.eventName || `Event #${auction.id}`;
    const sellerName = auction.sellerName || `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`;
    const eventDate = auction.dateOfEvent || new Date().toLocaleDateString('en-US', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
    const eventTime = auction.startTimeFormatted && auction.endTimeFormatted 
      ? `${auction.startTimeFormatted} - ${auction.endTimeFormatted}`
      : `${new Date().toLocaleTimeString()} - ${new Date(Date.now() + 60 * 60 * 1000).toLocaleTimeString()}`;
    
    // Safely format ether values - handle both wei and already formatted values
    const formatEtherValue = (value: string | number | bigint) => {
      try {
        const valueStr = typeof value === 'bigint' ? value.toString() : String(value);
        
        // If it's already a formatted decimal string, return it
        if (valueStr.includes('.') && !valueStr.includes('e')) {
          return valueStr;
        }
        
        // Convert from wei to ether using parseFloat for better precision
        const weiValue = BigInt(valueStr);
        const etherValue = Number(weiValue) / Math.pow(10, 18);
        
        // Format to reasonable decimal places
        return etherValue.toFixed(3);
      } catch (error) {
        console.warn('Error formatting ether value:', value, error);
        return '0.000';
      }
    };
    
    return {
      profileImage: auction.profilePicture || "/assets/home-page/person.png", // Use profile picture from contract
      name: sellerName,
      username: auction.twitterId || `user_${auction.id}`,
      eventTitle: eventName,
      eventDate: eventDate,
      eventTime: eventTime,
      floorPrice: `${formatEtherValue(auction.reservePrice)} AVAX`,
      currentBid: auction.highestBid ? `${formatEtherValue(auction.highestBid)} AVAX` : "No bids yet"
    };
  };

  // Get active auctions (not ended and not expired)
  const activeAuctions = auctions.filter(auction => auction.isActive);
  
  // Get ended auctions
  const endedAuctions = auctions.filter(auction => auction.isEnded);
  
  // Get trending auctions (first 8 auctions, regardless of status)
  // Since all current auctions are ended, let's show them in trending section
  const trendingAuctions = auctions.slice(0, 8);
  
  // Get remaining auctions (after the first 8)
  const remainingAuctions = auctions.slice(8);
  
  // Debug logging
  console.log('🔍 Debug - Auctions state:', {
    totalAuctions: auctions.length,
    activeAuctions: activeAuctions.length,
    endedAuctions: endedAuctions.length,
    trendingAuctions: trendingAuctions.length,
    remainingAuctions: remainingAuctions.length
  });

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
                    Please connect your wallet to view auctions.
                  </p>
                )}
                <div className="flex gap-3 mt-4">
                  <button 
                    onClick={fetchAllAuctions}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                  >
                    Retry
                  </button>
                  {error.includes('corrupted data') && (
                    <Link 
                      href="/create-event"
                      className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                    >
                      Create New Auction
                    </Link>
                  )}
                </div>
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
                        name="No auctions available"
                        username="create_new"
                        eventTitle="Create your first auction"
                        eventDate={new Date().toLocaleDateString()}
                        eventTime="00:00 - 01:00"
                        floorPrice="0 AVAX"
                        currentBid="0 AVAX"
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="w-full my-8">
            <TextHeading title="More Auctions" className="text-h1" />

            <div className="mt-4">
              <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
                {remainingAuctions.length > 0 ? (
                  remainingAuctions.map((auction: AuctionData) => {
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
                        username="create_more"
                        eventTitle="Create more auctions to see them here"
                        eventDate={new Date().toLocaleDateString()}
                        eventTime="00:00 - 01:00"
                        floorPrice="0 AVAX"
                        currentBid="0 AVAX"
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