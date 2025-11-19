# Deployment Guide

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Environment Configuration](#environment-configuration)
4. [Deployment Process](#deployment-process)
5. [Rollback Procedures](#rollback-procedures)
6. [Monitoring and Alerting](#monitoring-and-alerting)
7. [Troubleshooting](#troubleshooting)

## Overview

This guide provides comprehensive instructions for deploying the Carpe Tempus meeting auction platform to production. The platform consists of:

- **Frontend**: Next.js 15 application deployed on Vercel
- **Backend**: Node.js/Express API (deployment platform TBD)
- **Smart Contracts**: Solidity contracts on Avalanche network
- **External Services**: Para SDK, Jitsi, IPFS

### Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Vercel Edge Network                   │
│  ┌────────────────────────────────────────────────────┐ │
│  │         Next.js Frontend (SSR + Static)            │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│              Backend API (Express/Node.js)               │
│  ┌────────────────────────────────────────────────────┐ │
│  │  Authentication │ Auctions │ Meetings │ Users      │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                  Avalanche Blockchain                    │
│  ┌────────────────────────────────────────────────────┐ │
│  │           MeetingAuction Smart Contract            │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

## Prerequisites

### Required Accounts and Access


1. **Vercel Account**
   - Team or Pro plan recommended for production
   - Access to deployment settings
   - Domain management access

2. **Para SDK Account**
   - Production API key
   - Wallet configuration access
   - Rate limit tier appropriate for production

3. **Avalanche Network**
   - Funded wallet for contract deployment
   - RPC endpoint access (Avalanche Mainnet)
   - Block explorer API key (optional, for verification)

4. **Backend Hosting** (if self-hosted)
   - Server access (AWS, DigitalOcean, etc.)
   - Database credentials
   - SSL certificates

5. **External Services**
   - Jitsi domain (if using custom instance)
   - IPFS gateway access
   - Monitoring service accounts (Sentry, etc.)

### Required Tools

```bash
# Node.js and npm
node --version  # v18.x or higher
npm --version   # v9.x or higher

# Vercel CLI
npm install -g vercel

# Hardhat (for contract deployment)
npm install -g hardhat

# Git
git --version
```

## Environment Configuration

### Frontend Environment Variables

Create a `.env.local` file in the `frontend/` directory:


```bash
# Para SDK Configuration
NEXT_PUBLIC_PARA_API_KEY=your_production_para_api_key
NEXT_PUBLIC_PARA_ENVIRONMENT=production

# Blockchain Configuration
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_CHAIN_ID=43114
NEXT_PUBLIC_MEETING_AUCTION_CONTRACT_ADDRESS=0x...deployed_contract_address

# Backend API
NEXT_PUBLIC_BACKEND_URL=https://api.yourapp.com
NEXT_PUBLIC_API_TIMEOUT=30000

# Optional: Testnet Configuration (for staging)
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your_key
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Jitsi Configuration (optional)
NEXT_PUBLIC_JITSI_DOMAIN=meet.jit.si
NEXT_PUBLIC_JITSI_ROOM_PREFIX=carpe-tempus

# IPFS Configuration
NEXT_PUBLIC_IPFS_GATEWAY=https://ipfs.io/ipfs/

# Analytics and Monitoring
NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn
NEXT_PUBLIC_VERCEL_ANALYTICS_ID=your_analytics_id

# Feature Flags
NEXT_PUBLIC_ENABLE_TESTNET=false
NEXT_PUBLIC_ENABLE_DEBUG_MODE=false
```

### Backend Environment Variables

Create a `.env` file in the `backend/` directory (or configure in hosting platform):

```bash
# Server Configuration
NODE_ENV=production
PORT=3001
HOST=0.0.0.0

# Database Configuration
DATABASE_URL=postgresql://user:password@host:5432/database
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# JWT Configuration
JWT_SECRET=your_secure_random_secret_key_min_32_chars
JWT_EXPIRATION=24h
JWT_REFRESH_EXPIRATION=7d

# Para SDK Configuration
PARA_API_KEY=your_production_para_api_key
PARA_WEBHOOK_SECRET=your_webhook_secret

# Blockchain Configuration
AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
MEETING_AUCTION_CONTRACT_ADDRESS=0x...deployed_contract_address

# CORS Configuration
ALLOWED_ORIGINS=https://yourapp.com,https://www.yourapp.com

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Monitoring
SENTRY_DSN=your_backend_sentry_dsn
```

### Smart Contract Configuration

Create a `.env` file in the `contracts/` directory:


```bash
# Avalanche Mainnet
AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
AVALANCHE_CHAIN_ID=43114

# Deployment Wallet
PRIVATE_KEY=your_deployment_wallet_private_key
DEPLOYER_ADDRESS=0x...your_deployer_address

# Contract Verification
SNOWTRACE_API_KEY=your_snowtrace_api_key

# Gas Configuration
GAS_PRICE=25000000000
GAS_LIMIT=8000000
```

### Environment Variable Security

**CRITICAL SECURITY PRACTICES:**

1. **Never commit `.env` files to version control**
   ```bash
   # Ensure .gitignore includes:
   .env
   .env.local
   .env.production
   .env.*.local
   ```

2. **Use environment variable management tools**
   - Vercel: Use Vercel dashboard for environment variables
   - Backend: Use AWS Secrets Manager, HashiCorp Vault, or similar
   - CI/CD: Use GitHub Secrets or GitLab CI/CD variables

3. **Rotate secrets regularly**
   - JWT secrets: Every 90 days
   - API keys: Every 180 days
   - Database passwords: Every 90 days

4. **Use different values for each environment**
   - Development
   - Staging
   - Production

## Deployment Process

### Phase 1: Smart Contract Deployment

#### Step 1: Prepare Contract for Deployment


```bash
cd contracts/

# Install dependencies
npm install

# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Check contract size
npx hardhat size-contracts
```

#### Step 2: Deploy to Avalanche Mainnet

```bash
# Deploy contract
npx hardhat run scripts/deploy-avalanche.js --network avalanche

# Expected output:
# Deploying MeetingAuction contract...
# MeetingAuction deployed to: 0x...
# Transaction hash: 0x...
# Block number: ...
```

#### Step 3: Verify Contract on Snowtrace

```bash
# Verify contract source code
npx hardhat verify --network avalanche 0x...contract_address

# Expected output:
# Successfully verified contract MeetingAuction on Snowtrace
# https://snowtrace.io/address/0x...
```

#### Step 4: Save Deployment Information

Create `contracts/deployment-mainnet.json`:

```json
{
  "network": "avalanche",
  "chainId": 43114,
  "contractAddress": "0x...deployed_address",
  "deployerAddress": "0x...deployer_address",
  "transactionHash": "0x...deployment_tx",
  "blockNumber": 12345678,
  "deployedAt": "2024-11-08T12:00:00Z",
  "gasUsed": "2500000",
  "gasPrice": "25000000000",
  "verified": true,
  "snowtraceUrl": "https://snowtrace.io/address/0x..."
}
```

### Phase 2: Backend Deployment

#### Step 1: Prepare Backend for Deployment

```bash
cd backend/

# Install production dependencies only
npm ci --production

# Run database migrations
npm run migrate:production

# Run tests
npm test

# Build (if using TypeScript)
npm run build
```

#### Step 2: Deploy Backend (Example: AWS EC2)

```bash
# SSH into server
ssh user@your-server-ip

# Clone repository
git clone https://github.com/your-org/carpe-tempus-backend.git
cd carpe-tempus-backend

# Install dependencies
npm ci --production

# Set up environment variables
nano .env
# (Paste production environment variables)

# Run database migrations
npm run migrate:production

# Start with PM2 (process manager)
npm install -g pm2
pm2 start npm --name "carpe-tempus-api" -- start
pm2 save
pm2 startup

# Configure nginx reverse proxy
sudo nano /etc/nginx/sites-available/carpe-tempus
```

**Nginx Configuration Example:**

```nginx
server {
    listen 80;
    server_name api.yourapp.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site and restart nginx
sudo ln -s /etc/nginx/sites-available/carpe-tempus /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Set up SSL with Let's Encrypt
sudo certbot --nginx -d api.yourapp.com
```

#### Step 3: Verify Backend Deployment

```bash
# Test health endpoint
curl https://api.yourapp.com/health

# Expected response:
# {"status":"ok","timestamp":"2024-11-08T12:00:00Z"}

# Test authentication endpoint
curl -X POST https://api.yourapp.com/api/auth/para-auth \
  -H "Content-Type: application/json" \
  -d '{"verificationToken":"test"}'
```


### Phase 3: Frontend Deployment (Vercel)

#### Step 1: Prepare Frontend for Deployment

```bash
cd frontend/

# Install dependencies
npm install

# Run linting
npm run lint

# Run type checking
npm run type-check

# Build locally to test
npm run build

# Test production build locally
npm start
```

#### Step 2: Configure Vercel Project

```bash
# Login to Vercel
vercel login

# Link project (first time only)
vercel link

# Set environment variables
vercel env add NEXT_PUBLIC_PARA_API_KEY production
vercel env add NEXT_PUBLIC_AVALANCHE_RPC_URL production
vercel env add NEXT_PUBLIC_MEETING_AUCTION_CONTRACT_ADDRESS production
vercel env add NEXT_PUBLIC_BACKEND_URL production
# ... (add all required environment variables)
```

**Alternative: Use Vercel Dashboard**

1. Go to https://vercel.com/dashboard
2. Select your project
3. Navigate to Settings → Environment Variables
4. Add all required variables for Production environment

#### Step 3: Deploy to Production

```bash
# Deploy to production
vercel --prod

# Expected output:
# Deploying ~/carpe-tempus/frontend
# Inspecting...
# Building...
# Deploying...
# ✓ Production: https://yourapp.com [1m 23s]
```

#### Step 4: Configure Custom Domain

**Via Vercel Dashboard:**

1. Go to Project Settings → Domains
2. Add your custom domain: `yourapp.com`
3. Add www subdomain: `www.yourapp.com`
4. Configure DNS records as instructed by Vercel
5. Wait for SSL certificate provisioning (automatic)

**DNS Configuration Example:**

```
Type    Name    Value                           TTL
A       @       76.76.21.21                     Auto
CNAME   www     cname.vercel-dns.com            Auto
```

#### Step 5: Verify Frontend Deployment

```bash
# Test homepage
curl https://yourapp.com

# Test API integration
curl https://yourapp.com/api/auctions/active

# Check SSL certificate
curl -vI https://yourapp.com 2>&1 | grep -i "SSL certificate"
```

### Phase 4: Post-Deployment Verification

#### Checklist

- [ ] Smart contract deployed and verified on Snowtrace
- [ ] Backend API responding to health checks
- [ ] Frontend loading correctly on custom domain
- [ ] SSL certificates active and valid
- [ ] Environment variables configured correctly
- [ ] Database migrations completed successfully
- [ ] Authentication flow working end-to-end
- [ ] Blockchain transactions executing successfully
- [ ] Monitoring and logging active
- [ ] Error tracking configured (Sentry)

#### Integration Tests

```bash
# Test complete auction creation flow
curl -X POST https://api.yourapp.com/api/auctions/created \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Auction",
    "auctionId": "1",
    "transactionHash": "0x..."
  }'

# Verify contract interaction from frontend
# Open browser console on https://yourapp.com
# Run: window.ethereum && console.log("Wallet available")
```

## Rollback Procedures

### Frontend Rollback (Vercel)

#### Method 1: Vercel Dashboard (Recommended)

1. Go to Vercel Dashboard → Your Project → Deployments
2. Find the last known good deployment
3. Click the three dots menu → "Promote to Production"
4. Confirm the rollback

**Rollback time: ~30 seconds**

#### Method 2: Vercel CLI

```bash
# List recent deployments
vercel ls

# Rollback to specific deployment
vercel rollback [deployment-url]

# Example:
vercel rollback https://yourapp-abc123.vercel.app
```

#### Method 3: Git Revert

```bash
# Revert to previous commit
git revert HEAD
git push origin main

# Vercel will automatically deploy the reverted version
```

### Backend Rollback

#### Method 1: PM2 Rollback (if using PM2)

```bash
# SSH into server
ssh user@your-server-ip

# Stop current process
pm2 stop carpe-tempus-api

# Checkout previous version
cd carpe-tempus-backend
git log --oneline -10  # Find previous commit
git checkout <previous-commit-hash>

# Install dependencies
npm ci --production

# Restart application
pm2 restart carpe-tempus-api
pm2 save
```

#### Method 2: Database Rollback

```bash
# Rollback last migration
npm run migrate:rollback

# Rollback to specific version
npm run migrate:rollback --to=20241101120000
```

#### Method 3: Blue-Green Deployment Rollback

```bash
# If using blue-green deployment
# Switch load balancer back to previous version

# AWS ALB example
aws elbv2 modify-listener --listener-arn <arn> \
  --default-actions Type=forward,TargetGroupArn=<blue-target-group>
```

### Smart Contract Rollback

**IMPORTANT:** Smart contracts cannot be rolled back once deployed. Instead:

#### Option 1: Deploy New Contract Version

```bash
# Deploy new contract with fixes
npx hardhat run scripts/deploy-avalanche.js --network avalanche

# Update frontend environment variable
vercel env add NEXT_PUBLIC_MEETING_AUCTION_CONTRACT_ADDRESS production

# Redeploy frontend
vercel --prod
```

#### Option 2: Use Upgradeable Proxy Pattern (if implemented)

```bash
# Deploy new implementation
npx hardhat run scripts/upgrade-contract.js --network avalanche

# Proxy will automatically point to new implementation
```

#### Option 3: Pause Contract (Emergency)

```bash
# If contract has pause functionality
npx hardhat run scripts/pause-contract.js --network avalanche

# This prevents new transactions while you fix issues
```

### Rollback Decision Matrix

| Issue Type | Severity | Rollback Method | Time to Rollback |
|------------|----------|-----------------|------------------|
| Frontend UI bug | Low | Vercel Dashboard | 30 seconds |
| Frontend crash | High | Vercel Dashboard | 30 seconds |
| API endpoint error | Medium | Git revert + redeploy | 5 minutes |
| Database corruption | Critical | Database backup restore | 15-30 minutes |
| Contract bug | Critical | Deploy new contract | 30-60 minutes |
| Authentication failure | High | Backend rollback | 5 minutes |

### Emergency Contacts

```
Role                    Name            Contact
---------------------------------------------------
DevOps Lead            [Name]          [Phone/Email]
Backend Lead           [Name]          [Phone/Email]
Smart Contract Dev     [Name]          [Phone/Email]
Frontend Lead          [Name]          [Phone/Email]
Product Manager        [Name]          [Phone/Email]
```

## Monitoring and Alerting

### Monitoring Setup

#### 1. Vercel Analytics

**Setup:**
1. Enable Vercel Analytics in project settings
2. Add analytics script to `frontend/app/layout.tsx`:

```typescript
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

**Metrics Tracked:**
- Page views
- Unique visitors
- Core Web Vitals (LCP, FID, CLS)
- Geographic distribution
- Device types

#### 2. Sentry Error Tracking

**Frontend Setup:**

```bash
cd frontend/
npm install @sentry/nextjs
npx @sentry/wizard -i nextjs
```

**Configuration (`sentry.client.config.js`):**

```javascript
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
  beforeSend(event, hint) {
    // Filter out sensitive data
    if (event.request) {
      delete event.request.cookies;
    }
    return event;
  },
});
```

**Backend Setup:**

```bash
cd backend/
npm install @sentry/node
```

```javascript
const Sentry = require("@sentry/node");

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});

// Add to Express app
app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.errorHandler());
```

#### 3. Blockchain Monitoring

**Monitor Contract Events:**

```javascript
// Create monitoring script: scripts/monitor-contract.js
const { ethers } = require('ethers');

const provider = new ethers.JsonRpcProvider(process.env.AVALANCHE_RPC_URL);
const contract = new ethers.Contract(
  process.env.CONTRACT_ADDRESS,
  ABI,
  provider
);

// Listen for auction events
contract.on('AuctionCreated', (auctionId, creator, event) => {
  console.log(`New auction created: ${auctionId} by ${creator}`);
  // Send to monitoring service
});

contract.on('BidPlaced', (auctionId, bidder, amount, event) => {
  console.log(`Bid placed on ${auctionId}: ${amount} AVAX`);
  // Send to monitoring service
});
```

**Run as background service:**

```bash
pm2 start scripts/monitor-contract.js --name "contract-monitor"
```

#### 4. Database Monitoring

**PostgreSQL Monitoring:**

```sql
-- Create monitoring queries
-- Check connection pool
SELECT count(*) FROM pg_stat_activity;

-- Check slow queries
SELECT query, mean_exec_time, calls
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;

-- Check database size
SELECT pg_size_pretty(pg_database_size('carpe_tempus'));
```

**Set up automated monitoring:**

```bash
# Install pg_stat_statements extension
psql -d carpe_tempus -c "CREATE EXTENSION IF NOT EXISTS pg_stat_statements;"

# Configure monitoring tool (e.g., pgAdmin, DataDog)
```

### Alerting Configuration

#### 1. Vercel Alerts

**Configure in Vercel Dashboard:**
- Settings → Notifications
- Enable alerts for:
  - Deployment failures
  - Build errors
  - Domain SSL issues
  - Performance degradation

#### 2. Sentry Alerts

**Configure Alert Rules:**

1. Go to Sentry → Alerts → Create Alert Rule
2. Set conditions:
   - Error rate exceeds 10 per minute
   - New issue appears
   - Regression detected
3. Set actions:
   - Send email to team
   - Post to Slack channel
   - Create PagerDuty incident

**Example Alert Configuration:**

```yaml
# .sentry/alerts.yaml
alerts:
  - name: "High Error Rate"
    conditions:
      - type: "event_frequency"
        value: 10
        interval: "1m"
    actions:
      - type: "email"
        targets: ["team@yourapp.com"]
      - type: "slack"
        workspace: "your-workspace"
        channel: "#alerts"

  - name: "Critical Error"
    conditions:
      - type: "event_level"
        value: "fatal"
    actions:
      - type: "pagerduty"
        service: "carpe-tempus"
```

#### 3. Backend Health Checks

**Set up health check monitoring:**

```bash
# Use UptimeRobot, Pingdom, or similar
# Configure checks:
# - URL: https://api.yourapp.com/health
# - Interval: 5 minutes
# - Alert after: 2 failed checks
```

**Health Check Endpoint:**

```javascript
// backend/routes/health.js
app.get('/health', async (req, res) => {
  const checks = {
    database: await checkDatabase(),
    blockchain: await checkBlockchain(),
    redis: await checkRedis(),
  };

  const healthy = Object.values(checks).every(c => c.status === 'ok');

  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    checks,
  });
});
```

#### 4. Custom Metrics Dashboard

**Set up Grafana Dashboard:**

```yaml
# docker-compose.yml for monitoring stack
version: '3'
services:
  prometheus:
    image: prom/prometheus
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
    ports:
      - "9090:9090"

  grafana:
    image: grafana/grafana
    ports:
      - "3000:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
```

**Key Metrics to Track:**

- **Frontend:**
  - Page load time (p50, p95, p99)
  - Time to First Byte (TTFB)
  - Core Web Vitals
  - Error rate
  - API call success rate

- **Backend:**
  - Request rate (requests/second)
  - Response time (p50, p95, p99)
  - Error rate (4xx, 5xx)
  - Database query time
  - Active connections

- **Blockchain:**
  - Transaction success rate
  - Gas prices
  - Block confirmation time
  - Contract event frequency
  - Failed transaction rate

### Alert Severity Levels

| Level | Response Time | Notification Method | Example |
|-------|---------------|---------------------|---------|
| P1 - Critical | Immediate | PagerDuty + Phone | Site down, data breach |
| P2 - High | 15 minutes | Slack + Email | API errors, auth failures |
| P3 - Medium | 1 hour | Email | Performance degradation |
| P4 - Low | Next business day | Email | Minor UI bugs |

### On-Call Rotation

```
Week    Primary         Secondary       Escalation
--------------------------------------------------------
Week 1  Engineer A      Engineer B      Team Lead
Week 2  Engineer B      Engineer C      Team Lead
Week 3  Engineer C      Engineer A      Team Lead
Week 4  Engineer A      Engineer B      Team Lead
```

## Troubleshooting

### Common Deployment Issues

#### Issue 1: Vercel Build Failure

**Symptoms:**
- Build fails with "Module not found" error
- TypeScript compilation errors

**Solutions:**

```bash
# Clear Vercel cache
vercel --force

# Check Node.js version in vercel.json
{
  "buildCommand": "npm run build",
  "framework": "nextjs",
  "nodeVersion": "18.x"
}

# Verify all dependencies are in package.json
npm install --save-dev @types/node @types/react

# Check for missing environment variables
vercel env ls
```

#### Issue 2: Backend API Not Responding

**Symptoms:**
- 502 Bad Gateway errors
- Connection timeout

**Diagnosis:**

```bash
# Check if process is running
pm2 status

# Check logs
pm2 logs carpe-tempus-api --lines 100

# Check port availability
netstat -tulpn | grep 3001

# Check nginx configuration
sudo nginx -t
sudo systemctl status nginx
```

**Solutions:**

```bash
# Restart application
pm2 restart carpe-tempus-api

# Restart nginx
sudo systemctl restart nginx

# Check firewall rules
sudo ufw status
sudo ufw allow 3001/tcp
```

#### Issue 3: Database Connection Errors

**Symptoms:**
- "Connection refused" errors
- "Too many connections" errors

**Diagnosis:**

```bash
# Check database status
sudo systemctl status postgresql

# Check active connections
psql -d carpe_tempus -c "SELECT count(*) FROM pg_stat_activity;"

# Check connection limits
psql -d carpe_tempus -c "SHOW max_connections;"
```

**Solutions:**

```bash
# Increase connection pool size
# In .env:
DATABASE_POOL_MAX=20

# Restart application
pm2 restart carpe-tempus-api

# Or increase PostgreSQL max_connections
sudo nano /etc/postgresql/14/main/postgresql.conf
# Set: max_connections = 200
sudo systemctl restart postgresql
```

#### Issue 4: Smart Contract Transaction Failures

**Symptoms:**
- Transactions reverting
- "Insufficient funds" errors
- "Gas estimation failed" errors

**Diagnosis:**

```bash
# Check contract on Snowtrace
# Visit: https://snowtrace.io/address/0x...contract_address

# Test contract interaction
npx hardhat console --network avalanche
> const contract = await ethers.getContractAt("MeetingAuction", "0x...");
> await contract.auctionCounter();

# Check wallet balance
> await ethers.provider.getBalance("0x...wallet_address");
```

**Solutions:**

```javascript
// Increase gas limit in frontend
const tx = await contract.createAuction(params, {
  gasLimit: 500000, // Increase from default
});

// Add gas price buffer
const gasPrice = await provider.getGasPrice();
const tx = await contract.createAuction(params, {
  gasPrice: gasPrice.mul(120).div(100), // 20% buffer
});
```

#### Issue 5: Authentication Failures

**Symptoms:**
- "Invalid token" errors
- Users logged out unexpectedly
- Para wallet connection issues

**Diagnosis:**

```bash
# Check JWT token validity
curl -X GET https://api.yourapp.com/api/auth/verify \
  -H "Authorization: Bearer $TOKEN"

# Check Para SDK status
# In browser console:
console.log(window.para);
```

**Solutions:**

```javascript
// Clear authentication state
localStorage.clear();
sessionStorage.clear();

// Reinitialize Para client
const paraClient = new ParaClient({
  apiKey: process.env.NEXT_PUBLIC_PARA_API_KEY,
  environment: 'production',
});

// Force token refresh
await authManager.refreshAuth();
```

### Performance Issues

#### Issue: Slow Page Load Times

**Diagnosis:**

```bash
# Run Lighthouse audit
npx lighthouse https://yourapp.com --view

# Check bundle size
cd frontend/
npm run build
# Look for large chunks in output
```

**Solutions:**

```javascript
// Implement dynamic imports
const AuctionCard = dynamic(() => import('@/components/auction/AuctionCard'), {
  loading: () => <Skeleton />,
});

// Optimize images
<Image
  src="/image.jpg"
  width={800}
  height={600}
  quality={75}
  loading="lazy"
/>

// Add caching headers in next.config.mjs
async headers() {
  return [
    {
      source: '/static/:path*',
      headers: [
        {
          key: 'Cache-Control',
          value: 'public, max-age=31536000, immutable',
        },
      ],
    },
  ];
}
```

### Emergency Procedures

#### Procedure 1: Complete Site Outage

1. **Immediate Actions (0-5 minutes):**
   ```bash
   # Check Vercel status
   curl https://www.vercel-status.com/api/v2/status.json

   # Check backend health
   curl https://api.yourapp.com/health

   # Check database
   psql -d carpe_tempus -c "SELECT 1;"
   ```

2. **Communication (5-10 minutes):**
   - Post status update on status page
   - Notify users via Twitter/Discord
   - Alert team via Slack

3. **Mitigation (10-30 minutes):**
   - Roll back to last known good deployment
   - Scale up resources if needed
   - Enable maintenance mode if necessary

4. **Resolution (30+ minutes):**
   - Identify root cause
   - Implement fix
   - Deploy fix
   - Monitor for stability

#### Procedure 2: Security Incident

1. **Immediate Actions:**
   ```bash
   # Pause smart contract (if possible)
   npx hardhat run scripts/pause-contract.js --network avalanche

   # Rotate all API keys
   # Update environment variables in Vercel and backend

   # Enable rate limiting
   # Update nginx configuration
   ```

2. **Investigation:**
   - Review access logs
   - Check for unauthorized transactions
   - Analyze error logs

3. **Communication:**
   - Notify affected users
   - Post security advisory
   - Report to relevant authorities if needed

### Support Contacts

```
Service         Support Contact                 SLA
----------------------------------------------------------------
Vercel          support@vercel.com              24/7
Para SDK        support@para.com                Business hours
Avalanche       support@avalabs.org             Community
AWS             aws-support                     24/7 (if premium)
Database        DBA team                        24/7
```

---

## Deployment Checklist

### Pre-Deployment

- [ ] All tests passing (unit, integration, e2e)
- [ ] Code review completed and approved
- [ ] Security audit completed (if major changes)
- [ ] Performance testing completed
- [ ] Documentation updated
- [ ] Environment variables configured
- [ ] Database migrations tested
- [ ] Rollback plan documented
- [ ] Team notified of deployment window
- [ ] Monitoring and alerts configured

### During Deployment

- [ ] Smart contract deployed and verified
- [ ] Backend deployed and health check passing
- [ ] Frontend deployed and accessible
- [ ] Database migrations executed successfully
- [ ] SSL certificates active
- [ ] DNS propagated
- [ ] Integration tests passing
- [ ] Monitoring dashboards showing green

### Post-Deployment

- [ ] Smoke tests completed
- [ ] User acceptance testing completed
- [ ] Performance metrics within acceptable range
- [ ] Error rates normal
- [ ] No critical alerts triggered
- [ ] Documentation updated with new URLs/addresses
- [ ] Team notified of successful deployment
- [ ] Post-deployment review scheduled

---

## Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment Guide](https://nextjs.org/docs/deployment)
- [Hardhat Deployment Guide](https://hardhat.org/guides/deploying.html)
- [Avalanche Documentation](https://docs.avax.network/)
- [Para SDK Documentation](https://docs.para.com/)
- [PM2 Documentation](https://pm2.keymetrics.io/docs/usage/quick-start/)
- [Nginx Documentation](https://nginx.org/en/docs/)

---

**Document Version:** 1.0  
**Last Updated:** November 8, 2024  
**Maintained By:** DevOps Team
