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
      // Skip Para wallet for now due to API issues - use viem wallet client directly
      console.log('🚀 Using viem wallet client for transaction signing...');

      // Primary method: Use viem wallet client
      if (this.walletClient) {
        console.log('🚀 Sending transaction with viem wallet client...');
        
        try {
          const hash = await this.walletClient.sendTransaction({
            to: transaction.to!,
            data: transaction.data,
            value: transaction.value || BigInt(0),
            account: this.walletClient.account!,
            chain: config.chain
          });

          console.log('📡 Transaction sent, waiting for confirmation...');
          const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
          console.log('🎉 Transaction confirmed:', receipt.transactionHash);
          return receipt;
        } catch (viemError: any) {
          console.error('❌ Viem wallet client error:', viemError);
          throw new TransactionError(`Transaction failed: ${viemError.message || 'Unknown error'}`);
        }
      } else {
        console.error('❌ Viem wallet client not available');
        throw new ParaWalletError('No wallet client available for transaction signing');
      }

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
    try {
      // Convert BigInt values to hex strings for RLP encoding
      const nonce = ethers.BigNumber.from(tx.nonce).toHexString();
      const gasPrice = ethers.BigNumber.from(tx.gasPrice).toHexString();
      const gasLimit = ethers.BigNumber.from(tx.gasLimit).toHexString();
      const value = ethers.BigNumber.from(tx.value).toHexString();
      const chainId = ethers.BigNumber.from(tx.chainId).toHexString();
      
      // RLP encode the transaction (EIP-155 format)
      const rlpEncoded = ethers.utils.RLP.encode([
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
      return rlpEncoded;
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

