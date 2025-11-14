'use client';

import React, { useState } from 'react';
import TradingWindowDisplay from '@/components/marketplace/TradingWindowDisplay';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Test page for Trading Window Countdown Display
 * 
 * This page allows manual testing of the trading window countdown
 * with different time scenarios.
 */
export default function TestTradingWindowPage() {
  const [scenario, setScenario] = useState<string>('2hours');
  const [expiresAt, setExpiresAt] = useState<number>(() => {
    const now = Math.floor(Date.now() / 1000);
    return now + (2 * 60 * 60); // 2 hours from now
  });

  const scenarios = {
    '30seconds': { label: '30 Seconds', seconds: 30 },
    '5minutes': { label: '5 Minutes', seconds: 5 * 60 },
    '30minutes': { label: '30 Minutes (Critical)', seconds: 30 * 60 },
    '1hour': { label: '1 Hour (Warning)', seconds: 60 * 60 },
    '2hours': { label: '2 Hours (Caution)', seconds: 2 * 60 * 60 },
    '6hours': { label: '6 Hours (Normal)', seconds: 6 * 60 * 60 },
    '1day': { label: '1 Day', seconds: 24 * 60 * 60 },
    '2days': { label: '2 Days', seconds: 2 * 24 * 60 * 60 },
    'expired': { label: 'Already Expired', seconds: -10 },
  };

  const handleScenarioChange = (scenarioKey: string) => {
    setScenario(scenarioKey);
    const now = Math.floor(Date.now() / 1000);
    const seconds = scenarios[scenarioKey as keyof typeof scenarios].seconds;
    setExpiresAt(now + seconds);
  };

  const handleExpire = () => {
    console.log('✅ Trading window expired!');
    alert('Trading window has expired!');
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">Trading Window Countdown Test</h1>
          <p className="text-muted-foreground">
            Test the trading window countdown display with different time scenarios
          </p>
        </div>

        {/* Scenario Selector */}
        <Card>
          <CardHeader>
            <CardTitle>Select Test Scenario</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {Object.entries(scenarios).map(([key, { label }]) => (
                <Button
                  key={key}
                  variant={scenario === key ? 'default' : 'outline'}
                  onClick={() => handleScenarioChange(key)}
                  className="w-full"
                >
                  {label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Current Scenario Info */}
        <Card>
          <CardHeader>
            <CardTitle>Current Scenario Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Scenario:</span>
              <span className="font-semibold">
                {scenarios[scenario as keyof typeof scenarios].label}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Expires At (Unix):</span>
              <span className="font-mono text-sm">{expiresAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Expires At (Date):</span>
              <span className="text-sm">
                {new Date(expiresAt * 1000).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Current Time (Unix):</span>
              <span className="font-mono text-sm">
                {Math.floor(Date.now() / 1000)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Trading Window Display - Meeting Start Reason */}
        <div>
          <h2 className="text-xl font-semibold mb-3">
            Scenario 1: Meeting Start Reason
          </h2>
          <TradingWindowDisplay
            expiresAt={expiresAt}
            meetingStartTime={expiresAt}
            reason="meeting_start"
            onExpire={handleExpire}
          />
        </div>

        {/* Trading Window Display - 24h Limit Reason */}
        <div>
          <h2 className="text-xl font-semibold mb-3">
            Scenario 2: 24-Hour Limit Reason
          </h2>
          <TradingWindowDisplay
            expiresAt={expiresAt}
            reason="meeting_start"
            onExpire={handleExpire}
          />
        </div>

        {/* Trading Window Display - No Reason */}
        <div>
          <h2 className="text-xl font-semibold mb-3">
            Scenario 3: Default (No Specific Reason)
          </h2>
          <TradingWindowDisplay
            expiresAt={expiresAt}
            onExpire={handleExpire}
          />
        </div>

        {/* Testing Instructions */}
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle>Testing Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>✅ <strong>Verify the following:</strong></p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Countdown updates every second</li>
              <li>Time format is correct (days, hours, minutes, seconds)</li>
              <li>Urgency levels change based on time remaining:
                <ul className="list-circle list-inside ml-6 mt-1">
                  <li>Green (Normal): &gt; 2 hours</li>
                  <li>Yellow (Caution): &lt; 2 hours</li>
                  <li>Orange (Warning): &lt; 1 hour</li>
                  <li>Red (Critical): &lt; 30 minutes</li>
                </ul>
              </li>
              <li>Expired state shows when time runs out</li>
              <li>Alert appears when countdown expires (onExpire callback)</li>
              <li>Different reasons display correct messages</li>
              <li>Expiration date/time is shown correctly</li>
              <li>Component is responsive on mobile and desktop</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
