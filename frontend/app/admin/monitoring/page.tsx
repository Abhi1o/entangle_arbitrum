'use client';

/**
 * Admin Monitoring Page
 * 
 * Dashboard for viewing marketplace monitoring metrics and analytics
 */

import { MarketplaceMonitoringDashboard } from '@/components/marketplace';

export default function MonitoringPage() {
  return (
    <div className="container mx-auto">
      <MarketplaceMonitoringDashboard />
    </div>
  );
}
