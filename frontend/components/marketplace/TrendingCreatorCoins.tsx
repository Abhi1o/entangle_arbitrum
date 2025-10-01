"use client"
import React from 'react';
import { ChevronRight } from 'lucide-react';

interface CreatorCoin {
  id: string;
  rank: number;
  name: string;
  avatar: string;
  price: string;
  change: number;
  changePercent: string;
  verified: boolean;
}

interface TrendingCreatorCoinsProps {
  className?: string;
}

const TrendingCreatorCoins: React.FC<TrendingCreatorCoinsProps> = ({ className = "" }) => {
  // Dummy data for trending creator coins - 6-7 cards with clean data
  const trendingCoins: CreatorCoin[] = [
    {
      id: "1",
      rank: 1,
      name: "Ansem",
      avatar: "/assets/creators/ansem.png",
      price: "$8.97",
      change: 0.34,
      changePercent: "+0.34%",
      verified: true
    },
    {
      id: "2", 
      rank: 2,
      name: "toly",
      avatar: "/assets/creators/toly.png",
      price: "$13.81",
      change: 17.29,
      changePercent: "+17.29%",
      verified: true
    },
    {
      id: "3",
      rank: 3,
      name: "Foodgod",
      avatar: "/assets/creators/foodgod.png", 
      price: "$0.26",
      change: -3.41,
      changePercent: "-3.41%",
      verified: true
    },
    {
      id: "4",
      rank: 4,
      name: "Vitalik",
      avatar: "/assets/creators/vitalik.png",
      price: "$156.42",
      change: 8.92,
      changePercent: "+8.92%",
      verified: true
    },
    {
      id: "5",
      rank: 5,
      name: "Elon",
      avatar: "/assets/creators/elon.png",
      price: "$0.89",
      change: -12.45,
      changePercent: "-12.45%",
      verified: true
    },
    {
      id: "6",
      rank: 6,
      name: "Naval",
      avatar: "/assets/creators/naval.png",
      price: "$2.34",
      change: 5.67,
      changePercent: "+5.67%",
      verified: true
    },
    {
      id: "7",
      rank: 7,
      name: "Saylor",
      avatar: "/assets/creators/saylor.png",
      price: "$45.12",
      change: -2.18,
      changePercent: "-2.18%",
      verified: true
    }
  ];

  return (
    <div className={`w-full ${className}`}>
      {/* Section Header - Exact match to Figma */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Trending creators</h2>
        <div className="flex items-center space-x-2">
          <span className="text-white text-sm">Show more</span>
          <button className="w-6 h-6  rounded-full flex items-center justify-center hover:bg-gray-600 transition-colors">
            <ChevronRight className="w-3 h-3 text-white" />
          </button>
        </div>
      </div>

      {/* Creator Coins Cards - Dark theme matching marketplace cards */}
      <div className="flex overflow-x-auto gap-10 p-5 ">
        {trendingCoins.map((coin) => {
          const isPositive = coin.change >= 0;
          const changeColor = isPositive ? 'text-green-400' : 'text-red-400';
          
          return (
            <div key={coin.id} className="flex-shrink-0">
              <div className="relative  border border-gray-800 bg-black rounded-3xl p-2 w-72 h-28 flex items-center hover:border-gray-700 transition-colors">
                {/* Rank Badge - Clean and minimal */}
                {/* <div className="absolute -top-2 -left-2 w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center border border-gray-300">
                  <span className="text-black font-bold text-xs">{coin.rank}</span>
                </div> */}

                {/* Avatar - Left side, clean design */}
                <div className="w-24 h-24 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center mr-4 overflow-hidden">
                  <img 
                    src="/assets/home-page/person.png" 
                    alt={coin.name}
                    className="w-full h-full object-cover rounded-2xl"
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
    </div>
  );
};

export default TrendingCreatorCoins;
