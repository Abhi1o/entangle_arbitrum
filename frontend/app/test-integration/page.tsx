'use client';

import React, { useState } from 'react';
import NFTBurnTest from '@/components/test/NFTBurnTest';
import MeetingAccessTest from '@/components/test/MeetingAccessTest';
import { useAuth } from '@/hooks/use-auth';
import { ArrowLeft, Flame, Video, CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function TestIntegrationPage() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'nft' | 'meeting'>('nft');

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Authentication Required
          </h2>
          <p className="text-gray-600 mb-6">
            Please authenticate to access the integration test suite.
          </p>
          <Link href="/">
            <Button>
              Go to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Link href="/dashboard">
                <Button variant="outline" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                Integration Test Suite
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('nft')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'nft'
                    ? 'border-red-500 text-red-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Flame className="w-4 h-4 mr-2 inline" />
                NFT Burning Tests
              </button>
              <button
                onClick={() => setActiveTab('meeting')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'meeting'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Video className="w-4 h-4 mr-2 inline" />
                Meeting Access Tests
              </button>
            </nav>
          </div>
        </div>

        {/* Test Content */}
        <div className="space-y-6">
          {activeTab === 'nft' && (
            <div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                <div className="flex items-start">
                  <Flame className="w-5 h-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-medium text-red-800">
                      NFT Burning Test Suite
                    </h3>
                    <p className="text-sm text-red-700 mt-1">
                      Test the complete NFT burning flow including eligibility checks, 
                      smart contract interactions, and meeting access generation.
                    </p>
                  </div>
                </div>
              </div>
              <NFTBurnTest />
            </div>
          )}

          {activeTab === 'meeting' && (
            <div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-start">
                  <Video className="w-5 h-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
                  <div>
                    <h3 className="text-sm font-medium text-blue-800">
                      Meeting Access Test Suite
                    </h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Test meeting creation APIs, Jitsi integration, and complete 
                      meeting access flow for both hosts and attendees.
                    </p>
                  </div>
                </div>
              </div>
              <MeetingAccessTest />
            </div>
          )}
        </div>

        {/* Integration Summary */}
        <div className="mt-12 bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            🚀 Integration Test Summary
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">NFT Burning Flow</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Load burnable NFTs from user wallet
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Check NFT burn eligibility
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Execute smart contract burn transaction
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Generate meeting access after burn
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Redirect to Jitsi meeting room
                </li>
              </ul>
            </div>
            
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">Meeting Access Flow</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Test meeting creation API
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Verify Jitsi SDK integration
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Test meeting URL generation
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Validate meeting room access
                </li>
                <li className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Test complete meeting flow
                </li>
              </ul>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h5 className="font-medium text-gray-900 mb-2">Test Instructions:</h5>
            <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
              <li>Connect your Para wallet to authenticate</li>
              <li>Run NFT burning tests to verify smart contract integration</li>
              <li>Run meeting access tests to verify API endpoints</li>
              <li>Test complete flow from NFT burn to meeting access</li>
              <li>Verify all components work together seamlessly</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}


