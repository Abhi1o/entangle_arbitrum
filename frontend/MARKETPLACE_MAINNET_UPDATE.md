# Frontend Marketplace Mainnet Update Guide

This guide explains how to update the frontend to use the mainnet NFTMarketplace contract after deployment.

## Overview

After the NFTMarketplace contract is deployed to Avalanche mainnet, the frontend needs to be updated to use the new contract address. This involves updating environment variables and verifying the integration works correctly.

## Prerequisites

- NFTMarketplace contract deployed to Avalanche mainnet
- Contract address from deployment (found in `contracts/deployment-marketplace-avalanche.json`)
- Contract verified on Snowtrace
- Marketplace approved in MeetingAuction contract

## Update Steps

### Step 1: Update Environment Variables

Update the `.env.local` file with the mainnet marketplace address:

```bash
# Navigate to frontend directory
cd frontend

# Edit .env.local
nano .env.local
```

Find the line:
```bash
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9
```

Replace with the mainnet address:
```bash
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0x<MAINNET_MARKETPLACE_ADDRESS>
```

**Example:**
```bash
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0x1234567890abcdef1234567890abcdef12345678
```

### Step 2: Verify Environment Configuration

Check that the environment configuration is loaded correctly:

```bash
# Start the development server
npm run dev

# Check the console for environment validation
# You should see: "✅ Environment variables validated successfully"
```

### Step 3: Test Marketplace Integration

#### 3.1 Test Marketplace Service Initialization

Open the browser console and verify the marketplace service initializes:

```javascript
// Check if marketplace address is loaded
console.log(process.env.NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS);

// Should output the mainnet address
```

#### 3.2 Test Marketplace UI Components

Navigate to an event page with an NFT:
1. Go to `/event/[id]` where an auction has ended and NFT was minted
2. Verify the Marketplace section appears
3. Check that the trading window countdown displays correctly
4. Verify the "List for Sale" button appears for NFT owner
5. Verify the "Make Offer" button appears for non-owners

#### 3.3 Test Listing Creation

As the NFT owner:
1. Click "List for Sale"
2. Enter a price in creator tokens
3. Submit the listing
4. Verify transaction is sent to mainnet
5. Wait for confirmation
6. Verify listing appears in the UI

#### 3.4 Test Offer Creation

As a non-owner:
1. Click "Make Offer"
2. Enter an offer amount
3. Approve creator tokens if needed
4. Submit the offer
5. Verify transaction is sent to mainnet
6. Wait for confirmation
7. Verify offer appears in the offers list

#### 3.5 Test Buy Now

As a buyer:
1. Navigate to a listed NFT
2. Click "Buy Now"
3. Approve creator tokens if needed
4. Confirm the purchase
5. Verify transaction is sent to mainnet
6. Wait for confirmation
7. Verify NFT ownership transferred

#### 3.6 Test Accept Offer

As the NFT owner:
1. View active offers
2. Click "Accept" on an offer
3. Confirm the acceptance
4. Verify transaction is sent to mainnet
5. Wait for confirmation
6. Verify NFT ownership transferred

### Step 4: Verify Contract Interactions

Check that all contract interactions use the correct mainnet address:

```bash
# Open browser developer tools
# Go to Network tab
# Filter by "eth_" to see blockchain calls
# Verify all calls go to Avalanche mainnet RPC
```

### Step 5: Test Error Handling

Test various error scenarios:

1. **Insufficient Balance:**
   - Try to make an offer without enough creator tokens
   - Verify error message displays correctly
   - Verify "Get Tokens" button appears

2. **Trading Window Expired:**
   - Navigate to an NFT with expired trading window
   - Verify "Trading Closed" message displays
   - Verify all trading buttons are hidden

3. **Not NFT Owner:**
   - Try to list an NFT you don't own
   - Verify appropriate error message

4. **Transaction Rejection:**
   - Reject a transaction in wallet
   - Verify error handling works correctly

### Step 6: Monitor Transactions

After deployment, monitor marketplace transactions:

1. **Check Snowtrace:**
   - View marketplace contract: https://snowtrace.io/address/<MARKETPLACE_ADDRESS>
   - Monitor transactions in real-time
   - Verify events are emitted correctly

2. **Check Frontend Logs:**
   - Monitor browser console for errors
   - Check network requests for failures
   - Verify transaction confirmations

3. **Check User Experience:**
   - Verify loading states display correctly
   - Verify success messages appear
   - Verify transaction hashes are shown

## Environment Variables Reference

### Required for Marketplace

```bash
# Marketplace contract address (MAINNET)
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0x...

# Avalanche mainnet RPC
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc

# MeetingAuction contract (should already be set)
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x...

# Creator token contract (should already be set)
NEXT_PUBLIC_BETA_CREATOR_TOKEN=0x...

# Pool manager contract (should already be set)
NEXT_PUBLIC_BETA_POOL_MANAGER=0x...
```

### Optional but Recommended

```bash
# Snowtrace explorer for mainnet
NEXT_PUBLIC_AVALANCHE_EXPLORER_URL=https://snowtrace.io

# Analytics for monitoring
NEXT_PUBLIC_ANALYTICS_ID=your_analytics_id
```

## Code Changes (if needed)

### Update MarketplaceService

If the marketplace service needs updates, check:

```typescript
// frontend/lib/marketplace-service.ts

// Verify contract address is loaded from env
const marketplaceAddress = env.getNftMarketplaceAddress();

// Verify network is set to mainnet
const provider = new ethers.providers.JsonRpcProvider(
  env.getAvalancheRpcUrl() // Should be mainnet RPC
);
```

### Update UI Components

Verify marketplace components use the correct configuration:

```typescript
// frontend/components/marketplace/MarketplaceSection.tsx

// Check that contract address is loaded
const marketplaceAddress = process.env.NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS;

// Verify network detection
const isMainnet = chainId === 43114;
```

## Testing Checklist

- [ ] Environment variable updated with mainnet address
- [ ] Development server restarted
- [ ] Marketplace section appears on event pages
- [ ] Trading window countdown displays correctly
- [ ] List for Sale button works (for owners)
- [ ] Make Offer button works (for non-owners)
- [ ] Buy Now button works
- [ ] Accept Offer button works (for owners)
- [ ] Creator token approval flow works
- [ ] Transaction confirmations display correctly
- [ ] Error messages display correctly
- [ ] Loading states work correctly
- [ ] Snowtrace links work correctly
- [ ] Real-time updates work (events)
- [ ] Trading window expiration works
- [ ] Expired offer withdrawal works

## Rollback Procedure

If issues are found after updating to mainnet:

### Option 1: Revert to Testnet

```bash
# Update .env.local back to testnet address
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9

# Restart development server
npm run dev
```

### Option 2: Disable Marketplace

If marketplace needs to be temporarily disabled:

```typescript
// In MarketplaceSection.tsx
const MARKETPLACE_ENABLED = false; // Set to false to disable

if (!MARKETPLACE_ENABLED) {
  return null; // Don't render marketplace section
}
```

### Option 3: Deploy New Contract

If contract has issues:
1. Deploy new marketplace contract
2. Update environment variable with new address
3. Restart frontend
4. Test thoroughly before announcing

## Production Deployment

### Vercel Deployment

If using Vercel, update environment variables in the dashboard:

1. Go to Vercel dashboard
2. Select your project
3. Go to Settings → Environment Variables
4. Update `NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS`
5. Redeploy the application

### Manual Deployment

If deploying manually:

```bash
# Build the application
npm run build

# Test the production build locally
npm run start

# Deploy to your hosting provider
# (specific commands depend on your provider)
```

## Monitoring and Alerts

### Set Up Monitoring

1. **Transaction Monitoring:**
   - Monitor marketplace transactions on Snowtrace
   - Set up alerts for failed transactions
   - Track gas costs

2. **Error Monitoring:**
   - Use Sentry or similar for error tracking
   - Monitor console errors
   - Track API failures

3. **User Analytics:**
   - Track marketplace usage
   - Monitor conversion rates
   - Track user flows

### Key Metrics to Track

- Number of listings created
- Number of offers made
- Number of trades executed
- Average trade price
- Total trading volume
- Platform fees collected
- Transaction success rate
- Average gas costs
- User engagement

## Support and Troubleshooting

### Common Issues

**Issue: Marketplace section not appearing**
- Check that NFT exists for the auction
- Verify trading window is still active
- Check browser console for errors

**Issue: Transactions failing**
- Verify user has sufficient AVAX for gas
- Check that user has approved creator tokens
- Verify marketplace is approved in MeetingAuction

**Issue: Wrong network**
- Verify RPC URL is set to mainnet
- Check that wallet is connected to Avalanche mainnet
- Verify chain ID is 43114

### Getting Help

1. Check browser console for errors
2. Check network tab for failed requests
3. Verify contract addresses are correct
4. Check Snowtrace for transaction details
5. Review deployment logs

## Documentation Links

- Deployment Guide: `../contracts/MAINNET_DEPLOYMENT_GUIDE.md`
- Deployment Commands: `../contracts/DEPLOYMENT_COMMANDS.md`
- Deployment Checklist: `../contracts/DEPLOYMENT_CHECKLIST.md`
- Environment Config: `./lib/env-config.ts`
- Marketplace Service: `./lib/marketplace-service.ts`

## Contact

For deployment issues or questions:
- Development Team: [contact info]
- DevOps Team: [contact info]
- Emergency Contact: [contact info]

---

**Last Updated:** 2024-11-12
**Version:** 1.0.0
