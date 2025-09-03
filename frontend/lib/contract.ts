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
  type PublicClient,
  type WalletClient,
  type TransactionRequest,
  type TransactionReceipt
} from 'viem';
import { ethers } from 'ethers';
import { avalancheFuji, avalanche } from 'viem/chains';
import { useSignTransaction } from '@getpara/react-sdk';
import RLP from 'rlp';
import { Buffer } from 'buffer';

// Enhanced contract configuration for Avalanche networks
export const CONTRACT_CONFIG = {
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

// Enhanced contract ABI with proper typing for viem
export const CONTRACT_ABI = [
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
  {
    type: 'function',
    name: 'getPendingReturn',
    inputs: [
      { type: 'uint256', name: '_auctionId' },
      { type: 'address', name: '_bidder' }
    ],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getNFTsOwnedByUser',
    inputs: [{ type: 'address', name: '_user' }],
    outputs: [{ type: 'uint256[]' }, { type: 'uint256[]' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getNFTMetadata',
    inputs: [{ type: 'uint256', name: 'tokenId' }],
    outputs: [
      { type: 'uint256', name: 'auctionId' },
      { type: 'address', name: 'host' },
      { type: 'string', name: 'hostTwitterId' },
      { type: 'string', name: 'meetingMetadataIPFS' },
      { type: 'uint256', name: 'meetingDuration' },
      { type: 'uint256', name: 'mintTimestamp' }
    ],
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
  },
  {
    type: 'function',
    name: 'scheduleMeeting',
    inputs: [
      { type: 'uint256', name: '_auctionId' },
      { type: 'string', name: '_meetingAccessHash' }
    ],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'burnNFTForMeeting',
    inputs: [{ type: 'uint256', name: '_tokenId' }],
    outputs: [{ type: 'uint256' }],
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

// Enhanced auction service using pure viem
export class MeetingAuctionService {
  private network: keyof typeof CONTRACT_CONFIG = 'FUJI';
  private publicClient: PublicClient | null = null;
  private walletClient: WalletClient | null = null;
  private contract: ReturnType<typeof getContract> | null = null;
  private accountData: any = null;
  private signTransactionHook: any = null;
  private _isInitialized: boolean = false;

  constructor(network: keyof typeof CONTRACT_CONFIG = 'FUJI') {
    this.network = network;
  }

  // Initialize with Para wallet and viem
  async initialize(accountData: any, signTransactionHook?: any) {
    try {
      this.accountData = accountData;
      this.signTransactionHook = signTransactionHook;
      
      const config = CONTRACT_CONFIG[this.network];
      
      // Create public client for read operations
      this.publicClient = createPublicClient({
        chain: config.chain,
        transport: http(config.rpcUrl)
      });

      // Create contract instance
      this.contract = getContract({
        address: config.contractAddress,
        abi: CONTRACT_ABI,
        client: this.publicClient
      });

      // Create wallet client for Para wallet integration
      if (this.accountData?.embedded?.wallets?.[0]?.address) {
        // Create a custom wallet client that works with Para wallet
        this.walletClient = createWalletClient({
          account: this.accountData.embedded.wallets[0].address as Address,
          chain: config.chain,
          transport: custom({
            async request({ method, params }) {
              // For Para wallet, we need to handle specific methods
              if (method === 'eth_sendRawTransaction') {
                // This will be handled by the signAndSendTransaction method
                throw new Error('Raw transaction signing not supported - use Para wallet hook');
              }
              
              // For other methods, we can use the public client
              if (method === 'eth_getTransactionCount' || method === 'eth_gasPrice' || method === 'eth_estimateGas') {
                // These will be handled by the public client
                return null;
              }
              
              throw new Error(`Method ${method} not supported by Para wallet transport`);
            }
          })
        });
      }

      this._isInitialized = true;
      console.log('✅ MeetingAuctionService initialized successfully with viem');
      console.log(`🌐 Network: ${this.network}`);
      console.log(`📋 Contract: ${config.contractAddress}`);
      console.log(`👤 Wallet: ${this.accountData?.embedded?.wallets?.[0]?.address || 'Not connected'}`);
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize MeetingAuctionService:', error);
      throw new ParaWalletError('Failed to initialize auction service', error);
    }
  }

  // Initialize read-only mode (no wallet needed)
  async initializeReadOnly() {
    try {
      const config = CONTRACT_CONFIG[this.network];
      
      // Create public client for read operations
      this.publicClient = createPublicClient({
        chain: config.chain,
        transport: http(config.rpcUrl)
      });

      // Create contract instance
      this.contract = getContract({
        address: config.contractAddress,
        abi: CONTRACT_ABI,
        client: this.publicClient
      });

      this._isInitialized = true;
      console.log('✅ MeetingAuctionService initialized in read-only mode');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize MeetingAuctionService in read-only mode:', error);
      throw new ViemAuctionError('Failed to initialize auction service in read-only mode', undefined, error);
    }
  }

  // Check if service is initialized
  isInitialized(): boolean {
    return this._isInitialized;
  }

  // Get current wallet address
  getWalletAddress(): Address | null {
    return this.accountData?.embedded?.wallets?.[0]?.address as Address || null;
  }

  // Get current wallet address (alias for compatibility)
  getCurrentWalletAddress(): Address | null {
    return this.getWalletAddress();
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
    const config = CONTRACT_CONFIG[this.network];

    try {
      console.log('🚀 Attempting Para wallet signing...');
      
      // Method 1: Use Para wallet's useSignTransaction hook if available
      if (this.signTransactionHook) {
        console.log('🚀 Using Para useSignTransaction hook...');
        
        try {
          // Get transaction parameters
          const nonce = await this.publicClient!.getTransactionCount({ address: walletAddress });
          const gasPrice = await this.publicClient!.getGasPrice();
          const gasLimit = await this.publicClient!.estimateGas({
            account: walletAddress,
            to: transaction.to!,
            data: transaction.data,
            value: transaction.value || BigInt(0)
          });

          // Create transaction object for Para wallet
          const txObject = {
            nonce: `0x${nonce.toString(16)}`,
            gasPrice: `0x${gasPrice.toString(16)}`,
            gasLimit: `0x${gasLimit.toString(16)}`,
            to: transaction.to!,
            value: `0x${(transaction.value || BigInt(0)).toString(16)}`,
            data: transaction.data || '0x',
            chainId: config.chain.id,
            chain: config.chain
          };

          console.log('📋 Transaction object for Para wallet:', txObject);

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
            transaction: txObject // Pass transaction object directly
          });

          if (result?.transactionHash) {
            console.log('✅ Transaction sent with Para wallet:', result.transactionHash);
            
            // Wait for confirmation
            const receipt = await this.publicClient!.waitForTransactionReceipt({ 
              hash: result.transactionHash as `0x${string}` 
            });
            console.log('🎉 Transaction confirmed:', receipt.transactionHash);
            return receipt;
          } else if (result?.signature) {
            console.log('✅ Transaction signed with Para wallet, sending...');
            
            // Send signed transaction
            const hash = await this.publicClient!.sendRawTransaction({
              serializedTransaction: result.signature as `0x${string}`
            });

            // Wait for confirmation
            const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
            console.log('🎉 Transaction confirmed:', receipt.transactionHash);
            return receipt;
          } else {
            throw new ParaWalletError('Failed to get signature or transaction hash from Para wallet');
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
    try {
      // Convert values to proper format for RLP encoding
      const nonce = BigInt(tx.nonce);
      const gasPrice = BigInt(tx.gasPrice);
      const gasLimit = BigInt(tx.gasLimit);
      const value = BigInt(tx.value);
      const chainId = BigInt(tx.chainId);
      
      // RLP encode the transaction (EIP-155 format)
      const rlpEncoded = RLP.encode([
        nonce,
        gasPrice,
        gasLimit,
        tx.to,
        value,
        tx.data || '0x',
        chainId,
        '0x', // r (empty for signing)
        '0x'  // s (empty for signing)
      ]);
      
      console.log('🔧 RLP encoded transaction:', rlpEncoded);
      return `0x${Buffer.from(rlpEncoded).toString('hex')}`;
    } catch (error) {
      console.error('❌ RLP encoding failed:', error);
      throw new Error('Failed to encode transaction for Para wallet');
    }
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
      console.log('🚀 Creating auction with viem...', params);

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
          params.meetingDuration
        ]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Auction created successfully with viem!');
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
      console.log('💰 Placing bid with viem...', { auctionId: auctionId.toString(), bidAmount });

      const bidAmountWei = parseEther(bidAmount);

      // Encode function data
      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'placeBid',
        args: [auctionId]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: bidAmountWei
      });

      console.log('✅ Bid placed successfully with viem!');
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
      console.log('🏁 Ending auction with viem...', auctionId.toString());

      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'endAuction',
        args: [auctionId]
      });

      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Auction ended successfully with viem!');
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
      console.log('💸 Withdrawing bid with viem...', auctionId.toString());

      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'withdrawBid',
        args: [auctionId]
      });

      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Bid withdrawn successfully with viem!');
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

  // Burn NFT for meeting access
  async burnNFTForMeeting(tokenId: bigint) {
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }
    
    try {
      console.log('🔥 Burning NFT for meeting access...', tokenId.toString());

      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'burnNFTForMeeting',
        args: [tokenId]
      });

      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ NFT burned successfully for meeting access!');
      return {
        success: true,
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed
      };
      
    } catch (error) {
      console.error('❌ Failed to burn NFT:', error);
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
      
      // Handle specific contract errors gracefully
      if (error instanceof Error) {
        const errorMessage = error.message;
        
        // Check for specific error types
        if (errorMessage.includes('Bytes value') && errorMessage.includes('is not a valid boolean')) {
          console.warn(`⚠️ Auction ${auctionId} has corrupted boolean data - skipping`);
          return null; // Return null instead of throwing
        }
        
        if (errorMessage.includes('Position') && errorMessage.includes('is out of bounds')) {
          console.warn(`⚠️ Auction ${auctionId} has corrupted data structure - skipping`);
          return null; // Return null instead of throwing
        }
        
        if (errorMessage.includes('execution reverted')) {
          console.warn(`⚠️ Auction ${auctionId} execution reverted - skipping`);
          return null; // Return null instead of throwing
        }
      }
      
      // For other errors, still throw to maintain existing behavior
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

  /**
   * Get auction data safely with error handling and fallback values
   */
  async getAuctionSafe(auctionId: bigint) {
    try {
      const auction = await this.getAuction(auctionId);
      if (!auction) {
        // Return a safe fallback auction object
        return {
          id: auctionId,
          host: '0x0000000000000000000000000000000000000000' as Address,
          startBlock: BigInt(0),
          endBlock: BigInt(0),
          reservePrice: BigInt(0),
          highestBid: BigInt(0),
          highestBidder: '0x0000000000000000000000000000000000000000' as Address,
          meetingMetadataIPFS: '',
          hostTwitterId: '',
          ended: true, // Mark as ended to prevent interaction
          meetingScheduled: false,
          duration: BigInt(0),
          nftTokenId: BigInt(0)
        };
      }
      return auction;
    } catch (error) {
      console.error(`❌ Failed to get auction ${auctionId} safely:`, error);
      // Return fallback auction object
      return {
        id: auctionId,
        host: '0x0000000000000000000000000000000000000000' as Address,
        startBlock: BigInt(0),
        endBlock: BigInt(0),
        reservePrice: BigInt(0),
        highestBid: BigInt(0),
        highestBidder: '0x0000000000000000000000000000000000000000' as Address,
        meetingMetadataIPFS: '',
        hostTwitterId: '',
        ended: true, // Mark as ended to prevent interaction
        meetingScheduled: false,
        duration: BigInt(0),
        nftTokenId: BigInt(0)
      };
    }
  }

  /**
   * Get multiple auctions safely, filtering out corrupted ones
   */
  async getAuctionsSafe(auctionIds: bigint[]): Promise<any[]> {
    const safeAuctions: any[] = [];
    
    for (const auctionId of auctionIds) {
      try {
        const auction = await this.getAuction(auctionId);
        if (auction && this.isValidAuction(auction)) {
          safeAuctions.push(auction);
        } else {
          console.warn(`⚠️ Skipping corrupted auction ${auctionId}`);
        }
      } catch (error) {
        console.warn(`⚠️ Skipping auction ${auctionId} due to error:`, error);
      }
    }
    
    return safeAuctions;
  }

  /**
   * Get all auctions (both active and ended) safely
   */
  async getAllAuctionsSafe(): Promise<any[]> {
    try {
      const counter = await this.getAuctionCounter();
      if (!counter || counter === BigInt(0)) {
        return [];
      }

      const allAuctions: any[] = [];
      
      // Get all auctions from 1 to counter
      for (let i = BigInt(1); i <= counter; i++) {
        try {
          const auction = await this.getAuction(i);
          if (auction && this.isValidAuction(auction)) {
            allAuctions.push(auction);
          } else {
            console.warn(`⚠️ Skipping corrupted auction ${i}`);
          }
        } catch (error) {
          console.warn(`⚠️ Skipping auction ${i} due to error:`, error);
        }
      }
      
      return allAuctions;
    } catch (error) {
      console.error('❌ Failed to get all auctions:', error);
      return [];
    }
  }

  /**
   * Get active auctions safely (not ended and not expired)
   */
  async getActiveAuctionsSafe(): Promise<any[]> {
    try {
      const allAuctions = await this.getAllAuctionsSafe();
      
      // Filter for active auctions (not ended and not expired)
      const activeAuctions = allAuctions.filter(auction => {
        if (!auction || !auction.ended || !auction.endBlock) {
          return false;
        }
        
        // Check if auction is still active (not ended and not expired)
        return !auction.ended && auction.endBlock > BigInt(0);
      });
      
      return activeAuctions;
    } catch (error) {
      console.error('❌ Failed to get active auctions safely:', error);
      return [];
    }
  }

  /**
   * Validate auction data structure
   */
  private isValidAuction(auction: any): boolean {
    try {
      // Check if auction has required properties
      if (!auction || typeof auction !== 'object') {
        return false;
      }

      // Check required fields
      const requiredFields = [
        'id', 'host', 'startBlock', 'endBlock', 'reservePrice',
        'highestBid', 'highestBidder', 'meetingMetadataIPFS',
        'hostTwitterId', 'ended', 'meetingScheduled', 'duration', 'nftTokenId'
      ];

      for (const field of requiredFields) {
        if (!(field in auction)) {
          console.warn(`⚠️ Auction missing required field: ${field}`);
          return false;
        }
      }

      // Validate boolean fields
      if (typeof auction.ended !== 'boolean') {
        console.warn(`⚠️ Auction ${auction.id} has invalid 'ended' field:`, auction.ended);
        return false;
      }

      if (typeof auction.meetingScheduled !== 'boolean') {
        console.warn(`⚠️ Auction ${auction.id} has invalid 'meetingScheduled' field:`, auction.meetingScheduled);
        return false;
      }

      // Validate address fields
      if (typeof auction.host !== 'string' || !auction.host.startsWith('0x')) {
        console.warn(`⚠️ Auction ${auction.id} has invalid 'host' field:`, auction.host);
        return false;
      }

      if (typeof auction.highestBidder !== 'string' || !auction.highestBidder.startsWith('0x')) {
        console.warn(`⚠️ Auction ${auction.id} has invalid 'highestBidder' field:`, auction.highestBidder);
        return false;
      }

      // Validate bigint fields
      const bigintFields = ['startBlock', 'endBlock', 'reservePrice', 'highestBid', 'duration', 'nftTokenId'];
      for (const field of bigintFields) {
        if (typeof auction[field] !== 'bigint') {
          console.warn(`⚠️ Auction ${auction.id} has invalid '${field}' field:`, auction[field]);
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error(`❌ Error validating auction:`, error);
      return false;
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

  async getPendingReturn(auctionId: bigint, bidder: Address) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const pendingReturn = await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getPendingReturn',
        args: [auctionId, bidder]
      });
      return pendingReturn;
    } catch (error) {
      console.error('❌ Failed to get pending return:', error);
      throw error;
    }
  }

  async getNFTsOwnedByUser(userAddress: Address) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const nfts = await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getNFTsOwnedByUser',
        args: [userAddress]
      });
      return nfts;
    } catch (error) {
      console.error('❌ Failed to get NFTs owned by user:', error);
      throw error;
    }
  }

  async getNFTMetadata(tokenId: bigint) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const metadata = await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getNFTMetadata',
        args: [tokenId]
      });
      return metadata;
    } catch (error) {
      console.error('❌ Failed to get NFT metadata:', error);
      throw error;
    }
  }

  // Get contract statistics
  async getContractStats() {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const counter = await this.getAuctionCounter();
      return {
        totalAuctions: counter,
        network: this.network,
        contractAddress: CONTRACT_CONFIG[this.network].contractAddress
      };
    } catch (error) {
      console.error('❌ Failed to get contract stats:', error);
      throw error;
    }
  }

  // Get network configuration
  getNetworkConfig() {
    return CONTRACT_CONFIG[this.network];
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

