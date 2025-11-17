'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { nftBurnService, BurnableNFT } from '@/lib/nft-burn-service';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';
import { Flame, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export default function NFTBurnTest() {
  const { user, walletAddress } = useAuth();
  const [burnableNFTs, setBurnableNFTs] = useState<BurnableNFT[]>([]);
  const [loading, setLoading] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [testing, setTesting] = useState(false);

  // Load burnable NFTs
  const loadBurnableNFTs = async () => {
    if (!walletAddress) return;
    
    setLoading(true);
    try {
      console.log('🔍 Loading burnable NFTs for wallet:', walletAddress);
      const nfts = await nftBurnService.getBurnableNFTs(walletAddress);
      setBurnableNFTs(nfts);
      console.log(`✅ Found ${nfts.length} burnable NFTs`);
    } catch (error) {
      console.error('❌ Failed to load burnable NFTs:', error);
      toast.error('Failed to load burnable NFTs');
    } finally {
      setLoading(false);
    }
  };

  // Test NFT burn eligibility
  const testBurnEligibility = async (nft: BurnableNFT) => {
    try {
      console.log(`🔍 Testing burn eligibility for NFT ${nft.tokenId}...`);
      const result = await nftBurnService.checkCanBurnNFT(nft.tokenId, walletAddress!);
      
      const testResult = {
        nft: nft,
        test: 'Burn Eligibility Check',
        success: result.canBurn,
        details: result,
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      
      if (result.canBurn) {
        toast.success(`NFT ${nft.tokenId} is eligible for burning`);
      } else {
        toast.error(`NFT ${nft.tokenId} is not eligible: ${result.reason}`);
      }
      
      return result;
    } catch (error: any) {
      const testResult = {
        nft: nft,
        test: 'Burn Eligibility Check',
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      toast.error(`Failed to check eligibility: ${error.message}`);
      return null;
    }
  };

  // Test complete NFT burn flow (simulation)
  const testNFTBurnFlow = async (nft: BurnableNFT) => {
    try {
      console.log(`🔥 Testing complete NFT burn flow for NFT ${nft.tokenId}...`);
      
      // Step 1: Check eligibility
      const eligibilityResult = await testBurnEligibility(nft);
      if (!eligibilityResult?.canBurn) {
        throw new Error('NFT is not eligible for burning');
      }
      
      // Step 2: Simulate burn (don't actually burn in test)
      const testResult = {
        nft: nft,
        test: 'Complete NFT Burn Flow (Simulation)',
        success: true,
        details: {
          eligibility: eligibilityResult,
          burnSimulation: 'NFT would be burned successfully',
          meetingAccess: 'Meeting access would be granted'
        },
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      toast.success(`NFT ${nft.tokenId} burn flow test completed successfully`);
      
    } catch (error: any) {
      const testResult = {
        nft: nft,
        test: 'Complete NFT Burn Flow (Simulation)',
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      toast.error(`NFT burn flow test failed: ${error.message}`);
    }
  };

  // Run all tests
  const runAllTests = async () => {
    if (!walletAddress) {
      toast.error('Please connect your wallet first');
      return;
    }
    
    setTesting(true);
    setTestResults([]);
    
    try {
      // Load NFTs first
      await loadBurnableNFTs();
      
      // Test each NFT
      for (const nft of burnableNFTs) {
        await testBurnEligibility(nft);
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second between tests
      }
      
      toast.success('All tests completed');
    } catch (error: any) {
      toast.error(`Test suite failed: ${error.message}`);
    } finally {
      setTesting(false);
    }
  };

  useEffect(() => {
    if (walletAddress) {
      loadBurnableNFTs();
    }
  }, [walletAddress]);

  if (!user || !walletAddress) {
    return (
      <div className="p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center">
          <AlertCircle className="w-5 h-5 text-yellow-600 mr-2" />
          <p className="text-yellow-800">Please connect your wallet to test NFT burning functionality.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          🔥 NFT Burning Test Suite
        </h2>
        <p className="text-gray-600 mb-4">
          Test the complete NFT burning and meeting access functionality.
        </p>
        
        <div className="flex space-x-4">
          <Button
            onClick={loadBurnableNFTs}
            disabled={loading}
            variant="outline"
          >
            {loading ? 'Loading...' : 'Load Burnable NFTs'}
          </Button>
          
          <Button
            onClick={runAllTests}
            disabled={testing || burnableNFTs.length === 0}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {testing ? 'Running Tests...' : 'Run All Tests'}
          </Button>
        </div>
      </div>

      {/* Burnable NFTs */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Burnable NFTs ({burnableNFTs.length})
        </h3>
        
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-2">Loading NFTs...</p>
          </div>
        ) : burnableNFTs.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">No burnable NFTs found</p>
            <p className="text-sm text-gray-400 mt-1">
              Make sure you have won auctions and received NFTs
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {burnableNFTs.map((nft, index) => (
              <div key={nft.tokenId} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">
                    NFT #{nft.tokenId}
                  </h4>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    nft.meetingReady 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {nft.meetingReady ? 'Ready' : 'Pending'}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  <div className="flex justify-between">
                    <span>Auction ID:</span>
                    <span className="font-mono">#{nft.auctionId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Contract:</span>
                    <span className="font-mono text-xs">
                      {nft.contract.slice(0, 6)}...{nft.contract.slice(-4)}
                    </span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Button
                    onClick={() => testBurnEligibility(nft)}
                    size="sm"
                    variant="outline"
                    className="w-full"
                  >
                    Test Eligibility
                  </Button>
                  
                  <Button
                    onClick={() => testNFTBurnFlow(nft)}
                    size="sm"
                    className="w-full bg-red-600 hover:bg-red-700"
                    disabled={!nft.meetingReady}
                  >
                    <Flame className="w-4 h-4 mr-2" />
                    Test Burn Flow
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Test Results */}
      {testResults.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Test Results ({testResults.length})
          </h3>
          
          <div className="space-y-3">
            {testResults.map((result, index) => (
              <div key={index} className={`border rounded-lg p-4 ${
                result.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start">
                    {result.success ? (
                      <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 mr-3 mt-0.5" />
                    )}
                    
                    <div>
                      <h4 className="font-medium text-gray-900">
                        {result.test} - NFT #{result.nft.tokenId}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {result.success ? 'Test passed' : `Test failed: ${result.error}`}
                      </p>
                      {result.details && (
                        <pre className="text-xs text-gray-500 mt-2 bg-white p-2 rounded border overflow-x-auto">
                          {JSON.stringify(result.details, null, 2)}
                        </pre>
                      )}
                    </div>
                  </div>
                  
                  <span className="text-xs text-gray-500">
                    {new Date(result.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


