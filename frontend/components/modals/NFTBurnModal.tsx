'use client';

import React, { useState } from 'react';
import { X, AlertTriangle, Flame, Check } from 'lucide-react';
import { nftBurnService, BurnableNFT } from '@/lib/nft-burn-service';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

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
      console.log(`🔑 Using wallet address: ${userWallet}`);

      const result = await nftBurnService.burnNFTAndGetMeetingAccess(
        nft.tokenId,
        nft.auctionId,
        userWallet  // Pass wallet address to the service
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
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div 
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div 
            className="relative bg-black/90 border border-white/10 rounded-3xl shadow-2xl max-w-md w-full mx-4 transform backdrop-blur-xl"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                  step === 'success' ? 'bg-green-500/20 border-green-500/30' :
                  step === 'error' ? 'bg-red-500/20 border-red-500/30' :
                  'bg-orange-500/20 border-orange-500/30'
                }`}>
                  {step === 'success' ? (
                    <Check className="w-6 h-6 text-green-400" />
                  ) : step === 'error' ? (
                    <X className="w-6 h-6 text-red-400" />
                  ) : (
                    <Flame className="w-6 h-6 text-orange-400" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {step === 'confirm' && 'Burn NFT for Meeting Access'}
                    {step === 'burning' && 'Burning NFT...'}
                    {step === 'success' && 'NFT Burned Successfully!'}
                    {step === 'error' && 'Burn Failed'}
                  </h3>
                  <p className="text-sm text-white/60">
                    {step === 'confirm' && 'This action cannot be undone'}
                    {step === 'burning' && 'Please wait...'}
                    {step === 'success' && 'Redirecting to meeting...'}
                    {step === 'error' && 'Please try again'}
                  </p>
                </div>
              </div>
              {step !== 'burning' && (
                <button
                  onClick={handleClose}
                  disabled={burning}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors disabled:opacity-50"
                >
                  <X className="w-5 h-5 text-white/60" />
                </button>
              )}
            </div>

            {/* Content */}
            <div className="p-6">
              {step === 'confirm' && (
                <motion.div 
                  className="space-y-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {/* NFT Details */}
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
                    <h4 className="font-semibold text-white mb-4">NFT Details</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-white/60">Token ID</span>
                        <span className="text-sm font-medium text-white font-mono">#{nft.tokenId}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-white/60">Auction ID</span>
                        <span className="text-sm font-medium text-white font-mono">#{nft.auctionId}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-white/60">Meeting Ready</span>
                        <span className={`text-sm font-medium ${nft.meetingReady ? 'text-green-400' : 'text-yellow-400'}`}>
                          {nft.meetingReady ? '✅ Yes' : '⏳ Pending'}
                        </span>
                      </div>
                      {nft.name && (
                        <div className="flex items-center justify-between pt-3 border-t border-white/10">
                          <span className="text-sm text-white/60">Event</span>
                          <span className="text-sm font-medium text-white">{nft.name}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Warning */}
                  <div className="backdrop-blur-sm">
                    <div className="flex items-start gap-3">
                      <div>
                        <h4 className="font-semibold text-orange-300 mb-3 flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5" />
                          Warning
                        </h4>
                        <ul className="text-sm text-orange-200/80 space-y-2 ml-5">
                          <li className="flex items-center gap-2">
                            <div className="w-1 h-1 bg-orange-400 rounded-full"></div>
                            Burning this NFT will permanently destroy it
                          </li>
                          <li className="flex items-center gap-2">
                            <div className="w-1 h-1 bg-orange-400 rounded-full"></div>
                            You will get immediate access to the meeting
                          </li>
                          <li className="flex items-center gap-2">
                            <div className="w-1 h-1 bg-orange-400 rounded-full"></div>
                            This action cannot be undone
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 'burning' && (
                <motion.div 
                  className="text-center space-y-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div className="w-16 h-16 mx-auto relative">
                    <div className="w-16 h-16 border-4 border-orange-500/20 rounded-full animate-spin"></div>
                    <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-orange-500 rounded-full animate-spin"></div>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-white">
                      Burning NFT #{nft.tokenId}
                    </h3>
                    <p className="text-sm text-white/60 mt-1">
                      Please wait while we burn your NFT and create meeting access...
                    </p>
                  </div>
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-2xl p-4 backdrop-blur-sm">
                    <p className="text-sm text-orange-300">
                      <strong>Note:</strong> This process may take a few minutes. Please don't close this window.
                    </p>
                  </div>
                </motion.div>
              )}

              {step === 'success' && (
                <motion.div 
                  className="text-center space-y-4"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <div className="w-16 h-16 mx-auto bg-green-500/20 rounded-full flex items-center justify-center border border-green-500/30">
                    <Check className="w-8 h-8 text-green-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-white">
                      NFT Burned Successfully!
                    </h3>
                    <p className="text-sm text-white/60 mt-1">
                      You now have access to the meeting. Redirecting...
                    </p>
                  </div>
                  {meetingData && (
                    <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-4 backdrop-blur-sm">
                      <p className="text-sm text-green-300">
                        Meeting access granted! Redirecting to the meeting room...
                      </p>
                    </div>
                  )}
                </motion.div>
              )}

              {step === 'error' && (
                <motion.div 
                  className="text-center space-y-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div className="w-16 h-16 mx-auto bg-red-500/20 rounded-full flex items-center justify-center border border-red-500/30">
                    <X className="w-8 h-8 text-red-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-white">
                      Burn Failed
                    </h3>
                    <p className="text-sm text-white/60 mt-1">
                      {error || 'Something went wrong while burning your NFT.'}
                    </p>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Footer */}
            {(step === 'confirm' || step === 'error') && (
              <div className="flex gap-3 p-6 border-t border-white/10">
                <button
                  onClick={handleClose}
                  disabled={burning}
                  className="flex-1 px-6 py-3 text-white/80 bg-white/5 hover:bg-white/10 border border-white/20 rounded-2xl font-medium transition-all duration-200 disabled:opacity-50 backdrop-blur-sm"
                >
                  {step === 'error' ? 'Close' : 'Cancel'}
                </button>
                <button
                  onClick={step === 'error' ? () => { setStep('confirm'); setError(null); } : handleBurnNFT}
                  disabled={!nft.meetingReady || burning}
                  className="flex-1 px-6 py-3 text-white bg-orange-500/90 hover:bg-orange-500 border border-orange-500/30 rounded-2xl font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 backdrop-blur-sm"
                >
                  {burning ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Burning...
                    </>
                  ) : (
                    <>
                      <Flame className="w-4 h-4" />
                      {step === 'error' ? 'Try Again' : 'Burn NFT'}
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
