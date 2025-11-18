'use client';

/**
 * Test Page for Seaport Notification Service
 * 
 * This page allows testing all notification types and scenarios.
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
  notifyRetryAttempt,
  notifyMaxRetriesExceeded,
} from '@/lib/seaport-notification-service';
import {
  WalletNotConnectedError,
  InsufficientBalanceError,
  TradingWindowExpiredError,
  InvalidOrderParametersError,
  TransactionFailedError,
  ApprovalRequiredError,
  OrderNotFoundError,
  OrderExpiredError,
  NotNFTOwnerError,
  UnauthorizedError,
  InitializationError,
  NetworkError,
  handleSeaportOperation,
} from '@/lib/seaport-errors';

export default function TestSeaportNotificationsPage() {
  const [isProcessing, setIsProcessing] = useState(false);

  // Test Error Notifications
  const testWalletError = () => {
    const error = new WalletNotConnectedError();
    notifyWalletError(error);
  };

  const testInsufficientBalance = () => {
    const error = new InsufficientBalanceError('100', '50', 'CREATOR');
    notifyInsufficientBalance(error);
  };

  const testTradingWindowError = () => {
    const error = new TradingWindowExpiredError('123', new Date('2024-01-01'));
    notifyTradingWindowError(error);
  };

  const testApprovalRequired = () => {
    const error = new ApprovalRequiredError('Token', '0x1234567890abcdef1234567890abcdef12345678');
    notifyApprovalRequired(error);
  };

  const testNetworkError = () => {
    const error = new NetworkError('Connection timeout');
    notifyNetworkError(error, () => {
      console.log('Retry clicked');
      testNetworkError();
    });
  };

  const testInvalidOrderParameters = () => {
    const error = new InvalidOrderParametersError('Price must be greater than 0');
    notifySeaportError(error);
  };

  const testTransactionFailed = () => {
    const error = new TransactionFailedError(
      'Create Listing',
      'Gas estimation failed',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );
    notifySeaportError(error);
  };

  const testOrderNotFound = () => {
    const error = new OrderNotFoundError('0xorder123');
    notifySeaportError(error);
  };

  const testOrderExpired = () => {
    const error = new OrderExpiredError('0xorder456');
    notifySeaportError(error);
  };

  const testNotNFTOwner = () => {
    const error = new NotNFTOwnerError('123', '0x1234567890abcdef1234567890abcdef12345678');
    notifySeaportError(error);
  };

  const testUnauthorized = () => {
    const error = new UnauthorizedError('cancel this listing');
    notifySeaportError(error);
  };

  const testInitializationError = () => {
    const error = new InitializationError('Failed to connect to Seaport contract');
    notifySeaportError(error);
  };

  // Test Success Notifications
  const testListingCreated = () => {
    notifyListingCreated(
      '123',
      '100',
      'CREATOR',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );
  };

  const testOfferCreated = () => {
    notifyOfferCreated(
      '123',
      '100',
      'CREATOR',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );
  };

  const testTradeExecuted = () => {
    notifyTradeExecuted(
      '123',
      '100',
      'CREATOR',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );
  };

  const testOrderCancelled = () => {
    notifyOrderCancelled(
      'listing',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );
  };

  const testApprovalGranted = () => {
    notifyApprovalGranted(
      'NFT',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );
  };

  // Test Transaction Flow
  const testTransactionFlow = async () => {
    setIsProcessing(true);

    // Pending
    notifyTransactionPending(
      'Create Listing',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );

    // Wait 3 seconds
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Confirmed
    notifyTransactionConfirmed(
      'Create Listing',
      '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
    );

    setIsProcessing(false);
  };

  // Test Retry Flow
  const testRetryFlow = async () => {
    setIsProcessing(true);

    // Attempt 1
    notifyRetryAttempt('Create Listing', 1, 3);
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Attempt 2
    notifyRetryAttempt('Create Listing', 2, 3);
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Attempt 3
    notifyRetryAttempt('Create Listing', 3, 3);
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Max retries exceeded
    notifyMaxRetriesExceeded('Create Listing');

    setIsProcessing(false);
  };

  // Test Auto-Retry Operation
  const testAutoRetryOperation = async () => {
    setIsProcessing(true);

    let attemptCount = 0;
    const operation = async () => {
      attemptCount++;
      if (attemptCount < 3) {
        throw new NetworkError('Connection timeout');
      }
      return { success: true, txHash: '0xabc...def' };
    };

    try {
      const result = await handleSeaportOperation(
        operation,
        'Create Listing',
        { tokenId: '123' },
        3,
        true
      );

      notifySeaportSuccess({
        operation: 'Create Listing',
        txHash: result.txHash,
        details: 'Your NFT is now listed on the marketplace.',
      });
    } catch (error) {
      console.error('Operation failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Test Generic Success
  const testGenericSuccess = () => {
    notifySeaportSuccess({
      operation: 'Custom Operation',
      txHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
      details: 'This is a custom success notification with details.',
      duration: 7000,
    });
  };

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">Seaport Notification Service Test</h1>

      <div className="space-y-8">
        {/* Error Notifications */}
        <section>
          <h2 className="text-2xl font-semibold mb-4">Error Notifications</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <button
              onClick={testWalletError}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Wallet Not Connected
            </button>
            <button
              onClick={testInsufficientBalance}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Insufficient Balance
            </button>
            <button
              onClick={testTradingWindowError}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Trading Window Expired
            </button>
            <button
              onClick={testApprovalRequired}
              className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600"
            >
              Approval Required
            </button>
            <button
              onClick={testNetworkError}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Network Error (with Retry)
            </button>
            <button
              onClick={testInvalidOrderParameters}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Invalid Order Parameters
            </button>
            <button
              onClick={testTransactionFailed}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Transaction Failed
            </button>
            <button
              onClick={testOrderNotFound}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Order Not Found
            </button>
            <button
              onClick={testOrderExpired}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Order Expired
            </button>
            <button
              onClick={testNotNFTOwner}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Not NFT Owner
            </button>
            <button
              onClick={testUnauthorized}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Unauthorized
            </button>
            <button
              onClick={testInitializationError}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              Initialization Error
            </button>
          </div>
        </section>

        {/* Success Notifications */}
        <section>
          <h2 className="text-2xl font-semibold mb-4">Success Notifications</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <button
              onClick={testListingCreated}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Listing Created
            </button>
            <button
              onClick={testOfferCreated}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Offer Created
            </button>
            <button
              onClick={testTradeExecuted}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Trade Executed
            </button>
            <button
              onClick={testOrderCancelled}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Order Cancelled
            </button>
            <button
              onClick={testApprovalGranted}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Approval Granted
            </button>
            <button
              onClick={testGenericSuccess}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Generic Success
            </button>
          </div>
        </section>

        {/* Transaction Flow */}
        <section>
          <h2 className="text-2xl font-semibold mb-4">Transaction Flow</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <button
              onClick={testTransactionFlow}
              disabled={isProcessing}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
            >
              {isProcessing ? 'Processing...' : 'Test Transaction Flow'}
            </button>
          </div>
        </section>

        {/* Retry Flow */}
        <section>
          <h2 className="text-2xl font-semibold mb-4">Retry Flow</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <button
              onClick={testRetryFlow}
              disabled={isProcessing}
              className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
            >
              {isProcessing ? 'Processing...' : 'Test Retry Flow'}
            </button>
            <button
              onClick={testAutoRetryOperation}
              disabled={isProcessing}
              className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
            >
              {isProcessing ? 'Processing...' : 'Test Auto-Retry'}
            </button>
          </div>
        </section>

        {/* Instructions */}
        <section className="mt-8 p-6 bg-gray-100 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Instructions</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Click any button to test the corresponding notification</li>
            <li>Error notifications appear in red/yellow with appropriate icons</li>
            <li>Success notifications appear in green with checkmarks</li>
            <li>Transaction notifications include links to Snowtrace</li>
            <li>Some notifications have action buttons (Connect Wallet, Get Tokens, Retry, etc.)</li>
            <li>Retry flow demonstrates automatic retry with exponential backoff</li>
            <li>Auto-retry operation shows the complete handleSeaportOperation flow</li>
          </ul>
        </section>

        {/* Requirements Coverage */}
        <section className="mt-8 p-6 bg-blue-50 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Requirements Coverage</h2>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>13.1:</strong> Clear messages for wallet connection issues ✅</li>
            <li><strong>13.2:</strong> Show balance requirements when insufficient funds ✅</li>
            <li><strong>13.3:</strong> Explain trading window restrictions ✅</li>
            <li><strong>13.4:</strong> Retry mechanisms for network errors (max 3 attempts) ✅</li>
            <li><strong>13.5:</strong> Success notifications with transaction links to Snowtrace ✅</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
