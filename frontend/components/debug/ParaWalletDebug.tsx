"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAccount } from '@getpara/react-sdk';
import { ParaTransactionTest } from './ParaTransactionTest';

export function ParaWalletDebug() {
  const accountData = useAccount();
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [isVisible, setIsVisible] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Memoize the debug info to prevent unnecessary recalculations
  const memoizedDebugInfo = useMemo(() => {
    const info: any = {
      timestamp: new Date().toISOString(),
      paraWallet: {
        isConnected: accountData?.isConnected || false,
        account: accountData ? {
          hasWallets: (accountData.embedded?.wallets?.length || 0) > 0,
          userId: accountData.embedded?.userId,
          wallets: accountData.embedded?.wallets?.map((w: any) => ({
            id: w.id,
            address: w.address,
            type: w.type
          }))
        } : null
      },
      window: {
        para: typeof window !== 'undefined' ? {
          exists: !!(window as any).para,
          methods: typeof window !== 'undefined' && (window as any).para ? Object.keys((window as any).para) : []
        } : null,
        ethereum: typeof window !== 'undefined' ? {
          exists: !!(window as any).ethereum,
          isConnected: (window as any).ethereum?.isConnected?.() || false,
          accounts: (window as any).ethereum?.accounts || []
        } : null
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        paraApiKey: process.env.NEXT_PUBLIC_PARA_API_KEY ? 'Set' : 'Not Set',
        backendUrl: process.env.NEXT_PUBLIC_BACKEND_URL,
        avalancheRpc: process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL
      }
    };
    return info;
  }, [
    accountData?.isConnected,
    accountData?.embedded?.wallets,
    accountData?.embedded?.userId
  ]);

  // Update debug info only when memoized data changes
  useEffect(() => {
    setDebugInfo(memoizedDebugInfo);
  }, [memoizedDebugInfo]);

  // Set up interval for periodic updates
  useEffect(() => {
    if (isVisible) {
      intervalRef.current = setInterval(() => {
        setDebugInfo((prev: any) => ({
          ...prev,
          timestamp: new Date().toISOString()
        }));
      }, 5000);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };
    }
  }, [isVisible]);

  const testParaConnection = useCallback(async () => {
    try {
      console.log('🧪 Testing Para wallet connection...');
      
      if (typeof window !== 'undefined' && (window as any).para) {
        const para = (window as any).para;
        console.log('✅ Para object exists:', para);
        
        // Test available methods
        if (para.transfer) console.log('✅ para.transfer available');
        if (para.sendTransaction) console.log('✅ para.sendTransaction available');
        if (para.request) console.log('✅ para.request available');
        
        return 'Para wallet methods available';
      } else {
        return 'Para wallet not available';
      }
    } catch (error) {
      console.error('❌ Para connection test failed:', error);
      return `Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
    }
  }, []);

  const testSmartContractCall = useCallback(async () => {
    try {
      console.log('🧪 Testing smart contract call...');
      
      // This would test the getActiveAuctions call
      // For now, just return a placeholder
      return 'Smart contract test not implemented yet';
    } catch (error) {
      console.error('❌ Smart contract test failed:', error);
      return `Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
    }
  }, []);

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-4 right-4 bg-yellow-500 text-black px-3 py-2 rounded-full text-sm font-bold shadow-lg hover:bg-yellow-400 transition-colors z-50"
      >
        🐛 Debug
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 text-white p-6 rounded-lg max-w-4xl max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">🐛 Para Wallet Debug Panel</h2>
          <button
            onClick={() => setIsVisible(false)}
            className="text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Para Wallet Status */}
          <div className="bg-gray-800 p-4 rounded">
            <h3 className="font-bold mb-2">Para Wallet Status</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-400">Connected:</span>
                <span className={`ml-2 ${accountData?.isConnected ? 'text-green-400' : 'text-red-400'}`}>
                  {accountData?.isConnected ? '✅ Yes' : '❌ No'}
                </span>
              </div>
              {accountData && (
                <>
                  <div>
                    <span className="text-gray-400">Has Wallets:</span>
                    <span className={`ml-2 ${(accountData.embedded?.wallets?.length || 0) > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {(accountData.embedded?.wallets?.length || 0) > 0 ? '✅ Yes' : '❌ No'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">User ID:</span>
                    <span className="ml-2">{accountData.embedded?.userId}</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Wallets:</span>
                    <span className="ml-2">{accountData.embedded?.wallets?.length || 0}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Window Objects */}
          <div className="bg-gray-800 p-4 rounded">
            <h3 className="font-bold mb-2">Window Objects</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-400">Para:</span>
                <span className={`ml-2 ${debugInfo.window?.para?.exists ? 'text-green-400' : 'text-red-400'}`}>
                  {debugInfo.window?.para?.exists ? '✅ Available' : '❌ Not Available'}
                </span>
              </div>
              <div>
                <span className="text-gray-400">Ethereum:</span>
                <span className={`ml-2 ${debugInfo.window?.ethereum?.exists ? 'text-green-400' : 'text-red-400'}`}>
                  {debugInfo.window?.ethereum?.exists ? '✅ Available' : '❌ Not Available'}
                </span>
              </div>
              {debugInfo.window?.para?.methods && (
                <div>
                  <span className="text-gray-400">Para Methods:</span>
                  <span className="ml-2 text-blue-400">
                    {debugInfo.window.para.methods.join(', ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Environment Variables */}
          <div className="bg-gray-800 p-4 rounded">
            <h3 className="font-bold mb-2">Environment</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-400">Node Env:</span>
                <span className="ml-2">{debugInfo.environment?.nodeEnv}</span>
              </div>
              <div>
                <span className="text-gray-400">Para API Key:</span>
                <span className={`ml-2 ${debugInfo.environment?.paraApiKey === 'Set' ? 'text-green-400' : 'text-red-400'}`}>
                  {debugInfo.environment?.paraApiKey}
                </span>
              </div>
              <div>
                <span className="text-gray-400">Backend URL:</span>
                <span className="ml-2 text-blue-400">{debugInfo.environment?.backendUrl}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="bg-gray-800 p-4 rounded">
            <h3 className="font-bold mb-2">Test Actions</h3>
            <div className="space-y-2">
              <button
                onClick={testParaConnection}
                className="w-full bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded text-sm"
              >
                Test Para Connection
              </button>
              <button
                onClick={testSmartContractCall}
                className="w-full bg-green-600 hover:bg-green-700 px-3 py-2 rounded text-sm"
              >
                Test Smart Contract
              </button>
            </div>
          </div>
        </div>

        {/* Para Transaction Test */}
        <div className="mt-6 col-span-full">
          <ParaTransactionTest />
        </div>

        {/* Raw Debug Info */}
        <div className="mt-6 col-span-full">
          <h3 className="font-bold mb-2">Raw Debug Info</h3>
          <pre className="bg-gray-800 p-4 rounded text-xs overflow-auto max-h-40">
            {JSON.stringify(debugInfo, null, 2)}
          </pre>
        </div>

        {/* Timestamp */}
        <div className="mt-4 text-center text-sm text-gray-400">
          Last updated: {debugInfo.timestamp}
        </div>
      </div>
    </div>
  );
}
