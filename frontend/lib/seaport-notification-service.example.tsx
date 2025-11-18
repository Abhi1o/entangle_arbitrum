/**
 * Seaport Notification Service - Usage Examples
 * 
 * This file demonstrates how to use the notification service with Seaport operations.
 * Requirements: 13.1, 13.2, 13.3, 13.4, 13.5
 */

import { useState } from 'react';
import {
  notifySeaportError,
  notifySeaportSuccess,
  notifyWalletError,
  notifyInsufficientBalance,
  notifyTradingWindowError,
  notifyApprovalRequired,
  notifyNetworkError,
  notifyTransactionPending,
  notifyTransactionConfirmed,
  notifyListingCreated,
  notifyOfferCreated,
  notifyTradeExecuted,
  notifyOrderCancelled,
  notifyApprovalGranted,
} from './seaport-notification-service';
import {
  WalletNotConnectedError,
  InsufficientBalanceError,
  TradingWindowExpiredError,
  ApprovalRequiredError,
  NetworkError,
  handleSeaportOperation,
} from './seaport-errors';

// ============================================================================
// EXAMPLE 1: Basic Error Notification
// ============================================================================

export function Example1_BasicErrorNotification() {
  const handleCreateListing = async () => {
    try {
      // Simulate wallet not connected
      throw new WalletNotConnectedError();
    } catch (error) {
      // Automatically shows user-friendly notification
      notifySeaportError(error);
    }
  };

  return (
    <button onClick={handleCreateListing}>
      Create Listing (Will show wallet error)
    </button>
  );
}

// ============================================================================
// EXAMPLE 2: Insufficient Balance Error
// ============================================================================

export function Example2_InsufficientBalanceError() {
  const handleMakeOffer = async () => {
    try {
      const required = '100';
      const available = '50';
      const token = 'CREATOR';

      // Check balance
      if (parseFloat(available) < parseFloat(required)) {
        throw new InsufficientBalanceError(required, available, token);
      }
    } catch (error) {
      // Shows balance error with "Get Tokens" action button
      notifySeaportError(error);
    }
  };

  return (
    <button onClick={handleMakeOffer}>
      Make Offer (Will show balance error)
    </button>
  );
}

// ============================================================================
// EXAMPLE 3: Trading Window Error
// ============================================================================

export function Example3_TradingWindowError() {
  const handleListNFT = async () => {
    try {
      const tokenId = '123';
      const expiredAt = new Date('2024-01-01');

      // Check trading window
      if (new Date() > expiredAt) {
        throw new TradingWindowExpiredError(tokenId, expiredAt);
      }
    } catch (error) {
      // Shows trading window expired message
      notifySeaportError(error);
    }
  };

  return (
    <button onClick={handleListNFT}>
      List NFT (Will show trading window error)
    </button>
  );
}

// ============================================================================
// EXAMPLE 4: Approval Required
// ============================================================================

export function Example4_ApprovalRequired() {
  const handleApproveToken = async () => {
    try {
      const tokenAddress = '0x1234...5678';
      
      // Check if approval is needed
      const isApproved = false; // Simulate not approved
      
      if (!isApproved) {
        throw new ApprovalRequiredError('Token', tokenAddress);
      }
    } catch (error) {
      // Shows approval required message with "Approve" action button
      notifySeaportError(error);
    }
  };

  return (
    <button onClick={handleApproveToken}>
      Check Approval (Will show approval required)
    </button>
  );
}

// ============================================================================
// EXAMPLE 5: Network Error with Retry
// ============================================================================

export function Example5_NetworkErrorWithRetry() {
  const [isLoading, setIsLoading] = useState(false);

  const fetchOrderData = async () => {
    // Simulate network request
    throw new NetworkError('Failed to fetch order data');
  };

  const handleFetchOrders = async () => {
    setIsLoading(true);
    try {
      await fetchOrderData();
    } catch (error) {
      // Shows network error with "Retry" button
      notifyNetworkError(error as NetworkError, () => {
        handleFetchOrders(); // Retry function
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button onClick={handleFetchOrders} disabled={isLoading}>
      {isLoading ? 'Loading...' : 'Fetch Orders (Will show network error)'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 6: Success Notification with Transaction Link
// ============================================================================

export function Example6_SuccessNotification() {
  const handleCreateListing = async () => {
    // Simulate successful listing creation
    const txHash = '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';
    const tokenId = '123';
    const price = '100';
    const token = 'CREATOR';

    // Show success notification with Snowtrace link
    notifyListingCreated(tokenId, price, token, txHash);
  };

  return (
    <button onClick={handleCreateListing}>
      Create Listing (Will show success)
    </button>
  );
}

// ============================================================================
// EXAMPLE 7: Transaction Pending and Confirmed
// ============================================================================

export function Example7_TransactionFlow() {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleBuyNow = async () => {
    setIsProcessing(true);

    try {
      // Show pending notification
      const txHash = '0x1234...5678';
      notifyTransactionPending('Buy Now', txHash);

      // Simulate transaction processing
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Show confirmed notification
      notifyTransactionConfirmed('Buy Now', txHash);
    } catch (error) {
      notifySeaportError(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <button onClick={handleBuyNow} disabled={isProcessing}>
      {isProcessing ? 'Processing...' : 'Buy Now'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 8: Using handleSeaportOperation with Auto-Retry
// ============================================================================

export function Example8_AutoRetryOperation() {
  const [isLoading, setIsLoading] = useState(false);

  const createListingOperation = async () => {
    // Simulate API call that might fail
    const random = Math.random();
    if (random < 0.7) {
      throw new NetworkError('Network timeout');
    }
    return { success: true, orderHash: '0xabc...def' };
  };

  const handleCreateListing = async () => {
    setIsLoading(true);

    try {
      // Automatically retries up to 3 times on network errors
      // Shows retry notifications to user
      const result = await handleSeaportOperation(
        createListingOperation,
        'Create Listing',
        { tokenId: '123' },
        3, // max retries
        true // notify user
      );

      // Show success notification
      notifySeaportSuccess({
        operation: 'Create Listing',
        txHash: result.orderHash,
        details: 'Your NFT is now listed on the marketplace.',
      });
    } catch (error) {
      // Error already notified by handleSeaportOperation
      console.error('Failed to create listing:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button onClick={handleCreateListing} disabled={isLoading}>
      {isLoading ? 'Creating...' : 'Create Listing (Auto-retry)'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 9: Complete Listing Flow with All Notifications
// ============================================================================

export function Example9_CompleteListingFlow() {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCreateListing = async () => {
    setIsProcessing(true);

    try {
      // Step 1: Check wallet connection
      const isWalletConnected = false; // Simulate
      if (!isWalletConnected) {
        throw new WalletNotConnectedError();
      }

      // Step 2: Check NFT ownership
      const ownsNFT = true; // Simulate
      if (!ownsNFT) {
        throw new Error('You do not own this NFT');
      }

      // Step 3: Check trading window
      const tradingWindowEnd = new Date('2025-12-31');
      if (new Date() > tradingWindowEnd) {
        throw new TradingWindowExpiredError('123', tradingWindowEnd);
      }

      // Step 4: Check NFT approval
      const isNFTApproved = false; // Simulate
      if (!isNFTApproved) {
        notifyApprovalRequired(new ApprovalRequiredError('NFT', '0x1234...5678'));
        
        // Request approval
        notifyTransactionPending('NFT Approval');
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const approvalTxHash = '0xapproval...hash';
        notifyApprovalGranted('NFT', approvalTxHash);
      }

      // Step 5: Create listing
      notifyTransactionPending('Create Listing');
      
      // Simulate listing creation with auto-retry
      const result = await handleSeaportOperation(
        async () => {
          await new Promise(resolve => setTimeout(resolve, 2000));
          return { 
            orderHash: '0xorder...hash',
            txHash: '0xtx...hash'
          };
        },
        'Create Listing',
        { tokenId: '123', price: '100' },
        3,
        true
      );

      // Step 6: Show success
      notifyListingCreated('123', '100', 'CREATOR', result.txHash);

    } catch (error) {
      notifySeaportError(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <button onClick={handleCreateListing} disabled={isProcessing}>
      {isProcessing ? 'Processing...' : 'Create Listing (Complete Flow)'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 10: Offer Flow with Balance Check
// ============================================================================

export function Example10_OfferFlowWithBalanceCheck() {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleMakeOffer = async () => {
    setIsProcessing(true);

    try {
      // Step 1: Check wallet connection
      const isWalletConnected = true; // Simulate
      if (!isWalletConnected) {
        throw new WalletNotConnectedError();
      }

      // Step 2: Check token balance
      const offerAmount = '100';
      const userBalance = '50'; // Simulate insufficient balance
      const tokenSymbol = 'CREATOR';

      if (parseFloat(userBalance) < parseFloat(offerAmount)) {
        throw new InsufficientBalanceError(offerAmount, userBalance, tokenSymbol);
      }

      // Step 3: Check token approval
      const isTokenApproved = false; // Simulate
      if (!isTokenApproved) {
        notifyApprovalRequired(new ApprovalRequiredError('Token', '0xtoken...address'));
        
        notifyTransactionPending('Token Approval');
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const approvalTxHash = '0xapproval...hash';
        notifyApprovalGranted('Token', approvalTxHash);
      }

      // Step 4: Create offer
      notifyTransactionPending('Create Offer');
      
      const result = await handleSeaportOperation(
        async () => {
          await new Promise(resolve => setTimeout(resolve, 2000));
          return { 
            orderHash: '0xoffer...hash',
            txHash: '0xtx...hash'
          };
        },
        'Create Offer',
        { tokenId: '123', amount: offerAmount },
        3,
        true
      );

      // Step 5: Show success
      notifyOfferCreated('123', offerAmount, tokenSymbol, result.txHash);

    } catch (error) {
      notifySeaportError(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <button onClick={handleMakeOffer} disabled={isProcessing}>
      {isProcessing ? 'Processing...' : 'Make Offer (With Balance Check)'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 11: Cancel Order Flow
// ============================================================================

export function Example11_CancelOrderFlow() {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCancelListing = async () => {
    setIsProcessing(true);

    try {
      notifyTransactionPending('Cancel Listing');

      const result = await handleSeaportOperation(
        async () => {
          await new Promise(resolve => setTimeout(resolve, 2000));
          return { txHash: '0xcancel...hash' };
        },
        'Cancel Listing',
        { orderHash: '0xorder...hash' },
        3,
        true
      );

      notifyOrderCancelled('listing', result.txHash);

    } catch (error) {
      notifySeaportError(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <button onClick={handleCancelListing} disabled={isProcessing}>
      {isProcessing ? 'Cancelling...' : 'Cancel Listing'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 12: Buy Now Flow
// ============================================================================

export function Example12_BuyNowFlow() {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleBuyNow = async () => {
    setIsProcessing(true);

    try {
      // Check balance
      const price = '100';
      const balance = '150';
      const token = 'CREATOR';

      if (parseFloat(balance) < parseFloat(price)) {
        throw new InsufficientBalanceError(price, balance, token);
      }

      // Check token approval
      const isApproved = true; // Simulate
      if (!isApproved) {
        notifyApprovalRequired(new ApprovalRequiredError('Token', '0xtoken...address'));
        return;
      }

      // Execute buy now
      notifyTransactionPending('Buy Now');

      const result = await handleSeaportOperation(
        async () => {
          await new Promise(resolve => setTimeout(resolve, 2000));
          return { txHash: '0xbuy...hash' };
        },
        'Buy Now',
        { tokenId: '123', price },
        3,
        true
      );

      notifyTradeExecuted('123', price, token, result.txHash);

    } catch (error) {
      notifySeaportError(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <button onClick={handleBuyNow} disabled={isProcessing}>
      {isProcessing ? 'Processing...' : 'Buy Now'}
    </button>
  );
}
