'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';
import { Video, CheckCircle, XCircle, AlertCircle, ExternalLink } from 'lucide-react';

export default function MeetingAccessTest() {
  const { user, walletAddress } = useAuth();
  const [testResults, setTestResults] = useState<any[]>([]);
  const [testing, setTesting] = useState(false);

  // Test meeting creation API
  const testMeetingCreation = async () => {
    try {
      console.log('🎥 Testing meeting creation API...');
      
      const requestBody = {
        hostName: 'Test Host',
        hostEmail: 'host@test.com',
        guestName: 'Test Guest',
        guestEmail: 'guest@test.com',
        meetingName: 'Test Meeting',
        duration: 60
      };

      const response = await fetch('https://saigreen.cloud/api/meetings/create-direct', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();
      
      const testResult = {
        test: 'Meeting Creation API',
        success: response.ok && data.success,
        details: {
          status: response.status,
          data: data,
          requestBody: requestBody
        },
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      
      if (response.ok && data.success) {
        toast.success('Meeting creation API test passed');
        return data;
      } else {
        throw new Error(`API returned error: ${data.error || 'Unknown error'}`);
      }
      
    } catch (error: any) {
      const testResult = {
        test: 'Meeting Creation API',
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      toast.error(`Meeting creation test failed: ${error.message}`);
      return null;
    }
  };

  // Test meeting access API (simulation)
  const testMeetingAccess = async (auctionId: string = '123') => {
    try {
      console.log(`🎥 Testing meeting access API for auction ${auctionId}...`);
      
      const response = await fetch(`/api/meetings/join-gated/${auctionId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || 'test-token'}`
        },
        body: JSON.stringify({
          burnTransactionHash: '0x1234567890abcdef',
          tokenId: '1'
        })
      });

      const data = await response.json();
      
      const testResult = {
        test: 'Meeting Access API',
        success: response.ok && data.success,
        details: {
          status: response.status,
          data: data,
          auctionId: auctionId
        },
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      
      if (response.ok && data.success) {
        toast.success('Meeting access API test passed');
        return data;
      } else {
        throw new Error(`API returned error: ${data.error || 'Unknown error'}`);
      }
      
    } catch (error: any) {
      const testResult = {
        test: 'Meeting Access API',
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      toast.error(`Meeting access test failed: ${error.message}`);
      return null;
    }
  };

  // Test Jitsi integration
  const testJitsiIntegration = async () => {
    try {
      console.log('🎥 Testing Jitsi integration...');
      
      // Check if Jitsi SDK is available
      const jitsiAvailable = typeof window !== 'undefined' && 
        (window as any).JitsiMeetExternalAPI;
      
      const testResult = {
        test: 'Jitsi Integration',
        success: jitsiAvailable,
        details: {
          jitsiAvailable: jitsiAvailable,
          userAgent: navigator.userAgent,
          windowObject: typeof window !== 'undefined'
        },
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      
      if (jitsiAvailable) {
        toast.success('Jitsi integration test passed');
      } else {
        toast.error('Jitsi SDK not available');
      }
      
      return jitsiAvailable;
      
    } catch (error: any) {
      const testResult = {
        test: 'Jitsi Integration',
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      toast.error(`Jitsi integration test failed: ${error.message}`);
      return false;
    }
  };

  // Test complete meeting flow
  const testCompleteMeetingFlow = async () => {
    try {
      console.log('🎥 Testing complete meeting flow...');
      
      // Step 1: Create meeting
      const meetingData = await testMeetingCreation();
      if (!meetingData) {
        throw new Error('Meeting creation failed');
      }
      
      // Step 2: Test meeting access
      await testMeetingAccess('123');
      
      // Step 3: Test Jitsi integration
      const jitsiAvailable = await testJitsiIntegration();
      
      const testResult = {
        test: 'Complete Meeting Flow',
        success: meetingData && jitsiAvailable,
        details: {
          meetingCreated: !!meetingData,
          jitsiAvailable: jitsiAvailable,
          meetingUrl: meetingData?.participants?.host?.url
        },
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      
      if (meetingData && jitsiAvailable) {
        toast.success('Complete meeting flow test passed');
      } else {
        toast.error('Complete meeting flow test failed');
      }
      
    } catch (error: any) {
      const testResult = {
        test: 'Complete Meeting Flow',
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      
      setTestResults(prev => [...prev, testResult]);
      toast.error(`Complete meeting flow test failed: ${error.message}`);
    }
  };

  // Run all meeting tests
  const runAllMeetingTests = async () => {
    setTesting(true);
    setTestResults([]);
    
    try {
      await testMeetingCreation();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      await testMeetingAccess();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      await testJitsiIntegration();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      await testCompleteMeetingFlow();
      
      toast.success('All meeting tests completed');
    } catch (error: any) {
      toast.error(`Meeting test suite failed: ${error.message}`);
    } finally {
      setTesting(false);
    }
  };

  if (!user || !walletAddress) {
    return (
      <div className="p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center">
          <AlertCircle className="w-5 h-5 text-yellow-600 mr-2" />
          <p className="text-yellow-800">Please connect your wallet to test meeting functionality.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          🎥 Meeting Access Test Suite
        </h2>
        <p className="text-gray-600 mb-4">
          Test the complete meeting creation and access functionality.
        </p>
        
        <div className="flex space-x-4">
          <Button
            onClick={testMeetingCreation}
            disabled={testing}
            variant="outline"
          >
            Test Meeting Creation
          </Button>
          
          <Button
            onClick={() => testMeetingAccess()}
            disabled={testing}
            variant="outline"
          >
            Test Meeting Access
          </Button>
          
          <Button
            onClick={testJitsiIntegration}
            disabled={testing}
            variant="outline"
          >
            Test Jitsi Integration
          </Button>
          
          <Button
            onClick={runAllMeetingTests}
            disabled={testing}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {testing ? 'Running Tests...' : 'Run All Tests'}
          </Button>
        </div>
      </div>

      {/* Test Results */}
      {testResults.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Test Results ({testResults.length})
          </h3>
          
          <div className="space-y-3">
            {testResults.map((result, index) => (
              <div key={index} className={`border rounded-lg p-4 ${
                result.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start">
                    {result.success ? (
                      <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 mr-3 mt-0.5" />
                    )}
                    
                    <div>
                      <h4 className="font-medium text-gray-900">
                        {result.test}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        {result.success ? 'Test passed' : `Test failed: ${result.error}`}
                      </p>
                      {result.details && (
                        <div className="mt-3">
                          <pre className="text-xs text-gray-500 bg-white p-2 rounded border overflow-x-auto">
                            {JSON.stringify(result.details, null, 2)}
                          </pre>
                          {result.details.meetingUrl && (
                            <div className="mt-2">
                              <a
                                href={result.details.meetingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
                              >
                                <ExternalLink className="w-4 h-4 mr-1" />
                                Open Meeting URL
                              </a>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <span className="text-xs text-gray-500">
                    {new Date(result.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


