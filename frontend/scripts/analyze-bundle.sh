#!/bin/bash

# Bundle Analysis Script
# Requirement: 7.3 - Add bundle size analysis
#
# This script runs Next.js bundle analyzer to identify optimization opportunities
# Usage: npm run build:analyze or ./scripts/analyze-bundle.sh

echo "🔍 Starting Bundle Analysis..."
echo ""
echo "This will:"
echo "  1. Build the production bundle"
echo "  2. Generate interactive bundle analysis"
echo "  3. Open results in your browser"
echo ""

# Set environment variable for bundle analyzer
export ANALYZE=true

# Run Next.js build with analysis
npm run build

echo ""
echo "✅ Bundle analysis complete!"
echo ""
echo "📊 Review the analysis in your browser to identify:"
echo "  - Large dependencies that could be lazy-loaded"
echo "  - Duplicate code that could be deduplicated"
echo "  - Unused code that could be removed"
echo "  - Optimization opportunities"
echo ""
echo "💡 Tips:"
echo "  - Look for chunks > 200KB"
echo "  - Check for duplicate dependencies"
echo "  - Consider lazy loading large components"
echo "  - Review tree-shaking effectiveness"
echo ""
