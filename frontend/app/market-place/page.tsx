"use client"
import { useState, useEffect, useRef } from "react";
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
  const [auctions, setAuctions] = useState<AuctionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([]);
  const { isLoggedIn } = useAuth();
  const account = useAccount();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchAllAuctions();
  }, [isLoggedIn]);

  // Initialize particle system for futuristic background
  useEffect(() => {
    const generateParticles = () => {
      const newParticles = Array.from({ length: 50 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        delay: Math.random() * 5
      }));
      setParticles(newParticles);
    };

    generateParticles();
    const interval = setInterval(generateParticles, 10000); // Regenerate particles every 10 seconds
    return () => clearInterval(interval);
  }, []);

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
      
      console.log('🌐 Attempting to fetch active auctions from the blockchain...');

      // First, let's check the auction counter
      const auctionCounter = await service.getAuctionCounter();
      console.log('📊 Auction counter from blockchain:', auctionCounter?.toString() || '0');

      // Get only active auctions (not ended and not expired)
      const activeAuctionIds = await service.getActiveAuctions(BigInt(50)); // Limit to 50 active auctions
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
      console.log(" all ac=uction ,", allAuctions);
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
      floorPrice: `${formatEtherValue(auction.reservePrice)} AVAX`,
      currentBid: auction.highestBid ? `${formatEtherValue(auction.highestBid)} AVAX` : "No bids yet",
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
  };

  // Since we're now only fetching active auctions, all auctions are active
  const activeAuctions = auctions; // All fetched auctions are active
  
  // Get trending auctions (first 8 active auctions)
  const trendingAuctions = auctions.slice(0, 8);
  
  // Get remaining auctions (after the first 8)
  const remainingAuctions = auctions.slice(8);
  
  // Debug logging
  console.log('🔍 Debug - Active Auctions state:', {
    totalActiveAuctions: auctions.length,
    trendingAuctions: trendingAuctions.length,
    remainingAuctions: remainingAuctions.length
  });

  // Futuristic Loading Component
  const FuturisticLoader = () => (
    <div className="w-full min-h-screen font-sans relative overflow-hidden">
      {/* Minimalistic gradient background */}
      <div className="absolute inset-0 ">
        {/* Subtle animated particles */}
        {particles.map((particle) => (
          <motion.div
            key={particle.id}
            className="absolute w-0.5 h-0.5 bg-white/20 rounded-full"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
            }}
            animate={{
              scale: [0, 1, 0],
              opacity: [0, 0.6, 0],
            }}
            transition={{
              duration: 4,
              delay: particle.delay,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        ))}
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px'
          }}></div>
        </div>
      </div>

      <main className="relative z-10">
        <Container>
          <div className="w-full my-8">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="text-center"
            >
              {/* Minimalistic loading animation */}
              <div className="flex flex-col items-center justify-center min-h-[60vh]">
                {/* Main loading orb */}
                <motion.div
                  className="relative mb-8"
                  animate={{ 
                    scale: [1, 1.05, 1],
                    opacity: [0.8, 1, 0.8]
                  }}
                  transition={{ 
                    duration: 2, 
                    repeat: Infinity, 
                    ease: "easeInOut" 
                  }}
                >
                  {/* Outer glow ring */}
                  <motion.div
                    className="absolute inset-0 w-24 h-24 border border-white/20 rounded-full"
                  animate={{ rotate: 360 }}
                    transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  />
                  
                  {/* Inner pulsing circle */}
                  <motion.div
                    className="w-20 h-20 bg-gradient-to-br from-white/10 to-white/5 rounded-full backdrop-blur-sm border border-white/30"
                    animate={{ 
                      scale: [1, 1.1, 1],
                      boxShadow: [
                        "0 0 20px rgba(255, 255, 255, 0.1)",
                        "0 0 40px rgba(255, 255, 255, 0.2)",
                        "0 0 20px rgba(255, 255, 255, 0.1)"
                      ]
                    }}
                    transition={{ 
                      duration: 2, 
                      repeat: Infinity, 
                      ease: "easeInOut" 
                    }}
                  />
                  
                  {/* Center dot */}
                  <motion.div
                    className="absolute top-1/2 left-1/2 w-2 h-2 bg-white rounded-full transform -translate-x-1/2 -translate-y-1/2"
                    animate={{ 
                      scale: [1, 1.5, 1],
                      opacity: [0.6, 1, 0.6]
                    }}
                    transition={{ 
                      duration: 1.5, 
                      repeat: Infinity, 
                      ease: "easeInOut" 
                    }}
                  />
                </motion.div>

                {/* Loading text with typewriter effect */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5, duration: 0.8 }}
                >
                  <h2 className="text-2xl md:text-3xl font-light text-white/90 mb-2">
                    Syncing with blockchain
                  </h2>
                  <motion.p
                    className="text-white/60 text-sm md:text-base font-light"
                    animate={{ opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    Loading active auctions...
                  </motion.p>
                </motion.div>

                {/* Progress indicator */}
                <motion.div
                  className="mt-8 w-64 h-0.5 bg-white/10 rounded-full overflow-hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1, duration: 0.5 }}
                >
                  <motion.div
                    className="h-full bg-gradient-to-r from-white/20 to-white/60 rounded-full"
                    animate={{ x: ["-100%", "100%"] }}
                    transition={{ 
                      duration: 2, 
                      repeat: Infinity, 
                      ease: "easeInOut" 
                    }}
                  />
                </motion.div>
              </div>
            </motion.div>
            
            {/* Minimalistic skeleton cards */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.8 }}
              className="mt-16"
            >
              <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 scrollbar-hide">
                {[...Array(8)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="flex-shrink-0 w-[360px] sm:w-full"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 1 + i * 0.1 }}
                  >
                    <div className="relative group">
                      <div className="py-8 md:py-12 px-6 md:px-8 border border-white/10 bg-gradient-to-br from-white/5 to-white/2 backdrop-blur-xl rounded-2xl md:rounded-3xl overflow-hidden">
                        {/* Subtle shimmer effect */}
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent transform -skew-x-12"
                          animate={{ x: ["-100%", "100%"] }}
                          transition={{ 
                            duration: 2, 
                            repeat: Infinity, 
                            ease: "easeInOut",
                            delay: i * 0.2
                          }}
                        />
                        
                        <div className="relative z-10 space-y-4">
                          {/* Profile section */}
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-white/10 rounded-full animate-pulse"></div>
                            <div className="space-y-2 flex-1">
                              <div className="h-3 bg-white/10 rounded w-2/3 animate-pulse"></div>
                              <div className="h-2 bg-white/5 rounded w-1/2 animate-pulse"></div>
                            </div>
                          </div>
                          
                          {/* Event details */}
                          <div className="space-y-3">
                            <div className="h-4 bg-white/10 rounded w-3/4 animate-pulse"></div>
                            <div className="h-3 bg-white/5 rounded w-1/2 animate-pulse"></div>
                            <div className="h-3 bg-white/5 rounded w-2/3 animate-pulse"></div>
                          </div>
                          
                          {/* Price section */}
                          <div className="flex justify-between items-center pt-4 border-t border-white/10">
                            <div className="space-y-2">
                              <div className="h-3 bg-white/10 rounded w-16 animate-pulse"></div>
                              <div className="h-2 bg-white/5 rounded w-12 animate-pulse"></div>
                            </div>
                            <div className="h-8 bg-white/10 rounded-lg w-20 animate-pulse"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </Container>
      </main>
    </div>
  );

  // Show loading state
  if (loading) {
    return <FuturisticLoader />;
  }

  // Check if it's a "no auctions" error
  const isNoAuctionsError = error?.includes('No active auctions found');

  // Futuristic Error Component
  const FuturisticError = () => {
    if (isNoAuctionsError) {
      return <NoAuctionsError />;
    }
    
    return <ConnectionError />;
  };

  // No Auctions Error Component - Smooth, cool, minimalistic, futuristic
  const NoAuctionsError = () => (
    <div className="w-full min-h-screen font-sans relative overflow-hidden">
      

      <main className="relative z-10">
        <Container>
          <div className="flex items-center justify-center min-h-screen py-12">
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="text-center max-w-2xl mx-auto"
            >
              {/* Main empty state icon */}
              <motion.div
                className="relative mb-20"
                animate={{ 
                  scale: [1, 1.02, 1],
                  opacity: [0.9, 1, 0.9]
                }}
                transition={{ 
                  duration: 3, 
                  repeat: Infinity, 
                  ease: "easeInOut" 
                }}
              >
                {/* Outer glow rings */}
                <motion.div
                  className="absolute inset-0 w-32 h-32 border border-white/10 rounded-full mx-auto"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                />
                <motion.div
                  className="absolute inset-0 w-24 h-24 border border-white/20 rounded-full mx-auto"
                  animate={{ rotate: -360 }}
                  transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                />
                
                {/* Central empty state icon */}
                <motion.div
                  className="w-20 h-20 bg-gradient-to-br from-white/5 to-white/2 rounded-full backdrop-blur-sm border border-white/20 mx-auto flex items-center justify-center"
                  animate={{ 
                    boxShadow: [
                      "0 0 20px rgba(255, 255, 255, 0.05)",
                      "0 0 40px rgba(255, 255, 255, 0.1)",
                      "0 0 20px rgba(255, 255, 255, 0.05)"
                    ]
                  }}
                  transition={{ 
                    duration: 4, 
                    repeat: Infinity, 
                    ease: "easeInOut" 
                  }}
                >
                  <motion.div
                    animate={{ 
                      scale: [1, 1.1, 1],
                      opacity: [0.6, 1, 0.6]
                    }}
                    transition={{ 
                      duration: 2, 
                      repeat: Infinity, 
                      ease: "easeInOut" 
                    }}
                  >
                    <svg className="w-8 h-8 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                  </motion.div>
                </motion.div>
              </motion.div>

              {/* Main content */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.8 }}
              >
                <h1 className="text-3xl md:text-4xl font-light text-white/90 m-4">
                  No Active Auctions
                </h1>
                <motion.p
                  className="text-white/60 text-lg md:text-xl font-light mb-8 max-w-lg mx-auto leading-relaxed"
                  animate={{ opacity: [0.6, 1, 0.6] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                >
                  The marketplace is empty. Be the first to create an auction and start the bidding!
                </motion.p>
              </motion.div>

              {/* Action buttons */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.8 }}
                className="flex flex-col sm:flex-row gap-4 justify-center items-center"
              >
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link 
                    href="/create-event"
                    className="group relative px-8 py-4 bg-gradient-to-r from-white/10 to-white/5 backdrop-blur-xl border border-white/20 rounded-2xl text-white font-medium hover:from-white/20 hover:to-white/10 transition-all duration-300 overflow-hidden"
                  >
                    {/* Shimmer effect */}
                   
                    
                      Create First Auction
                    
                  </Link>
                </motion.div>

                <motion.button
                  onClick={fetchAllAuctions}
                  className="group px-6 py-4 text-white/60 hover:text-white/90 font-medium transition-all duration-300 flex items-center gap-2"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </motion.div>
                  Refresh
                </motion.button>
              </motion.div>

              {/* Subtle hint */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1, duration: 0.8 }}
                className="mt-12 text-center"
              >
                <p className="text-white/30 text-sm font-light">
                  Connect your wallet to create and manage auctions
                </p>
              </motion.div>
            </motion.div>
          </div>
        </Container>
      </main>
    </div>
  );

  // Connection Error Component (for other errors)
  const ConnectionError = () => (
    <div className="w-full min-h-screen font-sans relative overflow-hidden">
      {/* Animated error background */}
      <div className="absolute inset-0 bg-gradient-to-br from-red-900/20 via-black to-red-900/20">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-red-500/5 to-transparent transform -skew-x-12 animate-pulse"></div>
      </div>

      <main className="relative z-10">
        <Container>
          <div className="text-center py-12">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              className="max-w-md mx-auto bg-gradient-to-br from-black/90 via-gray-900/80 to-black/90 backdrop-blur-xl border border-red-500/30 rounded-2xl p-8 shadow-2xl"
            >
              {/* Error icon with animation */}
              <motion.div
                className="w-16 h-16 mx-auto mb-6"
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <div className="w-full h-full bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
              </motion.div>

              <h2 className="text-2xl font-bold text-white mb-4">Connection Error</h2>
              <p className="text-red-400/80 mb-6">{error}</p>
              
              {error?.includes('Login') && (
                <p className="text-yellow-400/70 text-sm mb-6">
                  Please connect your wallet to view auctions.
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <motion.button
                  onClick={fetchAllAuctions}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold hover:from-blue-500 hover:to-blue-600 transition-all duration-300 shadow-lg hover:shadow-blue-500/25"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  🔄 Retry Connection
                </motion.button>
                
                {error?.includes('corrupted data') && (
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Link 
                      href="/create-event"
                      className="block px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl font-bold hover:from-green-500 hover:to-green-600 transition-all duration-300 shadow-lg hover:shadow-green-500/25"
                    >
                      ✨ Create New Auction
                    </Link>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </div>
        </Container>
      </main>
    </div>
  );

  // Show error state
  if (error) {
    return <FuturisticError />;
  }

  return (
    <div className="w-full min-h-screen font-sans">
      <main>
        <Container>
          <div className="w-full my-8">
            <TextHeading title="Active Auctions" className="text-h1" />

            <div className="mt-6">
              <div className="flex overflow-x-auto p-5 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-8 sm:gap-10 md:gap-12 lg:gap-14 xl:gap-16 scrollbar-hide">
                {trendingAuctions.length > 0 ? (
                  trendingAuctions.map((auction) => {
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
                  })
                ) : (
                  // Show placeholder when no active auctions
                  [...Array(8)].map((_, i) => (
                    <div className="flex-shrink-0 w-[240px] sm:w-full" key={i}>
                      <TrendingCard
                        profileImage="/assets/home-page/person.png"
                        name="No active auctions"
                        username="create_new"
                        eventTitle="Create your first auction"
                        eventDate={new Date().toLocaleDateString()}
                        eventTime="00:00 - 01:00"
                        floorPrice="0 AVAX"
                        currentBid="0 AVAX"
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
            </div>
          </div>

        

          
        </Container>
      </main>
    </div>
  );
};

export default MarketPlace;