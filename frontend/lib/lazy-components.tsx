/**
 * LAZY COMPONENT LOADER
 * 
 * Centralized lazy loading configuration for non-critical components
 * Improves initial page load performance by code-splitting
 * 
 * Requirements: 7.3 - Implement lazy loading for non-critical components
 */

import dynamic from 'next/dynamic';
import { ComponentType } from 'react';

// Loading fallback component
const LoadingFallback = () => (
  <div className="flex items-center justify-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
  </div>
);

// ============================================================================
// MARKETPLACE COMPONENTS (Non-critical, lazy load)
// ============================================================================

export const LazyAuctionGrid = dynamic(
  () => import('@/components/marketplace/AuctionGrid'),
  {
    loading: LoadingFallback,
    ssr: false // Client-side only for better performance
  }
);

export const LazyTradingDashboard = dynamic(
  () => import('@/components/marketplace/TradingDashboard'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

export const LazyDemoPoolCreator = dynamic(
  () => import('@/components/marketplace/DemoPoolCreator'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

export const LazyBuySellSwapModal = dynamic(
  () => import('@/components/marketplace/BuySellSwapModal'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

// ============================================================================
// MODAL COMPONENTS (Non-critical, lazy load)
// ============================================================================

export const LazyNFTBurnModal = dynamic(
  () => import('@/components/modals/NFTBurnModal'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

export const LazyCreatorMeetingAccessModal = dynamic(
  () => import('@/components/modals/CreatorMeetingAccessModal'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

export const LazyShareModal = dynamic(
  () => import('@/components/shared/share-modal'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

export const LazyFeedbackModal = dynamic(
  () => import('@/components/shared/feedback-modal'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

// ============================================================================
// MEETING COMPONENTS (Non-critical, lazy load)
// ============================================================================

export const LazyMeetingRoom = dynamic(
  () => import('@/components/meeting/MeetingRoom'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

// ============================================================================
// TEST COMPONENTS (Non-critical, lazy load)
// ============================================================================

export const LazyNFTBurnTest = dynamic(
  () => import('@/components/test/NFTBurnTest'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);

export const LazyMeetingAccessTest = dynamic(
  () => import('@/components/test/MeetingAccessTest'),
  {
    loading: LoadingFallback,
    ssr: false
  }
);
