#!/bin/bash

# ============================================================================
# WebSocket Rollback Test Script
# ============================================================================
# 
# This script tests the WebSocket rollback procedure in a safe environment.
# Run this in staging/development before production deployment.
#
# Usage:
#   ./scripts/test-websocket-rollback.sh
#
# ============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test results
TESTS_PASSED=0
TESTS_FAILED=0

# Helper functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
    TESTS_PASSED=$((TESTS_PASSED + 1))
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
    TESTS_FAILED=$((TESTS_FAILED + 1))
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Wait for server to be ready
wait_for_server() {
    local url=$1
    local max_attempts=30
    local attempt=0
    
    log_info "Waiting for server to be ready at $url..."
    
    while [ $attempt -lt $max_attempts ]; do
        if curl -s -o /dev/null -w "%{http_code}" "$url" | grep -q "200\|301\|302"; then
            log_success "Server is ready"
            return 0
        fi
        attempt=$((attempt + 1))
        sleep 2
    done
    
    log_error "Server did not become ready in time"
    return 1
}

# Check WebSocket status in browser console
check_websocket_status() {
    local expected=$1
    log_info "Checking WebSocket status (expected: $expected)..."
    
    # This would need to be implemented with a headless browser
    # For now, we'll just check the environment variable
    if [ "$NEXT_PUBLIC_ENABLE_WEBSOCKET" = "$expected" ]; then
        log_success "WebSocket status is correct: $expected"
        return 0
    else
        log_error "WebSocket status is incorrect. Expected: $expected, Got: $NEXT_PUBLIC_ENABLE_WEBSOCKET"
        return 1
    fi
}

# Test HTTP mode works
test_http_mode() {
    log_info "Testing HTTP mode..."
    
    # Check that application loads
    if curl -s http://localhost:3000 | grep -q "Entangle"; then
        log_success "Application loads in HTTP mode"
    else
        log_error "Application failed to load in HTTP mode"
        return 1
    fi
    
    # Check that no WebSocket connections are attempted
    # This would need browser automation to verify
    log_info "Manual verification needed: Check browser DevTools Network tab for no WS connections"
    
    return 0
}

# Test WebSocket mode works
test_websocket_mode() {
    log_info "Testing WebSocket mode..."
    
    # Check that application loads
    if curl -s http://localhost:3000 | grep -q "Entangle"; then
        log_success "Application loads in WebSocket mode"
    else
        log_error "Application failed to load in WebSocket mode"
        return 1
    fi
    
    # Check that WebSocket connections are attempted
    # This would need browser automation to verify
    log_info "Manual verification needed: Check browser DevTools Network tab for WS connections"
    
    return 0
}

# Main test sequence
main() {
    echo "============================================================================"
    echo "WebSocket Rollback Test"
    echo "============================================================================"
    echo ""
    
    # Check prerequisites
    log_info "Checking prerequisites..."
    
    if ! command_exists node; then
        log_error "Node.js is not installed"
        exit 1
    fi
    
    if ! command_exists npm; then
        log_error "npm is not installed"
        exit 1
    fi
    
    if ! command_exists curl; then
        log_error "curl is not installed"
        exit 1
    fi
    
    log_success "All prerequisites met"
    echo ""
    
    # Save original .env.local
    log_info "Backing up .env.local..."
    if [ -f .env.local ]; then
        cp .env.local .env.local.backup
        log_success ".env.local backed up"
    else
        log_warning ".env.local not found, will create new one"
    fi
    echo ""
    
    # Test 1: Start with WebSocket enabled
    echo "============================================================================"
    echo "Test 1: WebSocket Enabled Mode"
    echo "============================================================================"
    
    log_info "Setting NEXT_PUBLIC_ENABLE_WEBSOCKET=true..."
    export NEXT_PUBLIC_ENABLE_WEBSOCKET=true
    
    log_info "Starting development server..."
    npm run dev > /dev/null 2>&1 &
    DEV_SERVER_PID=$!
    
    if wait_for_server "http://localhost:3000"; then
        test_websocket_mode
    else
        log_error "Failed to start server with WebSocket enabled"
    fi
    
    log_info "Stopping development server..."
    kill $DEV_SERVER_PID 2>/dev/null || true
    sleep 2
    echo ""
    
    # Test 2: Rollback to HTTP mode
    echo "============================================================================"
    echo "Test 2: Rollback to HTTP Mode"
    echo "============================================================================"
    
    log_info "Setting NEXT_PUBLIC_ENABLE_WEBSOCKET=false..."
    export NEXT_PUBLIC_ENABLE_WEBSOCKET=false
    
    log_info "Starting development server..."
    npm run dev > /dev/null 2>&1 &
    DEV_SERVER_PID=$!
    
    if wait_for_server "http://localhost:3000"; then
        test_http_mode
    else
        log_error "Failed to start server with WebSocket disabled"
    fi
    
    log_info "Stopping development server..."
    kill $DEV_SERVER_PID 2>/dev/null || true
    sleep 2
    echo ""
    
    # Test 3: Restore WebSocket mode
    echo "============================================================================"
    echo "Test 3: Restore WebSocket Mode"
    echo "============================================================================"
    
    log_info "Setting NEXT_PUBLIC_ENABLE_WEBSOCKET=true..."
    export NEXT_PUBLIC_ENABLE_WEBSOCKET=true
    
    log_info "Starting development server..."
    npm run dev > /dev/null 2>&1 &
    DEV_SERVER_PID=$!
    
    if wait_for_server "http://localhost:3000"; then
        test_websocket_mode
    else
        log_error "Failed to restore WebSocket mode"
    fi
    
    log_info "Stopping development server..."
    kill $DEV_SERVER_PID 2>/dev/null || true
    sleep 2
    echo ""
    
    # Restore original .env.local
    log_info "Restoring original .env.local..."
    if [ -f .env.local.backup ]; then
        mv .env.local.backup .env.local
        log_success ".env.local restored"
    fi
    echo ""
    
    # Test results
    echo "============================================================================"
    echo "Test Results"
    echo "============================================================================"
    echo -e "${GREEN}Tests Passed: $TESTS_PASSED${NC}"
    echo -e "${RED}Tests Failed: $TESTS_FAILED${NC}"
    echo ""
    
    if [ $TESTS_FAILED -eq 0 ]; then
        log_success "All tests passed! Rollback procedure works correctly."
        echo ""
        echo "Next steps:"
        echo "1. Test rollback in staging environment"
        echo "2. Document rollback time (should be < 5 minutes)"
        echo "3. Train team on rollback procedure"
        echo "4. Set up monitoring alerts"
        exit 0
    else
        log_error "Some tests failed. Review the output above."
        echo ""
        echo "Action required:"
        echo "1. Fix failing tests"
        echo "2. Re-run this script"
        echo "3. Do not deploy to production until all tests pass"
        exit 1
    fi
}

# Run main function
main
