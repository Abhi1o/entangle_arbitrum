# Environment Variables - Quick Start Guide

## 🚀 Setup (2 minutes)

### 1. Copy Template
```bash
cp .env.example .env.local
```

### 2. Edit Required Variables
Open `.env.local` and set these **required** values:

```bash
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key_here
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x6fD65aE833C9679cBC571581CE0f5Cd73D565796
NEXT_PUBLIC_BETA_CREATOR_TOKEN=0x2998cce24136B16765f2c265313452Dd2C8Fa72E
NEXT_PUBLIC_BETA_POOL_MANAGER=0x1b007BCf16A74322D591262d20CEfB3c1594bDBe
```

### 3. Verify Configuration
```bash
npm run verify-env
```

You should see: ✅ All environment variables are properly configured!

### 4. Start Development
```bash
npm run dev
```

## 💻 Usage in Code

### Import the env module
```typescript
import { env } from '@/lib/env-config';
```

### Access configuration
```typescript
// Get values
const apiKey = env.getParaApiKey();
const backendUrl = env.getBackendUrl();
const contractAddress = env.getBetaContractAddress();

// Check environment
if (env.isDevelopment()) {
  console.log('Dev mode');
}
```

## 🔍 Common Commands

```bash
# Verify environment configuration
npm run verify-env

# Start development server
npm run dev

# Build for production
npm run build

# Print current configuration (dev only)
# Add this to your code:
env.printConfig();
```

## ❌ Troubleshooting

### "Missing required environment variables"
- Check that `.env.local` exists
- Verify all required variables are set
- Restart dev server after changes

### "Invalid URL format"
- Ensure URLs include `http://` or `https://`
- Check for typos

### "Invalid Ethereum address"
- Must start with `0x`
- Must have exactly 40 hex characters after `0x`

## 📚 Full Documentation

For complete documentation, see:
- **[docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md)** - Complete guide
- **[.env.local](.env.local)** - Inline documentation

## 🆘 Need Help?

1. Run `npm run verify-env` to check configuration
2. Check `.env.local` for inline documentation
3. Review `docs/ENVIRONMENT_VARIABLES.md`
4. Contact the development team

---

**Quick tip**: The `.env.local` file has detailed comments for every variable!
