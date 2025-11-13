'use client';

import React, { useState, useEffect } from 'react';
import { Clock, AlertCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface TradingWindowDisplayProps {
  expiresAt: number; // Unix timestamp in seconds
  meetingStartTime?: number; // Unix timestamp in seconds
  reason?: 'meeting_start' | '24h_limit' | 'expired';
  onExpire?: () => void;
}

/**
 * Trading Window Display Component
 * 
 * Shows a countdown timer for the NFT trading window with visual urgency indicators.
 * 
 * Features:
 * - Real-time countdown updates
 * - Color-coded urgency levels (green > yellow > orange > red)
 * - Different messages based on window status
 * - Automatic expiration detection
 * - Responsive design
 * 
 * Requirements: 1.5, 9.4, 9.5
 */
export default function TradingWindowDisplay({ 
  expiresAt, 
  meetingStartTime,
  reason,
  onExpire
}: TradingWindowDisplayProps) {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isExpired, setIsExpired] = useState<boolean>(false);

  useEffect(() => {
    const updateTimer = () => {
      const now = Math.floor(Date.now() / 1000);
      const remaining = expiresAt - now;
      
      setTimeRemaining(Math.max(0, remaining));
      
      const expired = remaining <= 0;
      if (expired && !isExpired) {
        setIsExpired(true);
        // Call expiration callback
        if (onExpire) {
          onExpire();
        }
      }
    };

    // Update immediately
    updateTimer();

    // Update every second
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, isExpired, onExpire]);

  const formatTime = (seconds: number): string => {
    if (seconds <= 0) return '0h 0m 0s';

    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    }
    return `${hours}h ${minutes}m ${secs}s`;
  };

  const getUrgencyLevel = (): 'expired' | 'critical' | 'warning' | 'caution' | 'normal' => {
    if (isExpired) return 'expired';
    if (timeRemaining < 1800) return 'critical'; // < 30 minutes
    if (timeRemaining < 3600) return 'warning'; // < 1 hour
    if (timeRemaining < 7200) return 'caution'; // < 2 hours
    return 'normal';
  };

  const getUrgencyColor = (): string => {
    const level = getUrgencyLevel();
    switch (level) {
      case 'expired':
        return 'text-red-600 dark:text-red-400 border-red-500/30 bg-red-500/10';
      case 'critical':
        return 'text-red-500 dark:text-red-400 border-red-500/30 bg-red-500/10';
      case 'warning':
        return 'text-orange-500 dark:text-orange-400 border-orange-500/30 bg-orange-500/10';
      case 'caution':
        return 'text-yellow-500 dark:text-yellow-400 border-yellow-500/30 bg-yellow-500/10';
      default:
        return 'text-green-600 dark:text-green-400 border-green-500/30 bg-green-500/10';
    }
  };

  const getStatusMessage = (): string => {
    if (isExpired) return 'Trading Closed';
    
    const level = getUrgencyLevel();
    switch (level) {
      case 'critical':
        return 'Trading Closes Very Soon!';
      case 'warning':
        return 'Trading Closes Soon!';
      case 'caution':
        return 'Trading Window Closing';
      default:
        return 'Trading Active';
    }
  };

  const getStatusDescription = (): string => {
    if (isExpired) {
      if (reason === 'meeting_start') {
        return 'Meeting has started - trading is now closed';
      }
      return 'Trading window has expired';
    }
    
    if (reason === 'meeting_start') {
      return 'Trading closes when meeting starts';
    }
    if (reason === '24h_limit') {
      return 'Trading closes 24 hours after auction end';
    }
    return 'Time remaining to trade this NFT';
  };

  const getIcon = () => {
    const level = getUrgencyLevel();
    const iconClass = "w-5 h-5";
    
    switch (level) {
      case 'expired':
        return <AlertCircle className={iconClass} />;
      case 'critical':
      case 'warning':
        return <AlertTriangle className={`${iconClass} animate-pulse`} />;
      case 'caution':
        return <Clock className={`${iconClass} animate-pulse`} />;
      default:
        return <CheckCircle className={iconClass} />;
    }
  };

  const getBadgeVariant = (): 'default' | 'destructive' | 'outline' | 'secondary' => {
    const level = getUrgencyLevel();
    switch (level) {
      case 'expired':
      case 'critical':
        return 'destructive';
      case 'warning':
      case 'caution':
        return 'outline';
      default:
        return 'default';
    }
  };

  return (
    <Card 
      className={`border-2 ${getUrgencyColor()} transition-all duration-300 shadow-sm hover:shadow-md`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5" aria-hidden="true">
              {getIcon()}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h3 className="font-semibold text-base sm:text-lg">
                  {getStatusMessage()}
                </h3>
                <Badge 
                  variant={getBadgeVariant()} 
                  className="text-xs"
                  aria-label={`Trading window status: ${isExpired ? 'Closed' : 'Active'}`}
                >
                  {isExpired ? 'Closed' : 'Active'}
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {getStatusDescription()}
              </p>
            </div>
          </div>
          
          <div className="text-left sm:text-right">
            <div 
              className={`text-3xl sm:text-4xl font-bold font-mono tracking-tight ${
                isExpired ? 'opacity-50' : ''
              }`}
              aria-label={`Time remaining: ${formatTime(timeRemaining)}`}
            >
              {formatTime(timeRemaining)}
            </div>
            {!isExpired && expiresAt > 0 && (
              <p className="text-xs text-muted-foreground mt-2">
                <span className="sr-only">Trading window closes on </span>
                Closes: {new Date(expiresAt * 1000).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            )}
            {isExpired && (
              <p className="text-xs text-muted-foreground mt-2">
                Trading is no longer available
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
