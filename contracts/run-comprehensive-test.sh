#!/bin/bash

# ============================================================================
# COMPREHENSIVE TEST RUNNER
# Runs the complete function test suite
# ============================================================================

echo "🚀 COMPREHENSIVE FUNCTION TEST SUITE"
echo "===================================="
echo ""

# Check if we're in the right directory
if [ ! -f "hardhat.config.js" ]; then
    echo "❌ Error: Please run this script from the contracts directory"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

echo "🧪 Running Comprehensive Function Test..."
echo "This will test every single function in your integration module."
echo ""

# Run the comprehensive test
npx hardhat run comprehensive-function-test.js --network fuji

echo ""
echo "🏁 Test execution completed!"

