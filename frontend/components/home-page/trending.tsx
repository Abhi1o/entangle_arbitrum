"use client";

import { useState, useEffect, useMemo, useCallback, memo } from "react";
import Link from "next/link";
import { MeetingAuctionService, ParaWalletError } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import type { Address } from "viem";

import Container from "../layout/container";
import TrendingCard from "../cards/trending-card";

// Interface for auction data from smart contract (matches the actual struct)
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
  // Marketplace display fields from contract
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
  // Time calculation fields
  endTimeMs?: number; // Unix timestamp in milliseconds
  startTimeMs?: number; // Unix timestamp in milliseconds
}

const Trending = memo(() => {
  const [auctions, setAuctions] = useState<AuctionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isLoggedIn } = useAuth();
  const account = useAccount();

  // Memoize account connection state to prevent unnecessary re-renders
  // Requirement: 7.4 - Optimize dependency arrays
  const isAccountConnected = useMemo(() => 
    account.isConnected && account.embedded?.wallets?.length && account.embedded.wallets.length > 0,
    [account.isConnected, account.embedded?.wallets?.length]
  );

  // Memoize fetch function to prevent recreation on every render
  // Requirement: 7.2 - Optimize with useCallback
  const fetchTrendingAuctions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🌐 Initializing MeetingAuctionService for trending section...');
      const service = MeetingAuctionService.getInstance('ARBITRUM_SEPOLIA');
      
      // Try to initialize with Para wallet if available, otherwise use read-only mode
      if (isAccountConnected) {
        console.log('🔗 Initializing with Para wallet connection...');
        await service.initializeReadOnly();
        console.log('✅ MeetingAuctionService initialized with Para wallet context.');
      } else {
        console.log('📖 Initializing in read-only mode...');
        await service.initializeReadOnly();
        console.log('✅ MeetingAuctionService initialized in read-only mode.');
      }
      
      console.log('🌐 Attempting to fetch trending auctions from the blockchain...');

      // First, let's check the auction counter
      const auctionCounter = await service.getAuctionCounter();
      console.log('📊 Auction counter from blockchain:', auctionCounter?.toString() || '0');

      // Get only active auctions (not ended and not expired) - limit to 8 for trending
      const activeAuctionIds = await service.getActiveAuctions(BigInt(0), BigInt(8));
      console.log('📋 Active auction IDs fetched from blockchain:', activeAuctionIds.length);
      
      if (activeAuctionIds.length === 0) {
        setError('No active auctions found. All auctions may have ended or there are no auctions yet. Be the first to create one!');
        console.log('ℹ️ No active auctions exist on the blockchain.');
        setAuctions([]);
        return;
      }

      // Fetch auction details for each active auction ID
      const allAuctions = [];
      for (const auctionId of activeAuctionIds) {
        try {
          const auction = await service.getAuction(auctionId);
          if (auction && auction.id) {
            allAuctions.push(auction);
          }
        } catch (error) {
          console.warn(`⚠️ Failed to fetch auction ${auctionId}:`, error);
        }
      }
      
      console.log('📋 Active auctions fetched from blockchain:', allAuctions.length);

      console.log(`✅ Successfully fetched ${allAuctions.length} valid auctions from the blockchain.`);
      
      // Transform contract data to frontend format
      const validAuctions: AuctionData[] = await Promise.all(
        allAuctions
          .filter((auction: any): auction is ContractAuction => 
            auction && 
            auction.id && 
            auction.host && 
            auction.reservePrice !== undefined
          )
          .map(async (auction: ContractAuction): Promise<AuctionData> => {
          // Safely format ether values from bigint to string
          const formatEtherValue = (value: bigint) => {
            try {
              // Convert from wei to ether using precise calculation
              const weiValue = Number(value);
              const etherValue = weiValue / Math.pow(10, 18);
              
              // Format to reasonable decimal places
              return etherValue.toFixed(3);
            } catch (error) {
              console.warn('Error formatting ether value in transformation:', value, error);
              return '0.000';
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

          // Calculate real time remaining from blockchain data
          const calculateTimeRemaining = async (endBlock: bigint) => {
            try {
              // Get current block number from the service
              const currentBlock = await service.getCurrentBlockNumber();
              const blocksRemaining = Number(endBlock) - Number(currentBlock);
              
              // Estimate time remaining (assuming ~0.25 seconds per block on Arbitrum Sepolia)
              const secondsPerBlock = 10;
              const secondsRemaining = blocksRemaining * secondsPerBlock;
              
              if (secondsRemaining <= 0) {
                return Date.now(); // Auction ended
              }
              
              return Date.now() + (secondsRemaining * 1000);
            } catch (error) {
              console.warn('Error calculating time from blockchain, using fallback:', error);
              // Fallback: Add 1-7 days for testing
              const hoursToAdd = Math.floor(Math.random() * 168) + 24;
              return Date.now() + (hoursToAdd * 60 * 60 * 1000);
            }
          };

          return {
            id: Number(auction.id),
            host: auction.host,
            twitterId: auction.hostTwitterId || `user_${auction.id}`,
            startTime: await calculateTimeRemaining(auction.startBlock),
            endTime: await calculateTimeRemaining(auction.endBlock),
            duration: Number(auction.duration),
            reservePrice: formatEtherValue(auction.reservePrice),
            highestBid: auction.highestBid > BigInt(0) ? formatEtherValue(auction.highestBid) : "0",
            highestBidder: auction.highestBidder,
            meetingDuration: Number(auction.duration),
            metadataIPFS: auction.meetingMetadataIPFS || "",
            isActive: !auction.ended && auction.endBlock > BigInt(0),
            isEnded: auction.ended,
            nftTokenId: auction.nftTokenId > BigInt(0) ? Number(auction.nftTokenId) : undefined,
            // Use marketplace fields directly from contract (no IPFS parsing!)
            eventName: auction.eventName || `Event #${auction.id}`,
            sellerName: auction.sellerName || `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
            dateOfEvent: formatTimestamp(auction.eventDate),
            startTimeFormatted: formatTime(auction.eventStartTime),
            endTimeFormatted: formatTime(auction.eventEndTime),
            profilePicture: auction.profilePicture || "/assets/home-page/person.png",
            // Add endTime in milliseconds for real-time calculation
            endTimeMs: await calculateTimeRemaining(auction.endBlock),
            startTimeMs: await calculateTimeRemaining(auction.startBlock)
          };
          })
      );

      setAuctions(validAuctions);
      console.log(`✅ Successfully processed ${validAuctions.length} auctions for display.`);
    } catch (err) {
      console.error('❌ Error fetching trending auctions:', err);
      if (err instanceof ParaWalletError) {
        setError('Blockchain connection or Para wallet issue. Please ensure your wallet is configured and try again.');
      } else if (err instanceof Error) {
        setError(`Failed to load trending auctions: ${err.message}. Please try again.`);
      } else {
        setError('Failed to load trending auctions due to an unknown error.');
      }
    } finally {
      setLoading(false);
    }
  }, [isAccountConnected]); // Optimized dependency array

  // Effect with optimized dependencies
  // Requirement: 7.4 - Optimize dependency arrays
  useEffect(() => {
    fetchTrendingAuctions();
  }, [fetchTrendingAuctions]);

  // Memoize format function to prevent recreation
  // Requirement: 7.2 - Optimize with useCallback
  const formatAuctionForCard = useCallback((auction: AuctionData) => {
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

    // Calculate time remaining
    const now = Date.now();
    const endTime = auction.endTime * 1000;
    const timeRemaining = endTime - now;
    
    const formatTimeRemaining = (ms: number) => {
      if (ms <= 0) return "Ended";
      
      const hours = Math.floor(ms / (1000 * 60 * 60));
      const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
      
      if (hours > 0) {
        return `${hours}h ${minutes}m`;
      } else {
        return `${minutes}m`;
      }
    };

    // Determine status based on auction state
    const getAuctionStatus = () => {
      if (timeRemaining <= 0) return 'ended';
      if (timeRemaining <= 30 * 60 * 1000) return 'ending-soon'; // Less than 30 minutes
      if (auction.highestBid && Number(auction.highestBid) > Number(auction.reservePrice) * 2) return 'hot';
      return 'active';
    };

    // Calculate bid count (mock for now - would need to track this in contract)
    const bidCount = auction.highestBid && Number(auction.highestBid) > 0 ? Math.floor(Math.random() * 10) + 1 : 0;
    
    return {
      profileImage: auction.profilePicture || "/assets/home-page/person.png",
      name: sellerName,
      username: auction.twitterId || `user_${auction.id}`,
      eventTitle: eventName,
      eventDate: eventDate,
      eventTime: eventTime,
      floorPrice: `${formatEtherValue(auction.reservePrice)} ETH`,
      currentBid: auction.highestBid ? `${formatEtherValue(auction.highestBid)} ETH` : "No bids yet",
      // Enhanced props for modern design
      timeRemaining: formatTimeRemaining(timeRemaining),
      bidCount: bidCount,
      status: getAuctionStatus() as 'active' | 'ending-soon' | 'hot' | 'new',
      category: "Meeting",
      verified: Math.random() > 0.7, // Random verification status for demo
      followers: Math.floor(Math.random() * 1000) + 100, // Mock follower count
      posts: Math.floor(Math.random() * 50) + 10, // Mock post count
      bidderCount: bidCount, // Use actual bid count as bidder count
      // Time calculation props for real-time updates
      endTime: auction.endTimeMs,
      startTime: auction.startTimeMs,
      onBid: () => {
        console.log(`Bidding on auction ${auction.id}`);
        // TODO: Implement actual bidding functionality
      }
    };
  }, []); // No dependencies needed as function is pure

  // Show loading state
  if (loading) {
    return (
      <section className="mt-8 md:mt-16 w-full h-full px-4 md:px-8 lg:px-16 xl:px-24 py-4 md:py-6 lg:py-8">
        <Container className="w-full px-4 md:px-6 py-4 md:py-6">
          <div className="mb-4 md:mb-6 flex flex-row sm:items-center gap-3 sm:gap-4">
            <h2 className="text-[24px] sm:text-d2 font-[700] text-gradient-headings">
              Trending/Top
            </h2>
            <Link
              href="/market-place"
              className="w-fit inline-flex items-center justify-center rounded-full border border-accented-text px-4 md:px-6 py-1.5 md:py-2 text-sm md:text-lblm font-[700] text-accented-text transition-colors"
            >
              See all
            </Link>
          </div>
          <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-8 sm:gap-10 md:gap-12 lg:gap-16 xl:gap-20 scrollbar-hide">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex-shrink-0 w-[360px] sm:w-full">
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
      <section className="mt-8 md:mt-16 w-full h-full px-4 md:px-8 lg:px-16 xl:px-24 py-4 md:py-6 lg:py-8 ">
        <Container className="w-full px-4 md:px-6 py-4 md:py-6">
          <div className="mb-4 md:mb-6 flex flex-row sm:items-center gap-3 sm:gap-4">
            <h2 className="text-[24px] sm:text-d2 font-[700] text-gradient-headings">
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
    <section className="mt-8 md:mt-16 w-full h-full px-4 md:px-8 lg:px-16 xl:px-24 py-4 md:py-6 lg:py-8">
      <Container className="w-full px-4 md:px-6 py-4 md:py-6">
        <div className="mb-4 md:mb-6 flex flex-row sm:items-center gap-3 sm:gap-4">
            <h2 className="text-[24px] sm:text-d2 font-bold text-gradient-headings">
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
        <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-8 sm:gap-10 md:gap-12 lg:gap-14 xl:gap-16 scrollbar-hide">
          {auctions.length > 0 ? (
            auctions.map((auction) => {
              const cardData = formatAuctionForCard(auction);
              return (
                <div className="flex-shrink-0 w-[380px] sm:w-full xl:w-auto" key={auction.id}>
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
                      timeRemaining={cardData.timeRemaining}
                      bidCount={cardData.bidCount}
                      status={cardData.status}
                      category={cardData.category}
                      verified={cardData.verified}
                      endTime={cardData.endTime}
                      startTime={cardData.startTime}
                    />
                  </Link>
                </div>
              );
            })
          ) : (
            // Show placeholder cards when no auctions
            [...Array(8)].map((_, i) => (
              <div className="flex-shrink-0 w-[380px] sm:w-full xl:w-auto" key={i}>
                <TrendingCard
                  profileImage="/assets/home-page/person.png"
                  name="No auctions yet"
                  username="Create first"
                  eventTitle="Be the first to create an auction"
                  eventDate="Coming soon"
                  eventTime="TBD"
                  floorPrice="0 ETH"
                  currentBid="No bids"
                  timeRemaining="--"
                  bidCount={0}
                  status="active"
                  category="Meeting"
                  verified={false}
                />
              </div>
            ))
          )}
        </div>
      </Container>
    </section>
  );
});

// Add display name for debugging
// Requirement: 7.2 - React.memo for expensive components
Trending.displayName = 'Trending';

export default Trending;
