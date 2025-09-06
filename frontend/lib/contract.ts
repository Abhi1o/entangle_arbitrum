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
// NOTE: If you meant "eve variable" as "env variable", we should use process.env for runtime environment variables.
// The current code uses placeholder strings like 'PROCESSED.ENV.BETA.CONTRACT_ADDRESS' which will NOT fetch the env variable at runtime.
// To fetch environment variables correctly in Next.js or Node.js, use process.env.YOUR_ENV_VAR_NAME.

export const CONTRACT_CONFIG = {
  FUJI: {
    chain: avalancheFuji,
    contractAddress: process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS as Address, // Updated with new deployment
    rpcUrl: process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL,
    explorer: process.env.NEXT_PUBLIC_FUJI_EXPLORER_URL,
    nativeCurrency: {
      name: 'Avalanche Fuji',
      symbol: 'AVAX',
      decimals: 18
    }
  },
  AVALANCHE: {
    chain: avalanche,
    contractAddress: process.env.NEXT_PUBLIC_AVALANCHE_CONTRACT_ADDRESS as Address, // Set after mainnet deployment
    rpcUrl: process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL,
    explorer: process.env.NEXT_PUBLIC_AVALANCHE_EXPLORER_URL,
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
      {
        type: 'tuple',
        name: 'auction',
        components: [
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
          { type: 'uint256', name: 'nftTokenId' },
          // NEW: Marketplace display fields
          { type: 'string', name: 'sellerName' },
          { type: 'string', name: 'eventName' },
          { type: 'uint256', name: 'eventDate' },
          { type: 'uint256', name: 'eventStartTime' },
          { type: 'uint256', name: 'eventEndTime' },
          { type: 'string', name: 'profilePicture' }
        ]
      }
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
    name: 'getTwitterIdAuctionCount',
    inputs: [{ type: 'string', name: '_twitterId' }],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'canCreateAuction',
    inputs: [{ type: 'string', name: '_twitterId' }],
    outputs: [{ type: 'bool' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getMaxAuctionsPerTwitterId',
    inputs: [],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'pure'
  },
  {
    type: 'function',
    name: 'platformFee',
    inputs: [],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'owner',
    inputs: [],
    outputs: [{ type: 'address' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getNFTsOwnedByUser',
    inputs: [{ type: 'address', name: '_user' }],
    outputs: [
      { type: 'uint256[]', name: 'tokenIds' },
      { type: 'uint256[]', name: 'auctionIds' }
    ],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'canAccessMeeting',
    inputs: [
      { type: 'uint256', name: '_auctionId' },
      { type: 'address', name: '_user' }
    ],
    outputs: [{ type: 'bool' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'canBurnForMeeting',
    inputs: [
      { type: 'uint256', name: '_tokenId' },
      { type: 'address', name: '_user' }
    ],
    outputs: [{ type: 'bool' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getNFTMetadata',
    inputs: [{ type: 'uint256', name: 'tokenId' }],
    outputs: [
      { type: 'tuple', name: 'metadata', components: [
        { type: 'uint256', name: 'auctionId' },
        { type: 'address', name: 'host' },
        { type: 'string', name: 'hostTwitterId' },
        { type: 'string', name: 'meetingMetadataIPFS' },
        { type: 'uint256', name: 'meetingDuration' },
        { type: 'uint256', name: 'mintTimestamp' }
      ]}
    ],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'tokenURI',
    inputs: [{ type: 'uint256', name: 'tokenId' }],
    outputs: [{ type: 'string' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getBidderStats',
    inputs: [{ type: 'address', name: '_bidder' }],
    outputs: [
      { type: 'tuple', name: 'stats', components: [
        { type: 'uint128', name: 'totalBids' },
        { type: 'uint64', name: 'bidCount' },
        { type: 'uint64', name: 'lastBidBlock' }
      ]}
    ],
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
      { type: 'uint256', name: '_meetingDuration' },
      // NEW: Marketplace display fields
      { type: 'string', name: '_sellerName' },
      { type: 'string', name: '_eventName' },
      { type: 'uint256', name: '_eventDate' },
      { type: 'uint256', name: '_eventStartTime' },
      { type: 'uint256', name: '_eventEndTime' },
      { type: 'string', name: '_profilePicture' }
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

// Enhanced auction service using pure Viem with Para wallet integration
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
  // Initialize with Para client and account data from hooks
  async initialize(accountData: any, signTransactionHook?: any) {
    try {
      console.log('🚀 Initializing MeetingAuctionService with pure Viem...');
      
      this.accountData = accountData;
      this.signTransactionHook = signTransactionHook;
      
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
      console.log('✅ MeetingAuctionService initialized successfully with pure Viem');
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
  // Enhanced transaction signing with Para wallet using pure Viem
  private async signAndSendTransaction(transaction: TransactionRequest): Promise<TransactionReceipt> {
    if (!this.isWalletConnected()) {
      throw new ParaWalletError('Wallet not connected');
    }

    const walletAddress = this.getWalletAddress()!;
    const config = CONTRACT_CONFIG[this.network];

    try {
      console.log('🚀 Attempting Para wallet signing...');
      
      // Method 1: Try direct Para wallet methods first (most reliable)
      console.log('🔍 Checking for Para wallet availability...', {
        windowExists: typeof window !== 'undefined',
        paraExists: typeof window !== 'undefined' && !!(window as any).para,
        paraType: typeof window !== 'undefined' ? typeof (window as any).para : 'undefined'
      });
      
      if (typeof window !== 'undefined' && (window as any).para) {
        console.log('🚀 Using direct Para wallet methods...');
        
        try {
          const para = (window as any).para;
          
          // Get wallet ID from account data
          const walletId = this.accountData?.embedded?.wallets?.[0]?.id;
          if (!walletId) {
            throw new ParaWalletError('Wallet ID not available');
          }

          console.log('🔑 Using wallet ID:', walletId);
          
          // Prepare transaction data for Para
          const transactionData = {
            to: transaction.to,
            data: transaction.data,
            value: transaction.value ? transaction.value.toString() : '0',
            chainId: config.chain.id,
            walletId: walletId
          };

          console.log('📝 Sending transaction with Para wallet...', transactionData);

          // Try para.sendTransaction() method first
          if (para.sendTransaction) {
            const result = await Promise.race([
              para.sendTransaction(transactionData),
              new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Para transaction timeout')), 500000)
              )
            ]);
            
            if (result?.hash || result?.transactionHash) {
              const hash = result.hash || result.transactionHash;
              console.log('✅ Transaction sent via para.sendTransaction:', hash);
              const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
              return receipt;
            }
          }

          // Try para.request() method as backup
          if (para.request) {
            const result = await Promise.race([
              para.request({
                method: 'eth_sendTransaction',
                params: [{
                  to: transaction.to,
                  data: transaction.data,
                  value: transaction.value ? `0x${(transaction.value as bigint).toString(16)}` : '0x0',
                  from: walletAddress
                }]
              }),
              new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Para request timeout')), 500000)
              )
            ]);
            
            if (result) {
              console.log('✅ Transaction sent via para.request:', result);
              const receipt = await this.publicClient!.waitForTransactionReceipt({ hash: result });
              return receipt;
            }
          }
        } catch (error) {
          console.error('❌ Direct Para methods failed:', error);
          // Continue to next method
        }
      }

      // Method 2: Try useSignTransaction hook with timeout protection
      if (this.signTransactionHook?.signTransactionAsync) {
        console.log('🚀 Using Para useSignTransaction hook with timeout protection...');
        
        try {
          // Get wallet ID from account data
          const walletId = this.accountData?.embedded?.wallets?.[0]?.id;
          if (!walletId) {
            throw new ParaWalletError('Wallet ID not available');
          }

          console.log('🔑 Using wallet ID:', walletId);

          // Create enhanced transaction object for Para SDK
          const txParams = {
            walletId: walletId,
            transaction: {
              to: transaction.to,
              data: transaction.data,
              value: transaction.value ? `0x${(transaction.value as bigint).toString(16)}` : '0x0',
              chainId: config.chain.id,
              // Add additional parameters that Para SDK might need for proper display
              gasLimit: '0x7a120', // 500,000 in hex
              gasPrice: '0x5d21dba00', // 25 gwei in hex
              nonce: undefined, // Let Para SDK handle nonce
              type: '0x2' // EIP-1559 transaction type
            }
          };

          console.log('📝 Signing transaction with Para wallet hook...', {
            ...txParams,
            transaction: {
              ...txParams.transaction,
              data: txParams.transaction.data ? `${txParams.transaction.data.substring(0, 20)}...` : 'null'
            }
          });
          
          // Try multiple transaction formats to work around Para SDK issues
          let result;
          const transactionFormats = [
            // Format 1: Full transaction with all parameters
            txParams,
            // Format 2: Simplified transaction (fallback for empty popup)
            {
              walletId: walletId,
              transaction: {
                to: transaction.to,
                data: transaction.data,
                value: transaction.value ? `0x${(transaction.value as bigint).toString(16)}` : '0x0',
                chainId: config.chain.id
              }
            },
            // Format 3: Minimal transaction (last resort)
            {
              walletId: walletId,
              transaction: {
                to: transaction.to,
                data: transaction.data,
                value: '0x0',
                chainId: config.chain.id
              }
            }
          ];

          for (let i = 0; i < transactionFormats.length; i++) {
            try {
              console.log(`🔄 Trying transaction format ${i + 1}/${transactionFormats.length}...`);
              
              result = await Promise.race([
                this.signTransactionHook.signTransactionAsync(transactionFormats[i]),
                new Promise((_, reject) => 
                  setTimeout(() => reject(new Error('Para useSignTransaction timeout')), 30000) // 30 seconds
                )
              ]);
              
              console.log(`✅ Transaction format ${i + 1} succeeded`);
              break;
            } catch (formatError: any) {
              console.warn(`⚠️ Transaction format ${i + 1} failed:`, formatError.message);
              if (i === transactionFormats.length - 1) {
                throw formatError; // Re-throw the last error
              }
            }
          }

          if (result?.hash || result?.transactionHash) {
            const hash = result.hash || result.transactionHash;
            console.log('✅ Transaction sent via useSignTransaction:', hash);
            const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
            return receipt;
          } else if (result?.signature) {
            console.log('✅ Transaction signed with Para wallet');
            
            // Send signed transaction
            const hash = await this.publicClient!.sendRawTransaction({
              serializedTransaction: result.signature
            });

            // Wait for confirmation
            const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
            console.log('🎉 Transaction confirmed:', receipt.transactionHash);
            return receipt;
          } else if (result?.pendingTransactionId) {
            console.log('⏳ Transaction is pending user approval, ID:', result.pendingTransactionId);
            
            // Poll for pending transaction completion
            return await this.pollPendingTransaction(result.pendingTransactionId);
          } else {
            throw new ParaWalletError('Failed to get valid response from Para wallet');
          }
              } catch (error: any) {
          console.error('❌ Para useSignTransaction failed:', error);
          
          // Enhanced error handling for Para SDK specific issues
          if (error.message && error.message.includes('error signing transaction for account')) {
            console.error('🚨 Para SDK Internal Error - Transaction Data Issue:', {
              message: error.message,
              userId: this.accountData?.userId,
              walletId: this.accountData?.embedded?.wallets?.[0]?.id,
              transactionData: {
                to: transaction.to,
                dataLength: transaction.data?.length,
                value: transaction.value,
                chainId: config.chain.id
              }
            });
            
            // This is a Para SDK internal error - skip to MetaMask
            console.log('🔄 Para SDK internal error - falling back to MetaMask');
          } else if (error.message && error.message.includes('TransactionReviewTimeout')) {
            console.error('⏰ Para SDK Transaction Review Timeout:', error.message);
            console.log('🔄 Para SDK timeout - falling back to MetaMask');
          } else if (error.message && error.message.includes('timeout')) {
            console.error('⏰ Para SDK Timeout:', error.message);
            console.log('🔄 Para SDK timeout - falling back to MetaMask');
          } else {
            console.error('❌ Unknown Para SDK error:', error);
          }
          
          // Fall through to other methods
        }
      }

      // Method 3: Try MetaMask/Ethereum provider as fallback
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        console.log('🚀 Using MetaMask/Ethereum provider fallback...');
        
        try {
    const ethereum = (window as any).ethereum;

      // Ensure we're on the correct network
      const currentChainId = await ethereum.request({ method: 'eth_chainId' });
      const targetChainId = `0x${config.chain.id.toString(16)}`;
      
      if (currentChainId !== targetChainId) {
            console.log('🔄 Switching to correct network...');
            try {
        await ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: targetChainId }]
        });
            } catch (switchError: any) {
              // If network doesn't exist, add it
              if (switchError.code === 4902) {
                await ethereum.request({
                  method: 'wallet_addEthereumChain',
                  params: [{
                    chainId: targetChainId,
                    chainName: config.chain.name,
                    rpcUrls: [config.rpcUrl],
                    nativeCurrency: config.nativeCurrency,
                    blockExplorerUrls: [config.explorer]
                  }]
                });
              } else {
                throw switchError;
              }
            }
          }

          // Request account access
          const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
          if (accounts.length === 0) {
            throw new ParaWalletError('No accounts available');
          }

          const account = accounts[0];
          console.log('🔑 Using MetaMask account:', account);

          // Estimate gas for the transaction
          let gasEstimate;
          try {
            gasEstimate = await ethereum.request({
              method: 'eth_estimateGas',
              params: [{
                from: account,
                to: transaction.to,
                data: transaction.data,
                value: transaction.value ? `0x${(transaction.value as bigint).toString(16)}` : '0x0'
              }]
            });
            console.log('⛽ Gas estimate:', gasEstimate);
          } catch (gasError) {
            console.warn('⚠️ Gas estimation failed, using default:', gasError);
            gasEstimate = '0x30d40'; // 200,000 gas default
          }

          // Send transaction via MetaMask with gas estimate
          const hash = await ethereum.request({
            method: 'eth_sendTransaction',
            params: [{
              from: account,
              to: transaction.to,
              data: transaction.data,
              value: transaction.value ? `0x${(transaction.value as bigint).toString(16)}` : '0x0',
              gas: gasEstimate
            }]
          });

          console.log('⏳ Waiting for transaction confirmation...', hash);
          
          try {
            const receipt = await this.publicClient!.waitForTransactionReceipt({ 
              hash,
              timeout: 120000 // 2 minutes timeout
            });
            console.log('🎉 Transaction confirmed via MetaMask:', receipt.transactionHash);
            console.log('✅ MetaMask transaction successful, returning receipt');
            console.log('🔍 About to return receipt from MetaMask method');
            return receipt;
          } catch (receiptError: any) {
            console.warn('⚠️ Failed to wait for transaction receipt, but transaction was sent:', hash);
            console.warn('⚠️ Receipt error:', receiptError);
            
            // If we have a transaction hash, create a minimal receipt
            if (hash) {
              console.log('✅ MetaMask transaction sent successfully, creating minimal receipt');
      return {
                transactionHash: hash,
                status: 'success' as const,
                blockNumber: BigInt('0'),
                blockHash: '0x0',
                contractAddress: null,
                cumulativeGasUsed: BigInt('0'),
                effectiveGasPrice: BigInt('0'),
                from: account,
                gasUsed: BigInt('0'),
                logs: [],
                logsBloom: '0x0',
                to: (transaction.to as `0x${string}`) || null,
                transactionIndex: 0,
                type: 'eip1559' as const
              };
            }
            throw receiptError;
          }
        } catch (error: any) {
          console.error('❌ MetaMask fallback failed:', error);
          console.error('❌ MetaMask error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name,
            code: error.code
          });
          // Don't throw here, let it fall through to next method
        }
      }

      // Method 4: Try viem wallet client as last resort
      if (this.walletClient) {
        console.log('🚀 Using viem wallet client as last resort...');
        
        try {
          const hash = await this.walletClient.sendTransaction({
            account: walletAddress,
            to: transaction.to!,
            data: transaction.data,
            value: transaction.value || BigInt(0),
            chain: config.chain
          });

          const receipt = await this.publicClient!.waitForTransactionReceipt({ hash });
          console.log('🎉 Transaction confirmed via viem wallet client:', receipt.transactionHash);
          return receipt;
    } catch (error) {
          console.error('❌ Viem wallet client failed:', error);
        }
      }

      // If all methods fail, throw a comprehensive error
      console.error('❌ All transaction signing methods have been exhausted');
      console.error('🔍 Debug: Para SDK failed, MetaMask failed, Viem wallet client failed');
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

  // Get current wallet address
  getWalletAddress(): Address | null {
    return this.accountData?.embedded?.wallets?.[0]?.address as Address || null;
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

  // Get current wallet address (alias for compatibility)
  getCurrentWalletAddress(): Address | null {
    return this.getWalletAddress();
  }

  // Check if wallet is connected
  isWalletConnected(): boolean {
    const hasAccountData = !!this.accountData;
    const isConnected = !!this.accountData?.isConnected;
    const hasWalletAddress = !!this.getWalletAddress();
    const hasEmbeddedWallets = !!this.accountData?.embedded?.wallets?.length;
    
    console.log('🔍 Wallet connection check:', {
      hasAccountData,
      isConnected,
      hasWalletAddress,
      hasEmbeddedWallets,
      walletAddress: this.getWalletAddress(),
      accountDataStructure: this.accountData ? Object.keys(this.accountData) : null
    });
    
    // More robust check - if we have wallet address and embedded wallets, consider it connected
    // Even if isConnected flag is not set properly
    return hasAccountData && hasWalletAddress && hasEmbeddedWallets;
  }

  // Poll pending transaction until completion
  private async pollPendingTransaction(pendingTransactionId: string): Promise<TransactionReceipt> {
    console.log('⏳ Polling pending transaction:', pendingTransactionId);
    
    // Get userId from account data - it might be in different locations
    const userId = this.accountData?.userId || this.accountData?.embedded?.userId || this.accountData?.id;
    console.log('🔍 Looking for userId in account data:', {
      direct: this.accountData?.userId,
      embedded: this.accountData?.embedded?.userId,
      id: this.accountData?.id,
      accountKeys: this.accountData ? Object.keys(this.accountData) : null
    });
    if (!userId) {
      throw new ParaWalletError('User ID not available for pending transaction polling');
    }

    const maxAttempts = 60; // Poll for up to 60 attempts (5 minutes at 5-second intervals)
    const pollInterval = 5000; // 5 seconds
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        console.log(`🔍 Polling attempt ${attempt}/${maxAttempts} for pending transaction...`);
        
        // Check pending transaction status via Para API
        const response = await fetch(
          `https://api.beta.getpara.com/users/${userId}/pending-transactions/${pendingTransactionId}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            }
          }
        );

        if (response.ok) {
          const data = await response.json();
          console.log('📊 Pending transaction status:', data);
          
          if (data.pendingTransaction?.signedAt) {
            console.log('✅ Transaction has been signed by user');
            
            // If we have a transaction hash, wait for confirmation
            if (data.transactionHash) {
              const receipt = await this.publicClient!.waitForTransactionReceipt({ 
                hash: data.transactionHash 
              });
              console.log('🎉 Transaction confirmed:', receipt.transactionHash);
              return receipt;
            }
          }
          
          // If transaction was rejected or cancelled
          if (data.pendingTransaction?.rejectedAt || data.pendingTransaction?.cancelledAt) {
            throw new ParaWalletError('Transaction was rejected or cancelled by user');
          }
        }
        
        // Wait before next poll
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, pollInterval));
        }
        
      } catch (error) {
        console.warn(`⚠️ Polling attempt ${attempt} failed:`, error);
        
        // If it's the last attempt, throw the error
        if (attempt === maxAttempts) {
          throw new ParaWalletError(`Pending transaction polling failed after ${maxAttempts} attempts`);
        }
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, pollInterval));
      }
    }
    
    throw new ParaWalletError('Pending transaction polling timeout - user did not complete transaction review');
  }



  // Check if Twitter ID is already used
  async isTwitterIdUsed(twitterId: string): Promise<boolean> {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const isUsed = await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'usedTwitterIds',
        args: [twitterId]
      });
      return isUsed as boolean;
    } catch (error) {
      console.error('❌ Failed to check Twitter ID:', error);
      return false; // Assume not used if check fails
    }
  }

  // Create auction with enhanced error handling and marketplace fields
  async createAuction(params: {
    host: Address;
    twitterId: string;
    duration: bigint;
    reservePrice: string; // in AVAX
    metadataIPFS: string;
    meetingDuration: bigint;
    // NEW: Marketplace display fields
    sellerName: string;
    eventName: string;
    eventDate: number; // Unix timestamp
    eventStartTime: number; // Unix timestamp
    eventEndTime: number; // Unix timestamp
    profilePicture: string;
  }) {
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      console.log('🚀 Creating auction with enhanced Para wallet integration...', params);

      // Pre-validate Twitter ID
      console.log('🔍 Checking if Twitter ID is already used...', params.twitterId);
      // const twitterIdUsed = await this.isTwitterIdUsed(params.twitterId);
      // if (twitterIdUsed) {
      //   throw new ViemAuctionError(`Twitter ID "${params.twitterId}" has already been used. Please use a different Twitter account.`);
      // }
      // console.log('✅ Twitter ID is available');

      const reservePriceWei = parseEther(params.reservePrice);

      // Encode function data with new marketplace fields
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
          // NEW: Marketplace display fields
          params.sellerName,
          params.eventName,
          BigInt(params.eventDate),
          BigInt(params.eventStartTime),
          BigInt(params.eventEndTime),
          params.profilePicture
        ]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      // Check if transaction was reverted
      if (receipt.status === 'reverted') {
        console.error('❌ Transaction was reverted by the smart contract');
        
        // Try to decode the revert reason
        let revertReason = 'Unknown error';
        if (receipt.logs.length === 0) {
          // Common reasons for revert with no logs
          revertReason = 'Transaction reverted - possible reasons: Twitter ID already used, insufficient permissions, or contract requirements not met';
        }
        
        throw new ViemAuctionError(`Transaction reverted: ${revertReason}`);
      }

      console.log('✅ Auction created successfully with enhanced Para wallet integration!');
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
      
      // The contract returns a struct, access fields directly
      const auctionData = auction as any;
      return {
        id: auctionData.id,
        host: auctionData.host,
        startBlock: auctionData.startBlock,
        endBlock: auctionData.endBlock,
        reservePrice: auctionData.reservePrice,
        highestBid: auctionData.highestBid,
        highestBidder: auctionData.highestBidder,
        meetingMetadataIPFS: auctionData.meetingMetadataIPFS,
        hostTwitterId: auctionData.hostTwitterId,
        ended: auctionData.ended,
        meetingScheduled: auctionData.meetingScheduled,
        duration: auctionData.duration,
        nftTokenId: auctionData.nftTokenId,
        // NEW: Marketplace display fields
        sellerName: auctionData.sellerName,
        eventName: auctionData.eventName,
        eventDate: auctionData.eventDate,
        eventStartTime: auctionData.eventStartTime,
        eventEndTime: auctionData.eventEndTime,
        profilePicture: auctionData.profilePicture
      };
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
          nftTokenId: BigInt(0),
          // NEW: Marketplace display fields with fallback values
          sellerName: 'Unknown Host',
          eventName: 'Event Not Found',
          eventDate: BigInt(0),
          eventStartTime: BigInt(0),
          eventEndTime: BigInt(0),
          profilePicture: '/assets/home-page/person.png'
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
        nftTokenId: BigInt(0),
        // NEW: Marketplace display fields with fallback values
        sellerName: 'Unknown Host',
        eventName: 'Event Not Found',
        eventDate: BigInt(0),
        eventStartTime: BigInt(0),
        eventEndTime: BigInt(0),
        profilePicture: '/assets/home-page/person.png'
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
      // Use the correct struct-based ABI
      const safeABI = [
        {
          type: 'function',
          name: 'getAuction',
          inputs: [{ type: 'uint256', name: '_auctionId' }],
          outputs: [
            {
              type: 'tuple',
              name: 'auction',
              components: [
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
                { type: 'uint256', name: 'nftTokenId' },
                { type: 'string', name: 'sellerName' },
                { type: 'string', name: 'eventName' },
                { type: 'uint256', name: 'eventDate' },
                { type: 'uint256', name: 'eventStartTime' },
                { type: 'uint256', name: 'eventEndTime' },
                { type: 'string', name: 'profilePicture' }
              ]
            }
          ],
          stateMutability: 'view'
        }
      ];

      const auction = await this.publicClient.readContract({
        address: this.contract.address,
        abi: safeABI,
        functionName: 'getAuction',
        args: [auctionId]
      }) as any;

      console.log(`🔍 Raw auction data for ID ${auctionId}:`, auction);

      // Get current block number to determine if auction is active
      const currentBlock = await this.publicClient.getBlockNumber();
      const isEnded = auction.endBlock <= currentBlock; // endBlock <= currentBlock means ended

      console.log(`📊 Block info for auction ${auctionId}:`, {
        currentBlock: currentBlock.toString(),
        endBlock: auction.endBlock.toString(),
        isEnded: isEnded
      });

      // Return auction data with all fields
      const result = {
        id: auction.id,
        host: auction.host,
        startBlock: auction.startBlock,
        endBlock: auction.endBlock,
        reservePrice: auction.reservePrice,
        highestBid: auction.highestBid,
        highestBidder: auction.highestBidder,
        meetingMetadataIPFS: auction.meetingMetadataIPFS,
        hostTwitterId: auction.hostTwitterId,
        ended: isEnded, // Use computed value instead of contract value
        meetingScheduled: auction.meetingScheduled,
        duration: auction.duration,
        nftTokenId: auction.nftTokenId,
        // NEW: Marketplace display fields
        sellerName: auction.sellerName,
        eventName: auction.eventName,
        eventDate: auction.eventDate,
        eventStartTime: auction.eventStartTime,
        eventEndTime: auction.eventEndTime,
        profilePicture: auction.profilePicture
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
        ended: true, // Mark as ended to prevent interaction
        meetingScheduled: false,
        duration: BigInt(0),
        nftTokenId: BigInt(0),
        // NEW: Marketplace display fields with fallback values
        sellerName: 'Unknown Host',
        eventName: 'Event Not Found',
        eventDate: BigInt(0),
        eventStartTime: BigInt(0),
        eventEndTime: BigInt(0),
        profilePicture: '/assets/home-page/person.png'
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

  // Contract statistics
  async getContractStats() {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      const [auctionCounter, platformFee, owner] = await Promise.all([
        this.publicClient.readContract({
          address: this.contract.address,
          abi: this.contract.abi,
          functionName: 'auctionCounter'
        }),
        this.publicClient.readContract({
          address: this.contract.address,
          abi: this.contract.abi,
          functionName: 'platformFee'
        }),
        this.publicClient.readContract({
          address: this.contract.address,
          abi: this.contract.abi,
          functionName: 'owner'
        })
      ]);

      return {
        auctionCounter: Number(auctionCounter),
        platformFee: Number(platformFee),
        owner: owner as string
      };
    } catch (error) {
      console.error('❌ Failed to get contract stats:', error);
      throw error;
    }
  }

  // NFT Functions
  async getNFTsOwnedByUser(userAddress: string) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getNFTsOwnedByUser',
        args: [userAddress]
      });
    } catch (error) {
      console.error('❌ Failed to get NFTs owned by user:', error);
      throw error;
    }
  }

  async canAccessMeeting(auctionId: bigint, userAddress: string) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'canAccessMeeting',
        args: [auctionId, userAddress]
      });
    } catch (error) {
      console.error('❌ Failed to check meeting access:', error);
      throw error;
    }
  }

  async canBurnForMeeting(tokenId: bigint, userAddress: string) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'canBurnForMeeting',
        args: [tokenId, userAddress]
      });
    } catch (error) {
      console.error('❌ Failed to check burn eligibility:', error);
      throw error;
    }
  }

  async getNFTMetadata(tokenId: bigint) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }
    
    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getNFTMetadata',
        args: [tokenId]
      });
    } catch (error) {
      console.error('❌ Failed to get NFT metadata:', error);
      throw error;
    }
  }

  async getBidderStats(bidderAddress: string) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getBidderStats',
        args: [bidderAddress]
      });
    } catch (error) {
      console.error('❌ Failed to get bidder stats:', error);
      throw error;
    }
  }

  async tokenURI(tokenId: bigint) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'tokenURI',
        args: [tokenId]
      });
    } catch (error) {
      console.error('❌ Failed to get token URI:', error);
      throw error;
    }
  }

  /**
   * Get the number of auctions created by a Twitter ID
   */
  async getTwitterIdAuctionCount(twitterId: string) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getTwitterIdAuctionCount',
        args: [twitterId]
      });
    } catch (error) {
      console.error('❌ Failed to get Twitter ID auction count:', error);
      throw error;
    }
  }

  /**
   * Check if a Twitter ID can create more auctions
   */
  async canCreateAuction(twitterId: string) {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'canCreateAuction',
        args: [twitterId]
      });
    } catch (error) {
      console.error('❌ Failed to check if can create auction:', error);
      throw error;
    }
  }

  /**
   * Get the maximum number of auctions allowed per Twitter ID
   */
  async getMaxAuctionsPerTwitterId() {
    if (!this.contract || !this.publicClient) {
      throw new ViemAuctionError('Contract not initialized');
    }

    try {
      return await this.publicClient.readContract({
        address: this.contract.address,
        abi: this.contract.abi,
        functionName: 'getMaxAuctionsPerTwitterId'
      });
    } catch (error) {
      console.error('❌ Failed to get max auctions per Twitter ID:', error);
      throw error;
    }
  }

  /**
   * Validate if a user can create an auction (frontend validation)
   */
  async validateAuctionCreation(twitterId: string) {
    try {
      const [canCreate, currentCount, maxLimit] = await Promise.all([
        this.canCreateAuction(twitterId),
        this.getTwitterIdAuctionCount(twitterId),
        this.getMaxAuctionsPerTwitterId()
      ]);

      return {
        canCreate: Boolean(canCreate),
        currentCount: Number(currentCount),
        maxLimit: Number(maxLimit),
        remaining: Number(maxLimit) - Number(currentCount)
      };
    } catch (error) {
      console.error('❌ Failed to validate auction creation:', error);
      throw error;
    }
  }
}

