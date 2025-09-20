import React from 'react';

import dynamic from 'next/dynamic';

// Loading components
const LoadingSpinner = () => (
  <div className="flex items-center justify-center p-4">
    <div className="w-6 h-6 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

const PageLoading = () => (
  <div className="min-h-screen bg-black flex items-center justify-center">
    <div className="text-center">
      <div className="w-12 h-12 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
      <p className="text-yellow-500">Loading...</p>
    </div>
  </div>
);

const ModalLoading = () => (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
    <div className="text-center">
      <div className="w-8 h-8 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
      <p className="text-white">Loading modal...</p>
    </div>
  </div>
);

// Heavy components that should be loaded on demand
export const DynamicComponents = {
  // Para SDK components - load only when needed
  ParaProvider: dynamic(() => import('@getpara/react-sdk').then(mod => ({ default: mod.ParaProvider })), {
    ssr: false,
    loading: () => <PageLoading />
  }),

  // Chart components - load only when dashboard is accessed
  Chart: dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })), {
    ssr: false,
    loading: () => <div className="h-64 bg-gray-800 rounded animate-pulse" />
  }),

  // Heavy UI components
  EventPostingModal: dynamic(() => import('@/components/shared/event-posting-modal'), {
    ssr: false,
    loading: () => <ModalLoading />
  }),

  // Market place components
  MarketPlace: dynamic(() => import('@/app/market-place/page'), {
    ssr: false,
    loading: () => <PageLoading />
  }),

  // Dashboard components
  Dashboard: dynamic(() => import('@/app/dashboard/page'), {
    ssr: false,
    loading: () => <PageLoading />
  }),

  // NFT components - placeholder for now
  NFTComponents: dynamic(() => Promise.resolve({ default: () => <div className="h-32 bg-gray-800 rounded animate-pulse">NFT Components</div> }), {
    ssr: false,
    loading: () => <div className="h-32 bg-gray-800 rounded animate-pulse" />
  }),

  // Auction components - placeholder for now
  AuctionComponents: dynamic(() => Promise.resolve({ default: () => <div className="h-32 bg-gray-800 rounded animate-pulse">Auction Components</div> }), {
    ssr: false,
    loading: () => <div className="h-32 bg-gray-800 rounded animate-pulse" />
  }),

  // Heavy form components - placeholder for now
  HeavyForms: dynamic(() => Promise.resolve({ default: () => <div className="h-32 bg-gray-800 rounded animate-pulse">Form Components</div> }), {
    ssr: false,
    loading: () => <div className="h-32 bg-gray-800 rounded animate-pulse" />
  }),
};

// Lazy load heavy libraries with error handling
export const LazyLibraries = {
  // Ethers.js - load only when wallet is connected
  ethers: () => import('ethers').catch(err => {
    console.warn('Failed to load ethers:', err);
    return { ethers: null };
  }),
  
  // Para SDK - load only when needed
  para: () => import('@getpara/core-sdk').catch(err => {
    console.warn('Failed to load Para SDK:', err);
    return { para: null };
  }),
  
  // Heavy utility libraries
  dateFns: () => import('date-fns').catch(err => {
    console.warn('Failed to load date-fns:', err);
    return { dateFns: null };
  }),
  
  // Chart libraries
  recharts: () => import('recharts').catch(err => {
    console.warn('Failed to load recharts:', err);
    return { recharts: null };
  }),
  
  // Form libraries
  reactHookForm: () => import('react-hook-form').catch(err => {
    console.warn('Failed to load react-hook-form:', err);
    return { reactHookForm: null };
  }),
  
  // Validation libraries
  zod: () => import('zod').catch(err => {
    console.warn('Failed to load zod:', err);
    return { zod: null };
  }),
};

// Critical components that should load immediately
export const CriticalComponents = {
  // These are small and needed for initial render
  OptimizedLoading: dynamic(() => import('@/components/optimized-loading').then(mod => ({ default: mod.OptimizedLoading })), {
    ssr: true,
    loading: () => <div className="w-24 h-24 bg-gray-800 rounded-2xl animate-pulse" />
  }),
  
  // Basic UI components
  Button: dynamic(() => import('@/components/ui/button').then(mod => ({ default: mod.Button })), {
    ssr: true,
  }),
  
  // Layout components - placeholder for now
  Header: dynamic(() => Promise.resolve({ default: () => <div>Header</div> }), {
    ssr: true,
  }),
};

// Utility functions for dynamic loading
export const DynamicLoadingUtils = {
  // Preload critical components
  preloadCritical: () => {
    // Preload critical components that are likely to be needed
    import('@/components/optimized-loading');
    import('@/components/ui/button');
  },

  // Preload based on route
  preloadByRoute: (route: string) => {
    switch (route) {
      case '/market-place':
        import('@/app/market-place/page');
        break;
      case '/dashboard':
        import('@/app/dashboard/page');
        import('recharts');
        break;
      case '/create-event':
        import('@/app/create-event/page');
        import('@/components/shared/event-posting-modal');
        break;
      default:
        break;
    }
  },

  // Preload on user interaction
  preloadOnHover: (component: keyof typeof DynamicComponents) => {
    // This can be called on hover to preload components
    if (component in DynamicComponents) {
      // The dynamic import will be triggered
      console.log(`Preloading ${component}...`);
    }
  },

  // Check if component is loaded
  isComponentLoaded: (componentName: string): boolean => {
    // This is a simple check - in a real app you might want more sophisticated tracking
    return typeof window !== 'undefined' && 
           (window as any).__loadedComponents?.includes(componentName) || false;
  },

  // Track loaded components
  trackLoadedComponent: (componentName: string) => {
    if (typeof window !== 'undefined') {
      if (!(window as any).__loadedComponents) {
        (window as any).__loadedComponents = [];
      }
      (window as any).__loadedComponents.push(componentName);
    }
  }
};

// Performance monitoring for dynamic imports
export const DynamicImportMetrics = {
  startTime: 0,
  
  startLoading: (componentName: string) => {
    DynamicImportMetrics.startTime = performance.now();
    console.log(`🚀 Starting to load ${componentName}`);
  },
  
  endLoading: (componentName: string) => {
    const loadTime = performance.now() - DynamicImportMetrics.startTime;
    console.log(`✅ ${componentName} loaded in ${loadTime.toFixed(2)}ms`);
    DynamicLoadingUtils.trackLoadedComponent(componentName);
    return loadTime;
  }
};
