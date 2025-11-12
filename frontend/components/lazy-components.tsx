"use client";

import dynamic from 'next/dynamic';
import { Suspense } from 'react';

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

// Lazy load heavy pages
export const LazyMarketPlace = dynamic(() => import('@/app/market-place/page'), {
  ssr: false,
  loading: () => <PageLoading />
});

export const LazyDashboard = dynamic(() => import('@/app/dashboard/page'), {
  ssr: false,
  loading: () => <PageLoading />
});

export const LazyCreateEvent = dynamic(() => import('@/app/create-event/page'), {
  ssr: false,
  loading: () => <PageLoading />
});

export const LazyEventPage = dynamic(() => import('@/app/event/[id]/page'), {
  ssr: false,
  loading: () => <PageLoading />
});

// Lazy load heavy modals
export const LazyEventPostingModal = dynamic(() => import('@/components/shared/event-posting-modal'), {
  ssr: false,
  loading: () => <div className="fixed inset-0 bg-black/50 flex items-center justify-center">Loading modal...</div>
});

// Lazy load Para provider
export const LazyParaProvider = dynamic(() => import('@/components/providers/para-provider').then(mod => ({ default: mod.Providers })), {
  ssr: false,
  loading: () => <PageLoading />
});

// Lazy load heavy UI components - using specific component imports
export const LazyCharts = dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })), {
  ssr: false,
  loading: () => <div className="h-64 bg-gray-800 rounded animate-pulse" />
});

// Lazy load form components - placeholder for now
export const LazyFormComponents = dynamic(() => Promise.resolve({ default: () => <div className="h-32 bg-gray-800 rounded animate-pulse">Form Components</div> }), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-800 rounded animate-pulse" />
});

// Lazy load NFT components - placeholder for now
export const LazyNFTComponents = dynamic(() => Promise.resolve({ default: () => <div className="h-32 bg-gray-800 rounded animate-pulse">NFT Components</div> }), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-800 rounded animate-pulse" />
});

// Lazy load auction components - placeholder for now
export const LazyAuctionComponents = dynamic(() => Promise.resolve({ default: () => <div className="h-32 bg-gray-800 rounded animate-pulse">Auction Components</div> }), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-800 rounded animate-pulse" />
});

// Wrapper for Suspense boundaries
export const withSuspense = (Component: React.ComponentType<any>, fallback?: React.ReactNode) => {
  const WrappedComponent = (props: any) => (
    <Suspense fallback={fallback || <LoadingSpinner />}>
      <Component {...props} />
    </Suspense>
  );
  WrappedComponent.displayName = `withSuspense(${Component.displayName || Component.name || 'Component'})`;
  return WrappedComponent;
};
