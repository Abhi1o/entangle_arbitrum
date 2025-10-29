"use client"
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { MeetingAuctionService, ParaWalletError } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import { ethers } from "ethers";
import type { Address } from "viem";
import { motion, AnimatePresence } from "framer-motion";

import Container from "@/components/layout/container";
import TextHeading from "@/components/shared/TextHeading";
import TrendingCard from "@/components/cards/trending-card";
import TrendingCreatorCoins from "@/components/marketplace/TrendingCreatorCoins";
import DemoPoolCreator from "@/components/marketplace/DemoPoolCreator";
import TradingDashboard from "@/components/marketplace/TradingDashboard";
import AuctionStateManager from "@/components/ui/auction-state-manager";
import NoActiveAuctions from "@/components/auction/NoActiveAuctions";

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

const MarketPlace = () => {
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [isDemoPoolCreatorOpen, setIsDemoPoolCreatorOpen] = useState(false);
  const [showAllAuctions, setShowAllAuctions] = useState(false);
  // Lazy-loaded ended auctions state (loaded on demand)
  const [endedAuctions, setEndedAuctions] = useState<AuctionData[]>([]);
  const [isEndedLoading, setIsEndedLoading] = useState(false);
  const [endedLoaded, setEndedLoaded] = useState(false);
  const { isLoggedIn } = useAuth();
  const account = useAccount();
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Memoize user address to prevent unnecessary re-renders
  const userAddress = useMemo(() => {
    return account?.embedded?.wallets?.[0]?.address;
  }, [account?.embedded?.wallets?.[0]?.address]);

  // Cache for preventing duplicate API calls
  const dataCacheRef = useRef<{
    lastLoadTime: number;
    cacheKey: string;
    data: AuctionData[];
  }>({
    lastLoadTime: 0,
    cacheKey: '',
    data: []
  });

  const fetchAllAuctions = useCallback(async (
    setLoading: (loading: boolean) => void,
    setError: (error: string | null) => void,
    setAuctions: (auctions: AuctionData[]) => void,
    forceRefresh = false
  ) => {
    console.log('🚀 Marketplace: fetchAllAuctions called (active only)');
    
    const cacheKey = `marketplace-auctions-${userAddress || 'anonymous'}`;
    const now = Date.now();
    const CACHE_DURATION = 30000; // 30 seconds cache
    
    // Check cache first
    if (!forceRefresh && 
        dataCacheRef.current.cacheKey === cacheKey && 
        now - dataCacheRef.current.lastLoadTime < CACHE_DURATION &&
        dataCacheRef.current.data.length > 0) {
      console.log('Using cached marketplace data');
      setAuctions(dataCacheRef.current.data);
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      console.log('🌐 Initializing MeetingAuctionService for market-place...');
      const service = MeetingAuctionService.getInstance('FUJI');
      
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
      
      console.log('🌐 Attempting to fetch ACTIVE auctions from the blockchain...');

      // Fetch only active auctions for initial load
      const activeOnly = await service.getActiveAuctionsSafe();
      console.log('📋 Active auctions fetched from blockchain:', activeOnly.length);

      if (activeOnly.length === 0) {
        setAuctions([]);
        return;
      }

      console.log(`✅ Successfully fetched ${activeOnly.length} active auctions from the blockchain.`);
      // Transform contract data to frontend format
      const validAuctions: AuctionData[] = await Promise.all(
        activeOnly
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
              
              // Estimate time remaining (assuming ~2 seconds per block on Avalanche)
              const secondsPerBlock = 2;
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
            highestBid: auction.highestBid > BigInt(0) ? formatEtherValue(auction.highestBid) : formatEtherValue(auction.reservePrice),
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

      console.log('🔄 Marketplace: Setting ACTIVE auctions data:', validAuctions.length, 'auctions');
      setAuctions(validAuctions);
      
      // Update cache
      dataCacheRef.current = {
        lastLoadTime: now,
        cacheKey,
        data: validAuctions
      };
      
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
  }, [userAddress]);

  // Format auction data for TrendingCard - memoized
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
    
    // Determine the displayed price (current bid if positive, otherwise floor price)
    const displayedPrice = (() => {
      // Check if there are actual bids (not just the reserve price)
      const hasActualBids = auction.highestBid && Number(auction.highestBid) > Number(auction.reservePrice);
      if (hasActualBids) {
        return `${formatEtherValue(auction.highestBid)} USDC`;
      } else {
        return `${formatEtherValue(auction.reservePrice)} USDC`;
      }
    })();

    return {
      profileImage: auction.profilePicture || "/assets/home-page/person.png",
      name: sellerName,
      username: auction.twitterId || `user_${auction.id}`,
      eventTitle: eventName,
      eventDate: eventDate,
      eventTime: eventTime,
      floorPrice: `${formatEtherValue(auction.reservePrice)} USDC`,
      currentBid: (() => {
        const hasActualBids = auction.highestBid && Number(auction.highestBid) > Number(auction.reservePrice);
        if (hasActualBids) {
          return `${formatEtherValue(auction.highestBid)} USDC`;
        } else {
          return "No bids yet";
        }
      })(),
      displayedPrice: displayedPrice, // Add this for consistent pricing display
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
  }, []);



  return (
    <AuctionStateManager fetchFunction={fetchAllAuctions}>
      {({ auctions, setLoading, setError, setAuctions, fetchAllAuctions: stateFetchAllAuctions }) => {
  // Active auctions are the ones loaded initially
  const activeAuctions = auctions;

  // Get trending auctions (first 8 active auctions)
  const trendingAuctions = showAllAuctions ? activeAuctions : activeAuctions.slice(0, 8);
  
  // Get remaining active auctions (after the first 8)
  const remainingActiveAuctions = activeAuctions.slice(8);
  
  // Debug logging
        console.log('🔍 Marketplace: Current auctions state:', {
    totalAuctions: auctions.length,
    activeAuctions: activeAuctions.length,
    endedAuctions: endedAuctions.length,
    trendingAuctions: trendingAuctions.length,
    remainingActiveAuctions: remainingActiveAuctions.length,
          auctionsData: auctions
        });

        if (trendingAuctions.length === 0) {
          console.log('⚠️ Marketplace: No trending auctions to display, showing placeholders');
  }

  return (
    <div className="w-full min-h-screen font-sans">
      <main>
        <Container>
          {/* Trading Dashboard Section */}
          <div className="w-full my-8 mb-14">
            <div className="flex items-center justify-between mb-6">
              {/* <h2 className="text-2xl font-bold text-white">Trading Dashboard</h2> */}
              
            </div>
            <TradingDashboard />
          </div>


          {/* Trending Creator Coins Section */}
          <div className="w-full my-8 mb-14">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Trending Creator Coins</h2>
            </div>
            <TrendingCreatorCoins />
          </div>

          {/* Active Auctions Section */}
          <div className="w-full my-8 mb-14">
            <div className="flex items-center justify-between mb-6">
              <TextHeading title="Active Auctions" className="text-h1" />
              {activeAuctions.length > 8 && (
                <button
                  onClick={() => setShowAllAuctions(!showAllAuctions)}
                  className="px-4 py-2 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black font-semibold rounded-xl hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all duration-300 text-sm"
                >
                  {showAllAuctions ? 'Show Less' : `View All (${activeAuctions.length})`}
                </button>
              )}
            </div>

            <div className="mt-6">
              {trendingAuctions.length > 0 ? (
                <div className="flex overflow-x-auto p-5 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-8 sm:gap-10 md:gap-12 lg:gap-14 xl:gap-16 scrollbar-hide">
                  {trendingAuctions.map((auction) => {
                    console.log('🔄 Marketplace: Rendering auction card:', auction.id);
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
              ) : (
                // Show proper empty state component
                <NoActiveAuctions onRefresh={stateFetchAllAuctions} />
              )}
            </div>
          </div>


          {/* Ended Auctions Section - Lazy Loaded */}
          <div className="w-full my-8">
            <div className="flex items-center justify-between mb-2">
              <TextHeading title="Ended Auctions" className="text-h1" />
              <button
                onClick={async () => {
                  try {
                    setIsEndedLoading(true);
                    if (endedLoaded) {
                      // Already loaded once, just toggle visibility
                      setEndedLoaded(true);
                      return;
                    }
                    console.log('🌐 Fetching ENDED auctions on demand...');
                    const service = MeetingAuctionService.getInstance('FUJI');
                    await service.initializeReadOnly();
                    const endedRaw = await service.getEndedAuctionsSafe();

                    const transform = async (auction: ContractAuction): Promise<AuctionData> => {
                      const formatEtherValue = (value: bigint) => {
                        try {
                          const weiValue = Number(value);
                          const etherValue = weiValue / Math.pow(10, 18);
                          return etherValue.toFixed(3);
                        } catch (error) {
                          return '0.000';
                        }
                      };
                      const formatTimestamp = (timestamp: bigint) => {
                        try {
                          return new Date(Number(timestamp) * 1000).toISOString().split('T')[0];
                        } catch (error) {
                          return new Date().toISOString().split('T')[0];
                        }
                      };
                      const formatTime = (timestamp: bigint) => {
                        try {
                          return new Date(Number(timestamp) * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
                        } catch (error) {
                          return '00:00';
                        }
                      };
                      const calculateTimeRemaining = async (endBlock: bigint) => {
                        try {
                          const currentBlock = await service.getCurrentBlockNumber();
                          const blocksRemaining = Number(endBlock) - Number(currentBlock);
                          const secondsPerBlock = 2;
                          const secondsRemaining = blocksRemaining * secondsPerBlock;
                          if (secondsRemaining <= 0) return Date.now();
                          return Date.now() + secondsRemaining * 1000;
                        } catch (error) {
                          const hoursToAdd = Math.floor(Math.random() * 168) + 24;
                          return Date.now() + hoursToAdd * 60 * 60 * 1000;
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
                        highestBid: auction.highestBid > BigInt(0) ? formatEtherValue(auction.highestBid) : formatEtherValue(auction.reservePrice),
                        highestBidder: auction.highestBidder,
                        meetingDuration: Number(auction.duration),
                        metadataIPFS: auction.meetingMetadataIPFS || '',
                        isActive: !auction.ended && auction.endBlock > BigInt(0),
                        isEnded: auction.ended,
                        nftTokenId: auction.nftTokenId > BigInt(0) ? Number(auction.nftTokenId) : undefined,
                        eventName: auction.eventName || `Event #${auction.id}`,
                        sellerName: auction.sellerName || `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
                        dateOfEvent: formatTimestamp(auction.eventDate),
                        startTimeFormatted: formatTime(auction.eventStartTime),
                        endTimeFormatted: formatTime(auction.eventEndTime),
                        profilePicture: auction.profilePicture || '/assets/home-page/person.png',
                        endTimeMs: await calculateTimeRemaining(auction.endBlock),
                        startTimeMs: await calculateTimeRemaining(auction.startBlock)
                      };
                    };

                    const transformed = await Promise.all(
                      endedRaw
                        .filter((auction: any): auction is ContractAuction => auction && auction.id && auction.host && auction.reservePrice !== undefined)
                        .map(transform)
                    );
                    setEndedAuctions(transformed);
                    setEndedLoaded(true);
                    console.log('✅ Ended auctions loaded:', transformed.length);
                  } catch (e) {
                    console.error('❌ Failed to load ended auctions:', e);
                  } finally {
                    setIsEndedLoading(false);
                  }
                }}
                className="px-4 py-2 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black font-semibold rounded-xl hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all duration-300 text-sm"
              >
                {isEndedLoading ? 'Loading...' : (endedLoaded ? 'Refresh Ended Auctions' : 'Load Ended Auctions')}
              </button>
            </div>

            {endedLoaded && (
              <div className="mt-6">
                <div className="flex overflow-x-auto p-5 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-8 sm:gap-10 md:gap-12 lg:gap-14 xl:gap-16 scrollbar-hide">
                  {endedAuctions.map((auction) => {
                    console.log('🔄 Marketplace: Rendering ended auction card:', auction.id);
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
              </div>
            )}
          </div>
        </Container>
      </main>
      
      {/* Demo Pool Creator Modal */}
      
    </div>
        );
      }}
    </AuctionStateManager>
  );
};

export default MarketPlace;