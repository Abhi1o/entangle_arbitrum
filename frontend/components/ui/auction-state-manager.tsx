"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import Container from "@/components/layout/container";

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
  eventName?: string;
  sellerName?: string;
  dateOfEvent?: string;
  startTimeFormatted?: string;
  endTimeFormatted?: string;
  profilePicture?: string;
  endTimeMs?: number;
  startTimeMs?: number;
}

// State management interface
interface AuctionState {
  loading: boolean;
  error: string | null;
  auctions: AuctionData[];
  particles: Array<{ id: number; x: number; y: number; delay: number }>;
}

// Props for the state manager
interface AuctionStateManagerProps {
  children: (state: AuctionState & {
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    setAuctions: (auctions: AuctionData[]) => void;
    fetchAllAuctions: () => Promise<void>;
    isNoAuctionsError: boolean;
  }) => React.ReactNode;
  fetchFunction?: (
    setLoading: (loading: boolean) => void,
    setError: (error: string | null) => void,
    setAuctions: (auctions: AuctionData[]) => void
  ) => Promise<void>;
}

// Futuristic Loading Component
const FuturisticLoader = ({ particles }: { particles: Array<{ id: number; x: number; y: number; delay: number }> }) => (
  <div className="w-full min-h-screen font-sans relative overflow-hidden">
    {/* Minimalistic gradient background */}
    <div className="absolute inset-0">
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

// No Auctions Error Component
const NoAuctionsError = ({ onRefresh }: { onRefresh: () => void }) => (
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
                  Create First Auction
                </Link>
              </motion.div>

              <motion.button
                onClick={onRefresh}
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

// Connection Error Component
const ConnectionError = ({ error, onRefresh }: { error: string; onRefresh: () => void }) => (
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
                onClick={onRefresh}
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

// Main Auction State Manager Component
export const AuctionStateManager: React.FC<AuctionStateManagerProps> = ({ children, fetchFunction }) => {
  const [state, setState] = useState<AuctionState>({
    loading: true,
    error: null,
    auctions: [],
    particles: []
  });

  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize particle system for futuristic background
  useEffect(() => {
    const generateParticles = () => {
      const newParticles = Array.from({ length: 50 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        delay: Math.random() * 5
      }));
      setState(prev => ({ ...prev, particles: newParticles }));
    };

    generateParticles();
    const interval = setInterval(generateParticles, 10000); // Regenerate particles every 10 seconds
    return () => clearInterval(interval);
  }, []);

  // Auto-fetch data on mount if fetchFunction is provided
  useEffect(() => {
    if (fetchFunction) {
      console.log('🚀 AuctionStateManager: Auto-fetching data on mount');
      fetchAllAuctions();
    }
  }, [fetchFunction]);

  const setLoading = (loading: boolean) => {
    console.log('🔄 AuctionStateManager: setLoading called with:', loading);
    setState(prev => ({ ...prev, loading }));
  };

  const setError = (error: string | null) => {
    console.log('🔄 AuctionStateManager: setError called with:', error);
    setState(prev => ({ ...prev, error }));
  };

  const setAuctions = (auctions: AuctionData[]) => {
    console.log('🔄 AuctionStateManager: setAuctions called with:', auctions.length, 'auctions');
    setState(prev => ({ ...prev, auctions }));
  };

  const fetchAllAuctions = async () => {
    console.log('🔄 AuctionStateManager: fetchAllAuctions called');
    if (fetchFunction) {
      console.log('✅ AuctionStateManager: fetchFunction exists, calling it...');
      await fetchFunction(setLoading, setError, setAuctions);
    } else {
      console.warn('⚠️ AuctionStateManager: No fetchFunction provided');
    }
  };

  const isNoAuctionsError = state.error?.includes('No active auctions found');

  // Debug current state
  console.log('🔍 AuctionStateManager: Current state:', {
    loading: state.loading,
    error: state.error,
    auctionsCount: state.auctions.length,
    isNoAuctionsError
  });

  // Render appropriate state
  if (state.loading) {
    console.log('🔄 AuctionStateManager: Rendering loading state');
    return <FuturisticLoader particles={state.particles} />;
  }

  if (state.error) {
    console.log('🔄 AuctionStateManager: Rendering error state:', state.error);
    if (isNoAuctionsError) {
      return <NoAuctionsError onRefresh={fetchAllAuctions} />;
    }
    return <ConnectionError error={state.error} onRefresh={fetchAllAuctions} />;
  }

  // Success state - render children with state
  console.log('✅ AuctionStateManager: Rendering success state with', state.auctions.length, 'auctions');
  return (
    <>
      {children({
        ...state,
        setLoading,
        setError,
        setAuctions,
        fetchAllAuctions,
        isNoAuctionsError: isNoAuctionsError || false
      })}
    </>
  );
};

export default AuctionStateManager;
