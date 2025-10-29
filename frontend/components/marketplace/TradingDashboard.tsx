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
     

      {/* Trading Modal */}
      
    </div>
  );
};

export default TradingDashboard;

