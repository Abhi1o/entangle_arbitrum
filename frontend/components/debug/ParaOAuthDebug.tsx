"use client";

import { useState, useEffect } from 'react';
import { useAccount, useClient } from '@getpara/react-sdk';
import { Button } from '@/components/ui/button';

export function ParaOAuthDebug() {
  const account = useAccount();
  const para = useClient();
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [isVisible, setIsVisible] = useState(false);
  const [oauthLogs, setOauthLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setOauthLogs(prev => [`${timestamp}: ${message}`, ...prev].slice(0, 20));
  };

  useEffect(() => {
    // Monitor network requests for OAuth calls
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const [url, options] = args;
      const urlString = url.toString();
      
      if (urlString.includes('api.beta.getpara.com') || urlString.includes('verify-oauth')) {
        addLog(`🌐 API Call: ${options?.method || 'GET'} ${urlString}`);
        
        try {
          const response = await originalFetch(...args);
          const clonedResponse = response.clone();
          
          if (response.status >= 400) {
            addLog(`❌ API Error: ${response.status} ${response.statusText}`);
            try {
              const errorBody = await clonedResponse.text();
              addLog(`❌ Error Body: ${errorBody}`);
            } catch (e) {
              addLog(`❌ Could not read error body: ${e}`);
            }
          } else {
            addLog(`✅ API Success: ${response.status}`);
          }
          
          return response;
        } catch (error) {
          addLog(`❌ Network Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
          throw error;
        }
      }
      
      return originalFetch(...args);
    };

    // Listen for Para events
    const handleParaEvent = (event: any) => {
      addLog(`📡 Para Event: ${event.type} - ${JSON.stringify(event.detail || {})}`);
    };

    // Add event listeners for various Para events
    const events = ['para-login', 'para-logout', 'para-error', 'para-account-creation', 'para-wallet-created'];
    events.forEach(eventType => {
      window.addEventListener(eventType, handleParaEvent);
    });

    return () => {
      window.fetch = originalFetch;
      events.forEach(eventType => {
        window.removeEventListener(eventType, handleParaEvent);
      });
    };
  }, []);

  useEffect(() => {
    const info = {
      timestamp: new Date().toISOString(),
      paraAccount: {
        isConnected: account?.isConnected || false,
        userId: account?.embedded?.userId,
        wallets: account?.embedded?.wallets?.map(w => ({
          id: w.id,
          address: w.address,
          type: w.type
        })) || []
      },
      paraClient: {
        exists: !!para,
        methods: para ? Object.getOwnPropertyNames(Object.getPrototypeOf(para)) : []
      },
      environment: {
        apiKey: process.env.NEXT_PUBLIC_PARA_API_KEY ? 
          `${process.env.NEXT_PUBLIC_PARA_API_KEY.substring(0, 10)}...` : 'Not Set',
        userAgent: typeof window !== 'undefined' ? navigator.userAgent : 'SSR',
        isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
        location: typeof window !== 'undefined' ? window.location.href : 'SSR'
      },
      localStorage: {
        paraKeys: typeof window !== 'undefined' ? Object.keys(localStorage).filter(key => key.includes('para') || key.includes('Para')) : []
      }
    };
    setDebugInfo(info);
  }, [account?.isConnected, account?.embedded?.userId, account?.embedded?.wallets?.length, para]);

  const testParaConnection = async () => {
    try {
      addLog('🧪 Testing Para connection...');
      
      if (!para) {
        addLog('❌ Para client not available');
        return;
      }

      addLog('✅ Para client available');
      addLog(`📋 Para client type: ${para.constructor.name}`);
      
      // Test if we can get user info
      try {
        const userId = para.getUserId();
        addLog(`👤 User ID: ${userId || 'None'}`);
      } catch (error) {
        addLog(`❌ getUserId failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }

    } catch (error) {
      addLog(`❌ Para connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const clearLogs = () => {
    setOauthLogs([]);
  };

  const forceCompleteLogin = () => {
    try {
      addLog('🚀 Attempting to force complete Para login...');
      
      // Check if Para wallet has wallets but is stuck
      if (account?.embedded?.wallets && account.embedded.wallets.length > 0) {
        addLog(`✅ Para wallet has ${account.embedded.wallets.length} wallets:`);
        account.embedded.wallets.forEach((wallet, index) => {
          addLog(`   ${index + 1}. ${wallet.address} (${wallet.type})`);
        });
        
        // Try to trigger login completion
        if (para && typeof (para as any).completeLogin === 'function') {
          addLog('🔄 Calling para.completeLogin()...');
          (para as any).completeLogin();
        } else {
          addLog('ℹ️ para.completeLogin() not available');
        }
        
        // Check modal state and try to close it
        const modalState = localStorage.getItem('@PARA/modalState');
        if (modalState) {
          addLog(`📋 Modal state: ${modalState}`);
          try {
            const parsedState = JSON.parse(modalState);
            if (parsedState.state?.step !== 'COMPLETED') {
              addLog('🔄 Setting modal state to completed...');
              localStorage.setItem('@PARA/modalState', JSON.stringify({
                ...parsedState,
                state: { ...parsedState.state, step: 'COMPLETED' }
              }));
            }
          } catch (e) {
            addLog(`❌ Failed to parse modal state: ${e}`);
          }
        }
        
        addLog('✅ Login force completion attempted');
      } else {
        addLog('❌ No Para wallets found - login may not be complete');
      }
    } catch (error) {
      addLog(`❌ Force login failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const clearParaStorage = () => {
    try {
      const paraKeys = Object.keys(localStorage).filter(key => 
        key.includes('para') || key.includes('Para') || key.includes('PARA')
      );
      
      paraKeys.forEach(key => {
        addLog(`🗑️ Removing localStorage key: ${key} = ${localStorage.getItem(key)?.substring(0, 100)}...`);
        localStorage.removeItem(key);
      });
      
      const sessionKeys = Object.keys(sessionStorage).filter(key => 
        key.includes('para') || key.includes('Para') || key.includes('PARA')
      );
      
      sessionKeys.forEach(key => {
        addLog(`🗑️ Removing sessionStorage key: ${key} = ${sessionStorage.getItem(key)?.substring(0, 100)}...`);
        sessionStorage.removeItem(key);
      });

      addLog('✅ Para storage cleared - refresh the page to restart Para wallet');
      addLog('🔄 Refreshing page in 2 seconds...');
      
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      addLog(`❌ Failed to clear storage: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-16 z-[99999] right-4 bg-red-500 text-white px-3 py-2 rounded-full text-sm font-bold shadow-lg hover:bg-red-400 transition-colors z-50"
      >
        🔍 OAuth Debug
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black  z-[99999] bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 text-white p-6 rounded-lg max-w-6xl max-h-[90vh] overflow-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">🔍 Para OAuth Debug Panel</h2>
          <button
            onClick={() => setIsVisible(false)}
            className="text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Connection Status */}
          <div className="bg-gray-800 p-4 rounded">
            <h3 className="font-bold mb-2">🔗 Connection Status</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-400">Para Connected:</span>
                <span className={`ml-2 ${account?.isConnected ? 'text-green-400' : 'text-red-400'}`}>
                  {account?.isConnected ? '✅ Yes' : '❌ No'}
                </span>
              </div>
              <div>
                <span className="text-gray-400">User ID:</span>
                <span className="ml-2">{account?.embedded?.userId || 'None'}</span>
              </div>
              <div>
                <span className="text-gray-400">Wallets:</span>
                <span className="ml-2">{account?.embedded?.wallets?.length || 0}</span>
              </div>
              <div>
                <span className="text-gray-400">Secure Context:</span>
                <span className={`ml-2 ${window.isSecureContext ? 'text-green-400' : 'text-red-400'}`}>
                  {window.isSecureContext ? '✅ Yes' : '❌ No'}
                </span>
              </div>
            </div>
          </div>

          {/* Environment Info */}
          <div className="bg-gray-800 p-4 rounded">
            <h3 className="font-bold mb-2">🌍 Environment</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-400">API Key:</span>
                <span className="ml-2 text-blue-400">{debugInfo.environment?.apiKey}</span>
              </div>
              <div>
                <span className="text-gray-400">URL:</span>
                <span className="ml-2 text-blue-400 break-all">{debugInfo.environment?.location}</span>
              </div>
              <div>
                <span className="text-gray-400">Para Storage Keys:</span>
                <span className="ml-2">{debugInfo.localStorage?.paraKeys?.length || 0}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="bg-gray-800 p-4 rounded ">
            <h3 className="font-bold mb-2">🧪 Test Actions</h3>
            <div className="space-y-2">
              <Button
                onClick={testParaConnection}
                className="w-full bg-blue-600 hover:bg-blue-700 text-sm"
              >
                Test Para Connection
              </Button>
              <Button
                onClick={forceCompleteLogin}
                className="w-full bg-green-600 hover:bg-green-700 text-sm"
              >
                Force Complete Login
              </Button>
              <Button
                onClick={clearParaStorage}
                className="w-full bg-orange-600 hover:bg-orange-700 text-sm"
              >
                Clear Para Storage
              </Button>
              <Button
                onClick={clearLogs}
                className="w-full bg-gray-600 hover:bg-gray-700 text-sm"
              >
                Clear Logs
              </Button>
            </div>
          </div>

          {/* Debug Info */}
          <div className="bg-gray-800 p-4 rounded">
            <h3 className="font-bold mb-2">📊 Debug Info</h3>
            <pre className="text-xs overflow-auto max-h-40 bg-gray-900 p-2 rounded">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
          </div>
        </div>

        {/* OAuth Logs */}
        <div className="mt-6">
          <h3 className="font-bold mb-2">📡 OAuth Activity Logs</h3>
          <div className="bg-black text-green-400 p-4 rounded font-mono text-xs max-h-60 overflow-y-auto">
            {oauthLogs.length === 0 ? (
              <div className="text-gray-500">No OAuth activity logged yet...</div>
            ) : (
              oauthLogs.map((log, index) => (
                <div key={index} className="mb-1">{log}</div>
              ))
            )}
          </div>
        </div>

        <div className="mt-4 text-center text-sm text-gray-400">
          Last updated: {debugInfo.timestamp}
        </div>
      </div>
    </div>
  );
}
