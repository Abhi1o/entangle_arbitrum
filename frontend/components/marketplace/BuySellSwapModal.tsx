"use client"
import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogOverlay } from '@/components/ui/dialog';
import { X, ArrowUpDown, Settings, TrendingUp, TrendingDown, ChevronDown } from 'lucide-react';
import { usePara } from '@/components/providers/para-provider';
import { useAuth } from '@/hooks/use-auth';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface CreatorCoin {
  id: string;
  name: string;
  symbol: string;
  price: string;
  change: number;
  changePercent: string;
  avatar: string;
  verified: boolean;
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
  const { isConnected, address, openModal: openWalletModal } = usePara();
  const { isAuthenticated } = useAuth();
  
  // Modal state
  const [activeTab, setActiveTab] = useState<'buy' | 'sell'>('buy');
  const [fromAmount, setFromAmount] = useState('0.5');
  const [toAmount, setToAmount] = useState('0');
  const [isLoading, setIsLoading] = useState(false);
  const [priceData, setPriceData] = useState<PriceData[]>([]);
  const [currentPrice, setCurrentPrice] = useState(0);
  const [exchangeRate, setExchangeRate] = useState(0);
  const [fromToken, setFromToken] = useState('AVAX');
  const [toToken, setToToken] = useState('USDC');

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

  // Calculate amounts when inputs change
  useEffect(() => {
    if (activeTab === 'buy' && fromAmount && exchangeRate > 0) {
      const calculatedAmount = (parseFloat(fromAmount) / exchangeRate).toFixed(6);
      setToAmount(calculatedAmount);
    } else if (activeTab === 'sell' && fromAmount && exchangeRate > 0) {
      const calculatedAmount = (parseFloat(fromAmount) * exchangeRate).toFixed(6);
      setToAmount(calculatedAmount);
    }
  }, [fromAmount, exchangeRate, activeTab]);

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

    setIsLoading(true);
    try {
      // Simulate transaction processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Here you would integrate with your smart contract
      console.log(`${activeTab} transaction:`, {
        fromAmount,
        toAmount,
        creatorCoin,
        userAddress: address
      });
      
      // Close modal after successful transaction
      onClose();
    } catch (error) {
      console.error('Transaction failed:', error);
    } finally {
      setIsLoading(false);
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
      <DialogOverlay className="bg-black/80 backdrop-blur-sm" />
      <DialogContent className="max-w-lg w-full mx-4 bg-[var(--srf-l2,hsla(0,0%,11%,0.9))] border-light rounded-[24px] p-0 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-light">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-gray-800 border border-gray-700 flex items-center justify-center overflow-hidden">
              <img 
                src={creatorCoin.avatar} 
                alt={creatorCoin.name}
                className="w-full h-full object-cover rounded-2xl"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/assets/home-page/person.png";
                }}
              />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{creatorCoin.name}</h2>
              <p className="text-gray-400 text-sm">{creatorCoin.symbol}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center hover:bg-gray-700 transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Buy/Sell Toggle */}
          <div className="flex bg-gray-800 rounded-2xl p-1 border border-gray-700">
            <button
              onClick={() => setActiveTab('buy')}
              className={`flex-1 py-2 px-4 rounded-xl font-medium text-sm transition-colors ${
                activeTab === 'buy' 
                  ? 'bg-action-primary-default text-black' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => setActiveTab('sell')}
              className={`flex-1 py-2 px-4 rounded-xl font-medium text-sm transition-colors ${
                activeTab === 'sell' 
                  ? 'bg-action-primary-default text-black' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Sell
            </button>
          </div>

          {/* Price Chart - Smaller */}
          <div className="bg-gray-800 rounded-2xl p-4 border border-gray-700 h-48">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <span className="text-white font-semibold text-lg">
                  ${formatPrice(currentPrice)}
                </span>
                <div className={`flex items-center space-x-1 ${getPriceChangeColor()}`}>
                  {getPriceChangeIcon()}
                  <span className="text-sm">{creatorCoin.changePercent}</span>
                </div>
              </div>
              <div className="text-gray-400 text-xs">24h</div>
            </div>
            
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={priceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  stroke="#6B7280"
                  fontSize={10}
                />
                <YAxis 
                  tickFormatter={(value) => `$${formatPrice(value)}`}
                  stroke="#6B7280"
                  fontSize={10}
                />
                <Tooltip 
                  formatter={(value: number) => [`$${formatPrice(value)}`, 'Price']}
                  labelFormatter={(value) => new Date(value).toLocaleString()}
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '12px'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="price" 
                  stroke="#FFD700" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Swap Interface */}
          <div className="bg-gray-800 rounded-2xl p-4 border border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold text-lg">Swap</h3>
              <button className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center hover:bg-gray-600 transition-colors">
                <Settings className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            {/* From Input */}
            <div className="space-y-2 mb-3">
              <label className="text-gray-400 text-sm">From</label>
              <div className="flex items-center space-x-3 bg-gray-700 rounded-xl p-3 border border-gray-600">
                <input
                  type="number"
                  value={fromAmount}
                  onChange={(e) => handleAmountChange(e.target.value, 'from')}
                  placeholder="0.0"
                  className="flex-1 bg-transparent text-white text-lg font-medium outline-none"
                />
                <div className="text-right">
                  <div className="text-gray-400 text-xs">
                    ${(parseFloat(fromAmount) * currentPrice).toFixed(2)}
                  </div>
                </div>
                <div className="flex items-center space-x-2 bg-gray-600 rounded-lg px-3 py-2 border border-gray-500">
                  <div className="w-5 h-5 bg-action-primary-default rounded-full flex items-center justify-center">
                    <span className="text-black text-xs font-bold">A</span>
                  </div>
                  <span className="text-white font-medium text-sm">{fromToken}</span>
                  <ChevronDown className="w-3 h-3 text-gray-400" />
                </div>
              </div>
            </div>

            {/* Swap Direction Arrow */}
            <div className="flex justify-center my-3">
              <button className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center hover:bg-gray-600 transition-colors border border-gray-600">
                <ArrowUpDown className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            {/* To Input */}
            <div className="space-y-2 mb-4">
              <label className="text-gray-400 text-sm">To</label>
              <div className="flex items-center space-x-3 bg-gray-700 rounded-xl p-3 border border-gray-600">
                <input
                  type="number"
                  value={toAmount}
                  onChange={(e) => handleAmountChange(e.target.value, 'to')}
                  placeholder="0.0"
                  className="flex-1 bg-transparent text-white text-lg font-medium outline-none"
                />
                <div className="text-right">
                  <div className="text-gray-400 text-xs">
                    ${(parseFloat(toAmount) * currentPrice).toFixed(2)}
                  </div>
                </div>
                <div className="flex items-center space-x-2 bg-gray-600 rounded-lg px-3 py-2 border border-gray-500">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center overflow-hidden">
                    <img 
                      src={creatorCoin.avatar} 
                      alt={creatorCoin.symbol}
                      className="w-full h-full object-cover rounded-full"
                    />
                  </div>
                  <span className="text-white font-medium text-sm">{creatorCoin.symbol}</span>
                  <ChevronDown className="w-3 h-3 text-gray-400" />
                </div>
              </div>
            </div>

            {/* Exchange Rate Info */}
            <div className="flex items-center justify-between text-xs text-gray-400 mb-4">
              <span>1 {creatorCoin.symbol} = {formatPrice(exchangeRate)} {fromToken}</span>
              <div className="flex items-center space-x-1">
                <span>${formatPrice(currentPrice)}</span>
                <div className={`${getPriceChangeColor()}`}>
                  {getPriceChangeIcon()}
                </div>
              </div>
            </div>

            {/* Action Button */}
            <button
              onClick={handleSwap}
              disabled={isLoading || !fromAmount || !toAmount}
              className="w-full bg-action-primary-default hover:bg-yellow-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-black font-semibold py-3 rounded-xl transition-colors text-sm"
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>Processing...</span>
                </div>
              ) : !isConnected ? (
                'Connect Wallet'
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
