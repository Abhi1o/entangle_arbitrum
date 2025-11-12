# Auction Creation API Route

## Overview

This API route handles the creation of auction records in the backend database. It provides comprehensive validation, error handling, and logging capabilities.

## Endpoint

```
POST /api/auctions/created
GET  /api/auctions/created (documentation)
```

## Requirements Addressed

- **3.2**: Include JWT token in authenticated API requests (optional for this endpoint)
- **3.5**: Operate in degraded mode with cached data if backend unavailable
- **6.3**: Show appropriate fallback UI when backend unavailable
- **9.5**: Include inline documentation for complex logic

## Features

### 1. Request Validation

The endpoint validates all incoming requests with:

- **Required field validation**: Ensures all mandatory fields are present
- **Type validation**: Verifies correct data types for each field
- **Format validation**: Validates wallet addresses, transaction hashes, and other formats
- **Range validation**: Checks that numeric values are within acceptable ranges
- **Date validation**: Ensures date fields are valid ISO 8601 strings

### 2. Field Sanitization

All input data is sanitized before processing:

- Strings are trimmed of whitespace
- Wallet addresses are normalized to lowercase
- Transaction hashes are normalized to lowercase
- Optional fields are properly handled with null values

### 3. Error Handling

Comprehensive error handling with specific error codes:

- `INVALID_JSON`: Request body is not valid JSON
- `VALIDATION_ERROR`: One or more validation errors occurred
- `INTERNAL_ERROR`: Server-side error occurred

Error responses include:
- Success flag
- Error message
- Error code
- Validation errors (if applicable)
- Stack trace (development only)

### 4. Logging Integration

Integrated with the ErrorLogger utility for:

- Request logging (info level)
- Validation error logging (warning level)
- Server error logging (error level)
- Performance monitoring

### 5. Documentation Endpoint

GET request returns comprehensive API documentation including:
- Endpoint description
- Required fields with types and descriptions
- Optional fields with types and descriptions
- Response examples for all status codes

## Request Format

### Required Fields

| Field | Type | Description | Validation |
|-------|------|-------------|------------|
| `title` | string | Auction title | 3-200 characters |
| `description` | string | Auction description | 10-2000 characters |
| `duration` | number | Auction duration in blocks | 1-100000 |
| `reservePrice` | string | Reserve price in AVAX | Valid number string |
| `meetingDuration` | number | Meeting duration in minutes | 15-480 |
| `creatorWallet` | string | Creator wallet address | Valid 0x... address |
| `transactionHash` | string | Blockchain transaction hash | Valid 0x... hash |

### Optional Fields

| Field | Type | Description |
|-------|------|-------------|
| `twitterId` | string | Creator Twitter username |
| `sellerName` | string | Display name for seller |
| `profilePicture` | string | URL to profile picture |
| `eventDate` | string | ISO 8601 date string for event |
| `eventStartTime` | string | ISO 8601 datetime for event start |
| `eventEndTime` | string | ISO 8601 datetime for event end |
| `category` | string | Auction category |
| `tags` | string[] | Array of tags |

## Response Format

### Success Response (200)

```json
{
  "success": true,
  "auction": {
    "id": "1234567890",
    "title": "Meeting with Creator",
    "description": "...",
    "duration": 1000,
    "reservePrice": "0.1",
    "meetingDuration": 60,
    "creatorWallet": "0x...",
    "transactionHash": "0x...",
    "twitterId": "@creator",
    "sellerName": "Creator Name",
    "profilePicture": "https://...",
    "eventDate": "2025-11-11T12:00:00.000Z",
    "eventStartTime": "2025-11-11T14:00:00.000Z",
    "eventEndTime": "2025-11-11T15:00:00.000Z",
    "status": "active",
    "createdAt": "2025-11-11T12:00:00.000Z",
    "updatedAt": "2025-11-11T12:00:00.000Z",
    "hasWinner": false,
    "winner": null,
    "endedAt": null
  },
  "message": "Auction created successfully"
}
```

### Validation Error Response (400)

```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "validationErrors": [
    {
      "field": "title",
      "message": "Title must be between 3 and 200 characters"
    },
    {
      "field": "creatorWallet",
      "message": "Invalid wallet address format"
    }
  ]
}
```

### Invalid JSON Response (400)

```json
{
  "success": false,
  "error": "Invalid JSON in request body",
  "code": "INVALID_JSON"
}
```

### Internal Error Response (500)

```json
{
  "success": false,
  "error": "Internal server error",
  "code": "INTERNAL_ERROR",
  "details": "Error message (development only)",
  "stack": "Stack trace (development only)"
}
```

## Usage Example

### Using ApiService

```typescript
import { apiService } from '@/lib/api-service';

const result = await apiService.recordAuctionCreation({
  title: 'Meeting with Creator',
  description: 'One-on-one meeting opportunity',
  duration: 1000,
  reservePrice: '0.1',
  meetingDuration: 60,
  creatorWallet: '0x1234567890123456789012345678901234567890',
  transactionHash: '0x1234567890123456789012345678901234567890123456789012345678901234',
  twitterId: '@creator',
  sellerName: 'Creator Name',
  profilePicture: 'https://example.com/avatar.jpg',
});

if (result.success) {
  console.log('Auction created:', result.auction);
} else {
  console.error('Error:', result.error);
}
```

### Direct Fetch

```typescript
const response = await fetch('/api/auctions/created', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    title: 'Meeting with Creator',
    description: 'One-on-one meeting opportunity',
    duration: 1000,
    reservePrice: '0.1',
    meetingDuration: 60,
    creatorWallet: '0x1234567890123456789012345678901234567890',
    transactionHash: '0x1234567890123456789012345678901234567890123456789012345678901234',
  }),
});

const data = await response.json();
```

## Testing

A verification script is available to test the API route:

```bash
# Start the development server
npm run dev

# In another terminal, run the verification script
node scripts/verify-auction-api.js
```

The script tests:
- Valid auction data
- Valid auction with optional fields
- Missing required fields
- Invalid wallet address
- Invalid transaction hash
- Title too short
- Description too short
- Invalid meeting duration
- GET endpoint documentation

## Integration with ApiService

The ApiService already has a `recordAuctionCreation` method that calls this endpoint. The method:

1. Logs the request
2. Makes the POST request
3. Invalidates related caches on success
4. Returns the result or error

## Future Enhancements

- Database integration (currently returns mock data)
- JWT authentication enforcement
- Rate limiting
- Request deduplication
- Webhook notifications
- Audit logging

## Notes

- The endpoint currently returns mock data as database integration is pending
- JWT authentication is optional but recommended for production
- All validation errors are logged for debugging
- Performance is monitored via the PerformanceMonitor utility
- Error details are only exposed in development mode for security
