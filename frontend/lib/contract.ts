import { ethers } from 'ethers';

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

// Contract service class for Para SDK 2.0.0-alpha.50
export class MeetingAuctionService {
  private network: 'FUJI' | 'AVALANCHE' = 'FUJI';
  private contract: ethers.Contract | null = null;
  private accountData: any = null;

  constructor(network: 'FUJI' | 'AVALANCHE' = 'FUJI') {
    this.network = network;
  }

  // Initialize contract service with Para wallet account data
  async initialize(accountData: any) {
    try {
      // Validate account data
      if (!this.validateAccountData(accountData)) {
        throw new ParaWalletNotConnectedError();
      }

      this.accountData = accountData;
      
      // Create contract instance using Para's blockchain connection
      const config = CONTRACT_CONFIG[this.network];
      
      // Create a JSON RPC provider for read-only operations
      const provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
      
      // For now, we'll use the provider for read-only operations
      // Write operations will need to be handled differently with Para wallet
      this.contract = new ethers.Contract(
        config.address,
        CONTRACT_ABI,
        provider
      );

      console.log('✅ Contract initialized with Para wallet');
      console.log(`📋 Contract address: ${config.address}`);
      console.log(`👤 Para wallet: ${accountData.embedded.wallets[0].address}`);
      
      return true;
    } catch (error) {
      if (error instanceof ParaWalletNotConnectedError) {
        throw error;
      }
      console.error('❌ Failed to initialize with Para wallet:', error);
      throw new ParaWalletNotConnectedError();
    }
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

  // Create a new auction using Para wallet
  async createAuction(
    host: string,
    twitterId: string,
    duration: number,
    reservePrice: string,
    metadataIPFS: string,
    meetingDuration: number
  ) {
    this.ensureInitialized();
    
    const reservePriceWei = ethers.utils.parseEther(reservePrice);
    
    try {
      // Use Para wallet to create auction
      const tx = await this.contract!.createAuction(
        host,
        twitterId,
        duration,
        reservePriceWei,
        metadataIPFS,
        meetingDuration
      );
      
      return await tx.wait();
    } catch (error: any) {
      console.error('❌ Failed to create auction:', error);
      throw error;
    }
  }

  // Place a bid using Para wallet
  async placeBid(auctionId: number, bidAmount: string) {
    this.ensureInitialized();
    
    const bidAmountWei = ethers.utils.parseEther(bidAmount);
    
    try {
      const tx = await this.contract!.placeBid(auctionId, {
        value: bidAmountWei
      });
      
      return await tx.wait();
    } catch (error: any) {
      console.error('❌ Failed to place bid:', error);
      throw error;
    }
  }

  // End auction using Para wallet
  async endAuction(auctionId: number) {
    this.ensureInitialized();
    
    try {
      const tx = await this.contract!.endAuction(auctionId);
      return await tx.wait();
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

  // Withdraw bid using Para wallet
  async withdrawBid(auctionId: number) {
    this.ensureInitialized();
    
    try {
      const tx = await this.contract!.withdrawBid(auctionId);
      return await tx.wait();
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

  // Burn NFT for meeting using Para wallet
  async burnNFTForMeeting(tokenId: number) {
    this.ensureInitialized();
    
    try {
      const tx = await this.contract!.burnNFTForMeeting(tokenId);
      return await tx.wait();
    } catch (error: any) {
      console.error('❌ Failed to burn NFT for meeting:', error);
      throw error;
    }
  }

  async getBidderStats(bidderAddress: string) {
    this.ensureInitialized();
    return await this.contract!.getBidderStats(bidderAddress);
  }

  // Get NFT token URI (read-only, no wallet needed)
  async tokenURI(tokenId: number) {
    this.ensureInitialized();
    return await this.contract!.tokenURI(tokenId);
  }
}

