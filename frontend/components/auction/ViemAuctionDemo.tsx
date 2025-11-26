'use client';

import React, { useState, useEffect } from 'react';
import { useViemAuction, type CreateAuctionParams, type BidParams } from '@/hooks/useViemAuction';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { formatEther, parseEther } from 'viem';

export const ViemAuctionDemo: React.FC = () => {
  const {
    service,
    isInitialized,
    isLoading,
    error,
    networkConfig,
    isWalletConnected,
    walletAddress,
    createAuction,
    placeBid,
    endAuction,
    withdrawBid,
    getAuction,
    getActiveAuctions,
    getAuctionCounter,
    account
  } = useViemAuction('ARBITRUM_SEPOLIA');

  // State for demo
  const [auctionId, setAuctionId] = useState<number>(1);
  const [bidAmount, setBidAmount] = useState<string>('0.01');
  const [auctionData, setAuctionData] = useState<any>(null);
  const [activeAuctions, setActiveAuctions] = useState<bigint[]>([]);
  const [auctionCounter, setAuctionCounter] = useState<bigint | null>(null);

  // Create auction form state
  const [createForm, setCreateForm] = useState<CreateAuctionParams>({
    host: '',
    twitterId: '',
    duration: 1000, // 1000 blocks
    reservePrice: '0.1', // 0.1 ETH
    metadataIPFS: 'QmExample...',
    meetingDuration: 30 // 30 minutes
  });

  // Load initial data
  useEffect(() => {
    if (isInitialized && service) {
      loadAuctionData();
      loadActiveAuctions();
      loadAuctionCounter();
    }
  }, [isInitialized, service]);

  // Load auction data
  const loadAuctionData = async () => {
    if (!service) return;
    
    try {
      const data = await getAuction(auctionId);
      setAuctionData(data);
    } catch (err) {
      console.error('Failed to load auction data:', err);
    }
  };

  // Load active auctions
  const loadActiveAuctions = async () => {
    if (!service) return;
    
    try {
      const auctions = await getActiveAuctions(10);
      setActiveAuctions(auctions);
    } catch (err) {
      console.error('Failed to load active auctions:', err);
    }
  };

  // Load auction counter
  const loadAuctionCounter = async () => {
    if (!service) return;
    
    try {
      const counter = await getAuctionCounter();
      setAuctionCounter(counter);
    } catch (err) {
      console.error('Failed to load auction counter:', err);
    }
  };

  // Handle create auction
  const handleCreateAuction = async () => {
    if (!walletAddress) {
      toast.error('Please connect your wallet first');
      return;
    }

    const params: CreateAuctionParams = {
      ...createForm,
      host: walletAddress
    };

    const result = await createAuction(params);
    
    if (result.success) {
      toast.success(`Auction created! TX: ${result.transactionHash}`);
      // Refresh data
      setTimeout(() => {
        loadActiveAuctions();
        loadAuctionCounter();
      }, 2000);
    }
  };

  // Handle place bid
  const handlePlaceBid = async () => {
    const params: BidParams = {
      auctionId,
      bidAmount
    };

    const result = await placeBid(params);
    
    if (result.success) {
      toast.success(`Bid placed! TX: ${result.transactionHash}`);
      // Refresh auction data
      setTimeout(() => {
        loadAuctionData();
      }, 2000);
    }
  };

  // Handle end auction
  const handleEndAuction = async () => {
    const result = await endAuction(auctionId);
    
    if (result.success) {
      toast.success(`Auction ended! TX: ${result.transactionHash}`);
      // Refresh data
      setTimeout(() => {
        loadAuctionData();
        loadActiveAuctions();
      }, 2000);
    }
  };

  // Handle withdraw bid
  const handleWithdrawBid = async () => {
    const result = await withdrawBid(auctionId);
    
    if (result.success) {
      toast.success(`Bid withdrawn! TX: ${result.transactionHash}`);
      // Refresh auction data
      setTimeout(() => {
        loadAuctionData();
      }, 2000);
    }
  };

  if (!isWalletConnected) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle>Viem Auction Demo</CardTitle>
          <CardDescription>
            Connect your Para wallet to interact with the auction contract
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4">
              Please connect your Para wallet to continue
            </p>
            <Badge variant="outline">
              Network: {networkConfig?.chain.name || 'Unknown'}
            </Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle>Viem Auction Demo</CardTitle>
          <CardDescription>
            Interactive demo of auction transactions using viem + Para wallet + Arbitrum Sepolia
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Network</Label>
              <Badge variant="outline" className="mt-1">
                {networkConfig?.chain.name}
              </Badge>
            </div>
            <div>
              <Label>Wallet Address</Label>
              <p className="text-sm text-muted-foreground mt-1 font-mono">
                {walletAddress?.slice(0, 6)}...{walletAddress?.slice(-4)}
              </p>
            </div>
            <div>
              <Label>Status</Label>
              <Badge variant={isInitialized ? "default" : "destructive"} className="mt-1">
                {isInitialized ? "Connected" : "Disconnected"}
              </Badge>
            </div>
          </div>
          
          {error && (
            <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Auction Form */}
      <Card>
        <CardHeader>
          <CardTitle>Create New Auction</CardTitle>
          <CardDescription>
            Create a new auction with your Para wallet
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="twitterId">Twitter ID</Label>
              <Input
                id="twitterId"
                value={createForm.twitterId}
                onChange={(e) => setCreateForm(prev => ({ ...prev, twitterId: e.target.value }))}
                placeholder="@username"
              />
            </div>
            <div>
              <Label htmlFor="reservePrice">Reserve Price (ETH)</Label>
              <Input
                id="reservePrice"
                type="number"
                step="0.01"
                value={createForm.reservePrice}
                onChange={(e) => setCreateForm(prev => ({ ...prev, reservePrice: e.target.value }))}
                placeholder="0.1"
              />
            </div>
            <div>
              <Label htmlFor="duration">Duration (blocks)</Label>
              <Input
                id="duration"
                type="number"
                value={createForm.duration}
                onChange={(e) => setCreateForm(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                placeholder="1000"
              />
            </div>
            <div>
              <Label htmlFor="meetingDuration">Meeting Duration (minutes)</Label>
              <Input
                id="meetingDuration"
                type="number"
                value={createForm.meetingDuration}
                onChange={(e) => setCreateForm(prev => ({ ...prev, meetingDuration: parseInt(e.target.value) }))}
                placeholder="30"
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="metadataIPFS">Metadata IPFS Hash</Label>
              <Input
                id="metadataIPFS"
                value={createForm.metadataIPFS}
                onChange={(e) => setCreateForm(prev => ({ ...prev, metadataIPFS: e.target.value }))}
                placeholder="QmExample..."
              />
            </div>
          </div>
          
          <Button 
            onClick={handleCreateAuction} 
            disabled={isLoading || !isInitialized}
            className="mt-4"
          >
            {isLoading ? "Creating..." : "Create Auction"}
          </Button>
        </CardContent>
      </Card>

      {/* Auction Interaction */}
      <Card>
        <CardHeader>
          <CardTitle>Auction Interaction</CardTitle>
          <CardDescription>
            Interact with existing auctions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="auctionId">Auction ID</Label>
              <Input
                id="auctionId"
                type="number"
                value={auctionId}
                onChange={(e) => setAuctionId(parseInt(e.target.value))}
                placeholder="1"
              />
            </div>
            <div>
              <Label htmlFor="bidAmount">Bid Amount (ETH)</Label>
              <Input
                id="bidAmount"
                type="number"
                step="0.01"
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                placeholder="0.01"
              />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2 mt-4">
            <Button 
              onClick={handlePlaceBid} 
              disabled={isLoading || !isInitialized}
              variant="default"
            >
              {isLoading ? "Placing..." : "Place Bid"}
            </Button>
            <Button 
              onClick={handleEndAuction} 
              disabled={isLoading || !isInitialized}
              variant="secondary"
            >
              {isLoading ? "Ending..." : "End Auction"}
            </Button>
            <Button 
              onClick={handleWithdrawBid} 
              disabled={isLoading || !isInitialized}
              variant="outline"
            >
              {isLoading ? "Withdrawing..." : "Withdraw Bid"}
            </Button>
            <Button 
              onClick={loadAuctionData} 
              disabled={isLoading}
              variant="ghost"
            >
              Refresh Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Auction Data Display */}
      {auctionData && (
        <Card>
          <CardHeader>
            <CardTitle>Auction #{auctionId}</CardTitle>
            <CardDescription>
              Current auction data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Host</Label>
                <p className="text-sm text-muted-foreground font-mono">
                  {auctionData.host}
                </p>
              </div>
              <div>
                <Label>Twitter ID</Label>
                <p className="text-sm text-muted-foreground">
                  {auctionData.hostTwitterId}
                </p>
              </div>
              <div>
                <Label>Reserve Price</Label>
                <p className="text-sm text-muted-foreground">
                  {formatEther(auctionData.reservePrice)} ETH
                </p>
              </div>
              <div>
                <Label>Highest Bid</Label>
                <p className="text-sm text-muted-foreground">
                  {formatEther(auctionData.highestBid)} ETH
                </p>
              </div>
              <div>
                <Label>Highest Bidder</Label>
                <p className="text-sm text-muted-foreground font-mono">
                  {auctionData.highestBidder}
                </p>
              </div>
              <div>
                <Label>Status</Label>
                <Badge variant={auctionData.ended ? "destructive" : "default"}>
                  {auctionData.ended ? "Ended" : "Active"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Contract Statistics</CardTitle>
          <CardDescription>
            Current contract state
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Total Auctions</Label>
              <p className="text-2xl font-bold">
                {auctionCounter?.toString() || '0'}
              </p>
            </div>
            <div>
              <Label>Active Auctions</Label>
              <p className="text-2xl font-bold">
                {activeAuctions.length}
              </p>
            </div>
          </div>
          
          {activeAuctions.length > 0 && (
            <div className="mt-4">
              <Label>Active Auction IDs</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {activeAuctions.map((id) => (
                  <Badge 
                    key={id.toString()} 
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => setAuctionId(Number(id))}
                  >
                    #{id.toString()}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
