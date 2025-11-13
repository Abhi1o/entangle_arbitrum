'use client';

/**
 * Marketplace Monitoring Dashboard
 * 
 * Admin dashboard for viewing marketplace metrics, performance data,
 * and user feedback in real-time.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  getMonitoringService, 
  type MarketplaceMetrics,
  type GasOptimizationSuggestion 
} from '@/lib/marketplace-monitoring';

export function MarketplaceMonitoringDashboard() {
  const [metrics, setMetrics] = useState<MarketplaceMetrics | null>(null);
  const [gasOptimizations, setGasOptimizations] = useState<GasOptimizationSuggestion[]>([]);
  const [eventCounts, setEventCounts] = useState<Record<string, number>>({});
  const [avgRating, setAvgRating] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMetrics();
    
    // Refresh metrics every minute
    const interval = setInterval(loadMetrics, 60000);
    
    return () => clearInterval(interval);
  }, []);

  const loadMetrics = () => {
    try {
      const service = getMonitoringService();
      setMetrics(service.getMetrics(true));
      setGasOptimizations(service.getGasOptimizationSuggestions());
      setEventCounts(service.getEventCounts(24 * 60 * 60 * 1000)); // Last 24h
      setAvgRating(service.getAverageRating());
      setLoading(false);
    } catch (error) {
      console.error('Failed to load metrics:', error);
      setLoading(false);
    }
  };

  const downloadReport = () => {
    const service = getMonitoringService();
    const report = service.generateReport();
    
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marketplace-report-${new Date().toISOString()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportData = () => {
    const service = getMonitoringService();
    const data = service.exportMetrics();
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marketplace-metrics-${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading metrics...</p>
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">No metrics available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Marketplace Monitoring</h1>
          <p className="text-muted-foreground">Real-time performance and metrics dashboard</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadMetrics} variant="outline">
            Refresh
          </Button>
          <Button onClick={downloadReport} variant="outline">
            Download Report
          </Button>
          <Button onClick={exportData}>
            Export Data
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Volume
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalVolume}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {metrics.last24hVolume} in last 24h
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Trades
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalTrades}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {metrics.last24hTrades} in last 24h
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Success Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.transactionSuccessRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Transaction success
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg Gas Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.avgGasCost} AVAX</div>
            <p className="text-xs text-muted-foreground mt-1">
              Per transaction
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Trading Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Trading Activity</CardTitle>
            <CardDescription>Current marketplace state</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Active Listings</span>
              <span className="text-lg font-semibold">{metrics.activeListings}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Active Offers</span>
              <span className="text-lg font-semibold">{metrics.activeOffers}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Unique Traders</span>
              <span className="text-lg font-semibold">{metrics.uniqueTraders}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Avg Trade Price</span>
              <span className="text-lg font-semibold">{metrics.avgTradePrice}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue Metrics</CardTitle>
            <CardDescription>Platform fees and earnings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Total Fees Collected</span>
              <span className="text-lg font-semibold">{metrics.totalFees}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">7-Day Volume</span>
              <span className="text-lg font-semibold">{metrics.last7dVolume}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">7-Day Trades</span>
              <span className="text-lg font-semibold">{metrics.last7dTrades}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Event Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Event Activity (Last 24h)</CardTitle>
          <CardDescription>Blockchain events tracked</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(eventCounts).map(([event, count]) => (
              <div key={event} className="text-center p-4 bg-muted rounded-lg">
                <div className="text-2xl font-bold">{count}</div>
                <div className="text-xs text-muted-foreground mt-1">{event}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Gas Optimizations */}
      {gasOptimizations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Gas Optimization Suggestions</CardTitle>
            <CardDescription>Recommendations to reduce transaction costs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {gasOptimizations.map((opt, index) => (
                <div 
                  key={index} 
                  className={`p-4 rounded-lg border ${
                    opt.priority === 'high' 
                      ? 'border-red-500 bg-red-50 dark:bg-red-950' 
                      : opt.priority === 'medium'
                      ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950'
                      : 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-semibold">{opt.operation}</h4>
                      <p className="text-sm text-muted-foreground">
                        Current avg: {opt.currentAvgGas} AVAX
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded ${
                      opt.priority === 'high' 
                        ? 'bg-red-500 text-white' 
                        : opt.priority === 'medium'
                        ? 'bg-yellow-500 text-white'
                        : 'bg-blue-500 text-white'
                    }`}>
                      {opt.priority}
                    </span>
                  </div>
                  <p className="text-sm mb-2">{opt.suggestedOptimization}</p>
                  <p className="text-sm font-semibold text-green-600 dark:text-green-400">
                    Potential savings: {opt.potentialSavings}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* User Feedback */}
      {avgRating > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>User Feedback</CardTitle>
            <CardDescription>User satisfaction metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="text-4xl font-bold">{avgRating.toFixed(1)}</div>
                <div className="text-sm text-muted-foreground">Average Rating</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span 
                      key={star}
                      className={`text-2xl ${
                        star <= Math.round(avgRating) 
                          ? 'text-yellow-500' 
                          : 'text-gray-300'
                      }`}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default MarketplaceMonitoringDashboard;
