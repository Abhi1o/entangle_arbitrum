import { 
  createWalletClient, 
  createPublicClient, 
  http, 
  custom,
  parseEther, 
  formatEther,
  encodeFunctionData,
  getContract,
  type Address,
  type Chain,
  type PublicClient,
  type WalletClient,
  type TransactionRequest,
  type TransactionReceipt
} from 'viem';
import { avalancheFuji, avalanche } from 'viem/chains';
import { ethers } from 'ethers';
import { ParaEthersSigner } from '@getpara/ethers-v6-integration';

// Para SDK v2 alpha interfaces
interface ParaClient {
  signTransaction: (params: any) => Promise<any>;
  getWalletsByType: (type: "EVM" | "SOLANA" | "COSMOS") => any[];
  isSessionActive: () => Promise<boolean>;
}

// Para Account interface
interface ParaAccount {
  isConnected: boolean;
  embedded: {
    wallets: Array<{
      id: string;
      address: string;
      type: string;
    }>;
  };
}

// Contract configuration
const CONTRACT_CONFIG = {
  FUJI: {
    chain: avalancheFuji,
    contractAddress: (process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS || '0xfD3e18e33f88d6e54B72f7a25F4d7765A6f501f4') as Address,
    rpcUrl: process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc',
    explorer: process.env.NEXT_PUBLIC_FUJI_EXPLORER_URL || 'https://testnet.snowtrace.io',
    nativeCurrency: {
      name: 'Avalanche',
      symbol: 'AVAX',
      decimals: 18
    }
  },
  MAINNET: {
    chain: avalanche,
    contractAddress: process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS as Address,
    rpcUrl: process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL,
    explorer: process.env.NEXT_PUBLIC_AVALANCHE_EXPLORER_URL,
    nativeCurrency: {
      name: 'Avalanche',
      symbol: 'AVAX',
      decimals: 18
    }
  }
} as const;

// Complete Contract ABI with all signable functions
const CONTRACT_ABI = [
  // Core Auction Functions
  {
    inputs: [
      { name: "host", type: "address" },
      { name: "twitterId", type: "string" },
      { name: "duration", type: "uint256" },
      { name: "reservePrice", type: "uint256" },
      { name: "metadataIPFS", type: "string" },
      { name: "meetingDuration", type: "uint256" },
      { name: "sellerName", type: "string" },
      { name: "eventName", type: "string" },
      { name: "eventDate", type: "uint256" },
      { name: "eventStartTime", type: "uint256" },
      { name: "eventEndTime", type: "uint256" },
      { name: "profilePicture", type: "string" }
    ],
    name: "createAuction",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ name: "_auctionId", type: "uint256" }],
    name: "placeBid",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [{ name: "_auctionId", type: "uint256" }],
    name: "endAuction",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ name: "_auctionId", type: "uint256" }],
    name: "withdrawBid",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  // NFT Functions
  {
    inputs: [{ name: "_tokenId", type: "uint256" }],
    name: "burnNFTForMeeting",
    outputs: [{ name: "auctionId", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      { name: "_auctionId", type: "uint256" },
      { name: "_meetingAccessHash", type: "string" }
    ],
    name: "scheduleMeeting",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  // Admin Functions
  {
    inputs: [],
    name: "pause",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [],
    name: "unpause",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  // View Functions
  {
    inputs: [{ name: "_auctionId", type: "uint256" }],
    name: "getAuction",
    outputs: [
      {
        components: [
          { name: "host", type: "address" },
          { name: "twitterId", type: "string" },
          { name: "duration", type: "uint256" },
          { name: "reservePrice", type: "uint256" },
          { name: "metadataIPFS", type: "string" },
          { name: "meetingDuration", type: "uint256" },
          { name: "sellerName", type: "string" },
          { name: "eventName", type: "string" },
          { name: "eventDate", type: "uint256" },
          { name: "eventStartTime", type: "uint256" },
          { name: "eventEndTime", type: "uint256" },
          { name: "profilePicture", type: "string" },
          { name: "highestBid", type: "uint256" },
          { name: "highestBidder", type: "address" },
          { name: "endTime", type: "uint256" },
          { name: "ended", type: "bool" },
          { name: "exists", type: "bool" }
        ],
        name: "",
        type: "tuple"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "_limit", type: "uint256" }],
    name: "getActiveAuctions",
    outputs: [{ name: "", type: "uint256[]" }],
    stateMutability: "view",
    type: "function"
  }
] as const;

// Error classes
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

// SIMPLIFIED Main service class (like working example)
export class MeetingAuctionService {
  private network: keyof typeof CONTRACT_CONFIG = 'FUJI';
  private publicClient: PublicClient | null = null;
  private walletClient: WalletClient | null = null;
  private contract: ReturnType<typeof getContract> | null = null;
  private accountData: any = null;
  private paraClient: any = null; // Para client from useClient()
  private signTransactionHook: any = null;
  private _isInitialized: boolean = false;
  
  constructor(network: keyof typeof CONTRACT_CONFIG = 'FUJI') {
    this.network = network;
  }
      
  // Initialize with account data and Para client
  async initialize(accountData: any, paraClient?: any, signTransactionHook?: any) {
    try {
      this.accountData = accountData;
      this.paraClient = paraClient; // Store Para client
      this.signTransactionHook = signTransactionHook;
      
      const config = CONTRACT_CONFIG[this.network];
      
      // Create public client
      this.publicClient = createPublicClient({
        chain: config.chain,
        transport: http(config.rpcUrl)
      });

      // Create wallet client if we have ethereum provider
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        this.walletClient = createWalletClient({
          chain: config.chain,
          transport: custom((window as any).ethereum)
        });
      }

      // Create contract instance
      this.contract = getContract({
        address: config.contractAddress,
        abi: CONTRACT_ABI,
        client: this.publicClient
      });

      this._isInitialized = true;
      console.log('✅ SIMPLIFIED Contract service initialized with Para client');
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize contract service:', error);
      throw error;
    }
  }

  // Check if wallet is connected
  isWalletConnected(): boolean {
    return !!(this.accountData?.isConnected && this.accountData?.embedded?.wallets?.length > 0);
  }

  // Get wallet address
  getWalletAddress(): Address | null {
    return this.accountData?.embedded?.wallets?.[0]?.address as Address || null;
  }

  // SIMPLIFIED Para wallet transaction signing (like working example)
  private async signAndSendTransaction(transaction: TransactionRequest): Promise<TransactionReceipt> {
    if (!this.isWalletConnected()) {
      throw new ParaWalletError('Wallet not connected');
    }

    const config = CONTRACT_CONFIG[this.network];

    console.log('🚀 Starting SIMPLIFIED transaction (like working example)...');

    try {
      // Create Para provider (same as working example)
      const provider = new ethers.JsonRpcProvider(config.rpcUrl);
      
      // Create ParaEthersSigner (same as working example)
      const paraSigner = new ParaEthersSigner(this.paraClient, provider);
      console.log('🔧 ParaEthersSigner created successfully');
      
      // Create ethers contract with ParaEthersSigner (SAME AS WORKING EXAMPLE)
      const contract = new ethers.Contract(
        config.contractAddress,
        CONTRACT_ABI,
        paraSigner
      );
      
      console.log('📤 Using SIMPLIFIED approach - direct contract call like working example');
      
      // Decode transaction to get function name and args
      if (transaction.data) {
        try {
          const iface = new ethers.Interface(CONTRACT_ABI);
          const decodedData = iface.parseTransaction({ data: transaction.data });
          if (!decodedData) {
            throw new Error('Failed to decode transaction data');
          }
          // TypeScript assertion that decodedData is not null after the check
          const decoded = decodedData;
          console.log('📤 Function:', decoded.name);
          console.log('📤 Args:', decoded.args);
          
          // Call the contract function directly (like working example)
          let tx;
          if (decoded.name === 'createAuction') {
            const args = decoded.args;
            console.log('📤 Calling contract.createAuction() directly...');
            tx = await contract.createAuction(
              args.host,
              args.twitterId,
              args.duration,
              args.reservePrice,
              args.metadataIPFS,
              args.meetingDuration,
              args.sellerName,
              args.eventName,
              args.eventDate,
              args.eventStartTime,
              args.eventEndTime,
              args.profilePicture
            );
          } else {
            throw new Error(`Unsupported function: ${decoded.name}`);
          }
          
          console.log('✅ Transaction sent via direct contract call:', tx.hash);
          
          // Wait for confirmation
          const receipt = await tx.wait();
          console.log('✅ Transaction confirmed:', receipt.transactionHash);
          
          // Convert to Viem format
          const viemReceipt: TransactionReceipt = {
            transactionHash: receipt.transactionHash as `0x${string}`,
            status: receipt.status === 1 ? 'success' : 'reverted',
            blockNumber: BigInt(receipt.blockNumber),
            blockHash: receipt.blockHash as `0x${string}`,
            contractAddress: receipt.contractAddress as `0x${string}` | null,
            cumulativeGasUsed: BigInt(receipt.cumulativeGasUsed.toString()),
            effectiveGasPrice: BigInt(receipt.effectiveGasPrice?.toString() || '0'),
            from: receipt.from as `0x${string}`,
            gasUsed: BigInt(receipt.gasUsed.toString()),
            logs: receipt.logs.map((log: any) => ({
              address: log.address as `0x${string}`,
              topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
              data: log.data as `0x${string}`,
              blockNumber: BigInt(log.blockNumber),
              transactionHash: log.transactionHash as `0x${string}`,
              transactionIndex: log.transactionIndex,
              blockHash: log.blockHash as `0x${string}`,
              logIndex: log.logIndex,
              removed: log.removed
            })),
            logsBloom: receipt.logsBloom as `0x${string}`,
            to: receipt.to as `0x${string}` | null,
            transactionIndex: receipt.transactionIndex,
            type: 'eip1559'
          };
          
          return viemReceipt;
          
        } catch (error) {
          console.error('❌ Could not decode transaction data:', error);
          throw error;
        }
      } else {
        throw new Error('No transaction data provided');
      }
      
    } catch (paraError: any) {
      console.warn('⚠️ Simplified ParaEthersV5Signer failed:', paraError);
      
      // Show user-friendly error message
      let userMessage = 'Para wallet transaction failed';
      if (paraError.message?.includes('timeout')) {
        userMessage = 'Transaction timed out. Please try again.';
      } else if (paraError.message?.includes('rejected')) {
        userMessage = 'Transaction was rejected. Please try again.';
      } else if (paraError.message?.includes('insufficient funds')) {
        userMessage = 'Insufficient funds for transaction.';
      } else if (paraError.message?.includes('gas')) {
        userMessage = 'Transaction failed due to gas estimation issues.';
      } else if (paraError.message) {
        userMessage = `Para wallet error: ${paraError.message}`;
      }
      
      console.error('❌ Para wallet error:', userMessage);
      throw new ParaWalletError(userMessage);
    }
  }

  // Create auction
  async createAuction(params: {
    host: Address;
    twitterId: string;
    duration: bigint;
    reservePrice: string;
    metadataIPFS: string;
    meetingDuration: bigint;
    sellerName: string;
    eventName: string;
    eventDate: number;
    eventStartTime: number;
    eventEndTime: number;
    profilePicture: string;
  }) {
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      console.log('🚀 Creating auction...');
      console.log('📋 AUCTION PARAMETERS (REAL DATA):');
      console.log('  - Host:', params.host);
      console.log('  - Twitter ID:', params.twitterId);
      console.log('  - Duration:', params.duration.toString(), 'blocks');
      console.log('  - Reserve Price:', params.reservePrice, 'AVAX');
      console.log('  - Metadata IPFS:', params.metadataIPFS);
      console.log('  - Meeting Duration:', params.meetingDuration.toString(), 'minutes');
      console.log('  - Seller Name:', params.sellerName);
      console.log('  - Event Name:', params.eventName);
      console.log('  - Event Date:', new Date(params.eventDate * 1000).toISOString());
      console.log('  - Event Start:', new Date(params.eventStartTime * 1000).toISOString());
      console.log('  - Event End:', new Date(params.eventEndTime * 1000).toISOString());
      console.log('  - Profile Picture:', params.profilePicture);

      const reservePriceWei = parseEther(params.reservePrice);

      // Encode function data
      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'createAuction',
        args: [
          params.host,
          params.twitterId,
          params.duration,
          reservePriceWei,
          params.metadataIPFS,
          params.meetingDuration,
          params.sellerName,
          params.eventName,
          BigInt(params.eventDate),
          BigInt(params.eventStartTime),
          BigInt(params.eventEndTime),
          params.profilePicture
        ]
      });

      // Send transaction
      const contractAddress = CONTRACT_CONFIG[this.network].contractAddress;
      console.log('🔍 Sending createAuction transaction to:', contractAddress);
      
      const receipt = await this.signAndSendTransaction({
        to: contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Auction created successfully!');
      return receipt;
      
    } catch (error) {
      console.error('❌ Failed to create auction:', error);
      throw error;
    }
  }

  // 🚀 FOCUSED PARA WALLET TEST - Test createAuction only
  async testAllContractFunctions(): Promise<{[key: string]: boolean}> {
    console.log('🎯 Starting SIMPLIFIED Para wallet test - createAuction only...');
    
    const results: {[key: string]: boolean} = {};
    
    // Skip simple transaction test for now, go straight to createAuction
    console.log('\n🎯 Testing createAuction directly...');
    try {
      const walletAddress = this.getWalletAddress()!;
      const contractAddress = CONTRACT_CONFIG[this.network].contractAddress;
      
      console.log('🔍 Contract address:', contractAddress);
      console.log('🔍 Wallet address:', walletAddress);
      console.log('🔍 Environment variables:');
      console.log('  - NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS:', process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS);
      console.log('  - NEXT_PUBLIC_FUJI_RPC_URL:', process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL);
      
      if (!contractAddress) {
        throw new Error('Contract address not configured');
      }
      
      // Create realistic, dynamic test data
      const now = Math.floor(Date.now() / 1000);
      const tomorrow = now + 86400; // 24 hours from now
      const eventStart = tomorrow + 3600; // 1 hour after tomorrow
      const eventEnd = eventStart + 3600; // 1 hour duration
      
      const testParams = {
        host: walletAddress,
        twitterId: `test_twitter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        duration: BigInt(1000), // 1000 blocks (~3.3 hours on Avalanche)
        reservePrice: '0.01', // 0.01 AVAX reserve price
        metadataIPFS: `QmTestHash${Date.now()}${Math.random().toString(36).substr(2, 5)}`,
        meetingDuration: BigInt(60), // 60 minutes
        sellerName: `Test Seller ${Date.now()}`,
        eventName: `Test Event ${new Date().toISOString().split('T')[0]}`,
        eventDate: tomorrow,
        eventStartTime: eventStart,
        eventEndTime: eventEnd,
        profilePicture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Date.now()}`
      };
      
      console.log('🎯 DYNAMIC TEST PARAMETERS:');
      console.log('  - Twitter ID:', testParams.twitterId);
      console.log('  - Seller Name:', testParams.sellerName);
      console.log('  - Event Name:', testParams.eventName);
      console.log('  - Event Date:', new Date(testParams.eventDate * 1000).toISOString());
      console.log('  - Event Start:', new Date(testParams.eventStartTime * 1000).toISOString());
      console.log('  - Event End:', new Date(testParams.eventEndTime * 1000).toISOString());
      console.log('  - Profile Picture:', testParams.profilePicture);
      console.log('  - Reserve Price:', testParams.reservePrice, 'AVAX');
      console.log('  - Meeting Duration:', testParams.meetingDuration.toString(), 'minutes');
      
      await this.createAuction(testParams);
      results['createAuction'] = true;
      console.log('✅ createAuction test successful!');
    } catch (error) {
      console.error('❌ createAuction failed:', error);
      results['createAuction'] = false;
    }
    
    // Summary
    const totalTests = Object.keys(results).length;
    const passedTests = Object.values(results).filter(result => result).length;
    
    console.log(`\n🎯 Test Summary: ${passedTests}/${totalTests} functions passed`);
    console.log('📊 Results:', results);
    
    return results;
  }

  // Validate auction creation (placeholder)
  async validateAuctionCreation(twitterId: string): Promise<{
    canCreate: boolean;
    currentCount: number;
    maxLimit: number;
    remaining: number;
  }> {
    // Placeholder implementation - can be extended based on contract requirements
    return {
      canCreate: true,
      currentCount: 0,
      maxLimit: 3,
      remaining: 3
    };
  }
}



// Use this file for testing the contract service with the simplified approach
// import { 
//     createWalletClient, 
//     createPublicClient, 
//     http, 
//     custom,
//     parseEther, 
//     formatEther,
//     encodeFunctionData,
//     getContract,
//     type Address,
//     type Chain,
//     type PublicClient,
//     type WalletClient,
//     type TransactionRequest,
//     type TransactionReceipt
//   } from 'viem';
//   import { avalancheFuji, avalanche } from 'viem/chains';
//   import { ethers } from 'ethers';
//   import { ParaEthersSigner } from '@getpara/ethers-v6-integration';
  
//   // Para SDK v2 alpha interfaces
//   interface ParaClient {
//     signTransaction: (params: any) => Promise<any>;
//     getWalletsByType: (type: "EVM" | "SOLANA" | "COSMOS") => any[];
//     isSessionActive: () => Promise<boolean>;
//   }
  
//   // Para Account interface
//   interface ParaAccount {
//     isConnected: boolean;
//     embedded: {
//       wallets: Array<{
//         id: string;
//         address: string;
//         type: string;
//       }>;
//     };
//   }
  
//   // Contract configuration
//   const CONTRACT_CONFIG = {
//     FUJI: {
//       chain: avalancheFuji,
//       contractAddress: (process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS || '0xfD3e18e33f88d6e54B72f7a25F4d7765A6f501f4') as Address,
//       rpcUrl: process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc',
//       explorer: process.env.NEXT_PUBLIC_FUJI_EXPLORER_URL || 'https://testnet.snowtrace.io',
//       nativeCurrency: {
//         name: 'Avalanche',
//         symbol: 'AVAX',
//         decimals: 18
//       }
//     },
//     MAINNET: {
//       chain: avalanche,
//       contractAddress: process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS as Address,
//       rpcUrl: process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL,
//       explorer: process.env.NEXT_PUBLIC_AVALANCHE_EXPLORER_URL,
//       nativeCurrency: {
//         name: 'Avalanche',
//         symbol: 'AVAX',
//         decimals: 18
//       }
//     }
//   } as const;
  
//   // Complete Contract ABI with all signable functions
//   const CONTRACT_ABI = [
//     // Core Auction Functions
//     {
//       inputs: [
//         { name: "host", type: "address" },
//         { name: "twitterId", type: "string" },
//         { name: "duration", type: "uint256" },
//         { name: "reservePrice", type: "uint256" },
//         { name: "metadataIPFS", type: "string" },
//         { name: "meetingDuration", type: "uint256" },
//         { name: "sellerName", type: "string" },
//         { name: "eventName", type: "string" },
//         { name: "eventDate", type: "uint256" },
//         { name: "eventStartTime", type: "uint256" },
//         { name: "eventEndTime", type: "uint256" },
//         { name: "profilePicture", type: "string" }
//       ],
//       name: "createAuction",
//       outputs: [{ name: "", type: "uint256" }],
//       stateMutability: "nonpayable",
//       type: "function"
//     },
//     {
//       inputs: [{ name: "_auctionId", type: "uint256" }],
//       name: "placeBid",
//       outputs: [],
//       stateMutability: "payable",
//       type: "function"
//     },
//     {
//       inputs: [{ name: "_auctionId", type: "uint256" }],
//       name: "endAuction",
//       outputs: [],
//       stateMutability: "nonpayable",
//       type: "function"
//     },
//     {
//       inputs: [{ name: "_auctionId", type: "uint256" }],
//       name: "withdrawBid",
//       outputs: [],
//       stateMutability: "nonpayable",
//       type: "function"
//     },
//     // NFT Functions
//     {
//       inputs: [{ name: "_tokenId", type: "uint256" }],
//       name: "burnNFTForMeeting",
//       outputs: [{ name: "auctionId", type: "uint256" }],
//       stateMutability: "nonpayable",
//       type: "function"
//     },
//     {
//       inputs: [
//         { name: "_auctionId", type: "uint256" },
//         { name: "_meetingAccessHash", type: "string" }
//       ],
//       name: "scheduleMeeting",
//       outputs: [],
//       stateMutability: "nonpayable",
//       type: "function"
//     },
//     // Admin Functions
//     {
//       inputs: [],
//       name: "pause",
//       outputs: [],
//       stateMutability: "nonpayable",
//       type: "function"
//     },
//     {
//       inputs: [],
//       name: "unpause",
//       outputs: [],
//       stateMutability: "nonpayable",
//       type: "function"
//     },
//     // View Functions
//     {
//       inputs: [{ name: "_auctionId", type: "uint256" }],
//       name: "getAuction",
//       outputs: [
//         {
//           components: [
//             { name: "host", type: "address" },
//             { name: "twitterId", type: "string" },
//             { name: "duration", type: "uint256" },
//             { name: "reservePrice", type: "uint256" },
//             { name: "metadataIPFS", type: "string" },
//             { name: "meetingDuration", type: "uint256" },
//             { name: "sellerName", type: "string" },
//             { name: "eventName", type: "string" },
//             { name: "eventDate", type: "uint256" },
//             { name: "eventStartTime", type: "uint256" },
//             { name: "eventEndTime", type: "uint256" },
//             { name: "profilePicture", type: "string" },
//             { name: "highestBid", type: "uint256" },
//             { name: "highestBidder", type: "address" },
//             { name: "endTime", type: "uint256" },
//             { name: "ended", type: "bool" },
//             { name: "exists", type: "bool" }
//           ],
//           name: "",
//           type: "tuple"
//         }
//       ],
//       stateMutability: "view",
//       type: "function"
//     },
//     {
//       inputs: [{ name: "_limit", type: "uint256" }],
//       name: "getActiveAuctions",
//       outputs: [{ name: "", type: "uint256[]" }],
//       stateMutability: "view",
//       type: "function"
//     }
//   ] as const;
  
//   // Error classes
//   export class ViemAuctionError extends Error {
//     constructor(message: string, public code?: string, public details?: any) {
//       super(message);
//       this.name = 'ViemAuctionError';
//     }
//   }
  
//   export class ParaWalletError extends ViemAuctionError {
//     constructor(message: string, details?: any) {
//       super(message, 'PARA_WALLET_ERROR', details);
//       this.name = 'ParaWalletError';
//     }
//   }
  
//   export class TransactionError extends ViemAuctionError {
//     constructor(message: string, public transactionHash?: string, details?: any) {
//       super(message, 'TRANSACTION_ERROR', details);
//       this.name = 'TransactionError';
//     }
//   }
  
//   // SIMPLIFIED Main service class (like working example)
//   export class MeetingAuctionService {
//     private network: keyof typeof CONTRACT_CONFIG = 'FUJI';
//     private publicClient: PublicClient | null = null;
//     private walletClient: WalletClient | null = null;
//     private contract: ReturnType<typeof getContract> | null = null;
//     private accountData: any = null;
//     private paraClient: any = null; // Para client from useClient()
//     private signTransactionHook: any = null;
//     private _isInitialized: boolean = false;
    
//     constructor(network: keyof typeof CONTRACT_CONFIG = 'FUJI') {
//       this.network = network;
//     }
        
//     // Initialize with account data and Para client
//     async initialize(accountData: any, paraClient?: any, signTransactionHook?: any) {
//       try {
//         this.accountData = accountData;
//         this.paraClient = paraClient; // Store Para client
//         this.signTransactionHook = signTransactionHook;
        
//         const config = CONTRACT_CONFIG[this.network];
        
//         // Create public client
//         this.publicClient = createPublicClient({
//           chain: config.chain,
//           transport: http(config.rpcUrl)
//         });
  
//         // Create wallet client if we have ethereum provider
//         if (typeof window !== 'undefined' && (window as any).ethereum) {
//           this.walletClient = createWalletClient({
//             chain: config.chain,
//             transport: custom((window as any).ethereum)
//           });
//         }
  
//         // Create contract instance
//         this.contract = getContract({
//           address: config.contractAddress,
//           abi: CONTRACT_ABI,
//           client: this.publicClient
//         });
  
//         this._isInitialized = true;
//         console.log('✅ SIMPLIFIED Contract service initialized with Para client');
        
//         return true;
//       } catch (error) {
//         console.error('❌ Failed to initialize contract service:', error);
//         throw error;
//       }
//     }
  
//     // Check if wallet is connected
//     isWalletConnected(): boolean {
//       return !!(this.accountData?.isConnected && this.accountData?.embedded?.wallets?.length > 0);
//     }
  
//     // Get wallet address
//     getWalletAddress(): Address | null {
//       return this.accountData?.embedded?.wallets?.[0]?.address as Address || null;
//     }
  
//     // SIMPLIFIED Para wallet transaction signing (like working example)
//     private async signAndSendTransaction(transaction: TransactionRequest): Promise<TransactionReceipt> {
//       if (!this.isWalletConnected()) {
//         throw new ParaWalletError('Wallet not connected');
//       }
  
//       const config = CONTRACT_CONFIG[this.network];
  
//       console.log('🚀 Starting SIMPLIFIED transaction (like working example)...');
  
//       try {
//         // Create Para provider (same as working example)
//         const ethersProvider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
        
//         // Create ParaEthersV5Signer (same as working example)
//         const ethersSigner = new ParaEthersV5Signer(this.paraClient, ethersProvider);
//         console.log('🔧 ParaEthersV5Signer created successfully');
        
//         // Create ethers contract with ParaEthersV5Signer (SAME AS WORKING EXAMPLE)
//         const ethersContract = new ethers.Contract(
//           config.contractAddress,
//           CONTRACT_ABI,
//           ethersSigner
//         );
        
//         console.log('📤 Using SIMPLIFIED approach - direct contract call like working example');
        
//         // Decode transaction to get function name and args
//         if (transaction.data) {
//           try {
//             const iface = new ethers.Interface(CONTRACT_ABI);
//             const decodedData = iface.parseTransaction({ data: transaction.data });
//             console.log('📤 Function:', decodedData.name);
//             console.log('📤 Args:', decodedData.args);
            
//             // Call the contract function directly (like working example)
//             let tx;
//             if (decodedData.name === 'createAuction') {
//               const args = decodedData.args;
//               console.log('📤 Calling ethersContract.createAuction() directly...');
//               tx = await ethersContract.createAuction(
//                 args.host,
//                 args.twitterId,
//                 args.duration,
//                 args.reservePrice,
//                 args.metadataIPFS,
//                 args.meetingDuration,
//                 args.sellerName,
//                 args.eventName,
//                 args.eventDate,
//                 args.eventStartTime,
//                 args.eventEndTime,
//                 args.profilePicture
//               );
//             } else {
//               throw new Error(`Unsupported function: ${decodedData.name}`);
//             }
            
//             console.log('✅ Transaction sent via direct contract call:', tx.hash);
  
//               // Wait for confirmation
//             const receipt = await tx.wait();
//             console.log('✅ Transaction confirmed:', receipt.transactionHash);
            
//             // Convert to Viem format
//             const viemReceipt: TransactionReceipt = {
//               transactionHash: receipt.transactionHash as `0x${string}`,
//               status: receipt.status === 1 ? 'success' : 'reverted',
//               blockNumber: BigInt(receipt.blockNumber),
//               blockHash: receipt.blockHash as `0x${string}`,
//               contractAddress: receipt.contractAddress as `0x${string}` | null,
//               cumulativeGasUsed: BigInt(receipt.cumulativeGasUsed.toString()),
//               effectiveGasPrice: BigInt(receipt.effectiveGasPrice?.toString() || '0'),
//               from: receipt.from as `0x${string}`,
//               gasUsed: BigInt(receipt.gasUsed.toString()),
//               logs: receipt.logs.map((log: any) => ({
//                 address: log.address as `0x${string}`,
//                 topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
//                 data: log.data as `0x${string}`,
//                 blockNumber: BigInt(log.blockNumber),
//                 transactionHash: log.transactionHash as `0x${string}`,
//                 transactionIndex: log.transactionIndex,
//                 blockHash: log.blockHash as `0x${string}`,
//                 logIndex: log.logIndex,
//                 removed: log.removed
//               })),
//               logsBloom: receipt.logsBloom as `0x${string}`,
//               to: receipt.to as `0x${string}` | null,
//               transactionIndex: receipt.transactionIndex,
//               type: 'eip1559'
//             };
            
//             return viemReceipt;
            
//       } catch (error) {
//             console.error('❌ Could not decode transaction data:', error);
//           throw error;
//         }
//         } else {
//           throw new Error('No transaction data provided');
//         }
        
//       } catch (paraError: any) {
//         console.warn('⚠️ Simplified ParaEthersV5Signer failed:', paraError);
        
//         // Show user-friendly error message
//         let userMessage = 'Para wallet transaction failed';
//         if (paraError.message?.includes('timeout')) {
//           userMessage = 'Transaction timed out. Please try again.';
//         } else if (paraError.message?.includes('rejected')) {
//           userMessage = 'Transaction was rejected. Please try again.';
//         } else if (paraError.message?.includes('insufficient funds')) {
//           userMessage = 'Insufficient funds for transaction.';
//         } else if (paraError.message?.includes('gas')) {
//           userMessage = 'Transaction failed due to gas estimation issues.';
//         } else if (paraError.message) {
//           userMessage = `Para wallet error: ${paraError.message}`;
//         }
        
//         console.error('❌ Para wallet error:', userMessage);
//         throw new ParaWalletError(userMessage);
//       }
//     }
  
//     // Create auction
//     async createAuction(params: {
//       host: Address;
//       twitterId: string;
//       duration: bigint;
//       reservePrice: string;
//       metadataIPFS: string;
//       meetingDuration: bigint;
//       sellerName: string;
//       eventName: string;
//       eventDate: number;
//       eventStartTime: number;
//       eventEndTime: number;
//       profilePicture: string;
//     }) {
//       if (!this.contract) {
//         throw new ViemAuctionError('Contract not initialized');
//       }
  
//       try {
//         console.log('🚀 Creating auction...');
//         console.log('📋 AUCTION PARAMETERS (REAL DATA):');
//         console.log('  - Host:', params.host);
//         console.log('  - Twitter ID:', params.twitterId);
//         console.log('  - Duration:', params.duration.toString(), 'blocks');
//         console.log('  - Reserve Price:', params.reservePrice, 'AVAX');
//         console.log('  - Metadata IPFS:', params.metadataIPFS);
//         console.log('  - Meeting Duration:', params.meetingDuration.toString(), 'minutes');
//         console.log('  - Seller Name:', params.sellerName);
//         console.log('  - Event Name:', params.eventName);
//         console.log('  - Event Date:', new Date(params.eventDate * 1000).toISOString());
//         console.log('  - Event Start:', new Date(params.eventStartTime * 1000).toISOString());
//         console.log('  - Event End:', new Date(params.eventEndTime * 1000).toISOString());
//         console.log('  - Profile Picture:', params.profilePicture);
  
//         const reservePriceWei = parseEther(params.reservePrice);
  
//         // Encode function data
//         const data = encodeFunctionData({
//           abi: CONTRACT_ABI,
//           functionName: 'createAuction',
//           args: [
//             params.host,
//             params.twitterId,
//             params.duration,
//             reservePriceWei,
//             params.metadataIPFS,
//             params.meetingDuration,
//             params.sellerName,
//             params.eventName,
//             BigInt(params.eventDate),
//             BigInt(params.eventStartTime),
//             BigInt(params.eventEndTime),
//             params.profilePicture
//           ]
//         });
  
//         // Send transaction
//         const contractAddress = CONTRACT_CONFIG[this.network].contractAddress;
//         console.log('🔍 Sending createAuction transaction to:', contractAddress);
        
//         const receipt = await this.signAndSendTransaction({
//           to: contractAddress,
//           data,
//           value: BigInt(0)
//         });
  
//         console.log('✅ Auction created successfully!');
//         return receipt;
        
//       } catch (error) {
//         console.error('❌ Failed to create auction:', error);
//         throw error;
//       }
//     }
  
//     // 🚀 FOCUSED PARA WALLET TEST - Test createAuction only
//     async testAllContractFunctions(): Promise<{[key: string]: boolean}> {
//       console.log('🎯 Starting SIMPLIFIED Para wallet test - createAuction only...');
      
//       const results: {[key: string]: boolean} = {};
      
//       // Skip simple transaction test for now, go straight to createAuction
//       console.log('\n🎯 Testing createAuction directly...');
//       try {
//         const walletAddress = this.getWalletAddress()!;
//         const contractAddress = CONTRACT_CONFIG[this.network].contractAddress;
        
//         console.log('🔍 Contract address:', contractAddress);
//         console.log('🔍 Wallet address:', walletAddress);
//         console.log('🔍 Environment variables:');
//         console.log('  - NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS:', process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS);
//         console.log('  - NEXT_PUBLIC_FUJI_RPC_URL:', process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL);
        
//         if (!contractAddress) {
//           throw new Error('Contract address not configured');
//         }
        
//         // Create realistic, dynamic test data
//         const now = Math.floor(Date.now() / 1000);
//         const tomorrow = now + 86400; // 24 hours from now
//         const eventStart = tomorrow + 3600; // 1 hour after tomorrow
//         const eventEnd = eventStart + 3600; // 1 hour duration
        
//         const testParams = {
//           host: walletAddress,
//           twitterId: `test_twitter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
//           duration: BigInt(1000), // 1000 blocks (~3.3 hours on Avalanche)
//           reservePrice: '0.01', // 0.01 AVAX reserve price
//           metadataIPFS: `QmTestHash${Date.now()}${Math.random().toString(36).substr(2, 5)}`,
//           meetingDuration: BigInt(60), // 60 minutes
//           sellerName: `Test Seller ${Date.now()}`,
//           eventName: `Test Event ${new Date().toISOString().split('T')[0]}`,
//           eventDate: tomorrow,
//           eventStartTime: eventStart,
//           eventEndTime: eventEnd,
//           profilePicture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Date.now()}`
//         };
        
//         console.log('🎯 DYNAMIC TEST PARAMETERS:');
//         console.log('  - Twitter ID:', testParams.twitterId);
//         console.log('  - Seller Name:', testParams.sellerName);
//         console.log('  - Event Name:', testParams.eventName);
//         console.log('  - Event Date:', new Date(testParams.eventDate * 1000).toISOString());
//         console.log('  - Event Start:', new Date(testParams.eventStartTime * 1000).toISOString());
//         console.log('  - Event End:', new Date(testParams.eventEndTime * 1000).toISOString());
//         console.log('  - Profile Picture:', testParams.profilePicture);
//         console.log('  - Reserve Price:', testParams.reservePrice, 'AVAX');
//         console.log('  - Meeting Duration:', testParams.meetingDuration.toString(), 'minutes');
        
//         await this.createAuction(testParams);
//         results['createAuction'] = true;
//         console.log('✅ createAuction test successful!');
//       } catch (error) {
//         console.error('❌ createAuction failed:', error);
//         results['createAuction'] = false;
//       }
      
//       // Summary
//       const totalTests = Object.keys(results).length;
//       const passedTests = Object.values(results).filter(result => result).length;
      
//       console.log(`\n🎯 Test Summary: ${passedTests}/${totalTests} functions passed`);
//       console.log('📊 Results:', results);
      
//       return results;
//     }
  
//     // Validate auction creation (placeholder)
//     async validateAuctionCreation(twitterId: string): Promise<{
//       canCreate: boolean;
//       currentCount: number;
//       maxLimit: number;
//       remaining: number;
//     }> {
//       // Placeholder implementation - can be extended based on contract requirements
//           return {
//         canCreate: true,
//         currentCount: 0,
//         maxLimit: 3,
//         remaining: 3
//       };
//     }
//   }



