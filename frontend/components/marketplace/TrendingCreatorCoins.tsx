"use client"
import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useTrendingCreators } from '../../hooks/use-trending-creators';
import BuySellSwapModal from './BuySellSwapModal';
import { RiVerifiedBadgeFill } from 'react-icons/ri';
import { motion } from 'framer-motion';

interface TrendingCreatorCoinsProps {
  className?: string;
}

const TrendingCreatorCoins: React.FC<TrendingCreatorCoinsProps> = ({ className = "" }) => {
  // Fetch trending creators from smart contract
  const { trendingCreators, isLoading, error, refetch } = useTrendingCreators(7);
  
  // Modal state
  const [selectedCreator, setSelectedCreator] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleCreatorClick = (creator: any) => {
    setSelectedCreator(creator);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCreator(null);
  };

  return (
    <div className={`w-full ${className}`}>
      {/* Section Header - Exact match to Figma */}
      {/* <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Trending creators</h2>
        <div className="flex items-center space-x-2">
          <span className="text-white text-sm">Show more</span>
          <button className="w-6 h-6  rounded-full flex items-center justify-center hover:bg-gray-600 transition-colors">
            <ChevronRight className="w-3 h-3 text-white" />
          </button>
        </div>
      </div> */}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          <span className="ml-2 text-white">Loading trending creators...</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex items-center justify-center p-8">
          <div className="text-red-400 text-center">
            <p>⚠️ {error}</p>
            <button 
              onClick={refetch}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && trendingCreators.length === 0 && (
        <div className="flex flex-col items-center justify-center p-12 bg-black/20 rounded-3xl border border-white/5">
          <div className="w-16 h-16 bg-yellow-400/20 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No Creator Tokens Available</h3>
          <p className="text-gray-400 text-center mb-6 max-w-md">
            No creator tokens are currently available for trading. Create a demo pool to test the trading functionality.
          </p>
          <div className="flex gap-3">
            <button 
              onClick={refetch}
              className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
            >
              Refresh
            </button>
            <button 
              onClick={() => {
                // This could open a modal to create a creator token
                console.log('Create creator token clicked');
              }}
              className="px-4 py-2 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black rounded-lg hover:from-[#FFE5A8] hover:to-[#EDD094] transition-all"
            >
              Create Your Token
            </button>
          </div>
        </div>
      )}

      {/* Creator Coins Cards - Clean & Modern */}
      {!isLoading && !error && trendingCreators.length > 0 && (
        <div className="flex overflow-x-auto gap-4 pb-2 scrollbar-hide">
          {trendingCreators.map((coin: any) => {
            const isPositive = coin.change >= 0;
            const changeColor = isPositive ? 'text-green-400' : 'text-red-400';

            return (
              <div key={coin.id} className="flex-shrink-0">
                <div
                  onClick={() => handleCreatorClick(coin)}
                  className="relative bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 rounded-2xl p-5 w-[308px] flex items-center hover:border-white/20 hover:from-white/[0.07] transition-all duration-300 cursor-pointer group"
                >
                  {/* Avatar - Left side with rounded border */}
                  <div className="w-16 h-16 rounded-[15px] bg-gradient-to-br from-white/10 to-white/5 border border-white/20 flex items-center justify-center mr-4 overflow-hidden flex-shrink-0">
                    <img
                      src={coin.avatar || "/assets/home-page/person.png"}
                      alt={coin.name}
                      className="w-full h-full object-cover rounded-[15px]"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/assets/home-page/person.png";
                      }}
                    />
                  </div>

                  {/* Details - Right side with proper spacing */}
                  <div className="flex-1 flex flex-col justify-center space-y-2">
                    {/* Creator Name with Verification */}
                    <div className="flex items-center space-x-2">
                      <span className="text-white font-semibold text-base tracking-tight">{coin.name}</span>
                      {coin.verified && (
                         <motion.div>
                         <RiVerifiedBadgeFill
                           color="#2BA4F3"
                           className="w-3 h-3 drop-shadow-lg"
                         />
                       </motion.div>
                      )}
                    </div>

                    {/* Price and Change - Clean & Compact */}
                    <div className="flex items-center space-x-3 justify-between">
                      <span className="text-white font-bold text-lg tracking-tight">{coin.price}</span>
                      <span className={`text-sm font-semibold ${changeColor}`}>
                        {coin.changePercent}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
            })}

          
        </div>
      )}

      {/* Buy/Sell Swap Modal */}
      <BuySellSwapModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        creatorCoin={selectedCreator}
      />
    </div>
  );
};

export default TrendingCreatorCoins;
