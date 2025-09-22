# Professional Contract Service

A modular, reusable, and professional contract service for Para wallet integration with proper error handling, dependency injection, and clean architecture patterns.

## 🏗️ Architecture

The service is built with a modular architecture that separates concerns:

```
lib/contract/
├── index.ts                    # Main exports
├── config.ts                   # Network configuration
├── types.ts                    # TypeScript interfaces
├── errors.ts                   # Error handling
├── abi.ts                      # Contract ABI
├── transaction-service.ts      # Transaction handling
├── meeting-auction-service.ts  # Main service
├── hooks.ts                    # React hooks
├── utils.ts                    # Utility functions
├── examples.tsx                # Usage examples
└── README.md                   # This file
```

## 🚀 Quick Start

### Basic Usage

```typescript
import { useAuctionOperations } from '@/lib/contract';

function MyComponent() {
  const { createAuction, isLoading, error, isReady } = useAuctionOperations();

  const handleCreateAuction = async () => {
    if (!isReady) return;
    
    const params = {
      host: '0x...',
      twitterId: 'user123',
      duration: BigInt(1000),
      reservePrice: '0.01',
      // ... other parameters
    };
    
    try {
      const receipt = await createAuction(params);
      console.log('Auction created:', receipt.transactionHash);
    } catch (err) {
      console.error('Failed to create auction:', err);
    }
  };

  return (
    <button onClick={handleCreateAuction} disabled={!isReady || isLoading}>
      {isLoading ? 'Creating...' : 'Create Auction'}
    </button>
  );
}
```

### Advanced Usage

```typescript
import { 
  MeetingAuctionService, 
  useContractService,
  generateTestAuctionParams 
} from '@/lib/contract';

function AdvancedComponent() {
  const { service, isInitialized, error } = useContractService();
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (service && isInitialized) {
      setStatus(service.getStatus());
    }
  }, [service, isInitialized]);

  const handleTest = async () => {
    if (!service) return;
    
    const results = await service.testAllContractFunctions();
    console.log('Test results:', results);
  };

  return (
    <div>
      <p>Service Status: {status?.isInitialized ? 'Ready' : 'Not Ready'}</p>
      <button onClick={handleTest}>Run Tests</button>
    </div>
  );
}
```

## 🎯 Features

### ✅ Professional Architecture
- **Modular Design**: Separated concerns with dedicated modules
- **Dependency Injection**: Clean service initialization
- **Type Safety**: Full TypeScript support
- **Error Handling**: Comprehensive error management

### ✅ Reusable Components
- **React Hooks**: Ready-to-use hooks for components
- **Service Classes**: Injectable service classes
- **Utility Functions**: Common operations as utilities
- **Configuration**: Centralized network configuration

### ✅ Error Management
- **Custom Error Types**: Specific error classes for different scenarios
- **User-Friendly Messages**: Automatic error message formatting
- **Error Logging**: Built-in error tracking and debugging
- **Graceful Degradation**: Proper fallback handling

### ✅ Testing Support
- **Test Utilities**: Built-in testing functions
- **Mock Data Generation**: Dynamic test parameter generation
- **Status Monitoring**: Service health monitoring
- **Debug Logging**: Comprehensive logging for debugging

## 🔧 Configuration

### Environment Variables

```env
NEXT_PUBLIC_BETA_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_FUJI_TESTNET_RPC_URL=https://...
NEXT_PUBLIC_FUJI_EXPLORER_URL=https://...
NEXT_PUBLIC_NETWORK=FUJI
```

### Network Configuration

```typescript
import { getNetworkConfig, getCurrentNetwork } from '@/lib/contract';

const network = getCurrentNetwork(); // 'FUJI' or 'MAINNET'
const config = getNetworkConfig(network);
console.log('Contract Address:', config.contractAddress);
```

## 🎨 Available Hooks

### `useAuctionOperations()`
Main hook for auction operations:
- `createAuction(params)` - Create a new auction
- `validateAuction(twitterId)` - Validate auction creation
- `testContract()` - Run contract tests
- `isLoading` - Loading state
- `lastTransaction` - Last transaction receipt
- `error` - Error state
- `isReady` - Service ready state

### `useServiceStatus()`
Monitor service status:
- Returns current service status object
- Includes initialization, connection, and network info

### `useWalletStatus()`
Monitor wallet connection:
- `isConnected` - Wallet connection state
- `walletAddress` - Current wallet address

### `useContractService()`
Low-level service access:
- `service` - Service instance
- `isInitialized` - Initialization state
- `error` - Initialization error
- `initializeService()` - Manual initialization

## 🛠️ Utility Functions

### Test Data Generation
```typescript
import { generateTestAuctionParams } from '@/lib/contract';

const params = generateTestAuctionParams('0x...');
// Generates realistic test data for auction creation
```

### Validation
```typescript
import { validateAuctionParams } from '@/lib/contract';

const validation = validateAuctionParams(params);
if (!validation.isValid) {
  console.log('Validation errors:', validation.errors);
}
```

### Error Handling
```typescript
import { formatErrorMessage } from '@/lib/contract';

try {
  await createAuction(params);
} catch (error) {
  const userMessage = formatErrorMessage(error);
  // Display user-friendly error message
}
```

## 🔍 Error Types

The service provides specific error types for different scenarios:

- `ParaWalletError` - Para wallet specific errors
- `TransactionError` - Transaction related errors
- `NetworkError` - Network connection errors
- `ValidationError` - Parameter validation errors
- `ConfigurationError` - Configuration errors

## 📊 Monitoring and Debugging

### Service Status
```typescript
const status = service.getStatus();
console.log('Service Status:', {
  isInitialized: status.isInitialized,
  isWalletConnected: status.isWalletConnected,
  network: status.network,
  contractAddress: status.contractAddress,
  walletAddress: status.walletAddress
});
```

### Error Logging
```typescript
import { ErrorLogger } from '@/lib/contract';

const logger = ErrorLogger.getInstance();
const recentErrors = logger.getRecentErrors(10);
console.log('Recent errors:', recentErrors);
```

## 🧪 Testing

### Running Tests
```typescript
const results = await service.testAllContractFunctions();
console.log('Test Results:', results);
// Output: { createAuction: true, placeBid: false, ... }
```

### Test Data
```typescript
import { generateTestAuctionParams } from '@/lib/contract';

const testParams = generateTestAuctionParams(walletAddress);
await service.createAuction(testParams);
```

## 🔄 Migration from Old Service

### Before (Old Service)
```typescript
import { MeetingAuctionService } from '@/lib/contract';

const service = new MeetingAuctionService();
await service.initialize(accountData, paraClient, signTransactionHook);
```

### After (New Service)
```typescript
import { useAuctionOperations } from '@/lib/contract';

function MyComponent() {
  const { createAuction, isLoading, error, isReady } = useAuctionOperations();
  // Service is automatically initialized
}
```

## 📝 Best Practices

1. **Use Hooks**: Prefer hooks over direct service instantiation
2. **Error Handling**: Always handle errors gracefully
3. **Loading States**: Show loading states during operations
4. **Validation**: Validate parameters before sending transactions
5. **Testing**: Use built-in testing utilities for development
6. **Monitoring**: Monitor service status for debugging

## 🚨 Troubleshooting

### Common Issues

1. **Service Not Initialized**
   - Check if Para wallet is connected
   - Verify environment variables
   - Check network configuration

2. **Transaction Failures**
   - Check wallet balance
   - Verify network connection
   - Check gas estimation

3. **Type Errors**
   - Ensure proper TypeScript configuration
   - Import types from the service
   - Check parameter types

### Debug Mode
```typescript
// Enable debug logging
console.log('Service Status:', service.getStatus());
console.log('Recent Errors:', ErrorLogger.getInstance().getRecentErrors());
```

## 📚 Examples

See `examples.tsx` for complete usage examples including:
- Basic auction creation
- Service status monitoring
- Contract testing
- Complete dashboard implementation

## 🤝 Contributing

When adding new features:
1. Follow the modular architecture
2. Add proper TypeScript types
3. Include error handling
4. Add utility functions
5. Update documentation
6. Add examples








