'use client';

import React, { useState } from 'react';
import { X, AlertTriangle, Flame, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { nftBurnService, BurnableNFT } from '@/lib/nft-burn-service';
import { toast } from 'sonner';

interface NFTBurnModalProps {
  isOpen: boolean;
  onClose: () => void;
  nft: BurnableNFT | null;
  userWallet: string;
  onSuccess: (meetingUrl: string, token: string, meeting: any) => void;
}

export default function NFTBurnModal({ 
  isOpen, 
  onClose, 
  nft, 
  userWallet, 
  onSuccess 
}: NFTBurnModalProps) {
  const [burning, setBurning] = useState(false);
  const [step, setStep] = useState<'confirm' | 'burning' | 'success' | 'error'>('confirm');
  const [error, setError] = useState<string | null>(null);
  const [meetingData, setMeetingData] = useState<any>(null);

  const handleBurnNFT = async () => {
    if (!nft) return;

    setBurning(true);
    setStep('burning');
    setError(null);

    try {
      console.log(`🔥 Starting NFT burn process for token ${nft.tokenId}...`);
      
      const result = await nftBurnService.burnNFTAndGetMeetingAccess(
        nft.tokenId, 
        nft.auctionId
      );

      if (result.success) {
        console.log('✅ NFT burn and meeting access successful');
        setStep('success');
        setMeetingData(result);
        
        // Auto-close after 3 seconds and redirect
        setTimeout(() => {
          onSuccess(result.meetingUrl!, result.token!, result.meeting!);
          onClose();
        }, 3000);
      } else {
        throw new Error(result.error || 'Failed to burn NFT and get meeting access');
      }

    } catch (error: any) {
      console.error('❌ NFT burn failed:', error);
      setError(error.message || 'Failed to burn NFT');
      setStep('error');
    } finally {
      setBurning(false);
    }
  };

  const handleClose = () => {
    if (!burning) {
      setStep('confirm');
      setError(null);
      setMeetingData(null);
      onClose();
    }
  };

  if (!isOpen || !nft) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            {step === 'confirm' && 'Burn NFT for Meeting Access'}
            {step === 'burning' && 'Burning NFT...'}
            {step === 'success' && 'NFT Burned Successfully!'}
            {step === 'error' && 'Burn Failed'}
          </h2>
          {step !== 'burning' && (
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          {step === 'confirm' && (
            <div className="space-y-4">
              {/* Warning */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start">
                  <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-medium text-red-800">
                      ⚠️ This action cannot be undone
                    </h3>
                    <p className="text-sm text-red-700 mt-1">
                      Burning this NFT will permanently destroy it and grant you access to the meeting.
                    </p>
                  </div>
                </div>
              </div>

              {/* NFT Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">NFT Details</h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Token ID:</span>
                    <span className="font-mono">#{nft.tokenId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Auction ID:</span>
                    <span className="font-mono">#{nft.auctionId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Meeting Ready:</span>
                    <span className={nft.meetingReady ? 'text-green-600' : 'text-yellow-600'}>
                      {nft.meetingReady ? '✅ Yes' : '⏳ Pending'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-4">
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleBurnNFT}
                  disabled={!nft.meetingReady}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  <Flame className="w-4 h-4 mr-2" />
                  Burn NFT
                </Button>
              </div>
            </div>
          )}

          {step === 'burning' && (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-red-200 rounded-full animate-spin"></div>
                  <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-red-600 rounded-full animate-spin"></div>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  Burning NFT #{nft.tokenId}
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Please wait while we burn your NFT and get meeting access...
                </p>
              </div>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> This process may take a few minutes. Please don't close this window.
                </p>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
                <Flame className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  NFT Burned Successfully!
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  You now have access to the meeting. Redirecting...
                </p>
              </div>
              {meetingData && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-800">
                    Meeting access granted! You will be redirected to the meeting room.
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 'error' && (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center">
                <X className="w-8 h-8 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  Burn Failed
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  {error || 'Something went wrong while burning your NFT.'}
                </p>
              </div>
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    setStep('confirm');
                    setError(null);
                  }}
                  className="flex-1"
                >
                  Try Again
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
