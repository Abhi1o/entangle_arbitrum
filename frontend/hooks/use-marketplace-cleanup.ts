/**
 * React hook for automatic marketplace service cleanup
 * Ensures proper resource cleanup when components unmount
 * 
 * Requirements: 8.4
 */

import { useEffect, useRef } from 'react';
import { MarketplaceService } from '@/lib/marketplace-service';
import type { MarketplaceEventHandler } from '@/lib/marketplace-service';

/**
 * Hook to automatically clean up marketplace event listeners on unmount
 * Requirements: 8.4
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const marketplaceService = MarketplaceService.getInstance();
 *   
 *   useMarketplaceCleanup(marketplaceService, {
 *     onListingCreated: (listing) => {
 *       console.log('New listing:', listing);
 *     }
 *   });
 *   
 *   // Event listeners will be automatically cleaned up on unmount
 * }
 * ```
 */
export function useMarketplaceCleanup(
  marketplaceService: MarketplaceService | null,
  handlers?: MarketplaceEventHandler,
  tokenId?: string
): void {
  const handlersRef = useRef(handlers);
  const tokenIdRef = useRef(tokenId);
  const cleanupRef = useRef<(() => void) | null>(null);

  // Update refs when handlers or tokenId change
  useEffect(() => {
    handlersRef.current = handlers;
    tokenIdRef.current = tokenId;
  }, [handlers, tokenId]);

  useEffect(() => {
    if (!marketplaceService || !handlers) {
      return;
    }

    // Set up event listeners
    try {
      marketplaceService.setupEventListeners(handlers, tokenId);
      console.log('✅ Marketplace event listeners set up');
    } catch (error) {
      console.error('❌ Failed to set up marketplace event listeners:', error);
    }

    // Store cleanup function
    cleanupRef.current = () => {
      try {
        marketplaceService.removeEventListeners();
        console.log('✅ Marketplace event listeners cleaned up');
      } catch (error) {
        console.error('❌ Error cleaning up marketplace event listeners:', error);
      }
    };

    // Cleanup on unmount
    // Requirements: 8.4
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
  }, [marketplaceService, tokenId]); // Only re-run if service or tokenId changes

  // Additional cleanup on window unload (browser close/refresh)
  // Requirements: 8.4
  useEffect(() => {
    const handleUnload = () => {
      if (cleanupRef.current) {
        cleanupRef.current();
      }
    };

    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);
}

/**
 * Hook to track marketplace service lifecycle
 * Provides cleanup utilities and connection status
 * Requirements: 8.4
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { service, isHealthy, cleanup } = useMarketplaceService();
 *   
 *   // Manually trigger cleanup if needed
 *   const handleLogout = () => {
 *     cleanup();
 *   };
 *   
 *   return (
 *     <div>
 *       <p>Connection: {isHealthy ? 'Healthy' : 'Unhealthy'}</p>
 *       <button onClick={handleLogout}>Logout</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useMarketplaceService() {
  const serviceRef = useRef<MarketplaceService | null>(null);

  // Initialize service
  if (!serviceRef.current) {
    serviceRef.current = MarketplaceService.getInstance();
  }

  const service = serviceRef.current;

  // Get connection health status
  const isHealthy = service.isInitialized() && service.isConnectionHealthy();

  // Manual cleanup function
  const cleanup = () => {
    if (service) {
      try {
        service.cleanup();
        console.log('✅ Marketplace service cleaned up manually');
      } catch (error) {
        console.error('❌ Error during manual cleanup:', error);
      }
    }
  };

  // Cleanup on unmount
  // Requirements: 8.4
  useEffect(() => {
    return () => {
      // Note: We don't cleanup the singleton service on unmount
      // because it may be used by other components
      // Only cleanup event listeners
      if (service) {
        try {
          service.removeEventListeners();
        } catch (error) {
          console.error('❌ Error removing event listeners on unmount:', error);
        }
      }
    };
  }, [service]);

  return {
    service,
    isHealthy,
    cleanup,
  };
}

/**
 * Hook to monitor connection pool statistics
 * Useful for debugging and monitoring
 * Requirements: 8.1, 8.3, 8.4
 * 
 * @example
 * ```tsx
 * function ConnectionMonitor() {
 *   const stats = useConnectionPoolStats();
 *   
 *   return (
 *     <div>
 *       <p>Total Connections: {stats.totalConnections}</p>
 *       <p>Active Connections: {stats.activeConnections}</p>
 *       <p>Total References: {stats.totalRefCount}</p>
 *     </div>
 *   );
 * }
 * ```
 */
export function useConnectionPoolStats() {
  const [stats, setStats] = React.useState({
    totalConnections: 0,
    activeConnections: 0,
    totalRefCount: 0,
    networks: [] as any[],
  });

  useEffect(() => {
    // Import connection pool dynamically to avoid circular dependencies
    import('@/lib/connection-pool').then(({ getConnectionPool }) => {
      const pool = getConnectionPool();
      const poolStats = pool.getStats();
      setStats(poolStats);
    });

    // Update stats every 5 seconds
    const interval = setInterval(() => {
      import('@/lib/connection-pool').then(({ getConnectionPool }) => {
        const pool = getConnectionPool();
        const poolStats = pool.getStats();
        setStats(poolStats);
      });
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  return stats;
}

// Import React for useState
import React from 'react';
