#!/bin/bash

# Arbitrum Sepolia Manual Testing Startup Script
# This script prepares the environment and starts the development server

echo "🚀 Arbitrum Sepolia Manual Testing Setup"
echo "========================================"
echo ""

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo "❌ Error: .env.local file not found!"
    echo "Please create .env.local with the required environment variables."
    exit 1
fi

echo "✅ Found .env.local file"
echo ""

# Run verification script
echo "🔍 Running pre-flight verification..."
echo ""
npx tsx scripts/verify-arbitrum-migration.ts

echo ""
echo "========================================"
echo ""
echo "📋 Manual Testing Checklist:"
echo ""
echo "1. Ensure MetaMask or compatible wallet is installed"
echo "2. Add Arbitrum Sepolia network to your wallet:"
echo "   - Network Name: Arbitrum Sepolia"
echo "   - RPC URL: https://sepolia-rollup.arbitrum.io/rpc"
echo "   - Chain ID: 421614"
echo "   - Currency Symbol: ETH"
echo "   - Block Explorer: https://sepolia.arbiscan.io"
echo ""
echo "3. Get test ETH:"
echo "   - Get Sepolia ETH from: https://sepoliafaucet.com/"
echo "   - Bridge to Arbitrum Sepolia: https://bridge.arbitrum.io/?destinationChain=arbitrum-sepolia"
echo ""
echo "4. Open the testing guide:"
echo "   - See: frontend/MANUAL_TESTING_GUIDE.md"
echo "   - Record results in: frontend/MANUAL_TESTING_RESULTS.md"
echo ""
echo "========================================"
echo ""
echo "🎯 Starting development server..."
echo ""
echo "The application will be available at: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop the server when testing is complete."
echo ""

# Start the development server
npm run dev
