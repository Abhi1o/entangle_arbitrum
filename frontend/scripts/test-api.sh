#!/bin/bash

# 🚀 COMPLETE API TESTING SCRIPT FOR MEETING AUCTION PLATFORM
# 
# This script tests all backend API endpoints with proper error handling
# and response validation.
#
# Usage:
#   ./test-api.sh [backend_url] [test_mode]
#
# Examples:
#   ./test-api.sh http://localhost:5009
#   ./test-api.sh https://api.yourapp.com production
#   ./test-api.sh http://localhost:5009 debug

set -e  # Exit on any error

# Configuration
BACKEND_URL=${1:-"http://localhost:5009"}
TEST_MODE=${2:-"development"}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_FILE="$SCRIPT_DIR/api-test-$(date +%Y%m%d-%H%M%S).log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Test counters
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Global variables
AUTH_TOKEN=""
SESSION_TOKEN=""
TEST_USER_ID="test-user-$(date +%s)"
TEST_WALLET_ADDRESS="0x161d026cd7855bc783506183546c968cd96b4896"

# Logging functions
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}" | tee -a "$LOG_FILE"
    ((PASSED_TESTS++))
}

log_error() {
    echo -e "${RED}❌ $1${NC}" | tee -a "$LOG_FILE"
    ((FAILED_TESTS++))
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}" | tee -a "$LOG_FILE"
}

log_info() {
    echo -e "${CYAN}ℹ️  $1${NC}" | tee -a "$LOG_FILE"
}

log_header() {
    echo -e "${PURPLE}🔹 $1${NC}" | tee -a "$LOG_FILE"
}

# Utility functions
check_jq() {
    if ! command -v jq &> /dev/null; then
        log_error "jq is required but not installed. Please install jq first."
        exit 1
    fi
}

check_curl() {
    if ! command -v curl &> /dev/null; then
        log_error "curl is required but not installed. Please install curl first."
        exit 1
    fi
}

make_request() {
    local method=$1
    local endpoint=$2
    local data=$3
    local headers=$4
    local description=$5
    
    ((TOTAL_TESTS++))
    
    log_header "Testing: $description"
    log "Endpoint: $method $BACKEND_URL$endpoint"
    
    if [ -n "$data" ]; then
        log "Data: $data"
    fi
    
    # Build curl command
    local curl_cmd="curl -s -X $method \"$BACKEND_URL$endpoint\""
    
    if [ -n "$headers" ]; then
        curl_cmd="$curl_cmd $headers"
    fi
    
    if [ -n "$data" ]; then
        curl_cmd="$curl_cmd -d '$data'"
    fi
    
    # Execute request
    local response
    local exit_code
    
    if [ "$TEST_MODE" = "debug" ]; then
        log "Executing: $curl_cmd"
    fi
    
    response=$(eval "$curl_cmd")
    exit_code=$?
    
    if [ $exit_code -ne 0 ]; then
        log_error "Request failed with exit code $exit_code"
        return 1
    fi
    
    # Validate JSON response
    if ! echo "$response" | jq . >/dev/null 2>&1; then
        log_error "Invalid JSON response: $response"
        return 1
    fi
    
    # Log response
    if [ "$TEST_MODE" = "debug" ]; then
        echo "$response" | jq '.' | tee -a "$LOG_FILE"
    else
        echo "$response" | jq '.' >> "$LOG_FILE"
    fi
    
    # Check for success field
    local success=$(echo "$response" | jq -r '.success // false')
    if [ "$success" = "true" ]; then
        log_success "$description - SUCCESS"
        return 0
    else
        local error_msg=$(echo "$response" | jq -r '.error // .message // "Unknown error"')
        log_error "$description - FAILED: $error_msg"
        return 1
    fi
}

# Test functions
test_health_check() {
    log_header "🏥 SYSTEM HEALTH CHECK"
    
    make_request "GET" "/health" "" "" "Health Check"
}

test_basic_auth() {
    log_header "🔐 BASIC PARA AUTHENTICATION"
    
    local auth_data="{\"verificationToken\": \"mock-verification-token-12345\"}"
    local headers="-H \"Content-Type: application/json\""
    
    local response=$(curl -s -X POST "$BACKEND_URL/api/auth/para-auth" \
        -H "Content-Type: application/json" \
        -d "$auth_data")
    
    if echo "$response" | jq -e '.success' >/dev/null 2>&1; then
        AUTH_TOKEN=$(echo "$response" | jq -r '.token // empty')
        if [ -n "$AUTH_TOKEN" ]; then
            log_success "Basic authentication successful"
            log_info "Auth token obtained: ${AUTH_TOKEN:0:20}..."
        else
            log_warning "Authentication successful but no token received"
        fi
    else
        log_error "Basic authentication failed"
        log_error "Response: $response"
    fi
}

test_session_import() {
    log_header "📥 SESSION IMPORT"
    
    local session_data="{
        \"session\": {
            \"user\": {
                \"id\": \"$TEST_USER_ID\",
                \"email\": \"test@example.com\",
                \"name\": \"Test User\"
            },
            \"wallets\": [{
                \"id\": \"wallet-id-12345\",
                \"type\": \"EVM\",
                \"address\": \"$TEST_WALLET_ADDRESS\",
                \"publicKey\": \"0x04872f...\"
            }]
        }
    }"
    
    local headers="-H \"Content-Type: application/json\""
    
    local response=$(curl -s -X POST "$BACKEND_URL/api/auth/import-session" \
        -H "Content-Type: application/json" \
        -d "$session_data")
    
    if echo "$response" | jq -e '.success' >/dev/null 2>&1; then
        SESSION_TOKEN=$(echo "$response" | jq -r '.token // empty')
        if [ -n "$SESSION_TOKEN" ]; then
            log_success "Session import successful"
            log_info "Session token obtained: ${SESSION_TOKEN:0:20}..."
            AUTH_TOKEN="$SESSION_TOKEN"  # Use session token for subsequent requests
        else
            log_warning "Session import successful but no token received"
        fi
    else
        log_error "Session import failed"
        log_error "Response: $response"
    fi
}

test_token_verification() {
    log_header "🔍 TOKEN VERIFICATION"
    
    if [ -z "$AUTH_TOKEN" ]; then
        log_warning "Skipping token verification - no auth token available"
        return
    fi
    
    local headers="-H \"Authorization: Bearer $AUTH_TOKEN\""
    make_request "GET" "/api/auth/verify" "" "$headers" "Token Verification"
}

test_auction_creation() {
    log_header "🏷️ AUCTION CREATION RECORDING"
    
    if [ -z "$AUTH_TOKEN" ]; then
        log_warning "Skipping auction creation - no auth token available"
        return
    fi
    
    local auction_data="{
        \"title\": \"Test Auction $(date +%s)\",
        \"description\": \"Testing auction creation via API\",
        \"duration\": 60,
        \"reservePrice\": 0.1,
        \"meetingDuration\": 30,
        \"creatorWallet\": \"$TEST_WALLET_ADDRESS\",
        \"transactionHash\": \"0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef\"
    }"
    
    local headers="-H \"Content-Type: application/json\" -H \"Authorization: Bearer $AUTH_TOKEN\""
    make_request "POST" "/api/auctions/created" "$auction_data" "$headers" "Record Auction Creation"
}

test_get_active_auctions() {
    log_header "📋 GET ACTIVE AUCTIONS"
    make_request "GET" "/api/auctions/active" "" "" "Get Active Auctions"
}

test_get_user_auctions() {
    log_header "👤 GET USER AUCTIONS"
    
    if [ -z "$AUTH_TOKEN" ]; then
        log_warning "Skipping user auctions - no auth token available"
        return
    fi
    
    local headers="-H \"Authorization: Bearer $AUTH_TOKEN\""
    make_request "GET" "/api/auctions/user" "" "$headers" "Get User Auctions"
}

test_get_my_meetings() {
    log_header "🎬 GET MY MEETINGS"
    
    if [ -z "$AUTH_TOKEN" ]; then
        log_warning "Skipping my meetings - no auth token available"
        return
    fi
    
    local headers="-H \"Authorization: Bearer $AUTH_TOKEN\""
    make_request "GET" "/api/meetings/my-meetings" "" "$headers" "Get My Meetings"
}

test_get_my_auction_nfts() {
    log_header "🖼️ GET MY AUCTION NFTS"
    
    if [ -z "$AUTH_TOKEN" ]; then
        log_warning "Skipping my auction NFTs - no auth token available"
        return
    fi
    
    local headers="-H \"Authorization: Bearer $AUTH_TOKEN\""
    make_request "GET" "/api/meetings/my-auction-nfts" "" "$headers" "Get My Auction NFTs"
}

test_winner_meeting_access() {
    log_header "🏆 WINNER MEETING ACCESS VERIFICATION"
    
    if [ -z "$AUTH_TOKEN" ]; then
        log_warning "Skipping winner access - no auth token available"
        return
    fi
    
    local access_data="{
        \"auctionId\": \"123\",
        \"nftTokenId\": \"1\"
    }"
    
    local headers="-H \"Content-Type: application/json\" -H \"Authorization: Bearer $AUTH_TOKEN\""
    make_request "POST" "/api/meetings/access-winner-meeting" "$access_data" "$headers" "Verify Winner Meeting Access"
}

test_burn_nft_access() {
    log_header "🔥 BURN NFT FOR MEETING ACCESS"
    
    if [ -z "$AUTH_TOKEN" ]; then
        log_warning "Skipping NFT burn - no auth token available"
        return
    fi
    
    local burn_data="{
        \"auctionId\": \"123\",
        \"nftTokenId\": \"1\",
        \"transactionHash\": \"0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890\"
    }"
    
    local headers="-H \"Content-Type: application/json\" -H \"Authorization: Bearer $AUTH_TOKEN\""
    make_request "POST" "/api/meetings/burn-nft-access" "$burn_data" "$headers" "Burn NFT for Meeting Access"
}

# Main test execution
main() {
    log "🚀 Starting API Testing for Meeting Auction Platform"
    log "Backend URL: $BACKEND_URL"
    log "Test Mode: $TEST_MODE"
    log "Log File: $LOG_FILE"
    log "=================================================="
    
    # Check dependencies
    check_curl
    check_jq
    
    # Run tests
    test_health_check
    test_basic_auth
    test_session_import
    test_token_verification
    test_auction_creation
    test_get_active_auctions
    test_get_user_auctions
    test_get_my_meetings
    test_get_my_auction_nfts
    test_winner_meeting_access
    test_burn_nft_access
    
    # Print summary
    log_header "📊 TEST SUMMARY"
    log "Total Tests: $TOTAL_TESTS"
    log_success "Passed: $PASSED_TESTS"
    if [ $FAILED_TESTS -gt 0 ]; then
        log_error "Failed: $FAILED_TESTS"
    else
        log_success "Failed: $FAILED_TESTS"
    fi
    
    local success_rate=$((PASSED_TESTS * 100 / TOTAL_TESTS))
    log_info "Success Rate: $success_rate%"
    
    if [ $FAILED_TESTS -eq 0 ]; then
        log_success "🎉 All tests passed!"
        exit 0
    else
        log_error "❌ Some tests failed. Check the log file for details: $LOG_FILE"
        exit 1
    fi
}

# Handle script arguments
case "${1:-}" in
    -h|--help)
        echo "Usage: $0 [backend_url] [test_mode]"
        echo ""
        echo "Arguments:"
        echo "  backend_url  Backend API URL (default: http://localhost:5009)"
        echo "  test_mode    Test mode: development, production, or debug (default: development)"
        echo ""
        echo "Examples:"
        echo "  $0 http://localhost:5009"
        echo "  $0 https://api.yourapp.com production"
        echo "  $0 http://localhost:5009 debug"
        exit 0
        ;;
esac

# Run main function
main "$@"
