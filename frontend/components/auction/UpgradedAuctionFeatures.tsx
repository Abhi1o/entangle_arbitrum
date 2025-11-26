'use client';

import React, { useState, useEffect } from 'react';
import { useContractService, useExpiredAuctions, usePendingReturns, useAuctionValidation } from '@/lib/contract';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle, XCircle, RefreshCw, DollarSign } from 'lucide-react';

/**
 * Component demonstrating the upgraded auction contract features
 */
export function UpgradedAuctionFeatures() {
  const { service, isInitialized } = useContractService();
  const { processExpiredAuctions, isProcessing, error: expiredError } = useExpiredAuctions();
  const { 
    pendingReturns, 
    fetchPendingReturns, 
    withdrawAllReturns, 
    isLoading, 
    isWithdrawing, 
    error: pendingError 
  } = usePendingReturns();
  const { 
    validation, 
    validateAuction, 
    isValidating, 
    error: validationError 
  } = useAuctionValidation();

  const [twitterId, setTwitterId] = useState('');
  const [auctionIds, setAuctionIds] = useState('');
  const [userAddress, setUserAddress] = useState('');

  // Auto-fetch pending returns when user address is available
  useEffect(() => {
    if (service?.getWalletAddress() && isInitialized) {
      setUserAddress(service.getWalletAddress()!);
      fetchPendingReturns(service.getWalletAddress()!);
    }
  }, [service, isInitialized, fetchPendingReturns]);

  const handleValidateAuction = async () => {
    if (!twitterId.trim()) return;
    await validateAuction(twitterId);
  };

  const handleProcessExpiredAuctions = async () => {
    if (!auctionIds.trim()) return;
    const ids = auctionIds.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
    if (ids.length === 0) return;
    await processExpiredAuctions(ids);
  };

  const handleWithdrawReturns = async () => {
    await withdrawAllReturns();
  };

  const handleRefreshPendingReturns = async () => {
    if (userAddress) {
      await fetchPendingReturns(userAddress);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">🚀 Upgraded Auction Features</h2>
        <p className="text-gray-400">Test the new contract features with automatic refunds and enhanced functionality</p>
      </div>

      {/* Service Status */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Contract Service Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-gray-300">Initialized</Label>
              <Badge variant={isInitialized ? "default" : "destructive"}>
                {isInitialized ? "Yes" : "No"}
              </Badge>
            </div>
            <div>
              <Label className="text-gray-300">Network</Label>
              <Badge variant="outline">Arbitrum Sepolia Testnet</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Auction Validation */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-blue-500" />
            Auction Validation
          </CardTitle>
          <CardDescription className="text-gray-400">
            Check if a Twitter ID can create more auctions (max 3 at a time)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Enter Twitter ID (e.g., @username)"
              value={twitterId}
              onChange={(e) => setTwitterId(e.target.value)}
              className="bg-gray-800 border-gray-600 text-white"
            />
            <Button 
              onClick={handleValidateAuction}
              disabled={isValidating || !twitterId.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isValidating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Validate"}
            </Button>
          </div>

          {validation && (
            <Alert className={validation.canCreate ? "border-green-500" : "border-red-500"}>
              <AlertDescription className="text-white">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <strong>Can Create:</strong> {validation.canCreate ? "Yes" : "No"}
                  </div>
                  <div>
                    <strong>Current Count:</strong> {validation.currentCount}
                  </div>
                  <div>
                    <strong>Max Limit:</strong> {validation.maxLimit}
                  </div>
                  <div>
                    <strong>Remaining:</strong> {validation.remaining}
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {validationError && (
            <Alert className="border-red-500">
              <XCircle className="h-4 w-4" />
              <AlertDescription className="text-red-400">
                {validationError}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Pending Returns */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-500" />
            Pending Returns
          </CardTitle>
          <CardDescription className="text-gray-400">
            View and withdraw pending refunds from auctions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button 
              onClick={handleRefreshPendingReturns}
              disabled={isLoading || !userAddress}
              variant="outline"
              className="border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
            </Button>
            <Button 
              onClick={handleWithdrawReturns}
              disabled={isWithdrawing || !pendingReturns || parseFloat(pendingReturns.totalAmount) === 0}
              className="bg-green-600 hover:bg-green-700"
            >
              {isWithdrawing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Withdraw All"}
            </Button>
          </div>

          {pendingReturns && (
            <div className="space-y-2">
              <div className="flex justify-between items-center p-3 bg-gray-800 rounded-lg">
                <span className="text-gray-300">Total Pending:</span>
                <span className="text-white font-bold">{pendingReturns.totalAmount} AVAX</span>
              </div>
              
              {pendingReturns.auctionIds.length > 0 && (
                <div className="space-y-1">
                  <Label className="text-gray-300">Individual Returns:</Label>
                  {pendingReturns.auctionIds.map((auctionId, index) => (
                    <div key={auctionId} className="flex justify-between items-center p-2 bg-gray-800 rounded text-sm">
                      <span className="text-gray-300">Auction #{auctionId}</span>
                      <span className="text-white">{pendingReturns.amounts[index]} AVAX</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {pendingError && (
            <Alert className="border-red-500">
              <XCircle className="h-4 w-4" />
              <AlertDescription className="text-red-400">
                {pendingError}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Process Expired Auctions */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-orange-500" />
            Process Expired Auctions
          </CardTitle>
          <CardDescription className="text-gray-400">
            Manually trigger the ending of expired auctions (triggers automatic refunds)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Enter auction IDs (comma-separated, e.g., 1,2,3)"
              value={auctionIds}
              onChange={(e) => setAuctionIds(e.target.value)}
              className="bg-gray-800 border-gray-600 text-white"
            />
            <Button 
              onClick={handleProcessExpiredAuctions}
              disabled={isProcessing || !auctionIds.trim()}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Process"}
            </Button>
          </div>

          {expiredError && (
            <Alert className="border-red-500">
              <XCircle className="h-4 w-4" />
              <AlertDescription className="text-red-400">
                {expiredError}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Feature Summary */}
      <Card className="bg-gradient-to-r from-blue-900 to-purple-900 border-blue-500">
        <CardHeader>
          <CardTitle className="text-white">✨ New Features Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle className="h-4 w-4" />
                <span>Automatic refunds on auction end</span>
              </div>
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle className="h-4 w-4" />
                <span>Twitter ID auction limit tracking</span>
              </div>
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle className="h-4 w-4" />
                <span>Bulk pending returns withdrawal</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle className="h-4 w-4" />
                <span>Expired auction processing</span>
              </div>
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle className="h-4 w-4" />
                <span>Enhanced error handling</span>
              </div>
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle className="h-4 w-4" />
                <span>Gas limit protection</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

