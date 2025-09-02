'use client';

import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, CheckCircle, XCircle, AlertCircle, RefreshCw } from 'lucide-react';

export const AuthenticationFlow: React.FC = () => {
  const {
    isLoggedIn,
    walletAddress,
    userInfo,
    walletType,
    account,
    isHydrated,
    backendSession,
    authStatus,
    isSessionSyncing,
    isApiAvailable,
    authenticateWithPara,
    exportAndSyncSession,
    validateSession,
    verifyAuthStatus,
    refreshAuth,
    clearSession,
    getStoredSession,
    getAuthToken,
    getUserDetails
  } = useAuth();

  const [isLoading, setIsLoading] = useState(false);

  const handleAuthenticate = async () => {
    setIsLoading(true);
    try {
      await authenticateWithPara();
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshAuth = async () => {
    setIsLoading(true);
    try {
      await refreshAuth();
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyStatus = async () => {
    setIsLoading(true);
    try {
      await verifyAuthStatus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearSession = () => {
    clearSession();
  };

  const getStatusIcon = (status: boolean) => {
    return status ? (
      <CheckCircle className="h-4 w-4 text-green-500" />
    ) : (
      <XCircle className="h-4 w-4 text-red-500" />
    );
  };

  const getStatusBadge = (status: boolean, label: string) => {
    return (
      <Badge variant={status ? "default" : "destructive"} className="flex items-center gap-1">
        {getStatusIcon(status)}
        {label}
      </Badge>
    );
  };

  if (!isHydrated) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Authentication Status</CardTitle>
          <CardDescription>Loading...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-4">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Para Wallet Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span>Para Wallet Status</span>
            {getStatusBadge(isLoggedIn as boolean, isLoggedIn ? "Connected" : "Disconnected")}
          </CardTitle>
          <CardDescription>
            Current Para wallet connection status and user information
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">User ID</label>
              <p className="text-sm">{userInfo || "Not available"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Wallet Address</label>
              <p className="text-sm font-mono">{walletAddress || "Not available"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Wallet Type</label>
              <p className="text-sm">{walletType || "Not available"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Connection Status</label>
              <p className="text-sm">{account.isConnected ? "Connected" : "Disconnected"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Backend API Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span>Backend API Status</span>
            {getStatusBadge(isApiAvailable, isApiAvailable ? "Available" : "Unavailable")}
          </CardTitle>
          <CardDescription>
            Backend API connectivity and authentication status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">API Available</label>
              <p className="text-sm">{isApiAvailable ? "Yes" : "No"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Authentication Status</label>
              <p className="text-sm">{authStatus.isAuthenticated ? "Authenticated" : "Not Authenticated"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Has Wallet</label>
              <p className="text-sm">{authStatus.hasWallet ? "Yes" : "No"}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Session Syncing</label>
              <p className="text-sm">{isSessionSyncing ? "In Progress" : "Idle"}</p>
            </div>
          </div>

          {authStatus.user && (
            <div className="mt-4 p-3 bg-muted rounded-lg">
              <h4 className="text-sm font-medium mb-2">Backend User Info</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">ID:</span> {authStatus.user.id}
                </div>
                <div>
                  <span className="text-muted-foreground">Email:</span> {authStatus.user.email || "N/A"}
                </div>
                <div>
                  <span className="text-muted-foreground">Wallet:</span> {authStatus.user.walletAddress || "N/A"}
                </div>
                <div>
                  <span className="text-muted-foreground">Para User ID:</span> {authStatus.user.paraUserId || "N/A"}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Authentication Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Authentication Actions</CardTitle>
          <CardDescription>
            Manual authentication controls and session management
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Button
              onClick={handleAuthenticate}
              disabled={!isLoggedIn || !isApiAvailable || isLoading || isSessionSyncing}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Authenticating...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Authenticate with Para
                </>
              )}
            </Button>

            <Button
              onClick={handleRefreshAuth}
              disabled={!isLoggedIn || !isApiAvailable || isLoading || isSessionSyncing}
              variant="outline"
              className="w-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Refreshing...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh Auth
                </>
              )}
            </Button>

            <Button
              onClick={handleVerifyStatus}
              disabled={!isApiAvailable || isLoading}
              variant="outline"
              className="w-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <AlertCircle className="mr-2 h-4 w-4" />
                  Verify Status
                </>
              )}
            </Button>

            <Button
              onClick={handleClearSession}
              disabled={isLoading}
              variant="destructive"
              className="w-full"
            >
              Clear Session
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Session Information */}
      <Card>
        <CardHeader>
          <CardTitle>Session Information</CardTitle>
          <CardDescription>
            Current session data and authentication token
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium text-muted-foreground">Auth Token</label>
            <div className="mt-1 p-2 bg-muted rounded text-xs font-mono break-all">
              {getAuthToken() ? (
                <>
                  {getAuthToken()?.substring(0, 50)}...
                  <br />
                  <span className="text-muted-foreground">(Token truncated for display)</span>
                </>
              ) : (
                "No token available"
              )}
            </div>
          </div>

          <Separator />

          <div>
            <label className="text-sm font-medium text-muted-foreground">Stored Session</label>
            <div className="mt-1 p-2 bg-muted rounded text-xs">
              {getStoredSession() ? (
                <pre className="whitespace-pre-wrap">
                  {JSON.stringify(getStoredSession(), null, 2)}
                </pre>
              ) : (
                "No stored session"
              )}
            </div>
          </div>

          <Separator />

          <div>
            <label className="text-sm font-medium text-muted-foreground">Backend Session</label>
            <div className="mt-1 p-2 bg-muted rounded text-xs">
              {backendSession ? (
                <pre className="whitespace-pre-wrap">
                  {JSON.stringify(backendSession, null, 2)}
                </pre>
              ) : (
                "No backend session"
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User Details */}
      <Card>
        <CardHeader>
          <CardTitle>User Details</CardTitle>
          <CardDescription>
            Complete user information from Para wallet
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="p-2 bg-muted rounded text-xs">
            <pre className="whitespace-pre-wrap">
              {JSON.stringify(getUserDetails(), null, 2)}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
