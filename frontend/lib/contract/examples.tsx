/**
 * Usage Examples for the Professional Contract Service
 * 
 * This file demonstrates how to use the new modular contract service
 * in different scenarios.
 */

import React, { useState } from 'react';
import { 
  useAuctionOperations, 
  useServiceStatus, 
  useWalletStatus,
  generateTestAuctionParams,
  formatErrorMessage 
} from './index';

// Example 1: Basic Auction Creation Component
export function AuctionCreationExample() {
  const { createAuction, isLoading, error, isReady } = useAuctionOperations();
  const { isConnected, walletAddress } = useWalletStatus();
  const [result, setResult] = useState<string>('');

  const handleCreateAuction = async () => {
    if (!isReady || !walletAddress) return;

    try {
      const params = generateTestAuctionParams(walletAddress);
      const receipt = await createAuction(params);
      setResult(`Auction created! Transaction: ${receipt.transactionHash}`);
    } catch (err) {
      setResult(`Error: ${formatErrorMessage(err as Error)}`);
    }
  };

  return (
    <div className="p-4 border rounded">
      <h3>Create Auction Example</h3>
      <p>Wallet Connected: {isConnected ? 'Yes' : 'No'}</p>
      <p>Wallet Address: {walletAddress || 'Not connected'}</p>
      <p>Service Ready: {isReady ? 'Yes' : 'No'}</p>
      
      <button 
        onClick={handleCreateAuction}
        disabled={!isReady || isLoading}
        className="px-4 py-2 bg-blue-500 text-white rounded disabled:opacity-50"
      >
        {isLoading ? 'Creating...' : 'Create Test Auction'}
      </button>
      
      {error && <p className="text-red-500">Error: {error}</p>}
      {result && <p className="text-green-500">{result}</p>}
    </div>
  );
}

// Example 2: Service Status Monitor
export function ServiceStatusExample() {
  const status = useServiceStatus();

  if (!status) {
    return <div>Loading service status...</div>;
  }

  return (
    <div className="p-4 border rounded">
      <h3>Service Status</h3>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>Initialized: {status.isInitialized ? '✅' : '❌'}</div>
        <div>Wallet Connected: {status.isWalletConnected ? '✅' : '❌'}</div>
        <div>Network: {status.network}</div>
        <div>Contract: {status.contractAddress}</div>
        <div>Wallet: {status.walletAddress}</div>
      </div>
    </div>
  );
}

// Example 3: Contract Testing Component
export function ContractTestingExample() {
  const { testContract, isLoading, error } = useAuctionOperations();
  const [testResults, setTestResults] = useState<any>(null);

  const handleTestContract = async () => {
    try {
      const results = await testContract();
      setTestResults(results);
    } catch (err) {
      console.error('Test failed:', err);
    }
  };

  return (
    <div className="p-4 border rounded">
      <h3>Contract Testing</h3>
      
      <button 
        onClick={handleTestContract}
        disabled={isLoading}
        className="px-4 py-2 bg-green-500 text-white rounded disabled:opacity-50"
      >
        {isLoading ? 'Testing...' : 'Run Contract Tests'}
      </button>
      
      {error && <p className="text-red-500">Error: {error}</p>}
      
      {testResults && (
        <div className="mt-4">
          <h4>Test Results:</h4>
          <pre className="bg-gray-100 p-2 rounded text-sm">
            {JSON.stringify(testResults, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

// Example 4: Complete Dashboard
export function ContractDashboard() {
  return (
    <div className="space-y-4">
      <h2>Contract Service Dashboard</h2>
      <ServiceStatusExample />
      <AuctionCreationExample />
      <ContractTestingExample />
    </div>
  );
}








