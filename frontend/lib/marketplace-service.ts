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
  public async initialize(): Promise<void> {
    if (this._isInitialized) {
      console.log('✅ MarketplaceService already initialized');
      return;
    }

    console.log('🚀 Initializing MarketplaceService with WebSocket support...');
    console.log('🔍 [initialize] Network:', this.network);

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
      this.marketplaceAddress = config.contractAddress as Address;

      console.log('🔧 Network config:', {
        network: this.network,
        marketplaceAddress: this.marketplaceAddress,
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
  ): Promise<any> {
    this.ensureInitialized();

    try {
      console.log('📝 Creating listing:', { tokenId, price, creatorToken, expiresAt });

      const priceWei = parseUnits(price, 18);

      // Encode function data
      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'createListing',
        args: [BigInt(tokenId), priceWei, creatorToken, BigInt(expiresAt)]
      });

      // This is a placeholder - actual transaction sending would need wallet integration
      console.log('✅ Listing data prepared:', data);

      return { success: true, data };
    } catch (error) {
      console.error('❌ Failed to create listing:', error);
      throw error;
    }
  }

  /**
   * Make an offer
   */
  public async makeOffer(
    tokenId: string,
    amount: string,
    creatorToken: Address,
    expiresAt: number
  ): Promise<any> {
    this.ensureInitialized();

    try {
      console.log('💡 Making offer:', { tokenId, amount, creatorToken, expiresAt });

      const amountWei = parseUnits(amount, 18);

      // Encode function data
      const data = encodeFunctionData({
        abi: NFT_MARKETPLACE_ABI as any,
        functionName: 'makeOffer',
        args: [BigInt(tokenId), amountWei, creatorToken, BigInt(expiresAt)]
      });

      console.log('✅ Offer data prepared:', data);

      return { success: true, data };
    } catch (error) {
      console.error('❌ Failed to make offer:', error);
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
   * Get trade history for a token
   */
  public async getTradeHistory(tokenId: string): Promise<TradeHistory[]> {
    this.ensureInitialized();

    try {
      // This would typically fetch from events or a subgraph
      // For now, return empty array
      console.log('📊 Fetching trade history for token:', tokenId);
      return [];
    } catch (error) {
      console.error('❌ Failed to get trade history:', error);
      return [];
    }
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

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
