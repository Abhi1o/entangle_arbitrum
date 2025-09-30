"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import Container from "../layout/container";

interface NoActiveAuctionsProps {
  onRefresh?: () => void;
  isLoading?: boolean;
}

export const NoActiveAuctions: React.FC<NoActiveAuctionsProps> = ({
  onRefresh,
  isLoading = false
}) => {
  return (
    <div className="w-full  font-sans relative overflow-hidden">
    <main className="relative z-10">
      <Container>
        <div className="flex items-center justify-center py-12">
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
};

export default NoActiveAuctions;
