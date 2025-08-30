"use client";

import { useAuth } from "@/hooks/use-auth";
import { SessionManager } from "@/components/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, Wallet, User, Activity } from "lucide-react";
import Container from "@/components/layout/container";

const DashboardPage = () => {
  const { isLoggedIn, walletAddress, userInfo, backendSession, isSessionSyncing } = useAuth();

  if (!isLoggedIn) {
    return (
      <Container className="py-12">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Please log in to access the dashboard</h1>
          <p className="text-gray-400">You need to be logged in to view your dashboard.</p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-12">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Dashboard</h1>
          <p className="text-gray-400">Manage your Para session and account</p>
        </div>

        {/* User Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="bg-surface-level2 border-border-light">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-blue-400" />
                <CardTitle className="text-white">User Info</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">User ID:</span>
                  <span className="text-white font-mono text-sm">{userInfo || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Status:</span>
                  <Badge variant="outline" className="text-green-400 border-green-400">
                    Active
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface-level2 border-border-light">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-green-400" />
                <CardTitle className="text-white">Wallet</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Address:</span>
                  <span className="text-white font-mono text-sm">
                    {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Type:</span>
                  <span className="text-white">Para Wallet</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface-level2 border-border-light">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-yellow-400" />
                <CardTitle className="text-white">Session Status</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Backend:</span>
                  <Badge 
                    variant="outline" 
                    className={backendSession ? 'text-green-400 border-green-400' : 'text-red-400 border-red-400'}
                  >
                    {backendSession ? 'Connected' : 'Disconnected'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Sync Status:</span>
                  <Badge 
                    variant="outline" 
                    className={isSessionSyncing ? 'text-yellow-400 border-yellow-400' : 'text-blue-400 border-blue-400'}
                  >
                    {isSessionSyncing ? 'Syncing...' : 'Idle'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Session Management */}
        <div className="max-w-2xl mx-auto">
          <SessionManager showDetails={true} />
        </div>

        {/* Backend Session Details */}
        {backendSession && (
          <Card className="bg-surface-level2 border-border-light max-w-2xl mx-auto">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-green-400" />
                <CardTitle className="text-white">Backend Session Details</CardTitle>
              </div>
              <CardDescription className="text-gray-400">
                Information about your active backend session
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Backend User ID:</span>
                  <span className="text-white font-mono text-sm">{backendSession.user?.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Wallet Address:</span>
                  <span className="text-white font-mono text-sm">{backendSession.user?.walletAddress}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Role:</span>
                  <span className="text-white">{backendSession.user?.role}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Status:</span>
                  <Badge variant="outline" className="text-green-400 border-green-400">
                    Active
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Container>
  );
};

export default DashboardPage;
