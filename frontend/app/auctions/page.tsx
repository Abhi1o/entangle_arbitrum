'use client';

import React, { useState, useEffect } from 'react';
import { MeetingAuctionService, ParaWalletNotConnectedError } from '@/lib/contract';
import { AuctionList } from '@/components/auction/AuctionList';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { useAccount } from '@getpara/react-sdk';
import ParaWalletModal from '@/components/auth/ParaWalletModal';

export default function AuctionsPage() {
  const [service, setService] = useState<MeetingAuctionService | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showParaModal, setShowParaModal] = useState(false);
  const { toast } = useToast();
  const { isLoggedIn, walletAddress } = useAuth();
  const account = useAccount(); // Get Para account data directly

  useEffect(() => {
    const initService = async () => {
      try {
        const newService = new MeetingAuctionService('FUJI');
        
        // Only initialize if user is logged in and has account data
        if (isLoggedIn && account.isConnected && account.embedded?.wallets && account.embedded.wallets.length > 0) {
          const initialized = await newService.initialize(account);
          setService(newService);
          setIsInitialized(initialized);
          setError(null);
          
          if (initialized) {
            toast({
              title: "Connected to Avalanche Fuji",
              description: "Contract service initialized successfully with Para wallet",
            });
          }
        } else {
          setService(newService);
          setIsInitialized(false);
          setError('Please login with Para wallet to access auctions');
        }
      } catch (err) {
        if (err instanceof ParaWalletNotConnectedError) {
          const newService = new MeetingAuctionService('FUJI');
          setService(newService);
          setIsInitialized(false);
          setError('Para wallet not connected');
          setShowParaModal(true);
        } else {
          const errorMessage = err instanceof Error ? err.message : 'Failed to initialize contract service';
          setError(errorMessage);
          setIsInitialized(false);
          
          toast({
            title: "Connection Failed",
            description: errorMessage,
            variant: "destructive"
          });
        }
      }
    };

    initService();
  }, [isLoggedIn, account.isConnected, account.embedded?.wallets]);

  // Handle Para wallet connection
  const handleParaWalletConnect = () => {
    setShowParaModal(true);
  };

  // Handle modal close
  const handleModalClose = () => {
    setShowParaModal(false);
  };

  // Retry initialization after login
  const retryInitialization = async () => {
    if (!service) return;
    
    try {
      const initialized = await service.initialize(account);
      setIsInitialized(initialized);
      setError(null);
      
      if (initialized) {
        toast({
          title: "Success!",
          description: "Para wallet connected successfully",
        });
      }
    } catch (err) {
      if (err instanceof ParaWalletNotConnectedError) {
        setShowParaModal(true);
      } else {
        setError('Failed to initialize contract service');
      }
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-yellow-600">Login Required</CardTitle>
            <CardDescription>Please login with Para wallet to access auctions</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              You need to login with your Para wallet to view and interact with auctions.
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Para wallet provides seamless authentication and wallet management for the Meeting Auction platform.
            </p>
            <Button 
              onClick={handleParaWalletConnect}
              className="bg-yellow-500 hover:bg-yellow-600 text-black"
            >
              Login with Twitter
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error === 'Para wallet not connected') {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-yellow-600">Para Wallet Not Connected</CardTitle>
            <CardDescription>Please connect your Para wallet to continue</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Your Para wallet is not connected. Please login with Twitter to access the platform.
            </p>
            <div className="flex gap-3">
              <Button 
                onClick={handleParaWalletConnect}
                className="bg-yellow-500 hover:bg-yellow-600 text-black"
              >
                Connect Para Wallet
              </Button>
              <Button 
                onClick={retryInitialization}
                variant="outline"
              >
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Connection Error</CardTitle>
            <CardDescription>Failed to connect to the blockchain</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">{error}</p>
            <p className="text-sm text-gray-500 mb-6">
              Please make sure your Para wallet is properly connected and try again.
            </p>
            <div className="flex gap-3">
              <Button 
                onClick={retryInitialization}
                className="bg-yellow-500 hover:bg-yellow-600 text-black"
              >
                Retry Connection
              </Button>
              <Button 
                onClick={handleParaWalletConnect}
                variant="outline"
              >
                Reconnect Wallet
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isInitialized || !service) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Connecting to Avalanche Fuji testnet...</p>
            <p className="text-sm text-gray-500 mt-2">
              Using Para wallet for blockchain connection
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Meeting Auctions</h1>
        <p className="text-gray-600">
          Bid on exclusive meetings with industry leaders and experts
        </p>
        {walletAddress && (
          <p className="text-sm text-gray-500 mt-2">
            Connected with Para wallet: {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </p>
        )}
      </div>

      <AuctionList service={service} />

      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Contract Information</CardTitle>
            <CardDescription>Your deployed smart contract details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Contract Address</p>
                <p className="font-mono text-xs break-all">
                  0xceBD87246e91C7D70C82D5aE5C196a0028543933
                </p>
              </div>
              <div>
                <p className="text-gray-500">Network</p>
                <p className="font-semibold">Avalanche Fuji Testnet</p>
              </div>
              <div>
                <p className="text-gray-500">Explorer</p>
                <a 
                  href="https://testnet.snowtrace.io/address/0xceBD87246e91C7D70C82D5aE5C196a0028543933"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  View on Snowtrace
                </a>
              </div>
              <div>
                <p className="text-gray-500">Chain ID</p>
                <p className="font-semibold">43113</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Para Wallet Modal */}
      <ParaWalletModal
        isOpen={showParaModal}
        onClose={handleModalClose}
        title="Connect Para Wallet"
        description="Login with Twitter to access the Meeting Auction platform and interact with AVAX contracts"
      />
    </div>
  );
}
