"use client"

import { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, Clock, ExternalLink } from 'lucide-react';

interface Transaction {
  id: string;
  type: 'buy' | 'sell';
  address: string;
  amount: number;
  price: number;
  timestamp: number;
  txHash: string;
}

interface CreatorRecentActivityProps {
  username: string;
}

export default function CreatorRecentActivity({ username }: CreatorRecentActivityProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'buy' | 'sell'>('all');

  useEffect(() => {
    // Mock data - in production, fetch from your backend or blockchain
    const mockTransactions: Transaction[] = Array.from({ length: 15 }, (_, i) => ({
      id: `tx-${i}`,
      type: Math.random() > 0.5 ? 'buy' : 'sell',
      address: `0x${Math.random().toString(16).substr(2, 40)}`,
      amount: Math.random() * 1000 + 10,
      price: 0.05 + Math.random() * 0.1,
      timestamp: Date.now() - Math.random() * 3600000,
      txHash: `0x${Math.random().toString(16).substr(2, 64)}`
    })).sort((a, b) => b.timestamp - a.timestamp);

    setTransactions(mockTransactions);
    setIsLoading(false);
  }, [username]);

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatAmount = (amount: number) => {
    if (amount >= 1000) return `${(amount / 1000).toFixed(2)}K`;
    return amount.toFixed(2);
  };

  const formatTime = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const filteredTransactions = transactions.filter(tx =>
    filter === 'all' ? true : tx.type === filter
  );

  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
        <h2 className="text-xl font-bold text-white mb-6">Recent Activity</h2>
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
          <h2 className="text-xl font-bold text-white mb-1">Recent Activity</h2>
          <p className="text-white/50 text-sm">Latest {username.toUpperCase()} transactions</p>
        </div>
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-xl flex items-center justify-center">
          <Clock className="w-5 h-5 text-blue-400" />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4">
        {(['all', 'buy', 'sell'] as const).map((filterType) => (
          <button
            key={filterType}
            onClick={() => setFilter(filterType)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all capitalize ${
              filter === filterType
                ? 'bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black shadow-lg'
                : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
            }`}
          >
            {filterType}
          </button>
        ))}
      </div>

      {/* Transaction List */}
      <div className="space-y-2 max-h-[500px] overflow-y-auto custom-scrollbar">
        {filteredTransactions.map((tx) => (
          <div
            key={tx.id}
            className="group bg-gradient-to-r from-white/[0.05] to-white/[0.02] hover:from-white/[0.08] hover:to-white/[0.04] rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all"
          >
            <div className="flex items-center gap-3">
              {/* Type Icon */}
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                tx.type === 'buy'
                  ? 'bg-green-500/20 border border-green-500/30'
                  : 'bg-red-500/20 border border-red-500/30'
              }`}>
                {tx.type === 'buy' ? (
                  <ArrowUpRight className="w-5 h-5 text-green-400" />
                ) : (
                  <ArrowDownRight className="w-5 h-5 text-red-400" />
                )}
              </div>

              {/* Transaction Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`font-semibold text-sm capitalize ${
                    tx.type === 'buy' ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {tx.type}
                  </span>
                  <span className="text-white font-mono text-sm">
                    {formatAmount(tx.amount)} {username.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-white/50">
                  <span className="font-mono">{formatAddress(tx.address)}</span>
                  <span>•</span>
                  <span>{formatTime(tx.timestamp)}</span>
                </div>
              </div>

              {/* Price & Action */}
              <div className="text-right">
                <div className="text-white font-semibold text-sm mb-1">
                  ${tx.price.toFixed(4)}
                </div>
                <a
                  href={`https://snowtrace.io/tx/${tx.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-white/40 hover:text-[#FEDE9D] text-xs transition-colors"
                >
                  <span>View</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* View More */}
      <button className="w-full mt-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-white/60 hover:text-white text-sm font-medium transition-all">
        Load More Transactions
      </button>

      {/* Custom Scrollbar Styles */}
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(254, 222, 157, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(254, 222, 157, 0.5);
        }
      `}</style>
    </div>
  );
}
