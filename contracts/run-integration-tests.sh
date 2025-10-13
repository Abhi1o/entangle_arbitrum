#!/bin/bash

# ============================================================================
# INTEGRATION TEST RUNNER
# Runs comprehensive tests on the deployed contracts
# ============================================================================

echo "🚀 Starting Integration Tests"
echo "=============================="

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

echo ""
echo "1️⃣ Running Quick Function Test..."
echo "--------------------------------"
npx hardhat run quick-function-test.js --network fuji

echo ""
echo "2️⃣ Running Comprehensive Validation..."
echo "------------------------------------"
npx hardhat run test-integration-validation.js --network fuji

echo ""
echo "🏁 All tests completed!"

