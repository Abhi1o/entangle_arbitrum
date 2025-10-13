"use client"
import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Activity, DollarSign, Users, BarChart3 } from 'lucide-react';
import { useCreatorTrading } from '@/hooks/use-creator-trading';
import { useTrendingCreators } from '@/hooks/use-trending-creators';
import BuySellSwapModal from './BuySellSwapModal';

interface TradingStats {
  totalVolume: number;
  totalTrades: number;
  activePools: number;
  priceChange: number;
}

interface CreatorCoin {
  id: string;
  name: string;
  symbol: string;
  price: string;
  change: number;
  changePercent: string;
  avatar: string;
  verified: boolean;
  tokenAddress?: string;
  hasPool?: boolean;
}

const TradingDashboard: React.FC = () => {
  const [selectedCreator, setSelectedCreator] = useState<CreatorCoin | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tradingStats, setTradingStats] = useState<TradingStats>({
    totalVolume: 0,
    totalTrades: 0,
    activePools: 0,
    priceChange: 0
  });

  const { isConnected, userAddress } = useCreatorTrading();
  const { trendingCreators, isLoading, error, refetch } = useTrendingCreators(10);

  // Calculate trading stats from trending creators
  useEffect(() => {
    if (trendingCreators.length > 0) {
      const stats: TradingStats = {
        totalVolume: trendingCreators.reduce((sum, creator) => {
          const price = parseFloat(creator.price.replace('$', '').replace(',', ''));
          return sum + price * 1000; // Mock volume calculation
        }, 0),
        totalTrades: trendingCreators.length * 15, // Mock trade count
        activePools: trendingCreators.filter(c => c.hasPool).length,
        priceChange: trendingCreators.reduce((sum, creator) => sum + creator.change, 0) / trendingCreators.length
      };
      setTradingStats(stats);
    }
  }, [trendingCreators]);

  const handleCreatorClick = (creator: CreatorCoin) => {
    setSelectedCreator(creator);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCreator(null);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('en-US').format(value);
  };

  return (
    <div className="w-full space-y-8">
      {/* Trading Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-[#FEDE9D] to-[#E5C784] rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-black" />
            </div>
            <div className="flex items-center space-x-1">
              {tradingStats.priceChange >= 0 ? (
                <TrendingUp className="w-4 h-4 text-green-400" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-400" />
              )}
              <span className={`text-sm font-medium ${tradingStats.priceChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {tradingStats.priceChange >= 0 ? '+' : ''}{tradingStats.priceChange.toFixed(1)}%
              </span>
            </div>
          </div>
          <h3 className="text-white/40 text-sm font-medium mb-1">Total Volume</h3>
          <p className="text-white text-2xl font-bold">{formatCurrency(tradingStats.totalVolume)}</p>
        </div>

        <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-blue-600/20 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-blue-400" />
            </div>
          </div>
          <h3 className="text-white/40 text-sm font-medium mb-1">Total Trades</h3>
          <p className="text-white text-2xl font-bold">{formatNumber(tradingStats.totalTrades)}</p>
        </div>

        <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500/20 to-purple-600/20 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-purple-400" />
            </div>
          </div>
          <h3 className="text-white/40 text-sm font-medium mb-1">Active Pools</h3>
          <p className="text-white text-2xl font-bold">{tradingStats.activePools}</p>
        </div>

        <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500/20 to-green-600/20 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-green-400" />
            </div>
          </div>
          <h3 className="text-white/40 text-sm font-medium mb-1">Market Cap</h3>
          <p className="text-white text-2xl font-bold">{formatCurrency(tradingStats.totalVolume * 0.8)}</p>
        </div>
      </div>

      {/* Top Performers */}
      <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-2xl p-6 border border-white/10 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Top Performers</h2>
          <button
            onClick={refetch}
            className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors text-sm"
          >
            Refresh
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            <span className="ml-2 text-white">Loading creators...</span>
          </div>
        ) : error ? (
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
        ) : trendingCreators.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8">
            <div className="w-16 h-16 bg-yellow-400/20 rounded-full flex items-center justify-center mb-4">
              <TrendingUp className="w-8 h-8 text-yellow-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No Creator Tokens Available</h3>
            <p className="text-gray-400 text-center mb-6 max-w-md">
              No creator tokens are currently available for trading. Create a demo pool to test the trading functionality.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {trendingCreators.slice(0, 5).map((creator, index) => (
              <div
                key={creator.id}
                onClick={() => handleCreatorClick(creator)}
                className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10 hover:border-white/20 transition-all duration-300 cursor-pointer group"
              >
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-3">
                    <span className="text-white/40 text-sm font-medium w-6">#{index + 1}</span>
                    <div className="w-10 h-10 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-center overflow-hidden">
                      <img 
                        src={creator.avatar} 
                        alt={creator.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/assets/home-page/person.png";
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="text-white font-semibold">{creator.name}</h3>
                      {creator.verified && (
                        <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <p className="text-white/40 text-sm">{creator.symbol}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-6">
                  <div className="text-right">
                    <p className="text-white font-semibold">{creator.price}</p>
                    <div className={`flex items-center space-x-1 ${creator.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {creator.change >= 0 ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      <span className="text-sm font-medium">{creator.changePercent}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {creator.hasPool ? (
                      <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-full border border-green-500/30">
                        Pool Active
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full border border-red-500/30">
                        No Pool
                      </span>
                    )}
                    <div className="w-2 h-2 bg-white/20 rounded-full group-hover:bg-white/40 transition-colors" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Trading Modal */}
      <BuySellSwapModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        creatorCoin={selectedCreator}
      />
    </div>
  );
};

export default TradingDashboard;

