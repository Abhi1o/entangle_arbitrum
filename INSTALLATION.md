# 🚀 Complete Installation Guide - Entangle

This comprehensive guide will walk you through setting up the entire Entangle project from scratch.

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [System Requirements](#system-requirements)
3. [Initial Setup](#initial-setup)
4. [Smart Contract Setup](#smart-contract-setup)
5. [Frontend Setup](#frontend-setup)
6. [Environment Configuration](#environment-configuration)
7. [Testing Installation](#testing-installation)
8. [Troubleshooting](#troubleshooting)
9. [Next Steps](#next-steps)

## 🔧 Prerequisites

### Required Software
Before starting, make sure you have the following installed:

#### Node.js (v18 or higher)
```bash
# Check if Node.js is installed
node --version

# If not installed, download from https://nodejs.org/
# Or use a version manager like nvm:
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18
```

#### Git
```bash
# Check if Git is installed
git --version

# If not installed:
# macOS: Install Xcode Command Line Tools
xcode-select --install

# Ubuntu/Debian:
sudo apt update && sudo apt install git

# Windows: Download from https://git-scm.com/
```

#### Package Manager
```bash
# npm comes with Node.js
npm --version

# Or install yarn (optional)
npm install -g yarn
```

### Wallet Setup

#### MetaMask (Required)
1. Install [MetaMask browser extension](https://metamask.io/)
2. Create a new wallet or import existing one
3. **IMPORTANT**: Backup your seed phrase securely
4. Get your private key:
   - Click MetaMask extension
   - Account Details → Export Private Key
   - Enter password → Copy private key
   - **NEVER share this key with anyone!**

#### Para Wallet (Optional but Recommended)
1. Visit [Para Wallet](https://para.money/)
2. Sign up for an account
3. Get your API key from the dashboard

## 💻 System Requirements

### Minimum Requirements
- **OS**: macOS 10.15+, Ubuntu 18.04+, Windows 10+
- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 2GB free space
- **Internet**: Stable broadband connection

### Recommended Requirements
- **OS**: Latest versions
- **RAM**: 16GB or more
- **Storage**: 10GB free space (for node_modules)
- **Internet**: High-speed connection for blockchain interactions

## 🏗️ Initial Setup

### 1. Clone the Repository
```bash
# Clone the repository
git clone https://github.com/your-username/entangle.git
cd entangle

# Check the structure
ls -la
```

You should see:
```
entangle/
├── contracts/          # Smart contracts
├── frontend/          # Next.js application
├── README.md          # Main documentation
└── INSTALLATION.md    # This guide
```

### 2. Verify Project Structure
```bash
# Check contracts directory
ls contracts/
# Should show: contracts/, scripts/, package.json, etc.

# Check frontend directory
ls frontend/
# Should show: app/, components/, package.json, etc.
```

## 🔗 Smart Contract Setup

### 1. Navigate to Contracts Directory
```bash
cd contracts
```

### 2. Install Dependencies
```bash
# Install all required packages
npm install

# This will install:
# - Hardhat (development framework)
# - OpenZeppelin contracts (security)
# - Ethers.js (blockchain interaction)
# - And other dependencies
```

### 3. Create Environment File
```bash
# Copy the example environment file
cp env.example .env

# Edit the .env file
nano .env  # or use your preferred editor
```

### 4. Configure Environment Variables
Add your configuration to `.env`:
```bash
# REQUIRED: Your wallet private key (get from MetaMask)
PRIVATE_KEY=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef

# OPTIONAL: API keys for contract verification
AVALANCHE_API_KEY=your_snowtrace_api_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key_here

# OPTIONAL: Custom RPC URLs (defaults provided)
AVALANCHE_URL=https://api.avax.network/ext/bc/C/rpc
FUJI_URL=https://api.avax-test.network/ext/bc/C/rpc
SEPOLIA_URL=https://sepolia.infura.io/v3/your_project_id
MAINNET_URL=https://mainnet.infura.io/v3/your_project_id
```

### 5. Test Smart Contract Compilation
```bash
# Compile the contracts
npm run compile

# You should see:
# ✅ Compiled successfully
# ✅ Artifacts generated
```

### 6. Add Avalanche Networks to MetaMask

#### Avalanche Fuji Testnet
1. Open MetaMask
2. Click network dropdown → "Add Network"
3. Add these details:
   - **Network Name**: Avalanche Fuji Testnet
   - **RPC URL**: `https://api.avax-test.network/ext/bc/C/rpc`
   - **Chain ID**: `43113`
   - **Currency Symbol**: `AVAX`
   - **Block Explorer**: `https://testnet.snowtrace.io`

#### Avalanche Mainnet
1. Add another network with these details:
   - **Network Name**: Avalanche C-Chain
   - **RPC URL**: `https://api.avax.network/ext/bc/C/rpc`
   - **Chain ID**: `43114`
   - **Currency Symbol**: `AVAX`
   - **Block Explorer**: `https://snowtrace.io`

### 7. Get Test Tokens
```bash
# For Fuji testnet, get free AVAX tokens:
# 1. Go to https://faucet.avax.network/
# 2. Enter your wallet address
# 3. Select "Fuji Testnet"
# 4. Click "Request 2 AVAX"
# 5. Wait for tokens to arrive (usually 1-2 minutes)
```

### 8. Deploy to Testnet (Optional)
```bash
# Deploy to Fuji testnet
npm run deploy:fuji

# Expected output:
# 🚀 Deploying to Fuji testnet...
# ✅ Contract deployed at: 0x...
# ✅ Deployment saved to deployment-fuji.json
```

## 🎨 Frontend Setup

### 1. Navigate to Frontend Directory
```bash
cd ../frontend  # From contracts directory
# or
cd frontend     # From project root
```

### 2. Install Dependencies
```bash
# Install all packages (this may take a few minutes)
npm install

# This installs:
# - Next.js (React framework)
# - Viem (Ethereum library)
# - Para SDK (wallet integration)
# - Tailwind CSS (styling)
# - And 100+ other packages
```

### 3. Create Environment File
```bash
# Create environment file for frontend
touch .env.local

# Edit the file
nano .env.local  # or use your preferred editor
```

### 4. Configure Frontend Environment
Add these variables to `.env.local`:
```bash
# REQUIRED: Para SDK API key
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key_here

# REQUIRED: Backend API URL (if you have a backend)
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009

# REQUIRED: Smart contract addresses (get from deployment)
NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS=0xcontract_address_from_deployment
NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS=0xcontract_address_when_deployed

# REQUIRED: RPC URLs
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc

# OPTIONAL: Block explorers
NEXT_PUBLIC_FUJI_EXPLORER_URL=https://testnet.snowtrace.io
NEXT_PUBLIC_AVALANCHE_EXPLORER_URL=https://snowtrace.io

# OPTIONAL: Additional services
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud
NEXT_PUBLIC_ANALYTICS_ID=your_analytics_id_here
```

### 5. Test Frontend Build
```bash
# Build the application
npm run build

# Expected output:
# ✅ Compiled successfully
# ✅ Static pages generated
```

### 6. Start Development Server
```bash
# Start the development server
npm run dev

# Expected output:
# ✅ Ready - started server on 0.0.0.0:3000
# ✅ url: http://localhost:3000
```

### 7. Verify Frontend is Working
1. Open browser to `http://localhost:3000`
2. You should see the Entangle homepage
3. Check that wallet connection works
4. Verify no console errors

## 🔧 Environment Configuration Details

### Smart Contract Environment Variables

#### Required Variables
```bash
# Your wallet private key - NEVER share this!
PRIVATE_KEY=0x...
```

#### Optional Variables
```bash
# Snowtrace API key for contract verification
AVALANCHE_API_KEY=your_key_here

# Etherscan API key for Ethereum networks
ETHERSCAN_API_KEY=your_key_here

# Custom RPC URLs (optional - defaults provided)
AVALANCHE_URL=https://api.avax.network/ext/bc/C/rpc
FUJI_URL=https://api.avax-test.network/ext/bc/C/rpc
```

### Frontend Environment Variables

#### Required Variables
```bash
# Para Wallet API key
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key

# Contract addresses (from deployment)
NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS=0x...

# RPC URLs for blockchain connection
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
```

#### Optional Variables
```bash
# Backend API (if you have one)
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009

# Block explorer URLs
NEXT_PUBLIC_FUJI_EXPLORER_URL=https://testnet.snowtrace.io
NEXT_PUBLIC_AVALANCHE_EXPLORER_URL=https://snowtrace.io

# IPFS gateway for metadata
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud

# Analytics
NEXT_PUBLIC_ANALYTICS_ID=your_analytics_id
```

## 🧪 Testing Installation

### 1. Test Smart Contract Setup
```bash
cd contracts

# Test compilation
npm run compile
# Should output: ✅ Compiled successfully

# Test local deployment
npm run deploy:local
# Should deploy to local Hardhat network

# Run tests
npm test
# Should pass all contract tests
```

### 2. Test Frontend Setup
```bash
cd frontend

# Test build
npm run build
# Should build without errors

# Test development server
npm run dev
# Should start on http://localhost:3000

# Test linting
npm run lint
# Should pass without errors
```

### 3. Test Integration
1. **Start frontend**: `cd frontend && npm run dev`
2. **Open browser**: Go to `http://localhost:3000`
3. **Test wallet connection**: Try connecting your wallet
4. **Check console**: No errors should appear
5. **Test navigation**: All pages should load correctly

## 🔍 Troubleshooting

### Common Issues and Solutions

#### Node.js Version Issues
```bash
# Error: Node version not supported
# Solution: Update Node.js
nvm install 18
nvm use 18
```

#### npm Installation Errors
```bash
# Error: Permission denied
# Solution: Fix npm permissions
npm config set prefix ~/.npm-global
export PATH=~/.npm-global/bin:$PATH

# Or use yarn instead
npm install -g yarn
yarn install
```

#### MetaMask Connection Issues
```bash
# Error: MetaMask not detected
# Solutions:
# 1. Install MetaMask browser extension
# 2. Refresh the page
# 3. Check if MetaMask is unlocked
# 4. Try different browser
```

#### Smart Contract Compilation Errors
```bash
# Error: Solidity version mismatch
# Solution: Check hardhat.config.js
# Make sure solidity version matches contract pragma

# Error: OpenZeppelin contracts not found
# Solution: Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

#### Frontend Build Errors
```bash
# Error: Environment variable missing
# Solution: Check .env.local file
# Make sure all required variables are set

# Error: TypeScript errors
# Solution: Fix type issues
npm run lint
# Fix reported issues
```

#### Wallet/Network Issues
```bash
# Error: Network not found
# Solution: Add Avalanche networks to MetaMask
# Use the network details provided above

# Error: Insufficient funds
# Solution: Get test tokens
# Visit https://faucet.avax.network/ for Fuji testnet
```

### Getting Help

If you encounter issues not covered here:

1. **Check the logs**: Look for error messages in terminal
2. **Check browser console**: Look for JavaScript errors
3. **Verify environment**: Make sure all variables are set correctly
4. **Check network**: Ensure you're on the right blockchain network
5. **Clear cache**: Clear browser cache and restart development server
6. **Reinstall**: Try deleting node_modules and reinstalling

## ✅ Verification Checklist

Before proceeding, verify that:

### Smart Contracts
- [ ] Node.js v18+ installed
- [ ] Dependencies installed successfully
- [ ] Environment file created and configured
- [ ] Private key added to .env (and kept secure!)
- [ ] Contracts compile without errors
- [ ] Avalanche networks added to MetaMask
- [ ] Test tokens obtained from faucet
- [ ] Local deployment works

### Frontend
- [ ] Frontend dependencies installed
- [ ] Environment file created (.env.local)
- [ ] Para API key configured
- [ ] Contract addresses configured
- [ ] Frontend builds successfully
- [ ] Development server starts
- [ ] Homepage loads in browser
- [ ] No console errors
- [ ] Wallet connection works

### Integration
- [ ] Both frontend and contracts work together
- [ ] Can connect wallet
- [ ] Can interact with smart contracts
- [ ] All pages load correctly
- [ ] No critical errors in console

## 🎯 Next Steps

Once installation is complete:

### For Development
1. **Explore the codebase**: Understand the project structure
2. **Read documentation**: Check other MD files for detailed guides
3. **Start coding**: Make your first changes
4. **Test changes**: Use the testing commands provided

### For Deployment
1. **Deploy contracts**: Use `npm run deploy:fuji` for testnet
2. **Configure frontend**: Update contract addresses in .env.local
3. **Test on testnet**: Verify everything works with real blockchain
4. **Deploy to mainnet**: When ready, deploy to Avalanche mainnet

### For Users
1. **Connect wallet**: Use MetaMask or Para Wallet
2. **Get AVAX tokens**: From exchange or faucet (for testnet)
3. **Browse auctions**: Explore the marketplace
4. **Create auctions**: Sell your time
5. **Place bids**: Buy others' time

## 📚 Additional Resources

### Documentation
- [Main README](README.md) - Project overview
- [Smart Contract Guide](contracts/AVALANCHE_DEPLOYMENT_GUIDE.md) - Detailed contract deployment
- [Quick Start](contracts/QUICK_START_AVALANCHE.md) - Fast setup guide
- [Frontend Architecture](frontend/docs/AUTH_REFACTORING.md) - Frontend details

### External Resources
- [Avalanche Documentation](https://docs.avax.network/)
- [Hardhat Documentation](https://hardhat.org/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [MetaMask Documentation](https://docs.metamask.io/)
- [Para Wallet Documentation](https://docs.para.money/)

### Community
- [Avalanche Discord](https://chat.avalabs.org/)
- [Hardhat Discord](https://hardhat.org/discord)
- [Next.js Discord](https://nextjs.org/discord)

---

**Congratulations! 🎉**

You've successfully installed Entangle. You're now ready to start trading time on the blockchain!

**Need help?** Check the troubleshooting section or reach out to the community.

**Happy building!** 🚀
