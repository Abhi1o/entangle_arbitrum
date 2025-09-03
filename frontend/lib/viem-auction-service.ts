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
      console.log('🚀 Attempting Para wallet signing...');
      
      // Method 1: Try useSignTransaction hook (latest Para SDK method)
      if (this.signTransactionHook?.signTransactionAsync) {
        console.log('🚀 Using Para useSignTransaction hook...');
        
        try {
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

          // Get wallet ID from account data
          const walletId = this.accountData?.embedded?.wallets?.[0]?.id;
          if (!walletId) {
            throw new ParaWalletError('Wallet ID not available');
          }

          console.log('🔑 Using wallet ID:', walletId);

          // Try to sign with Para wallet
          console.log('📝 Signing transaction with Para wallet...');
          const result = await this.signTransactionHook.signTransactionAsync({
            walletId: walletId,
            transaction: {
              nonce: `0x${tx.nonce.toString(16)}`,
              gasPrice: `0x${tx.gasPrice.toString(16)}`,
              gasLimit: `0x${tx.gasLimit.toString(16)}`,
              to: tx.to,
              value: `0x${tx.value.toString(16)}`,
              data: tx.data,
              chainId: tx.chainId,
              chain: config.chain
            }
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
          } else {
            throw new ParaWalletError('Failed to get signature from Para wallet');
          }
        } catch (error) {
          console.error('❌ Para useSignTransaction failed:', error);
          // Fall through to other methods
        }
      }

      // Method 2: Try Para direct methods if available
      if (typeof window !== 'undefined' && (window as any).para) {
        console.log('🚀 Trying Para direct methods...');
        
        try {
          const para = (window as any).para;
          
          // Try para.transfer() method
          if (para.transfer && transaction.to && transaction.value) {
            console.log('🚀 Using para.transfer()...');
            const result = await para.transfer({
              to: transaction.to,
              value: transaction.value.toString(),
              chainId: config.chain.id
            });
            
            if (result?.hash) {
              console.log('✅ Transfer successful:', result.hash);
              const receipt = await this.publicClient!.waitForTransactionReceipt({ hash: result.hash });
              return receipt;
            }
          }

          // Try para.sendTransaction() method
          if (para.sendTransaction) {
            console.log('🚀 Using para.sendTransaction()...');
            const result = await para.sendTransaction({
              to: transaction.to,
              data: transaction.data,
              value: transaction.value || '0',
              chainId: config.chain.id
            });
            
            if (result?.hash) {
              console.log('✅ Transaction successful:', result.hash);
              const receipt = await this.publicClient!.waitForTransactionReceipt({ hash: result.hash });
              return receipt;
            }
          }

          // Try para.request() method
          if (para.request) {
            console.log('🚀 Using para.request()...');
            const result = await para.request({
              method: 'eth_sendTransaction',
              params: [{
                to: transaction.to,
                data: transaction.data,
                value: transaction.value ? `0x${(transaction.value as bigint).toString(16)}` : '0x0',
                chainId: `0x${config.chain.id.toString(16)}`
              }]
            });
            
            if (result) {
              console.log('✅ Transaction successful:', result);
              const receipt = await this.publicClient!.waitForTransactionReceipt({ hash: result });
              return receipt;
            }
          }
        } catch (error) {
          console.error('❌ Para direct methods failed:', error);
          // Fall through to other methods
        }
      }

      // Method 3: Try viem wallet client
      if (this.walletClient) {
        console.log('🚀 Using viem wallet client...');
        
        try {
          const hash = await this.walletClient.sendTransaction({
            account: walletAddress,
            to: transaction.to!,
            data: transaction.data,
            value: transaction.value || BigInt(0),
            chain: config.chain
          });

          const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
          console.log('🎉 Transaction confirmed via viem:', receipt.transactionHash);
          return receipt;
        } catch (error) {
          console.error('❌ Viem wallet client failed:', error);
          // Fall through to other methods
        }
      }

      // Method 4: Try ethereum provider
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        console.log('🚀 Using ethereum provider...');
        
        try {
          const ethereum = (window as any).ethereum;
          
          // Request account access
          const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
          if (accounts.length === 0) {
            throw new ParaWalletError('No accounts available');
          }

          const account = accounts[0];
          if (account.toLowerCase() !== walletAddress.toLowerCase()) {
            throw new ParaWalletError('Account mismatch between Para wallet and ethereum provider');
          }

          // Send transaction
          const hash = await ethereum.request({
            method: 'eth_sendTransaction',
            params: [{
              from: account,
              to: transaction.to,
              data: transaction.data,
              value: transaction.value ? `0x${(transaction.value as bigint).toString(16)}` : '0x0'
            }]
          });

          const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
          console.log('🎉 Transaction confirmed via ethereum provider:', receipt.transactionHash);
          return receipt;
        } catch (error) {
          console.error('❌ Ethereum provider failed:', error);
        }
      }

      // If all methods fail, throw a comprehensive error
      throw new ParaWalletError(
        'All transaction signing methods failed. Please ensure your Para wallet is properly configured and try again.'
      );

    } catch (error) {
      console.error('❌ Transaction signing failed:', error);
      
      if (error instanceof ParaWalletError) {
        throw error;
      }
      
      throw new ParaWalletError(
        `Transaction failed: ${error instanceof Error ? error.message : 'Unknown error'}`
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
