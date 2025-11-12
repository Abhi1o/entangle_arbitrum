# Environment Variables Documentation

## Overview

This document provides comprehensive documentation for all environment variables used in the Entangle meeting auction platform frontend application.

## Table of Contents

1. [Required Variables](#required-variables)
2. [Optional Variables](#optional-variables)
3. [Development Variables](#development-variables)
4. [Production Variables](#production-variables)
5. [Setup Instructions](#setup-instructions)
6. [Validation](#validation)
7. [Troubleshooting](#troubleshooting)

---

## Required Variables

These variables MUST be set for the application to function correctly.

### `NEXT_PUBLIC_BACKEND_URL`

**Description**: URL of the backend API server

**Type**: String (URL)

**Required**: Yes

**Example**:
```bash
# Development
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001

# Production
NEXT_PUBLIC_BACKEND_URL=https://api.entangle.example.com
```

**Usage**:
- Used by ApiService for all backend API calls
- Authentication endpoints
- Auction and meeting data endpoints

**Validation**:
- Must be a valid URL
- Must be accessible from the frontend
- Should use HTTPS in production

---

### `NEXT_PUBLIC_PARA_APP_ID`

**Description**: Para SDK application ID for wallet integration

**Type**: String

**Required**: Yes

**Example**:
```bash
NEXT_PUBLIC_PARA_APP_ID=your-para-app-id-here
```

**Usage**:
- Para SDK initialization
- Wallet connection and authentication
- Session management

**How to Get**:
1. Sign up at [Para Dashboard](https://dashboard.getpara.com)
2. Create a new application
3. Copy the App ID from your application settings

**Validation**:
- Must be a valid Para App ID
- Must match your Para dashboard configuration

---

### `NEXT_PUBLIC_AVALANCHE_RPC_URL`

**Description**: Avalanche RPC endpoint for blockchain interactions

**Type**: String (URL)

**Required**: Yes

**Example**:
```bash
# Fuji Testnet
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Mainnet
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
```

**Usage**:
- Smart contract interactions
- Wallet balance fetching
- Transaction broadcasting
- Gas estimation

**Validation**:
- Must be a valid Avalanche RPC URL
- Must be accessible from the frontend
- Should match the network your contract is deployed on

---

### `NEXT_PUBLIC_CONTRACT_ADDRESS`

**Description**: Deployed smart contract address for meeting auctions

**Type**: String (Ethereum address)

**Required**: Yes

**Example**:
```bash
NEXT_PUBLIC_CONTRACT_ADDRESS=0x1234567890123456789012345678901234567890
```

**Usage**:
- Smart contract interactions
- Auction creation and bidding
- NFT minting and burning
- Meeting access verification

**Validation**:
- Must be a valid Ethereum address (42 characters, starts with 0x)
- Must be deployed on the network specified by AVALANCHE_RPC_URL
- Contract must be verified and accessible

---

## Optional Variables

These variables enhance functionality but are not required for basic operation.

### `NEXT_PUBLIC_SENTRY_DSN`

**Description**: Sentry Data Source Name for error tracking

**Type**: String (URL)

**Required**: No

**Example**:
```bash
NEXT_PUBLIC_SENTRY_DSN=https://examplePublicKey@o0.ingest.sentry.io/0
```

**Usage**:
- Production error tracking
- Performance monitoring
- User session replay
- Error alerting

**How to Get**:
1. Sign up at [Sentry.io](https://sentry.io)
2. Create a new project
3. Copy the DSN from project settings

**When to Use**:
- Production environments
- Staging environments
- When you need detailed error tracking

---

### `NEXT_PUBLIC_LOGROCKET_APP_ID`

**Description**: LogRocket application ID for session replay

**Type**: String

**Required**: No

**Example**:
```bash
NEXT_PUBLIC_LOGROCKET_APP_ID=your-app-id/your-project
```

**Usage**:
- Session replay and debugging
- User behavior analytics
- Performance monitoring
- Error reproduction

**How to Get**:
1. Sign up at [LogRocket.com](https://logrocket.com)
2. Create a new application
3. Copy the App ID from setup instructions

**When to Use**:
- Production environments
- When debugging complex user issues
- For UX analytics

---

### `NEXT_PUBLIC_ANALYTICS_ENDPOINT`

**Description**: Custom analytics endpoint for event tracking

**Type**: String (URL)

**Required**: No

**Example**:
```bash
NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://analytics.example.com/events
```

**Usage**:
- Custom event tracking
- Performance metrics
- Error logging
- User analytics

**When to Use**:
- When using custom analytics solution
- For internal metrics collection
- When Sentry/LogRocket are not sufficient

---

### `NEXT_PUBLIC_TWITTER_API_URL`

**Description**: Twitter API proxy endpoint for profile fetching

**Type**: String (URL)

**Required**: No (has default)

**Default**: `https://entangle-twitter.vercel.app/api/twitter/user`

**Example**:
```bash
NEXT_PUBLIC_TWITTER_API_URL=https://your-twitter-proxy.com/api/user
```

**Usage**:
- Fetching Twitter profile data
- Twitter metadata caching
- Profile image URLs

**When to Use**:
- When using custom Twitter API proxy
- For rate limit management
- For custom Twitter data processing

---

## Development
 Variables

These variables are useful during development.

### `NODE_ENV`

**Description**: Node.js environment mode

**Type**: String (`development` | `production` | `test`)

**Required**: No (automatically set by Next.js)

**Example**:
```bash
NODE_ENV=development
```

**Usage**:
- Enables detailed console logging
- Shows error stack traces
- Enables development-only features
- Controls error boundary behavior

**Note**: Automatically set by Next.js based on the command:
- `npm run dev` → `development`
- `npm run build` → `production`
- `npm run test` → `test`

---

### `NEXT_PUBLIC_ENABLE_DEBUG`

**Description**: Enable debug mode for additional logging

**Type**: String (`true` | `false`)

**Required**: No

**Example**:
```bash
NEXT_PUBLIC_ENABLE_DEBUG=true
```

**Usage**:
- Additional console logging
- Performance metrics display
- Cache statistics logging
- Request/response logging

**When to Use**:
- During development
- When debugging issues
- For performance analysis

---

## Production Variables

These variables should be set in production environments.

### Production Checklist

```bash
# Required
NEXT_PUBLIC_BACKEND_URL=https://api.entangle.example.com
NEXT_PUBLIC_PARA_APP_ID=prod-para-app-id
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...

# Recommended
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...
NEXT_PUBLIC_LOGROCKET_APP_ID=your-app/your-project

# Optional
NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://analytics.example.com/events
```

### Security Considerations

1. **Never commit `.env.local` to version control**
   ```bash
   # Add to .gitignore
   .env.local
   .env*.local
   ```

2. **Use different values for different environments**
   - Development: Local/test values
   - Staging: Staging API endpoints
   - Production: Production API endpoints

3. **Rotate sensitive values regularly**
   - Para App ID
   - API keys
   - Sentry DSN

4. **Use environment-specific configurations**
   ```bash
   # .env.development
   NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
   
   # .env.production
   NEXT_PUBLIC_BACKEND_URL=https://api.entangle.example.com
   ```

---

## Setup Instructions

### Initial Setup

1. **Copy the example environment file**
   ```bash
   cd frontend
   cp .env.example .env.local
   ```

2. **Edit the file with your values**
   ```bash
   nano .env.local
   # or
   code .env.local
   ```

3. **Fill in required variables**
   ```bash
   NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
   NEXT_PUBLIC_PARA_APP_ID=your-para-app-id
   NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
   NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
   ```

4. **Restart the development server**
   ```bash
   npm run dev
   ```

### Vercel Deployment

1. **Add environment variables in Vercel dashboard**
   - Go to Project Settings → Environment Variables
   - Add each variable with appropriate values
   - Set environment (Production, Preview, Development)

2. **Or use Vercel CLI**
   ```bash
   vercel env add NEXT_PUBLIC_BACKEND_URL
   vercel env add NEXT_PUBLIC_PARA_APP_ID
   vercel env add NEXT_PUBLIC_AVALANCHE_RPC_URL
   vercel env add NEXT_PUBLIC_CONTRACT_ADDRESS
   ```

3. **Redeploy after adding variables**
   ```bash
   vercel --prod
   ```

### Docker Deployment

1. **Create `.env` file for Docker**
   ```bash
   cp .env.example .env
   ```

2. **Edit with production values**
   ```bash
   nano .env
   ```

3. **Build and run with environment variables**
   ```bash
   docker build --build-arg NEXT_PUBLIC_BACKEND_URL=$NEXT_PUBLIC_BACKEND_URL \
                --build-arg NEXT_PUBLIC_PARA_APP_ID=$NEXT_PUBLIC_PARA_APP_ID \
                -t entangle-frontend .
   
   docker run -p 3000:3000 entangle-frontend
   ```

---

## Validation

### Automatic Validation

The application automatically validates environment variables on startup:

```typescript
// frontend/lib/env-config.ts
export class EnvConfig {
  constructor() {
    this.validateRequiredVars();
  }
  
  private validateRequiredVars(): void {
    const required = [
      'NEXT_PUBLIC_BACKEND_URL',
      'NEXT_PUBLIC_PARA_APP_ID',
      'NEXT_PUBLIC_AVALANCHE_RPC_URL',
      'NEXT_PUBLIC_CONTRACT_ADDRESS'
    ];
    
    const missing = required.filter(key => !process.env[key]);
    
    if (missing.length > 0) {
      console.error('Missing required environment variables:', missing);
    }
  }
}
```

### Manual Validation

Run the validation script:

```bash
cd frontend
npm run verify-env
```

Or use the verification script:

```bash
node scripts/verify-env.js
```

### Validation Checklist

- [ ] All required variables are set
- [ ] URLs are valid and accessible
- [ ] Para App ID is correct
- [ ] Contract address is valid (42 characters, starts with 0x)
- [ ] RPC URL matches contract network
- [ ] Backend URL is accessible
- [ ] No sensitive data in version control

---

## Troubleshooting

### Common Issues

#### 1. "Missing required environment variable" Error

**Symptoms**: Application fails to start or shows error message

**Solution**:
```bash
# Check which variables are missing
npm run verify-env

# Add missing variables to .env.local
echo "NEXT_PUBLIC_BACKEND_URL=http://localhost:3001" >> .env.local

# Restart the server
npm run dev
```

#### 2. "Backend unavailable" Error

**Symptoms**: Authentication fails, API calls fail

**Solution**:
```bash
# Verify backend URL is correct
echo $NEXT_PUBLIC_BACKEND_URL

# Test backend connectivity
curl $NEXT_PUBLIC_BACKEND_URL/health

# Update if incorrect
# Edit .env.local and restart
```

#### 3. "Invalid Para App ID" Error

**Symptoms**: Wallet connection fails, Para SDK errors

**Solution**:
```bash
# Verify Para App ID
echo $NEXT_PUBLIC_PARA_APP_ID

# Check Para dashboard for correct ID
# Update .env.local with correct ID
# Clear browser cache and restart
```

#### 4. "Contract not found" Error

**Symptoms**: Smart contract interactions fail

**Solution**:
```bash
# Verify contract address
echo $NEXT_PUBLIC_CONTRACT_ADDRESS

# Check contract is deployed on correct network
# Verify RPC URL matches contract network
# Update .env.local if incorrect
```

#### 5. Environment Variables Not Loading

**Symptoms**: Variables show as undefined in code

**Solution**:
```bash
# Ensure variables start with NEXT_PUBLIC_
# Restart development server after changes
npm run dev

# Clear Next.js cache
rm -rf .next
npm run dev

# Check file name is exactly .env.local
ls -la | grep .env
```

### Debug Commands

```bash
# Print all environment variables
printenv | grep NEXT_PUBLIC

# Check specific variable
echo $NEXT_PUBLIC_BACKEND_URL

# Verify .env.local exists
cat .env.local

# Check Next.js is loading variables
npm run dev -- --debug
```

### Getting Help

If you continue to experience issues:

1. Check the [Authentication Guide](./AUTHENTICATION_GUIDE.md)
2. Review browser console for detailed errors
3. Check backend logs for API errors
4. Verify network connectivity
5. Contact development team with:
   - Error messages
   - Environment (dev/staging/prod)
   - Steps to reproduce
   - Browser console logs

---

## Best Practices

### 1. Use Different Values Per Environment

```bash
# .env.development
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_PARA_APP_ID=dev-para-app-id

# .env.production
NEXT_PUBLIC_BACKEND_URL=https://api.entangle.example.com
NEXT_PUBLIC_PARA_APP_ID=prod-para-app-id
```

### 2. Document Custom Variables

If you add custom environment variables, document them:

```typescript
/**
 * Custom environment variable for feature flag
 * @env NEXT_PUBLIC_ENABLE_NEW_FEATURE
 * @type {string} "true" | "false"
 * @default "false"
 */
const enableNewFeature = process.env.NEXT_PUBLIC_ENABLE_NEW_FEATURE === 'true';
```

### 3. Validate at Runtime

```typescript
function getRequiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const backendUrl = getRequiredEnv('NEXT_PUBLIC_BACKEND_URL');
```

### 4. Use Type-Safe Access

```typescript
// frontend/lib/env-config.ts
export class EnvConfig {
  getBackendUrl(): string {
    return this.getRequired('NEXT_PUBLIC_BACKEND_URL');
  }
  
  getParaAppId(): string {
    return this.getRequired('NEXT_PUBLIC_PARA_APP_ID');
  }
  
  private getRequired(key: string): string {
    const value = process.env[key];
    if (!value) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
  }
}

export const env = new EnvConfig();
```

### 5. Never Log Sensitive Values

```typescript
// ❌ Bad
console.log('Para App ID:', process.env.NEXT_PUBLIC_PARA_APP_ID);

// ✅ Good
console.log('Para App ID:', process.env.NEXT_PUBLIC_PARA_APP_ID ? 'Set' : 'Not set');
```

---

## Environment Variable Reference

### Quick Reference Table

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_BACKEND_URL` | Yes | - | Backend API URL |
| `NEXT_PUBLIC_PARA_APP_ID` | Yes | - | Para SDK App ID |
| `NEXT_PUBLIC_AVALANCHE_RPC_URL` | Yes | - | Avalanche RPC endpoint |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | Yes | - | Smart contract address |
| `NEXT_PUBLIC_SENTRY_DSN` | No | - | Sentry error tracking |
| `NEXT_PUBLIC_LOGROCKET_APP_ID` | No | - | LogRocket session replay |
| `NEXT_PUBLIC_ANALYTICS_ENDPOINT` | No | - | Custom analytics endpoint |
| `NEXT_PUBLIC_TWITTER_API_URL` | No | Default proxy | Twitter API proxy |
| `NEXT_PUBLIC_ENABLE_DEBUG` | No | `false` | Enable debug mode |
| `NODE_ENV` | No | Auto-set | Node environment |

---

## Example Configuration Files

### `.env.example`

```bash
# Backend API
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001

# Para SDK
NEXT_PUBLIC_PARA_APP_ID=your-para-app-id

# Avalanche Network
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Smart Contract
NEXT_PUBLIC_CONTRACT_ADDRESS=0x1234567890123456789012345678901234567890

# Optional: Error Tracking
# NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...

# Optional: Session Replay
# NEXT_PUBLIC_LOGROCKET_APP_ID=your-app/your-project

# Optional: Custom Analytics
# NEXT_PUBLIC_ANALYTICS_ENDPOINT=https://analytics.example.com/events

# Optional: Debug Mode
# NEXT_PUBLIC_ENABLE_DEBUG=true
```

### `.env.local` (Development)

```bash
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001
NEXT_PUBLIC_PARA_APP_ID=dev-para-app-id-here
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourTestnetContractAddress
NEXT_PUBLIC_ENABLE_DEBUG=true
```

### `.env.production` (Production)

```bash
NEXT_PUBLIC_BACKEND_URL=https://api.entangle.example.com
NEXT_PUBLIC_PARA_APP_ID=prod-para-app-id-here
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourMainnetContractAddress
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...
NEXT_PUBLIC_LOGROCKET_APP_ID=your-app/your-project
```

---

## License

Copyright © 2024 Entangle. All rights reserved.
