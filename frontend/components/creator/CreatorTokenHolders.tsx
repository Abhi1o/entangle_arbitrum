"use client"

import { useState, useEffect } from 'react';
import { Trophy, TrendingUp, Award } from 'lucide-react';

interface TokenHolder {
  address: string;
  balance: number;
  percentage: number;
  rank: number;
}

interface CreatorTokenHoldersProps {
  username: string;
}

export default function CreatorTokenHolders({ username }: CreatorTokenHoldersProps) {
  const [holders, setHolders] = useState<TokenHolder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Mock data - in production, fetch from your backend
    const mockHolders: TokenHolder[] = Array.from({ length: 10 }, (_, i) => ({
      address: `0x${Math.random().toString(16).substr(2, 40)}`,
      balance: Math.floor(Math.random() * 10000 + 1000),
      percentage: Math.random() * 15 + 1,
      rank: i + 1
    })).sort((a, b) => b.balance - a.balance);

    setHolders(mockHolders);
    setIsLoading(false);
  }, [username]);

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatBalance = (balance: number) => {
    if (balance >= 1000000) return `${(balance / 1000000).toFixed(2)}M`;
    if (balance >= 1000) return `${(balance / 1000).toFixed(2)}K`;
    return balance.toString();
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'from-yellow-400 to-orange-500';
    if (rank === 2) return 'from-gray-300 to-gray-400';
    if (rank === 3) return 'from-orange-400 to-orange-600';
    return 'from-white/10 to-white/5';
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-4 h-4 text-yellow-400" />;
    if (rank === 2) return <Award className="w-4 h-4 text-gray-300" />;
    if (rank === 3) return <Award className="w-4 h-4 text-orange-400" />;
    return null;
  };

  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
        <h2 className="text-xl font-bold text-white mb-6">Top Holders</h2>
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-[#FEDE9D] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Top Holders</h2>
          <p className="text-white/50 text-sm">Biggest {username.toUpperCase()} token holders</p>
        </div>
        <div className="w-10 h-10 bg-gradient-to-br from-[#FEDE9D]/20 to-[#E5C784]/20 rounded-xl flex items-center justify-center">
          <Trophy className="w-5 h-5 text-[#FEDE9D]" />
        </div>
      </div>

      {/* Holders List */}
      <div className="space-y-2">
        {holders.map((holder) => (
          <div
            key={holder.address}
            className="group bg-gradient-to-r from-white/[0.05] to-white/[0.02] hover:from-white/[0.08] hover:to-white/[0.04] rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all"
          >
            <div className="flex items-center gap-4">
              {/* Rank */}
              <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getRankColor(holder.rank)} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                {getRankIcon(holder.rank) || (
                  <span className="text-white font-bold text-sm">#{holder.rank}</span>
                )}
              </div>

              {/* Address */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-white font-semibold text-sm font-mono">
                    {formatAddress(holder.address)}
                  </span>
                  <button
                    onClick={() => navigator.clipboard.writeText(holder.address)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <span className="text-white/40 hover:text-white/60 text-xs">📋</span>
                  </button>
                </div>
                <div className="text-white/50 text-xs">
                  {holder.percentage.toFixed(2)}% of total supply
                </div>
              </div>

              {/* Balance */}
              <div className="text-right">
                <div className="text-white font-bold text-lg">
                  {formatBalance(holder.balance)}
                </div>
                <div className="text-white/40 text-xs uppercase">{username}</div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3">
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(holder.percentage, 100)}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* View All Link */}
      <button className="w-full mt-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-white/60 hover:text-white text-sm font-medium transition-all flex items-center justify-center gap-2">
        <span>View All Holders</span>
        <TrendingUp className="w-4 h-4" />
      </button>
    </div>
  );
}
