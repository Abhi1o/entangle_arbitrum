"use client";

import dynamic from 'next/dynamic';
import { Suspense } from 'react';

// Safe performance integration that doesn't break existing code
// This provides optimized versions alongside existing imports

// 1. OPTIONAL: Lazy-loaded versions of heavy components
// These can be used as drop-in replacements when ready

export const OptimizedComponents = {
  // Heavy modals - can replace direct imports when ready
  EventPostingModal: dynamic(() => import('@/components/shared/event-posting-modal'), {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-white">Loading modal...</p>
        </div>
      </div>
    )
  }),

  // Heavy pages - can replace direct imports when ready
  MarketPlacePage: dynamic(() => import('@/app/market-place/page'), {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-yellow-500">Loading marketplace...</p>
        </div>
      </div>
    )
  }),

  DashboardPage: dynamic(() => import('@/app/dashboard/page'), {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-yellow-500">Loading dashboard...</p>
        </div>
      </div>
    )
  }),

  // Heavy UI components
  TrendingCard: dynamic(() => import('@/components/cards/trending-card'), {
    ssr: false,
    loading: () => <div className="h-48 bg-gray-800 rounded animate-pulse" />
  }),

  // Chart components
  Chart: dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })), {
    ssr: false,
    loading: () => <div className="h-64 bg-gray-800 rounded animate-pulse" />
  }),
};

// 2. PERFORMANCE UTILITIES (Safe to use immediately)
export const PerformanceUtils = {
  // Preload heavy components on hover/interaction
  preloadOnHover: (componentName: keyof typeof OptimizedComponents) => {
    if (typeof window !== 'undefined') {
      console.log(`🚀 Preloading ${componentName}...`);
      // This will trigger the dynamic import
      OptimizedComponents[componentName];
    }
  },

  // Preload based on route
  preloadByRoute: (route: string) => {
    if (typeof window !== 'undefined') {
      switch (route) {
        case '/market-place':
          OptimizedComponents.MarketPlacePage;
          OptimizedComponents.TrendingCard;
          break;
        case '/dashboard':
          OptimizedComponents.DashboardPage;
          OptimizedComponents.Chart;
          break;
        case '/create-event':
          OptimizedComponents.EventPostingModal;
          break;
        default:
          break;
      }
    }
  },

  // Measure component load times
  measureLoadTime: (componentName: string, startTime: number) => {
    const loadTime = performance.now() - startTime;
    console.log(`✅ ${componentName} loaded in ${loadTime.toFixed(2)}ms`);
    return loadTime;
  }
};

// 3. GRADUAL MIGRATION HELPERS
export const MigrationHelpers = {
  // Check if we should use optimized version
  shouldUseOptimized: (componentName: string): boolean => {
    // This can be controlled via environment variable or feature flag
    const { env } = require('./env-config');
    return env.shouldUseOptimizedComponents();
  },

  // Get the appropriate component (optimized or original)
  getComponent: <T extends keyof typeof OptimizedComponents>(
    componentName: T,
    originalComponent: any
  ) => {
    return MigrationHelpers.shouldUseOptimized(componentName) 
      ? OptimizedComponents[componentName] 
      : originalComponent;
  }
};

// 4. PERFORMANCE MONITORING (Safe to add immediately)
export const PerformanceMonitor = {
  // Track page load performance
  trackPageLoad: () => {
    if (typeof window !== 'undefined') {
      window.addEventListener('load', () => {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        console.log('📊 Page Load Performance:', {
          domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
          loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
          totalTime: navigation.loadEventEnd - navigation.fetchStart
        });
      });
    }
  },

  // Track component render times
  trackComponentRender: (componentName: string) => {
    const startTime = performance.now();
    return () => {
      const renderTime = performance.now() - startTime;
      console.log(`⚡ ${componentName} rendered in ${renderTime.toFixed(2)}ms`);
    };
  }
};

// 5. SAFE WRAPPER COMPONENTS
export const SafeOptimizedWrapper = ({ 
  children, 
  fallback = null 
}: { 
  children: React.ReactNode; 
  fallback?: React.ReactNode;
}) => {
  return (
    <Suspense fallback={fallback || <div className="animate-pulse">Loading...</div>}>
      {children}
    </Suspense>
  );
};

// 6. USAGE EXAMPLES (for reference)
/*
// Example 1: Gradual migration
import { MigrationHelpers } from '@/lib/safe-performance-integration';
import EventPostingModal from '@/components/shared/event-posting-modal';

const OptimizedEventModal = MigrationHelpers.getComponent('EventPostingModal', EventPostingModal);

// Example 2: Direct optimized usage
import { OptimizedComponents } from '@/lib/safe-performance-integration';

<OptimizedComponents.EventPostingModal />

// Example 3: Preloading
import { PerformanceUtils } from '@/lib/safe-performance-integration';

// Preload on hover
<div onMouseEnter={() => PerformanceUtils.preloadOnHover('EventPostingModal')}>
  Create Event
</div>

// Example 4: Performance monitoring
import { PerformanceMonitor } from '@/lib/safe-performance-integration';

useEffect(() => {
  PerformanceMonitor.trackPageLoad();
}, []);
*/


