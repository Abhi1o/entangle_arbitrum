"use client"

import { useState, useEffect } from 'react';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface PriceData {
  timestamp: number;
  price: number;
  volume: number;
}

interface CreatorTokenChartProps {
  username: string;
}

export default function CreatorTokenChart({}: CreatorTokenChartProps) {
  const [priceData, setPriceData] = useState<PriceData[]>([]);
  const [currentPrice, setCurrentPrice] = useState(0);
  const [priceChange, setPriceChange] = useState(0);
  const [priceChangePercent, setPriceChangePercent] = useState('0%');
  const [volume24h, setVolume24h] = useState(0);
  const [timeframe, setTimeframe] = useState<'1H' | '24H' | '7D' | '30D'>('24H');

  useEffect(() => {
    // Generate mock price data
    const generatePriceData = () => {
      const data: PriceData[] = [];
      const now = Date.now();
      const basePrice = 0.05 + Math.random() * 0.1;
      
      let dataPoints = 24;
      let interval = 60 * 60 * 1000;
      
      if (timeframe === '1H') {
        dataPoints = 12;
        interval = 5 * 60 * 1000;
      } else if (timeframe === '7D') {
        dataPoints = 168;
        interval = 60 * 60 * 1000;
      } else if (timeframe === '30D') {
        dataPoints = 30;
        interval = 24 * 60 * 60 * 1000;
      }
      
      for (let i = dataPoints; i >= 0; i--) {
        const timestamp = now - (i * interval);
        const variation = (Math.random() - 0.5) * 0.15;
        const price = Math.max(0.01, basePrice * (1 + variation));
        const volume = Math.random() * 1000 + 500;
        
        data.push({ timestamp, price, volume });
      }
      
      return data;
    };

    const data = generatePriceData();
    setPriceData(data);
    
    if (data.length > 0) {
      const latest = data[data.length - 1].price;
      const first = data[0].price;
      const change = latest - first;
      const changePercent = ((change / first) * 100).toFixed(2);
      
      setCurrentPrice(latest);
      setPriceChange(change);
      setPriceChangePercent(`${change >= 0 ? '+' : ''}${changePercent}%`);
      
      const totalVolume = data.reduce((sum, d) => sum + d.volume, 0);
      setVolume24h(totalVolume);
    }

    const interval = setInterval(() => {
      const newData = generatePriceData();
      setPriceData(newData);
      
      if (newData.length > 0) {
        const latest = newData[newData.length - 1].price;
        const first = newData[0].price;
        const change = latest - first;
        const changePercent = ((change / first) * 100).toFixed(2);
        
        setCurrentPrice(latest);
        setPriceChange(change);
        setPriceChangePercent(`${change >= 0 ? '+' : ''}${changePercent}%`);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [timeframe]);

  const formatPrice = (price: number) => {
    return price < 0.01 ? price.toExponential(2) : price.toFixed(4);
  };

  const formatVolume = (volume: number) => {
    if (volume >= 1000000) return `${(volume / 1000000).toFixed(2)}M`;
    if (volume >= 1000) return `${(volume / 1000).toFixed(2)}K`;
    return `${volume.toFixed(2)}`;
  };

  return (
    <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
      {/* Header with Price and Live Indicator */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="text-white/40 text-xs font-medium uppercase tracking-wider">Token Price</div>
            <div className="flex items-center gap-1.5 px-2 py-0.5 bg-green-500/20 border border-green-500/30 rounded-full">
              <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
              <span className="text-green-400 text-xs font-medium">Live</span>
            </div>
          </div>
          <div className="flex items-baseline gap-3 mb-1">
            <span className="text-4xl font-bold text-white">
              ${formatPrice(currentPrice)}
            </span>
            <div className={`flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-lg ${
              priceChange >= 0
                ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}>
              {priceChange >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              {priceChangePercent}
            </div>
          </div>
          <div className="text-white/50 text-sm">
            {priceChange >= 0 ? '+' : ''}{formatPrice(Math.abs(priceChange))} ({timeframe})
          </div>
        </div>

        {/* Quick Stats */}
        <div className="text-right">
          <div className="text-white/40 text-xs mb-1">24h Volume</div>
          <div className="text-white text-xl font-bold">${formatVolume(volume24h)}</div>
        </div>
      </div>

      {/* Timeframe Selector */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-2">
          {(['1H', '24H', '7D', '30D'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                timeframe === tf
                  ? 'bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black shadow-lg'
                  : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

      </div>

      {/* Chart with Enhanced Container */}
      <div className="w-full h-80 bg-black/20 rounded-2xl p-4 border border-white/5">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={priceData}>
            <defs>
              <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#FEDE9D" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#FEDE9D" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
            <XAxis
              dataKey="timestamp"
              tickFormatter={(value) => {
                const date = new Date(value);
                if (timeframe === '1H') return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                if (timeframe === '24H') return date.toLocaleTimeString([], { hour: '2-digit' });
                if (timeframe === '7D') return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
                return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
              }}
              stroke="rgba(255,255,255,0.15)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis
              tickFormatter={(value) => `$${formatPrice(value)}`}
              stroke="rgba(255,255,255,0.15)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={60}
              dx={-10}
            />
            <Tooltip
              formatter={(value: number) => [`$${formatPrice(value)}`, 'Price']}
              labelFormatter={(value) => new Date(value).toLocaleString()}
              contentStyle={{
                backgroundColor: 'rgba(0, 0, 0, 0.95)',
                border: '1px solid rgba(254, 222, 157, 0.3)',
                borderRadius: '12px',
                color: 'white',
                fontSize: '12px',
                padding: '10px 14px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
              }}
              cursor={{ stroke: 'rgba(254, 222, 157, 0.2)', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke="#FEDE9D"
              strokeWidth={3}
              fill="url(#priceGradient)"
              fillOpacity={1}
              dot={false}
              animationDuration={1000}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Enhanced Stats Grid */}
      <div className="grid grid-cols-3 gap-4 mt-6">
        <div className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] rounded-2xl p-4 border border-white/10">
          <div className="text-white/40 text-xs font-medium uppercase tracking-wider mb-2">24h Volume</div>
          <div className="text-white text-xl font-bold mb-1">${formatVolume(volume24h)}</div>
          <div className="text-green-400 text-xs font-medium flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            +23.4%
          </div>
        </div>

        <div className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] rounded-2xl p-4 border border-white/10">
          <div className="text-white/40 text-xs font-medium uppercase tracking-wider mb-2">Market Cap</div>
          <div className="text-white text-xl font-bold mb-1">${formatVolume(currentPrice * 1000000)}</div>
          <div className="text-white/40 text-xs">
            Circulating Supply
          </div>
        </div>

        <div className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] rounded-2xl p-4 border border-white/10">
          <div className="text-white/40 text-xs font-medium uppercase tracking-wider mb-2">Holders</div>
          <div className="text-white text-xl font-bold mb-1">{Math.floor(Math.random() * 500 + 100)}</div>
          <div className="text-green-400 text-xs font-medium flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            +12 new
          </div>
        </div>
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-2 gap-4 mt-4">
        <div className="flex items-center justify-between px-4 py-3 bg-white/[0.03] rounded-xl border border-white/5">
          <span className="text-white/60 text-sm">24h High</span>
          <span className="text-green-400 font-semibold">${formatPrice(currentPrice * 1.15)}</span>
        </div>
        <div className="flex items-center justify-between px-4 py-3 bg-white/[0.03] rounded-xl border border-white/5">
          <span className="text-white/60 text-sm">24h Low</span>
          <span className="text-red-400 font-semibold">${formatPrice(currentPrice * 0.85)}</span>
        </div>
      </div>
    </div>
  );
}
