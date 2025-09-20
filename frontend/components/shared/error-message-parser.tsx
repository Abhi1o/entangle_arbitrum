"use client";

import React from 'react';
import { AlertTriangle, CreditCard, Clock, Wifi, User, Shield, Zap } from 'lucide-react';

interface ErrorMessageParserProps {
  error: Error | string;
  className?: string;
}

interface ParsedError {
  title: string;
  message: string;
  icon: React.ReactNode;
  color: string;
}

export default function ErrorMessageParser({ error, className = "" }: ErrorMessageParserProps) {
  const parseError = (error: Error | string): ParsedError => {
    const errorMessage = typeof error === 'string' ? error : error.message;
    const errorLower = errorMessage.toLowerCase();

    // Auction Limit Errors
    if (errorLower.includes('auction limit') || errorLower.includes('maximum number of auctions') || errorLower.includes('reached the maximum')) {
      return {
        title: "🚫 Auction Limit Reached",
        message: "You already have three auctions active. You can't create more than three active auctions at once.",
        icon: <User className="w-5 h-5" />,
        color: "text-red-400"
      };
    }

    // Insufficient Funds Errors
    if (errorLower.includes('insufficient funds') || errorLower.includes('insufficient balance') || errorLower.includes('not enough funds')) {
      return {
        title: "💰 Insufficient Funds",
        message: "You don't have enough AVAX in your wallet to create this auction.",
        icon: <CreditCard className="w-5 h-5" />,
        color: "text-yellow-400"
      };
    }

    // Twitter ID Already Used
    if (errorLower.includes('twitter id') && (errorLower.includes('already been used') || errorLower.includes('already used'))) {
      return {
        title: "🐦 Twitter ID Conflict",
        message: "This Twitter account is already being used for an active auction.",
        icon: <User className="w-5 h-5" />,
        color: "text-red-400"
      };
    }

    // Transaction Reverted
    if (errorLower.includes('transaction reverted') || errorLower.includes('execution reverted')) {
      return {
        title: "❌ Smart Contract Error",
        message: "The smart contract rejected your auction creation request.",
        icon: <Shield className="w-5 h-5" />,
        color: "text-red-400"
      };
    }

    // Network/Connection Errors
    if (errorLower.includes('network') || errorLower.includes('connection') || errorLower.includes('timeout') || errorLower.includes('fetch')) {
      return {
        title: "🌐 Network Error",
        message: "Unable to connect to the blockchain network. Please check your internet connection.",
        icon: <Wifi className="w-5 h-5" />,
        color: "text-orange-400"
      };
    }

    // Para SDK Errors
    if (errorLower.includes('para') && (errorLower.includes('transaction') || errorLower.includes('signing'))) {
      return {
        title: "🚧 Para Wallet Issue",
        message: "Para wallet is having trouble signing the transaction. Please try again.",
        icon: <Zap className="w-5 h-5" />,
        color: "text-blue-400"
      };
    }

    // User Rejected Transaction
    if (errorLower.includes('user rejected') || errorLower.includes('user denied') || errorLower.includes('cancelled')) {
      return {
        title: "🚫 Transaction Cancelled",
        message: "You cancelled the transaction in your wallet. No charges were made.",
        icon: <AlertTriangle className="w-5 h-5" />,
        color: "text-gray-400"
      };
    }

    // Gas/Transaction Errors
    if (errorLower.includes('gas') || errorLower.includes('out of gas') || errorLower.includes('gas limit')) {
      return {
        title: "⛽ Gas Error",
        message: "Transaction failed due to gas issues. Please try again.",
        icon: <Zap className="w-5 h-5" />,
        color: "text-yellow-400"
      };
    }

    // Timeout Errors
    if (errorLower.includes('timeout') || errorLower.includes('timed out')) {
      return {
        title: "⏰ Transaction Timeout",
        message: "Transaction took too long to process. Please try again.",
        icon: <Clock className="w-5 h-5" />,
        color: "text-orange-400"
      };
    }

    // Generic Blockchain Errors
    if (errorLower.includes('blockchain') || errorLower.includes('contract') || errorLower.includes('ethereum')) {
      return {
        title: "🔗 Blockchain Error",
        message: "An error occurred while interacting with the blockchain. Please try again.",
        icon: <Shield className="w-5 h-5" />,
        color: "text-red-400"
      };
    }

    // Default/Unknown Error
    return {
      title: "❓ Unknown Error",
      message: "An unexpected error occurred. Please try again.",
      icon: <AlertTriangle className="w-5 h-5" />,
      color: "text-gray-400"
    };
  };

  const parsedError = parseError(error);

  return (
    <div className={`${className}`}>
      {/* Simple Error Message - Centered */}
      <div className="text-center">
        <p className="text-gray-400 text-sm md:text-base">
          {parsedError.message}
        </p>
      </div>
    </div>
  );
}
