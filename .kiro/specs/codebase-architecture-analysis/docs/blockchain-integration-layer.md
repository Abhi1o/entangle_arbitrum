# Blockchain Integration Layer Documentation

## Overview

The blockchain integration layer provides a comprehensive interface between the Carpe Tempus frontend application and the Avalanche blockchain smart contracts. This layer is built on **Viem** (primary) and **Ethers.js v6** (for Para wallet integration), implementing a singleton pattern with dependency injection for optimal performance and maintainability.

## Architecture

### Core Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Application Layer                         │
│  (React Components, Pages, UI)                              │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│                    Hook Layer                                │
│  - useViemAuction                                           │
│  - useMeetingAuction                                        │
│  - useAuth                                                  │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│              Service Layer (Singleton)                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │     MeetingAuctionService (Main Service)             │  │
│  │  - Contract interaction orchestration                │  │
│  │  - State management                                  │  │
│  │  - Read/Write operations                             │  │
│  └──────────────────┬───────────────────────────────────┘  │
│                     │                                        │
│  ┌──────────────────▼───────────────────────────────────┐  │
│  │     TransactionService                               │  │
│  │  - Para wallet integration                           │  │
│  │  - Transaction signing                               │  │
│  │  - Receipt conversion                                │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│              Blockchain Clients                              │
│  ┌──────────────────┐  ┌──────────────────────────────┐    │
│  │  Viem Public     │  │  Viem Wallet Client          │    │
│  │  Client          │  │  (via Para SDK)              │    │
│  │  - Read ops      │  │  - Write ops                 │    │
│  └──────────────────┘  └──────────────────────────────┘    │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│              Avalanche Blockchain                            │
│  - Fuji Testnet (Development)                               │
│  - Mainnet (Production)                                     │
│  - Smart Contract: MeetingAuction                           │
└─────────────────────────────────────────────────────────────┘
```

## MeetingAuctionService

### Purpose
Central service for all blockchain interactions, implementing a singleton pattern to prevent multiple initializations and ensure consistent state across the application.

### Key Features

1. **Singleton Pattern**: Ensures only one instance exists
2. **Dependency Injection**: Accepts Para client and account data
3. **Dual Client Architecture**: 
   - Public client for read operations
   - Wallet client for write operations
4. **Network Agnostic**: Supports Fuji testnet and Avalanche mainnet
5. **Comprehensive Error Handling**: Custom error types with context

### Initialization Flow

```typescript
// Singleton instance retrieval
const service = MeetingAuctionService.getInstance('FUJI');

// Initialize with Para wallet
await service.initialize({
  accountData: paraAccount,
  paraClient: paraClientInstance,
  signTransactionHook: customSignHook // optional
});
```

#### Initialization Steps

1. **Network Configuration Loading**
   - Loads chain config (RPC URL, contract address, explorer)
   - Validates environment variables
   - Sets up network-specific parameters

2. **Public Client Creation**
   ```typescript
   this.publicClient = createPublicClient({
     chain: config.chain,
     transport: http(config.rpcUrl)
   });
   ```
   - Used for all read operations
   - No wallet connection required
   - Optimized for batch queries

3. **Wallet Client Creation** (if ethereum provider available)
   ```typescript
   this.walletClient = createWalletClient({
     chain: config.chain,
     transport: custom((window as any).ethereum)
   });
   ```
   - Used for transaction preparation
   - Requires browser ethereum provider

4. **Contract Instance Creation**
   ```typescript
   this.contract = getContract({
     address: config.contractAddress,
     abi: MEETING_AUCTION_ABI,
     client: this.publicClient
   });
   ```
   - Typed contract interface
   - Automatic function encoding/decoding

5. **Transaction Service Initialization**
   ```typescript
   this.transactionService = new TransactionService(
     paraClient,
     accountData,
     network
   );
   ```
   - Handles Para wallet signing
   - Manages transaction lifecycle

6. **Contract Accessibility Test**
   - Calls `auctionCounter()` to verify contract connection
   - 5-second timeout to prevent hanging
   - Non-blocking (continues on failure)

### Read Operations

All read operations use the public client for optimal performance and no wallet requirement.

#### Pattern
```typescript
async getAuction(auctionId: bigint): Promise<AuctionData> {
  const auction = await this.publicClient!.readContract({
    address: this.contract!.address,
    abi: MEETING_AUCTION_ABI,
    functionName: 'getAuction',
    args: [auctionId]
  });
  return auction;
}
```

#### Key Read Functions

| Function | Purpose | Returns |
|----------|---------|---------|
| `getAuction(id)` | Get auction details | Full auction data structure |
| `getActiveAuctions(offset, limit)` | Get active auction IDs | Array of auction IDs |
| `getAuctionCounter()` | Get total auction count | BigInt counter |
| `getUserDashboard(address)` | Get user's bid/won auctions | Dashboard data |
| `getHostDashboard(address)` | Get creator's auctions | Categorized auctions |
| `getUserBidStatus(auctionId, address)` | Get user's bid status | Bid status details |
| `getNFTsOwnedByUser(address)` | Get user's NFTs | Token IDs and auction IDs |
| `getPendingReturn(auctionId, user)` | Get refund amount | BigInt amount in wei |
| `canAccessMeeting(auctionId, user)` | Check meeting access | Boolean |
| `ownerOf(tokenId)` | Get NFT owner | Address |

### Write Operations

All write operations follow a consistent pattern using the TransactionService.

#### Pattern
```typescript
async createAuction(params: CreateAuctionParams): Promise<TransactionReceipt> {
  // 1. Validate service state
  if (!this.contract || !this.transactionService) {
    throw ErrorFactory.create('CONFIGURATION', 'Service not initialized');
  }

  // 2. Prepare transaction data
  const data = encodeFunctionData({
    abi: MEETING_AUCTION_ABI,
    functionName: 'createAuction',
    args: [/* function arguments */]
  });

  // 3. Send transaction via TransactionService
  const receipt = await this.transactionService.signAndSendTransaction({
    to: config.contractAddress,
    data,
    value: BigInt(0) // or bid amount for placeBid
  });

  return receipt;
}
```

#### Key Write Functions

| Function | Purpose | Value Sent |
|----------|---------|------------|
| `createAuction(params)` | Create new auction | 0 AVAX |
| `placeBid(auctionId, amount)` | Place bid on auction | Bid amount in AVAX |
| `endAuction(auctionId)` | End auction (host only) | 0 AVAX |
| `cancelAuction(auctionId)` | Cancel auction (host only) | 0 AVAX |
| `withdrawBid(auctionId)` | Withdraw outbid amount | 0 AVAX |
| `withdrawAllPendingReturns()` | Withdraw all refunds | 0 AVAX |
| `burnNFTForMeeting(tokenId)` | Burn NFT for access | 0 AVAX |
| `scheduleMeeting(auctionId, hash)` | Schedule meeting | 0 AVAX |

## TransactionService

### Purpose
Handles all transaction signing and submission using Para wallet integration with Ethers.js v6.

### Architecture

```typescript
class TransactionService {
  private paraClient: ParaClient | null;
  private accountData: ParaAccount | null;
  private network: SupportedNetwork;
  
  constructor(paraClient, accountData, network) {
    this.paraClient = paraClient;
    this.accountData = accountData;
    this.network = network;
  }
}
```

### Transaction Signing Flow

```mermaid
sequenceDiagram
    participant Service as MeetingAuctionService
    participant TxService as TransactionService
    participant Para as ParaEthersSigner
    participant Provider as JsonRpcProvider
    participant Blockchain as Avalanche
    
    Service->>TxService: signAndSendTransaction(txRequest)
    TxService->>TxService: Validate wallet connection
    TxService->>Provider: Create JsonRpcProvider
    TxService->>Para: Create ParaEthersSigner(client, provider, walletId)
    TxService->>Para: sendTransaction(txData)
    Para->>Para: Sign with Para wallet
    Para->>Blockchain: Broadcast transaction
    Blockchain-->>Para: Transaction hash
    Para->>Para: Wait for confirmation
    Blockchain-->>Para: Transaction receipt
    Para-->>TxService: Ethers receipt
    TxService->>TxService: Convert to Viem format
    TxService-->>Service: Viem TransactionReceipt
```

### Key Methods

#### signAndSendTransaction
```typescript
async signAndSendTransaction(
  transaction: TransactionRequest
): Promise<TransactionReceipt>
```

**Process:**
1. Validate Para client and account data
2. Create Ethers JsonRpcProvider with network RPC URL
3. Extract wallet ID from account data
4. Create ParaEthersSigner with wallet ID
5. Send transaction using Para signer
6. Wait for transaction confirmation
7. Convert Ethers receipt to Viem format
8. Return standardized receipt

**Error Handling:**
- `ParaWalletError`: Wallet not connected or unavailable
- `TransactionError`: Transaction failed or rejected
- User-friendly error messages via ErrorFactory

#### Receipt Conversion
```typescript
private convertEthersReceiptToViem(
  ethersReceipt: any
): TransactionReceipt
```

Converts Ethers.js receipt format to Viem format for consistency:
- Transaction hash
- Status (success/reverted)
- Block number and hash
- Gas used and effective gas price
- Logs with proper typing
- From/to addresses

## Transaction Preparation and Signing

### Function Data Encoding

All contract function calls use Viem's `encodeFunctionData` for type-safe encoding:

```typescript
const data = encodeFunctionData({
  abi: MEETING_AUCTION_ABI,
  functionName: 'createAuction',
  args: [
    params.host,                    // address
    params.twitterId,               // string
    params.duration,                // uint256
    parseEther(params.reservePrice),// uint256 (wei)
    params.metadataIPFS,            // string
    params.meetingDuration,         // uint256
    params.sellerName,              // string
    params.eventName,               // string
    BigInt(params.eventDate),       // uint256
    BigInt(params.eventStartTime),  // uint256
    BigInt(params.eventEndTime),    // uint256
    params.profilePicture           // string
  ]
});
```

**Benefits:**
- Type checking at compile time
- Automatic ABI validation
- Proper parameter encoding
- Function selector generation

### Transaction Request Structure

```typescript
interface TransactionRequest {
  to?: Address;           // Contract address
  data?: `0x${string}`;   // Encoded function data
  value?: bigint;         // AVAX amount in wei
  gasLimit?: bigint;      // Optional gas limit
  gasPrice?: bigint;      // Optional gas price
}
```

### Para Wallet Integration

The system uses **ParaEthersSigner** from `@getpara/ethers-v6-integration`:

```typescript
const ethersSigner = new ParaEthersSigner(
  paraClient,      // Para SDK client
  ethersProvider,  // Ethers JsonRpcProvider
  walletId         // Specific wallet ID from account
);
```

**Key Features:**
- Seamless integration with Para embedded wallets
- Automatic transaction signing via Para SDK
- Support for multiple wallet types (EVM, Solana, Cosmos)
- Secure key management (keys never leave Para SDK)

## Contract Interaction Patterns

### Pattern 1: Simple Read Operation

```typescript
// No wallet required, uses public client
async getAuctionCounter(): Promise<bigint> {
  const counter = await this.publicClient!.readContract({
    address: this.contract!.address,
    abi: MEETING_AUCTION_ABI,
    functionName: 'auctionCounter'
  });
  return BigInt(counter);
}
```

**Characteristics:**
- Fast execution (no signing)
- No gas costs
- Can be called without authentication
- Cached by RPC provider

### Pattern 2: Simple Write Operation

```typescript
// Requires wallet, uses transaction service
async endAuction(auctionId: bigint): Promise<TransactionReceipt> {
  const data = encodeFunctionData({
    abi: MEETING_AUCTION_ABI,
    functionName: 'endAuction',
    args: [auctionId]
  });

  return await this.transactionService!.signAndSendTransaction({
    to: config.contractAddress,
    data,
    value: BigInt(0)
  });
}
```

**Characteristics:**
- Requires wallet connection
- Incurs gas costs
- User must sign transaction
- Returns transaction receipt

### Pattern 3: Payable Write Operation

```typescript
// Sends AVAX with transaction
async placeBid(auctionId: bigint, bidAmount: string): Promise<TransactionReceipt> {
  const bidAmountWei = parseEther(bidAmount);
  
  const data = encodeFunctionData({
    abi: MEETING_AUCTION_ABI,
    functionName: 'placeBid',
    args: [auctionId]
  });

  return await this.transactionService!.signAndSendTransaction({
    to: config.contractAddress,
    data,
    value: bidAmountWei  // AVAX sent with transaction
  });
}
```

**Characteristics:**
- Transfers AVAX to contract
- Requires sufficient balance
- Value must be in wei (use parseEther)
- Gas costs + value amount deducted

### Pattern 4: Batch Read Operation

```typescript
// Efficiently fetch multiple auctions
async getAllAuctionsSafe(): Promise<any[]> {
  const auctionCounter = await this.getAuctionCounter();
  const auctions = [];
  
  for (let i = 1; i <= Number(auctionCounter); i++) {
    try {
      const auction = await this.getAuction(BigInt(i));
      auctions.push({ id: BigInt(i), ...auction });
    } catch (error) {
      console.warn(`Failed to get auction ${i}:`, error);
    }
  }
  
  return auctions;
}
```

**Characteristics:**
- Multiple sequential reads
- Error handling per item
- Non-blocking failures
- Returns partial results on errors

### Pattern 5: Complex Dashboard Query

```typescript
// Combines multiple contract calls
async getHostDashboardCategorized(hostAddress: Address): Promise<HostDashboardData> {
  // 1. Get auction IDs by category
  const dashboard = await this.getHostDashboard(hostAddress);
  
  // 2. Fetch detailed data for each category
  const upcomingEvents = await Promise.all(
    dashboard.upcomingEventIds.map(id => this.getAuction(id))
  );
  
  const eventsInAuction = await Promise.all(
    dashboard.liveAuctionIds.map(id => this.getAuction(id))
  );
  
  const pastEvents = await Promise.all(
    dashboard.pastEventIds.map(id => this.getAuction(id))
  );
  
  return { upcomingEvents, eventsInAuction, pastEvents };
}
```

**Characteristics:**
- Multiple contract calls
- Parallel execution with Promise.all
- Data aggregation and transformation
- Categorized results

## Gas Estimation and Optimization

### Automatic Gas Estimation

Viem and Ethers.js automatically estimate gas for transactions:

```typescript
// Gas is estimated automatically
const receipt = await this.transactionService.signAndSendTransaction({
  to: contractAddress,
  data: encodedData,
  value: bidAmount
  // gasLimit and gasPrice are optional
});
```

### Gas Optimization Strategies

#### 1. Batch Operations

```typescript
// Instead of multiple withdrawBid calls
await service.withdrawAllPendingReturns();

// Instead of multiple endAuction calls
await service.checkAndEndExpiredAuctions([id1, id2, id3]);
```

**Benefits:**
- Single transaction instead of multiple
- Reduced total gas cost
- Fewer user signatures required

#### 2. Read-Only Mode

```typescript
// Initialize without wallet for read operations
await service.initializeReadOnly();

// All read operations work without gas costs
const auctions = await service.getActiveAuctions();
const auction = await service.getAuction(auctionId);
```

**Benefits:**
- No wallet connection required
- Zero gas costs
- Faster initialization
- Suitable for public data display

#### 3. Efficient Data Structures

The smart contract uses optimized data structures:

```solidity
// Mapping for O(1) lookups
mapping(uint256 => Auction) public auctions;
mapping(address => uint256[]) public userBidAuctions;
mapping(string => uint256) public twitterIdAuctionCount;

// Arrays for iteration
uint256[] public activeAuctionIds;
```

**Benefits:**
- Fast lookups (constant time)
- Minimal storage costs
- Efficient iteration when needed

#### 4. Event-Based Updates

```typescript
// Listen for events instead of polling
const filter = {
  address: contractAddress,
  topics: [EVENT_SIGNATURES.BID_PLACED]
};

publicClient.watchContractEvent({
  address: contractAddress,
  abi: MEETING_AUCTION_ABI,
  eventName: 'BidPlaced',
  onLogs: (logs) => {
    // Update UI with new bids
  }
});
```

**Benefits:**
- Real-time updates
- No polling overhead
- Reduced RPC calls
- Better user experience

### Gas Cost Tracking

```typescript
// Receipt includes gas information
const receipt = await service.createAuction(params);

console.log('Gas used:', receipt.gasUsed.toString());
console.log('Effective gas price:', receipt.effectiveGasPrice.toString());

// Calculate total cost
const gasCost = receipt.gasUsed * receipt.effectiveGasPrice;
const gasCostInAVAX = formatEther(gasCost);
console.log('Total gas cost:', gasCostInAVAX, 'AVAX');
```

### Network-Specific Optimizations

#### Avalanche C-Chain Characteristics

- **Block time**: ~2 seconds
- **Gas price**: Dynamic (EIP-1559)
- **Finality**: Fast (typically 1-2 blocks)

#### Optimization for Avalanche

```typescript
// Use appropriate block confirmations
const CONFIRMATIONS = 2; // Fast finality on Avalanche

// Monitor transaction status
const receipt = await tx.wait(CONFIRMATIONS);
```

## Error Handling

### Custom Error Types

```typescript
// Base error class
abstract class ContractError extends Error {
  code: string;
  context: ErrorContext;
  timestamp: Date;
  cause?: Error;
}

// Specific error types
class ParaWalletError extends ContractError
class TransactionError extends ContractError
class NetworkError extends ContractError
class ValidationError extends ContractError
class ConfigurationError extends ContractError
```

### Error Factory

```typescript
// Create appropriate error type
throw ErrorFactory.create(
  'TRANSACTION',
  'Failed to place bid',
  { operation: 'placeBid', auctionId: '123' },
  originalError,
  transactionHash
);
```

### User-Friendly Messages

```typescript
ErrorFactory.getUserFriendlyMessage(error);

// Examples:
// "Transaction timed out. Please try again."
// "Insufficient funds for transaction."
// "Transaction was rejected. Please try again."
// "Network connection error. Please check your internet connection."
```

### Error Handling Pattern

```typescript
async createAuction(params: CreateAuctionParams): Promise<TransactionReceipt> {
  try {
    // Validate
    if (!this.contract || !this.transactionService) {
      throw ErrorFactory.create('CONFIGURATION', 'Service not initialized');
    }

    // Execute
    const receipt = await this.transactionService.signAndSendTransaction({...});
    
    return receipt;
  } catch (error) {
    // Log for debugging
    console.error('❌ Failed to create auction:', error);
    
    // Re-throw with context
    if (error instanceof ContractError) {
      throw error;
    }
    
    throw ErrorFactory.create(
      'TRANSACTION',
      ErrorFactory.getUserFriendlyMessage(error as Error),
      { operation: 'createAuction' },
      error as Error
    );
  }
}
```

## Network Configuration

### Supported Networks

```typescript
type SupportedNetwork = 'FUJI' | 'MAINNET' | 'AVALANCHE';

const CONTRACT_CONFIG: Record<SupportedNetwork, NetworkConfig> = {
  FUJI: {
    chain: avalancheFuji,
    contractAddress: '0x9171Cf8E1d3c7EBf7bf8866CcD2c8C58512A3Be8',
    rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
    explorer: 'https://testnet.snowtrace.io',
    nativeCurrency: { name: 'Avalanche', symbol: 'AVAX', decimals: 18 }
  },
  // ... other networks
};
```

### Environment Variables

```bash
# Required
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x9171Cf8E1d3c7EBf7bf8866CcD2c8C58512A3Be8
NEXT_PUBLIC_FUJI_TESTNET_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Optional
NEXT_PUBLIC_FUJI_EXPLORER_URL=https://testnet.snowtrace.io
NEXT_PUBLIC_NETWORK=FUJI
```

### Network Switching

```typescript
// Get current network
const currentNetwork = getCurrentNetwork(); // 'FUJI'

// Create service for specific network
const service = MeetingAuctionService.getInstance('MAINNET');

// Get network config
const config = getNetworkConfig('FUJI');
```

## Performance Considerations

### 1. Singleton Pattern
- Single instance across application
- Prevents multiple initializations
- Shared state and caching

### 2. Client Reuse
- Public client reused for all reads
- Wallet client reused for all writes
- Connection pooling by RPC provider

### 3. Lazy Initialization
- Service created on first use
- Clients created only when needed
- Transaction service created on wallet connection

### 4. Error Recovery
- Non-blocking contract tests
- Graceful degradation on failures
- Retry logic for network errors

### 5. Caching Strategy
- RPC provider caches responses
- Application-level caching for dashboard data
- Event-based cache invalidation

## Testing and Validation

### Service Status Check

```typescript
const status = service.getStatus();
// {
//   isInitialized: true,
//   isWalletConnected: true,
//   network: 'FUJI',
//   contractAddress: '0x...',
//   walletAddress: '0x...'
// }
```

### Contract Accessibility Test

```typescript
// Automatically run during initialization
const auctionCounter = await publicClient.readContract({
  address: contractAddress,
  abi: MEETING_AUCTION_ABI,
  functionName: 'auctionCounter'
});
```

### Comprehensive Function Test

```typescript
const results = await service.testAllContractFunctions();
// {
//   createAuction: true,
//   placeBid: true,
//   endAuction: true,
//   // ... other functions
// }
```

## Best Practices

### 1. Always Check Initialization

```typescript
if (!service.isInitialized()) {
  throw new Error('Service not initialized');
}
```

### 2. Handle BigInt Properly

```typescript
// Convert to BigInt for contract calls
const auctionId = BigInt(123);

// Convert to string for display
const displayId = auctionId.toString();

// Use parseEther for AVAX amounts
const amount = parseEther('1.5'); // 1.5 AVAX in wei
```

### 3. Validate User Input

```typescript
// Validate before sending transaction
if (parseFloat(bidAmount) <= 0) {
  throw new Error('Bid amount must be greater than 0');
}

// Check auction exists
const auction = await service.getAuction(auctionId);
if (!auction.exists) {
  throw new Error('Auction does not exist');
}
```

### 4. Provide User Feedback

```typescript
try {
  toast.loading('Creating auction...');
  const receipt = await service.createAuction(params);
  toast.success('Auction created successfully!');
} catch (error) {
  toast.error(ErrorFactory.getUserFriendlyMessage(error));
}
```

### 5. Clean Up Resources

```typescript
// Reset singleton for testing
MeetingAuctionService.resetInstance();

// Clear error logs
ErrorLogger.getInstance().clear();
```

## Summary

The blockchain integration layer provides a robust, type-safe, and performant interface to the Avalanche blockchain. Key strengths include:

- **Singleton pattern** for consistent state management
- **Dual client architecture** (Viem + Ethers.js) for optimal compatibility
- **Comprehensive error handling** with user-friendly messages
- **Gas optimization** through batching and efficient patterns
- **Type safety** with TypeScript and Viem
- **Para wallet integration** for seamless user experience
- **Network agnostic** design supporting multiple chains
- **Extensive read/write operations** covering all contract functions

This architecture enables the frontend to interact with blockchain smart contracts efficiently while providing excellent developer experience and user experience.
