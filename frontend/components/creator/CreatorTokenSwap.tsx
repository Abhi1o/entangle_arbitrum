"use client"

import { useState, useEffect } from 'react';
import { ArrowUpDown, Settings, ChevronDown, Wallet } from 'lucide-react';
import { useCreatorTrading } from '@/hooks/use-creator-trading';
import { usePara } from '@/components/providers/para-provider';
import { toast } from 'sonner';
import type { Address } from 'viem';
import type { TwitterUserData } from '@/lib/metadata-service';

interface CreatorTokenSwapProps {
  username: string;
  creatorData: TwitterUserData;
}

export default function CreatorTokenSwap({ username, creatorData }: CreatorTokenSwapProps) {
  const { isConnected, openModal: openWalletModal } = usePara();
  const {
    isLoading,
    isInitializing,
    tokenService,
    hasWriteCapabilities,
    buyTokens,
    sellTokens,
    getQuote,
  } = useCreatorTrading();

  const [activeTab, setActiveTab] = useState<'buy' | 'sell'>('buy');
  const [fromAmount, setFromAmount] = useState('0.1');
  const [toAmount, setToAmount] = useState('0');
  const [currentPrice, setCurrentPrice] = useState(0.05);
  const [slippage, setSlippage] = useState('0.5');
  const [showSettings, setShowSettings] = useState(false);
  const [balance, setBalance] = useState(10.5); // Mock balance
  const [priceImpact, setPriceImpact] = useState(0);

  // Mock token address - in production, fetch from your backend
  const tokenAddress = `0x${username.toLowerCase().padEnd(40, '0')}` as Address;

  // Update price every 15 seconds
  useEffect(() => {
    const updatePrice = () => {
      const basePrice = 0.05 + Math.random() * 0.1;
      setCurrentPrice(basePrice);
    };

    updatePrice();
    const interval = setInterval(updatePrice, 15000);
    return () => clearInterval(interval);
  }, []);

  // Calculate amounts and price impact
  useEffect(() => {
    const calculateAmount = async () => {
      if (!tokenService || !fromAmount || parseFloat(fromAmount) <= 0) {
        setToAmount('0');
        setPriceImpact(0);
        return;
      }

      try {
        // Try to get real quote
        const quote = await getQuote(tokenAddress, fromAmount, activeTab);
        setToAmount(parseFloat(quote).toFixed(6));

        // Calculate price impact (simplified)
        const amount = parseFloat(fromAmount);
        const impact = (amount / 100) * 2; // 2% impact per 100 units
        setPriceImpact(Math.min(impact, 15)); // Cap at 15%
      } catch (error) {
        // Fallback to simple calculation
        if (activeTab === 'buy') {
          setToAmount((parseFloat(fromAmount) / currentPrice).toFixed(6));
        } else {
          setToAmount((parseFloat(fromAmount) * currentPrice).toFixed(6));
        }

        // Calculate price impact
        const amount = parseFloat(fromAmount);
        const impact = (amount / 100) * 2;
        setPriceImpact(Math.min(impact, 15));
      }
    };

    const timeoutId = setTimeout(calculateAmount, 100);
    return () => clearTimeout(timeoutId);
  }, [fromAmount, currentPrice, activeTab, tokenService, getQuote, tokenAddress]);

  const handleSwap = async () => {
    if (!isConnected) {
      openWalletModal();
      return;
    }

    if (!tokenService || !hasWriteCapabilities) {
      toast.error('Wallet not properly connected. Please reconnect.');
      return;
    }

    if (!fromAmount || parseFloat(fromAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      if (activeTab === 'buy') {
        await buyTokens(tokenAddress, fromAmount);
        toast.success(`Successfully bought ${toAmount} ${username.toUpperCase()} tokens!`);
      } else {
        await sellTokens(tokenAddress, fromAmount);
        toast.success(`Successfully sold ${fromAmount} ${username.toUpperCase()} tokens!`);
      }
      
      // Reset form
      setFromAmount('0.1');
      setToAmount('0');
    } catch (error: any) {
      console.error('Swap failed:', error);
      if (error.message?.includes('user rejected')) {
        toast.error('Transaction cancelled');
      } else {
        toast.error(error.message || 'Transaction failed');
      }
    }
  };

  const formatPrice = (price: number) => {
    return price < 0.01 ? price.toExponential(2) : price.toFixed(4);
  };

  const handleQuickAmount = (percentage: number) => {
    const amount = (balance * percentage / 100).toFixed(4);
    setFromAmount(amount);
  };

  const getPriceImpactColor = () => {
    if (priceImpact < 1) return 'text-green-400';
    if (priceImpact < 3) return 'text-yellow-400';
    if (priceImpact < 5) return 'text-orange-400';
    return 'text-red-400';
  };

  return (
    <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Swap Tokens</h2>
          <p className="text-white/50 text-xs">Trade instantly with low fees</p>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all"
        >
          <Settings className={`w-4 h-4 text-white/60 transition-transform ${showSettings ? 'rotate-90' : ''}`} />
        </button>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="bg-black/20 rounded-xl p-3 border border-white/10 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-white/60 text-xs font-medium">Slippage</span>
            <div className="flex items-center space-x-1.5">
              {['0.1', '0.5', '1.0'].map((value) => (
                <button
                  key={value}
                  onClick={() => setSlippage(value)}
                  className={`px-2 py-1 rounded text-xs font-medium transition-all ${
                    slippage === value
                      ? 'bg-[#FEDE9D] text-black'
                      : 'bg-white/5 text-white/60 hover:bg-white/10'
                  }`}
                >
                  {value}%
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Buy/Sell Toggle */}
      <div className="flex bg-white/5 rounded-xl p-0.5 border border-white/10 mb-4">
        <button
          onClick={() => setActiveTab('buy')}
          className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all ${
            activeTab === 'buy'
              ? 'bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black'
              : 'text-white/60 hover:text-white/90'
          }`}
        >
          Buy
        </button>
        <button
          onClick={() => setActiveTab('sell')}
          className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all ${
            activeTab === 'sell'
              ? 'bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black'
              : 'text-white/60 hover:text-white/90'
          }`}
        >
          Sell
        </button>
      </div>

      {/* From Input */}
      <div className="space-y-2 mb-2">
        <div className="flex items-center justify-between">
          <label className="text-white/40 text-xs font-medium uppercase tracking-wide">From</label>
          <span className="text-white/50 text-xs">
            Balance: {balance.toFixed(4)} {activeTab === 'buy' ? 'AVAX' : username.toUpperCase()}
          </span>
        </div>
        <div className="bg-black/40 rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-all">
          <div className="flex items-center justify-between mb-3">
            <input
              type="number"
              value={fromAmount}
              onChange={(e) => setFromAmount(e.target.value)}
              placeholder="0.0"
              className="flex-1 bg-transparent text-white text-2xl font-bold outline-none placeholder:text-white/20"
            />
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-2 bg-white/5 rounded-xl px-3 py-2 border border-white/10">
                <div className="w-5 h-5 bg-gradient-to-br from-[#FEDE9D] to-[#E5C784] rounded-full flex items-center justify-center">
                  <span className="text-black text-[9px] font-bold">
                    {activeTab === 'buy' ? 'A' : username[0].toUpperCase()}
                  </span>
                </div>
                <span className="text-white font-semibold text-sm">
                  {activeTab === 'buy' ? 'AVAX' : username.toUpperCase()}
                </span>
                <ChevronDown className="w-4 h-4 text-white/40" />
              </div>
            </div>
          </div>

          {/* Quick Amount Buttons */}
          <div className="flex gap-2">
            {[25, 50, 75, 100].map((percentage) => (
              <button
                key={percentage}
                onClick={() => handleQuickAmount(percentage)}
                className="flex-1 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/60 hover:text-white text-xs font-medium transition-all"
              >
                {percentage}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Swap Arrow */}
      <div className="flex justify-center -my-1 relative z-10">
        <button className="w-10 h-10 bg-gradient-to-br from-[#FEDE9D]/20 to-[#E5C784]/20 border-2 border-white/10 rounded-xl flex items-center justify-center hover:from-[#FEDE9D]/30 hover:to-[#E5C784]/30 hover:border-[#FEDE9D]/30 transition-all shadow-lg">
          <ArrowUpDown className="w-5 h-5 text-[#FEDE9D]" />
        </button>
      </div>

      {/* To Input */}
      <div className="space-y-2 mb-4">
        <label className="text-white/40 text-xs font-medium uppercase tracking-wide">To (estimated)</label>
        <div className="bg-black/40 rounded-2xl p-4 border border-white/10">
          <div className="flex items-center justify-between">
            <input
              type="number"
              value={toAmount}
              readOnly
              placeholder="0.0"
              className="flex-1 bg-transparent text-white text-2xl font-bold outline-none placeholder:text-white/20"
            />
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-2 bg-white/5 rounded-xl px-3 py-2 border border-white/10">
                <div className="w-5 h-5 rounded-full border border-white/10 overflow-hidden">
                  <img
                    src={activeTab === 'buy' ? creatorData.profileImageUrl || '/assets/home-page/person.png' : '/assets/home-page/person.png'}
                    alt={username}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-white font-semibold text-sm">
                  {activeTab === 'buy' ? username.toUpperCase() : 'AVAX'}
                </span>
                <ChevronDown className="w-4 h-4 text-white/40" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Swap Details */}
      <div className="bg-white/[0.03] rounded-2xl p-4 border border-white/5 mb-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-white/50 text-sm">Exchange Rate</span>
          <span className="text-white font-medium text-sm">
            1 {username.toUpperCase()} = ${formatPrice(currentPrice)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-white/50 text-sm">Price Impact</span>
          <span className={`font-semibold text-sm ${getPriceImpactColor()}`}>
            {priceImpact < 0.01 ? '<0.01' : priceImpact.toFixed(2)}%
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-white/50 text-sm">Slippage Tolerance</span>
          <span className="text-white font-medium text-sm">{slippage}%</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-white/50 text-sm">Network Fee</span>
          <span className="text-white font-medium text-sm">~$0.05</span>
        </div>
      </div>

      {/* Price Impact Warning */}
      {priceImpact >= 5 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-4">
          <div className="flex items-start gap-2">
            <div className="w-5 h-5 bg-red-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-red-400 text-xs font-bold">!</span>
            </div>
            <div>
              <h4 className="text-red-400 font-semibold text-sm mb-1">High Price Impact</h4>
              <p className="text-red-300/80 text-xs">
                This trade will significantly impact the price. Consider reducing your amount.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Swap Button */}
      <button
        onClick={handleSwap}
        disabled={isLoading || isInitializing || !fromAmount || !toAmount}
        className="w-full bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] hover:from-[#FFE5A8] hover:to-[#EDD094] disabled:from-white/10 disabled:to-white/5 disabled:cursor-not-allowed text-black disabled:text-white/30 font-semibold py-3 rounded-xl transition-all text-sm shadow-lg disabled:shadow-none hover:shadow-xl shadow-[#FEDE9D]/20 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center space-x-2"
      >
        {isLoading ? (
          <>
            <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
            <span>Processing...</span>
          </>
        ) : isInitializing ? (
          <>
            <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
            <span>Initializing...</span>
          </>
        ) : !isConnected ? (
          <>
            <Wallet className="w-4 h-4" />
            <span>Connect Wallet</span>
          </>
        ) : (
          <span>{activeTab === 'buy' ? 'Buy' : 'Sell'} {username.toUpperCase()}</span>
        )}
      </button>
    </div>
  );
}
