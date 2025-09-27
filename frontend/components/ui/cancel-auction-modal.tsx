"use client";

import React, { useState } from 'react';
import { X, AlertTriangle, Clock, DollarSign, Users } from 'lucide-react';

interface CancelAuctionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  auctionData?: {
    id: string;
    title: string;
    currentBid: string;
    bidCount: number;
    timeLeft: string;
  };
  isLoading?: boolean;
}

export default function CancelAuctionModal({
  isOpen,
  onClose,
  onConfirm,
  auctionData,
  isLoading = false
}: CancelAuctionModalProps) {
  const [isConfirmed, setIsConfirmed] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = () => {
    setIsConfirmed(false);
    onConfirm();
  };

  const handleClose = () => {
    setIsConfirmed(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-black/90 border border-white/10 rounded-3xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-300 scale-100 backdrop-blur-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center border border-red-500/30">
              <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Cancel Auction</h3>
              <p className="text-sm text-white/60">This action cannot be undone</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="p-2 hover:bg-white/10 rounded-full transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-white/60" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {auctionData && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-6 backdrop-blur-sm">
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                
                Auction Details
              </h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/60">Title</span>
                  <span className="text-sm font-medium text-white">{auctionData.title}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/60">Current Bid</span>
                  <span className="text-sm font-medium text-green-400">{auctionData.currentBid}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/60">Bids</span>
                  <span className="text-sm font-medium text-white">{auctionData.bidCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/60">Time Left</span>
                  <span className="text-sm font-medium text-orange-400">{auctionData.timeLeft}</span>
                </div>
              </div>
            </div>
          )}

          {/* Warning */}
          <div className=" mb-6 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              
              <div>
                <h4 className="font-semibold text-red-300 mb-3 flex items-center gap-2">
                  Warning
                </h4>
                <ul className="text-sm text-red-200/80 space-y-2 ml-5">
                  <li className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-red-400 rounded-full"></div>
                    All bids will be refunded to bidders
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-red-400 rounded-full"></div>
                    The auction will be permanently cancelled
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-red-400 rounded-full"></div>
                    You will not be able to restart this auction
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-red-400 rounded-full"></div>
                    This action cannot be undone
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Confirmation Checkbox */}
          <div className="flex items-start gap-3 mb-6">
            <div className="relative">
              <input
                type="checkbox"
                id="confirm-cancel"
                checked={isConfirmed}
                onChange={(e) => setIsConfirmed(e.target.checked)}
                disabled={isLoading}
                className="w-4 h-4 text-red-500 bg-black/50 border-white/20 rounded focus:ring-red-500 focus:ring-2 disabled:opacity-50"
              />
            </div>
            <label htmlFor="confirm-cancel" className="text-sm text-white/80 leading-relaxed">
              I understand that cancelling this auction will refund all bids and cannot be undone
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-white/10">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="flex-1 px-6 py-3 text-white/80 bg-white/5 hover:bg-white/10 border border-white/20 rounded-2xl font-medium transition-all duration-200 disabled:opacity-50 backdrop-blur-sm"
          >
            Keep Auction
          </button>
          <button
            onClick={handleConfirm}
            disabled={!isConfirmed || isLoading}
            className="flex-1 px-6 py-3 text-white bg-red-500/90 hover:bg-red-500 border border-red-500/30 rounded-2xl font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 backdrop-blur-sm"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Cancelling...
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4" />
                Cancel Auction
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
