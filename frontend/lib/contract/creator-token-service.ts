import { 
  createPublicClient, 
  http,
  getContract,
  parseUnits,
  formatUnits,
  type Address,
  type PublicClient,
  type WalletClient
} from 'viem';
import { avalancheFuji } from 'viem/chains';

// Creator Token Contract ABI (minimal - only what frontend needs)
const CREATOR_TOKEN_ABI = [
  {
    "inputs": [
      {"internalType": "string", "name": "tokenName", "type": "string"},
      {"internalType": "uint256", "name": "amount", "type": "uint256"}
    ],
    "name": "mintCreatorTokens",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "creator", "type": "address"}],
    "name": "creatorTokenName",
    "outputs": [{"internalType": "string", "name": "", "type": "string"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "creator", "type": "address"}],
    "name": "creatorTokenAddress",
    "outputs": [{"internalType": "address", "name": "", "type": "address"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "string", "name": "name", "type": "string"}],
    "name": "tokenNameToAddress",
    "outputs": [{"internalType": "address", "name": "", "type": "address"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "string", "name": "name", "type": "string"}],
    "name": "creatorTokenBalances",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  }
] as const;

// ERC20 ABI for token info
const ERC20_ABI = [
  {
    "inputs": [{"internalType": "address", "name": "owner", "type": "address"}],
    "name": "balanceOf",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "spender", "type": "address"}, {"internalType": "uint256", "name": "amount", "type": "uint256"}],
    "name": "approve",
    "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "owner", "type": "address"}, {"internalType": "address", "name": "spender", "type": "address"}],
    "name": "allowance",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalSupply",
    "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "name",
    "outputs": [{"internalType": "string", "name": "", "type": "string"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "symbol",
    "outputs": [{"internalType": "string", "name": "", "type": "string"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "decimals",
    "outputs": [{"internalType": "uint8", "name": "", "type": "uint8"}],
    "stateMutability": "view",
    "type": "function"
  }
] as const;

export interface CreatorTokenInfo {
  hasToken: boolean;
  tokenName?: string;
  tokenAddress?: string;
  name?: string;
  symbol?: string;
  totalSupply?: string;
  tokensInContract?: string;
}

export interface PoolInfo {
  exists: boolean;
  tokenAddress?: string;
  tokenReserve?: string;
  nativeReserve?: string;
  price?: number;
  priceFormatted?: string;
}

export interface CompleteCreatorInfo extends CreatorTokenInfo {
  hasPool: boolean;
  pool?: PoolInfo;
}

/**
 * Creator Token Service for managing creator tokens
 * Integrates with the existing contract service architecture
 */
export class CreatorTokenService {
  private static instance: CreatorTokenService | null = null;
  private publicClient: PublicClient | null = null;
  private walletClient: WalletClient | null = null;
  private contract: any = null;
  private _isInitialized: boolean = false;
  
  // Contract addresses
  private readonly CREATOR_TOKEN_ADDRESS: Address;
  private readonly POOL_MANAGER_ADDRESS: Address;
  
  private constructor() {
    // The creator token functions are part of the AUCTION contract, not a separate contract
    this.CREATOR_TOKEN_ADDRESS = (process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS || '0x6fD65aE833C9679cBC571581CE0f5Cd73D565796') as Address;
    this.POOL_MANAGER_ADDRESS = (process.env.NEXT_PUBLIC_BETA_POOL_MANAGER || '0x1b007BCf16A74322D591262d20CEfB3c1594bDBe') as Address;
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): CreatorTokenService {
    if (!CreatorTokenService.instance) {
      CreatorTokenService.instance = new CreatorTokenService();
    }
    return CreatorTokenService.instance;
  }

  /**
   * Initialize the service with Para client
   */
  async initialize(paraClient: any, accountData: any): Promise<boolean> {
    try {
      console.log('🔧 Initializing CreatorTokenService...');
      
      // Create public client for read operations
      this.publicClient = createPublicClient({
        chain: avalancheFuji,
        transport: http(process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc')
      });

      // Create wallet client from Para client
      if (paraClient && paraClient.getWalletClient) {
        this.walletClient = await paraClient.getWalletClient();
      }

      // Initialize contract
      this.contract = getContract({
        address: this.CREATOR_TOKEN_ADDRESS,
        abi: CREATOR_TOKEN_ABI,
        client: this.walletClient || this.publicClient
      });

      this._isInitialized = true;
      console.log('✅ CreatorTokenService initialized successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize CreatorTokenService:', error);
      this._isInitialized = false;
      return false;
    }
  }

  /**
   * Initialize in read-only mode
   */
  async initializeReadOnly(): Promise<boolean> {
    try {
      console.log('🔧 Initializing CreatorTokenService in read-only mode...');
      
      this.publicClient = createPublicClient({
        chain: avalancheFuji,
        transport: http(process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc')
      });

      this.contract = getContract({
        address: this.CREATOR_TOKEN_ADDRESS,
        abi: CREATOR_TOKEN_ABI,
        client: this.publicClient
      });

      this._isInitialized = true;
      console.log('✅ CreatorTokenService initialized in read-only mode');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize CreatorTokenService in read-only mode:', error);
      this._isInitialized = false;
      return false;
    }
  }

  /**
   * Check if service is initialized
   */
  get isInitialized(): boolean {
    return this._isInitialized;
  }

  /**
   * Mint creator tokens (first time or add more)
   */
  async mintCreatorTokens(tokenName: string, amount: string): Promise<any> {
    if (!this.contract || !this.walletClient) {
      throw new Error('CreatorTokenService not properly initialized');
    }

    const amountWei = parseUnits(amount, 18);
    
    console.log(`🪙 Minting ${amount} ${tokenName} tokens...`);
    
    const tx = await (this.contract as any).write.mintCreatorTokens([tokenName, amountWei]);
    const receipt = await this.publicClient!.waitForTransactionReceipt({ hash: tx });
    
    console.log('✅ Creator tokens minted successfully:', receipt.transactionHash);
    return receipt;
  }

  /**
   * Get creator's complete token info
   */
  async getCreatorTokenInfo(creatorAddress: Address): Promise<CreatorTokenInfo> {
    if (!this.contract || !this.publicClient) {
      throw new Error('CreatorTokenService not properly initialized');
    }

    try {
      const tokenName = await this.contract.read.creatorTokenName([creatorAddress]);
      
      if (!tokenName || tokenName === "") {
        return { hasToken: false };
      }

      const tokenAddress = await this.contract.read.creatorTokenAddress([creatorAddress]);
      const tokensInContract = await this.contract.read.creatorTokenBalances([tokenName]);

      // Get ERC20 info
      const tokenContract = getContract({
        address: tokenAddress,
        abi: ERC20_ABI,
        client: this.publicClient
      });

      const totalSupply = await tokenContract.read.totalSupply();
      const name = await tokenContract.read.name();
      const symbol = await tokenContract.read.symbol();

      return {
        hasToken: true,
        tokenName,
        tokenAddress,
        name,
        symbol,
        totalSupply: formatUnits(totalSupply, 18),
        tokensInContract: formatUnits(tokensInContract, 18)
      };
    } catch (error) {
      console.error('❌ Failed to get creator token info:', error);
      
      // If the contract call reverts, it likely means the creator doesn't have a token yet
      // This is expected behavior for new creators
      if (error instanceof Error && error.message.includes('execution reverted')) {
        console.log('ℹ️ Creator token not found (expected for new creators)');
        return { hasToken: false };
      }
      
      return { hasToken: false };
    }
  }

  /**
   * Get pool information for a token
   */
  async getPoolInfo(tokenAddress: Address): Promise<PoolInfo> {
    if (!this.publicClient) {
      throw new Error('CreatorTokenService not properly initialized');
    }

    try {
      const poolManagerContract = getContract({
        address: this.POOL_MANAGER_ADDRESS,
        abi: [
          {
            "inputs": [{"internalType": "address", "name": "token", "type": "address"}],
            "name": "poolExists",
            "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
            "stateMutability": "view",
            "type": "function"
          },
          {
            "inputs": [{"internalType": "address", "name": "token", "type": "address"}],
            "name": "pools",
            "outputs": [
              {"internalType": "bool", "name": "exists", "type": "bool"},
              {"internalType": "address", "name": "token", "type": "address"},
              {"internalType": "uint256", "name": "reserveToken", "type": "uint256"},
              {"internalType": "uint256", "name": "reserveNative", "type": "uint256"}
            ],
            "stateMutability": "view",
            "type": "function"
          }
        ],
        client: this.publicClient
      });

      const exists = await poolManagerContract.read.poolExists([tokenAddress]);

      if (!exists) {
        return { exists: false };
      }

      const pool = await poolManagerContract.read.pools([tokenAddress]);
      const tokenReserve = formatUnits(pool[2], 18); // pool[2] is reserveToken
      const nativeReserve = formatUnits(pool[3], 18); // pool[3] is reserveNative
      const price = parseFloat(nativeReserve) / parseFloat(tokenReserve);

      return {
        exists: true,
        tokenAddress: pool[1], // pool[1] is token address
        tokenReserve,
        nativeReserve,
        price,
        priceFormatted: price.toFixed(10)
      };
    } catch (error) {
      console.error('❌ Failed to get pool info:', error);
      return { exists: false };
    }
  }

  /**
   * Get complete creator info including pool
   */
  async getCompleteCreatorInfo(creatorAddress: Address): Promise<CompleteCreatorInfo> {
    const tokenInfo = await this.getCreatorTokenInfo(creatorAddress);

    if (!tokenInfo.hasToken) {
      return { hasToken: false, hasPool: false };
    }

    const poolInfo = await this.getPoolInfo(tokenInfo.tokenAddress as Address);

    return {
      ...tokenInfo,
      hasPool: poolInfo.exists,
      pool: poolInfo
    };
  }

  /**
   * Check if user has a creator token, if not create one
   */
  async ensureCreatorToken(creatorAddress: Address, tokenName: string): Promise<CreatorTokenInfo> {
    console.log(`🔍 Checking if creator ${creatorAddress} has token ${tokenName}...`);
    
    const tokenInfo = await this.getCreatorTokenInfo(creatorAddress);
    
    if (tokenInfo.hasToken) {
      console.log('✅ Creator already has token:', tokenInfo.tokenName);
      return tokenInfo;
    }

    console.log('🪙 Creator token not found, creating new token...');
    
    try {
      // Create 1M tokens (1,000,000)
      const amount = "1000000";
      await this.mintCreatorTokens(tokenName, amount);
      
      // Get the updated token info
      const updatedTokenInfo = await this.getCreatorTokenInfo(creatorAddress);
      console.log('✅ Creator token created successfully:', updatedTokenInfo);
      
      return updatedTokenInfo;
    } catch (error) {
      console.error('❌ Failed to create creator token:', error);
      
      // Return a mock token info to indicate creation was attempted
      return {
        hasToken: false,
        tokenName: tokenName,
        tokenAddress: undefined
      };
    }
  }
}
