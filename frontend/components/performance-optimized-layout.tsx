"use client";

import { Suspense, lazy, useEffect, useState } from 'react';
import { OptimizedLoading } from './optimized-loading';

// Lazy load heavy components
const Toaster = lazy(() => import('sonner').then(mod => ({ default: mod.Toaster })));
const ThemeProvider = lazy(() => import('./theme-provider').then(mod => ({ default: mod.ThemeProvider })));

// Critical components that load immediately
const CriticalProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-black text-white">
      {children}
    </div>
  );
};

// Deferred providers that load after initial render
const DeferredProviders = ({ children }: { children: React.ReactNode }) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // Defer non-critical providers until after hydration
    const timer = setTimeout(() => {
      setIsClient(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  if (!isClient) {
    return <>{children}</>;
  }

  return (
    <Suspense fallback={<OptimizedLoading className="w-8 h-8" />}>
      <ThemeProvider
        attribute="class"
        defaultTheme="dark"
        enableSystem
        disableTransitionOnChange
      >
        {children}
        <Suspense fallback={null}>
          <Toaster 
            position="bottom-right"
            expand={false}
            richColors={true}
            closeButton={true}
          />
        </Suspense>
      </ThemeProvider>
    </Suspense>
  );
};

// Main performance-optimized layout
export function PerformanceOptimizedLayout({ children }: { children: React.ReactNode }) {
  return (
    <CriticalProviders>
      <DeferredProviders>
        {children}
      </DeferredProviders>
    </CriticalProviders>
  );
}


