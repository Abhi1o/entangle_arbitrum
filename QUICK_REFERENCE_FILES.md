# Quick Reference: Files with Avalanche/Network Configuration

## CRITICAL FILES TO UPDATE FOR NETWORK CHANGES

### Environment Files (Must Update)
1. `/Users/abhishekkr./Developer/entangle/frontend/.env` (Line 9)
2. `/Users/abhishekkr./Developer/entangle/frontend/.env.local` (Lines 53, 59, 71, 77, 83, 93)
3. `/Users/abhishekkr./Developer/entangle/frontend/.env.example` (Lines 21, 22, 25)
4. `/Users/abhishekkr./Developer/entangle/contracts/.env` (Line 2)

### Configuration Files (Must Update)
5. `/Users/abhishekkr./Developer/entangle/contracts/hardhat.config.js` (Lines 33, 34, 38, 39)
6. `/Users/abhishekkr./Developer/entangle/frontend/lib/env-config.ts` (Lines 22-24, 52-60, 169-173)
7. `/Users/abhishekkr./Developer/entangle/frontend/lib/contract/config.ts` (Lines 1, 37-71, 87-90)

### Wallet Provider Files (May Need Update)
8. `/Users/abhishekkr./Developer/entangle/frontend/components/providers/para-provider.tsx` (Line 50)

### Deployment Scripts (Hardcoded Chain Verification)
9. `/Users/abhishekkr./Developer/entangle/contracts/scripts/deploy-marketplace-mainnet.js` (Line 19)
10. `/Users/abhishekkr./Developer/entangle/contracts/scripts/configure-marketplace-mainnet.js` (Line 18)

---

## ALL FILES WITH AVAX/AVALANCHE REFERENCES

### Documentation Files (97 total files)
- README.md (Lines 9, 41, 82, 115-116, 131-132, 197, 202, 297-300, 353)
- PARA_CODE_SAMPLES.md (Lines 31, 480)
- PARA_QUICK_REFERENCE.md (Lines 17, 186)
- APP_OVERVIEW.md (Lines 5, 36)
- POST_AUCTION_ARCHITECTURAL_FLOW.md (Line 19)
- MARKET_PAGE_ANALYSIS.md (Line 124)
- TASK_17_IMPLEMENTATION_SUMMARY.md (Line 38)
- TASK_21_DEPLOYMENT_COMPLETE.md (Lines 5, 14, 105, 108, 111, 123, 130, 190, 218, 223, 251, 258, 333)
- GET_TOKENS_BUTTON_COMPLETE.md (Lines 63, 112, 177)
- VISUAL_POST_AUCTION_FLOW.md (Line 26)
- GET_TOKENS_BUTTON_VISUAL_GUIDE.md (Lines 157, 189, 190)

### Smart Contract Files
**Configuration:**
- contracts/hardhat.config.js (Lines 33, 34, 38, 39)
- contracts/.env (Line 2)

**Setup & Deployment Guides:**
- contracts/SETUP_GUIDE.md (Lines 1, 5, 19, 23, 39, 61, 68, 70, 74, 76, 92, 95, 98, 109, 110, 135, 158, 181, 187, 191, 192, 201, 221)
- contracts/DEVELOPER_QUICK_REFERENCE.md (Lines 12, 150, 151)
- contracts/MAINNET_DEPLOYMENT_GUIDE.md (Lines 3, 12, 14, 15, 46, 47, 62, 68, 73, 77, 82, 83, 105, 107, 120, 127, 146, 158, 167, 188, 190, 293, 294, 385, 394)
- contracts/DEPLOYMENT_CHECKLIST.md (Lines 18, 19, 25, 33, 36, 47, 50, 152, 153)
- contracts/DEPLOYMENT_COMMANDS.md (Line 49)
- contracts/QUICK_START_AVALANCHE.md (Line 55)
- contracts/AVALANCHE_DEPLOYMENT_GUIDE.md (Line 318)
- contracts/MARKETPLACE_DEPLOYMENT_COMPLETE.md (Lines 6, 224, 246, 255)
- contracts/PRODUCTION_DEPLOYMENT_SUMMARY.md (Line 17)

**Deployment Scripts:**
- contracts/scripts/deploy-marketplace-mainnet.js (Line 19)
- contracts/scripts/configure-marketplace-mainnet.js (Line 18)
- contracts/scripts/monitor-marketplace.js (Line 56)

**Test Files:**
- contracts/test-comprehensive-fixes.js (Line 315)
- contracts/test-comprehensive-winner-fix.js (Lines 29, 156, 163-165)
- contracts/test-integration-validation.js (Lines 163, 165, 222)
- contracts/test-real-bidding.js (Lines 28, 81, 121, 127, 136, 146, 162, 185, 195, 205, 226, 256)
- contracts/test-existing-contract.js (Lines 12, 47)
- contracts/analyze-transaction-failures.js (Line 50)
- contracts/test-current-functionality.js (Multiple lines)
- contracts/test-simple-fixes.js (Multiple lines)
- contracts/test-final-bidding-verification.js (Multiple lines)
- contracts/test-simple-critical-fixes.js (Lines 144, 196)
- contracts/test-critical-fixes.js (Line 190)
- contracts/test-simple-deployment.js (Line 155)
- contracts/test-simple-real-transactions.js (Lines 29, 88)
- contracts/deploy-fixed-contract.js (Lines 12, 40, 50)
- contracts/deploy-with-factory.js (Lines 12, 54)
- contracts/deploy-with-proxy.js (Line 68)
- contracts/test-make-functions-work.js (Line 55)
- contracts/test-make-all-functions-work.js (Line 55)
- contracts/test-real-pool-transactions.js (Line 53)
- contracts/test-real-pool-transactions-final.js (Line 57)
- contracts/test-final-working-functions.js (Line 49)
- contracts/test-real-fuji-network.js (Lines 59, 61, 65)

**JSON Deployment Files:**
- contracts/deployment-fuji.json (Line 4)
- contracts/deployment-marketplace-fuji.json (Line 6)

### Frontend Files
**Configuration:**
- frontend/.env (Line 9)
- frontend/.env.local (Lines 28, 40, 41, 53, 59, 71, 77, 83, 93)
- frontend/.env.example (Lines 15, 18, 21, 22, 25, 34, 35)

**Configuration Libraries:**
- frontend/lib/env-config.ts (Multiple lines: 22-24, 52-60, 130-141, 169-173, 233-242, 276, 283)
- frontend/lib/contract/config.ts (Lines 1-2, 8-18, 37-71, 87-90)

**Wallet Providers:**
- frontend/components/providers/para-provider.tsx (Lines 50, 299-300, 328)

**Pages:**
- frontend/app/nfts/page.tsx (Line 288)

**Tests:**
- frontend/__tests__/marketplace-security.test.ts (Lines 326-328)

**Documentation:**
- frontend/MARKETPLACE_MAINNET_UPDATE.md (Line 233, 365)

---

## CHAIN ID REFERENCES

### Key Chain IDs
- **43114** (Mainnet) - Lines: hardhat.config.js:34, deploy-marketplace-mainnet.js:19, configure-marketplace-mainnet.js:18, marketplace-security.test.ts:326, TASK_21_DEPLOYMENT_COMPLETE.md:13, DEPLOYMENT_CHECKLIST.md:153, MAINNET_DEPLOYMENT_GUIDE.md:66, 83, 394, MARKETPLACE_MAINNET_UPDATE.md:233, 365
- **43113** (Fuji Testnet) - Lines: hardhat.config.js:39, deployment-fuji.json:4, deployment-marketplace-fuji.json:6, test-real-fuji-network.js:59-61, nfts/page.tsx:288, marketplace-security.test.ts:327, MARKETPLACE_DEPLOYMENT_COMPLETE.md:225

---

## ENVIRONMENT VARIABLE MAPPING

### Frontend (Next.js)
```
NEXT_PUBLIC_PARA_API_KEY              → Para SDK API Key
NEXT_PUBLIC_BACKEND_URL               → Backend API
NEXT_PUBLIC_AVALANCHE_RPC_URL         → Mainnet RPC
NEXT_PUBLIC_FUJI_RPC_URL              → Testnet RPC
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS     → Auction Contract
NEXT_PUBLIC_BETA_CREATOR_TOKEN        → Creator Token Contract
NEXT_PUBLIC_BETA_POOL_MANAGER         → Pool Manager Contract
NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS   → Marketplace Contract
NEXT_PUBLIC_FUJI_EXPLORER_URL         → Testnet Block Explorer
NEXT_PUBLIC_AVALANCHE_EXPLORER_URL    → Mainnet Block Explorer
NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS → Mainnet Auction (optional)
NEXT_PUBLIC_AVALANCHE_POOL_MANAGER    → Mainnet Pool Manager (optional)
```

### Contracts (Hardhat)
```
PRIVATE_KEY    → Deployment account private key
FUJI_URL       → Testnet RPC endpoint
AVALANCHE_URL  → Mainnet RPC endpoint
AVALANCHE_API_KEY → Snowtrace API (for verification)
```

---

## RPC ENDPOINTS

### Official Avalanche RPC URLs
- **Mainnet**: https://api.avax.network/ext/bc/C/rpc
- **Testnet**: https://api.avax-test.network/ext/bc/C/rpc

### Alternative Providers
- **Ankr**: https://rpc.ankr.com/avalanche (mainnet)
- **Ankr Testnet**: https://rpc.ankr.com/avalanche-fuji

---

## BLOCK EXPLORERS

### Snowtrace (Official)
- **Mainnet**: https://snowtrace.io
- **Testnet**: https://testnet.snowtrace.io

---

## VERIFICATION

### Network Identifiers
- **Viem Chains**: `avalanche` (mainnet), `avalancheFuji` (testnet)
- **Hardhat Networks**: `avalanche` (mainnet), `fuji` (testnet)
- **Currency**: AVAX (18 decimals)

---

## DEPLOYMENT CHECKLIST

Before deploying to a new network:

1. Update all 4 environment files
2. Update hardhat.config.js if adding new network
3. Verify chain IDs in deployment scripts
4. Update contract addresses after deployment
5. Verify RPC endpoints are accessible
6. Test wallet connection
7. Run smoke tests

---

**Generated:** November 13, 2025
**Codebase:** Entangle - Avalanche Meeting Marketplace
