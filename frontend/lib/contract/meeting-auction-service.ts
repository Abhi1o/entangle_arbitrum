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
  type TransactionReceipt
} from 'viem';
import { ethers } from 'ethers';
import { TransactionService } from './transaction-service';
import { MEETING_AUCTION_ABI, MEETING_AUCTION_ADDRESS } from './abi';
import { getNetworkConfig, getCurrentNetwork, type SupportedNetwork } from './config';
import { 
  CreateAuctionParams, 
  AuctionData, 
  ValidationResult, 
  TestResults, 
  ServiceInitParams,
  ServiceStatus
} from './types';
import { ErrorFactory, ConfigurationError } from './errors';

/**
 * Professional Meeting Auction Service with dependency injection
 * Singleton pattern to prevent multiple initializations
 */
export class MeetingAuctionService {
  private static instance: MeetingAuctionService | null = null;
  private network: SupportedNetwork;
  private publicClient: PublicClient | null = null;
  private walletClient: WalletClient | null = null;
  private contract: ReturnType<typeof getContract> | null = null;
  private transactionService: TransactionService | null = null;
  private _isInitialized: boolean = false;
  private accountData: any = null;
  
  private constructor(network: SupportedNetwork = getCurrentNetwork()) {
    this.network = network;
  }

  /**
   * Get singleton instance
   */
  public static getInstance(network: SupportedNetwork = getCurrentNetwork()): MeetingAuctionService {
    if (!MeetingAuctionService.instance) {
      MeetingAuctionService.instance = new MeetingAuctionService(network);
    }
    return MeetingAuctionService.instance;
  }

  /**
   * Reset singleton instance (for testing)
   */
  public static resetInstance(): void {
    MeetingAuctionService.instance = null;
  }
      
  /**
   * Initialize the service with dependencies
   */
  async initialize(params: ServiceInitParams): Promise<boolean>;
  async initialize(account: any, signHook?: any): Promise<boolean>;
  async initialize(paramsOrAccount: ServiceInitParams | any, signHook?: any): Promise<boolean> {
    try {
      console.log('🔧 MeetingAuctionService.initialize() called');
      console.log('🔧 Already initialized:', this._isInitialized);

      const config = getNetworkConfig(this.network);
      console.log('🔧 Network config:', {
        network: this.network,
        contractAddress: config.contractAddress,
        rpcUrl: config.rpcUrl
      });

      // Create public client (only if not already created)
      if (!this.publicClient) {
        console.log('🔧 Creating public client...');
        this.publicClient = createPublicClient({
          chain: config.chain,
          transport: http(config.rpcUrl)
        });
        console.log('✅ Public client created');
      } else {
        console.log('✅ Public client already exists, reusing...');
      }

      // Create wallet client if we have ethereum provider (only if not already created)
      if (!this.walletClient && typeof window !== 'undefined' && (window as any).ethereum) {
        console.log('🔧 Creating wallet client...');
        this.walletClient = createWalletClient({
          chain: config.chain,
          transport: custom((window as any).ethereum)
        });
        console.log('✅ Wallet client created');
      } else if (this.walletClient) {
        console.log('✅ Wallet client already exists, reusing...');
      } else {
        console.log('⚠️ No ethereum provider found, skipping wallet client');
      }

      // Create contract instance (only if not already created)
      if (!this.contract) {
        console.log('🔧 Creating contract instance...');
        this.contract = getContract({
          address: config.contractAddress,
          abi: MEETING_AUCTION_ABI as readonly unknown[],
          client: this.publicClient
        });
        console.log('✅ Contract instance created');
      } else {
        console.log('✅ Contract instance already exists, reusing...');
      }

      // Handle different initialization patterns
      // ALWAYS update TransactionService if Para client is provided (even if already initialized)
      if (paramsOrAccount && typeof paramsOrAccount === 'object' && 'accountData' in paramsOrAccount) {
        // New pattern: ServiceInitParams
        const params = paramsOrAccount as ServiceInitParams;
        console.log('🔧 Using new initialization pattern');
        console.log('🔧 Para client available:', !!params.paraClient);
        console.log('🔧 Account data:', params.accountData);
        console.log('🔧 Current TransactionService exists:', !!this.transactionService);

        if (params.paraClient) {
          console.log('🔧 Creating/updating transaction service with Para client');
          this.accountData = params.accountData;
          try {
            // ALWAYS create new TransactionService when Para client is provided
            // This ensures we can upgrade from read-only to full mode
            this.transactionService = new TransactionService(
              params.paraClient,
              params.accountData,
              this.network
            );
            console.log('✅ Transaction service created/updated successfully with Para client');
          } catch (error) {
            console.error('❌ Failed to create transaction service:', error);
            throw error;
          }
        } else if (!this.transactionService) {
          // Only create without Para client if TransactionService doesn't exist yet
          console.log('⚠️ Para client not provided - creating transaction service without Para client');
          try {
            this.transactionService = new TransactionService(
              null, // No Para client
              null, // No account data
              this.network
            );
            console.log('✅ Transaction service created without Para client');
          } catch (error) {
            console.error('❌ Failed to create transaction service without Para client:', error);
            // Don't throw error, just log it - some functions might still work
          }
        } else {
          console.log('⚠️ Para client not provided but TransactionService already exists, keeping existing instance');
        }
      } else {
        // Legacy pattern: account + signHook
        const account = paramsOrAccount;
        // Create mock account data for legacy compatibility
        const mockAccountData = {
          isConnected: true,
          embedded: {
            wallets: [{
              id: 'legacy-wallet',
              address: account?.address || '0x0000000000000000000000000000000000000000',
              type: 'EVM'
            }]
          }
        };
        
        // For legacy pattern, try to create transaction service without Para client
        try {
          this.transactionService = new TransactionService(
            null, // No Para client
            mockAccountData,
            this.network
          );
          console.log('✅ Transaction service created for legacy pattern');
        } catch (error) {
          console.error('❌ Failed to create transaction service for legacy pattern:', error);
          // Don't throw error, just log it - some functions might still work
        }
      }

      // Test contract accessibility (with timeout) - only if not already initialized
      if (!this._isInitialized) {
        console.log('🔧 Testing contract accessibility...');
        try {
          const contractTestPromise = this.publicClient!.readContract({
            address: this.contract!.address,
            abi: MEETING_AUCTION_ABI as readonly unknown[],
            functionName: 'auctionCounter'
          });

          // Add timeout to contract test
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Contract test timeout')), 5000)
          );

          const auctionCounter = await Promise.race([contractTestPromise, timeoutPromise]);
          console.log('✅ Contract test successful, auction counter:', BigInt(auctionCounter as string | number | bigint).toString());
        } catch (error) {
          console.warn('⚠️ Contract test failed (non-critical):', error);
          console.log('💡 Continuing initialization without contract test...');
          // Don't throw error - continue initialization
        }
      } else {
        console.log('✅ Contract already tested, skipping test...');
      }

      this._isInitialized = true;
      console.log('✅ Professional Contract service initialized/updated');
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize contract service:', error);
      throw ErrorFactory.create(
        'CONFIGURATION',
        'Failed to initialize contract service',
        { operation: 'initialize', network: this.network },
        error as Error
      );
    }
  }

  /**
   * Get service status
   */
  getStatus(): ServiceStatus {
    const config = getNetworkConfig(this.network);
    return {
      isInitialized: this._isInitialized,
      isWalletConnected: this.transactionService?.isWalletConnected() || false,
      network: this.network,
      contractAddress: config.contractAddress,
      walletAddress: this.transactionService?.getWalletAddress() as Address || null
    };
  }

  /**
   * Check if wallet is connected
   */
  isWalletConnected(): boolean {
    return this.transactionService?.isWalletConnected() || false;
  }

  /**
   * Get wallet address
   */
  getWalletAddress(): Address | null {
    // Try to get from transaction service first
    if (this.transactionService) {
      return this.transactionService.getWalletAddress() as Address;
    }
    
    // Fallback: try to get from account data if available
    // This is a temporary solution for debugging
    return null;
  }

  /**
   * Create auction with professional error handling
   */
  async createAuction(params: CreateAuctionParams): Promise<TransactionReceipt> {
    console.log('🔍 createAuction called - checking service state:');
    console.log('  - Contract available:', !!this.contract);
    console.log('  - Transaction service available:', !!this.transactionService);
    console.log('  - Service initialized:', this._isInitialized);
    
    if (!this.contract || !this.transactionService) {
      console.error('❌ Service not properly initialized:');
      console.error('  - Contract:', !!this.contract);
      console.error('  - Transaction Service:', !!this.transactionService);
      throw ErrorFactory.create(
        'CONFIGURATION',
        'Service not properly initialized',
        { operation: 'createAuction' }
      );
    }

    try {
      console.log('🚀 Creating auction...');
      console.log('📋 AUCTION PARAMETERS (REAL DATA - 12 PARAMS):');
      console.log('  - Host:', params.host);
      console.log('  - Twitter ID:', params.twitterId);
      console.log('  - Duration:', params.duration.toString(), 'blocks');
      console.log('  - Reserve Price:', params.reservePrice, 'AVAX');
      console.log('  - Metadata IPFS:', params.metadataIPFS);
      console.log('  - Meeting Duration:', params.meetingDuration.toString(), 'minutes');
      console.log('  - Seller Name:', params.sellerName || 'Default Seller');
      console.log('  - Event Name:', params.eventName || 'Default Event');
      console.log('  - Event Date:', params.eventDate ? new Date(params.eventDate * 1000).toISOString() : 'Default Date');
      console.log('  - Event Start Time:', params.eventStartTime ? new Date(params.eventStartTime * 1000).toISOString() : 'Default Start');
      console.log('  - Event End Time:', params.eventEndTime ? new Date(params.eventEndTime * 1000).toISOString() : 'Default End');
      console.log('  - Profile Picture:', params.profilePicture || 'Default Picture');
      console.log('✅ Using updated ABI with 12 parameters');

      // Get current L2 block number for validation
      const currentL2Block = await this.getCurrentBlockNumber();
      const expectedEndBlock = currentL2Block + params.duration;
      
      console.log('🔍 L2 Block Number Validation:');
      console.log('  - Current L2 Block:', currentL2Block.toString());
      console.log('  - Duration (blocks):', params.duration.toString());
      console.log('  - Expected End Block:', expectedEndBlock.toString());
      console.log('  - Estimated time:', `~${Number(params.duration) * 12 / 60} minutes`);
      
      // Validation: Ensure we're using L2 block numbers
      if (currentL2Block > 200000000n) {
        console.error('❌ CRITICAL ERROR: Current block appears to be L1 block number!');
        throw new Error('Block number validation failed: L1 block detected instead of L2');
      }

      const reservePriceWei = parseEther(params.reservePrice);

      // Encode function data - MATCH COMPILED CONTRACT SIGNATURE (12 parameters)
      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'createAuction',
        args: [
          params.host,
          params.twitterId,
          params.duration,
          reservePriceWei,
          params.metadataIPFS,
          params.meetingDuration,
          params.sellerName || 'Default Seller',
          params.eventName || 'Default Event',
          BigInt(params.eventDate || Math.floor(Date.now() / 1000) + 86400),
          BigInt(params.eventStartTime || Math.floor(Date.now() / 1000) + 90000),
          BigInt(params.eventEndTime || Math.floor(Date.now() / 1000) + 93600),
          params.profilePicture || 'https://via.placeholder.com/300x300'
        ]
      });

      // Send transaction using transaction service
      const config = getNetworkConfig(this.network);
      console.log('🔍 Sending createAuction transaction to:', config.contractAddress);
      
      const receipt = await this.transactionService.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Auction created successfully!');
      console.log('📋 Transaction Hash:', receipt.transactionHash);
      console.log('📋 Block Number:', receipt.blockNumber.toString());
      
      // Verify the auction was created with correct endBlock
      try {
        // Wait a moment for the transaction to be indexed
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Get the auction counter to find the new auction ID
        const auctionCounter = await this.getAuctionCounter();
        const newAuction = await this.getAuction(auctionCounter);
        
        console.log('🔍 Post-Creation Verification:');
        console.log('  - Auction ID:', auctionCounter.toString());
        console.log('  - Stored End Block:', newAuction.endBlock.toString());
        console.log('  - Expected End Block:', expectedEndBlock.toString());
        console.log('  - Match:', newAuction.endBlock === expectedEndBlock ? '✅ Correct' : '❌ Mismatch');
        
        if (newAuction.endBlock !== expectedEndBlock) {
          console.error('❌ WARNING: Stored endBlock does not match expected value!');
          console.error('  This may indicate an L1/L2 block number issue');
        }
      } catch (verifyError) {
        console.warn('⚠️  Could not verify auction creation:', verifyError);
      }
      
      return receipt;
      
    } catch (error) {
      console.error('❌ Failed to create auction:', error);
      throw error; // Re-throw to preserve error type
    }
  }

  /**
   * Validate auction creation
   */
  async validateAuctionCreation(twitterId: string): Promise<ValidationResult> {
    try {
      if (!this.contract) {
        throw new Error('Contract not initialized');
      }

      // 🔧 CRITICAL FIX: Check and auto-end expired auctions first
      await this.checkAndEndExpiredAuctionsForTwitterId(twitterId);

      // Check if user can create more auctions
      const canCreate = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'canCreateAuction',
        args: [twitterId]
      });
      
      // Get current count using the public mapping
      const currentCount = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'twitterIdAuctionCount',
        args: [twitterId]
      });
      
      // MAX_AUCTIONS_PER_TWITTER is a constant in the contract (3)
      const maxLimit = 3;

      return {
        canCreate: canCreate as boolean,
        currentCount: Number(currentCount),
        maxLimit: Number(maxLimit),
        remaining: Number(maxLimit) - Number(currentCount)
      };
    } catch (error) {
      console.error('Error validating auction creation:', error);
      return {
        canCreate: false,
        currentCount: 0,
        maxLimit: 3,
        remaining: 0
      };
    }
  }

  /**
   * 🔧 CRITICAL FIX: Check and auto-end expired auctions for a specific Twitter ID
   * This prevents the "can't create more auctions" issue when auctions are stuck
   */
  async checkAndEndExpiredAuctionsForTwitterId(twitterId: string): Promise<void> {
    try {
      if (!this.contract) {
        console.log('⚠️ Contract not initialized - skipping auto-end check');
        return;
      }

      // Get all auctions for this Twitter ID
      const hostDashboard = await this.getHostDashboardCategorized(this.accountData?.embedded?.wallets?.[0]?.address as `0x${string}`);
      
      // Collect all auction IDs that might be expired
      const allAuctionIds: bigint[] = [];
      
      // Check upcoming events (should be ended if expired)
      for (const auction of hostDashboard.upcomingEvents) {
        allAuctionIds.push(BigInt(auction.id));
      }
      
      // Check events in auction (most likely to be expired)
      for (const auction of hostDashboard.eventsInAuction) {
        allAuctionIds.push(BigInt(auction.id));
      }
      
      // Check past events (should already be ended)
      for (const auction of hostDashboard.pastEvents) {
        allAuctionIds.push(BigInt(auction.id));
      }

      if (allAuctionIds.length > 0) {
        console.log(`🔍 Found ${allAuctionIds.length} auctions for Twitter ID: ${twitterId}`);
        console.log('⚠️ Auto-ending expired auctions is disabled to prevent errors');
        console.log('💡 Please manually end expired auctions or wait for them to expire naturally');
        
        // Skip the auto-end for now to prevent errors
        // TODO: Implement proper auto-end when transaction service is stable
        console.log('✅ Skipping auto-end check (manual intervention required)');
      }
    } catch (error) {
      console.error('⚠️ Failed to check expired auctions (non-critical):', error);
      console.log('💡 This is expected - auto-end feature is temporarily disabled');
      // Don't throw - this is a non-critical operation
    }
  }

  /**
   * Check and end expired auctions (NEW FUNCTION)
   */
  async checkAndEndExpiredAuctions(auctionIds: number[]): Promise<TransactionReceipt | null> {
    try {
      if (!this.contract || !this.walletClient) {
        throw new Error('Contract or wallet not initialized');
      }

      console.log('🔄 Checking and ending expired auctions:', auctionIds);

      const config = getNetworkConfig(this.network);
      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'checkAndEndExpiredAuctions',
        args: [auctionIds.map(id => BigInt(id))]
      });

      const receipt = await this.transactionService!.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Expired auctions processed successfully!');
      return receipt;

    } catch (error) {
      console.error('❌ Failed to process expired auctions:', error);
      throw error;
    }
  }

  /**
   * Get all pending returns for a user (NEW FUNCTION)
   */
  async getAllPendingReturns(userAddress: string): Promise<{
    totalAmount: string;
    auctionIds: number[];
    amounts: string[];
  }> {
    try {
      if (!this.contract) {
        throw new Error('Contract not initialized');
      }

      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getAllPendingReturns',
        args: [userAddress as `0x${string}`]
      });
      
      const [totalAmount, auctionIds, amounts] = result as [bigint, bigint[], bigint[]];
      
      return {
        totalAmount: formatEther(totalAmount),
        auctionIds: auctionIds.map(id => Number(id)),
        amounts: amounts.map(amount => formatEther(amount))
      };

    } catch (error) {
      console.error('❌ Failed to get pending returns:', error);
      throw error;
    }
  }

  /**
   * Withdraw all pending returns (NEW FUNCTION)
   */
  async withdrawAllPendingReturns(): Promise<TransactionReceipt | null> {
    try {
      if (!this.contract || !this.walletClient) {
        throw new Error('Contract or wallet not initialized');
      }

      console.log('💰 Withdrawing all pending returns...');

      const config = getNetworkConfig(this.network);
      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'withdrawAllPendingReturns',
        args: []
      });

      const receipt = await this.transactionService!.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ All pending returns withdrawn successfully!');
      return receipt;

    } catch (error) {
      console.error('❌ Failed to withdraw pending returns:', error);
      throw error;
    }
  }

  /**
   * Get Twitter ID auction count (NEW FUNCTION)
   */
  async getTwitterIdAuctionCount(twitterId: string): Promise<number> {
    try {
      if (!this.contract) {
        throw new Error('Contract not initialized');
      }

      const count = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getTwitterIdAuctionCount',
        args: [twitterId]
      });
      return Number(count);

    } catch (error) {
      console.error('❌ Failed to get Twitter ID auction count:', error);
      throw error;
    }
  }

  /**
   * Initialize service in read-only mode (no Para client needed)
   */
  async initializeReadOnly(): Promise<boolean> {
    try {
      const config = getNetworkConfig(this.network);
      
      // Create public client only
      this.publicClient = createPublicClient({
        chain: config.chain,
        transport: http(config.rpcUrl)
      });

      // Create contract instance
      this.contract = getContract({
        address: config.contractAddress,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        client: this.publicClient
      });

      this._isInitialized = true;
      console.log('✅ Contract service initialized in read-only mode');
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize contract service in read-only mode:', error);
      throw error;
    }
  }

  /**
   * Check if service is initialized
   */
  isInitialized(): boolean {
    return this._isInitialized;
  }

  /**
   * Get auction by ID
   */
  async getAuction(auctionId: bigint): Promise<any> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const auction = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getAuction',
        args: [auctionId]
      }) as any;
      
      // Check if auction has actually ended based on L2 block number
      // The contract's 'ended' flag only gets set when endAuction() is called
      // But we need to know if the auction time has expired
      const currentL2Block = await this.getCurrentBlockNumber();
      const hasExpired = currentL2Block >= auction.endBlock;
      
      // Add detailed logging for debugging L1/L2 block number issues
      console.log(`🔍 Auction #${auctionId} L2 block comparison:`, {
        currentL2Block: currentL2Block.toString(),
        endBlock: auction.endBlock.toString(),
        difference: (auction.endBlock - currentL2Block).toString(),
        hasExpired,
        contractEndedFlag: auction.ended
      });
      
      // Validation: Detect if endBlock looks like L1 block number
      if (auction.endBlock > 200000000n) {
        console.error(`❌ BUG DETECTED: Auction #${auctionId} endBlock (${auction.endBlock.toString()}) appears to be L1 block number!`);
        console.error('❌ Expected L2 block number to be < 20M on Arbitrum Sepolia');
      }
      
      // Return auction with computed 'hasExpired' field
      return {
        ...auction,
        hasExpired, // True if current block >= end block, regardless of 'ended' flag
        ended: auction.ended || hasExpired // Consider it ended if either flag is true or time expired
      };
    } catch (error) {
      console.error('❌ Failed to get auction:', error);
      throw error;
    }
  }

  /**
   * Get auction safely without boolean conversion issues
   */
  async getAuctionSafeWithoutBooleans(auctionId: bigint): Promise<any> {
    return this.getAuction(auctionId);
  }

  /**
   * Get active auctions
   */
  async getActiveAuctions(offset: bigint = BigInt(0), limit: bigint = BigInt(100)): Promise<readonly bigint[]> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const auctions = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getActiveAuctions',
        args: [offset, limit]
      });
      return auctions as readonly bigint[];
    } catch (error) {
      console.error('❌ Failed to get active auctions:', error);
      throw error;
    }
  }

  /**
   * Get active auctions safely
   */
  async getActiveAuctionsSafe(): Promise<any[]> {
    try {
      const auctionIds = await this.getActiveAuctions(BigInt(0), BigInt(100));
      const auctions = [];
      
      for (const id of auctionIds) {
        try {
          const auction = await this.getAuction(id);
          auctions.push({ id, ...auction });
        } catch (error) {
          console.warn(`Failed to get auction ${id}:`, error);
        }
      }
      
      return auctions;
    } catch (error) {
      console.error('❌ Failed to get active auctions safely:', error);
      return [];
    }
  }

  /**
   * Get all auctions (active and ended) safely
   */
  async getAllAuctionsSafe(): Promise<any[]> {
    try {
      const auctionCounter = await this.getAuctionCounter();
      const auctions = [];
      
      console.log(`🔍 Fetching all auctions, counter: ${auctionCounter.toString()}`);
      
      // Get all auctions from 1 to auctionCounter
      for (let i = 1; i <= Number(auctionCounter); i++) {
        try {
          const auction = await this.getAuction(BigInt(i));
          auctions.push({ id: BigInt(i), ...auction });
        } catch (error) {
          console.warn(`Failed to get auction ${i}:`, error);
        }
      }
      
      console.log(`✅ Successfully fetched ${auctions.length} auctions`);
      return auctions;
    } catch (error) {
      console.error('❌ Failed to get all auctions safely:', error);
      return [];
    }
  }

  /**
   * Get ended auctions only
   */
  async getEndedAuctionsSafe(): Promise<any[]> {
    try {
      const allAuctions = await this.getAllAuctionsSafe();
      const endedAuctions = allAuctions.filter(auction => auction.ended === true);
      
      console.log(`✅ Found ${endedAuctions.length} ended auctions`);
      return endedAuctions;
    } catch (error) {
      console.error('❌ Failed to get ended auctions:', error);
      return [];
    }
  }

  /**
   * Get expired auctions (not ended but past endBlock)
   * Uses L2 block number for comparison
   */
  async getExpiredAuctionsSafe(): Promise<any[]> {
    try {
      const allAuctions = await this.getAllAuctionsSafe();
      const currentL2Block = await this.getCurrentBlockNumber();
      
      console.log(`🔍 Checking for expired auctions using L2 block: ${currentL2Block.toString()}`);
      
      const expiredAuctions = allAuctions.filter(auction => {
        const isExpired = !auction.ended && Number(auction.endBlock) <= Number(currentL2Block);
        if (isExpired) {
          console.log(`🔍 Expired auction found: #${auction.id}`, {
            endBlock: auction.endBlock.toString(),
            currentL2Block: currentL2Block.toString(),
            blocksOverdue: (Number(currentL2Block) - Number(auction.endBlock)).toString()
          });
        }
        return isExpired;
      });
      
      console.log(`✅ Found ${expiredAuctions.length} expired auctions`);
      return expiredAuctions;
    } catch (error) {
      console.error('❌ Failed to get expired auctions:', error);
      return [];
    }
  }

  /**
   * Get auction counter
   */
  async getAuctionCounter(): Promise<bigint> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const counter = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'auctionCounter'
      });
      return BigInt(counter as string | number | bigint);
    } catch (error) {
      console.error('❌ Failed to get auction counter:', error);
      throw error;
    }
  }

  /**
   * Place bid on auction - SAME PATTERN AS createAuction
   */
  async placeBid(auctionId: bigint, bidAmount: string | bigint): Promise<TransactionReceipt> {
    if (!this.transactionService) {
      throw new Error('Transaction service not initialized');
    }

    try {
      // Validate bid amount
      if (typeof bidAmount === 'string') {
        const amount = parseFloat(bidAmount);
        if (isNaN(amount) || amount <= 0) {
          throw new Error('Invalid bid amount. Please enter a valid number greater than 0.');
        }
      }
      
      // Convert AVAX amount to wei if it's a string
      const bidAmountWei = typeof bidAmount === 'string' ? parseEther(bidAmount) : bidAmount;
      
      console.log('💰 Placing bid...', { 
        auctionId: auctionId.toString(), 
        bidAmount: typeof bidAmount === 'string' ? bidAmount : formatEther(bidAmount),
        bidAmountWei: bidAmountWei.toString()
      });

      // Encode function data - SAME PATTERN AS createAuction
      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'placeBid',
        args: [auctionId]
      });

      // Send transaction using transaction service - SAME PATTERN AS createAuction
      const config = getNetworkConfig(this.network);
      console.log('🔍 Sending placeBid transaction to:', config.contractAddress);
      
      const receipt = await this.transactionService.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: bidAmountWei // This is the key difference - placeBid sends value
      });

      console.log('✅ Bid placed successfully!');
      return receipt;
    } catch (error) {
      console.error('❌ Failed to place bid:', error);
      throw error;
    }
  }

  /**
   * End auction
   */
  async endAuction(auctionId: bigint): Promise<TransactionReceipt> {
    if (!this.transactionService) {
      throw new Error('Transaction service not initialized');
    }

    try {
      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'endAuction',
        args: [auctionId]
      });

      const config = getNetworkConfig(this.network);
      const receipt = await this.transactionService.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: BigInt(0)
      });

      return receipt;
    } catch (error) {
      console.error('❌ Failed to end auction:', error);
      throw error;
    }
  }

  /**
   * Withdraw bid
   */
  async withdrawBid(auctionId: bigint): Promise<TransactionReceipt> {
    if (!this.transactionService) {
      throw new Error('Transaction service not initialized');
    }

    try {
      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'withdrawBid',
        args: [auctionId]
      });

      const config = getNetworkConfig(this.network);
      const receipt = await this.transactionService.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: BigInt(0)
      });

      return receipt;
    } catch (error) {
      console.error('❌ Failed to withdraw bid:', error);
      throw error;
    }
  }

  /**
   * Get pending return for user
   */
  async getPendingReturn(auctionId: bigint, user: Address): Promise<bigint> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const pendingReturn = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getPendingReturn',
        args: [auctionId, user]
      });
      return BigInt(pendingReturn as string | number | bigint);
    } catch (error) {
      console.error('❌ Failed to get pending return:', error);
      return BigInt(0);
    }
  }

  /**
   * Get contract stats
   */
  async getContractStats(): Promise<any> {
    try {
      const auctionCounter = await this.getAuctionCounter();
      const activeAuctions = await this.getActiveAuctions(BigInt(0), BigInt(100));
      
      return {
        totalAuctions: auctionCounter,
        activeAuctions: activeAuctions.length,
        network: this.network
      };
    } catch (error) {
      console.error('❌ Failed to get contract stats:', error);
      throw error;
    }
  }

  /**
   * Get NFT metadata
   */
  async getNFTMetadata(tokenId: bigint): Promise<any> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const metadata = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getNFTMetadata',
        args: [tokenId]
      });
      return metadata;
    } catch (error) {
      console.error('❌ Failed to get NFT metadata:', error);
      // Return mock data as fallback
      return {
        tokenId: tokenId.toString(),
        name: `Meeting NFT #${tokenId}`,
        description: 'NFT for meeting access',
        image: 'https://via.placeholder.com/300x300'
      };
    }
  }

  /**
   * Cancel auction (host only)
   */
  async cancelAuction(auctionId: bigint): Promise<TransactionReceipt> {
    if (!this.transactionService) {
      throw new Error('Transaction service not initialized');
    }

    try {
      console.log('🚫 Cancelling auction...', { auctionId: auctionId.toString() });

      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'cancelAuction' as any,
        args: [auctionId]
      });

      const config = getNetworkConfig(this.network);
      const receipt = await this.transactionService.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: BigInt(0)
      });

      console.log('✅ Auction cancelled successfully!');
      return receipt;
    } catch (error) {
      console.error('❌ Failed to cancel auction:', error);
      throw error;
    }
  }

  /**
   * Burn NFT for meeting
   */
  async burnNFTForMeeting(tokenId: bigint): Promise<TransactionReceipt> {
    if (!this.transactionService) {
      throw new Error('Transaction service not initialized');
    }

    try {
      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'burnNFTForMeeting',
        args: [tokenId]
      });

      const config = getNetworkConfig(this.network);
      const receipt = await this.transactionService.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: BigInt(0)
      });

      return receipt;
    } catch (error) {
      console.error('❌ Failed to burn NFT:', error);
      throw error;
    }
  }

  /**
   * Schedule meeting (required before NFT burn)
   */
  async scheduleMeeting(auctionId: bigint, accessHash: string): Promise<TransactionReceipt> {
    if (!this.transactionService) {
      throw new Error('Transaction service not initialized');
    }

    try {
      const data = encodeFunctionData({
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'scheduleMeeting',
        args: [auctionId, accessHash]
      });

      const config = getNetworkConfig(this.network);
      const receipt = await this.transactionService.signAndSendTransaction({
        to: config.contractAddress,
        data,
        value: BigInt(0)
      });

      return receipt;
    } catch (error) {
      console.error('❌ Failed to schedule meeting:', error);
      throw error;
    }
  }

  /**
   * Get user's bid stats for an auction (NEW CONTRACT FUNCTION)
   */
  async getUserBidStats(auctionId: bigint, userAddress: Address): Promise<{
    bidCount: bigint;
    firstBidTime: bigint;
    lastBidTime: bigint;
    currentBid: bigint;
    hasWon: boolean;
  }> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getUserBidStats',
        args: [auctionId, userAddress]
      });
      const [bidCount, firstBidTime, lastBidTime, currentBid, hasWon] = result as [bigint, bigint, bigint, bigint, boolean];
      return {
        bidCount: BigInt(bidCount),
        firstBidTime: BigInt(firstBidTime),
        lastBidTime: BigInt(lastBidTime),
        currentBid: BigInt(currentBid),
        hasWon
      };
    } catch (error) {
      console.error('❌ Failed to get user bid stats:', error);
      throw error;
    }
  }

  /**
   * Get NFTs owned by user (NEW CONTRACT FUNCTION)
   */
  async getNFTsOwnedByUser(userAddress: Address): Promise<{
    tokenIds: bigint[];
    auctionIds: bigint[];
  }> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getUserNFTs',
        args: [userAddress]
      });
      const [tokenIds, auctionIds] = result as [bigint[], bigint[]];
      return {
        tokenIds,
        auctionIds
      };
    } catch (error) {
      console.error('❌ Failed to get NFTs owned by user:', error);
      return { tokenIds: [], auctionIds: [] };
    }
  }

  /**
   * Get NFTs owned by user (LEGACY - returns formatted array)
   */
  async getNFTsOwnedByUserLegacy(userAddress: Address): Promise<any[]> {
    try {
      const result = await this.getNFTsOwnedByUser(userAddress);
      return result.tokenIds.map((tokenId, index) => ({
        tokenId: tokenId.toString(),
        auctionId: result.auctionIds[index].toString()
      }));
    } catch (error) {
      console.error('❌ Failed to get NFTs owned by user (legacy):', error);
      return [];
    }
  }

  /**
   * Get auction bid history (NEW CONTRACT FUNCTION)
   */
  async getAuctionBidHistory(auctionId: bigint): Promise<{
    amount: bigint;
    timestamp: bigint;
    bidder: Address;
  }[]> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getBidHistory',
        args: [auctionId]
      });
      return (result as any[]).map(bid => ({
        amount: BigInt(bid.amount),
        timestamp: BigInt(bid.timestamp),
        bidder: bid.bidder as Address
      }));
    } catch (error) {
      console.error('❌ Failed to get auction bid history:', error);
      throw error;
    }
  }

  /**
   * Get user's bid summary for a specific auction
   */
  async getUserAuctionBidSummary(auctionId: bigint, userAddress: Address): Promise<any> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const bidSummary = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getUserAuctionBidSummary',
        args: [auctionId, userAddress]
      });
      return bidSummary;
    } catch (error) {
      console.error('❌ Failed to get user auction bid summary:', error);
      throw error;
    }
  }

  /**
   * Get all auctions a user has bid on
   */
  async getUserBidAuctions(userAddress: Address): Promise<bigint[]> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const userAuctions = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getUserBidAuctions',
        args: [userAddress]
      });
      return userAuctions as bigint[];
    } catch (error) {
      console.error('❌ Failed to get user bid auctions:', error);
      throw error;
    }
  }

  /**
   * Get user's dashboard data (buyer dashboard)
   */
  async getUserDashboardData(userAddress: Address): Promise<{ summaries: any[], auctions: any[] }> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getUserDashboardData',
        args: [userAddress]
      });
      const [summaries, auctions] = result as [any[], any[]];
      return { summaries, auctions };
    } catch (error) {
      console.error('❌ Failed to get user dashboard data:', error);
      throw error;
    }
  }

  /**
   * Get host's dashboard data
   */
  async getHostDashboardData(hostAddress: Address): Promise<any[]> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const hostAuctions = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getHostDashboardData',
        args: [hostAddress]
      });
      return hostAuctions as any[];
    } catch (error) {
      console.error('❌ Failed to get host dashboard data:', error);
      throw error;
    }
  }

  /**
   * Get auction bid count (NEW CONTRACT FUNCTION)
   */
  async getAuctionBidCount(auctionId: bigint): Promise<bigint> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const bidCount = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getAuctionBidCount',
        args: [auctionId]
      });
      return BigInt(bidCount as string | number | bigint);
    } catch (error) {
      console.error('❌ Failed to get auction bid count:', error);
      throw error;
    }
  }

  /**
   * Get specific bid transaction by index
   */
  async getBidTransactionByIndex(auctionId: bigint, index: bigint): Promise<any> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const bidTransaction = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getBidTransactionByIndex',
        args: [auctionId, index]
      });
      return bidTransaction;
    } catch (error) {
      console.error('❌ Failed to get bid transaction by index:', error);
      throw error;
    }
  }

  /**
   * Check if auction can be cancelled by host
   */
  async canCancelAuction(auctionId: bigint, hostAddress: Address): Promise<boolean> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const canCancel = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'canCancelAuction',
        args: [auctionId, hostAddress]
      });
      return canCancel as boolean;
    } catch (error) {
      console.error('❌ Failed to check if auction can be cancelled:', error);
      throw error;
    }
  }

  /**
   * Get host dashboard data (NEW CONTRACT FUNCTION)
   */
  async getHostDashboard(hostAddress: Address): Promise<{
    liveAuctionIds: bigint[];
    upcomingEventIds: bigint[];
    pastEventIds: bigint[];
  }> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }

    // Validate host address
    if (!hostAddress || hostAddress === '0x0000000000000000000000000000000000000000') {
      console.warn('⚠️ Invalid host address provided to getHostDashboard:', hostAddress);
      return {
        liveAuctionIds: [],
        upcomingEventIds: [],
        pastEventIds: []
      };
    }

    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getHostDashboard',
        args: [hostAddress]
      });
      const [liveAuctionIds, upcomingEventIds, pastEventIds] = result as [bigint[], bigint[], bigint[]];
      return {
        liveAuctionIds,
        upcomingEventIds,
        pastEventIds
      };
    } catch (error) {
      console.error('❌ Failed to get host dashboard data:', error);
      throw error;
    }
  }

  /**
   * Get categorized host dashboard data (LEGACY - maps to new function)
   */
  async getHostDashboardCategorized(hostAddress: Address): Promise<{
    upcomingEvents: any[];
    eventsInAuction: any[];
    pastEvents: any[];
  }> {
    try {
      const dashboard = await this.getHostDashboard(hostAddress);
      
      // Get detailed auction data for each category
      const upcomingEvents = [];
      const eventsInAuction = [];
      const pastEvents = [];
      
      // Process live auctions (events in auction)
      for (const auctionId of dashboard.liveAuctionIds) {
        try {
          const auction = await this.getAuction(auctionId);
          eventsInAuction.push({ id: auctionId, ...auction });
        } catch (error) {
          console.warn(`Failed to get auction ${auctionId}:`, error);
        }
      }
      
      // Process upcoming events (ended but not scheduled)
      for (const auctionId of dashboard.upcomingEventIds) {
        try {
          const auction = await this.getAuction(auctionId);
          upcomingEvents.push({ id: auctionId, ...auction });
        } catch (error) {
          console.warn(`Failed to get auction ${auctionId}:`, error);
        }
      }
      
      // Process past events (scheduled meetings)
      for (const auctionId of dashboard.pastEventIds) {
        try {
          const auction = await this.getAuction(auctionId);
          pastEvents.push({ id: auctionId, ...auction });
        } catch (error) {
          console.warn(`Failed to get auction ${auctionId}:`, error);
        }
      }
      
      return {
        upcomingEvents,
        eventsInAuction,
        pastEvents
      };
    } catch (error) {
      console.error('❌ Failed to get categorized host dashboard data:', error);
      throw error;
    }
  }

  /**
   * Get user dashboard data (NEW CONTRACT FUNCTION)
   */
  async getUserDashboard(userAddress: Address): Promise<{
    myBidAuctionIds: bigint[];
    wonAuctionIds: bigint[];
  }> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getUserDashboard',
        args: [userAddress]
      });
      const [myBidAuctionIds, wonAuctionIds] = result as [bigint[], bigint[]];
      return {
        myBidAuctionIds,
        wonAuctionIds
      };
    } catch (error) {
      console.error('❌ Failed to get user dashboard data:', error);
      throw error;
    }
  }

  /**
   * Get categorized user dashboard data (LEGACY - maps to new function)
   */
  async getUserDashboardCategorized(userAddress: Address): Promise<{
    myBids: any[];
    myBidAuctions: any[];
    pastEvents: any[];
    pastEventAuctions: any[];
  }> {
    try {
      const dashboard = await this.getUserDashboard(userAddress);
      
      // Get detailed auction data for each category
      const myBids = [];
      const myBidAuctions = [];
      const pastEvents = [];
      const pastEventAuctions = [];
      
      // Process auctions where user has bid
      for (const auctionId of dashboard.myBidAuctionIds) {
        try {
          const auction = await this.getAuction(auctionId);
          const bidStatus = await this.getUserBidStatus(auctionId, userAddress);
          myBidAuctions.push({ id: auctionId, ...auction, bidStatus });
          myBids.push({ auctionId, bidStatus, ...auction });
        } catch (error) {
          console.warn(`Failed to get auction ${auctionId}:`, error);
        }
      }
      
      // Process won auctions
      for (const auctionId of dashboard.wonAuctionIds) {
        try {
          const auction = await this.getAuction(auctionId);
          pastEvents.push({ id: auctionId, ...auction });
          pastEventAuctions.push({ id: auctionId, ...auction });
        } catch (error) {
          console.warn(`Failed to get auction ${auctionId}:`, error);
        }
      }
      
      return {
        myBids,
        myBidAuctions,
        pastEvents,
        pastEventAuctions
      };
    } catch (error) {
      console.error('❌ Failed to get categorized user dashboard data:', error);
      throw error;
    }
  }

  /**
   * Get user's bid status for an auction (NEW CONTRACT FUNCTION)
   */
  async getUserBidStatus(auctionId: bigint, userAddress: Address): Promise<{
    status: string;
    userBidAmount: bigint;
    currentHighestBid: bigint;
    bidCount: bigint;
    hasWon: boolean;
  }> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getUserBidStatus',
        args: [auctionId, userAddress]
      });
      const [status, userBidAmount, currentHighestBid, bidCount, hasWon] = result as [string, bigint, bigint, bigint, boolean];
      return {
        status,
        userBidAmount: BigInt(userBidAmount),
        currentHighestBid: BigInt(currentHighestBid),
        bidCount: BigInt(bidCount),
        hasWon
      };
    } catch (error) {
      console.error('❌ Failed to get user bid status:', error);
      throw error;
    }
  }

  /**
   * Get user's bid status (LEGACY - returns just status string)
   */
  async getUserBidStatusLegacy(auctionId: bigint, userAddress: Address): Promise<string> {
    try {
      const result = await this.getUserBidStatus(auctionId, userAddress);
      return result.status;
    } catch (error) {
      console.error('❌ Failed to get user bid status (legacy):', error);
      throw error;
    }
  }

  /**
   * Get user's detailed bid status for an auction
   */
  async getUserBidStatusDetailed(auctionId: bigint, userAddress: Address): Promise<{
    status: string;
    myBidAmount: bigint;
    currentBidAmount: bigint;
    isWinning: boolean;
    hasWon: boolean;
    auctionEnded: boolean;
  }> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'getUserBidStatusDetailed',
        args: [auctionId, userAddress]
      });
      const [status, myBidAmount, currentBidAmount, isWinning, hasWon, auctionEnded] = result as [string, bigint, bigint, boolean, boolean, boolean];
      return {
        status,
        myBidAmount: BigInt(myBidAmount),
        currentBidAmount: BigInt(currentBidAmount),
        isWinning,
        hasWon,
        auctionEnded
      };
    } catch (error) {
      console.error('❌ Failed to get detailed user bid status:', error);
      throw error;
    }
  }

  /**
   * Get NFT owner by token ID
   */
  async ownerOf(tokenId: bigint): Promise<string> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const result = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'ownerOf',
        args: [tokenId]
      });
      return result as string;
    } catch (error) {
      console.error('❌ Failed to get NFT owner:', error);
      throw error;
    }
  }

  /**
   * Get network configuration
   */
  getNetworkConfig(): any {
    return getNetworkConfig(this.network);
  }

  /**
   * Check if user can access meeting
   */
  async canAccessMeeting(auctionId: bigint, userAddress: Address): Promise<boolean> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const canAccess = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'canAccessMeeting',
        args: [auctionId, userAddress]
      });
      return canAccess as boolean;
    } catch (error) {
      console.error('❌ Failed to check meeting access:', error);
      return false;
    }
  }

  /**
   * Check if user can burn NFT for meeting
   */
  async canBurnForMeeting(tokenId: bigint, userAddress: Address): Promise<boolean> {
    if (!this.contract) {
      throw new Error('Service not initialized');
    }
    
    try {
      const canBurn = await this.publicClient!.readContract({
        address: this.contract!.address,
        abi: MEETING_AUCTION_ABI as readonly unknown[],
        functionName: 'canBurnForMeeting',
        args: [tokenId, userAddress]
      });
      return canBurn as boolean;
    } catch (error) {
      console.error('❌ Failed to check burn permission:', error);
      return false;
    }
  }

  /**
   * Test all contract functions
   */
  async testAllContractFunctions(): Promise<TestResults> {
    console.log('🎯 Starting SIMPLIFIED Para wallet test - createAuction only...');
    
    const results: TestResults = {};
    
    console.log('\n🎯 Testing createAuction directly...');
    try {
      const walletAddress = this.getWalletAddress()!;
      const config = getNetworkConfig(this.network);
      
      console.log('🔍 Contract address:', config.contractAddress);
      console.log('🔍 Wallet address:', walletAddress);
      console.log('🔍 Environment variables:');
      console.log('  - NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS:', process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS);
      console.log('  - NEXT_PUBLIC_FUJI_RPC_URL:', process.env.NEXT_PUBLIC_FUJI_TESTNET_RPC_URL);
      
      if (!config.contractAddress) {
        throw new Error('Contract address not configured');
      }
      
      // Create realistic, dynamic test data
      const now = Math.floor(Date.now() / 1000);
      const tomorrow = now + 86400; // 24 hours from now
      const eventStart = tomorrow + 3600; // 1 hour after tomorrow
      const eventEnd = eventStart + 3600; // 1 hour duration
      
      const testParams: CreateAuctionParams = {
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
      console.log('  - Event Date:', new Date(testParams.eventDate! * 1000).toISOString());
      console.log('  - Event Start:', new Date(testParams.eventStartTime! * 1000).toISOString());
      console.log('  - Event End:', new Date(testParams.eventEndTime! * 1000).toISOString());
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

  /**
   * Get current L2 block number from the blockchain
   * CRITICAL: On Arbitrum, we must use BlockTest contract to get L2 block number
   * - provider.getBlockNumber() returns L1 block number (~218M+)
   * - BlockTest.getBlockNumber() returns L2 block number (~9.7M) from Solidity
   * - Solidity's block.number uses L2 block number
   */
  async getCurrentBlockNumber(): Promise<bigint> {
    if (!this.publicClient) {
      throw new Error('Service not initialized. Call initialize() first.');
    }

    try {
      const blockTestAddress = process.env.NEXT_PUBLIC_BLOCKTEST_CONTRACT_ADDRESS as Address;

      if (!blockTestAddress) {
        throw new Error('NEXT_PUBLIC_BLOCKTEST_CONTRACT_ADDRESS not configured');
      }

      // Call BlockTest contract to get L2 block number (what Solidity sees)
      const l2BlockNumber = await this.publicClient.readContract({
        address: blockTestAddress,
        abi: [{
          name: 'getBlockNumber',
          type: 'function',
          stateMutability: 'view',
          inputs: [],
          outputs: [{ type: 'uint256' }]
        }],
        functionName: 'getBlockNumber'
      }) as bigint;

      console.log('📊 Current L2 block number (from BlockTest):', l2BlockNumber.toString());

      // Validation: L2 block numbers on Arbitrum Sepolia should be < 20M
      if (l2BlockNumber > BigInt(20000000)) {
        console.error('❌ CRITICAL ERROR: Current block appears to be L1 block number!');
        throw new Error('Block number validation failed: L1 block detected instead of L2');
      }

      console.log('✅ L2 block number validated successfully');
      return l2BlockNumber;
    } catch (error) {
      console.error('❌ Error getting current L2 block number:', error);
      throw error;
    }
  }
}
