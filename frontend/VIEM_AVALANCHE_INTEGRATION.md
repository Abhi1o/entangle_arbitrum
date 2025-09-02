# 🚀 Viem + Avalanche + Para Wallet Integration

## 📋 Overview

This implementation provides a complete solution for auction transactions using:
- **Viem 2.36.0** - Latest Ethereum library for TypeScript
- **Avalanche Fuji Testnet** - Fast, low-cost blockchain
- **Para Wallet** - Social wallet with Twitter integration
- **React Hooks** - Modern React patterns

## 🏗️ Architecture

### Core Components

1. **`ViemAuctionService`** - Main service class for blockchain interactions
2. **`useViemAuction`** - React hook for easy integration
3. **`ViemAuctionDemo`** - Interactive demo component
4. **Enhanced Error Handling** - Comprehensive error types and handling

### File Structure

```
frontend/
├── lib/
│   └── viem-auction-service.ts    # Core service with viem integration
├── hooks/
│   └── useViemAuction.ts          # React hook for auction operations
├── components/
│   └── auction/
│       └── ViemAuctionDemo.tsx    # Interactive demo component
└── VIEM_AVALANCHE_INTEGRATION.md  # This documentation
```

## 🔧 Key Features

### ✅ Latest Viem Integration
- **Type-safe** contract interactions
- **Modern async/await** patterns
- **Proper error handling** with custom error types
- **Gas estimation** and transaction management

### ✅ Avalanche Fuji Testnet
- **Fast transactions** (2-3 second finality)
- **Low gas costs** (~25 gwei)
- **EVM compatible** - works with existing Ethereum tools
- **Testnet faucet** available for free AVAX

### ✅ Para Wallet Integration
- **Social login** with Twitter
- **Embedded wallet** - no external wallet needed
- **Transaction signing** with latest SDK
- **Multiple fallback methods** for maximum compatibility

### ✅ Enhanced Error Handling
- **Custom error types** for different scenarios
- **User-friendly error messages**
- **Comprehensive logging** for debugging
- **Graceful fallbacks** when methods fail

## 🚀 Quick Start

### 1. Install Dependencies

The required packages are already installed:
```json
{
  "viem": "2.36.0",
  "wagmi": "2.16.8",
  "@getpara/react-sdk": "^2.0.0-alpha.51"
}
```

### 2. Basic Usage

```tsx
import { useViemAuction } from '@/hooks/useViemAuction';

function MyComponent() {
  const {
    isInitialized,
    isLoading,
    createAuction,
    placeBid,
    walletAddress
  } = useViemAuction('FUJI');

  const handleCreateAuction = async () => {
    const result = await createAuction({
      host: walletAddress!,
      twitterId: '@username',
      duration: 1000,
      reservePrice: '0.1',
      metadataIPFS: 'QmExample...',
      meetingDuration: 30
    });

    if (result.success) {
      console.log('Auction created:', result.transactionHash);
    }
  };

  return (
    <button onClick={handleCreateAuction} disabled={!isInitialized}>
      Create Auction
    </button>
  );
}
```

### 3. Advanced Usage

```tsx
import { ViemAuctionService } from '@/lib/viem-auction-service';

// Direct service usage
const service = new ViemAuctionService('FUJI');
await service.initialize(accountData, signTransactionHook);

// Create auction
const result = await service.createAuction({
  host: '0x...',
  twitterId: '@username',
  duration: BigInt(1000),
  reservePrice: '0.1',
  metadataIPFS: 'QmExample...',
  meetingDuration: BigInt(30)
});
```

## 🔄 Transaction Flow

### 1. Create Auction
```mermaid
graph TD
    A[User clicks Create Auction] --> B[Validate parameters]
    B --> C[Encode function data with viem]
    C --> D[Sign transaction with Para wallet]
    D --> E[Send to Avalanche network]
    E --> F[Wait for confirmation]
    F --> G[Return transaction receipt]
```

### 2. Place Bid
```mermaid
graph TD
    A[User enters bid amount] --> B[Validate bid amount]
    B --> C[Encode placeBid function]
    C --> D[Sign transaction with Para wallet]
    D --> E[Send AVAX + transaction]
    E --> F[Wait for confirmation]
    F --> G[Update auction state]
```

## 🛠️ Implementation Details

### Contract Configuration

```typescript
export const AVALANCHE_CONFIG = {
  FUJI: {
    chain: avalancheFuji,
    contractAddress: '0xceBD87246e91C7D70C82D5aE5C196a0028543933',
    rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
    explorer: 'https://testnet.snowtrace.io'
  }
};
```

### Transaction Signing Methods

The service tries multiple methods in order:

1. **Para useSignTransaction Hook** (Latest SDK method)
2. **Viem Wallet Client** (Direct viem integration)
3. **Direct Para Methods** (Fallback to window.para)

### Error Handling

```typescript
export class ViemAuctionError extends Error {
  constructor(message: string, public code?: string, public details?: any) {
    super(message);
    this.name = 'ViemAuctionError';
  }
}

export class ParaWalletError extends ViemAuctionError {
  constructor(message: string, details?: any) {
    super(message, 'PARA_WALLET_ERROR', details);
    this.name = 'ParaWalletError';
  }
}

export class TransactionError extends ViemAuctionError {
  constructor(message: string, public transactionHash?: string, details?: any) {
    super(message, 'TRANSACTION_ERROR', details);
    this.name = 'TransactionError';
  }
}
```

## 📊 Available Methods

### Transaction Methods (Require Wallet)
- `createAuction(params)` - Create new auction
- `placeBid(auctionId, amount)` - Place bid on auction
- `endAuction(auctionId)` - End auction
- `withdrawBid(auctionId)` - Withdraw bid

### Read Methods (No Wallet Required)
- `getAuction(auctionId)` - Get auction details
- `getActiveAuctions(limit)` - Get list of active auctions
- `getAuctionCounter()` - Get total auction count

### Utility Methods
- `isWalletConnected()` - Check wallet connection
- `getWalletAddress()` - Get current wallet address
- `getNetworkConfig()` - Get network configuration

## 🔍 Debugging

### Console Logs

The service provides comprehensive logging:

```typescript
console.log('✅ ViemAuctionService initialized successfully');
console.log(`🌐 Network: ${this.network}`);
console.log(`📋 Contract: ${config.contractAddress}`);
console.log(`👤 Wallet: ${walletAddress}`);

console.log('🚀 Using Para useSignTransaction hook...');
console.log('✅ Transaction signed with Para wallet');
console.log('🎉 Transaction confirmed:', receipt.transactionHash);
```

### Error Handling

```typescript
try {
  const result = await createAuction(params);
} catch (err) {
  if (err instanceof ParaWalletError) {
    console.error('Para wallet error:', err.message);
  } else if (err instanceof TransactionError) {
    console.error('Transaction failed:', err.transactionHash);
  } else if (err instanceof ViemAuctionError) {
    console.error('Auction error:', err.code);
  }
}
```

## 🧪 Testing

### Demo Component

Use the `ViemAuctionDemo` component for testing:

```tsx
import { ViemAuctionDemo } from '@/components/auction/ViemAuctionDemo';

function TestPage() {
  return <ViemAuctionDemo />;
}
```

### Manual Testing

1. **Connect Para Wallet** - Login with Twitter
2. **Create Auction** - Fill form and submit
3. **Place Bid** - Enter bid amount and submit
4. **End Auction** - End active auction
5. **Withdraw Bid** - Withdraw from ended auction

## 🔧 Configuration

### Network Selection

```typescript
// Use Fuji testnet
const { createAuction } = useViemAuction('FUJI');

// Use mainnet (when available)
const { createAuction } = useViemAuction('AVALANCHE');
```

### Gas Settings

```typescript
// Default gas settings
const tx = {
  gasPrice: parseEther('0.000000025'), // 25 gwei
  gasLimit: BigInt(200000)
};
```

## 🚨 Common Issues

### 1. Para Wallet Not Connected
**Error:** "Para wallet not connected"
**Solution:** Ensure user is logged in with Twitter

### 2. Insufficient Funds
**Error:** "Transaction failed: insufficient funds"
**Solution:** Get testnet AVAX from faucet

### 3. Contract Not Deployed
**Error:** "Contract not found"
**Solution:** Verify contract address is correct

### 4. Network Mismatch
**Error:** "Wrong network"
**Solution:** Ensure Para wallet is connected to Avalanche Fuji

## 📈 Performance

### Transaction Speed
- **Avalanche Fuji:** 2-3 seconds finality
- **Gas costs:** ~$0.01-0.05 per transaction
- **Throughput:** 4,500+ TPS

### Optimization Tips
1. **Batch transactions** when possible
2. **Use proper gas estimation**
3. **Implement retry logic** for failed transactions
4. **Cache contract data** to reduce RPC calls

## 🔮 Future Enhancements

### Planned Features
1. **Mainnet deployment** support
2. **Batch operations** for multiple auctions
3. **Event streaming** for real-time updates
4. **Advanced gas optimization**
5. **Multi-chain support**

### Integration Opportunities
1. **IPFS integration** for metadata storage
2. **NFT marketplace** integration
3. **DeFi protocols** integration
4. **Cross-chain bridges** support

## 📚 Resources

### Documentation
- [Viem Documentation](https://viem.sh/)
- [Avalanche Documentation](https://docs.avax.network/)
- [Para Wallet Documentation](https://docs.getpara.com/)

### Tools
- [Avalanche Fuji Faucet](https://faucet.avax.network/)
- [Snowtrace Explorer](https://testnet.snowtrace.io/)
- [Avalanche Wallet](https://wallet.avax.network/)

### Community
- [Avalanche Discord](https://chat.avalabs.org/)
- [Para Discord](https://discord.gg/para)
- [Viem GitHub](https://github.com/wagmi-dev/viem)

## 🎯 Conclusion

This implementation provides a production-ready solution for auction transactions using the latest technologies:

- ✅ **Modern** - Uses latest viem and React patterns
- ✅ **Fast** - Avalanche network for quick transactions
- ✅ **User-friendly** - Para wallet with social login
- ✅ **Reliable** - Comprehensive error handling
- ✅ **Scalable** - Modular architecture for easy extension

The solution is ready for production use and can be easily extended for additional features and integrations.
