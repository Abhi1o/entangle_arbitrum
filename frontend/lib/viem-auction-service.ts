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
import { useSignTransaction } from '@getpara/react-sdk';

// Enhanced contract configuration for Avalanche networks
export const AVALANCHE_CONFIG = {
  FUJI: {
    chain: avalancheFuji,
    contractAddress: '0xceBD87246e91C7D70C82D5aE5C196a0028543933' as Address,
    rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
    explorer: 'https://testnet.snowtrace.io',
    nativeCurrency: {
      name: 'Avalanche Fuji',
      symbol: 'AVAX',
      decimals: 18
    }
  },
  AVALANCHE: {
    chain: avalanche,
    contractAddress: '' as Address, // Will be set after mainnet deployment
    rpcUrl: 'https://api.avax.network/ext/bc/C/rpc',
    explorer: 'https://snowtrace.io',
    nativeCurrency: {
      name: 'Avalanche',
      symbol: 'AVAX',
      decimals: 18
    }
  }
} as const;

// Enhanced contract ABI with proper typing
export const AUCTION_CONTRACT_ABI = [
  // Events
  {
    type: 'event',
    name: 'AuctionCreated',
    inputs: [
      { type: 'uint256', name: 'auctionId', indexed: true },
      { type: 'address', name: 'host', indexed: true },
      { type: 'string', name: 'twitterId' },
      { type: 'uint256', name: 'reservePrice' },
      { type: 'uint256', name: 'endBlock' },
      { type: 'string', name: 'metadataIPFS' }
    ]
  },
  {
    type: 'event',
    name: 'BidPlaced',
    inputs: [
      { type: 'uint256', name: 'auctionId', indexed: true },
      { type: 'address', name: 'bidder', indexed: true },
      { type: 'uint256', name: 'amount' },
      { type: 'uint256', name: 'newEndBlock' }
    ]
  },
  {
    type: 'event',
    name: 'AuctionEnded',
    inputs: [
      { type: 'uint256', name: 'auctionId', indexed: true },
      { type: 'address', name: 'winner', indexed: true },
      { type: 'address', name: 'host', indexed: true },
      { type: 'uint256', name: 'winningBid' }
    ]
  },
  
  // View functions
  {
    type: 'function',
    name: 'getAuction',
    inputs: [{ type: 'uint256', name: '_auctionId' }],
    outputs: [
      { type: 'uint256', name: 'id' },
      { type: 'address', name: 'host' },
      { type: 'uint256', name: 'startBlock' },
      { type: 'uint256', name: 'endBlock' },
      { type: 'uint256', name: 'reservePrice' },
      { type: 'uint256', name: 'highestBid' },
      { type: 'address', name: 'highestBidder' },
      { type: 'string', name: 'meetingMetadataIPFS' },
      { type: 'string', name: 'hostTwitterId' },
      { type: 'bool', name: 'ended' },
      { type: 'bool', name: 'meetingScheduled' },
      { type: 'uint256', name: 'duration' },
      { type: 'uint256', name: 'nftTokenId' }
    ],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getActiveAuctions',
    inputs: [{ type: 'uint256', name: '_limit' }],
    outputs: [{ type: 'uint256[]' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'auctionCounter',
    inputs: [],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view'
  },
  
  // State-changing functions
  {
    type: 'function',
    name: 'createAuction',
    inputs: [
      { type: 'address', name: '_host' },
      { type: 'string', name: '_twitterId' },
      { type: 'uint256', name: '_duration' },
      { type: 'uint256', name: '_reservePrice' },
      { type: 'string', name: '_metadataIPFS' },
      { type: 'uint256', name: '_meetingDuration' }
    ],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'placeBid',
    inputs: [{ type: 'uint256', name: '_auctionId' }],
    outputs: [],
    stateMutability: 'payable'
  },
  {
    type: 'function',
    name: 'endAuction',
    inputs: [{ type: 'uint256', name: '_auctionId' }],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'withdrawBid',
    inputs: [{ type: 'uint256', name: '_auctionId' }],
    outputs: [],
    stateMutability: 'nonpayable'
  }
] as const;

// Enhanced error types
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

// Enhanced auction service using latest viem
export class ViemAuctionService {
  private network: keyof typeof AVALANCHE_CONFIG = 'FUJI';
  private publicClient: PublicClient | null = null;
  private walletClient: WalletClient | null = null;
  private contract: ReturnType<typeof getContract> | null = null;
  private accountData: any = null;
  private signTransactionHook: any = null;

  constructor(network: keyof typeof AVALANCHE_CONFIG = 'FUJI') {
    this.network = network;
  }

  // Initialize with Para wallet and viem
  async initialize(accountData: any, signTransactionHook?: any) {
    try {
      this.accountData = accountData;
      this.signTransactionHook = signTransactionHook;

      const config = AVALANCHE_CONFIG[this.network];

      // Create public client for read operations
      this.publicClient = createPublicClient({
        chain: config.chain,
        transport: http(config.rpcUrl)
      });

      // Create contract instance
      this.contract = getContract({
        address: config.contractAddress,
        abi: AUCTION_CONTRACT_ABI,
        client: this.publicClient
      });

      // Create wallet client for Para wallet integration
      if (this.accountData?.embedded?.wallets?.[0]?.address) {
        this.walletClient = createWalletClient({
          account: this.accountData.embedded.wallets[0].address as Address,
          chain: config.chain,
          transport: custom({
            async request({ method, params }) {
              // Use Para wallet's request method if available
              if (typeof window !== 'undefined' && (window as any).para?.request) {
                return await (window as any).para.request({ method, params });
              }
              throw new Error('Para wallet not available');
            }
          })
        });
      }

      console.log('✅ ViemAuctionService initialized successfully');
      console.log(`🌐 Network: ${this.network}`);
      console.log(`📋 Contract: ${config.contractAddress}`);
      console.log(`👤 Wallet: ${this.accountData?.embedded?.wallets?.[0]?.address || 'Not connected'}`);

      return true;
    } catch (error) {
      console.error('❌ Failed to initialize ViemAuctionService:', error);
      throw new ParaWalletError('Failed to initialize auction service', error);
    }
  }

  // Get current wallet address
  getWalletAddress(): Address | null {
    return this.accountData?.embedded?.wallets?.[0]?.address as Address || null;
  }

  // Check if wallet is connected
  isWalletConnected(): boolean {
    return !!this.accountData?.isConnected && !!this.getWalletAddress();
  }

  // Enhanced transaction signing with Para wallet
  private async signAndSendTransaction(transaction: TransactionRequest): Promise<TransactionReceipt> {
    if (!this.isWalletConnected()) {
      throw new ParaWalletError('Wallet not connected');
    }

    const walletAddress = this.getWalletAddress()!;
    const config = AVALANCHE_CONFIG[this.network];

    try {
      // Method 1: Try useSignTransaction hook (latest Para SDK method)
      if (this.signTransactionHook?.signTransactionAsync) {
        console.log('🚀 Using Para useSignTransaction hook...');
        
        // Get current nonce
        const nonce = await this.publicClient!.getTransactionCount({
          address: walletAddress,
          blockTag: 'pending'
        });

        // Create transaction object for Para signing
        const tx = {
          nonce: BigInt(nonce),
          gasPrice: parseEther('0.000000025'), // 25 gwei
          gasLimit: BigInt(200000),
          to: transaction.to,
          value: transaction.value || BigInt(0),
          data: transaction.data,
          chainId: config.chain.id
        };

        // Encode transaction for Para wallet
        const rlpEncoded = this.encodeTransactionForPara(tx);
        
        // Sign with Para wallet
        const result = await this.signTransactionHook.signTransactionAsync({
          walletId: this.accountData.embedded.wallets[0].id,
          rlpEncodedTxBase64: Buffer.from(rlpEncoded).toString('base64')
        });

        if (result?.signature) {
          console.log('✅ Transaction signed with Para wallet');
          
          // Send signed transaction
          const hash = await this.publicClient!.sendRawTransaction({
            serializedTransaction: result.signature
          });

          // Wait for confirmation
          const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
          console.log('🎉 Transaction confirmed:', receipt.transactionHash);
          return receipt;
        }
      }

      // Method 2: Try viem wallet client
      if (this.walletClient) {
        console.log('🚀 Using viem wallet client...');
        
        const hash = await this.walletClient.sendTransaction({
          to: transaction.to!,
          data: transaction.data,
          value: transaction.value || BigInt(0),
          account: this.walletClient.account!,
          chain: config.chain
        });

        const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
        console.log('🎉 Transaction confirmed:', receipt.transactionHash);
        return receipt;
      }

      // Method 3: Fallback to direct Para methods
      if (typeof window !== 'undefined' && (window as any).para) {
        console.log('🚀 Using direct Para methods...');
        
        const result = await (window as any).para.sendTransaction({
          from: walletAddress,
          to: transaction.to,
          data: transaction.data,
          value: transaction.value || '0x0',
          chainId: config.chain.id
        });

        const receipt = await this.publicClient!.waitForTransactionReceipt({ 
          hash: result.transactionHash || result.hash 
        });
        console.log('🎉 Transaction confirmed:', receipt.transactionHash);
        return receipt;
      }

      throw new ParaWalletError('No transaction signing method available');

    } catch (error: any) {
      console.error('🔥 Transaction signing failed:', error);
      throw new TransactionError(
        error.message || 'Transaction failed',
        error.transactionHash,
        error
      );
    }
  }

  // Encode transaction for Para wallet (RLP encoding)
  private encodeTransactionForPara(tx: any): string {
    // This is a simplified RLP encoding - in production, use a proper RLP library
    const txArray = [
      tx.nonce.toString(16),
      tx.gasPrice.toString(16),
      tx.gasLimit.toString(16),
      tx.to,
      tx.value.toString(16),
      tx.data || '0x',
      tx.chainId.toString(16),
      '0x', // r (empty for unsigned)
      '0x'  // s (empty for unsigned)
    ];
    
    // For now, return a simple encoding - in production use proper RLP
    return JSON.stringify(txArray);
  }

  // Create auction with enhanced error handling
  async createAuction(params: {
    host: Address;
    twitterId: string;
    duration: bigint;
    reservePrice: string; // in AVAX
    metadataIPFS: string;
    meetingDuration: bigint;
  }) {
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      console.log('🚀 Creating auction...', params);

      const reservePriceWei = parseEther(params.reservePrice);

      // Encode function data
      const data = encodeFunctionData({
        abi: AUCTION_CONTRACT_ABI,
        functionName: 'createAuction',
        args: [
          params.host,
          params.twitterId,
          params.duration,
          reservePriceWei,
          params.metadataIPFS,
          params.meetingDuration
        ]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: AVALANCHE_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Auction created successfully!');
      return {
        success: true,
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed
      };

    } catch (error) {
      console.error('❌ Failed to create auction:', error);
      throw error;
    }
  }

  // Place bid with enhanced error handling
  async placeBid(auctionId: bigint, bidAmount: string) {
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      console.log('💰 Placing bid...', { auctionId: auctionId.toString(), bidAmount });

      const bidAmountWei = parseEther(bidAmount);

      // Encode function data
      const data = encodeFunctionData({
        abi: AUCTION_CONTRACT_ABI,
        functionName: 'placeBid',
        args: [auctionId]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: AVALANCHE_CONFIG[this.network].contractAddress,
        data,
        value: bidAmountWei
      });

      console.log('✅ Bid placed successfully!');
      return {
        success: true,
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed
      };

    } catch (error) {
      console.error('❌ Failed to place bid:', error);
      throw error;
    }
  }

  // End auction
  async endAuction(auctionId: bigint) {
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      console.log('🏁 Ending auction...', auctionId.toString());

      const data = encodeFunctionData({
        abi: AUCTION_CONTRACT_ABI,
        functionName: 'endAuction',
        args: [auctionId]
      });

      const receipt = await this.signAndSendTransaction({
        to: AVALANCHE_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Auction ended successfully!');
      return {
        success: true,
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed
      };

    } catch (error) {
      console.error('❌ Failed to end auction:', error);
      throw error;
    }
  }

  // Withdraw bid
  async withdrawBid(auctionId: bigint) {
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      console.log('💸 Withdrawing bid...', auctionId.toString());

      const data = encodeFunctionData({
        abi: AUCTION_CONTRACT_ABI,
        functionName: 'withdrawBid',
        args: [auctionId]
      });

      const receipt = await this.signAndSendTransaction({
        to: AVALANCHE_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Bid withdrawn successfully!');
      return {
        success: true,
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed
      };

    } catch (error) {
      console.error('❌ Failed to withdraw bid:', error);
      throw error;
    }
  }

  // Read operations (no wallet needed)
  async getAuction(auctionId: bigint) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const auction = await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getAuction',
        args: [auctionId]
      });
      return auction;
    } catch (error) {
      console.error('❌ Failed to get auction:', error);
      throw error;
    }
  }

  async getActiveAuctions(limit: bigint = BigInt(0)) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const auctions = await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getActiveAuctions',
        args: [limit]
      });
      return auctions;
    } catch (error) {
      console.error('❌ Failed to get active auctions:', error);
      throw error;
    }
  }

  async getAuctionCounter() {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const counter = await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'auctionCounter'
      });
      return counter;
    } catch (error) {
      console.error('❌ Failed to get auction counter:', error);
      throw error;
    }
  }

  // Get network configuration
  getNetworkConfig() {
    return AVALANCHE_CONFIG[this.network];
  }

  // Get contract instance
  getContract() {
    return this.contract;
  }

  // Get public client
  getPublicClient() {
    return this.publicClient;
  }

  // Get wallet client
  getWalletClient() {
    return this.walletClient;
  }
}

// Hook for using the enhanced auction service
export function useViemAuctionService(network: keyof typeof AVALANCHE_CONFIG = 'FUJI') {
  const { signTransactionAsync, isPending, error: signError } = useSignTransaction();
  
  return {
    createService: () => new ViemAuctionService(network),
    signTransactionHook: { signTransactionAsync, isPending, error: signError },
    networkConfig: AVALANCHE_CONFIG[network]
  };
}
