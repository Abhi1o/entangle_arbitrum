"use client";

import React, { useState, useEffect, useCallback, memo } from 'react';
import { AuctionCard } from '@/components/auction/AuctionCard';
import { AuctionData } from '@/lib/api-service';
import { useAuctionApi } from '@/lib/api-service';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AuctionGridProps {
  className?: string;
  showUserAuctions?: boolean;
}

// Memoize component to prevent unnecessary re-renders
// Requirement: 7.2 - Add React.memo to expensive components
export const AuctionGrid: React.FC<AuctionGridProps> = memo(({
  className = "",
  showUserAuctions = false
}) => {
  const [auctions, setAuctions] = useState<AuctionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { getActiveAuctions, getUserAuctions } = useAuctionApi();

  // Memoize fetch function to prevent recreation
  // Requirement: 7.2 - Optimize with useCallback
  const fetchAuctions = useCallback(async () => {
    try {
      setError(null);
      const result = showUserAuctions ? await getUserAuctions() : await getActiveAuctions();
      
      if (result?.success && result.auctions) {
        setAuctions(result.auctions);
      } else {
        setError(result?.error || 'Failed to load auctions');
      }
    } catch (err) {
      setError('Failed to load auctions');
      console.error('Error fetching auctions:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showUserAuctions, getActiveAuctions, getUserAuctions]); // Optimized dependencies

  // Memoize handlers to prevent recreation
  // Requirement: 7.2 - Optimize with useCallback
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAuctions();
  }, [fetchAuctions]);

  const handlePlaceBid = useCallback((auctionId: string) => {
    console.log('Place bid for auction:', auctionId);
    // TODO: Implement bid placement logic
  }, []);

  const handleViewDetails = useCallback((auctionId: string) => {
    console.log('View details for auction:', auctionId);
    // TODO: Navigate to auction details page
  }, []);

  // Optimized effect with proper dependencies
  // Requirement: 7.4 - Optimize dependency arrays
  useEffect(() => {
    fetchAuctions();
  }, [fetchAuctions]);

  if (loading) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">
            {showUserAuctions ? 'My Auctions' : 'Live Auctions'}
          </h2>
          <Skeleton className="h-10 w-24" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="space-y-4">
              <Skeleton className="h-48 w-full rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">
            {showUserAuctions ? 'My Auctions' : 'Live Auctions'}
          </h2>
        </div>
        
        <Alert className="border-red-500 bg-red-500/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-red-400">
            {error}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (auctions.length === 0) {
    return (
      <div className={`space-y-6 ${className}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">
            {showUserAuctions ? 'My Auctions' : 'Live Auctions'}
          </h2>
          <Button
            onClick={handleRefresh}
            variant="outline"
            size="sm"
            className="text-gray-400 border-gray-600 hover:text-white hover:border-gray-500"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        
        <div className="text-center py-12">
          <div className="text-gray-400 text-lg mb-2">
            {showUserAuctions ? 'No auctions created yet' : 'No live auctions available'}
          </div>
          <p className="text-gray-500 text-sm">
            {showUserAuctions 
              ? 'Create your first auction to get started' 
              : 'Check back later for new auctions'
            }
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">
          {showUserAuctions ? 'My Auctions' : 'Live Auctions'}
        </h2>
        <Button
          onClick={handleRefresh}
          variant="outline"
          size="sm"
          className="text-gray-400 border-gray-600 hover:text-white hover:border-gray-500"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
       
      </div>
    </div>
  );
});

// Add display name for debugging
// Requirement: 7.2 - React.memo for expensive components
AuctionGrid.displayName = 'AuctionGrid';

export default AuctionGrid;

