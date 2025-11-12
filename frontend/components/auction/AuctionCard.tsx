'use client';

import React, { useState, useEffect, useCallback, memo } from 'react';
import { formatEther } from 'viem';
import { MeetingAuctionService } from '@/lib/contract';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { RefreshCw } from 'lucide-react';

interface AuctionCardProps {
  auctionId: number;
  service: MeetingAuctionService;
  onUpdate?: () => void;
}

// Memoize component to prevent unnecessary re-renders
// Requirement: 7.2 - Add React.memo to expensive components
export const AuctionCard: React.FC<AuctionCardProps> = memo(({ auctionId, service, onUpdate }) => {
  const [auction, setAuction] = useState<any>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingReturn, setPendingReturn] = useState('0');
  const [currentUser, setCurrentUser] = useState<string>('');
  const { toast } = useToast();

  // Memoize functions to prevent recreation
  // Requirement: 7.2 - Optimize with useCallback
  const getCurrentUser = useCallback(async () => {
    // Only run on client side to prevent hydration mismatches
    if (typeof window !== 'undefined' && window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' }) as string[];
        if (accounts && accounts.length > 0) {
          setCurrentUser(accounts[0]);
        }
      } catch (error) {
        console.error('Error getting current user:', error);
      }
    }
  }, []);

  const loadAuction = useCallback(async () => {
    try {
      const auctionData = await service.getAuction(BigInt(auctionId));
      setAuction(auctionData);
      
      // Get pending return for current user
      if (currentUser) {
        const pending = await service.getPendingReturn(BigInt(auctionId), currentUser as `0x${string}`);
        setPendingReturn(formatEther(pending as bigint));
      }
    } catch (error) {
      console.error('Error loading auction:', error);
    }
  }, [auctionId, currentUser, service]);

  // Effect with optimized dependencies
  // Requirement: 7.4 - Optimize dependency arrays
  useEffect(() => {
    loadAuction();
    getCurrentUser();
  }, [loadAuction, getCurrentUser]);

  const placeBid = useCallback(async () => {
    if (!bidAmount || parseFloat(bidAmount) <= 0) {
      toast({
        title: "Invalid bid amount",
        description: "Please enter a valid bid amount",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // Direct contract call - user signs transaction
      const tx = await service.placeBid(BigInt(auctionId), bidAmount);
      toast({
        title: "Bid placed successfully!",
        description: `Transaction: ${tx.transactionHash}`,
      });
      setBidAmount('');
      loadAuction();
      onUpdate?.();
    } catch (error: any) {
      console.error('Bid failed:', error);
      
      // Handle specific error cases
      if (error.message.includes('Auction ended')) {
        toast({
          title: "Auction Already Ended",
          description: "This auction has already ended. Please refresh the page to see the latest status.",
          variant: "destructive"
        });
        // Refresh auction data to show correct status
        loadAuction();
      } else if (error.message.includes('insufficient funds')) {
        toast({
          title: "Insufficient Funds",
          description: "You don't have enough AVAX to place this bid.",
          variant: "destructive"
        });
      } else if (error.message.includes('user rejected')) {
        toast({
          title: "Transaction Cancelled",
          description: "You cancelled the transaction.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Bid failed",
          description: error.message || "Failed to place bid",
          variant: "destructive"
        });
      }
    } finally {
      setLoading(false);
    }
  }, [auctionId, bidAmount, service, toast, loadAuction, onUpdate]);

  const withdrawBid = useCallback(async () => {
    setLoading(true);
    try {
      const tx = await service.withdrawBid(BigInt(auctionId));
      toast({
        title: "Withdrawal successful!",
        description: `Transaction: ${tx.transactionHash}`,
      });
      loadAuction();
      onUpdate?.();
    } catch (error: any) {
      toast({
        title: "Withdrawal failed",
        description: error.message || "Failed to withdraw bid",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [auctionId, service, toast, loadAuction, onUpdate]);

  const endAuction = useCallback(async () => {
    setLoading(true);
    try {
      // Direct contract call - host signs transaction
      const tx = await service.endAuction(BigInt(auctionId));
      toast({
        title: "Auction ended successfully!",
        description: `Transaction: ${tx.transactionHash}`,
      });
      loadAuction();
      onUpdate?.();
    } catch (error: any) {
      toast({
        title: "Failed to end auction",
        description: error.message || "Failed to end auction",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [auctionId, service, toast, loadAuction, onUpdate]);

  if (!auction) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Use the auction's ended status from the contract
  const isActive = !auction.ended;
  const currentBid = formatEther(auction.highestBid as bigint);
  const reservePrice = formatEther(auction.reservePrice as bigint);
  const isHost = currentUser.toLowerCase() === auction.host.toLowerCase();

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Auction #{auctionId}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadAuction}
              disabled={loading}
              className="p-1 h-6 w-6"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <Badge variant={isActive ? "default" : "secondary"}>
            {isActive ? "Active" : "Ended"}
          </Badge>
        </CardTitle>
        <CardDescription>
          Host: {auction.host.slice(0, 6)}...{auction.host.slice(-4)}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Reserve Price</p>
            <p className="font-semibold">{reservePrice} AVAX</p>
          </div>
          <div>
            <p className="text-gray-500">Current Bid</p>
            <p className="font-semibold">{currentBid} AVAX</p>
          </div>
          <div>
            <p className="text-gray-500">Duration</p>
            <p className="font-semibold">{auction.duration.toString()} min</p>
          </div>
          <div>
            <p className="text-gray-500">Twitter ID</p>
            <p className="font-semibold">{auction.hostTwitterId}</p>
          </div>
        </div>

        {isActive && !isHost && (
          <div className="space-y-2">
            <Input
              type="number"
              placeholder="Bid amount (AVAX)"
              value={bidAmount}
              onChange={(e) => setBidAmount(e.target.value)}
              step="0.01"
              min="0"
            />
            <Button 
              onClick={placeBid} 
              disabled={loading}
              className="w-full"
            >
              {loading ? "Placing Bid..." : "Place Bid"}
            </Button>
          </div>
        )}

        {parseFloat(pendingReturn) > 0 && (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              Pending return: {pendingReturn} AVAX
            </p>
            <Button 
              onClick={withdrawBid} 
              disabled={loading}
              variant="outline"
              className="w-full"
            >
              {loading ? "Withdrawing..." : "Withdraw Bid"}
            </Button>
          </div>
        )}

        {isActive && isHost && (
          <Button 
            onClick={endAuction} 
            disabled={loading}
            variant="destructive"
            className="w-full"
          >
            {loading ? "Ending..." : "End Auction"}
          </Button>
        )}

        {!isActive && auction.highestBidder !== '0x0000000000000000000000000000000000000000' && (
          <div className="p-3 bg-green-50 rounded-lg">
            <p className="text-sm font-semibold text-green-800">
              Winner: {auction.highestBidder.slice(0, 6)}...{auction.highestBidder.slice(-4)}
            </p>
            <p className="text-sm text-green-600">
              Winning bid: {currentBid} AVAX
            </p>
            {auction.nftTokenId && auction.nftTokenId.toNumber() > 0 && (
              <div className="mt-2 p-2 bg-blue-50 rounded border border-blue-200">
                <p className="text-xs text-blue-800 font-semibold">
                  🎫 NFT Token ID: #{auction.nftTokenId.toString()}
                </p>
                <p className="text-xs text-blue-600">
                  Meeting access NFT has been minted
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
});

// Add display name for debugging
// Requirement: 7.2 - React.memo for expensive components
AuctionCard.displayName = 'AuctionCard';
