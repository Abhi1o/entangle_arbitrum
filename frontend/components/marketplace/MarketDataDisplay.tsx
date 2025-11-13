'use client';

import React from 'react';
import { TrendingUp, TrendingDown, DollarSign, Users, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TradeHistory, Offer, CreatorTokenInfo } from '@/lib/marketplace-service';

interface MarketDataDisplayProps {
  tradeHistory: TradeHistory[];
  offers: Offer[];
  creatorToken: CreatorTokenInfo;
}

export default function MarketDataDisplay({
  tradeHistory,
  offers,
  creatorToken
}: MarketDataDisplayProps) {
  // Calculate market statistics
  const activeOffers = offers.filter(offer => offer.active);
  const numberOfOffers = activeOffers.length;
  
  // Get highest offer
  const highestOffer = activeOffers.length > 0
    ? Math.max(...activeOffers.map(o => parseFloat(o.amount)))
    : null;
  
  // Get last sale price
  const lastSale = tradeHistory.length > 0 ? tradeHistory[0] : null;
  const lastSalePrice = lastSale ? parseFloat(lastSale.price) : null;
  
  // Calculate price trend
  let priceTrend: 'up' | 'down' | 'neutral' = 'neutral';
  let priceChange: number | null = null;
  
  if (tradeHistory.length >= 2) {
    const previousSale = tradeHistory[1];
    const previousPrice = parseFloat(previousSale.price);
    const currentPrice = parseFloat(lastSale!.price);
    
    if (currentPrice > previousPrice) {
      priceTrend = 'up';
      priceChange = ((currentPrice - previousPrice) / previousPrice) * 100;
    } else if (currentPrice < previousPrice) {
      priceTrend = 'down';
      priceChange = ((previousPrice - currentPrice) / previousPrice) * 100;
    }
  }
  
  // Calculate average sale price
  const averageSalePrice = tradeHistory.length > 0
    ? tradeHistory.reduce((sum, trade) => sum + parseFloat(trade.price), 0) / tradeHistory.length
    : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Market Data
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Last Sale Price */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <DollarSign className="w-3 h-3" />
              <span>Last Sale</span>
            </div>
            {lastSalePrice !== null ? (
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">{lastSalePrice.toFixed(2)}</span>
                <span className="text-xs text-muted-foreground">{creatorToken.symbol}</span>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">No sales yet</div>
            )}
            {priceTrend !== 'neutral' && priceChange !== null && (
              <div className={`flex items-center gap-1 text-xs ${
                priceTrend === 'up' ? 'text-green-600' : 'text-red-600'
              }`}>
                {priceTrend === 'up' ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                <span>{priceChange.toFixed(1)}%</span>
              </div>
            )}
          </div>

          {/* Highest Offer */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <TrendingUp className="w-3 h-3" />
              <span>Highest Offer</span>
            </div>
            {highestOffer !== null ? (
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">{highestOffer.toFixed(2)}</span>
                <span className="text-xs text-muted-foreground">{creatorToken.symbol}</span>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">No offers</div>
            )}
          </div>

          {/* Number of Offers */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Users className="w-3 h-3" />
              <span>Active Offers</span>
            </div>
            <div className="text-2xl font-bold">{numberOfOffers}</div>
            {numberOfOffers > 0 && (
              <div className="text-xs text-muted-foreground">
                {numberOfOffers === 1 ? '1 bidder' : `${numberOfOffers} bidders`}
              </div>
            )}
          </div>

          {/* Average Price */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Activity className="w-3 h-3" />
              <span>Avg. Price</span>
            </div>
            {averageSalePrice !== null ? (
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">{averageSalePrice.toFixed(2)}</span>
                <span className="text-xs text-muted-foreground">{creatorToken.symbol}</span>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">No data</div>
            )}
            {tradeHistory.length > 0 && (
              <div className="text-xs text-muted-foreground">
                {tradeHistory.length} {tradeHistory.length === 1 ? 'sale' : 'sales'}
              </div>
            )}
          </div>
        </div>

        {/* Price Trend Indicator */}
        {priceTrend !== 'neutral' && priceChange !== null && (
          <div className={`mt-4 p-3 rounded-lg border ${
            priceTrend === 'up' 
              ? 'bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-900' 
              : 'bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-900'
          }`}>
            <div className="flex items-center gap-2">
              {priceTrend === 'up' ? (
                <TrendingUp className="w-4 h-4 text-green-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-600" />
              )}
              <span className={`text-sm font-medium ${
                priceTrend === 'up' ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'
              }`}>
                Price {priceTrend === 'up' ? 'increased' : 'decreased'} by {priceChange.toFixed(1)}% from previous sale
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
