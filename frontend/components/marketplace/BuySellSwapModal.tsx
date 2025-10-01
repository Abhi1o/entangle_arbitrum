"use client"
import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogOverlay } from '@/components/ui/dialog';
import { X, ArrowUpDown, Settings, TrendingUp, TrendingDown } from 'lucide-react';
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
      <DialogOverlay className="bg-black/80" />
      <DialogContent className="max-w-2xl w-full bg-black border border-gray-800 rounded-3xl p-0 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div className="flex items-center space-x-3">
            <img 
              src={creatorCoin.avatar} 
              alt={creatorCoin.name}
              className="w-10 h-10 rounded-full"
            />
            <div>
              <h2 className="text-xl font-bold text-white">{creatorCoin.name}</h2>
              <p className="text-gray-400">{creatorCoin.symbol}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center hover:bg-gray-700 transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Buy/Sell Toggle */}
          <div className="flex bg-gray-900 rounded-2xl p-1">
            <button
              onClick={() => setActiveTab('buy')}
              className={`flex-1 py-3 px-4 rounded-xl font-medium transition-colors ${
                activeTab === 'buy' 
                  ? 'bg-white text-black' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Buy
            </button>
            <button
              onClick={() => setActiveTab('sell')}
              className={`flex-1 py-3 px-4 rounded-xl font-medium transition-colors ${
                activeTab === 'sell' 
                  ? 'bg-white text-black' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Sell
            </button>
          </div>

          {/* Price Chart */}
          <div className="bg-gray-900 rounded-2xl p-4 h-64">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <span className="text-white font-semibold text-lg">
                  ${formatPrice(currentPrice)}
                </span>
                <div className={`flex items-center space-x-1 ${getPriceChangeColor()}`}>
                  {getPriceChangeIcon()}
                  <span className="text-sm">{creatorCoin.changePercent}</span>
                </div>
              </div>
              <div className="text-gray-400 text-sm">24h</div>
            </div>
            
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={priceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={(value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  stroke="#6B7280"
                />
                <YAxis 
                  tickFormatter={(value) => `$${formatPrice(value)}`}
                  stroke="#6B7280"
                />
                <Tooltip 
                  formatter={(value: number) => [`$${formatPrice(value)}`, 'Price']}
                  labelFormatter={(value) => new Date(value).toLocaleString()}
                  contentStyle={{ 
                    backgroundColor: '#1F2937', 
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: 'white'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="price" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Swap Interface */}
          <div className="bg-gray-900 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold">Swap</h3>
              <button className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center hover:bg-gray-700 transition-colors">
                <Settings className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            {/* From Input */}
            <div className="space-y-2 mb-4">
              <label className="text-gray-400 text-sm">From</label>
              <div className="flex items-center space-x-3 bg-gray-800 rounded-xl p-4">
                <input
                  type="number"
                  value={fromAmount}
                  onChange={(e) => handleAmountChange(e.target.value, 'from')}
                  placeholder="0.0"
                  className="flex-1 bg-transparent text-white text-lg font-medium outline-none"
                />
                <div className="text-right">
                  <div className="text-gray-400 text-sm">
                    ${(parseFloat(fromAmount) * currentPrice).toFixed(2)}
                  </div>
                </div>
                <div className="flex items-center space-x-2 bg-gray-700 rounded-lg px-3 py-2">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-bold">E</span>
                  </div>
                  <span className="text-white font-medium">ETH</span>
                </div>
              </div>
            </div>

            {/* Swap Direction Arrow */}
            <div className="flex justify-center my-4">
              <button className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center hover:bg-gray-700 transition-colors">
                <ArrowUpDown className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* To Input */}
            <div className="space-y-2 mb-6">
              <label className="text-gray-400 text-sm">To</label>
              <div className="flex items-center space-x-3 bg-gray-800 rounded-xl p-4">
                <input
                  type="number"
                  value={toAmount}
                  onChange={(e) => handleAmountChange(e.target.value, 'to')}
                  placeholder="0.0"
                  className="flex-1 bg-transparent text-white text-lg font-medium outline-none"
                />
                <div className="text-right">
                  <div className="text-gray-400 text-sm">
                    ${(parseFloat(toAmount) * currentPrice).toFixed(2)}
                  </div>
                </div>
                <div className="flex items-center space-x-2 bg-gray-700 rounded-lg px-3 py-2">
                  <img 
                    src={creatorCoin.avatar} 
                    alt={creatorCoin.symbol}
                    className="w-6 h-6 rounded-full"
                  />
                  <span className="text-white font-medium">{creatorCoin.symbol}</span>
                </div>
              </div>
            </div>

            {/* Exchange Rate Info */}
            <div className="flex items-center justify-between text-sm text-gray-400 mb-6">
              <span>1 {creatorCoin.symbol} = {formatPrice(exchangeRate)} ETH</span>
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
              className="w-full bg-pink-500 hover:bg-pink-600 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-xl transition-colors"
            >
              {isLoading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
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
