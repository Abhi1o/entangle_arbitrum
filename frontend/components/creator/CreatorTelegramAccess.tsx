"use client"

import { useState } from 'react';
import { MessageCircle, Clock, DollarSign, Check, X } from 'lucide-react';
import { usePara } from '@/components/providers/para-provider';
import { toast } from 'sonner';
import type { TwitterUserData } from '@/lib/metadata-service';

interface CreatorTelegramAccessProps {
  username: string;
  creatorData: TwitterUserData;
}

export default function CreatorTelegramAccess({ username, creatorData }: CreatorTelegramAccessProps) {
  const { isConnected, openModal: openWalletModal } = usePara();
  const [selectedDuration, setSelectedDuration] = useState<number>(30);
  const [customDuration, setCustomDuration] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Pricing: $1 per minute (in USDC)
  const pricePerMinute = 1;
  const totalCost = selectedDuration * pricePerMinute;

  const durations = [
    { minutes: 15, label: '15 min', popular: false },
    { minutes: 30, label: '30 min', popular: true },
    { minutes: 60, label: '1 hour', popular: false },
    { minutes: 120, label: '2 hours', popular: false },
  ];

  const handleDurationSelect = (minutes: number) => {
    setSelectedDuration(minutes);
    setCustomDuration('');
  };

  const handleCustomDuration = (value: string) => {
    const minutes = parseInt(value);
    if (!isNaN(minutes) && minutes > 0 && minutes <= 480) {
      setSelectedDuration(minutes);
      setCustomDuration(value);
    } else {
      setCustomDuration(value);
    }
  };

  const handlePurchase = async () => {
    if (!isConnected) {
      openWalletModal();
      return;
    }

    if (selectedDuration < 15) {
      toast.error('Minimum duration is 15 minutes');
      return;
    }

    if (selectedDuration > 480) {
      toast.error('Maximum duration is 8 hours (480 minutes)');
      return;
    }

    setShowConfirmation(true);
  };

  const confirmPurchase = async () => {
    setIsProcessing(true);
    
    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // In production, this would:
      // 1. Process USDC payment
      // 2. Generate Telegram invite link
      // 3. Set expiration time
      // 4. Store access record in database
      
      toast.success(`Access granted! Check your email for the Telegram invite link.`);
      setShowConfirmation(false);
      setSelectedDuration(30);
      setCustomDuration('');
    } catch (error) {
      console.error('Purchase failed:', error);
      toast.error('Purchase failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const activeMembers = Math.floor(Math.random() * 50 + 20);
  const totalMessages = Math.floor(Math.random() * 500 + 200);

  return (
    <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
      {/* Header */}
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-14 h-14 bg-gradient-to-br from-[#0088cc]/30 to-[#0088cc]/10 rounded-2xl flex items-center justify-center ring-2 ring-[#0088cc]/20">
          <MessageCircle className="w-7 h-7 text-[#0088cc]" />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-white tracking-tight mb-1">Telegram Room Access</h2>
          <p className="text-white/60 text-sm">Connect directly with {creatorData.displayName}</p>
        </div>
      </div>

      {/* Live Activity Stats */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-gradient-to-br from-[#0088cc]/10 to-[#0088cc]/5 rounded-xl p-3 border border-[#0088cc]/20">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-white/50 text-xs font-medium uppercase tracking-wide">Active Now</span>
          </div>
          <div className="text-white text-xl font-bold">{activeMembers}</div>
        </div>
        <div className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 rounded-xl p-3 border border-purple-500/20">
          <div className="text-white/50 text-xs font-medium uppercase tracking-wide mb-1">Messages</div>
          <div className="text-white text-xl font-bold">{totalMessages}+</div>
        </div>
      </div>

      {/* Recent Activity Preview */}
      <div className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] rounded-2xl p-4 border border-white/10 mb-6">
        <h3 className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-[#0088cc]" />
          Recent Activity
        </h3>
        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-white/80 text-xs leading-relaxed">Discussed upcoming product launch strategies...</p>
              <span className="text-white/40 text-xs">2 mins ago</span>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-white/80 text-xs leading-relaxed">Shared exclusive market insights and analysis...</p>
              <span className="text-white/40 text-xs">15 mins ago</span>
            </div>
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-gradient-to-br from-[#0088cc]/10 to-[#0088cc]/5 rounded-2xl p-4 border border-[#0088cc]/20 mb-6">
        <div className="flex items-start space-x-3">
          <div className="w-8 h-8 bg-[#0088cc]/20 rounded-lg flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-4 h-4 text-[#0088cc]" />
          </div>
          <div className="flex-1">
            <h3 className="text-white font-semibold text-sm mb-2">How it works</h3>
            <ul className="text-white/70 text-xs space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="text-[#0088cc] mt-0.5">✓</span>
                <span>Choose your desired connection time</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#0088cc] mt-0.5">✓</span>
                <span>Pay with USDC ($1 per minute)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#0088cc] mt-0.5">✓</span>
                <span>Receive instant Telegram invite link</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#0088cc] mt-0.5">✓</span>
                <span>Access expires after your selected duration</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Duration Selection */}
      <div className="mb-6">
        <label className="text-white/70 text-sm font-medium mb-3 block">Select Duration</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          {durations.map((duration) => (
            <button
              key={duration.minutes}
              onClick={() => handleDurationSelect(duration.minutes)}
              className={`relative p-4 rounded-xl border-2 transition-all duration-300 ${
                selectedDuration === duration.minutes && !customDuration
                  ? 'border-[#FEDE9D] bg-[#FEDE9D]/10'
                  : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
              }`}
            >
              {duration.popular && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#FEDE9D] text-black text-xs font-semibold rounded-full">
                  Popular
                </div>
              )}
              <div className="text-center">
                <Clock className={`w-5 h-5 mx-auto mb-2 ${
                  selectedDuration === duration.minutes && !customDuration
                    ? 'text-[#FEDE9D]'
                    : 'text-white/60'
                }`} />
                <div className={`font-semibold ${
                  selectedDuration === duration.minutes && !customDuration
                    ? 'text-white'
                    : 'text-white/70'
                }`}>
                  {duration.label}
                </div>
                <div className="text-white/50 text-xs mt-1">
                  ${duration.minutes * pricePerMinute}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Custom Duration */}
        <div className="bg-white/5 rounded-xl p-4 border border-white/10">
          <label className="text-white/60 text-xs font-medium mb-2 block uppercase tracking-wide">
            Custom Duration (minutes)
          </label>
          <input
            type="number"
            value={customDuration}
            onChange={(e) => handleCustomDuration(e.target.value)}
            placeholder="Enter minutes (15-480)"
            min="15"
            max="480"
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 outline-none focus:border-[#FEDE9D]/50 transition-colors"
          />
          <p className="text-white/40 text-xs mt-2">
            Min: 15 minutes • Max: 8 hours (480 minutes)
          </p>
        </div>
      </div>

      {/* Cost Summary */}
      <div className="bg-gradient-to-br from-white/[0.05] to-white/[0.02] rounded-2xl p-5 border border-white/10 mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-white/60 text-sm">Duration</span>
          <span className="text-white font-semibold">{selectedDuration} minutes</span>
        </div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-white/60 text-sm">Rate</span>
          <span className="text-white font-semibold">${pricePerMinute}/min</span>
        </div>
        <div className="h-px bg-white/10 my-3" />
        <div className="flex items-center justify-between">
          <span className="text-white font-semibold">Total Cost</span>
          <div className="flex items-center space-x-2">
            <DollarSign className="w-5 h-5 text-[#FEDE9D]" />
            <span className="text-white text-2xl font-bold">{totalCost} USDC</span>
          </div>
        </div>
      </div>

      {/* Purchase Button */}
      <button
        onClick={handlePurchase}
        disabled={isProcessing || selectedDuration < 15}
        className="w-full bg-gradient-to-r from-[#0088cc] to-[#0077b3] hover:from-[#0099dd] hover:to-[#0088cc] disabled:from-white/10 disabled:to-white/5 disabled:cursor-not-allowed text-white disabled:text-white/30 font-semibold py-4 rounded-2xl transition-all duration-300 text-sm shadow-lg disabled:shadow-none hover:shadow-xl shadow-[#0088cc]/20 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center space-x-2"
      >
        {isProcessing ? (
          <>
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            <span>Processing...</span>
          </>
        ) : !isConnected ? (
          <>
            <MessageCircle className="w-4 h-4" />
            <span>Connect Wallet to Purchase</span>
          </>
        ) : (
          <>
            <MessageCircle className="w-4 h-4" />
            <span>Purchase Access • ${totalCost} USDC</span>
          </>
        )}
      </button>

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-white/[0.15] to-white/[0.05] backdrop-blur-xl rounded-3xl border border-white/20 p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4">Confirm Purchase</h3>
            
            <div className="bg-black/20 rounded-2xl p-4 border border-white/10 mb-6 space-y-3">
              <div className="flex justify-between">
                <span className="text-white/60 text-sm">Creator</span>
                <span className="text-white font-medium">{creatorData.displayName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60 text-sm">Duration</span>
                <span className="text-white font-medium">{selectedDuration} minutes</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60 text-sm">Total Cost</span>
                <span className="text-white font-bold text-lg">${totalCost} USDC</span>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowConfirmation(false)}
                disabled={isProcessing}
                className="flex-1 bg-white/10 hover:bg-white/20 disabled:bg-white/5 text-white disabled:text-white/30 font-semibold py-3 rounded-xl transition-all duration-300 flex items-center justify-center space-x-2"
              >
                <X className="w-4 h-4" />
                <span>Cancel</span>
              </button>
              <button
                onClick={confirmPurchase}
                disabled={isProcessing}
                className="flex-1 bg-gradient-to-r from-[#0088cc] to-[#0077b3] hover:from-[#0099dd] hover:to-[#0088cc] disabled:from-white/10 disabled:to-white/5 text-white disabled:text-white/30 font-semibold py-3 rounded-xl transition-all duration-300 flex items-center justify-center space-x-2"
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
