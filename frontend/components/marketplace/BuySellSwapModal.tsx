"use client"
import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogOverlay, DialogTitle } from '@/components/ui/dialog';
import { X, ArrowUpDown, Settings, TrendingUp, TrendingDown, ChevronDown } from 'lucide-react';
import { usePara } from '@/components/providers/para-provider';
import { useAuth } from '@/hooks/use-auth';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useCreatorTrading } from '@/hooks/use-creator-trading';
import { toast } from 'sonner';
import type { Address } from 'viem';

interface CreatorCoin {
  id: string;
  name: string;
  symbol: string;
  price: string;
  change: number;
  changePercent: string;
  avatar: string;
  verified: boolean;
  tokenAddress?: string; // Add token address for swap integration
  hasPool?: boolean; // Add pool availability flag
}

interface BuySellSwapModalProps {
  isOpen: boolean;
  onClose: () => void;
  creatorCoin: CreatorCoin | null;
}

interface PriceData {
  timestamp: number;
  price: number;
}

const BuySellSwapModal: React.FC<BuySellSwapModalProps> = ({ 
  isOpen, 
  onClose, 
  creatorCoin 
}) => {
  const paraContext = usePara();
  const { isConnected, address, openModal: openWalletModal } = paraContext;
  const { isLoggedIn } = useAuth();
  
  // Use the trading hook
  const {
    isLoading,
    isInitializing,
    error: tradingError,
    tokenService,
    hasWriteCapabilities,
    buyTokens,
    sellTokens,
    getQuote,
    getUserBalance,
    refreshService
  } = useCreatorTrading();
  
  // Modal state
  const [activeTab, setActiveTab] = useState<'buy' | 'sell'>('buy');
  const [fromAmount, setFromAmount] = useState('0.5');
  const [toAmount, setToAmount] = useState('0');
  const [priceData, setPriceData] = useState<PriceData[]>([]);
  const [currentPrice, setCurrentPrice] = useState(0);
  const [exchangeRate, setExchangeRate] = useState(0);
  const [fromToken, setFromToken] = useState('AVAX');
  const [toToken, setToToken] = useState('AVAX');
  const [userBalance, setUserBalance] = useState<string>('0');

  // Generate mock price data for the chart
  const generatePriceData = useCallback(() => {
    if (!creatorCoin) return [];
    
    const basePrice = parseFloat(creatorCoin.price.replace('$', '').replace(',', ''));
    const data: PriceData[] = [];
    const now = Date.now();
    
    // Generate 24 hours of data
    for (let i = 24; i >= 0; i--) {
      const timestamp = now - (i * 60 * 60 * 1000); // 1 hour intervals
      const variation = (Math.random() - 0.5) * 0.1; // ±5% variation
      const price = basePrice * (1 + variation);
      
      data.push({
        timestamp,
        price: Math.max(0.01, price) // Ensure price doesn't go below 0.01
      });
    }
    
    return data;
  }, [creatorCoin]);

  // Load user balance when modal opens and token service is ready
  useEffect(() => {
    const loadUserBalance = async () => {
      if (isOpen && tokenService && creatorCoin?.tokenAddress && address) {
        try {
          const balance = await getUserBalance(creatorCoin.tokenAddress as Address, address as Address);
          setUserBalance(balance);
          console.log('✅ User balance loaded:', balance);
        } catch (error) {
          console.error('❌ Failed to load user balance:', error);
          setUserBalance('0');
        }
      }
    };
    
    loadUserBalance();
  }, [isOpen, tokenService, creatorCoin?.tokenAddress, address, getUserBalance]);

  // Load price data when modal opens
  useEffect(() => {
    if (isOpen && creatorCoin) {
      const data = generatePriceData();
      setPriceData(data);
      
      if (data.length > 0) {
        const latestPrice = data[data.length - 1].price;
        setCurrentPrice(latestPrice);
        setExchangeRate(latestPrice);
      }
    }
  }, [isOpen, creatorCoin, generatePriceData]);

  // Calculate amounts when inputs change using real quotes
  useEffect(() => {
    const calculateAmount = async () => {
      // Wait for service to be ready
      if (!tokenService || !creatorCoin?.tokenAddress || !fromAmount || parseFloat(fromAmount) <= 0) {
        setToAmount('0');
        return;
      }

      try {
        const quote = await getQuote(creatorCoin.tokenAddress as Address, fromAmount, activeTab);
        setToAmount(parseFloat(quote).toFixed(6));
      } catch (error) {
        console.error('Failed to calculate quote:', error);
        // Fallback to simple calculation
        if (activeTab === 'buy' && exchangeRate > 0) {
          setToAmount((parseFloat(fromAmount) / exchangeRate).toFixed(6));
        } else if (activeTab === 'sell' && exchangeRate > 0) {
          setToAmount((parseFloat(fromAmount) * exchangeRate).toFixed(6));
        }
      }
    };

    // Add a small delay to ensure service is fully ready
    const timeoutId = setTimeout(calculateAmount, 100);
    return () => clearTimeout(timeoutId);
  }, [fromAmount, exchangeRate, activeTab, tokenService, creatorCoin, getQuote]);

  const handleAmountChange = (value: string, type: 'from' | 'to') => {
    if (type === 'from') {
      setFromAmount(value);
    } else {
      setToAmount(value);
    }
  };

  const handleSwap = async () => {
    if (!isConnected) {
      openWalletModal();
      return;
    }

    if (!tokenService) {
      toast.error('Service not initialized. Please try again.');
      return;
    }

    if (!hasWriteCapabilities) {
      toast.error('Wallet not properly connected. Please reconnect your wallet.');
      return;
    }

    if (!creatorCoin?.tokenAddress) {
      toast.error('Token address not found. This creator token may not be available for trading yet.');
      return;
    }

    if (!creatorCoin?.hasPool) {
      toast.error('No trading pool available for this creator token. The creator needs to create a pool first.');
      return;
    }

    if (!fromAmount || parseFloat(fromAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      console.log(`🔄 ${activeTab === 'buy' ? 'Buying' : 'Selling'} tokens...`, {
        fromAmount,
        toAmount,
        tokenAddress: creatorCoin.tokenAddress,
        userAddress: address,
        hasWriteCapabilities
      });
      
      if (activeTab === 'buy') {
        // Buy tokens with AVAX
        const result = await buyTokens(creatorCoin.tokenAddress as Address, fromAmount);
        
        toast.success(`Successfully bought tokens!`);
        console.log('✅ Buy successful:', result);
      } else {
        // Sell tokens for AVAX
        const result = await sellTokens(creatorCoin.tokenAddress as Address, fromAmount);
        
        toast.success(`Successfully sold ${fromAmount} ${creatorCoin.symbol}!`);
        console.log('✅ Sell successful:', result);
      }
      
      // Refresh user balance after successful transaction
      if (address) {
        try {
          const newBalance = await getUserBalance(creatorCoin.tokenAddress as Address, address as Address);
          setUserBalance(newBalance);
        } catch (error) {
          console.error('Failed to refresh balance:', error);
        }
      }
      
      // Close modal after successful transaction
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (error: any) {
      console.error('❌ Transaction failed:', error);
      
      // User-friendly error messages
      if (error.message?.includes('user rejected')) {
        toast.error('Transaction cancelled by user');
      } else if (error.message?.includes('insufficient funds')) {
        toast.error('Insufficient funds for this transaction');
      } else if (error.message?.includes('Wallet client not available')) {
        toast.error('Please connect your wallet first');
      } else {
        toast.error(error.message || 'Transaction failed. Please try again.');
      }
    }
  };

  const formatPrice = (price: number) => {
    return price < 0.01 ? price.toExponential(2) : price.toFixed(2);
  };

  const getPriceChangeColor = () => {
    if (!creatorCoin) return 'text-gray-400';
    return creatorCoin.change >= 0 ? 'text-green-400' : 'text-red-400';
  };

  const getPriceChangeIcon = () => {
    if (!creatorCoin) return null;
    return creatorCoin.change >= 0 ? 
      <TrendingUp className="w-4 h-4" /> : 
      <TrendingDown className="w-4 h-4" />;
  };

  if (!creatorCoin) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogOverlay className="bg-black/80 backdrop-blur-2xl" />
      <DialogContent className="w-full max-w-2xl mx-auto bg-white/[0.05] backdrop-blur-3xl border border-white/10 rounded-3xl p-0 max-h-[90vh] overflow-y-auto no-scrollbar overflow-auto shadow-2xl shadow-white/5 [&>button]:hidden">
        {/* Hidden DialogTitle for accessibility - required by Radix UI */}
        <DialogTitle className="sr-only">
          {activeTab === 'buy' ? 'Buy' : 'Sell'} {creatorCoin.name} ({creatorCoin.symbol})
        </DialogTitle>
        
        {/* Header - Ultra minimal */}
        <div className="relative p-6 pb-4">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 hover:border-white/20 transition-all duration-300 group"
          >
            <X className="w-4 h-4 text-white/60 group-hover:text-white transition-colors" />
          </button>
          
          <div className="flex items-center space-x-3 mb-1">
            <div className="relative">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-white/10 to-white/5 border-2 border-white/20 flex items-center justify-center overflow-hidden">
              <img
                src={creatorCoin.avatar}
                alt={creatorCoin.name}
                  className="w-full h-full object-cover rounded-full"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/assets/home-page/person.png";
                }}
              />
              </div>
              {creatorCoin.verified && (
                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center border-2 border-black">
                  <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white tracking-tight">{creatorCoin.name}</h2>
              <div className="flex items-center space-x-2">
                <p className="text-white/40 text-xs font-medium tracking-wide">{creatorCoin.symbol}</p>
                {!creatorCoin.hasPool && (
                  <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full border border-red-500/30">
                    No Pool
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 pb-6 space-y-5">
          {/* Buy/Sell Toggle - Minimalist */}
          <div className="flex bg-white/5 rounded-2xl p-1 border border-white/10 backdrop-blur-sm">
            <button
              onClick={() => setActiveTab('buy')}
              className={`flex-1 py-2.5 px-4 rounded-xl font-medium text-sm transition-all duration-300 ${
                activeTab === 'buy' 
                  ? 'bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black shadow-lg shadow-[#FEDE9D]/20' 
                  : 'text-white/40 hover:text-white/70 hover:bg-white/5'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => setActiveTab('sell')}
              className={`flex-1 py-2.5 px-4 rounded-xl font-medium text-sm transition-all duration-300 ${
                activeTab === 'sell' 
                  ? 'bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black shadow-lg shadow-[#FEDE9D]/20' 
                  : 'text-white/40 hover:text-white/70 hover:bg-white/5'
              }`}
            >
              Sell
            </button>
          </div>

          {/* Price Chart - Futuristic Minimal */}
          <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-2xl p-4 border border-white/10 backdrop-blur-sm h-44 ">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2.5">
                <span className="text-white font-semibold text-xl tracking-tight">
                  ${formatPrice(currentPrice)}
                </span>
                <div className={`flex items-center space-x-1 px-2 py-0.5 rounded-full ${
                  creatorCoin.change >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'
                } ${getPriceChangeColor()}`}>
                  {getPriceChangeIcon()}
                  <span className="text-xs font-medium">{creatorCoin.changePercent}</span>
                </div>
              </div>
              <div className="text-white/30 text-xs font-medium px-2 py-1 bg-white/5 rounded-lg">24h</div>
            </div>
            
            <ResponsiveContainer width="100%" height={132}>
              <LineChart data={priceData}>
                <defs>
                  <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FEDE9D" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#FEDE9D" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit' })}
                  stroke="rgba(255,255,255,0.2)"
                  fontSize={9}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  tickFormatter={(value) => `$${formatPrice(value)}`}
                  stroke="rgba(255,255,255,0.2)"
                  fontSize={9}
                  tickLine={false}
                  axisLine={false}
                  width={45}
                />
                <Tooltip 
                  formatter={(value: number) => [`$${formatPrice(value)}`, 'Price']}
                  labelFormatter={(value) => new Date(value).toLocaleString()}
                  contentStyle={{ 
                    backgroundColor: 'rgba(0, 0, 0, 0.9)', 
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '12px',
                    color: 'white',
                    fontSize: '11px',
                    backdropFilter: 'blur(20px)',
                    padding: '8px 12px'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="price" 
                  stroke="#FEDE9D" 
                  strokeWidth={2}
                  dot={false}
                  fill="url(#priceGradient)"
                  fillOpacity={1}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Swap Interface - Ultra Modern */}
          <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-2xl p-5 border border-white/10 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-white/90 font-medium text-base tracking-tight">Exchange</h3>
              <button className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all duration-300 group">
                <Settings className="w-3.5 h-3.5 text-white/40 group-hover:text-white/70 transition-colors" />
              </button>
            </div>

            {/* From Input - Minimal Futuristic */}
            <div className="space-y-2 mb-2">
              <label className="text-white/40 text-xs font-medium tracking-wide uppercase">From</label>
              <div className="relative">
                <div className="flex items-center bg-black/40 backdrop-blur-sm rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-all duration-300 group ">
                <input
                  type="number"
                  value={fromAmount}
                  onChange={(e) => handleAmountChange(e.target.value, 'from')}
                  placeholder="0.0"
                    className="flex-1 bg-transparent text-white text-xl sm:text-2xl font-semibold outline-none placeholder:text-white/20 min-w-0"
                />
                  <div className="flex items-center space-x-3">
                    <div className="text-right mr-3">
                      <div className="text-white/30 text-xs font-medium">
                    ${(parseFloat(fromAmount) * currentPrice).toFixed(2)}
                  </div>
                </div>
                    <div className="flex items-center space-x-2 bg-white/5 backdrop-blur-sm rounded-xl px-3 py-2 border border-white/10">
                      <div className="w-5 h-5 bg-gradient-to-br from-[#FEDE9D] to-[#E5C784] rounded-full flex items-center justify-center shadow-lg shadow-[#FEDE9D]/20">
                        <span className="text-black text-[10px] font-bold">A</span>
                      </div>
                      <span className="text-white font-medium text-sm">{fromToken}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-white/40" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Swap Direction Arrow - Sleek */}
            <div className="flex justify-center -my-1 relative z-10">
              <button className="w-10 h-10 bg-black/60 backdrop-blur-sm border border-white/10 rounded-xl flex items-center justify-center hover:bg-white/10 hover:border-white/20 transition-all duration-300 group shadow-lg">
                <ArrowUpDown className="w-4 h-4 text-white/60 group-hover:text-white transition-colors" />
              </button>
            </div>

            {/* To Input - Minimal Futuristic */}
            <div className="space-y-2 mb-5">
              <label className="text-white/40 text-xs font-medium tracking-wide uppercase">To</label>
              <div className="relative">
                <div className="flex items-center bg-black/40 backdrop-blur-sm rounded-2xl p-4 border border-white/10 hover:border-white/20 transition-all duration-300 group ">
                <input
                  type="number"
                  value={toAmount}
                  onChange={(e) => handleAmountChange(e.target.value, 'to')}
                  placeholder="0.0"
                    className="flex-1 bg-transparent text-white text-xl sm:text-2xl font-semibold outline-none placeholder:text-white/20 min-w-0"
                />
                  <div className="flex items-center space-x-3">
                    <div className="text-right mr-3">
                      <div className="text-white/30 text-xs font-medium">
                    ${(parseFloat(toAmount) * currentPrice).toFixed(2)}
                  </div>
                </div>
                    <div className="flex items-center space-x-2 bg-white/5 backdrop-blur-sm rounded-xl px-3 py-2 border border-white/10">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center  border border-white/10">
                    <img 
                      src={creatorCoin.avatar} 
                      alt={creatorCoin.symbol}
                          className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-white font-medium text-sm">{creatorCoin.symbol}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-white/40" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Exchange Rate Info - Sleek */}
            <div className="flex items-center justify-between px-1 mb-5">
              <span className="text-white/40 text-xs font-medium">
                1 {creatorCoin.symbol} = {formatPrice(exchangeRate)} {fromToken}
              </span>
              <div className="flex items-center space-x-1.5 px-2 py-1 bg-white/5 rounded-lg">
                <span className="text-white/50 text-xs font-medium">${formatPrice(currentPrice)}</span>
                <div className={`${getPriceChangeColor()} flex items-center`}>
                  {getPriceChangeIcon()}
                </div>
              </div>
            </div>

            {/* User Balance Display */}
            {activeTab === 'sell' && userBalance && (
              <div className="flex items-center justify-between px-1 mb-3">
                <span className="text-white/40 text-xs font-medium">Your Balance:</span>
                <span className="text-white/70 text-xs font-medium">
                  {parseFloat(userBalance).toFixed(4)} {creatorCoin.symbol}
                </span>
              </div>
            )}

            {/* Action Button - Modern Gradient */}
            <button
              onClick={handleSwap}
              disabled={isLoading || isInitializing || !fromAmount || !toAmount || !tokenService || !hasWriteCapabilities || !creatorCoin?.hasPool}
              className="w-full bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] hover:from-[#FFE5A8] hover:to-[#EDD094] disabled:from-white/10 disabled:to-white/5 disabled:cursor-not-allowed text-black disabled:text-white/30 font-semibold py-4 rounded-2xl transition-all duration-300 text-sm shadow-lg disabled:shadow-none hover:shadow-xl shadow-[#FEDE9D]/20 hover:scale-[1.02] active:scale-[0.98]"
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>Processing...</span>
                </div>
              ) : isInitializing ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>Initializing...</span>
                </div>
              ) : !isConnected ? (
                'Connect Wallet'
              ) : !tokenService ? (
                'Service Loading...'
              ) : !hasWriteCapabilities ? (
                'Wallet Not Ready'
              ) : !creatorCoin?.hasPool ? (
                'No Pool Available'
              ) : (
                `${activeTab === 'buy' ? 'Buy' : 'Sell'} ${creatorCoin.symbol}`
              )}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BuySellSwapModal;
