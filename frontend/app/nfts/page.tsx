'use client';

import React, { useState, useEffect } from 'react';
import { MeetingAuctionService, ParaWalletError } from '@/lib/contract';
import { NFTList } from '@/components/nft/NFTList';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { useAccount } from '@getpara/react-sdk';
import { Gift, Wallet, ExternalLink } from 'lucide-react';

export default function NFTsPage() {
  const [service, setService] = useState<MeetingAuctionService | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userAddress, setUserAddress] = useState<string>('');
  const { toast } = useToast();
  const { isLoggedIn } = useAuth();
  const account = useAccount();

  useEffect(() => {
    const initService = async () => {
      const newService = new MeetingAuctionService('FUJI');
      
      try {
        // Only initialize if user is logged in and has account data
        if (isLoggedIn && account.isConnected && account.embedded?.wallets && account.embedded.wallets.length > 0) {
          const initialized = await newService.initialize({
            accountData: account,
            paraClient: undefined // This page doesn't have Para client
          });
          setService(newService);
          setIsInitialized(initialized);
          setError(null);
          
          if (initialized) {
            // Get current user address from Para wallet
            const address = newService.getWalletAddress();
            if (address) {
              setUserAddress(address);
            }
            
            toast({
              title: "Connected to Avalanche Fuji",
              description: "NFT service initialized successfully with Para wallet",
            });
          }
        } else {
          setService(newService);
          setIsInitialized(false);
          setError('Please login with Para wallet to access NFTs');
        }
      } catch (err) {
        if (err instanceof ParaWalletError) {
          setService(newService);
          setIsInitialized(false);
          setError('Para wallet not connected');
        } else {
          const errorMessage = err instanceof Error ? err.message : 'Failed to initialize NFT service';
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

  if (!isLoggedIn) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-yellow-600">Login Required</CardTitle>
            <CardDescription>Please login with Para wallet to access NFTs</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              You need to login with your Para wallet to view and manage your NFTs.
            </p>
            <p className="text-sm text-gray-500">
              Para wallet provides seamless authentication and wallet management for the Meeting Auction platform.
            </p>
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
            <p className="text-sm text-gray-500">
              Para wallet provides seamless authentication and wallet management for the Meeting Auction platform.
            </p>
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
            <p className="text-sm text-gray-500">
              Please make sure your Para wallet is properly connected and try again.
            </p>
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
        <h1 className="text-3xl font-bold mb-2">My NFTs</h1>
        <p className="text-gray-600">
          View and manage your Meeting Auction NFTs
        </p>
        {userAddress && (
          <p className="text-sm text-gray-500 mt-2">
            Connected with Para wallet: {userAddress.slice(0, 6)}...{userAddress.slice(-4)}
          </p>
        )}
      </div>

      <NFTList service={service} />

      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>NFT Information</CardTitle>
            <CardDescription>Your Meeting Auction NFT details</CardDescription>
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
    </div>
  );
}
