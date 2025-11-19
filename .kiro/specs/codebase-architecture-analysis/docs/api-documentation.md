# API Documentation

## Overview

This document provides comprehensive documentation for all backend API endpoints in the Carpe Tempus (Entangle) meeting auction platform. The API follows RESTful principles and uses JSON for request/response payloads.

## Base URL

```
Production: https://api.carpetempus.com
Development: http://localhost:3000
```

## Authentication

All authenticated endpoints require a JWT bearer token in the Authorization header.

### Authentication Header Format

```
Authorization: Bearer <jwt_token>
```

### Token Lifecycle

- **Expiration**: 24 hours from issuance
- **Refresh**: Automatic refresh every 2 minutes via Para wallet verification
- **Storage**: Client-side in localStorage as `auth_token`

### Authentication Flow

1. User connects Para wallet
2. Client obtains verification token from Para SDK
3. Client sends verification token to `/api/auth/para-auth`
4. Server validates token and returns JWT
5. Client stores JWT and includes in subsequent requests
6. Background process verifies token every 2 minutes

---

## Table of Contents

1. [Authentication Endpoints](#authentication-endpoints)
2. [Auction Endpoints](#auction-endpoints)
3. [Meeting Endpoints](#meeting-endpoints)
4. [System Endpoints](#system-endpoints)
5. [Error Codes Reference](#error-codes-reference)
6. [Rate Limiting](#rate-limiting)
7. [Webhooks](#webhooks)

---

## Authentication Endpoints

### POST /api/auth/para-auth

Basic Para wallet authentication using verification token.

**Authentication Required**: No

**Request Body**:
```json
{
  "verificationToken": "string",
  "walletAddress": "string"
}
```

**Request Example**:
```json
{
  "verificationToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "walletAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"
}
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 123,
    "paraUserId": "para_user_abc123",
    "email": "user@example.com",
    "walletAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "hasWallet": true
  },
  "wallet": {
    "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "type": "ethereum"
  }
}
```

**Error Responses**:

- **400 Bad Request**: Invalid verification token or wallet address
```json
{
  "success": false,
  "error": "Invalid verification token"
}
```

- **401 Unauthorized**: Verification token expired or invalid
```json
{
  "success": false,
  "error": "Verification token expired"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

---

### POST /api/auth/import-session

Import complete Para session for wallet operations and full authentication.

**Authentication Required**: No

**Request Body**:
```json
{
  "session": {
    "embedded": {
      "userId": "string",
      "wallets": [
        {
          "address": "string",
          "type": "string"
        }
      ]
    }
  }
}
```

**Request Example**:
```json
{
  "session": {
    "embedded": {
      "userId": "para_user_abc123",
      "wallets": [
        {
          "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
          "type": "ethereum"
        }
      ]
    }
  }
}
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 123,
    "paraUserId": "para_user_abc123",
    "email": "user@example.com",
    "walletAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "hasWallet": true
  },
  "wallet": {
    "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "type": "ethereum"
  }
}
```

**Error Responses**:

- **400 Bad Request**: Invalid session data
```json
{
  "success": false,
  "error": "Invalid session data"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

---

### GET /api/auth/verify

Verify JWT token validity. Called periodically (every 2 minutes) to check token status.

**Authentication Required**: Yes

**Request Headers**:
```
Authorization: Bearer <jwt_token>
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "user": {
    "id": 123,
    "paraUserId": "para_user_abc123",
    "email": "user@example.com",
    "walletAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "hasWallet": true
  }
}
```

**Error Responses**:

- **401 Unauthorized**: Token missing
```json
{
  "success": false,
  "error": "No token provided"
}
```

- **403 Forbidden**: Token invalid or expired
```json
{
  "success": false,
  "error": "Token invalid or expired"
}
```

**Notes**:
- This endpoint does NOT use caching
- Client should refresh token if 403 response received
- Called automatically every 2 minutes by AuthManager

---

## Auction Endpoints

### POST /api/auctions/created

Record auction creation in backend database after successful blockchain transaction.

**Authentication Required**: Yes

**Request Body**:
```json
{
  "title": "string",
  "description": "string",
  "duration": "number",
  "reservePrice": "number",
  "meetingDuration": "number",
  "creatorWallet": "string",
  "transactionHash": "string"
}
```

**Request Example**:
```json
{
  "title": "30-Minute Strategy Session",
  "description": "Discuss your business strategy and get actionable insights",
  "duration": 86400,
  "reservePrice": 0.5,
  "meetingDuration": 30,
  "creatorWallet": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "transactionHash": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
}
```

**Field Descriptions**:
- `title`: Auction title (max 200 characters)
- `description`: Detailed description (max 2000 characters)
- `duration`: Auction duration in seconds
- `reservePrice`: Minimum bid amount in AVAX
- `meetingDuration`: Meeting length in minutes
- `creatorWallet`: Creator's wallet address
- `transactionHash`: Blockchain transaction hash

**Success Response** (200 OK):
```json
{
  "success": true,
  "auction": {
    "id": "1234567890",
    "title": "30-Minute Strategy Session",
    "description": "Discuss your business strategy and get actionable insights",
    "duration": 86400,
    "reservePrice": 0.5,
    "meetingDuration": 30,
    "creatorWallet": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "transactionHash": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
    "status": "active",
    "createdAt": "2025-11-08T10:30:00.000Z",
    "updatedAt": "2025-11-08T10:30:00.000Z"
  },
  "message": "Auction created successfully"
}
```

**Error Responses**:

- **400 Bad Request**: Missing required fields
```json
{
  "success": false,
  "error": "Missing required fields: title, description"
}
```

- **401 Unauthorized**: No authentication token
```json
{
  "success": false,
  "error": "Authentication required"
}
```

- **409 Conflict**: Auction with transaction hash already exists
```json
{
  "success": false,
  "error": "Auction already recorded"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "error": "Internal server error",
  "details": "Database connection failed"
}
```

---

### GET /api/auctions/active

Get all active auctions from the database.

**Authentication Required**: No (public endpoint)

**Query Parameters**:
- `limit` (optional): Maximum number of auctions to return (default: 50, max: 100)
- `offset` (optional): Number of auctions to skip (default: 0)
- `sortBy` (optional): Sort field (options: `createdAt`, `reservePrice`, `endTime`) (default: `createdAt`)
- `order` (optional): Sort order (`asc` or `desc`) (default: `desc`)

**Request Example**:
```
GET /api/auctions/active?limit=20&offset=0&sortBy=createdAt&order=desc
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "auctions": [
    {
      "id": "1234567890",
      "title": "30-Minute Strategy Session",
      "description": "Discuss your business strategy and get actionable insights",
      "creatorWallet": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
      "reservePrice": 0.5,
      "duration": 86400,
      "meetingDuration": 30,
      "status": "active",
      "createdAt": "2025-11-08T10:30:00.000Z",
      "bidsCount": 5,
      "highestBid": 1.2,
      "transactionHash": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
    }
  ],
  "count": 1,
  "total": 42,
  "hasMore": true
}
```

**Error Responses**:

- **400 Bad Request**: Invalid query parameters
```json
{
  "success": false,
  "error": "Invalid limit parameter"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

**Notes**:
- Response is cached for 30 seconds
- Returns only auctions with status `active`
- Includes bid count and highest bid amount

---

### GET /api/auctions/user

Get all auctions created by the authenticated user.

**Authentication Required**: Yes

**Query Parameters**:
- `status` (optional): Filter by status (`active`, `ended`, `cancelled`) (default: all)
- `limit` (optional): Maximum number of auctions to return (default: 50)
- `offset` (optional): Number of auctions to skip (default: 0)

**Request Example**:
```
GET /api/auctions/user?status=active&limit=10
Authorization: Bearer <jwt_token>
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "auctions": [
    {
      "id": "1234567890",
      "title": "30-Minute Strategy Session",
      "description": "Discuss your business strategy and get actionable insights",
      "creatorWallet": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
      "reservePrice": 0.5,
      "duration": 86400,
      "meetingDuration": 30,
      "status": "active",
      "createdAt": "2025-11-08T10:30:00.000Z",
      "bidsCount": 5,
      "highestBid": 1.2,
      "highestBidder": "0x9876543210fedcba9876543210fedcba98765432",
      "transactionHash": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
    }
  ],
  "count": 1
}
```

**Error Responses**:

- **401 Unauthorized**: No authentication token
```json
{
  "success": false,
  "error": "Authentication required"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

**Notes**:
- Returns auctions created by the authenticated user only
- Includes winner information for ended auctions
- Response is cached for 30 seconds

---

## Meeting Endpoints

### GET /api/meetings/my-meetings

Get all meetings for auctions created by the authenticated user.

**Authentication Required**: Yes

**Query Parameters**:
- `status` (optional): Filter by status (`active`, `completed`, `cancelled`) (default: all)
- `limit` (optional): Maximum number of meetings to return (default: 50)
- `offset` (optional): Number of meetings to skip (default: 0)

**Request Example**:
```
GET /api/meetings/my-meetings?status=active
Authorization: Bearer <jwt_token>
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "meetings": [
    {
      "id": 456,
      "auctionId": "1234567890",
      "title": "30-Minute Strategy Session",
      "meetingUrl": "https://meet.jit.si/carpe-tempus-meeting-456",
      "scheduledAt": "2025-11-10T14:00:00.000Z",
      "status": "active",
      "creatorWallet": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
      "winnerWallet": "0x9876543210fedcba9876543210fedcba98765432",
      "nftTokenId": "789",
      "burnTransactionHash": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
      "createdAt": "2025-11-08T15:30:00.000Z"
    }
  ],
  "count": 1
}
```

**Error Responses**:

- **401 Unauthorized**: No authentication token
```json
{
  "success": false,
  "error": "Authentication required"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

**Notes**:
- Returns meetings where the authenticated user is the creator
- Includes Jitsi meeting URL
- Response is cached for 30 seconds

---

### GET /api/meetings/my-auction-nfts

Get all NFTs owned by the authenticated user that can be burned for meeting access.

**Authentication Required**: Yes

**Query Parameters**:
- `canBurn` (optional): Filter by burn eligibility (`true` or `false`) (default: all)
- `limit` (optional): Maximum number of NFTs to return (default: 50)
- `offset` (optional): Number of NFTs to skip (default: 0)

**Request Example**:
```
GET /api/meetings/my-auction-nfts?canBurn=true
Authorization: Bearer <jwt_token>
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "nfts": [
    {
      "tokenId": "789",
      "auctionId": "1234567890",
      "title": "30-Minute Strategy Session",
      "ownerWallet": "0x9876543210fedcba9876543210fedcba98765432",
      "metadataIPFS": "ipfs://QmXyz123...",
      "mintedAt": "2025-11-08T12:00:00.000Z",
      "canBurnForMeeting": true
    }
  ],
  "count": 1
}
```

**Error Responses**:

- **401 Unauthorized**: No authentication token
```json
{
  "success": false,
  "error": "Authentication required"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

**Notes**:
- Returns NFTs owned by the authenticated user
- `canBurnForMeeting` indicates if NFT can be burned for access
- Response is cached for 30 seconds

---

### POST /api/meetings/access-winner-meeting

Verify NFT ownership and get meeting access details for auction winner.

**Authentication Required**: Yes

**Request Body**:
```json
{
  "auctionId": "string",
  "nftTokenId": "string"
}
```

**Request Example**:
```json
{
  "auctionId": "1234567890",
  "nftTokenId": "789"
}
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "meeting": {
    "auctionId": "1234567890",
    "nftTokenId": "789",
    "title": "30-Minute Strategy Session",
    "meetingUrl": "https://meet.jit.si/carpe-tempus-meeting-456",
    "requiresBurn": false,
    "message": "NFT already burned. Meeting access granted."
  }
}
```

**Alternative Success Response** (NFT not yet burned):
```json
{
  "success": true,
  "meeting": {
    "auctionId": "1234567890",
    "nftTokenId": "789",
    "title": "30-Minute Strategy Session",
    "requiresBurn": true,
    "message": "Please burn your NFT to access the meeting."
  }
}
```

**Error Responses**:

- **400 Bad Request**: Missing required fields
```json
{
  "success": false,
  "error": "Missing required fields: auctionId, nftTokenId"
}
```

- **401 Unauthorized**: No authentication token
```json
{
  "success": false,
  "error": "Authentication required"
}
```

- **403 Forbidden**: User does not own the NFT
```json
{
  "success": false,
  "error": "You do not own this NFT"
}
```

- **404 Not Found**: Auction or NFT not found
```json
{
  "success": false,
  "error": "Auction not found"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

**Notes**:
- Verifies NFT ownership on blockchain
- Returns meeting URL if NFT already burned
- Indicates if NFT burn is required

---

### POST /api/meetings/burn-nft-access

Verify NFT burn transaction and provide final meeting access.

**Authentication Required**: Yes

**Request Body**:
```json
{
  "auctionId": "string",
  "nftTokenId": "string",
  "transactionHash": "string"
}
```

**Request Example**:
```json
{
  "auctionId": "1234567890",
  "nftTokenId": "789",
  "transactionHash": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890"
}
```

**Success Response** (200 OK):
```json
{
  "success": true,
  "message": "NFT burned successfully. Meeting access granted.",
  "meeting": {
    "auctionId": "1234567890",
    "title": "30-Minute Strategy Session",
    "meetingUrl": "https://meet.jit.si/carpe-tempus-meeting-456",
    "scheduledAt": "2025-11-10T14:00:00.000Z",
    "creatorWallet": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "winnerWallet": "0x9876543210fedcba9876543210fedcba98765432"
  }
}
```

**Error Responses**:

- **400 Bad Request**: Missing required fields or invalid transaction
```json
{
  "success": false,
  "message": "Invalid transaction hash",
  "error": "Transaction not found on blockchain"
}
```

- **401 Unauthorized**: No authentication token
```json
{
  "success": false,
  "message": "Authentication required",
  "error": "No token provided"
}
```

- **403 Forbidden**: User does not own the NFT or NFT already burned
```json
{
  "success": false,
  "message": "NFT already burned",
  "error": "This NFT has already been used for meeting access"
}
```

- **404 Not Found**: Auction or NFT not found
```json
{
  "success": false,
  "message": "Auction not found",
  "error": "No auction found with the provided ID"
}
```

- **500 Internal Server Error**: Server error
```json
{
  "success": false,
  "message": "Internal server error",
  "error": "Failed to create Jitsi meeting room"
}
```

**Notes**:
- Verifies burn transaction on blockchain
- Creates Jitsi meeting room if not already created
- Records burn transaction in database
- Returns meeting URL for immediate access

---

## System Endpoints

### GET /health

Check system health and service status.

**Authentication Required**: No

**Success Response** (200 OK):
```json
{
  "status": "ok",
  "timestamp": "2025-11-08T10:30:00.000Z",
  "services": {
    "database": "connected",
    "blockchain": "connected",
    "para": "available",
    "jitsi": "available"
  },
  "version": "1.0.0",
  "uptime": 86400
}
```

**Error Response** (503 Service Unavailable):
```json
{
  "status": "error",
  "timestamp": "2025-11-08T10:30:00.000Z",
  "services": {
    "database": "disconnected",
    "blockchain": "connected",
    "para": "available",
    "jitsi": "available"
  },
  "error": "Database connection failed"
}
```

**Notes**:
- Response is cached for 30 seconds
- Used for monitoring and health checks
- Returns service status for all dependencies

---

## Error Codes Reference

### HTTP Status Codes

| Status Code | Description | Common Causes |
|------------|-------------|---------------|
| 200 | OK | Request successful |
| 201 | Created | Resource created successfully |
| 400 | Bad Request | Invalid request parameters, missing required fields |
| 401 | Unauthorized | Missing or invalid authentication token |
| 403 | Forbidden | Token expired, insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource already exists, duplicate transaction |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error, database connection failed |
| 503 | Service Unavailable | Service temporarily unavailable |

### Application Error Codes

All error responses follow this format:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": "Additional error details (optional)"
}
```

#### Authentication Errors

| Error Code | Description | HTTP Status |
|-----------|-------------|-------------|
| `AUTH_TOKEN_MISSING` | No authentication token provided | 401 |
| `AUTH_TOKEN_INVALID` | Invalid authentication token format | 401 |
| `AUTH_TOKEN_EXPIRED` | Authentication token has expired | 403 |
| `AUTH_VERIFICATION_FAILED` | Para verification token validation failed | 401 |
| `AUTH_WALLET_MISMATCH` | Wallet address does not match token | 403 |

#### Auction Errors

| Error Code | Description | HTTP Status |
|-----------|-------------|-------------|
| `AUCTION_NOT_FOUND` | Auction does not exist | 404 |
| `AUCTION_ALREADY_EXISTS` | Auction with transaction hash already recorded | 409 |
| `AUCTION_INVALID_PARAMS` | Invalid auction parameters | 400 |
| `AUCTION_ENDED` | Auction has already ended | 400 |
| `AUCTION_CANCELLED` | Auction has been cancelled | 400 |
| `AUCTION_UNAUTHORIZED` | User not authorized to modify auction | 403 |

#### Meeting Errors

| Error Code | Description | HTTP Status |
|-----------|-------------|-------------|
| `MEETING_NOT_FOUND` | Meeting does not exist | 404 |
| `MEETING_NFT_NOT_OWNED` | User does not own the required NFT | 403 |
| `MEETING_NFT_ALREADY_BURNED` | NFT has already been burned | 403 |
| `MEETING_INVALID_TRANSACTION` | Invalid burn transaction hash | 400 |
| `MEETING_CREATION_FAILED` | Failed to create Jitsi meeting room | 500 |
| `MEETING_ACCESS_DENIED` | User not authorized to access meeting | 403 |

#### Blockchain Errors

| Error Code | Description | HTTP Status |
|-----------|-------------|-------------|
| `BLOCKCHAIN_CONNECTION_FAILED` | Cannot connect to blockchain network | 503 |
| `BLOCKCHAIN_TRANSACTION_FAILED` | Transaction verification failed | 400 |
| `BLOCKCHAIN_INSUFFICIENT_FUNDS` | Insufficient AVAX balance | 400 |
| `BLOCKCHAIN_USER_REJECTED` | User rejected transaction | 400 |
| `BLOCKCHAIN_NETWORK_ERROR` | Network error during transaction | 503 |

#### System Errors

| Error Code | Description | HTTP Status |
|-----------|-------------|-------------|
| `DATABASE_ERROR` | Database operation failed | 500 |
| `INTERNAL_ERROR` | Unexpected server error | 500 |
| `SERVICE_UNAVAILABLE` | External service unavailable | 503 |
| `RATE_LIMIT_EXCEEDED` | Too many requests | 429 |
| `VALIDATION_ERROR` | Request validation failed | 400 |

### Error Response Examples

**Authentication Error**:
```json
{
  "success": false,
  "error": "Authentication token has expired",
  "code": "AUTH_TOKEN_EXPIRED",
  "details": "Token expired at 2025-11-08T10:00:00.000Z"
}
```

**Auction Error**:
```json
{
  "success": false,
  "error": "Auction not found",
  "code": "AUCTION_NOT_FOUND",
  "details": "No auction found with ID: 1234567890"
}
```

**Blockchain Error**:
```json
{
  "success": false,
  "error": "Insufficient AVAX balance",
  "code": "BLOCKCHAIN_INSUFFICIENT_FUNDS",
  "details": "Required: 1.5 AVAX, Available: 0.8 AVAX"
}
```

---

## Rate Limiting

### Rate Limit Policy

The API implements rate limiting to prevent abuse and ensure fair usage.

#### Rate Limits by Endpoint Type

| Endpoint Type | Rate Limit | Window |
|--------------|------------|--------|
| Authentication | 10 requests | 1 minute |
| Auction Creation | 5 requests | 5 minutes |
| Auction Queries | 100 requests | 1 minute |
| Meeting Access | 20 requests | 1 minute |
| Health Check | 60 requests | 1 minute |

#### Rate Limit Headers

All API responses include rate limit information in headers:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1699459200
```

- `X-RateLimit-Limit`: Maximum requests allowed in the window
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: Unix timestamp when the rate limit resets

#### Rate Limit Exceeded Response

When rate limit is exceeded, the API returns:

**Status**: 429 Too Many Requests

```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "code": "RATE_LIMIT_EXCEEDED",
  "details": "Too many requests. Please try again in 45 seconds.",
  "retryAfter": 45
}
```

**Headers**:
```
Retry-After: 45
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1699459200
```

#### Best Practices

1. **Respect Rate Limits**: Monitor `X-RateLimit-Remaining` header
2. **Implement Backoff**: Use exponential backoff when rate limited
3. **Cache Responses**: Cache GET requests to reduce API calls
4. **Batch Operations**: Combine multiple operations when possible
5. **Handle 429 Errors**: Implement retry logic with `Retry-After` header

#### Rate Limit Bypass

Premium users may have higher rate limits. Contact support for details.

---

## Webhooks

### Webhook Events

The API can send webhook notifications for important events.

#### Available Events

| Event | Description | Payload |
|-------|-------------|---------|
| `auction.created` | New auction created | Auction data |
| `auction.bid_placed` | New bid placed on auction | Bid data |
| `auction.ended` | Auction ended | Auction result |
| `auction.cancelled` | Auction cancelled | Auction data |
| `nft.minted` | NFT minted to winner | NFT data |
| `nft.burned` | NFT burned for meeting access | Meeting data |
| `meeting.created` | Meeting room created | Meeting data |
| `meeting.completed` | Meeting completed | Meeting data |

#### Webhook Configuration

Configure webhooks in your account settings or via API:

**POST /api/webhooks/configure**

```json
{
  "url": "https://your-domain.com/webhook",
  "events": ["auction.created", "auction.ended", "nft.burned"],
  "secret": "your-webhook-secret"
}
```

#### Webhook Payload Format

All webhook payloads follow this format:

```json
{
  "event": "auction.created",
  "timestamp": "2025-11-08T10:30:00.000Z",
  "data": {
    // Event-specific data
  },
  "signature": "sha256=abc123..."
}
```

#### Webhook Signature Verification

Verify webhook authenticity using HMAC-SHA256:

```javascript
const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const hmac = crypto.createHmac('sha256', secret);
  const digest = 'sha256=' + hmac.update(payload).digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(digest)
  );
}
```

#### Example Webhook Payloads

**Auction Created**:
```json
{
  "event": "auction.created",
  "timestamp": "2025-11-08T10:30:00.000Z",
  "data": {
    "auctionId": "1234567890",
    "title": "30-Minute Strategy Session",
    "creatorWallet": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "reservePrice": 0.5,
    "duration": 86400,
    "transactionHash": "0x1234..."
  },
  "signature": "sha256=abc123..."
}
```

**NFT Burned**:
```json
{
  "event": "nft.burned",
  "timestamp": "2025-11-08T15:30:00.000Z",
  "data": {
    "auctionId": "1234567890",
    "nftTokenId": "789",
    "winnerWallet": "0x9876543210fedcba9876543210fedcba98765432",
    "meetingUrl": "https://meet.jit.si/carpe-tempus-meeting-456",
    "transactionHash": "0xabcdef..."
  },
  "signature": "sha256=def456..."
}
```

#### Webhook Retry Policy

- Failed webhooks are retried up to 3 times
- Retry intervals: 1 minute, 5 minutes, 15 minutes
- Webhooks are considered failed if response status is not 2xx
- Failed webhooks are logged and can be viewed in dashboard

---

## API Client Examples

### JavaScript/TypeScript

Using the built-in ApiService:

```typescript
import { ApiService } from '@/lib/api-service';

// Initialize API service
const apiService = ApiService.getInstance(
  process.env.NEXT_PUBLIC_BACKEND_URL,
  () => localStorage.getItem('auth_token')
);

// Authenticate with Para wallet
async function authenticate(verificationToken: string, walletAddress: string) {
  try {
    const response = await apiService.paraAuth(verificationToken, walletAddress);
    if (response.success && response.token) {
      apiService.setAuthToken(response.token);
      console.log('Authenticated successfully');
    }
  } catch (error) {
    console.error('Authentication failed:', error);
  }
}

// Create auction
async function createAuction(auctionData: any) {
  try {
    const response = await apiService.recordAuctionCreation(auctionData);
    if (response.success) {
      console.log('Auction created:', response.auction);
    }
  } catch (error) {
    console.error('Failed to create auction:', error);
  }
}

// Get active auctions
async function getAuctions() {
  try {
    const response = await apiService.getActiveAuctions();
    console.log('Active auctions:', response.auctions);
  } catch (error) {
    console.error('Failed to fetch auctions:', error);
  }
}

// Burn NFT for meeting access
async function burnNFT(auctionId: string, tokenId: string, txHash: string) {
  try {
    const response = await apiService.burnNFTForAccess(
      auctionId,
      tokenId,
      txHash
    );
    if (response.success && response.meeting) {
      console.log('Meeting URL:', response.meeting.meetingUrl);
    }
  } catch (error) {
    console.error('Failed to burn NFT:', error);
  }
}
```

### React Hooks

Using the built-in hooks:

```typescript
import { useAuthApi, useAuctionApi, useMeetingApi } from '@/lib/api-service';

function MyComponent() {
  const { paraAuth, verifyToken } = useAuthApi();
  const { getActiveAuctions, recordAuctionCreation } = useAuctionApi();
  const { burnNFTForAccess } = useMeetingApi();

  const handleAuth = async () => {
    const result = await paraAuth(verificationToken, walletAddress);
    if (result?.success) {
      console.log('Authenticated');
    }
  };

  const handleCreateAuction = async () => {
    const result = await recordAuctionCreation(auctionData);
    if (result?.success) {
      console.log('Auction created');
    }
  };

  const handleBurnNFT = async () => {
    const result = await burnNFTForAccess(auctionId, tokenId, txHash);
    if (result?.success) {
      console.log('NFT burned, meeting URL:', result.meeting?.meetingUrl);
    }
  };

  return (
    <div>
      <button onClick={handleAuth}>Authenticate</button>
      <button onClick={handleCreateAuction}>Create Auction</button>
      <button onClick={handleBurnNFT}>Burn NFT</button>
    </div>
  );
}
```

### cURL Examples

**Authenticate**:
```bash
curl -X POST https://api.carpetempus.com/api/auth/para-auth \
  -H "Content-Type: application/json" \
  -d '{
    "verificationToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "walletAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"
  }'
```

**Create Auction**:
```bash
curl -X POST https://api.carpetempus.com/api/auctions/created \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <jwt_token>" \
  -d '{
    "title": "30-Minute Strategy Session",
    "description": "Discuss your business strategy",
    "duration": 86400,
    "reservePrice": 0.5,
    "meetingDuration": 30,
    "creatorWallet": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "transactionHash": "0x1234..."
  }'
```

**Get Active Auctions**:
```bash
curl -X GET "https://api.carpetempus.com/api/auctions/active?limit=20" \
  -H "Content-Type: application/json"
```

**Burn NFT**:
```bash
curl -X POST https://api.carpetempus.com/api/meetings/burn-nft-access \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <jwt_token>" \
  -d '{
    "auctionId": "1234567890",
    "nftTokenId": "789",
    "transactionHash": "0xabcdef..."
  }'
```

---

## Best Practices

### Authentication

1. **Store tokens securely**: Use localStorage for web, secure storage for mobile
2. **Refresh tokens proactively**: Refresh before expiration (every 2 minutes)
3. **Handle token expiration**: Implement automatic re-authentication
4. **Clear tokens on logout**: Remove all authentication data

### Error Handling

1. **Check response status**: Always check `success` field in response
2. **Parse error codes**: Use error codes for specific error handling
3. **Display user-friendly messages**: Convert technical errors to user messages
4. **Log errors**: Log errors for debugging and monitoring
5. **Implement retry logic**: Retry failed requests with exponential backoff

### Performance

1. **Use caching**: Cache GET requests to reduce API calls
2. **Implement pagination**: Use limit/offset for large datasets
3. **Batch operations**: Combine multiple operations when possible
4. **Monitor rate limits**: Track remaining requests
5. **Optimize queries**: Use filters to reduce response size

### Security

1. **Use HTTPS**: Always use HTTPS in production
2. **Validate inputs**: Validate all user inputs before sending
3. **Sanitize data**: Sanitize data to prevent injection attacks
4. **Verify webhooks**: Always verify webhook signatures
5. **Rotate secrets**: Regularly rotate API keys and secrets

---

## Changelog

### Version 1.0.0 (2025-11-08)

- Initial API release
- Authentication endpoints
- Auction management endpoints
- Meeting access endpoints
- System health check endpoint
- Rate limiting implementation
- Webhook support

---

## Support

For API support, please contact:

- **Email**: api-support@carpetempus.com
- **Discord**: https://discord.gg/carpetempus
- **Documentation**: https://docs.carpetempus.com
- **Status Page**: https://status.carpetempus.com

---

## Appendix

### Glossary

- **AVAX**: Native cryptocurrency of the Avalanche blockchain
- **JWT**: JSON Web Token for authentication
- **NFT**: Non-Fungible Token representing meeting access rights
- **Para SDK**: Embedded wallet solution for blockchain interactions
- **Viem**: TypeScript library for Ethereum interactions
- **Jitsi**: Open-source video conferencing platform

### Related Documentation

- [Smart Contract Documentation](./smart-contract-documentation.md)
- [Frontend Integration Guide](./frontend-integration-guide.md)
- [Authentication System](./authentication-system.md)
- [Blockchain Integration](./blockchain-integration.md)

---

**Last Updated**: November 8, 2025  
**API Version**: 1.0.0  
**Document Version**: 1.0.0
