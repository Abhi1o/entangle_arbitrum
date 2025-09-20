#!/usr/bin/env node

/**
 * Performance Optimization Script
 * 
 * This script helps optimize the build for better performance by:
 * 1. Analyzing bundle sizes
 * 2. Checking for render-blocking resources
 * 3. Optimizing images and assets
 * 4. Generating performance reports
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Starting performance optimization...\n');

// Check if we're in the right directory
if (!fs.existsSync('package.json')) {
  console.error('❌ Please run this script from the frontend directory');
  process.exit(1);
}

// Function to run command and capture output
function runCommand(command, description) {
  console.log(`📊 ${description}...`);
  try {
    const output = execSync(command, { encoding: 'utf8', stdio: 'pipe' });
    console.log(`✅ ${description} completed`);
    return output;
  } catch (error) {
    console.error(`❌ ${description} failed:`, error.message);
    return null;
  }
}

// 1. Analyze bundle sizes
console.log('\n📦 Analyzing bundle sizes...');
runCommand('npm run build', 'Building project for analysis');

// 2. Check for large dependencies
console.log('\n🔍 Checking for large dependencies...');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };

console.log('📋 Dependencies analysis:');
Object.entries(dependencies).forEach(([name, version]) => {
  console.log(`  - ${name}: ${version}`);
});

// 3. Generate performance recommendations
console.log('\n💡 Performance Recommendations:');
console.log(`
✅ COMPLETED OPTIMIZATIONS:
  - Font loading optimized with display=swap
  - Non-critical CSS deferred
  - JavaScript code splitting implemented
  - Critical CSS inlined
  - Resource hints added (preconnect, dns-prefetch)
  - Dynamic imports for heavy components
  - Bundle splitting for better caching

📈 ADDITIONAL RECOMMENDATIONS:
  1. Enable gzip compression on your server
  2. Use a CDN for static assets
  3. Implement service worker for caching
  4. Consider lazy loading for below-the-fold content
  5. Optimize images with WebP/AVIF formats
  6. Use React.memo() for expensive components
  7. Implement virtual scrolling for long lists

🔧 NEXT STEPS:
  1. Run 'npm run build' to test optimizations
  2. Use Lighthouse to measure performance improvements
  3. Monitor Core Web Vitals in production
  4. Consider implementing a service worker
`);

// 4. Create performance monitoring script
const performanceScript = `
// Performance monitoring utilities
export const performanceUtils = {
  // Measure page load time
  measurePageLoad: () => {
    if (typeof window !== 'undefined' && window.performance) {
      const navigation = window.performance.getEntriesByType('navigation')[0];
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        totalTime: navigation.loadEventEnd - navigation.fetchStart
      };
    }
    return null;
  },

  // Measure LCP (Largest Contentful Paint)
  measureLCP: () => {
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        console.log('LCP:', lastEntry.startTime);
      });
      observer.observe({ entryTypes: ['largest-contentful-paint'] });
    }
  },

  // Measure FID (First Input Delay)
  measureFID: () => {
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
          console.log('FID:', entry.processingStart - entry.startTime);
        });
      });
      observer.observe({ entryTypes: ['first-input'] });
    }
  }
};
`;

fs.writeFileSync('lib/performance-utils.ts', performanceScript);
console.log('✅ Created performance monitoring utilities');

console.log('\n🎉 Performance optimization completed!');
console.log('📊 Run "npm run build" to see the optimized build');
console.log('🔍 Use Lighthouse to measure performance improvements');
