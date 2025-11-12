/**
 * PERFORMANCE MONITORING UTILITY
 * 
 * Provides utilities for monitoring and optimizing React component performance
 * Tracks render counts, expensive operations, and provides optimization insights
 * 
 * Requirements: 7.1, 7.2, 7.3, 7.4, 7.5
 */

// ============================================================================
// PERFORMANCE METRICS TRACKING
// ============================================================================

interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
  type: 'render' | 'api' | 'computation' | 'navigation';
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private renderCounts: Map<string, number> = new Map();
  private enabled: boolean;

  constructor() {
    // Only enable in development
    this.enabled = process.env.NODE_ENV === 'development';
  }

  /**
   * Track component render
   * Requirement: 7.4 - Minimize re-renders
   */
  trackRender(componentName: string): void {
    if (!this.enabled) return;

    const count = (this.renderCounts.get(componentName) || 0) + 1;
    this.renderCounts.set(componentName, count);

    // Warn if component renders too frequently
    if (count > 10 && count % 10 === 0) {
      console.warn(
        `⚠️ Performance Warning: ${componentName} has rendered ${count} times. Consider using React.memo or optimizing dependencies.`
      );
    }
  }

  /**
   * Measure operation performance
   * Requirement: 7.1, 7.2
   */
  async measure<T>(
    name: string,
    operation: () => Promise<T>,
    type: PerformanceMetric['type'] = 'computation'
  ): Promise<T> {
    if (!this.enabled) {
      return operation();
    }

    const start = performance.now();
    try {
      const result = await operation();
      const duration = performance.now() - start;

      this.metrics.push({
        name,
        duration,
        timestamp: Date.now(),
        type
      });

      // Log slow operations
      if (duration > 1000) {
        console.warn(`🐌 Slow ${type}: ${name} took ${duration.toFixed(2)}ms`);
      } else if (duration > 100) {
        console.log(`⏱️ ${type}: ${name} took ${duration.toFixed(2)}ms`);
      }

      return result;
    } catch (error) {
      const duration = performance.now() - start;
      console.error(`❌ ${type} failed: ${name} (${duration.toFixed(2)}ms)`, error);
      throw error;
    }
  }

  /**
   * Get performance report
   * Requirement: 7.1
   */
  getReport(): {
    totalMetrics: number;
    averageDuration: number;
    slowestOperations: PerformanceMetric[];
    renderCounts: Record<string, number>;
  } {
    if (!this.enabled) {
      return {
        totalMetrics: 0,
        averageDuration: 0,
        slowestOperations: [],
        renderCounts: {}
      };
    }

    const totalDuration = this.metrics.reduce((sum, m) => sum + m.duration, 0);
    const averageDuration = this.metrics.length > 0 ? totalDuration / this.metrics.length : 0;
    const slowestOperations = [...this.metrics]
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 10);

    return {
      totalMetrics: this.metrics.length,
      averageDuration,
      slowestOperations,
      renderCounts: Object.fromEntries(this.renderCounts)
    };
  }

  /**
   * Clear all metrics
   */
  clear(): void {
    this.metrics = [];
    this.renderCounts.clear();
  }

  /**
   * Log performance report to console
   * Requirement: 7.1
   */
  logReport(): void {
    if (!this.enabled) return;

    const report = this.getReport();
    
    console.group('📊 Performance Report');
    console.log(`Total Operations: ${report.totalMetrics}`);
    console.log(`Average Duration: ${report.averageDuration.toFixed(2)}ms`);
    
    if (report.slowestOperations.length > 0) {
      console.group('🐌 Slowest Operations');
      report.slowestOperations.forEach((op, i) => {
        console.log(`${i + 1}. ${op.name} (${op.type}): ${op.duration.toFixed(2)}ms`);
      });
      console.groupEnd();
    }
    
    if (Object.keys(report.renderCounts).length > 0) {
      console.group('🔄 Component Render Counts');
      Object.entries(report.renderCounts)
        .sort(([, a], [, b]) => b - a)
        .forEach(([component, count]) => {
          const emoji = count > 20 ? '🔴' : count > 10 ? '🟡' : '🟢';
          console.log(`${emoji} ${component}: ${count} renders`);
        });
      console.groupEnd();
    }
    
    console.groupEnd();
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

// ============================================================================
// REACT HOOKS FOR PERFORMANCE MONITORING
// ============================================================================

/**
 * Hook to track component renders
 * Requirement: 7.4 - Minimize re-renders
 */
export function useRenderTracking(componentName: string): void {
  if (process.env.NODE_ENV === 'development') {
    performanceMonitor.trackRender(componentName);
  }
}

/**
 * Hook to measure expensive computations
 * Requirement: 7.2 - Optimize useMemo usage
 */
export function useMeasuredMemo<T>(
  factory: () => T,
  deps: React.DependencyList,
  name: string
): T {
  const [value, setValue] = React.useState<T>(() => factory());

  React.useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      const start = performance.now();
      const newValue = factory();
      const duration = performance.now() - start;
      
      if (duration > 10) {
        console.warn(`⚠️ Expensive memo: ${name} took ${duration.toFixed(2)}ms`);
      }
      
      setValue(newValue);
    } else {
      setValue(factory());
    }
  }, deps);

  return value;
}

// ============================================================================
// BUNDLE SIZE UTILITIES
// ============================================================================

/**
 * Log bundle size information
 * Requirement: 7.3 - Add bundle size analysis
 */
export function logBundleInfo(): void {
  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'development') {
    return;
  }

  // Get all loaded scripts
  const scripts = Array.from(document.querySelectorAll('script[src]'));
  const totalSize = scripts.reduce((sum, script) => {
    const src = script.getAttribute('src');
    return sum + (src ? src.length : 0);
  }, 0);

  console.group('📦 Bundle Information');
  console.log(`Total Scripts: ${scripts.length}`);
  console.log(`Estimated Size: ${(totalSize / 1024).toFixed(2)} KB`);
  console.groupEnd();
}

// ============================================================================
// EXPORT UTILITIES
// ============================================================================

export default performanceMonitor;

// Import React for hooks
import React from 'react';
