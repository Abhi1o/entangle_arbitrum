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
import { ParaEthersV5Signer } from '@getpara/ethers-v5-integration';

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

// Main service class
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
      console.log('✅ Contract service initialized with Para client');
      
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

    const walletAddress = this.getWalletAddress()!;
    const config = CONTRACT_CONFIG[this.network];

    console.log('🚀 Starting SIMPLIFIED transaction (like working example)...');

    try {
      // Create Para provider (same as working example)
      const ethersProvider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
      
      // Create ParaEthersV5Signer (same as working example)
      const ethersSigner = new ParaEthersV5Signer(this.paraClient, ethersProvider);
      console.log('🔧 ParaEthersV5Signer created successfully');
      
      // Create ethers contract with ParaEthersV5Signer (SAME AS WORKING EXAMPLE)
      const ethersContract = new ethers.Contract(
        config.contractAddress,
        CONTRACT_ABI,
        ethersSigner
      );
      
      console.log('📤 Using SIMPLIFIED approach - direct contract call like working example');
      
      // Debug: Log Para client methods to understand the API
      console.log('🔍 Para client available methods:', Object.getOwnPropertyNames(this.paraClient));
      console.log('🔍 Para client prototype methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(this.paraClient)));
      
      // Debug: Try to get wallet info from Para client
      try {
        console.log('🔍 Para client wallets:', this.paraClient.wallets);
        console.log('🔍 Para client getWallets():', this.paraClient.getWallets?.());
        console.log('🔍 Para client getAddress():', this.paraClient.getAddress?.());
        } catch (error) {
        console.log('⚠️ Could not get Para client wallet info:', error);
      }
      
      // Create Para provider
      console.log('🔍 Using RPC URL:', config.rpcUrl);
      const provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
      
       // Create ParaEthersV5Signer with Para client
       console.log('🔧 Creating ParaEthersV5Signer...');
       console.log('🔧 Para client type:', typeof this.paraClient);
       console.log('🔧 Provider type:', typeof provider);
       
       const paraSigner = new ParaEthersV5Signer(this.paraClient, provider);
       console.log('🔧 ParaEthersV5Signer created successfully');
      
       // Debug: Check what address ParaEthersV5Signer thinks it's using
       try {
         const signerAddress = await paraSigner.getAddress();
         console.log('🔍 ParaEthersV5Signer address:', signerAddress);
         console.log('🔍 Expected wallet address:', walletAddress);
         console.log('🔍 Addresses match?', signerAddress.toLowerCase() === walletAddress.toLowerCase());
         
         // Check balance of the signer address
         const signerBalance = await provider.getBalance(signerAddress);
         console.log('💰 ParaEthersV5Signer balance:', ethers.utils.formatEther(signerBalance), 'AVAX');
         
         // Also check balance of expected wallet address
         const expectedBalance = await provider.getBalance(walletAddress);
         console.log('💰 Expected wallet balance:', ethers.utils.formatEther(expectedBalance), 'AVAX');
         
         // If addresses don't match, this is the problem
         if (signerAddress.toLowerCase() !== walletAddress.toLowerCase()) {
           throw new Error(`Address mismatch: ParaEthersV5Signer using ${signerAddress}, but expected ${walletAddress}`);
         }
         
         // If signer balance is 0, this is the problem
         if (signerBalance.eq(0)) {
           throw new Error(`ParaEthersV5Signer has 0 balance at address ${signerAddress}`);
         }
       } catch (error) {
         console.log('⚠️ Could not get ParaEthersV5Signer address:', error);
         throw error; // Re-throw to stop execution
       }
      
      // Send transaction using ParaEthersV5Signer with timeout
      console.log('📤 Sending transaction via ParaEthersV5Signer...');
      
      // Decode and show the actual function call data
      if (transaction.data) {
        try {
          const iface = new ethers.utils.Interface(CONTRACT_ABI);
          const decodedData = iface.parseTransaction({ data: transaction.data });
          console.log('📤 REAL FUNCTION CALL:', decodedData.name);
          console.log('📤 REAL FUNCTION ARGS:', decodedData.args);
        } catch (error) {
          console.log('⚠️ Could not decode transaction data:', error);
        }
      }
      
      console.log('📤 RAW TRANSACTION DATA (ENCODED):');
      console.log('  - To:', transaction.to || '');
      console.log('  - Data (encoded hex):', transaction.data || '0x');
      console.log('  - Value:', transaction.value || BigInt(0), '(0 AVAX - correct for createAuction)');
      console.log('  - Gas Limit: Will be estimated dynamically');
      console.log('  - Gas Price: Will be fetched from network');
      console.log('📤 NOTE: The data above is encoded hex. Real parameters shown above in AUCTION PARAMETERS.');
      
       // Check balance right before sending transaction
       try {
         const finalSignerAddress = await paraSigner.getAddress();
         const finalBalance = await provider.getBalance(finalSignerAddress);
         console.log('💰 Final balance check before transaction:', ethers.utils.formatEther(finalBalance), 'AVAX');
         console.log('💰 Final signer address:', finalSignerAddress);
         
         // Double-check that we're using the right address
         if (finalSignerAddress.toLowerCase() !== walletAddress.toLowerCase()) {
           throw new Error(`Final address check failed: ${finalSignerAddress} !== ${walletAddress}`);
         }
         
         if (finalBalance.eq(0)) {
           throw new Error(`Final balance check failed: 0 AVAX at ${finalSignerAddress}`);
         }
       } catch (error) {
         console.log('⚠️ Could not check final balance:', error);
         throw error; // Re-throw to stop execution
       }
      
      // Estimate gas dynamically from testnet
      console.log('⛽ Estimating gas from testnet...');
      let gasEstimate;
      let gasPrice;
      
      try {
        // Estimate gas limit for the transaction
        gasEstimate = await provider.estimateGas({
          to: transaction.to || '',
          data: transaction.data || '0x',
          value: transaction.value || BigInt(0),
          from: await paraSigner.getAddress()
        });
        
        // Add 20% buffer to gas estimate for safety
        const gasLimit = gasEstimate.mul(120).div(100);
        
        // Get current gas price from network
        const feeData = await provider.getFeeData();
        gasPrice = feeData.gasPrice || ethers.utils.parseUnits('25', 'gwei');
        
        console.log('⛽ Gas estimation results:');
        console.log('  - Estimated gas:', gasEstimate.toString());
        console.log('  - Gas limit (with 20% buffer):', gasLimit.toString());
        console.log('  - Gas price:', ethers.utils.formatUnits(gasPrice, 'gwei'), 'gwei');
        console.log('  - Estimated cost:', ethers.utils.formatEther(gasLimit.mul(gasPrice)), 'AVAX');
        
      } catch (gasError) {
        console.warn('⚠️ Gas estimation failed, using fallback values:', gasError);
        // Fallback to reasonable defaults if estimation fails
        gasEstimate = ethers.BigNumber.from(300000); // Conservative fallback
        const gasLimit = ethers.BigNumber.from(400000); // 400k with buffer
        gasPrice = ethers.utils.parseUnits('25', 'gwei'); // 25 gwei fallback
        
        console.log('⛽ Using fallback gas values:');
        console.log('  - Gas limit:', gasLimit.toString());
        console.log('  - Gas price:', ethers.utils.formatUnits(gasPrice, 'gwei'), 'gwei');
      }
      
      // Final transaction summary
      console.log('📤 FINAL TRANSACTION SUMMARY:');
      console.log('  - To:', transaction.to || '');
      console.log('  - Value:', transaction.value || BigInt(0), 'AVAX');
      console.log('  - Gas Limit:', gasEstimate.mul(120).div(100).toString());
      console.log('  - Gas Price:', ethers.utils.formatUnits(gasPrice, 'gwei'), 'gwei');
      console.log('  - Total Cost:', ethers.utils.formatEther(gasEstimate.mul(120).div(100).mul(gasPrice)), 'AVAX');
      
      // Add timeout wrapper for Para transaction
      const txPromise = paraSigner.sendTransaction({
        to: transaction.to || '',
        data: transaction.data || '0x',
        value: transaction.value || BigInt(0),
        gasLimit: gasEstimate.mul(120).div(100), // 20% buffer
        gasPrice: gasPrice
      });
      
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Para transaction timeout after 30 seconds')), 30000);
      });
      
      const tx = await Promise.race([txPromise, timeoutPromise]) as any;

      console.log('✅ ParaEthersV5Signer transaction sent:', tx.hash );

      // Wait for confirmation
      const ethersReceipt = await tx.wait();
      console.log('✅ ParaEthersV5Signer transaction confirmed:', ethersReceipt.transactionHash);
      
      // Convert Ethers receipt to Viem receipt format
      const viemReceipt: TransactionReceipt = {
        transactionHash: ethersReceipt.transactionHash as `0x${string}`,
        status: ethersReceipt.status === 1 ? 'success' : 'reverted',
        blockNumber: BigInt(ethersReceipt.blockNumber),
        blockHash: ethersReceipt.blockHash as `0x${string}`,
        contractAddress: ethersReceipt.contractAddress as `0x${string}` | null,
        cumulativeGasUsed: BigInt(ethersReceipt.cumulativeGasUsed.toString()),
        effectiveGasPrice: BigInt(ethersReceipt.effectiveGasPrice?.toString() || '0'),
        from: ethersReceipt.from as `0x${string}`,
        gasUsed: BigInt(ethersReceipt.gasUsed.toString()),
        logs: ethersReceipt.logs.map((log: any) => ({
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
        logsBloom: ethersReceipt.logsBloom as `0x${string}`,
        to: ethersReceipt.to as `0x${string}` | null,
        transactionIndex: ethersReceipt.transactionIndex,
        type: 'eip1559'
      };
      
      return viemReceipt;
      
    } catch (paraError: any) {
      console.warn('⚠️ ParaEthersV5Signer failed:', paraError);
      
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
      } else if (paraError.message?.includes('findWalletId')) {
        userMessage = 'Para wallet integration error. Please try again or use MetaMask.';
      } else if (paraError.message?.includes('TransactionReviewTimeout') || paraError.message?.includes('transaction review has timed out')) {
        userMessage = 'Para wallet transaction review timed out. Please check your Para wallet and try again.';
      } else if (paraError.message?.includes('timeout')) {
        userMessage = 'Transaction timed out. Please try again.';
      } else if (paraError.message) {
        userMessage = `Para wallet error: ${paraError.message}`;
      }
      
      console.error('❌ Para wallet error:', userMessage);
      
      // Para wallet failed, throw error
    }

    throw new ParaWalletError('Para wallet transaction failed. Please try again or contact support.');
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

  // Test ParaEthersSigner with simple transaction
  async testParaWallet(): Promise<boolean> {
    try {
      console.log('🧪 Testing ParaEthersSigner...');
      
      if (!this.isWalletConnected()) {
        throw new ParaWalletError('Wallet not connected');
      }

      const walletAddress = this.getWalletAddress()!;
      console.log('🔍 Testing with Para wallet address:', walletAddress);
      
      // Check balance of Para wallet
      try {
        const balance = await this.publicClient!.getBalance({ address: walletAddress });
        console.log('💰 Para wallet balance:', formatEther(balance), 'AVAX');
    } catch (error) {
        console.log('⚠️ Could not check Para wallet balance:', error);
      }
      

      // Simple test transaction (send 0 AVAX to self - just test signing)
      const testTransaction = {
        to: walletAddress,
        value: BigInt(0), // No value, just test transaction signing
        data: '0x' as `0x${string}`
      };

      console.log('🧪 Testing ParaEthersSigner transaction...');
      const receipt = await this.signAndSendTransaction(testTransaction);
      
      console.log('✅ ParaEthersSigner test successful!', receipt.transactionHash);
      return true;
      
    } catch (error) {
      console.error('❌ ParaEthersSigner test failed:', error);
      return false;
    }
  }

  // 🎯 COMPREHENSIVE CONTRACT FUNCTION TESTS
  // Test all 7 contract functions that require signing

  // 1. Test createAuction (already implemented above)
  
  // 2. Test placeBid
  async testPlaceBid(auctionId: number = 1, bidAmount: string = "0.01"): Promise<boolean> {
    try {
      console.log('🧪 Testing placeBid function...');
      
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }

      const bidAmountWei = parseEther(bidAmount);

      // Encode function data
      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'placeBid',
        args: [BigInt(auctionId)]
      });

      // Send transaction with bid value
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: bidAmountWei
      });

      console.log('✅ placeBid test successful!', receipt.transactionHash);
      return true;
      
    } catch (error) {
      console.error('❌ placeBid test failed:', error);
      return false;
    }
  }

  // 3. Test endAuction
  async testEndAuction(auctionId: number = 1): Promise<boolean> {
    try {
      console.log('🧪 Testing endAuction function...');
      
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }
    
      // Encode function data
      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'endAuction',
        args: [BigInt(auctionId)]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ endAuction test successful!', receipt.transactionHash);
      return true;
      
    } catch (error) {
      console.error('❌ endAuction test failed:', error);
      return false;
    }
  }

  // 4. Test withdrawBid
  async testWithdrawBid(auctionId: number = 1): Promise<boolean> {
    try {
      console.log('🧪 Testing withdrawBid function...');
      
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }
    
      // Encode function data
      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'withdrawBid',
        args: [BigInt(auctionId)]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ withdrawBid test successful!', receipt.transactionHash);
      return true;
      
    } catch (error) {
      console.error('❌ withdrawBid test failed:', error);
      return false;
    }
  }

  // 5. Test burnNFTForMeeting
  async testBurnNFTForMeeting(tokenId: number = 1): Promise<boolean> {
    try {
      console.log('🧪 Testing burnNFTForMeeting function...');
      
    if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }
    
      // Encode function data
      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'burnNFTForMeeting',
        args: [BigInt(tokenId)]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ burnNFTForMeeting test successful!', receipt.transactionHash);
      return true;
      
    } catch (error) {
      console.error('❌ burnNFTForMeeting test failed:', error);
      return false;
    }
  }

  // 6. Test scheduleMeeting
  async testScheduleMeeting(auctionId: number = 1, accessHash: string = "test-hash-123"): Promise<boolean> {
    try {
      console.log('🧪 Testing scheduleMeeting function...');
      
      if (!this.contract) {
      throw new ViemAuctionError('Contract not initialized');
    }

      // Encode function data
      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'scheduleMeeting',
        args: [BigInt(auctionId), accessHash]
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ scheduleMeeting test successful!', receipt.transactionHash);
      return true;
      
    } catch (error) {
      console.error('❌ scheduleMeeting test failed:', error);
          return false;
        }
      }

  // 7. Test pause (admin function)
  async testPause(): Promise<boolean> {
    try {
      console.log('🧪 Testing pause function (admin only)...');
      
      if (!this.contract) {
        throw new ViemAuctionError('Contract not initialized');
      }

      // Encode function data
      const data = encodeFunctionData({
        abi: CONTRACT_ABI,
        functionName: 'pause',
        args: []
      });

      // Send transaction
      const receipt = await this.signAndSendTransaction({
        to: CONTRACT_CONFIG[this.network].contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ pause test successful!', receipt.transactionHash);
      return true;
      
    } catch (error) {
      console.error('❌ pause test failed:', error);
      return false;
    }
  }

  // 🚀 FOCUSED PARA WALLET TEST - Test createAuction only
  async testAllContractFunctions(): Promise<{[key: string]: boolean}> {
    console.log('🎯 Starting focused Para wallet test - createAuction only...');
    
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
