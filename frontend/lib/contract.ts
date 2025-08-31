import { ethers } from 'ethers';
import { createWalletClient, custom, formatEther, parseEther, createPublicClient, http } from 'viem';
import { avalancheFuji, avalanche } from 'viem/chains';
import { useSignTransaction } from '@getpara/react-sdk';

// Transaction encoding function for Para wallet (as per documentation)
function encodeTransaction(tx: any): string {
  // Create the transaction array for RLP encoding (EIP-155 format)
  const txArray = [
    tx.nonce,
    tx.gasPrice,
    tx.gasLimit,
    tx.to,
    tx.value,
    tx.data,
    tx.chainId,
    "0x", // r (empty for unsigned transaction)
    "0x"  // s (empty for unsigned transaction)
  ];
  
  // RLP encode the transaction
  return ethers.utils.RLP.encode(txArray);
}

// Contract configuration
export const CONTRACT_CONFIG = {
  FUJI: {
    address: '0xceBD87246e91C7D70C82D5aE5C196a0028543933',
    chainId: 43113,
    rpcUrl: 'https://api.avax-test.network/ext/bc/C/rpc',
    explorer: 'https://testnet.snowtrace.io'
  },
  AVALANCHE: {
    address: '', // Will be set after mainnet deployment
    chainId: 43114,
    rpcUrl: 'https://api.avax.network/ext/bc/C/rpc',
    explorer: 'https://snowtrace.io'
  }
};

// Contract ABI (simplified for frontend)
export const CONTRACT_ABI = [
  // Events
  "event AuctionCreated(uint256 indexed auctionId, address indexed host, string twitterId, uint256 reservePrice, uint256 endBlock, string metadataIPFS)",
  "event BidPlaced(uint256 indexed auctionId, address indexed bidder, uint256 amount, uint256 newEndBlock)",
  "event AuctionEnded(uint256 indexed auctionId, address indexed winner, address indexed host, uint256 winningBid)",
  "event MeetingScheduled(uint256 indexed auctionId, string meetingAccessHash)",
  "event FundsWithdrawn(uint256 indexed auctionId, address indexed recipient, uint256 amount)",
  
  // View functions
  "function getAuction(uint256 _auctionId) external view returns (tuple(uint256 id, address host, uint256 startBlock, uint256 endBlock, uint256 reservePrice, uint256 highestBid, address highestBidder, string meetingMetadataIPFS, string hostTwitterId, bool ended, bool meetingScheduled, uint256 duration, uint256 nftTokenId))",
  "function getActiveAuctions(uint256 _limit) external view returns (uint256[])",
  "function getPendingReturn(uint256 _auctionId, address _bidder) external view returns (uint256)",
  "function auctionCounter() external view returns (uint256)",
  "function platformFee() external view returns (uint256)",
  "function owner() external view returns (address)",
  "function getNFTsOwnedByUser(address _user) external view returns (uint256[], uint256[])",
  "function canAccessMeeting(uint256 _auctionId, address _user) external view returns (bool)",
  "function canBurnForMeeting(uint256 _tokenId, address _user) external view returns (bool)",
  "function getNFTMetadata(uint256 tokenId) external view returns (tuple(uint256 auctionId, address host, string hostTwitterId, string meetingMetadataIPFS, uint256 meetingDuration, uint256 mintTimestamp))",
  "function tokenURI(uint256 tokenId) external view returns (string)",
  "function getBidderStats(address _bidder) external view returns (tuple(uint128 totalBids, uint64 bidCount, uint64 lastBidBlock))",
  
  // State-changing functions
  "function createAuction(address _host, string memory _twitterId, uint256 _duration, uint256 _reservePrice, string memory _metadataIPFS, uint256 _meetingDuration) external returns (uint256)",
  "function placeBid(uint256 _auctionId) external payable",
  "function endAuction(uint256 _auctionId) external",
  "function scheduleMeeting(uint256 _auctionId, string memory _meetingAccessHash) external",
  "function withdrawBid(uint256 _auctionId) external",
  "function burnNFTForMeeting(uint256 _tokenId) external returns (uint256)",
  
  // Events
  "event NFTBurnedForMeeting(uint256 indexed tokenId, uint256 indexed auctionId, address indexed user)",
  "event NFTTransferred(uint256 indexed tokenId, address indexed from, address indexed to, uint256 auctionId)"
];

// Custom error for Para wallet not connected
export class ParaWalletNotConnectedError extends Error {
  constructor() {
    super('Para wallet is not connected. Please login with Twitter to continue.');
    this.name = 'ParaWalletNotConnectedError';
  }
}

// Contract service class for Para SDK 2.0.0-alpha.50 with Pure Para Wallet Transaction Signing
export class MeetingAuctionService {
  private network: 'FUJI' | 'AVALANCHE' = 'FUJI';
  private contract: ethers.Contract | null = null;
  private accountData: any = null;
  private provider: ethers.providers.JsonRpcProvider | null = null;
  private signTransactionHook: any = null;

  constructor(network: 'FUJI' | 'AVALANCHE' = 'FUJI') {
    this.network = network;
  }

  // Initialize contract service with Para wallet account data and direct transaction capability
  async initialize(accountData: any, signTransactionHook?: any) {
    try {
      // Validate account data
      if (!this.validateAccountData(accountData)) {
        throw new ParaWalletNotConnectedError();
      }

      this.accountData = accountData;
      this.signTransactionHook = signTransactionHook;
      
      // Create contract instance for read operations
      const config = CONTRACT_CONFIG[this.network];
      
      // Create JSON RPC provider for read operations
      this.provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
      
      // Create contract with provider for read operations
      this.contract = new ethers.Contract(config.address, CONTRACT_ABI, this.provider);

      console.log('✅ Contract initialized with Para wallet');
      console.log(`📋 Contract address: ${config.address}`);
      console.log(`👤 Para wallet: ${accountData.embedded.wallets[0].address}`);
      console.log('🔐 Para wallet transaction signing ready');
      
      return true;
    } catch (error) {
      if (error instanceof ParaWalletNotConnectedError) {
        throw error;
      }
      console.error('❌ Failed to initialize with Para wallet:', error);
      throw new ParaWalletNotConnectedError();
    }
  }

  // Initialize contract service for read-only operations (no Para wallet required)
  async initializeReadOnly() {
    try {
      const config = CONTRACT_CONFIG[this.network];
      
      // Create JSON RPC provider for read operations
      this.provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
      
      // Create contract with provider for read operations only
      this.contract = new ethers.Contract(config.address, CONTRACT_ABI, this.provider);

      console.log('✅ Contract initialized for read-only operations');
      console.log(`📋 Contract address: ${config.address}`);
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize contract for read-only operations:', error);
      throw error;
    }
  }

  // Set the signTransaction hook for transaction signing
  setSignTransactionHook(hook: any) {
    this.signTransactionHook = hook;
    console.log('✅ SignTransaction hook set:', !!hook);
  }

  // Validate Para account data
  private validateAccountData(accountData: any): boolean {
    try {
      // Check if account data is provided and user is connected
      if (!accountData || !accountData.isConnected) {
        console.log('❌ Account not connected');
        return false;
      }

      // Check if user has embedded wallets
      if (!accountData.embedded?.wallets || accountData.embedded.wallets.length === 0) {
        console.log('❌ No embedded wallets found');
        return false;
      }

      // Get Para wallet address
      const walletAddress = accountData.embedded.wallets[0].address;
      if (!walletAddress) {
        console.log('❌ No wallet address found');
    return false;
      }

      console.log('✅ Account data validated successfully');
      return true;
    } catch (error) {
      console.error('❌ Error validating account data:', error);
      return false;
    }
  }

  // Centralized check method
  private ensureInitialized() {
    if (!this.contract || !this.accountData) {
      throw new ParaWalletNotConnectedError();
    }
  }

  // Get contract instance
  getContract() {
    return this.contract;
  }

  // Get network configuration
  getNetworkConfig() {
    return CONTRACT_CONFIG[this.network];
  }

  // Check if contract is initialized
  isInitialized() {
    return this.contract !== null && this.accountData !== null;
  }

  // Get current wallet address from Para account
  getCurrentWalletAddress(): string | null {
    if (this.accountData?.embedded?.wallets?.[0]?.address) {
      return this.accountData.embedded.wallets[0].address;
    }
    return null;
  }

  // Check if Para wallet is connected
  isParaWalletConnected(): boolean {
    return this.accountData?.isConnected === true && 
           this.accountData?.embedded?.wallets?.length > 0;
  }

  // Para wallet transaction status check
  isParaTransactionSigningAvailable(): boolean {
    // Check if Para wallet is connected
    if (!this.accountData?.isConnected || !this.accountData?.embedded?.wallets?.length) {
      return false;
    }

    // Check if we have the signTransaction hook (NEW METHOD!)
    if (this.signTransactionHook) {
      return true;
    }

    // Check what transaction APIs are actually available
    const paraInstance = this.getParaInstance();
    
    // Check for Para's direct transaction methods
    if (paraInstance && (paraInstance.transfer || paraInstance.request)) {
      return true;
    }

    // Check for injected Ethereum provider AND ensure it's connected to Para wallet
    if (typeof window !== 'undefined' && (window as any).ethereum) {
      // We need to verify the ethereum provider is actually connected to Para wallet
      // This will be checked dynamically during transaction
      return true;
    }

    // Para SDK alpha doesn't expose transaction APIs yet
    return false;
  }

  // Get Para client for transaction operations
  private getParaInstance() {
    // Try to get Para instance from global window
    if (typeof window !== 'undefined') {
      // Debug: Let's see what Para objects are actually available
      console.log('🔍 Available Para objects:', {
        para: (window as any).para,
        paraClient: (window as any).paraClient,
        getpara: (window as any).getpara,
        ethereum: (window as any).ethereum,
        paraProvider: (window as any).paraProvider
      });

      // Check for Para instance and log its methods
      if ((window as any).para) {
        const para = (window as any).para;
        console.log('🔍 Para instance methods:', Object.keys(para));
        return para;
      }

      // Check for Para client and log its methods
      if ((window as any).paraClient) {
        const paraClient = (window as any).paraClient;
        console.log('🔍 Para client methods:', Object.keys(paraClient));
        return paraClient;
      }

      // Check for getpara and log its methods
      if ((window as any).getpara) {
        const getpara = (window as any).getpara;
        console.log('🔍 GetPara methods:', Object.keys(getpara));
        return getpara;
      }
      
      console.log('🔍 No Para instance found');
    }
    return null;
  }

  // Check if Para wallet actually supports transactions in current SDK version
  private async checkParaTransactionSupport(): Promise<{supported: boolean, reason: string}> {
    const paraInstance = this.getParaInstance();
    const wallets = this.accountData?.embedded?.wallets;
    
    if (!wallets || wallets.length === 0) {
      return {supported: false, reason: 'No Para wallet found'};
    }

    // Check for Para's transaction capabilities
    if (paraInstance && paraInstance.transfer) {
      return {supported: true, reason: 'Para direct transfer method available'};
    }

    if (paraInstance && paraInstance.request) {
      return {supported: true, reason: 'Para EVM provider available'};
    }

    if (typeof window !== 'undefined' && (window as any).ethereum) {
      return {supported: true, reason: 'Ethereum provider available'};
    }

    return {
      supported: false, 
      reason: 'Para wallet SDK 2.0.0-alpha.50 does not expose transaction signing APIs yet'
    };
  }

  // Send transaction using Para wallet's available methods
  private async sendTransactionWithPara(txData: any): Promise<string> {
    const userWallet = this.accountData?.embedded?.wallets?.[0];
    
    if (!userWallet) {
      throw new Error('No Para wallet found');
    }
    
    console.log('🔐 Sending transaction with Para wallet:', userWallet.address);
    console.log('📡 Transaction data:', {
      to: txData.to,
      data: txData.data?.slice(0, 66) + '...',
      value: txData.value || '0x0'
    });

    // Debug: Show current transaction signing capabilities
    console.log('🔍 Transaction signing capabilities:', {
      hasSignTransactionHook: !!this.signTransactionHook,
      hookMethods: this.signTransactionHook ? Object.keys(this.signTransactionHook) : [],
      paraInstance: !!this.getParaInstance(),
      paraMethods: this.getParaInstance() ? Object.keys(this.getParaInstance()) : [],
      ethereumProvider: typeof window !== 'undefined' ? !!(window as any).ethereum : false
    });

    // Debug: Show account data structure
    console.log('🔍 Account data structure:', {
      isConnected: this.accountData?.isConnected,
      hasEmbedded: !!this.accountData?.embedded,
      hasWallets: !!this.accountData?.embedded?.wallets,
      walletCount: this.accountData?.embedded?.wallets?.length,
      firstWallet: this.accountData?.embedded?.wallets?.[0] ? {
        id: this.accountData.embedded.wallets[0].id,
        address: this.accountData.embedded.wallets[0].address,
        type: this.accountData.embedded.wallets[0].type
      } : null
    });

    try {
      // PRODUCTION SOLUTION: Direct RPC transaction with Para wallet
      console.log('🚀 Using Para wallet direct RPC transaction...');
      
      // Get the current network configuration
      const config = CONTRACT_CONFIG[this.network];
      console.log('🌐 Network config:', {
        chainId: config.chainId,
        rpcUrl: config.rpcUrl,
        contractAddress: config.address
      });

      // Method 0: NEW! Try useSignTransaction hook (LATEST PARA SDK METHOD!)
      if (this.signTransactionHook) {
        console.log('🚀 Using Para useSignTransaction hook (LATEST METHOD!)...');
        
        try {
          // Get the wallet ID from the account data
          const walletId = this.accountData?.embedded?.wallets?.[0]?.id;
          
          if (!walletId) {
            console.log('❌ No wallet ID found in account data');
            throw new Error('Wallet ID not available');
          }

          console.log('🔑 Using wallet ID:', walletId);

          // Get current nonce from the network
          const nonce = await this.provider!.getTransactionCount(userWallet.address, 'pending');
          
          // Create transaction object for signing (exactly as Para documentation shows)
          const tx = {
            nonce: ethers.utils.hexlify(nonce),
            gasPrice: ethers.utils.parseUnits('25', 'gwei').toHexString(), // 25 gwei
            gasLimit: ethers.utils.hexlify(200000), // 200,000 gas limit
            to: txData.to,
            value: txData.value || '0x0',
            data: txData.data,
            chainId: config.chainId
          };

          console.log('📡 Transaction object for signing:', tx);

          // Use the encodeTransaction function as shown in Para documentation
          const rlpEncoded = encodeTransaction(tx);

          console.log('📡 RLP encoded transaction (base64):', Buffer.from(rlpEncoded).toString('base64'));

          // Use the signTransaction hook to sign the transaction
          // Try different approaches based on Para SDK documentation
          let result;
          
          try {
            // Approach 1: Exactly as Para documentation shows (with wallet ID)
            result = await this.signTransactionHook.signTransactionAsync({
              walletId: walletId,
              rlpEncodedTxBase64: Buffer.from(rlpEncoded).toString('base64')
            });
          } catch (walletIdError) {
            console.log('❌ Approach 1 failed (with wallet ID), trying approach 2...');
            
            try {
              // Approach 2: Without wallet ID (let Para auto-detect)
              result = await this.signTransactionHook.signTransactionAsync({
                rlpEncodedTxBase64: Buffer.from(rlpEncoded).toString('base64')
              });
            } catch (noWalletIdError) {
              console.log('❌ Approach 2 failed (without wallet ID), trying approach 3...');
              
              try {
                // Approach 3: Direct transaction object (fallback)
                result = await this.signTransactionHook.signTransactionAsync(tx);
              } catch (directError) {
                console.log('❌ Approach 3 failed (direct object), trying approach 4...');
                
                // Approach 4: Minimal parameters (fallback)
                result = await this.signTransactionHook.signTransactionAsync({
                  to: txData.to,
                  data: txData.data,
                  value: txData.value || '0x0'
                });
              }
            }
          }

          if (result && 'signature' in result) {
            console.log('✅ Para useSignTransaction successful:', result);
            return result.signature;
          } else {
            console.log('❌ Para useSignTransaction failed - no signature in result');
            throw new Error('Transaction signing failed - no signature returned');
          }
        } catch (signError: any) {
          console.error('🔥 REAL TRANSACTION ERROR (useSignTransaction):', {
            error: signError,
            message: signError.message,
            stack: signError.stack,
            details: signError.details,
            code: signError.code,
            reason: signError.reason,
            data: signError.data
          });
          console.log('❌ Para useSignTransaction failed, trying alternative methods...');
        }
      }

      // Method 0.5: Try Para instance directly if hook failed
      const paraInstanceDirect = this.getParaInstance();
      if (paraInstanceDirect && paraInstanceDirect.signTransaction) {
        console.log('🚀 Trying Para instance signTransaction method directly...');
        
        try {
          const walletId = this.accountData?.embedded?.wallets?.[0]?.id;
          
          if (walletId) {
            // Get current nonce from the network
            const nonce = await this.provider!.getTransactionCount(userWallet.address, 'pending');
            
            // Create transaction object for signing (exactly as Para documentation shows)
            const tx = {
              nonce: ethers.utils.hexlify(nonce),
              gasPrice: ethers.utils.parseUnits('25', 'gwei').toHexString(),
              gasLimit: ethers.utils.hexlify(200000),
              to: txData.to,
              value: txData.value || '0x0',
              data: txData.data,
              chainId: config.chainId
            };

            // Use the encodeTransaction function as shown in Para documentation
            const rlpEncoded = encodeTransaction(tx);

            const result = await paraInstanceDirect.signTransaction({
              walletId: walletId,
              rlpEncodedTxBase64: Buffer.from(rlpEncoded).toString('base64')
            });
            
            console.log('✅ Para instance signTransaction successful:', result);
            return result.signature || result;
          }
        } catch (paraInstanceError: any) {
          console.error('🔥 REAL TRANSACTION ERROR (Para Instance):', {
            error: paraInstanceError,
            message: paraInstanceError.message,
            stack: paraInstanceError.stack
          });
          console.log('❌ Para instance signTransaction failed, trying other methods...');
        }
      }

      // Method 1: Try Para's direct transfer method if available
      const paraInstance = this.getParaInstance();
      if (paraInstance && paraInstance.transfer) {
        console.log('📡 Using Para direct transfer method...');
        
        try {
          const result = await paraInstance.transfer({
            walletId: userWallet.id,
            to: txData.to,
            amount: txData.value || "0",
            chainId: config.chainId.toString(),
            rpcUrl: config.rpcUrl,
            data: txData.data
          });
          
          console.log('✅ Para direct transfer successful:', result);
          return result.transactionHash || result.hash || result.txHash;
        } catch (transferError: any) {
          console.error('🔥 REAL TRANSACTION ERROR (Para Transfer):', {
            error: transferError,
            message: transferError.message,
            stack: transferError.stack,
            details: transferError.details,
            code: transferError.code,
            reason: transferError.reason,
            data: transferError.data
          });
          console.log('❌ Para direct transfer failed, trying alternative methods...');
        }
      }

      // Method 2: Try Para's sendTransaction method
      if (paraInstance && paraInstance.sendTransaction) {
        console.log('📡 Using Para sendTransaction method...');
        
        try {
          const result = await paraInstance.sendTransaction({
            from: userWallet.address,
            to: txData.to,
            data: txData.data,
            value: txData.value || '0x0',
            chainId: config.chainId
          });
          
          console.log('✅ Para sendTransaction successful:', result);
          return result.transactionHash || result.hash || result.txHash;
        } catch (sendError: any) {
          console.error('🔥 REAL TRANSACTION ERROR (Para SendTransaction):', {
            error: sendError,
            message: sendError.message,
            stack: sendError.stack,
            details: sendError.details,
            code: sendError.code,
            reason: sendError.reason,
            data: sendError.data
          });
          console.log('❌ Para sendTransaction failed, trying alternative methods...');
        }
      }

      // Method 3: Try Para's request method for EVM compatibility
      if (paraInstance && paraInstance.request) {
        console.log('📡 Using Para request method for EVM compatibility...');
        
        try {
          const result = await paraInstance.request({
            method: 'eth_sendTransaction',
            params: [{
              from: userWallet.address,
              to: txData.to,
              data: txData.data,
              value: txData.value || '0x0',
              chainId: `0x${config.chainId.toString(16)}`
            }]
          });
          
          console.log('✅ Para request method successful:', result);
          return result.result || result;
        } catch (requestError: any) {
          console.error('🔥 REAL TRANSACTION ERROR (Para Request):', {
            error: requestError,
            message: requestError.message,
            stack: requestError.stack,
            details: requestError.details,
            code: requestError.code,
            reason: requestError.reason,
            data: requestError.data
          });
          console.log('❌ Para request method failed, trying alternative methods...');
        }
      }

      // Method 4: Try using Viem with Para wallet
      console.log('📡 Trying Viem integration with Para wallet...');
      
      try {
        const walletClient = createWalletClient({
          account: userWallet.address as `0x${string}`,
          chain: this.network === 'FUJI' ? avalancheFuji : avalanche,
          transport: custom({
            async request({ method, params }) {
              if (paraInstance && paraInstance.request) {
                return await paraInstance.request({ method, params });
              }
              throw new Error('Para request method not available');
            }
          })
        });

        const hash = await walletClient.sendTransaction({
          to: txData.to as `0x${string}`,
          data: txData.data as `0x${string}`,
          value: BigInt(txData.value || '0')
        });

        console.log('✅ Viem transaction successful:', hash);
        return hash;
      } catch (viemError: any) {
        console.error('🔥 REAL TRANSACTION ERROR (Viem Integration):', {
          error: viemError,
          message: viemError.message,
          stack: viemError.stack,
          details: viemError.details,
          code: viemError.code,
          reason: viemError.reason,
          data: viemError.data
        });
        console.log('❌ Viem integration failed, trying final method...');
      }

      // Method 5: Try ethers with injected ethereum provider (fallback)
      if (typeof window !== 'undefined' && (window as any).ethereum) {
        console.log('📡 Using injected Ethereum provider as fallback...');
        
        try {
          const provider = new ethers.providers.Web3Provider((window as any).ethereum);
          const accounts = await provider.listAccounts();
          
          if (accounts && accounts.length > 0) {
            const signer = provider.getSigner();
            const signerAddress = await signer.getAddress();
            
            if (signerAddress.toLowerCase() === userWallet.address.toLowerCase()) {
              const tx = await signer.sendTransaction({
                to: txData.to,
                data: txData.data,
                value: txData.value || '0x0'
              });
              
              console.log('✅ Ethereum provider transaction successful:', tx.hash);
              return tx.hash;
            }
          }
        } catch (ethereumError: any) {
          console.error('🔥 REAL TRANSACTION ERROR (Ethereum Provider):', {
            error: ethereumError,
            message: ethereumError.message,
            stack: ethereumError.stack,
            details: ethereumError.details,
            code: ethereumError.code,
            reason: ethereumError.reason,
            data: ethereumError.data
          });
          console.log('❌ Ethereum provider fallback failed');
        }
      }

      // If all methods fail, provide a comprehensive error
      console.error('❌ All transaction methods failed');
      throw new Error(
        '🚧 Para Wallet Transaction Methods Not Available\n\n' +
        'All attempted transaction methods have failed:\n' +
        '• Para useSignTransaction hook ❌\n' +
        '• Para direct transfer ❌\n' +
        '• Para sendTransaction ❌\n' +
        '• Para request method ❌\n' +
        '• Viem integration ❌\n' +
        '• Ethereum provider ❌\n\n' +
        'This indicates that the current Para SDK setup does not support transaction signing.\n\n' +
        '✅ Authentication: Working perfectly\n' +
        '❌ Transactions: Not yet supported\n\n' +
        'Please ensure useSignTransaction hook is properly passed to the contract service.'
      );

    } catch (error: any) {
      console.error('🔥 FINAL TRANSACTION ERROR (All Methods Failed):', {
        error: error,
        message: error.message,
        stack: error.stack,
        details: error.details,
        code: error.code,
        reason: error.reason,
        data: error.data,
        name: error.name,
        cause: error.cause
      });
      throw error;
    }
  }

  // Create a new auction using Para wallet transaction signing
  async createAuction(
    host: string,
    twitterId: string,
    duration: number,
    reservePrice: string,
    metadataIPFS: string,
    meetingDuration: number
  ) {
    this.ensureInitialized();
    
    console.log('🚀 Creating auction with Para wallet...');
    console.log('📋 Auction parameters:', {
      host,
      twitterId,
      duration,
      reservePrice: `${reservePrice} AVAX`,
      metadataIPFS,
      meetingDuration: `${meetingDuration} minutes`
    });
    
    // Check transaction support with detailed diagnostics
    const transactionSupported = this.isParaTransactionSigningAvailable();
    console.log('🔍 Transaction support check:', transactionSupported);
    
    if (!transactionSupported) {
      // Show what's actually available for debugging
      const paraInstance = this.getParaInstance();
      console.log('❌ Transaction not supported. Available APIs:', {
        paraInstanceExists: !!paraInstance,
        hasTransferMethod: !!(paraInstance?.transfer),
        hasRequestMethod: !!(paraInstance?.request),
        hasEthereumProvider: !!(typeof window !== 'undefined' && (window as any).ethereum),
        walletConnected: this.accountData?.isConnected,
        walletsAvailable: this.accountData?.embedded?.wallets?.length
      });
      
      throw new Error(
        '🚧 Para Wallet Transaction API Not Available\n\n' +
        'Para SDK 2.0.0-alpha.50 does not expose transaction signing APIs yet.\n' +
        'Transaction functionality will be available in a future SDK update.\n\n' +
        '✅ Para wallet authentication is working perfectly!\n' +
        '📧 Please contact Para support for transaction API availability timeline.\n\n' +
        '🔍 Current status: Authentication ✅ | Transactions ⏳ Coming Soon'
      );
    }
    
    // If we reach here, transaction support is available
    const reservePriceWei = ethers.utils.parseEther(reservePrice);
    
    try {
      // Prepare transaction data for Para wallet signing
      const contractInterface = new ethers.utils.Interface(CONTRACT_ABI);
      const txData = contractInterface.encodeFunctionData('createAuction', [
        host,
        twitterId,
        duration,
        reservePriceWei,
        metadataIPFS,
        meetingDuration
      ]);

      // Create transaction object for Para signing
      const transaction = {
        to: this.contract!.address,
        data: txData,
        value: '0x0'
      };

      console.log('📡 Sending transaction with Para wallet...');
      
      // Use Para wallet to sign and send transaction
      const txHash = await this.sendTransactionWithPara(transaction);
      
      console.log('✅ Transaction sent:', txHash);
      console.log('⏳ Waiting for confirmation...');
      
      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);
      
      console.log('🎉 Auction created successfully!', {
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed?.toString()
      });
      
      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to create auction:', error);
      throw error;
    }
  }

  // Place a bid using Para wallet transaction signing
  async placeBid(auctionId: number, bidAmount: string) {
    this.ensureInitialized();
    
    if (!this.isParaTransactionSigningAvailable()) {
      throw new Error('Para wallet not properly connected. Please login with Para wallet.');
    }
    
    const bidAmountWei = ethers.utils.parseEther(bidAmount);
    
    try {
      console.log('💰 Placing bid with Para wallet...');
      console.log('📋 Bid details:', {
        auctionId,
        bidAmount: `${bidAmount} AVAX`
      });
      
      // Prepare transaction data for Para wallet signing
      const contractInterface = new ethers.utils.Interface(CONTRACT_ABI);
      const txData = contractInterface.encodeFunctionData('placeBid', [auctionId]);

      // Create transaction object for Para signing
      const transaction = {
        to: this.contract!.address,
        data: txData,
        value: bidAmountWei.toHexString()
      };

      console.log('📡 Sending transaction with Para wallet...');
      
      // Use Para wallet to sign and send transaction
      const txHash = await this.sendTransactionWithPara(transaction);
      
      console.log('✅ Transaction sent:', txHash);
      console.log('⏳ Waiting for confirmation...');
      
      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);
      
      console.log('🎉 Bid placed successfully!', {
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed?.toString()
      });
      
      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to place bid:', error);
      throw error;
    }
  }

  // End auction using Para wallet transaction signing
  async endAuction(auctionId: number) {
    this.ensureInitialized();
    
    if (!this.isParaTransactionSigningAvailable()) {
      throw new Error('Para wallet not properly connected. Please login with Para wallet.');
    }
    
    try {
      console.log('🏁 Ending auction with Para wallet...');
      console.log('📋 Auction ID:', auctionId);
      
      // Prepare transaction data for Para wallet signing
      const contractInterface = new ethers.utils.Interface(CONTRACT_ABI);
      const txData = contractInterface.encodeFunctionData('endAuction', [auctionId]);

      // Create transaction object for Para signing
      const transaction = {
        to: this.contract!.address,
        data: txData,
        value: '0x0'
      };

      console.log('📡 Sending transaction with Para wallet...');
      
      // Use Para wallet to sign and send transaction
      const txHash = await this.sendTransactionWithPara(transaction);
      
      console.log('✅ Transaction sent:', txHash);
      console.log('⏳ Waiting for confirmation...');
      
      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);
      
      console.log('🎉 Auction ended successfully!', {
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed?.toString()
      });
      
      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to end auction:', error);
      throw error;
    }
  }

  // Get auction details (read-only, no wallet needed)
  async getAuction(auctionId: number) {
    this.ensureInitialized();
    return await this.contract!.getAuction(auctionId);
  }

  // Get active auctions (read-only, no wallet needed)
  async getActiveAuctions(limit: number = 0) {
    this.ensureInitialized();
    return await this.contract!.getActiveAuctions(limit);
  }

  // Get pending returns for a bidder (read-only, no wallet needed)
  async getPendingReturn(auctionId: number, bidder: string) {
    this.ensureInitialized();
    return await this.contract!.getPendingReturn(auctionId, bidder);
  }

  // Withdraw bid using Para wallet transaction signing
  async withdrawBid(auctionId: number) {
    this.ensureInitialized();
    
    if (!this.isParaTransactionSigningAvailable()) {
      throw new Error('Para wallet not properly connected. Please login with Para wallet.');
    }
    
    try {
      console.log('💸 Withdrawing bid with Para wallet...');
      console.log('📋 Auction ID:', auctionId);
      
      // Prepare transaction data for Para wallet signing
      const contractInterface = new ethers.utils.Interface(CONTRACT_ABI);
      const txData = contractInterface.encodeFunctionData('withdrawBid', [auctionId]);

      // Create transaction object for Para signing
      const transaction = {
        to: this.contract!.address,
        data: txData,
        value: '0x0'
      };

      console.log('📡 Sending transaction with Para wallet...');
      
      // Use Para wallet to sign and send transaction
      const txHash = await this.sendTransactionWithPara(transaction);
      
      console.log('✅ Transaction sent:', txHash);
      console.log('⏳ Waiting for confirmation...');
      
      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);
      
      console.log('🎉 Bid withdrawn successfully!', {
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed?.toString()
      });
      
      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to withdraw bid:', error);
      throw error;
    }
  }

  // Get contract statistics (read-only, no wallet needed)
  async getContractStats() {
    this.ensureInitialized();
    
    const [auctionCounter, platformFee, owner] = await Promise.all([
      this.contract!.auctionCounter(),
      this.contract!.platformFee(),
      this.contract!.owner()
    ]);
    
    return {
      auctionCounter: auctionCounter.toNumber(),
      platformFee: platformFee.toNumber(),
      owner
    };
  }

  // NFT Functions (read-only, no wallet needed)
  async getNFTsOwnedByUser(userAddress: string) {
    this.ensureInitialized();
    return await this.contract!.getNFTsOwnedByUser(userAddress);
  }

  async canAccessMeeting(auctionId: number, userAddress: string) {
    this.ensureInitialized();
    return await this.contract!.canAccessMeeting(auctionId, userAddress);
  }

  async canBurnForMeeting(tokenId: number, userAddress: string) {
    this.ensureInitialized();
    return await this.contract!.canBurnForMeeting(tokenId, userAddress);
  }

  async getNFTMetadata(tokenId: number) {
    this.ensureInitialized();
    return await this.contract!.getNFTMetadata(tokenId);
  }

  // Burn NFT for meeting using Para wallet transaction signing
  async burnNFTForMeeting(tokenId: number) {
    this.ensureInitialized();
    
    if (!this.isParaTransactionSigningAvailable()) {
      throw new Error('Para wallet not properly connected. Please login with Para wallet.');
    }
    
    try {
      console.log('🔥 Burning NFT for meeting with Para wallet...');
      console.log('📋 Token ID:', tokenId);
      
      // Prepare transaction data for Para wallet signing
      const contractInterface = new ethers.utils.Interface(CONTRACT_ABI);
      const txData = contractInterface.encodeFunctionData('burnNFTForMeeting', [tokenId]);

      // Create transaction object for Para signing
      const transaction = {
        to: this.contract!.address,
        data: txData,
        value: '0x0'
      };

      console.log('📡 Sending transaction with Para wallet...');
      
      // Use Para wallet to sign and send transaction
      const txHash = await this.sendTransactionWithPara(transaction);
      
      console.log('✅ Transaction sent:', txHash);
      console.log('⏳ Waiting for confirmation...');
      
      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);
      
      console.log('🎉 NFT burned successfully!', {
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed?.toString()
      });
      
      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to burn NFT for meeting:', error);
      throw error;
    }
  }

  async getBidderStats(bidderAddress: string) {
    this.ensureInitialized();
    return await this.contract!.getBidderStats(bidderAddress);
  }

  // Schedule meeting using Para wallet transaction signing
  async scheduleMeeting(auctionId: number, meetingAccessHash: string) {
    this.ensureInitialized();
    
    if (!this.isParaTransactionSigningAvailable()) {
      throw new Error('Para wallet not properly connected. Please login with Para wallet.');
    }
    
    try {
      console.log('📅 Scheduling meeting with Para wallet...');
      console.log('📋 Meeting details:', {
        auctionId,
        meetingAccessHash
      });
      
      // Prepare transaction data for Para wallet signing
      const contractInterface = new ethers.utils.Interface(CONTRACT_ABI);
      const txData = contractInterface.encodeFunctionData('scheduleMeeting', [auctionId, meetingAccessHash]);

      // Create transaction object for Para signing
      const transaction = {
        to: this.contract!.address,
        data: txData,
        value: '0x0'
      };

      console.log('📡 Sending transaction with Para wallet...');
      
      // Use Para wallet to sign and send transaction
      const txHash = await this.sendTransactionWithPara(transaction);
      
      console.log('✅ Transaction sent:', txHash);
      console.log('⏳ Waiting for confirmation...');
      
      // Wait for transaction confirmation
      const receipt = await this.provider!.waitForTransaction(txHash);
      
      console.log('🎉 Meeting scheduled successfully!', {
        transactionHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed?.toString()
      });
      
      return receipt;
    } catch (error: any) {
      console.error('❌ Failed to schedule meeting:', error);
      throw error;
    }
  }

  // Get NFT token URI (read-only, no wallet needed)
  async tokenURI(tokenId: number) {
    this.ensureInitialized();
    return await this.contract!.tokenURI(tokenId);
  }
}

