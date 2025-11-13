/**
 * Marketplace Monitoring Hook
 * 
 * React hook for accessing marketplace monitoring data and functions
 */

import { useState, useEffect, useCallback } from 'react';
import {
  getMonitoringService,
  type MarketplaceMetrics,
  type GasOptimizationSuggestion,
  type UserFeedback,
} from '@/lib/marketplace-monitoring';

export function useMarketplaceMonitoring() {
  const [metrics, setMetrics] = useState<MarketplaceMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const loadMetrics = useCallback(async () => {
    try {
      setLoading(true);
      const service = getMonitoringService();
      const data = service.getMetrics(true);
      setMetrics(data);
      setError(null);
    } catch (err) {
      setError(err as Error);
      console.error('Failed to load metrics:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics();

    // Refresh metrics every minute
    const interval = setInterval(loadMetrics, 60000);

    return () => clearInterval(interval);
  }, [loadMetrics]);

  const getGasOptimizations = useCallback((): GasOptimizationSuggestion[] => {
    const service = getMonitoringService();
    return service.getGasOptimizationSuggestions();
  }, []);

  const getEventCounts = useCallback((timeWindowMs?: number): Record<string, number> => {
    const service = getMonitoringService();
    return service.getEventCounts(timeWindowMs);
  }, []);

  const getAverageRating = useCallback((category?: UserFeedback['category']): number => {
    const service = getMonitoringService();
    return service.getAverageRating(category);
  }, []);

  const submitFeedback = useCallback((feedback: Omit<UserFeedback, 'timestamp'>) => {
    const service = getMonitoringService();
    service.submitFeedback(feedback);
  }, []);

  const generateReport = useCallback((): string => {
    const service = getMonitoringService();
    return service.generateReport();
  }, []);

  const exportMetrics = useCallback(() => {
    const service = getMonitoringService();
    return service.exportMetrics();
  }, []);

  return {
    metrics,
    loading,
    error,
    refresh: loadMetrics,
    getGasOptimizations,
    getEventCounts,
    getAverageRating,
    submitFeedback,
    generateReport,
    exportMetrics,
  };
}

export default useMarketplaceMonitoring;
