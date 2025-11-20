# 🎯 Entangle - Carpe Tempus: Trade Your Time

**Seize time, your ultimate asset.** Entangle opens the door for you to trade your time on the open market using blockchain technology.

![Entangle Banner](frontend/public/assets/logos/hero_logo.svg)

## 🌟 What is Entangle?

Entangle is a **decentralized meeting marketplace** built on Avalanche blockchain where:
- **Time sellers** auction their time for meetings
- **Bidders** compete to win valuable meeting opportunities
- **Smart contracts** handle all payments and logic automatically
- **NFTs** serve as meeting access passes
- **No intermediaries** - direct peer-to-peer transactions

### 💡 Real-World Example
Imagine Elon Musk wants to auction a 30-minute meeting:
1. Elon creates an auction with 0.1 ETH reserve price
2. People bid on the meeting (0.2 ETH, 0.5 ETH, 1 ETH...)
3. Highest bidder wins the meeting
4. Smart contract automatically:
   - Sends 97.5% to Elon (0.975 ETH - after 2.5% platform fee)
   - Keeps 2.5% as platform fee (0.025 ETH)
   - Refunds all other bidders
   - Mints NFT meeting pass for winner

## 🏗️ Project Architecture

```
entangle/
├── contracts/          # Smart contracts (Solidity)
├── frontend/          # Next.js web application
└── docs/             # Documentation
```

### 🔧 Technology Stack

**Blockchain & Smart Contracts:**
- **Solidity** - Smart contract language
- **Hardhat** - Development framework
- **Avalanche** - Primary blockchain network
- **OpenZeppelin** - Security-audited contract libraries

**Frontend:**
- **Next.js 15** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Viem** - Ethereum library
- **Para SDK** - Multi-chain wallet integration

**Authentication & Wallets:**
- **Para Wallet** - Multi-chain wallet solution
- **MetaMask** - Ethereum wallet support
- **Social Login** - Twitter/Email authentication

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18 or higher
- **npm** or **yarn**
- **Git**
- **MetaMask** or **Para Wallet**

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/entangle.git
cd entangle
```

### 2. Smart Contract Setup
```bash
cd contracts
npm install

# Create environment file
cp env.example .env
# Edit .env with your private key
```

### 3. Deploy Smart Contracts (Fuji Testnet)
```bash
# Get test tokens from https://faucet.avax.network/
npm run deploy:fuji
```

### 4. Frontend Setup
```bash
cd ../frontend
npm install

# Create environment file
cp .env.example .env.local
# Configure your environment variables
```

### 5. Start Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## 📋 Environment Variables

### Smart Contracts (contracts/.env)
```bash
# Required: Your wallet private key (NEVER share!)
PRIVATE_KEY=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef

# Optional: API keys for contract verification
AVALANCHE_API_KEY=your_snowtrace_api_key
ETHERSCAN_API_KEY=your_etherscan_api_key

# Optional: Custom RPC URLs
AVALANCHE_URL=https://api.avax.network/ext/bc/C/rpc
FUJI_URL=https://api.avax-test.network/ext/bc/C/rpc
SEPOLIA_URL=https://sepolia.infura.io/v3/your_project_id
```

### Frontend (frontend/.env.local)
```bash
# Required: Para SDK API key
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key

# Required: Backend API URL
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009

# Required: Blockchain configuration
NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS=0xcontract_address_here
NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS=0xcontract_address_here
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc

# Required: Seaport Marketplace Configuration
NEXT_PUBLIC_SEAPORT_ADDRESS=0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC
NEXT_PUBLIC_CHAIN_ID=43113

# Optional: Block explorers
NEXT_PUBLIC_FUJI_EXPLORER_URL=https://testnet.snowtrace.io
NEXT_PUBLIC_AVALANCHE_EXPLORER_URL=https://snowtrace.io

# Optional: Additional services
NEXT_PUBLIC_IPFS_GATEWAY=https://gateway.pinata.cloud
NEXT_PUBLIC_ANALYTICS_ID=your_analytics_id
```

## 🏛️ Smart Contract Features

### MeetingAuction.sol
- **Auction Creation**: Create time-based auctions with metadata
- **Bidding System**: Anti-sniping protection with automatic extensions
- **NFT Integration**: Mint meeting access passes for winners
- **Fund Distribution**: Automatic payment splitting with platform fees
- **Meeting Access**: Burn NFT for meeting access verification
- **Security**: ReentrancyGuard, Pausable, Ownable patterns

### 🛒 Seaport NFT Marketplace Integration

Entangle integrates **OpenSea's Seaport protocol** for secure NFT trading of meeting passes:

- **Decentralized Trading**: Trade meeting NFTs using Seaport's battle-tested protocol
- **Creator Token Payments**: Buy and sell NFTs using creator-specific ERC20 tokens
- **Trading Windows**: Automatic enforcement of trading periods (between auction end and meeting start)
- **Listings & Offers**: Create listings or make offers on meeting NFTs
- **Secure Approvals**: Minimized token approvals for enhanced security
- **Para Wallet Integration**: Seamless transaction signing with Para wallet

**Key Features:**
- ✅ Create listings for meeting NFTs
- ✅ Purchase NFTs with creator tokens
- ✅ Make and accept offers
- ✅ Cancel listings and offers
- ✅ View trade history
- ✅ Real-time marketplace updates

**Documentation:**
- [Seaport Integration Guide](.kiro/specs/seaport-nft-marketplace-integration/SEAPORT_INTEGRATION_GUIDE.md)
- [Requirements](.kiro/specs/seaport-nft-marketplace-integration/requirements.md)
- [Design Document](.kiro/specs/seaport-nft-marketplace-integration/design.md)

### Key Functions
```solidity
// Create auction (backend only)
function createAuction(
    address _host,
    string memory _twitterId,
    uint256 _duration,
    uint256 _reservePrice,
    string memory _metadataIPFS,
    // ... more parameters
) external returns (uint256)

// Place bid with anti-sniping
function placeBid(uint256 _auctionId) external payable

// End auction and mint NFT
function endAuction(uint256 _auctionId) external

// Burn NFT for meeting access
function burnNFTForMeeting(uint256 _tokenId) external returns (uint256)
```

## 🌐 Frontend Features

### Core Pages
- **Homepage** (`/`) - Landing page with hero section
- **Marketplace** (`/market-place`) - Browse active auctions
- **Dashboard** (`/dashboard`) - User profile and activities
- **Auctions** (`/auctions`) - Detailed auction listings
- **Create Event** (`/create-event`) - Auction creation form
- **NFTs** (`/nfts`) - User's meeting NFTs

### Key Components
- **Authentication** - Para wallet integration with social login
- **Auction System** - Real-time bidding interface
- **NFT Management** - Meeting pass visualization
- **Wallet Integration** - Multi-chain support
- **Responsive Design** - Mobile-first approach

## 🔗 Supported Networks

### Primary Networks
- **Avalanche C-Chain** (Mainnet)
  - Chain ID: 43114
  - RPC: https://api.avax.network/ext/bc/C/rpc
  - Explorer: https://snowtrace.io

- **Avalanche Fuji** (Testnet)
  - Chain ID: 43113
  - RPC: https://api.avax-test.network/ext/bc/C/rpc
  - Explorer: https://testnet.snowtrace.io

### Additional Support
- **Ethereum Sepolia** (Testnet)
- **Ethereum Mainnet** (Future)

## 📚 Documentation

### Setup Guides
- [Complete Installation Guide](INSTALLATION.md)
- [Smart Contract Deployment](contracts/AVALANCHE_DEPLOYMENT_GUIDE.md)
- [Quick Start Guide](contracts/QUICK_START_AVALANCHE.md)
- [Frontend Setup Guide](frontend/docs/AUTH_REFACTORING.md)

### Development Guides
- [Smart Contract Development](contracts/SETUP_GUIDE.md)
- [Frontend Architecture](frontend/README.md)
- [API Integration](API_DOCUMENTATION.md)

## 🧪 Testing

### Smart Contracts
```bash
cd contracts

# Local tests
npm test

# Fuji testnet tests
npm run test:fuji

# Avalanche mainnet tests
npm run test:avalanche
```

### Frontend
```bash
cd frontend

# Run development server
npm run dev

# Build for production
npm run build

# Lint code
npm run lint
```

## 🚀 Deployment

### Smart Contracts

**Fuji Testnet (Recommended for testing):**
```bash
cd contracts
npm run deploy:fuji
```

**Avalanche Mainnet:**
```bash
cd contracts
npm run deploy:avalanche
```

### Frontend

**Development:**
```bash
cd frontend
npm run dev
```

**Production:**
```bash
cd frontend
npm run build
npm start
```

**Vercel Deployment:**
```bash
# Connected to Git repository
vercel --prod
```

## 💰 Platform Economics

### Fee Structure
- **Platform Fee**: 2.5% of winning bid
- **Host Receives**: 97.5% of winning bid
- **Bidders**: Full refund if not winning

### Gas Costs (Approximate)
- **Create Auction**: ~0.001 AVAX
- **Place Bid**: ~0.0005 AVAX
- **End Auction**: ~0.002 AVAX
- **Burn NFT**: ~0.0005 AVAX

## 🔐 Security Features

### Smart Contract Security
- **ReentrancyGuard**: Prevents reentrancy attacks
- **Pausable**: Emergency pause functionality
- **Ownable**: Administrative controls
- **Input Validation**: Comprehensive parameter checking
- **Safe Math**: Overflow protection
- **Access Control**: Role-based permissions

### Frontend Security
- **Environment Variables**: Secure configuration
- **Input Sanitization**: XSS prevention
- **Wallet Security**: Secure key management
- **HTTPS**: Encrypted communications

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Development Workflow
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

### Code Style
- **TypeScript**: Strict typing
- **ESLint**: Code linting
- **Prettier**: Code formatting
- **Conventional Commits**: Commit message format

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support & Community

### Get Help
- **Documentation**: Check our comprehensive guides
- **Issues**: Report bugs on GitHub
- **Discussions**: Join community discussions

### Links
- **Website**: [https://entangle.club](https://entangle.club)
- **Twitter**: [@EntangleTime](https://twitter.com/EntangleTime)
- **Discord**: [Join our community](https://discord.gg/entangle)
- **GitHub**: [Source code](https://github.com/your-username/entangle)

### Avalanche Resources
- **Faucet**: [https://faucet.avax.network/](https://faucet.avax.network/)
- **Explorer**: [https://snowtrace.io/](https://snowtrace.io/)
- **Documentation**: [https://docs.avax.network/](https://docs.avax.network/)

## 🎯 Roadmap

### Current Features ✅
- Smart contract deployment on Avalanche
- Web3 auction system with anti-sniping
- NFT-based meeting access
- Multi-chain wallet integration
- Responsive web interface

### Upcoming Features 🚧
- Mobile application
- Video meeting integration
- Advanced auction types
- Reputation system
- Multi-language support

### Future Vision 🔮
- Cross-chain deployment
- DAO governance
- AI-powered matching
- Enterprise solutions
- Global marketplace

---

**Made with ❤️ by the Entangle Team**

*Carpe Tempus - Seize Your Time* 🚀