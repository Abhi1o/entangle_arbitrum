"use client";

import { useState } from 'react';
import { useAccount, useSignTransaction } from '@getpara/react-sdk';
import { MeetingAuctionService, ParaWalletError, ViemAuctionError, TransactionError } from '@/lib/contract';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export function ParaTransactionTest() {
  const account = useAccount();
  const { signTransactionAsync, isPending, error: signError } = useSignTransaction();
  const [service, setService] = useState<MeetingAuctionService | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addResult = (message: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const initializeService = async () => {
    try {
      setIsLoading(true);
      addResult('🔄 Initializing Para wallet service...');
      
      if (!account.isConnected || !account.embedded?.wallets?.length) {
        throw new Error('Para wallet not connected');
      }

      const newService = new MeetingAuctionService('FUJI');
      const signHook = { signTransactionAsync, isPending, error: signError };
      
      const initialized = await newService.initialize(account, signHook);
      setService(newService);
      setIsInitialized(initialized);
      
      if (initialized) {
        addResult('✅ Service initialized successfully');
        addResult(`👤 Wallet: ${account.embedded.wallets[0].address}`);
        addResult(`🔗 Network: Avalanche Fuji`);
      } else {
        addResult('❌ Service initialization failed');
      }
    } catch (error) {
      addResult(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testCreateAuction = async () => {
    if (!service || !isInitialized) {
      toast.error('Service not initialized');
      return;
    }

    try {
      setIsLoading(true);
      addResult('🚀 Testing auction creation...');
      
      const hostAddress = account.embedded!.wallets![0].address;
      const twitterId = `test_${Date.now()}`;
      const duration = BigInt(100); // 100 blocks
      const reservePrice = '0.01'; // 0.01 AVAX
      const metadataIPFS = 'QmTestMetadata123';
      const meetingDuration = BigInt(30); // 30 minutes

      addResult(`📋 Parameters:`);
      addResult(`   Host: ${hostAddress}`);
      addResult(`   Twitter ID: ${twitterId}`);
      addResult(`   Duration: ${duration} blocks`);
      addResult(`   Reserve Price: ${reservePrice} AVAX`);
      addResult(`   Meeting Duration: ${meetingDuration} minutes`);

      const result = await service.createAuction({
        host: hostAddress as `0x${string}`,
        twitterId,
        duration,
        reservePrice,
        metadataIPFS,
        meetingDuration
      });

      addResult('✅ Auction created successfully!');
      addResult(`🎉 Transaction Hash: ${result.transactionHash}`);
      addResult(`⛽ Gas Used: ${result.gasUsed}`);
      
      toast.success('Auction created successfully!');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      addResult(`❌ Auction creation failed: ${errorMessage}`);
      
      if (error instanceof ParaWalletError) {
        toast.error(`Para Wallet Error: ${error.message}`);
      } else if (error instanceof TransactionError) {
        toast.error(`Transaction Error: ${error.message}`);
      } else {
        toast.error('Failed to create auction');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const testPlaceBid = async () => {
    if (!service || !isInitialized) {
      toast.error('Service not initialized');
      return;
    }

    try {
      setIsLoading(true);
      addResult('🚀 Testing bid placement...');
      
      // First, get active auctions
      const activeAuctions = await service.getActiveAuctions(BigInt(1)) as bigint[];
      if (activeAuctions.length === 0) {
        addResult('❌ No active auctions found to bid on');
        toast.error('No active auctions available');
        return;
      }

      const auctionId = activeAuctions[0];
      const bidAmount = '0.02'; // 0.02 AVAX

      addResult(`📋 Bid Parameters:`);
      addResult(`   Auction ID: ${auctionId}`);
      addResult(`   Bid Amount: ${bidAmount} AVAX`);

      const result = await service.placeBid(auctionId, bidAmount);

      addResult('✅ Bid placed successfully!');
      addResult(`🎉 Transaction Hash: ${result.transactionHash}`);
      addResult(`⛽ Gas Used: ${result.gasUsed}`);
      
      toast.success('Bid placed successfully!');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      addResult(`❌ Bid placement failed: ${errorMessage}`);
      
      if (error instanceof ParaWalletError) {
        toast.error(`Para Wallet Error: ${error.message}`);
      } else if (error instanceof TransactionError) {
        toast.error(`Transaction Error: ${error.message}`);
      } else {
        toast.error('Failed to place bid');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  if (!account.isConnected) {
    return (
      <div className="p-4 border rounded-lg bg-yellow-50 border-yellow-200">
        <h3 className="font-bold text-yellow-800 mb-2">⚠️ Para Wallet Required</h3>
        <p className="text-yellow-700">Please connect your Para wallet to test transactions.</p>
      </div>
    );
  }

  return (
    <div className="p-6 border rounded-lg bg-gray-50">
      <h3 className="font-bold text-lg mb-4">🧪 Para Wallet Transaction Test</h3>
      
      {/* Connection Status */}
      <div className="mb-4 p-3 bg-white rounded border">
        <h4 className="font-semibold mb-2">Connection Status</h4>
        <div className="text-sm space-y-1">
          <div>Para Connected: <span className={account.isConnected ? 'text-green-600' : 'text-red-600'}>
            {account.isConnected ? '✅ Yes' : '❌ No'}
          </span></div>
          <div>Wallets: <span className="text-blue-600">
            {account.embedded?.wallets?.length || 0}
          </span></div>
          <div>Service Initialized: <span className={isInitialized ? 'text-green-600' : 'text-red-600'}>
            {isInitialized ? '✅ Yes' : '❌ No'}
          </span></div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Button 
          onClick={initializeService} 
          disabled={isLoading}
          variant="outline"
        >
          {isLoading ? '🔄 Initializing...' : '🔧 Initialize Service'}
        </Button>
        
        <Button 
          onClick={testCreateAuction} 
          disabled={!isInitialized || isLoading}
          className="bg-blue-600 hover:bg-blue-700"
        >
          {isLoading ? '🔄 Creating...' : '📝 Test Create Auction'}
        </Button>
        
        <Button 
          onClick={testPlaceBid} 
          disabled={!isInitialized || isLoading}
          className="bg-green-600 hover:bg-green-700"
        >
          {isLoading ? '🔄 Bidding...' : '💰 Test Place Bid'}
        </Button>
        
        <Button 
          onClick={clearResults} 
          variant="outline"
        >
          🗑️ Clear Results
        </Button>
      </div>

      {/* Test Results */}
      <div className="bg-black text-green-400 p-4 rounded font-mono text-sm max-h-80 overflow-y-auto">
        <div className="font-bold mb-2">📊 Test Results:</div>
        {testResults.length === 0 ? (
          <div className="text-gray-500">No tests run yet...</div>
        ) : (
          testResults.map((result, index) => (
            <div key={index} className="mb-1">{result}</div>
          ))
        )}
      </div>
    </div>
  );
}
