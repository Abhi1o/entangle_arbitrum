// ============================================================================
// MarketplaceService - Enhanced with WebSocket Support
// ============================================================================
//
// This service provides a comprehensive interface for interacting with the
// NFT marketplace smart contracts, now enhanced with real-time WebSocket
// event listening capabilities.
//
// Features:
// - WebSocket-based real-time event listening
// - Automatic HTTP fallback when WebSocket fails
// - Connection pooling and management
// - Comprehensive error handling and recovery
// - Transaction management with retry logic
// - Event subscription management
//
// Requirements Implemented:
// - 1.1-1.5: WebSocket configuration and transport
// - 2.1-2.5: WebSocket transport implementation
// - 3.1-3.8: Automatic reconnection logic
// - 4.1-4.5: HTTP fallback mechanism
// - 5.1-5.5: Connection health monitoring
// - 6.1-6.5: Error handling and recovery
// - 7.1-7.5: Event listener management
// - 8.1-8.5: Performance optimization
// - 10.1-10.5: Backward compatibility
// ============================================================================

import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  webSocket,
  parseUnits,
  formatUnits,
  getContract,
  encodeFunctionData,
  type PublicClient,
  type WalletClient,
  type Transport,
  type TransactionReceipt,
  type Address,
  type Hash,
  type Chain
} from 'viem';
import { ethers } from 'ethers';
import { ParaEthersSigner } from '@getpara/ethers-v6-integration';
import { env } from './env-config';
import NFT_MARKETPLACE_ABI from '@/contracts/contracts/NFTMarketplace.abi.json';
import { getNetworkConfig, getCurrentNetwork, type SupportedNetwork } from './contract/config';
import { getMonitoringService } from './marketplace-monitoring';
import { TransportManagerImpl, type TransportManager, TransportType } from './transport-manager';
import { ConnectionManagerImpl, type ConnectionManager, type ConnectionState } from './connection-manager';
import { EventListenerManagerImpl, type EventListenerManager } from './event-listener-manager';
import { HTTPFallbackManagerImpl, type HTTPFallbackManager } from './http-fallback-manager';
import { WebSocketError, WebSocketErrorCode, createWebSocketError } from './websocket-errors';
import {
  notifyWebSocketErrorThrottled,
  notifyHTTPFallbackActivated,
  notifyWebSocketRestored,
  notifyReconnecting
} from './websocket-error-notifier';
import { getConnectionPool, type ConnectionPool } from './connection-pool';

// ============================================================================
// ERC20 ABI FOR TOKEN APPROVALS
// ============================================================================

const ERC20_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: 'balance', type: 'uint256' }]
  }
] as const;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface MarketplaceEventHandler {
  onListingCreated?: (event: any) => void;
  onOfferCreated?: (event: any) => void;
  onTradeExecuted?: (event: any) => void;
  onListingCancelled?: (event: any) => void;
  onOfferCancelled?: (event: any) => void;
}

export interface Listing {
  id: string;
  tokenId: string;
  seller: Address;
  price: string;
  creatorToken: Address;
  expiresAt: number;
  isActive: boolean;
}

export interface Offer {
  id: string;
  tokenId: string;
  buyer: Address;
  amount: string;
  creatorToken: Address;
  expiresAt: number;
  isActive: boolean;
}

export interface TradeHistory {
  tokenId: string;
  buyer: Address;
  seller: Address;
  price: string;
  timestamp: number;
  transactionHash: Hash;
}

export interface TradingWindow {
  isActive: boolean;
  expiresAt: number;
  timeRemaining: number;
  reason: 'active' | 'expired' | 'not_started';
}

export interface TransactionParams {
  to: Address;
  data: `0x${string}`;
  value: bigint;
}

// ============================================================================
// MARKETPLACE SERVICE IMPLEMENTATION
// ============================================================================

/**
 * Enhanced MarketplaceService with WebSocket support
 *
 * This service provides comprehensive marketplace functionality with real-time
 * event listening capabilities through WebSocket connections.
 */
export class MarketplaceService {
  private static instance: MarketplaceService | null = null;

  // Core properties
  private network: SupportedNetwork;
  private publicClient: PublicClient | null = null;
  private walletClient: WalletClient | null = null;
  private contract: any = null;
  private marketplaceAddress: Address | null = null;
  private _isInitialized: boolean = false;

  // Para integration
  private paraClient: any = null;
  private accountData: any = null;
  private paraEthersSigner: ParaEthersSigner | null = null;

  // WebSocket and connection management
  private transportManager: TransportManager;
  private connectionManager: ConnectionManager;
  private eventListenerManager: EventListenerManager;
  private httpFallbackManager: HTTPFallbackManager;
  private connectionPool: ConnectionPool;
  private usingPooledConnection: boolean = false;

  private constructor(network: SupportedNetwork = getCurrentNetwork()) {
    this.network = network;

    // Get connection pool instance
    this.connectionPool = getConnectionPool();

    // Initialize managers (will be replaced by pooled connection if available)
    this.transportManager = new TransportManagerImpl();
    this.connectionManager = new ConnectionManagerImpl();
    this.eventListenerManager = new EventListenerManagerImpl();
    this.httpFallbackManager = new HTTPFallbackManagerImpl();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(network?: SupportedNetwork): MarketplaceService {
    if (!MarketplaceService.instance) {
      MarketplaceService.instance = new MarketplaceService(network);
    }
    return MarketplaceService.instance;
  }

  /**
   * Reset singleton instance (for testing)
   * Requirements: 9.5
   */
  public static resetInstance(): void {
    if (MarketplaceService.instance) {
      console.log('🔄 Resetting MarketplaceService singleton instance');

      // Ensure proper cleanup before resetting
      try {
        MarketplaceService.instance.cleanup();
      } catch (error) {
        console.error('❌ Error during cleanup on reset:', error);
      }

      MarketplaceService.instance = null;
      console.log('✅ MarketplaceService instance reset');
    }
  }

  /**
   * Check if the service is initialized
   */
  public isInitialized(): boolean {
    return this._isInitialized;
  }

  /**
   * Initialize the marketplace service
   * Requirements: 2.1, 2.2, 2.3
   */
  public async initialize(paraClient?: any, accountData?: any): Promise<void> {
    if (this._isInitialized) {
      console.log('✅ MarketplaceService already initialized');
      return;
    }

    console.log('🚀 Initializing MarketplaceService with WebSocket support...');
    console.log('🔍 [initialize] Network:', this.network);
    console.log('🔍 [initialize] Para client provided:', !!paraClient);
    console.log('🔍 [initialize] Account data provided:', !!accountData);

    try {
      // Try to get pooled connection first
      // Requirements: 8.3
      const pooledConnection = await this.connectionPool.acquire(this.network);

      if (pooledConnection) {
        console.log('✅ Using pooled connection');
        this.publicClient = pooledConnection.publicClient;
        this.transportManager = pooledConnection.transportManager;
        this.connectionManager = pooledConnection.connectionManager;
        this.usingPooledConnection = true;
      } else {
        console.log('🔧 Creating new connection');
        await this.initializeNewConnection();
      }

      // Set up marketplace address
      console.log('🔍 [initialize] Getting network config for:', this.network);
      const config = getNetworkConfig(this.network);
      console.log('🔍 [initialize] Config received:', {
        hasConfig: !!config,
        hasChain: !!config?.chain,
        hasContractAddress: !!config?.contractAddress,
        hasRpcUrl: !!config?.rpcUrl,
        config: config
      });
      // Use the marketplace contract address, not the auction contract address
      const marketplaceAddr = env.getNftMarketplaceAddress();
      if (!marketplaceAddr) {
        throw new Error('NFT Marketplace address not configured. Please set NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS in .env.local');
      }
      this.marketplaceAddress = marketplaceAddr as Address;

      console.log('🔧 Network config:', {
        network: this.network,
        marketplaceAddress: this.marketplaceAddress,
        auctionContractAddress: config.contractAddress,
        rpcUrl: config.rpcUrl,
        wsUrl: config.wsUrl
      });

      // Create contract instance
      console.log('🔍 [initialize] Checking contract creation requirements:', {
        hasPublicClient: !!this.publicClient,
        hasMarketplaceAddress: !!this.marketplaceAddress,
        marketplaceAddress: this.marketplaceAddress
      });
      
      if (this.publicClient && this.marketplaceAddress) {
        console.log('🔧 Creating contract instance...');
        this.contract = getContract({
          address: this.marketplaceAddress,
          abi: NFT_MARKETPLACE_ABI as any,
          client: this.publicClient
        });
        console.log('✅ Contract instance created');
      } else {
        console.error('❌ Cannot create contract - missing requirements');
      }

      // Set up connection event handlers
      // Requirements: 6.1, 6.2, 6.3
      this.setupConnectionEventHandlers();

      // Initialize Para wallet for transactions if provided
      if (paraClient && accountData?.embedded?.wallets?.[0]) {
        console.log('🔧 Initializing Para wallet integration...');
        this.paraClient = paraClient;
        this.accountData = accountData;
        
        try {
          const walletAddress = accountData.embedded.wallets[0].address as Address;
          const walletId = accountData.embedded.wallets[0].id;
          
          // Create ethers provider for Para integration (SAME AS AUCTION SERVICE)
          const ethersProvider = new ethers.JsonRpcProvider(config.rpcUrl);
          
          // Create ParaEthersSigner (SAME AS AUCTION SERVICE)
          this.paraEthersSigner = new ParaEthersSigner(paraClient, ethersProvider, walletId);
          
          console.log('✅ ParaEthersSigner created for wallet:', walletAddress);
          console.log('✅ Wallet ID:', walletId);
        } catch (walletError) {
          console.error('⚠️ Failed to create ParaEthersSigner:', walletError);
          console.log('⚠️ Continuing in read-only mode');
        }
      } else {
        console.log('⚠️ No Para wallet provided - read-only mode');
      }

      this._isInitialized = true;
      console.log('✅ MarketplaceService initialized successfully');

    } catch (error) {
      console.error('❌ Failed to initialize MarketplaceService:', error);
      throw error;
    }
  }

  /**
   * Initialize new connection with WebSocket support
   * Requirements: 2.1, 2.2
   */
  private async initializeNewConnection(): Promise<void> {
    console.log('🔍 [initializeNewConnection] START - Network:', this.network);
    const config = getNetworkConfig(this.network);
    console.log('🔍 [initializeNewConnection] Config:', {
      hasConfig: !!config,
      hasChain: !!config?.chain,
      chainId: config?.chain?.id,
      chainName: config?.chain?.name,
      hasRpcUrl: !!config?.rpcUrl,
      hasWsUrl: !!config?.wsUrl,
      rpcUrl: config?.rpcUrl,
      wsUrl: config?.wsUrl
    });

    // Configure transport with WebSocket and HTTP fallback
    // Requirements: 1.1, 1.2, 1.5
    const transportConfig = {
      wsUrl: config.wsUrl,
      httpUrl: config.rpcUrl,
      network: this.network
    };

    console.log('🔍 [initializeNewConnection] Selecting transport...');
    const transport = this.transportManager.selectTransport(transportConfig);
    console.log('🔍 [initializeNewConnection] Transport selected:', !!transport);

    // Create public client
    console.log('🔍 [initializeNewConnection] Creating public client with chain:', config.chain);
    this.publicClient = createPublicClient({
      chain: config.chain,
      transport
    });
    console.log('🔍 [initializeNewConnection] Public client created:', !!this.publicClient);

    // Initialize connection manager
    // Requirements: 5.1, 5.2
    this.connectionManager.initialize(transport);

    // Initialize HTTP fallback manager
    // Requirements: 4.1
    this.httpFallbackManager.initialize(this.publicClient);

    console.log('✅ New connection initialized');
  }

  /**
   * Set up connection event handlers
   * Requirements: 6.1, 6.2, 6.3
   */
  private setupConnectionEventHandlers(): void {
    // Handle WebSocket errors
    // Requirements: 6.1, 6.2
    this.connectionManager.onError((wsError: WebSocketError) => {
      console.error('🔌 WebSocket error:', wsError);

      // Notify user of error (throttled)
      // Requirements: 6.5
      notifyWebSocketErrorThrottled(wsError);

      // Check if we've exceeded max retries or have non-recoverable error
      const state = this.connectionManager.getState();

      // Trigger fallback for non-recoverable errors
      // Requirements: 6.4
      if (state.status === 'failed' || !wsError.recoverable) {
        console.log('🔄 Activating HTTP fallback due to:', {
          reason: state.status === 'failed' ? 'max retries exceeded' : 'non-recoverable error',
          error: wsError.message
        });

        this.activateHTTPFallback();
      }

      // Trigger reconnection for recoverable errors
      // Requirements: 3.2, 3.3
      if (wsError.recoverable && state.status !== 'failed') {
        console.log('🔄 Error is recoverable, reconnection will be attempted');
      }
    });

    // Handle successful reconnection
    // Requirements: 3.7
    this.connectionManager.onReconnect(() => {
      console.log('✅ WebSocket reconnected successfully');

      // Attempt to restore WebSocket from HTTP fallback
      // Requirements: 4.5
      this.attemptWebSocketRestoration();
    });
  }

  /**
   * Activate HTTP fallback mode
   * Requirements: 4.1, 4.2, 4.4
   */
  private async activateHTTPFallback(): Promise<void> {
    try {
      console.log('🔄 Activating HTTP fallback...');

      // Recreate public client with HTTP transport
      const config = getNetworkConfig(this.network);
      const transport = http(config.rpcUrl);

      this.publicClient = createPublicClient({
        chain: config.chain,
        transport
      });

      // Initialize HTTP fallback manager
      this.httpFallbackManager.initialize(this.publicClient);

      // Re-subscribe all events using HTTP polling
      // Requirements: 7.2, 7.3
      if (this.marketplaceAddress) {
        await this.eventListenerManager.resubscribeAll(
          this.publicClient,
          this.marketplaceAddress,
          NFT_MARKETPLACE_ABI as readonly unknown[]
        );
      }

      // Start periodic WebSocket restoration attempts
      // Requirements: 4.5
      this.httpFallbackManager.startRestorationAttempts(async () => {
        return await this.attemptWebSocketRestoration();
      });

      console.log('✅ HTTP fallback activated');

      // Notify user about fallback activation
      // Requirements: 6.5
      notifyHTTPFallbackActivated();

    } catch (error) {
      console.error('❌ Failed to activate HTTP fallback:', error);

      // Notify user about fallback failure
      const wsError = createWebSocketError(error, WebSocketErrorCode.UNKNOWN_ERROR);
      notifyWebSocketErrorThrottled(wsError);
    }
  }

  /**
   * Attempt to restore WebSocket connection from HTTP fallback
   * Requirements: 4.5
   */
  private async attemptWebSocketRestoration(): Promise<boolean> {
    try {
      console.log('🔄 Attempting to restore WebSocket connection...');

      // Try to restore WebSocket
      const restored = await this.transportManager.restoreWebSocket();

      if (restored) {
        // Recreate public client with WebSocket transport
        const config = getNetworkConfig(this.network);
        const transportConfig = { wsUrl: config.wsUrl, httpUrl: config.rpcUrl, network: this.network };
        const transport = this.transportManager.selectTransport(transportConfig);

        this.publicClient = createPublicClient({
          chain: config.chain,
          transport
        });

        // Re-initialize connection manager
        this.connectionManager.initialize(transport);
        this.setupConnectionEventHandlers();

        // Re-subscribe all events
        // Requirements: 7.2
        if (this.marketplaceAddress) {
          await this.eventListenerManager.resubscribeAll(
            this.publicClient,
            this.marketplaceAddress,
            NFT_MARKETPLACE_ABI as readonly unknown[]
          );
        }

        console.log('✅ WebSocket connection restored successfully');
        notifyWebSocketRestored();
        return true;
      }

      return false;

    } catch (error) {
      console.error('❌ Failed to restore WebSocket connection:', error);
      return false;
    }
  }

  /**
   * Clean up resources
   * Requirements: 8.4, 8.5
   */
  public cleanup(): void {
    console.log('🧹 Cleaning up MarketplaceService resources...');

    // Clean up event listeners
    // Requirements: 7.5
    this.eventListenerManager?.clearAll();
    this.httpFallbackManager?.cleanup();

    // Clean up connections
    if (!this.usingPooledConnection) {
      this.connectionManager?.cleanup();
      this.transportManager?.cleanup();
    }

    // Release pooled connection
    // Requirements: 8.3
    if (this.usingPooledConnection && this.connectionPool) {
      this.connectionPool.release(this.network);
    }

    // Clear references
    this.publicClient = null;
    this.walletClient = null;
    this.contract = null;

    console.log('✅ MarketplaceService cleanup completed');
  }

  // ============================================================================
  // EVENT LISTENING
  // ============================================================================

  /**
   * Set up event listeners for marketplace events
   * Requirements: 7.1, 7.2, 7.3, 7.4
   */
  public setupEventListeners(
    handlers: MarketplaceEventHandler,
    tokenId?: string
  ): () => void {
    this.ensureInitialized();

    if (!this.publicClient || !this.marketplaceAddress) {
      throw new Error('MarketplaceService not properly initialized');
    }

    console.log('🎧 Setting up event listeners:', { tokenId, handlers });

    const subscriptionIds: string[] = [];

    // Set up individual event listeners
    if (handlers.onListingCreated) {
      const id = this.eventListenerManager.subscribe(
        this.publicClient,
        this.marketplaceAddress,
        NFT_MARKETPLACE_ABI as readonly unknown[],
        'ListingCreated',
        handlers.onListingCreated,
        { tokenId }
      );
      subscriptionIds.push(id);
    }

    if (handlers.onOfferCreated) {
      const id = this.eventListenerManager.subscribe(
        this.publicClient,
        this.marketplaceAddress,
        NFT_MARKETPLACE_ABI as readonly unknown[],
        'OfferCreated',
        handlers.onOfferCreated,
        { tokenId }
      );
      subscriptionIds.push(id);
    }

    if (handlers.onTradeExecuted) {
      const id = this.eventListenerManager.subscribe(
        this.publicClient,
        this.marketplaceAddress,
        NFT_MARKETPLACE_ABI as readonly unknown[],
        'TradeExecuted',
        handlers.onTradeExecuted,
        { tokenId }
      );
      subscriptionIds.push(id);
    }

    if (handlers.onListingCancelled) {
      const id = this.eventListenerManager.subscribe(
        this.publicClient,
        this.marketplaceAddress,
        NFT_MARKETPLACE_ABI as readonly unknown[],
        'ListingCancelled',
        handlers.onListingCancelled,
        { tokenId }
      );
      subscriptionIds.push(id);
    }

    if (handlers.onOfferCancelled) {
      const id = this.eventListenerManager.subscribe(
        this.publicClient,
        this.marketplaceAddress,
        NFT_MARKETPLACE_ABI as readonly unknown[],
        'OfferCancelled',
        handlers.onOfferCancelled,
        { tokenId }
      );
      subscriptionIds.push(id);
    }

    // Return cleanup function
    // Requirements: 7.5
    return () => {
      subscriptionIds.forEach(id => {
        this.eventListenerManager.unsubscribe(id);
      });
    };
  }

  /**
   * Remove all event listeners
   * Requirements: 7.5
   */
  public removeEventListeners(): void {
    console.log('🔇 Removing all event listeners');
    this.eventListenerManager?.clearAll();
    this.httpFallbackManager?.cleanup();
  }

  // ============================================================================
  // STATUS AND MONITORING
  // ============================================================================

  /**
   * Get connection state
   * Requirements: 5.2
   */
  public getConnectionState(): ConnectionState {
    return this.connectionManager?.getState() || {
      status: 'disconnected',
      uptime: 0,
      reconnectAttempts: 0,
      lastConnected: null,
      lastDisconnected: null,
      totalConnections: 0,
      failureCount: 0
    };
  }

  /**
   * Check if WebSocket is connected
   * Requirements: 5.2
   */
  public isWebSocketConnected(): boolean {
    return this.connectionManager?.isHealthy() &&
           this.transportManager?.getCurrentTransportType() === TransportType.WEBSOCKET;
  }

  /**
   * Get connection metrics
   * Requirements: 5.4
   */
  public getConnectionMetrics(): {
    transportType: TransportType;
    connectionState: ConnectionState;
    metrics: {
      uptime: number;
      uptimeFormatted: string;
      totalConnections: number;
      failureCount: number;
      reconnectAttempts: number;
      isHealthy: boolean;
      lastConnected: string | null;
      lastDisconnected: string | null;
    };
  } {
    const state = this.connectionManager.getState();
    return {
      transportType: this.transportManager.getCurrentTransportType(),
      connectionState: this.connectionManager.getState(),
      metrics: {
        uptime: state.uptime,
        uptimeFormatted: `${Math.floor(state.uptime / 1000)}s`,
        totalConnections: state.totalConnections,
        failureCount: state.failureCount,
        reconnectAttempts: state.reconnectAttempts,
        isHealthy: this.connectionManager.isHealthy(),
        lastConnected: state.lastConnected ? new Date(state.lastConnected).toISOString() : null,
        lastDisconnected: state.lastDisconnected ? new Date(state.lastDisconnected).toISOString() : null,
      },
    };
  }

  /**
   * Get transport type
   * Requirements: 5.2
   */
  public getTransportType(): TransportType {
    return this.transportManager?.getCurrentTransportType() || TransportType.HTTP;
  }

  /**
   * Check if connection is healthy
   * Requirements: 5.2
   */
  public isConnectionHealthy(): boolean {
    return this.connectionManager?.isHealthy() || false;
  }

  /**
   * Get resource usage statistics
   * Requirements: 8.5
   */
  public getResourceStats(): {
    isInitialized: boolean;
    usingPooledConnection: boolean;
    activeSubscriptions: number;
    maxSubscriptions: number;
    isAtCapacity: boolean;
    transportType: TransportType;
    connectionHealth: boolean;
  } {
    const subscriptions = this.eventListenerManager.getActiveSubscriptions();
    return {
      isInitialized: this._isInitialized,
      usingPooledConnection: this.usingPooledConnection,
      activeSubscriptions: subscriptions.length,
      maxSubscriptions: 50, // From requirements 8.5
      isAtCapacity: subscriptions.length >= 50,
      transportType: this.transportManager?.getCurrentTransportType() || TransportType.HTTP,
      connectionHealth: this.isConnectionHealthy(),
    };
  }

  // ============================================================================
  // MARKETPLACE OPERATIONS
  // ============================================================================

  /**
   * Check creator token balance for a user
   */
  public async checkCreatorTokenBalance(
    userAddress: Address,
    tokenAddress: Address
  ): Promise<string> {
    console.log('🔍 [checkCreatorTokenBalance] START');
    console.log('🔍 [checkCreatorTokenBalance] userAddress:', userAddress);
    console.log('🔍 [checkCreatorTokenBalance] tokenAddress:', tokenAddress);
    console.log('� [checckCreatorTokenBalance] _isInitialized:', this._isInitialized);
    console.log('🔍 [checkCreatorTokenBalance] publicClient exists:', !!this.publicClient);
    console.log('🔍 [checkCreatorTokenBalance] marketplaceAddress:', this.marketplaceAddress);

    try {
      this.ensureInitialized();
      console.log('✅ [checkCreatorTokenBalance] Service initialized');
    } catch (error) {
      console.error('❌ [checkCreatorTokenBalance] Service not initialized:', error);
      throw error;
    }

    try {
      console.log('💰 [checkCreatorTokenBalance] Calling readContract...');

      // Read ERC20 balance
      const balance = await this.publicClient!.readContract({
        address: tokenAddress,
        abi: [
          {
            name: 'balanceOf',
            type: 'function',
            stateMutability: 'view',
            inputs: [{ name: 'account', type: 'address' }],
            outputs: [{ name: 'balance', type: 'uint256' }]
          }
        ] as const,
        functionName: 'balanceOf',
        args: [userAddress]
      });

      console.log('✅ [checkCreatorTokenBalance] Raw balance from contract:', balance);
      console.log('✅ [checkCreatorTokenBalance] Balance type:', typeof balance);
      console.log('✅ [checkCreatorTokenBalance] Balance toString:', balance?.toString());

      const formattedBalance = formatUnits(BigInt(balance?.toString() || '0'), 18);
      console.log('✅ [checkCreatorTokenBalance] Formatted balance:', formattedBalance);

      return formattedBalance;
    } catch (error) {
      console.error('❌ [checkCreatorTokenBalance] Error details:', {
        error,
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      return '0';
    }
  }

  /**
   * Create a new listing
   */
  public async createListing(
    tokenId: string,
    price: string,
    creatorToken: Address,
    expiresAt: number
  ): Promise<TransactionReceipt> {
    this.ensureInitialized();

    if (!this.walletClient) {
      throw new Error('Wallet not connected. Please connect your Para wallet to create listings.');
    }

    if (!this.marketplaceAddress) {
      throw new Error('Marketplace contract not initialized');
    }

    try {
      console.log('📝 Creating listing:', { tokenId, price, creatorToken, expiresAt });

      const priceWei = parseUnits(price, 18);

      // Step 1: Send createListing transaction
      console.log('📝 Sending createListing transaction...');
      
      const hash = await this.walletClient.writeContract({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'createListing',
        args: [BigInt(tokenId), priceWei, creatorToken, BigInt(expiresAt)],
        chain: undefined
      } as any);

      console.log('⏳ Waiting for createListing transaction:', hash);
      
      // Step 2: Wait for confirmation
      const receipt = await this.publicClient!.waitForTransactionReceipt({ 
        hash,
        confirmations: 1
      });

      if (receipt.status === 'reverted') {
        throw new Error('Create listing transaction failed');
      }

      console.log('✅ Listing created successfully:', receipt);
      
      // Step 3: Emit monitoring event (if available)
      try {
        const monitoringService = getMonitoringService();
        if (monitoringService && typeof (monitoringService as any).recordTransaction === 'function') {
          (monitoringService as any).recordTransaction('createListing', receipt);
        }
      } catch (monitorError) {
        console.warn('⚠️ Failed to record monitoring event:', monitorError);
      }

      return receipt;

    } catch (error: any) {
      console.error('❌ Failed to create listing:', error);
      
      // Parse error for user-friendly messages
      if (error.message?.includes('user rejected') || error.message?.includes('User denied')) {
        throw new Error('Transaction was cancelled by user');
      } else if (error.message?.includes('Wallet not connected')) {
        throw new Error('Please connect your Para wallet to create listings');
      } else if (error.message?.includes('not owner')) {
        throw new Error('You must own this NFT to create a listing');
      }
      
      throw error;
    }
  }

  /**
   * Make an offer - USING PARA WALLET WITH ETHERS (SAME AS AUCTION SERVICE)
   */
  public async makeOffer(
    tokenId: string,
    amount: string,
    creatorToken: Address,
    expiresAt: number
  ): Promise<TransactionReceipt> {
    console.log('🔍 [makeOffer] START');
    console.log('🔍 [makeOffer] Parameters:', { tokenId, amount, creatorToken, expiresAt });
    
    this.ensureInitialized();
    console.log('✅ [makeOffer] Service initialized');

    if (!this.paraEthersSigner) {
      console.error('❌ [makeOffer] ParaEthersSigner not available');
      throw new Error('Wallet not connected. Please connect your Para wallet to make offers.');
    }
    console.log('✅ [makeOffer] ParaEthersSigner available');

    if (!this.marketplaceAddress) {
      console.error('❌ [makeOffer] Marketplace address not set');
      throw new Error('Marketplace contract not initialized');
    }
    console.log('✅ [makeOffer] Marketplace address:', this.marketplaceAddress);

    try {
      console.log('💡 [makeOffer] Starting offer creation process');
      console.log('💡 [makeOffer] Token ID:', tokenId);
      console.log('💡 [makeOffer] Amount:', amount);
      console.log('💡 [makeOffer] Creator Token:', creatorToken);
      console.log('💡 [makeOffer] Expires At:', expiresAt, '(', new Date(expiresAt * 1000).toISOString(), ')');

      const amountWei = parseUnits(amount, 18);
      console.log('💰 [makeOffer] Amount in Wei:', amountWei.toString());
      
      const walletAddress = this.accountData?.embedded?.wallets?.[0]?.address as Address;
      console.log('👛 [makeOffer] Wallet address:', walletAddress);

      // Step 1: Check current token allowance
      console.log('🔍 [makeOffer] STEP 1: Checking token allowance...');
      console.log('🔍 [makeOffer] Token address:', creatorToken);
      console.log('🔍 [makeOffer] Spender (marketplace):', this.marketplaceAddress);
      
      const currentAllowance = await this.publicClient!.readContract({
        address: creatorToken,
        abi: ERC20_ABI,
        functionName: 'allowance',
        args: [walletAddress, this.marketplaceAddress!]
      }) as bigint;

      console.log('📊 [makeOffer] Current allowance (Wei):', currentAllowance.toString());
      console.log('📊 [makeOffer] Current allowance (formatted):', formatUnits(currentAllowance, 18));
      console.log('📊 [makeOffer] Required amount (Wei):', amountWei.toString());
      console.log('📊 [makeOffer] Needs approval:', currentAllowance < amountWei);

      // Step 2: Approve tokens if needed - USING ETHERS WITH PARA SIGNER
      if (currentAllowance < amountWei) {
        console.log('🔐 [makeOffer] STEP 2: Approving tokens for marketplace...');
        console.log('🔐 [makeOffer] Approval details:', {
          token: creatorToken,
          spender: this.marketplaceAddress,
          amount: amountWei.toString()
        });
        
        try {
          // Create ERC20 contract with ParaEthersSigner (SAME AS AUCTION SERVICE)
          const erc20Contract = new ethers.Contract(
            creatorToken,
            ERC20_ABI,
            this.paraEthersSigner
          );
          
          console.log('🔐 [makeOffer] Calling approve on ERC20 contract...');
          const approveTx = await erc20Contract.approve(this.marketplaceAddress, amountWei);
          console.log('✅ [makeOffer] Approval transaction sent:', approveTx.hash);
          console.log('⏳ [makeOffer] Waiting for approval confirmation...');
          
          const approveReceipt = await approveTx.wait();
          console.log('📋 [makeOffer] Approval receipt:', {
            status: approveReceipt.status,
            blockNumber: approveReceipt.blockNumber,
            gasUsed: approveReceipt.gasUsed?.toString()
          });
          
          if (approveReceipt.status !== 1) {
            console.error('❌ [makeOffer] Approval transaction reverted');
            throw new Error('Token approval transaction failed');
          }
          
          console.log('✅ [makeOffer] Tokens approved successfully');
        } catch (approveError) {
          console.error('❌ [makeOffer] Approval failed:', approveError);
          throw approveError;
        }
      } else {
        console.log('✅ [makeOffer] Sufficient allowance already exists, skipping approval');
      }

      // Step 3: Make offer transaction - USING ETHERS WITH PARA SIGNER
      console.log('📝 [makeOffer] STEP 3: Sending makeOffer transaction...');
      console.log('📝 [makeOffer] Transaction details:', {
        contract: this.marketplaceAddress,
        function: 'makeOffer',
        args: {
          tokenId: tokenId,
          amount: amountWei.toString(),
          creatorToken: creatorToken,
          expiresAt: expiresAt
        }
      });
      
      try {
        // Create marketplace contract with ParaEthersSigner (SAME AS AUCTION SERVICE)
        const marketplaceContract = new ethers.Contract(
          this.marketplaceAddress,
          NFT_MARKETPLACE_ABI,
          this.paraEthersSigner
        );
        
        console.log('📝 [makeOffer] Calling makeOffer on marketplace contract...');
        const tx = await marketplaceContract.makeOffer(
          BigInt(tokenId),
          amountWei,
          creatorToken,
          BigInt(expiresAt)
        );
        
        console.log('✅ [makeOffer] Transaction sent:', tx.hash);
        console.log('⏳ [makeOffer] Waiting for transaction confirmation...');
      
        // Step 4: Wait for confirmation
        const receipt = await tx.wait();

        console.log('📋 [makeOffer] Transaction receipt:', {
          status: receipt.status,
          blockNumber: receipt.blockNumber,
          gasUsed: receipt.gasUsed?.toString(),
          transactionHash: receipt.hash
        });

        if (receipt.status !== 1) {
          console.error('❌ [makeOffer] Transaction reverted');
          throw new Error('Make offer transaction failed');
        }

        console.log('✅ [makeOffer] Offer created successfully!');
        console.log('✅ [makeOffer] Transaction hash:', receipt.hash);
      
        // Step 5: Emit monitoring event (if available)
        try {
          const monitoringService = getMonitoringService();
          if (monitoringService && typeof (monitoringService as any).recordTransaction === 'function') {
            (monitoringService as any).recordTransaction('makeOffer', receipt);
          }
        } catch (monitorError) {
          console.warn('⚠️ Failed to record monitoring event:', monitorError);
        }

        // Convert ethers receipt to viem format (SAME AS AUCTION SERVICE)
        return this.convertEthersReceiptToViem(receipt);
      } catch (txError) {
        console.error('❌ [makeOffer] Transaction error:', txError);
        throw txError;
      }

    } catch (error: any) {
      console.error('❌ [makeOffer] FAILED:', error);
      console.error('❌ [makeOffer] Error type:', error.constructor.name);
      console.error('❌ [makeOffer] Error message:', error.message);
      console.error('❌ [makeOffer] Error stack:', error.stack);
      
      // Parse error for user-friendly messages
      if (error.message?.includes('insufficient funds') || error.message?.includes('insufficient balance')) {
        const friendlyError = new Error('Insufficient token balance to make this offer. Please get more tokens.');
        console.error('❌ [makeOffer] User-friendly error:', friendlyError.message);
        throw friendlyError;
      } else if (error.message?.includes('user rejected') || error.message?.includes('User denied')) {
        const friendlyError = new Error('Transaction was cancelled by user');
        console.error('❌ [makeOffer] User-friendly error:', friendlyError.message);
        throw friendlyError;
      } else if (error.message?.includes('Wallet not connected')) {
        const friendlyError = new Error('Please connect your Para wallet to make offers');
        console.error('❌ [makeOffer] User-friendly error:', friendlyError.message);
        throw friendlyError;
      } else if (error.message?.includes('Token approval')) {
        const friendlyError = new Error('Failed to approve tokens. Please try again.');
        console.error('❌ [makeOffer] User-friendly error:', friendlyError.message);
        throw friendlyError;
      } else if (error.message?.includes('Make offer transaction failed')) {
        const friendlyError = new Error('Failed to create offer. Please check your balance and try again.');
        console.error('❌ [makeOffer] User-friendly error:', friendlyError.message);
        throw friendlyError;
      }
      
      console.error('❌ [makeOffer] Throwing original error');
      throw error;
    }
  }

  /**
   * Buy NFT from listing
   * NOTE: This method requires the listing object to check token approval
   */
  public async buyNow(listingId: string, listing?: any): Promise<TransactionReceipt> {
    console.log('🔍 [buyNow] START');
    console.log('🔍 [buyNow] Listing ID:', listingId);
    
    this.ensureInitialized();

    if (!this.walletClient) {
      console.error('❌ [buyNow] Wallet client not available');
      throw new Error('Wallet not connected. Please connect your Para wallet to buy NFTs.');
    }

    if (!this.marketplaceAddress) {
      console.error('❌ [buyNow] Marketplace address not set');
      throw new Error('Marketplace contract not initialized');
    }

    try {
      console.log('🛒 [buyNow] Starting purchase process');
      
      // If listing details provided, check token approval
      if (listing && listing.creatorToken && listing.price) {
        console.log('💰 [buyNow] Listing details:', {
          price: listing.price,
          creatorToken: listing.creatorToken
        });
        
        const walletAddress = (typeof this.walletClient.account === 'string' 
          ? this.walletClient.account 
          : this.walletClient.account?.address) as Address;
        
        const priceWei = parseUnits(listing.price, 18);
        
        // Check token allowance
        console.log('🔍 [buyNow] Checking token allowance...');
        const currentAllowance = await this.publicClient!.readContract({
          address: listing.creatorToken as Address,
          abi: ERC20_ABI,
          functionName: 'allowance',
          args: [walletAddress, this.marketplaceAddress!]
        }) as bigint;
        
        console.log('📊 [buyNow] Current allowance:', formatUnits(currentAllowance, 18));
        console.log('📊 [buyNow] Required:', listing.price);
        
        // Approve if needed
        if (currentAllowance < priceWei) {
          console.log('🔐 [buyNow] Approving tokens...');
          
          const approveHash = await this.walletClient.writeContract({
            address: listing.creatorToken as Address,
            abi: ERC20_ABI,
            functionName: 'approve',
            args: [this.marketplaceAddress, priceWei],
            chain: undefined
          } as any);
          
          console.log('⏳ [buyNow] Waiting for approval...');
          await this.publicClient!.waitForTransactionReceipt({ hash: approveHash });
          console.log('✅ [buyNow] Tokens approved');
        }
      }

      // Send buyNow transaction
      console.log('📝 [buyNow] Sending buyNow transaction...');
      
      const hash = await this.walletClient.writeContract({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'buyNow',
        args: [BigInt(listingId)],
        chain: undefined
      } as any);

      console.log('✅ [buyNow] Transaction sent:', hash);
      console.log('⏳ [buyNow] Waiting for confirmation...');
      
      const receipt = await this.publicClient!.waitForTransactionReceipt({ 
        hash,
        confirmations: 1
      });

      console.log('📋 [buyNow] Receipt:', {
        status: receipt.status,
        blockNumber: receipt.blockNumber
      });

      if (receipt.status === 'reverted') {
        console.error('❌ [buyNow] Transaction reverted');
        throw new Error('Buy now transaction failed');
      }

      console.log('✅ [buyNow] NFT purchased successfully!');

      return receipt;

    } catch (error: any) {
      console.error('❌ [buyNow] FAILED:', error);
      console.error('❌ [buyNow] Error message:', error.message);
      
      if (error.message?.includes('insufficient funds')) {
        throw new Error('Insufficient token balance to buy this NFT.');
      } else if (error.message?.includes('user rejected')) {
        throw new Error('Transaction was cancelled by user');
      }
      
      throw error;
    }
  }

  /**
   * Accept an offer
   */
  public async acceptOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    if (!this.walletClient) {
      throw new Error('Wallet not connected. Please connect your Para wallet to accept offers.');
    }

    if (!this.marketplaceAddress) {
      throw new Error('Marketplace contract not initialized');
    }

    try {
      console.log('✅ Accepting offer:', { tokenId, offerId });

      // Send acceptOffer transaction
      console.log('📝 Sending acceptOffer transaction...');
      
      const hash = await this.walletClient.writeContract({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'acceptOffer',
        args: [BigInt(tokenId), BigInt(offerId)],
        chain: undefined
      } as any);

      console.log('⏳ Waiting for acceptOffer transaction:', hash);
      
      const receipt = await this.publicClient!.waitForTransactionReceipt({ 
        hash,
        confirmations: 1
      });

      if (receipt.status === 'reverted') {
        throw new Error('Accept offer transaction failed');
      }

      console.log('✅ Offer accepted successfully:', receipt);

      return receipt;

    } catch (error: any) {
      console.error('❌ Failed to accept offer:', error);
      
      if (error.message?.includes('user rejected')) {
        throw new Error('Transaction was cancelled by user');
      } else if (error.message?.includes('not owner')) {
        throw new Error('You must own this NFT to accept offers');
      }
      
      throw error;
    }
  }

  /**
   * Cancel an offer
   */
  public async cancelOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    if (!this.walletClient) {
      throw new Error('Wallet not connected. Please connect your Para wallet to cancel offers.');
    }

    if (!this.marketplaceAddress) {
      throw new Error('Marketplace contract not initialized');
    }

    try {
      console.log('❌ Cancelling offer:', { tokenId, offerId });

      // Send cancelOffer transaction
      console.log('📝 Sending cancelOffer transaction...');
      
      const hash = await this.walletClient.writeContract({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'cancelOffer',
        args: [BigInt(tokenId), BigInt(offerId)],
        chain: undefined
      } as any);

      console.log('⏳ Waiting for cancelOffer transaction:', hash);
      
      const receipt = await this.publicClient!.waitForTransactionReceipt({ 
        hash,
        confirmations: 1
      });

      if (receipt.status === 'reverted') {
        throw new Error('Cancel offer transaction failed');
      }

      console.log('✅ Offer cancelled successfully:', receipt);

      return receipt;

    } catch (error: any) {
      console.error('❌ Failed to cancel offer:', error);
      
      if (error.message?.includes('user rejected')) {
        throw new Error('Transaction was cancelled by user');
      } else if (error.message?.includes('not offer owner')) {
        throw new Error('You can only cancel your own offers');
      }
      
      throw error;
    }
  }

  /**
   * Cancel a listing
   */
  public async cancelListing(listingId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    if (!this.walletClient) {
      throw new Error('Wallet not connected. Please connect your Para wallet to cancel listings.');
    }

    if (!this.marketplaceAddress) {
      throw new Error('Marketplace contract not initialized');
    }

    try {
      console.log('❌ Cancelling listing:', listingId);

      // Send cancelListing transaction
      console.log('📝 Sending cancelListing transaction...');
      
      const hash = await this.walletClient.writeContract({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'cancelListing',
        args: [BigInt(listingId)],
        chain: undefined
      } as any);

      console.log('⏳ Waiting for cancelListing transaction:', hash);
      
      const receipt = await this.publicClient!.waitForTransactionReceipt({ 
        hash,
        confirmations: 1
      });

      if (receipt.status === 'reverted') {
        throw new Error('Cancel listing transaction failed');
      }

      console.log('✅ Listing cancelled successfully:', receipt);

      return receipt;

    } catch (error: any) {
      console.error('❌ Failed to cancel listing:', error);
      
      if (error.message?.includes('user rejected')) {
        throw new Error('Transaction was cancelled by user');
      } else if (error.message?.includes('not seller')) {
        throw new Error('You can only cancel your own listings');
      }
      
      throw error;
    }
  }

  /**
   * Withdraw expired offer
   */
  public async withdrawExpiredOffer(tokenId: string, offerId: string): Promise<TransactionReceipt> {
    this.ensureInitialized();

    if (!this.walletClient) {
      throw new Error('Wallet not connected. Please connect your Para wallet to withdraw offers.');
    }

    if (!this.marketplaceAddress) {
      throw new Error('Marketplace contract not initialized');
    }

    try {
      console.log('💰 Withdrawing expired offer:', { tokenId, offerId });

      // Send withdrawExpiredOffer transaction
      console.log('📝 Sending withdrawExpiredOffer transaction...');
      
      const hash = await this.walletClient.writeContract({
        address: this.marketplaceAddress,
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'withdrawExpiredOffer',
        args: [BigInt(tokenId), BigInt(offerId)],
        chain: undefined
      } as any);

      console.log('⏳ Waiting for withdrawExpiredOffer transaction:', hash);
      
      const receipt = await this.publicClient!.waitForTransactionReceipt({ 
        hash,
        confirmations: 1
      });

      if (receipt.status === 'reverted') {
        throw new Error('Withdraw expired offer transaction failed');
      }

      console.log('✅ Expired offer withdrawn successfully:', receipt);

      return receipt;

    } catch (error: any) {
      console.error('❌ Failed to withdraw expired offer:', error);
      
      if (error.message?.includes('user rejected')) {
        throw new Error('Transaction was cancelled by user');
      } else if (error.message?.includes('not expired')) {
        throw new Error('This offer has not expired yet');
      } else if (error.message?.includes('not offer owner')) {
        throw new Error('You can only withdraw your own offers');
      }
      
      throw error;
    }
  }

  /**
   * Get trading window for a token
   * Trading window: From auction end until meeting starts (no 24-hour limit)
   */
  public async getTradingWindow(
    tokenId: string,
    auctionEndTime: number,
    meetingStartTime: number
  ): Promise<TradingWindow> {
    this.ensureInitialized();

    try {
      // Calculate trading window: auction end to meeting start (no 24-hour limit)
      const now = Math.floor(Date.now() / 1000);
      const expiresAt = meetingStartTime; // Only limited by meeting start time
      const isActive = now >= auctionEndTime && now < expiresAt;
      const timeRemaining = Math.max(0, expiresAt - now);

      let reason: 'active' | 'expired' | 'not_started';
      if (now < auctionEndTime) {
        reason = 'not_started';
      } else if (now >= expiresAt) {
        reason = 'expired';
      } else {
        reason = 'active';
      }

      console.log('🔍 [MARKETPLACE SERVICE] Trading Window Result:', {
        tokenId,
        now,
        nowDate: new Date(now * 1000).toLocaleString(),
        auctionEndTime,
        auctionEndDate: new Date(auctionEndTime * 1000).toLocaleString(),
        meetingStartTime,
        meetingStartDate: new Date(meetingStartTime * 1000).toLocaleString(),
        isActive,
        reason,
        timeRemaining,
        timeRemainingHours: (timeRemaining / 3600).toFixed(2),
        checks: {
          'now >= auctionEndTime': now >= auctionEndTime,
          'now < meetingStartTime': now < expiresAt
        }
      });

      return {
        isActive,
        expiresAt,
        timeRemaining,
        reason
      };
    } catch (error) {
      console.error('❌ Failed to get trading window:', error);
      throw error;
    }
  }

  /**
   * Get listing for a token
   */
  public async getListing(tokenId: string): Promise<Listing | null> {
    this.ensureInitialized();

    try {
      const result = await this.publicClient!.readContract({
        address: this.marketplaceAddress!,
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'getListing',
        args: [BigInt(tokenId)]
      });

      if (!result) return null;

      // Format the listing data
      const listing = result as any;
      return {
        id: listing.id?.toString() || tokenId,
        tokenId,
        seller: listing.seller as Address,
        price: formatUnits(BigInt(listing.price?.toString() || '0'), 18),
        creatorToken: listing.creatorToken as Address,
        expiresAt: Number(listing.expiresAt || 0),
        isActive: Boolean(listing.isActive)
      };
    } catch (error) {
      console.error('❌ Failed to get listing:', error);
      return null;
    }
  }

  /**
   * Get offers for a token
   */
  public async getOffers(tokenId: string): Promise<Offer[]> {
    this.ensureInitialized();

    try {
      const result = await this.publicClient!.readContract({
        address: this.marketplaceAddress!,
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'getOffers',
        args: [BigInt(tokenId)]
      });

      if (!result) return [];

      const offers = (result as any[]).map((offer, index) => ({
        id: offer.id?.toString() || index.toString(),
        offerId: offer.id?.toString() || index.toString(),
        tokenId,
        buyer: offer.buyer as Address,
        amount: formatUnits(BigInt(offer.amount?.toString() || '0'), 18),
        creatorToken: offer.creatorToken as Address,
        expiresAt: Number(offer.expiresAt || 0),
        isActive: Boolean(offer.isActive)
      }));

      return offers;
    } catch (error) {
      console.error('❌ Failed to get offers:', error);
      return [];
    }
  }

  /**
   * Get trade history for a token (Legacy marketplace only)
   * This method fetches historical trades from the legacy NFTMarketplace contract
   * 
   * @param tokenId - The NFT token ID
   * @returns Array of legacy trade history
   */
  public async getTradeHistory(tokenId: string): Promise<TradeHistory[]> {
    this.ensureInitialized();

    try {
      console.log('📊 Fetching legacy trade history for token:', tokenId);
      
      // Fetch TradeExecuted events from the legacy marketplace contract
      const logs = await this.publicClient!.getLogs({
        address: this.marketplaceAddress!,
        event: {
          type: 'event',
          name: 'TradeExecuted',
          inputs: [
            { type: 'uint256', name: 'tokenId', indexed: true },
            { type: 'address', name: 'buyer', indexed: true },
            { type: 'address', name: 'seller', indexed: true },
            { type: 'uint256', name: 'price' },
            { type: 'uint256', name: 'timestamp' }
          ]
        },
        args: {
          tokenId: BigInt(tokenId)
        },
        fromBlock: 'earliest',
        toBlock: 'latest'
      });

      const trades: TradeHistory[] = logs.map((log: any) => ({
        tokenId,
        buyer: log.args.buyer as Address,
        seller: log.args.seller as Address,
        price: formatUnits(BigInt(log.args.price?.toString() || '0'), 18),
        timestamp: Number(log.args.timestamp || 0),
        transactionHash: log.transactionHash as Hash
      }));

      console.log(`✅ Found ${trades.length} legacy trades for token ${tokenId}`);
      return trades;
    } catch (error) {
      console.error('❌ Failed to get legacy trade history:', error);
      return [];
    }
  }

  /**
   * Get combined historical trades from both legacy marketplace and Seaport
   * This method combines trades from both sources and marks them appropriately
   * 
   * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
   * 
   * @param tokenId - The NFT token ID
   * @param seaportTrades - Optional array of Seaport trades to combine
   * @returns Combined array of trades with source information
   */
  public async getHistoricalTrades(
    tokenId: string,
    seaportTrades?: Array<{
      orderHash: string;
      buyer: Address;
      seller: Address;
      price: string;
      timestamp: number;
      transactionHash: string;
    }>
  ): Promise<Array<TradeHistory & { source: 'legacy' | 'seaport' }>> {
    this.ensureInitialized();

    try {
      console.log('📊 Fetching combined historical trades for token:', tokenId);

      // Fetch legacy trades
      const legacyTrades = await this.getTradeHistory(tokenId);
      
      // Mark legacy trades with source
      const markedLegacyTrades = legacyTrades.map(trade => ({
        ...trade,
        source: 'legacy' as const
      }));

      // Mark Seaport trades with source (if provided)
      const markedSeaportTrades = (seaportTrades || []).map(trade => ({
        tokenId,
        buyer: trade.buyer,
        seller: trade.seller,
        price: trade.price,
        timestamp: trade.timestamp,
        transactionHash: trade.transactionHash as Hash,
        source: 'seaport' as const
      }));

      // Combine and sort by timestamp (most recent first)
      const allTrades = [...markedLegacyTrades, ...markedSeaportTrades].sort(
        (a, b) => b.timestamp - a.timestamp
      );

      console.log(`✅ Combined ${markedLegacyTrades.length} legacy + ${markedSeaportTrades.length} Seaport trades = ${allTrades.length} total`);
      
      return allTrades;
    } catch (error) {
      console.error('❌ Failed to get combined historical trades:', error);
      return [];
    }
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Convert Ethers receipt to Viem receipt format (SAME AS AUCTION SERVICE)
   */
  private convertEthersReceiptToViem(ethersReceipt: any): TransactionReceipt {
    console.log('🔍 [convertEthersReceiptToViem] Converting ethers receipt to viem format');
    console.log('🔍 [convertEthersReceiptToViem] Ethers receipt hash:', ethersReceipt.hash);
    
    return {
      transactionHash: ethersReceipt.hash as `0x${string}`,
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
  }

  /**
   * Ensure service is initialized
   */
  private ensureInitialized(): void {
    if (!this._isInitialized || !this.publicClient || !this.marketplaceAddress) {
      throw new Error('MarketplaceService not initialized. Call initialize() first.');
    }
  }
}

// Export singleton instance getter
export const getMarketplaceService = (network?: SupportedNetwork) =>
  MarketplaceService.getInstance(network);
