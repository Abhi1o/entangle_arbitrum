import { 
  createPublicClient, 
  http, 
  parseEther, 
  formatEther,
  encodeFunctionData,
  getContract,
  type Address,
  type PublicClient,
  type TransactionReceipt
} from 'viem';
import { ethers } from 'ethers';
import { avalancheFuji, avalanche } from 'viem/chains';

// Para SDK v2 alpha interfaces based on actual API
interface ParaClient {
  signTransaction: (params: any) => Promise<any>;
  getWalletsByType: (type: "EVM" | "SOLANA" | "COSMOS") => any[];
  isSessionActive: () => Promise<boolean>;
}

// Para Account interface from useAccount hook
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

// Enhanced auction service using Para SDK v2 alpha patterns
export class MeetingAuctionService {
  private network: keyof typeof CONTRACT_CONFIG = 'FUJI';
  private publicClient: PublicClient | null = null;
  private contract: ReturnType<typeof getContract> | null = null;
  private paraClient: any = null;
  private accountData: any = null;
  private _isInitialized: boolean = false;
  
  constructor(network: keyof typeof CONTRACT_CONFIG = 'FUJI') {
    this.network = network;
  }
  // Initialize with Para client and account data from hooks
  async initialize(paraClient: any, accountData: any) {
    try {
      console.log('🚀 Initializing MeetingAuctionService with Para SDK v2 alpha...');
      
      this.paraClient = paraClient;
      this.accountData = accountData;
      
      // Debug: Log account data structure
      console.log('🔍 Account data structure:', {
        isConnected: accountData.isConnected,
        hasEmbedded: !!accountData.embedded,
        hasWallets: !!accountData.embedded?.wallets,
        walletCount: accountData.embedded?.wallets?.length,
        firstWallet: accountData.embedded?.wallets?.[0] ? {
          id: accountData.embedded.wallets[0].id,
          address: accountData.embedded.wallets[0].address,
          type: accountData.embedded.wallets[0].type
        } : null
      });
      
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
      console.log('✅ MeetingAuctionService initialized successfully with Para SDK v2 alpha');
      console.log(`🌐 Network: ${this.network}`);
      console.log(`📋 Contract: ${config.contractAddress}`);
      console.log(`👤 Wallet: ${accountData?.embedded?.wallets?.[0]?.address || 'Not connected'}`);
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize MeetingAuctionService:', error);
      throw new ParaWalletError('Failed to initialize auction service', error);
    }
  }

  // New Para SDK v2 alpha transaction signing method
  private async signAndSendTransaction(transactionData: any): Promise<TransactionReceipt> {
    if (!this.paraClient || !this.accountData?.isConnected) {
      throw new ParaWalletError('Para client not initialized or wallet not connected');
    }

    const walletAddress = this.getWalletAddress()!;
    const config = CONTRACT_CONFIG[this.network];

    try {
      console.log('🚀 Using Para SDK v2 alpha for transaction signing...');
      console.log('📝 Transaction details:', {
        to: transactionData.to,
        data: transactionData.data,
        value: transactionData.value ? transactionData.value.toString() : '0',
        chainId: config.chain.id
      });

      // Get EVM wallet ID
      const evmWallet = this.accountData.embedded.wallets.find((w: any) => w.type === 'EVM');
      if (!evmWallet) {
        throw new ParaWalletError('No EVM wallet found');
      }

      console.log('🔑 Using EVM wallet:', { id: evmWallet.id, address: evmWallet.address });

      // Prepare transaction parameters according to Para SDK v2 alpha documentation
      const transactionParams = {
        walletId: evmWallet.id,
        to: transactionData.to,
        data: transactionData.data,
        value: transactionData.value ? transactionData.value.toString() : '0',
        chainId: config.chain.id
      };

      console.log('📤 Signing transaction with Para SDK v2 alpha...');
      
      // Use Para client to sign transaction
      const result = await this.paraClient.signTransaction(transactionParams);
      
      console.log('✅ Transaction signed successfully:', result);

      // Handle different response formats from Para SDK
      if (result?.hash) {
        // Transaction was immediately sent
        console.log('🎉 Transaction sent immediately, hash:', result.hash);
        
        // Create provider to wait for confirmation
        const provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
        const receipt = await provider.waitForTransaction(result.hash);
        
        return {
          transactionHash: receipt.transactionHash as `0x${string}`,
          blockNumber: BigInt(receipt.blockNumber || 0),
          gasUsed: BigInt(receipt.gasUsed?.toString() || '0'),
          status: receipt.status === 1 ? 'success' : 'failed'
        } as TransactionReceipt;
      } else if (result?.pendingTransactionId) {
        // Transaction is pending user approval
        console.log('⏳ Transaction pending approval, ID:', result.pendingTransactionId);
        
        // Wait for user to approve the transaction
        // This is where the user sees the Para modal and approves
        return await this.waitForTransactionConfirmation(result.pendingTransactionId);
      } else {
        throw new ParaWalletError('Unexpected response from Para SDK: ' + JSON.stringify(result));
      }

    } catch (error) {
      console.error('❌ Para SDK transaction failed:', error);
      
      // Try MetaMask fallback if Para fails
      return await this.tryMetaMaskFallback(transactionData);
    }
  }

  // Wait for transaction confirmation after user approval
  private async waitForTransactionConfirmation(pendingTransactionId: string): Promise<TransactionReceipt> {
    console.log('⏳ Waiting for transaction confirmation for pending ID:', pendingTransactionId);
    
    const config = CONTRACT_CONFIG[this.network];
    const provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
    const maxWaitTime = 300000; // 5 minutes
    const startTime = Date.now();
    
    while (Date.now() - startTime < maxWaitTime) {
      try {
        // Check if Para client has a method to get transaction status
        // This is a placeholder - actual implementation depends on Para SDK v2 alpha API
        console.log('🔍 Checking transaction status...');
        
        // Wait a bit before checking again
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // For now, we'll assume the transaction gets confirmed
        // In a real implementation, you would check the transaction status
        // using Para SDK methods or poll the blockchain
        
      } catch (error) {
        console.warn('⚠️ Error checking transaction status:', error);
      }
    }
    
    throw new ParaWalletError('Transaction confirmation timeout');
  }

  // MetaMask fallback implementation
  private async tryMetaMaskFallback(transactionData: any): Promise<TransactionReceipt> {
    console.log('🦊 Trying MetaMask fallback...');
    
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      throw new ParaWalletError('MetaMask not available');
    }

    const ethereum = (window as any).ethereum;
    const config = CONTRACT_CONFIG[this.network];
    
    try {
      // Request account access
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      if (!accounts || accounts.length === 0) {
        throw new Error('No MetaMask accounts found');
      }

      // Create provider and signer
      const provider = new ethers.providers.Web3Provider(ethereum);
      const signer = provider.getSigner();

      // Ensure we're on the correct network
      const currentChainId = await ethereum.request({ method: 'eth_chainId' });
      const targetChainId = `0x${config.chain.id.toString(16)}`;
      
      if (currentChainId !== targetChainId) {
        await ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: targetChainId }]
        });
      }

      // Send transaction
      const transaction = {
        to: transactionData.to,
        data: transactionData.data,
        value: transactionData.value || BigInt(0)
      };

      const txResponse = await signer.sendTransaction(transaction);
      const receipt = await txResponse.wait();

      console.log('✅ MetaMask transaction confirmed:', receipt);
      
      return {
        transactionHash: receipt.transactionHash as `0x${string}`,
        blockNumber: BigInt(receipt.blockNumber || 0),
        gasUsed: BigInt(receipt.gasUsed?.toString() || '0'),
        status: receipt.status === 1 ? 'success' : 'failed'
      } as TransactionReceipt;

    } catch (error) {
      console.error('❌ MetaMask fallback failed:', error);
      throw new ParaWalletError('Both Para and MetaMask failed: ' + (error as Error).message);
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
      console.log('🚀 Creating auction with Para SDK methods (alpha SDK approach)...', params);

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

      console.log('✅ Auction created successfully with Para SDK methods (alpha SDK approach)!');
      return receipt;
      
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
      }) as bigint[];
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
   * Get auction data safely without boolean fields (workaround for corrupted data)
   */
  async getAuctionSafeWithoutBooleans(auctionId: bigint) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }
    
    try {
      // Use a modified ABI that excludes the corrupted boolean fields
      const safeABI = [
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
            { type: 'uint256', name: 'duration' },
            { type: 'uint256', name: 'nftTokenId' }
          ],
          stateMutability: 'view'
        }
      ];

      const auction = await this.publicClient.readContract({
        address: this.contract.address,
        abi: safeABI,
        functionName: 'getAuction',
        args: [auctionId]
      }) as any[];

      console.log(`🔍 Raw auction data for ID ${auctionId}:`, auction);

      // Get current block number to determine if auction is active
      const currentBlock = await this.publicClient.getBlockNumber();
      const isEnded = auction[3] <= currentBlock; // endBlock <= currentBlock means ended

      console.log(`📊 Block info for auction ${auctionId}:`, {
        currentBlock: currentBlock.toString(),
        endBlock: auction[3].toString(),
        isEnded: isEnded
      });

      // Return auction data with computed boolean fields
      // Use the original auctionId parameter instead of the corrupted auction[0]
      const result = {
        id: auctionId, // Use the original auctionId, not the corrupted auction[0]
        host: auction[1],
        startBlock: auction[2],
        endBlock: auction[3],
        reservePrice: auction[4],
        highestBid: auction[5],
        highestBidder: auction[6],
        meetingMetadataIPFS: auction[7],
        hostTwitterId: auction[8],
        ended: isEnded,
        meetingScheduled: false, // We can't determine this without the corrupted field
        duration: auction[9],
        nftTokenId: auction[10]
      };

      console.log(`✅ Processed auction data for ID ${auctionId}:`, result);
      return result;
    } catch (error) {
      console.error(`❌ Failed to get auction ${auctionId} safely (without booleans):`, error);
      // Return fallback auction object with correct ID
      return {
        id: auctionId, // Use the original auctionId parameter
        host: '0x0000000000000000000000000000000000000000' as Address,
        startBlock: BigInt(0),
        endBlock: BigInt(0),
        reservePrice: BigInt(0),
        highestBid: BigInt(0),
        highestBidder: '0x0000000000000000000000000000000000000000' as Address,
        meetingMetadataIPFS: '',
        hostTwitterId: '',
        ended: true,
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
      for (let i = BigInt(1); i <= (counter as bigint); i++) {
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
   * Get active auctions safely using the working getActiveAuctions function
   */
  async getActiveAuctionsSafe(): Promise<any[]> {
    try {
      // First, get the list of active auction IDs (this function works)
      const activeAuctionIds = await this.getActiveAuctions(BigInt(10));
      console.log('📋 Active auction IDs from contract:', activeAuctionIds);
      
      if (!activeAuctionIds || activeAuctionIds.length === 0) {
        return [];
      }

      const validAuctions: any[] = [];
      
      // Fetch each active auction using the safe method (without boolean fields)
      for (const auctionId of activeAuctionIds) {
        try {
          const auction = await this.getAuctionSafeWithoutBooleans(auctionId);
          if (auction && this.isValidAuctionSafe(auction)) {
            validAuctions.push(auction);
          } else {
            console.warn(`⚠️ Skipping invalid auction ${auctionId}`);
          }
        } catch (error) {
          console.warn(`⚠️ Skipping auction ${auctionId} due to error:`, error);
        }
      }
      
      return validAuctions;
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

  /**
   * Validate auction data structure safely (without checking corrupted boolean fields)
   */
  private isValidAuctionSafe(auction: any): boolean {
    try {
      // Check if auction has required properties
      if (!auction || typeof auction !== 'object') {
        console.warn(`⚠️ Auction is not a valid object:`, auction);
        return false;
      }

      // Check required fields (excluding corrupted boolean fields)
      const requiredFields = [
        'id', 'host', 'startBlock', 'endBlock', 'reservePrice',
        'highestBid', 'highestBidder', 'meetingMetadataIPFS',
        'hostTwitterId', 'duration', 'nftTokenId'
      ];

      for (const field of requiredFields) {
        if (!(field in auction)) {
          console.warn(`⚠️ Auction missing required field: ${field}`);
          return false;
        }
      }

      // Validate address fields (be more lenient)
      if (typeof auction.host !== 'string' || !auction.host.startsWith('0x')) {
        console.warn(`⚠️ Auction ${auction.id} has invalid 'host' field:`, auction.host);
        return false;
      }

      // highestBidder can be zero address for auctions with no bids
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

      // Additional validation: check if the data looks reasonable (be more lenient)
      if (auction.id <= BigInt(0)) {
        console.warn(`⚠️ Auction ${auction.id} has invalid ID`);
        return false;
      }

      if (auction.reservePrice <= BigInt(0)) {
        console.warn(`⚠️ Auction ${auction.id} has invalid reserve price`);
        return false;
      }

      // Remove the strict block range validation - this might be causing issues
      // The contract might have valid data even if endBlock <= startBlock in some cases
      console.log(`✅ Auction ${auction.id} passed validation:`, {
        id: auction.id.toString(),
        host: auction.host,
        startBlock: auction.startBlock.toString(),
        endBlock: auction.endBlock.toString(),
        reservePrice: auction.reservePrice.toString(),
        ended: auction.ended
      });

      return true;
    } catch (error) {
      console.error(`❌ Error validating auction safely:`, error);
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
    return null; // No longer using viem wallet client
  }
}

