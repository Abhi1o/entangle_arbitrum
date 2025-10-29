"use client"
import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useTrendingCreators } from '../../hooks/use-trending-creators';
import BuySellSwapModal from './BuySellSwapModal';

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

      {/* Creator Coins Cards - Dark theme matching marketplace cards */}
      {!isLoading && !error && trendingCreators.length > 0 && (
        <div className="flex overflow-x-auto gap-10 p-5 ">
          {trendingCreators.map((coin: any) => {
            const isPositive = coin.change >= 0;
            const changeColor = isPositive ? 'text-green-400' : 'text-red-400';
            
            return (
              <div key={coin.id} className="flex-shrink-0">
                <div 
                  onClick={() => handleCreatorClick(coin)}
                  className="relative border border-gray-800 bg-black rounded-3xl p-2 w-72 h-28 flex items-center hover:border-gray-700 transition-colors cursor-pointer"
                >
                  {/* Rank Badge - Clean and minimal */}
                  {/* <div className="absolute -top-2 -left-2 w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center border border-gray-300">
                    <span className="text-black font-bold text-xs">{coin.rank}</span>
                  </div> */}

                  {/* Avatar - Left side, clean design */}
                  <div className="w-24 h-24 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center mr-4 overflow-hidden">
                    <img 
                      src={coin.avatar || "/assets/home-page/person.png"} 
                      alt={coin.name}
                      className="w-full h-full object-cover rounded-2xl"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/assets/home-page/person.png";
                      }}
                    />
                  </div>

                  {/* Details - Right side, clean layout */}
                  <div className="flex-1 justify-between flex flex-col space-y-9">
                    {/* Creator Name with Verification */}
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-white font-medium text-xl">{coin.name}</span>
                      {coin.verified && (
                        <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Price and Change - Clean layout */}
                    <div className="flex items-center space-x-6">
                      <span className="text-white font-semibold text-base">{coin.price}</span>
                      <span className={`text-base font-medium ${changeColor}`}>
                        {coin.changePercent}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
            })}
          
          {/* Navigation Arrow - Clean design */}
          <div className="flex-shrink-0 flex items-center">
            <button className="w-10 h-10 bg-gray-900 border border-gray-800 rounded-full flex items-center justify-center hover:bg-gray-800 transition-colors">
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>
          </div>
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
