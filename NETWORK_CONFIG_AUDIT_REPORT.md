# Network Configuration Audit Report - Entangle Project

**Date:** November 13, 2025  
**Codebase:** Entangle - Decentralized Meeting Marketplace on Avalanche  
**Status:** COMPREHENSIVE AUDIT COMPLETE

---

## Executive Summary

This report documents all files containing Avalanche/AVAX references, RPC configurations, chain IDs, network settings, environment variables, and wallet provider configurations across the Entangle codebase.

**Key Findings:**
- Total relevant source files analyzed: 481 files
- Files with AVAX/Avalanche references: 97 files
- Environment files found: 4 files
- Configuration files found: 15+ files
- Network configurations: Fuji Testnet (43113) + Mainnet (43114)

---

## 1. ENVIRONMENT FILES

### Critical Files - These must be updated for network changes

#### 1.1 `/Users/abhishekkr./Developer/entangle/frontend/.env`
**Purpose:** Frontend development environment configuration  
**Current Content:**
```
Line 1:  REACT_APP_API_URL=http://localhost:5001
Line 2:  REACT_APP_AUCTION_CONTRACT_ADDRESS=0x...
Line 3:  NEXT_PUBLIC_PARA_API_KEY=beta_9a9797c3e11bc55f02407a8f9b4fad4a
Line 4:  REACT_APP_TWITTER_CLIENT_ID=your-twitter-client-id
Line 5:  REACT_APP_ENVIRONMENT=development
Line 6:  REACT_APP_PARA_PARTNER_ID=demo
Line 8:  NEXT_PUBLIC_BACKEND_URL=http://localhost:5009
Line 9:  NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```
**Updates Needed:** Lines 9 - Update RPC URL if switching networks

#### 1.2 `/Users/abhishekkr./Developer/entangle/frontend/.env.local`
**Purpose:** Local environment overrides (NOT committed to git)  
**Current Content:**
```
Line 28:  NEXT_PUBLIC_PARA_API_KEY=beta_b62617ac840ed6cddc05aa778914655b
Line 40:  NEXT_PUBLIC_BACKEND_URL=https://entagled-backend.vercel.app/
Line 41:  (Same as above with trailing slash)
Line 53:  NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
Line 59:  NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
Line 71:  NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x6fD65aE833C9679cBC571581CE0f5Cd73D565796
Line 77:  NEXT_PUBLIC_BETA_CREATOR_TOKEN=0x2998cce24136B16765f2c265313452Dd2C8Fa72E
Line 83:  NEXT_PUBLIC_BETA_POOL_MANAGER=0x1b007BCf16A74322D591262d20CEfB3c1594bDBe
Line 93:  NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9
```
**Network:** Fuji Testnet (43113)  
**RPC URLs:**
- Mainnet: `https://api.avax.network/ext/bc/C/rpc`
- Testnet: `https://api.avax-test.network/ext/bc/C/rpc`

#### 1.3 `/Users/abhishekkr./Developer/entangle/frontend/.env.example`
**Purpose:** Template for environment configuration  
**Key Lines:**
```
Line 15:  NEXT_PUBLIC_PARA_API_KEY=your_para_api_key_here
Line 18:  NEXT_PUBLIC_BACKEND_URL=http://localhost:5009
Line 21:  NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
Line 22:  NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
Line 25:  NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x0000000000000000000000000000000000000000
```

#### 1.4 `/Users/abhishekkr./Developer/entangle/contracts/.env`
**Purpose:** Smart contract development environment  
**Current Content:**
```
Line 1:  PRIVATE_KEY=0x69a0a908f3a6c7a26124b6566f973a8c5fc7a89fea1c112126dc5319db4b9ac6
Line 2:  FUJI_URL=https://api.avax-test.network/ext/bc/C/rpc
```
**Note:** Contains testnet RPC URL (Fuji)

---

## 2. HARDHAT CONFIGURATION

### 2.1 `/Users/abhishekkr./Developer/entangle/contracts/hardhat.config.js`
**Purpose:** Smart contract compilation and deployment configuration  

**Lines 32-41: Avalanche Network Configurations**
```javascript
Line 32:  avalanche: {
Line 33:    url: process.env.AVALANCHE_URL || "https://api.avax.network/ext/bc/C/rpc",
Line 34:    chainId: 43114,
Line 35:    accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
Line 36:  },
Line 37:  fuji: {
Line 38:    url: process.env.FUJI_URL || "https://api.avax-test.network/ext/bc/C/rpc",
Line 39:    chainId: 43113,
Line 40:    accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
Line 41:  }
```

**Network Configuration Summary:**
| Network | ChainId | Default RPC URL | Environment Var |
|---------|---------|-----------------|-----------------|
| Mainnet (Avalanche C-Chain) | 43114 | https://api.avax.network/ext/bc/C/rpc | AVALANCHE_URL |
| Testnet (Fuji) | 43113 | https://api.avax-test.network/ext/bc/C/rpc | FUJI_URL |

**Lines 43-48: Etherscan API Configuration**
```javascript
Line 43:  etherscan: {
Line 44:    apiKey: {
Line 45:      avalanche: process.env.AVALANCHE_API_KEY,
Line 46:      fuji: process.env.AVALANCHE_API_KEY
Line 47:    }
Line 48:  }
```

---

## 3. FRONTEND NETWORK CONFIGURATION

### 3.1 `/Users/abhishekkr./Developer/entangle/frontend/lib/env-config.ts`
**Purpose:** Centralized environment variable management and validation  

**Lines 22-24: Blockchain RPC URLs Configuration**
```typescript
Line 22:  avalancheRpcUrl: string;
Line 23:  fujiRpcUrl: string;
```

**Lines 52-60: Required Environment Variables**
```typescript
Line 52:  const REQUIRED_ENV_VARS = [
Line 53:    'NEXT_PUBLIC_PARA_API_KEY',
Line 54:    'NEXT_PUBLIC_BACKEND_URL',
Line 55:    'NEXT_PUBLIC_AVALANCHE_RPC_URL',
Line 56:    'NEXT_PUBLIC_FUJI_RPC_URL',
Line 57:    'NEXT_PUBLIC_BETA_CONTRACT_ADDRESS',
Line 58:    'NEXT_PUBLIC_BETA_CREATOR_TOKEN',
Line 59:    'NEXT_PUBLIC_BETA_POOL_MANAGER',
```

**Lines 169-173: RPC URL Initialization**
```typescript
Line 169:  avalancheRpcUrl: process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL || '',
Line 170:  fujiRpcUrl: process.env.NEXT_PUBLIC_FUJI_RPC_URL || '',
```

**Lines 233-242: Getter Methods**
```typescript
Line 233:  public getAvalancheRpcUrl(): string {
Line 234:    return this.config.avalancheRpcUrl;
Line 235:  }
Line 240:  public getFujiRpcUrl(): string {
Line 241:    return this.config.fujiRpcUrl;
Line 242:  }
```

### 3.2 `/Users/abhishekkr./Developer/entangle/frontend/lib/contract/config.ts`
**Purpose:** Contract deployment configuration for viem/ethers integration  

**Lines 1-2: Viem Chain Imports**
```typescript
Line 1:  import { avalancheFuji, avalanche } from 'viem/chains';
```

**Lines 8-18: Network Configuration Interface**
```typescript
Line 8:  export interface NetworkConfig {
Line 9:    chain: Chain;
Line 10:   contractAddress: Address;
Line 11:   rpcUrl: string;
Line 12:   explorer: string;
Line 13:   nativeCurrency: {
Line 14:     name: string;
Line 15:     symbol: string;
Line 16:     decimals: number;
Line 17:   };
Line 18: }
```

**Lines 32-71: CONTRACT_CONFIG Object**
```typescript
Line 37:  export const CONTRACT_CONFIG: Record<SupportedNetwork, NetworkConfig> = {
Line 38:    FUJI: {
Line 39:      chain: avalancheFuji,
Line 40:      contractAddress: env.getBetaContractAddress() as Address,
Line 41:      rpcUrl: env.getFujiRpcUrl(),
Line 42:      explorer: env.getFujiExplorerUrl(),
Line 43:      nativeCurrency: {
Line 44:        name: 'Avalanche',
Line 45:        symbol: 'AVAX',
Line 46:        decimals: 18
Line 47:      }
Line 48:    },
Line 49:    MAINNET: {
Line 50:      chain: avalanche,
Line 51:      contractAddress: (process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS || ...),
Line 52:      rpcUrl: env.getAvalancheRpcUrl(),
Line 53:      explorer: env.getAvalancheExplorerUrl(),
Line 54:      nativeCurrency: {
Line 55:        name: 'Avalanche',
Line 56:        symbol: 'AVAX',
Line 57:        decimals: 18
Line 58:      }
Line 59:    },
Line 60:    AVALANCHE: {
Line 61:      chain: avalanche,
Line 62:      contractAddress: (process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS || ...),
Line 63:      rpcUrl: env.getAvalancheRpcUrl(),
Line 64:      explorer: env.getAvalancheExplorerUrl(),
Line 65:      nativeCurrency: {
Line 66:        name: 'Avalanche',
Line 67:        symbol: 'AVAX',
Line 68:        decimals: 18
Line 69:      }
Line 70:    }
Line 71:  } as const;
```

**Supported Networks:**
- `FUJI` - Testnet configuration
- `MAINNET` - Mainnet configuration
- `AVALANCHE` - Alias for mainnet

**Lines 87-90: Current Network Selection**
```typescript
Line 87:  export function getCurrentNetwork(): SupportedNetwork {
Line 88:    const envNetwork = process.env.NEXT_PUBLIC_NETWORK as SupportedNetwork;
Line 89:    return envNetwork || 'FUJI';  // Defaults to FUJI testnet
Line 90:  }
```

---

## 4. WALLET PROVIDER CONFIGURATION

### 4.1 `/Users/abhishekkr./Developer/entangle/frontend/components/providers/para-provider.tsx`
**Purpose:** Para SDK wallet provider configuration  

**Line 50: Fuji RPC URL Configuration**
```typescript
Line 50:  const FUJI_RPC_URL = process.env.NEXT_PUBLIC_FUJI_RPC_URL || "https://api.avax-test.network/ext/bc/C/rpc";
```

**Lines 52-63: Para Context Type Definition**
```typescript
Line 52:  interface ParaContextType {
Line 53:    isConnected: boolean;
Line 54:    address: string | null;
Line 55:    walletId: string | null;
Line 56:    isLoading: boolean;
Line 57:    error: string | null;
Line 58:    openModal: () => void;
Line 59:    closeModal: () => void;
Line 60:    signer: ParaEthersSigner | null;
Line 61:    provider: ethers.JsonRpcProvider | null;
Line 62:    paraClient: any;
Line 63:  }
```

**Lines 299-300: Provider Initialization**
```typescript
Line 299:    const rpcProvider = new ethers.JsonRpcProvider(FUJI_RPC_URL);
Line 300:    setProvider(rpcProvider);
```

**Lines 454-480: Para Provider Configuration**
```typescript
Line 454:    <ParaProvider
Line 455:      paraClientConfig={{
Line 456:        env: Environment.BETA,
Line 457:        apiKey: apiKey,
Line 458:      }}
Line 459:      config={{
Line 460:        appName: "Entangle",
Line 461:      }}
Line 462:      paraModalConfig={{
Line 463:        logo: "/assets/logos/hero_logo.svg",
Line 464:        theme: {
Line 465:          foregroundColor: "#ffdf9e",
Line 466:          backgroundColor: "#151515",
Line 467:          accentColor: "#ffffff",
Line 468:          mode: "dark",
Line 469:          borderRadius: "lg",
Line 470:          font: "var(--font-dm-sans), system-ui, sans-serif",
Line 471:        },
Line 472:        oAuthMethods: ["TWITTER"],
Line 473:        disableEmailLogin: true,
Line 474:        disablePhoneLogin: true,
Line 475:        authLayout: [AuthLayout.AUTH_FULL],
Line 476:        recoverySecretStepEnabled: true,
Line 477:        hideWallets: true,
Line 478:        onRampTestMode: true,
Line 479:      }}
```

---

## 5. CHAIN ID REFERENCES

### Critical Chain ID Values

| Network | Chain ID | Decimal | Hex |
|---------|----------|---------|-----|
| Avalanche Mainnet (C-Chain) | 43114 | 0xa86a | Production |
| Avalanche Fuji Testnet | 43113 | 0xa869 | Development/Testing |

### Files Containing Chain ID References

#### 5.1 Hardhat Configuration
- **File:** `/Users/abhishekkr./Developer/entangle/contracts/hardhat.config.js`
  - Line 34: `chainId: 43114` (Mainnet)
  - Line 39: `chainId: 43113` (Fuji Testnet)

#### 5.2 Deployment Files
- **File:** `/Users/abhishekkr./Developer/entangle/contracts/scripts/deploy-marketplace-mainnet.js`
  - Line 19: Verifies chain ID 43114

- **File:** `/Users/abhishekkr./Developer/entangle/contracts/scripts/configure-marketplace-mainnet.js`
  - Line 18: Verifies chain ID 43114

#### 5.3 Deployment JSON Files
- **File:** `/Users/abhishekkr./Developer/entangle/contracts/deployment-fuji.json`
  - Line 4: `"chainId": 43113`

- **File:** `/Users/abhishekkr./Developer/entangle/contracts/deployment-marketplace-fuji.json`
  - Line 6: `"chainId": 43113`

#### 5.4 Test Files
- **File:** `/Users/abhishekkr./Developer/entangle/contracts/test-real-fuji-network.js`
  - Line 59: `if (chainId !== 43113)` - Validates Fuji testnet
  - Line 61: Error message with expected chain ID 43113

- **File:** `/Users/abhishekkr./Developer/entangle/contracts/test-make-all-functions-work.js`
  - Line 55: Console output shows Chain ID 43113

- **File:** `/Users/abhishekkr./Developer/entangle/frontend/app/nfts/page.tsx`
  - Line 288: Displays chain ID `43113` in UI

#### 5.5 Frontend Test Files
- **File:** `/Users/abhishekkr./Developer/entangle/frontend/__tests__/marketplace-security.test.ts`
  - Line 326: `{ chainId: 43114, expected: 43114, valid: true }` - Mainnet
  - Line 327: `{ chainId: 43113, expected: 43114, valid: false }` - Wrong network check
  - Line 328: `{ chainId: 1, expected: 43114, valid: false }` - Wrong network check

---

## 6. RPC URL REFERENCES

### All RPC URL Configurations

#### Fuji Testnet RPC
```
Default: https://api.avax-test.network/ext/bc/C/rpc
Environment Variable: NEXT_PUBLIC_FUJI_RPC_URL (frontend)
Environment Variable: FUJI_URL (contracts)
```

**Files using Fuji RPC:**
- frontend/.env (Line 9)
- frontend/.env.local (Line 59)
- frontend/.env.example (Line 22)
- contracts/.env (Line 2)
- frontend/components/providers/para-provider.tsx (Line 50)
- frontend/lib/env-config.ts (Line 170)
- frontend/lib/contract/config.ts (Line 41)
- PARA_CODE_SAMPLES.md (Line 31, 480)

#### Avalanche Mainnet RPC
```
Default: https://api.avax.network/ext/bc/C/rpc
Environment Variable: NEXT_PUBLIC_AVALANCHE_RPC_URL (frontend)
Environment Variable: AVALANCHE_URL (contracts)
```

**Files using Mainnet RPC:**
- frontend/.env.local (Line 53)
- frontend/.env.example (Line 21)
- contracts/hardhat.config.js (Line 33)
- frontend/lib/env-config.ts (Line 169)
- frontend/lib/contract/config.ts (Line 52)

#### Alternative RPC Providers (documented)
- Ankr: `https://rpc.ankr.com/avalanche`

---

## 7. BLOCK EXPLORER CONFIGURATION

### Fuji Testnet Explorer
```
Default: https://testnet.snowtrace.io
Environment Variable: NEXT_PUBLIC_FUJI_EXPLORER_URL
Files:
  - frontend/.env.local (Line 109)
  - frontend/.env.example (Line 34)
  - frontend/lib/env-config.ts (Line 276)
  - frontend/lib/contract/config.ts (Line 42)
```

### Avalanche Mainnet Explorer
```
Default: https://snowtrace.io
Environment Variable: NEXT_PUBLIC_AVALANCHE_EXPLORER_URL
Files:
  - frontend/.env.local (Line 114)
  - frontend/.env.example (Line 35)
  - frontend/lib/env-config.ts (Line 283)
  - frontend/lib/contract/config.ts (Line 64)
```

---

## 8. CONTRACT ADDRESS REFERENCES

### Current Deployed Addresses (Fuji Testnet)

Located in: `/Users/abhishekkr./Developer/entangle/frontend/.env.local`

```
Line 71:  NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x6fD65aE833C9679cBC571581CE0f5Cd73D565796
Line 77:  NEXT_PUBLIC_BETA_CREATOR_TOKEN=0x2998cce24136B16765f2c265313452Dd2C8Fa72E
Line 83:  NEXT_PUBLIC_BETA_POOL_MANAGER=0x1b007BCf16A74322D591262d20CEfB3c1594bDBe
Line 93:  NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS=0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9
```

**Environment Variables:**
- `NEXT_PUBLIC_BETA_CONTRACT_ADDRESS` - Main auction contract
- `NEXT_PUBLIC_BETA_CREATOR_TOKEN` - Creator token contract
- `NEXT_PUBLIC_BETA_POOL_MANAGER` - Pool manager contract
- `NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS` - NFT marketplace contract
- `NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS` - Mainnet auction contract (optional)
- `NEXT_PUBLIC_AVALANCHE_POOL_MANAGER` - Mainnet pool manager (optional)

---

## 9. AVAX/AVALANCHE REFERENCES BY FILE

### Smart Contract Test Files
- `/Users/abhishekkr./Developer/entangle/contracts/test-comprehensive-winner-fix.js` (Lines 29, 156, 163-165)
- `/Users/abhishekkr./Developer/entangle/contracts/test-integration-validation.js` (Lines 163, 165, 222)
- `/Users/abhishekkr./Developer/entangle/contracts/test-real-bidding.js` (Lines 28, 81, 121, 127, 136, 146, 162, 185, 195, 205, 226, 256)
- `/Users/abhishekkr./Developer/entangle/contracts/test-existing-contract.js` (Lines 12, 47)
- `/Users/abhishekkr./Developer/entangle/contracts/test-current-functionality.js` (Lines 32-33, 60, 66, 73, 93, 113, 138, 151, 168, 179, 186, 217, 238)
- `/Users/abhishekkr./Developer/entangle/contracts/test-final-bidding-verification.js` (Multiple lines)
- `/Users/abhishekkr./Developer/entangle/contracts/test-simple-fixes.js` (Multiple lines)

### Documentation Files
- `/Users/abhishekkr./Developer/entangle/README.md` (Lines 82, 115-116, 131-132, 197, 202, 297-300, 353)
- `/Users/abhishekkr./Developer/entangle/contracts/DEVELOPER_QUICK_REFERENCE.md` (Lines 150-151)
- `/Users/abhishekkr./Developer/entangle/contracts/SETUP_GUIDE.md` (Multiple lines)
- `/Users/abhishekkr./Developer/entangle/contracts/MAINNET_DEPLOYMENT_GUIDE.md` (Multiple lines)

### Deployment & Configuration Files
- `/Users/abhishekkr./Developer/entangle/contracts/hardhat.config.js` (Lines 33, 38)
- `/Users/abhishekkr./Developer/entangle/PARA_CODE_SAMPLES.md` (Lines 31, 480)
- `/Users/abhishekkr./Developer/entangle/TASK_21_DEPLOYMENT_COMPLETE.md` (Lines 14, 130)

---

## 10. VIEM CHAIN CONFIGURATION

### Chain Objects from Viem
Located in: `/Users/abhishekkr./Developer/entangle/frontend/lib/contract/config.ts`

**Imported Chains:**
```typescript
Line 1: import { avalancheFuji, avalanche } from 'viem/chains';
```

**Usage:**
- `avalancheFuji` - Maps to Fuji testnet configuration
- `avalanche` - Maps to mainnet configuration

**Viem provides native support for:**
- Network parameters
- Chain IDs
- RPC endpoints
- Block explorer URLs
- Native currency (AVAX) details

---

## 11. CRITICAL FILES FOR NETWORK SWITCHING

### Files That MUST Be Updated for Network Changes:

1. **Environment Files** (4 files)
   - `frontend/.env`
   - `frontend/.env.local`
   - `frontend/.env.example`
   - `contracts/.env`

2. **Configuration Files** (3 files)
   - `contracts/hardhat.config.js`
   - `frontend/lib/env-config.ts`
   - `frontend/lib/contract/config.ts`

3. **Wallet Provider Files** (1 file)
   - `frontend/components/providers/para-provider.tsx`

4. **Deployment Scripts** (2 files)
   - `contracts/scripts/deploy-marketplace-mainnet.js`
   - `contracts/scripts/configure-marketplace-mainnet.js`

---

## 12. NETWORK CONFIGURATION SUMMARY TABLE

### Environment Variables to Update

| Variable | Current Value (Fuji) | Mainnet Value | Location |
|----------|----------------------|----------------|----------|
| NEXT_PUBLIC_AVALANCHE_RPC_URL | https://api.avax-test.network/ext/bc/C/rpc | https://api.avax.network/ext/bc/C/rpc | frontend/.env.local:53 |
| NEXT_PUBLIC_FUJI_RPC_URL | https://api.avax-test.network/ext/bc/C/rpc | N/A (testnet only) | frontend/.env.local:59 |
| NEXT_PUBLIC_FUJI_EXPLORER_URL | https://testnet.snowtrace.io | N/A | frontend/.env.local:109 |
| NEXT_PUBLIC_AVALANCHE_EXPLORER_URL | https://snowtrace.io | https://snowtrace.io | frontend/.env.local:114 |
| FUJI_URL | https://api.avax-test.network/ext/bc/C/rpc | N/A | contracts/.env:2 |
| AVALANCHE_URL | https://api.avax.network/ext/bc/C/rpc | https://api.avax.network/ext/bc/C/rpc | contracts/hardhat.config.js:33 |

### Contract Addresses to Update

| Contract | Testnet (Fuji 43113) | Mainnet (43114) |
|----------|----------------------|-----------------|
| NEXT_PUBLIC_BETA_CONTRACT_ADDRESS | 0x6fD65aE833C9679cBC571581CE0f5Cd73D565796 | [Deploy on mainnet] |
| NEXT_PUBLIC_BETA_CREATOR_TOKEN | 0x2998cce24136B16765f2c265313452Dd2C8Fa72E | [Deploy on mainnet] |
| NEXT_PUBLIC_BETA_POOL_MANAGER | 0x1b007BCf16A74322D591262d20CEfB3c1594bDBe | [Deploy on mainnet] |
| NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS | 0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9 | [Deploy on mainnet] |

---

## 13. VALIDATION CHECKLIST

### For Network Changes:

- [ ] Update `NEXT_PUBLIC_AVALANCHE_RPC_URL` in frontend/.env.local
- [ ] Update `NEXT_PUBLIC_AVALANCHE_RPC_URL` in frontend/.env.example
- [ ] Update `FUJI_URL` in contracts/.env
- [ ] Update `AVALANCHE_URL` in contracts/.env (if not using env vars)
- [ ] Update `NEXT_PUBLIC_BETA_CONTRACT_ADDRESS` with deployed contract
- [ ] Update `NEXT_PUBLIC_BETA_CREATOR_TOKEN` with deployed contract
- [ ] Update `NEXT_PUBLIC_BETA_POOL_MANAGER` with deployed contract
- [ ] Update `NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS` if deploying marketplace
- [ ] Update `NEXT_PUBLIC_AVALANCHE_EXPLORER_URL` if changing network
- [ ] Test RPC connectivity with `hardhat console --network [network-name]`
- [ ] Verify chain ID matches expected network (43113 or 43114)
- [ ] Test wallet connection on new network
- [ ] Verify contract addresses are correct for the network
- [ ] Run smoke tests on new network before full deployment

---

## 14. DOCUMENTATION REFERENCES

All documentation files that describe these configurations:

- `/Users/abhishekkr./Developer/entangle/README.md` - Main project documentation
- `/Users/abhishekkr./Developer/entangle/contracts/SETUP_GUIDE.md` - Setup and configuration
- `/Users/abhishekkr./Developer/entangle/contracts/DEVELOPER_QUICK_REFERENCE.md` - Quick reference
- `/Users/abhishekkr./Developer/entangle/contracts/MAINNET_DEPLOYMENT_GUIDE.md` - Mainnet deployment
- `/Users/abhishekkr./Developer/entangle/contracts/DEPLOYMENT_CHECKLIST.md` - Deployment verification
- `/Users/abhishekkr./Developer/entangle/frontend/MARKETPLACE_MAINNET_UPDATE.md` - Frontend mainnet updates
- `/Users/abhishekkr./Developer/entangle/TASK_21_DEPLOYMENT_COMPLETE.md` - Deployment completion guide

---

## Appendix A: Default RPC URLs and Chain Info

### Avalanche Fuji Testnet
```
Network Name: Avalanche Fuji Testnet
Chain ID: 43113 (0xa869)
RPC URL: https://api.avax-test.network/ext/bc/C/rpc
Alternative: https://rpc.ankr.com/avalanche-fuji
Currency: AVAX
Block Explorer: https://testnet.snowtrace.io
Purpose: Development and testing
Faucet: https://faucet.avax.network/
```

### Avalanche Mainnet (C-Chain)
```
Network Name: Avalanche C-Chain
Chain ID: 43114 (0xa86a)
RPC URL: https://api.avax.network/ext/bc/C/rpc
Alternative: https://rpc.ankr.com/avalanche
Currency: AVAX
Block Explorer: https://snowtrace.io
Purpose: Production
```

---

## Appendix B: Key Wallet Providers

### Para SDK
- **Purpose:** Multi-chain embedded wallet integration
- **Configuration:** `frontend/components/providers/para-provider.tsx`
- **API Key Env Var:** `NEXT_PUBLIC_PARA_API_KEY`
- **Environment:** `Environment.BETA`
- **Supported Methods:** Twitter OAuth

### Viem
- **Purpose:** Ethereum/EVM library for contract interactions
- **Chains:** Viem provides native support via `viem/chains`
- **Usage:** Type-safe blockchain operations

### Ethers.js
- **Purpose:** JSON-RPC provider for read operations
- **Usage:** Creating read-only providers when wallet unavailable
- **Configuration:** `para-provider.tsx` lines 299, 328

---

## Appendix C: Environment Variable Security

### Variables To Never Commit:
- `PRIVATE_KEY` - Smart contract deployment keys
- `NEXT_PUBLIC_PARA_API_KEY` - Wallet service keys
- Any `.env.local` files

### Variables Safe to Commit:
- `.env.example` - Template with placeholder values
- RPC URLs (public endpoints)
- Contract addresses (after deployment)
- Explorer URLs

---

**End of Report**

*For questions or updates to this audit, please refer to the Entangle project documentation.*
