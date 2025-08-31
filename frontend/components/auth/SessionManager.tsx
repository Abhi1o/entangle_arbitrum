"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, RefreshCw, Key, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { useCallback, useState } from "react";

interface SessionManagerProps {
  className?: string;
  showDetails?: boolean;
}


const SessionManager = ({ className, showDetails = false }: SessionManagerProps) => {
  const {
    isLoggedIn,
    backendSession,
    isSessionSyncing,
    exportAndSyncSession,
    validateSession,
    issueJwtToken,
    getStoredSession,
  } = useAuth();

  const [isValidating, setIsValidating] = useState(false);
  const [isIssuingJwt, setIsIssuingJwt] = useState(false);

  const handleSyncSession = useCallback(async () => {
    try {
      const result = await exportAndSyncSession();
      if (result?.success) {
        toast.success('Session synchronized with backend!');
      } else {
        toast.error('Failed to sync session');
      }
    } catch (error) {
      console.error('Session sync error:', error);
      toast.error('Session sync failed');
    }
  }, [exportAndSyncSession]);

  const handleValidateSession = useCallback(async () => {
    setIsValidating(true);
    try {
      const isValid = await validateSession();
      if (isValid) {
        toast.success('Session validated successfully!');
      } else {
        toast.error('Session validation failed');
      }
    } catch (error) {
      console.error('Session validation error:', error);
      toast.error('Session validation failed');
    } finally {
      setIsValidating(false);
    }
  }, [validateSession]);

  const handleIssueJwt = useCallback(async () => {
    setIsIssuingJwt(true);
    try {
      const jwtResult = await issueJwtToken();
      if (jwtResult) {
        toast.success('JWT token issued successfully!');
        console.log('JWT Token:', jwtResult.token);
        console.log('Key ID:', jwtResult.keyId);
      } else {
        toast.error('Failed to issue JWT token');
      }
    } catch (error) {
      console.error('JWT issuance error:', error);
      toast.error('JWT token issuance failed');
    } finally {
      setIsIssuingJwt(false);
    }
  }, [issueJwtToken]);

  const getSessionStatus = () => {
    if (!isLoggedIn) return { status: 'disconnected', text: 'Not Connected', icon: XCircle, color: 'text-red-400' };
    if (backendSession) return { status: 'connected', text: 'Connected', icon: CheckCircle, color: 'text-green-400' };
    return { status: 'pending', text: 'Pending Sync', icon: AlertCircle, color: 'text-yellow-400' };
  };

  const sessionStatus = getSessionStatus();
  const storedSession = getStoredSession();

  if (!isLoggedIn) {
    return null;
  }

  return (
    <Card className={`bg-surface-level2 border-border-light ${className || ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-yellow-400" />
            <CardTitle className="text-white text-lg">Session Management</CardTitle>
          </div>
          <Badge 
            variant="outline" 
            className={`${sessionStatus.color} border-current`}
          >
            <sessionStatus.icon className="w-3 h-3 mr-1" />
            {sessionStatus.text}
          </Badge>
        </div>
        <CardDescription className="text-gray-400">
          Manage your Para session and backend synchronization
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {showDetails && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-300">Local Session</span>
              <span className={storedSession ? 'text-green-400' : 'text-red-400'}>
                {storedSession ? 'Stored' : 'Not Found'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-300">Backend Session</span>
              <span className={backendSession ? 'text-green-400' : 'text-red-400'}>
                {backendSession ? 'Active' : 'Inactive'}
              </span>
            </div>
            {backendSession && (
              <div className="text-xs text-gray-500 bg-black/20 p-2 rounded">
                User ID: {backendSession.user?.id}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Button
            onClick={handleSyncSession}
            disabled={isSessionSyncing}
            variant="outline"
            className="w-full bg-black/20 border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/20 hover:border-yellow-400"
          >
            <Shield className="w-4 h-4 mr-2" />
            {isSessionSyncing ? 'Syncing...' : 'Sync Session'}
          </Button>
          
          <Button
            onClick={handleValidateSession}
            disabled={isValidating || isSessionSyncing}
            variant="outline"
            className="w-full bg-black/20 border-blue-500/30 text-blue-400 hover:bg-blue-500/20 hover:border-blue-400"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isValidating ? 'animate-spin' : ''}`} />
            {isValidating ? 'Validating...' : 'Validate Session'}
          </Button>
          
          <Button
            onClick={handleIssueJwt}
            disabled={isIssuingJwt || isSessionSyncing}
            variant="outline"
            className="w-full bg-black/20 border-purple-500/30 text-purple-400 hover:bg-purple-500/20 hover:border-purple-400"
          >
            <Key className="w-4 h-4 mr-2" />
            {isIssuingJwt ? 'Issuing...' : 'Issue JWT Token'}
          </Button>
        </div>

        {showDetails && (
          <div className="text-xs text-gray-500 pt-2 border-t border-border-light">
            <p>Session data is automatically synced when you log in and kept alive every 5 minutes.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SessionManager;
