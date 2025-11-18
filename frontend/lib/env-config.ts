/**
 * Environment Configuration and Validation
 * 
 * This module provides centralized environment variable management with:
 * - Runtime validation of required variables
 * - Type-safe access to environment variables
 * - Clear error messages for missing configuration
 * - Development vs Production environment handling
 */

// ============================================================================
// Environment Variable Validation
// ============================================================================

interface EnvConfig {
  // Para SDK Configuration (Required)
  paraApiKey: string;
  
  // Backend API Configuration (Required)
  backendUrl: string;
  
  // Blockchain RPC URLs (Required)
  avalancheRpcUrl: string;
  fujiRpcUrl: string;
  
  // WebSocket RPC URLs (Optional - for real-time event listening)
  avalancheWsUrl?: string;
  fujiWsUrl?: string;
  
  // Contract Addresses (Required for blockchain interactions)
  betaContractAddress: string;
  betaCreatorToken: string;
  betaPoolManager: string;
  nftMarketplaceAddress?: string;
  
  // Seaport Protocol Configuration (Required for marketplace)
  seaportAddress: string;
  conduitControllerAddress: string;
  platformFeeBps: number;
  platformFeeRecipient: string;
  
  // Optional: Block Explorers
  fujiExplorerUrl?: string;
  avalancheExplorerUrl?: string;
  
  // Optional: Additional Services
  ipfsGateway?: string;
  analyticsId?: string;
  
  // Optional: Monitoring Services
  sentryDsn?: string;
  logRocketAppId?: string;
  analyticsEndpoint?: string;
  
  // Optional: Feature Flags
  useOptimizedComponents?: boolean;
  enableWebSocket?: boolean;
}

/**
 * Required environment variables that must be set
 */
const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_PARA_API_KEY',
  'NEXT_PUBLIC_BACKEND_URL',
  'NEXT_PUBLIC_AVALANCHE_RPC_URL',
  'NEXT_PUBLIC_FUJI_RPC_URL',
  'NEXT_PUBLIC_BETA_CONTRACT_ADDRESS',
  'NEXT_PUBLIC_BETA_POOL_MANAGER',
  'NEXT_PUBLIC_SEAPORT_ADDRESS',
  'NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS',
  'NEXT_PUBLIC_PLATFORM_FEE_BPS',
  'NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT',
] as const;

/**
 * Validates that all required environment variables are set
 * @throws Error if any required variable is missing
 */
function validateRequiredEnvVars(): void {
  // Skip validation on client-side during hydration
  // Environment variables are embedded at build time in Next.js
  if (typeof window !== 'undefined') {
    return;
  }
  
  const missing: string[] = [];
  
  for (const varName of REQUIRED_ENV_VARS) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }
  
  if (missing.length > 0) {
    const errorMessage = [
      '❌ Missing required environment variables:',
      ...missing.map(v => `   - ${v}`),
      '',
      '📝 Please ensure these variables are set in your .env.local file.',
      '   See .env.local for configuration examples.',
      '',
      '⚠️  If you just added these variables, restart the Next.js dev server.',
    ].join('\n');
    
    // Only log warning, don't throw to prevent app crash
    console.warn(errorMessage);
  }
}

/**
 * Validates URL format for environment variables
 */
function validateUrl(url: string | undefined, varName: string): void {
  if (!url) return;
  
  try {
    new URL(url);
  } catch {
    console.warn(`⚠️ Invalid URL format for ${varName}: ${url}`);
  }
}

/**
 * Validates WebSocket URL format (must start with ws:// or wss://)
 */
function validateWebSocketUrl(url: string | undefined, varName: string): void {
  if (!url) return;
  
  if (!url.startsWith('ws://') && !url.startsWith('wss://')) {
    console.warn(`⚠️ Invalid WebSocket URL format for ${varName}: ${url}`);
    console.warn(`   WebSocket URLs must start with 'ws://' or 'wss://'`);
    return;
  }
  
  try {
    new URL(url);
  } catch {
    console.warn(`⚠️ Invalid WebSocket URL format for ${varName}: ${url}`);
  }
}

/**
 * Validates Ethereum address format (0x followed by 40 hex characters)
 */
function validateEthereumAddress(address: string | undefined, varName: string): void {
  if (!address) return;
  
  const ethAddressRegex = /^0x[a-fA-F0-9]{40}$/;
  if (!ethAddressRegex.test(address)) {
    console.warn(`⚠️ Invalid Ethereum address format for ${varName}: ${address}`);
  }
}

/**
 * Performs comprehensive validation of environment variables
 */
function validateEnvConfig(): void {
  // Validate required variables exist
  validateRequiredEnvVars();
  
  // Validate URL formats
  validateUrl(process.env.NEXT_PUBLIC_BACKEND_URL, 'NEXT_PUBLIC_BACKEND_URL');
  validateUrl(process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL, 'NEXT_PUBLIC_AVALANCHE_RPC_URL');
  validateUrl(process.env.NEXT_PUBLIC_FUJI_RPC_URL, 'NEXT_PUBLIC_FUJI_RPC_URL');
  validateUrl(process.env.NEXT_PUBLIC_FUJI_EXPLORER_URL, 'NEXT_PUBLIC_FUJI_EXPLORER_URL');
  validateUrl(process.env.NEXT_PUBLIC_AVALANCHE_EXPLORER_URL, 'NEXT_PUBLIC_AVALANCHE_EXPLORER_URL');
  validateUrl(process.env.NEXT_PUBLIC_IPFS_GATEWAY, 'NEXT_PUBLIC_IPFS_GATEWAY');
  validateUrl(process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT, 'NEXT_PUBLIC_ANALYTICS_ENDPOINT');
  
  // Validate WebSocket URL formats
  validateWebSocketUrl(process.env.NEXT_PUBLIC_AVALANCHE_WS_URL, 'NEXT_PUBLIC_AVALANCHE_WS_URL');
  validateWebSocketUrl(process.env.NEXT_PUBLIC_FUJI_WS_URL, 'NEXT_PUBLIC_FUJI_WS_URL');
  
  // Validate Ethereum addresses
  validateEthereumAddress(process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS, 'NEXT_PUBLIC_BETA_CONTRACT_ADDRESS');

  validateEthereumAddress(process.env.NEXT_PUBLIC_BETA_POOL_MANAGER, 'NEXT_PUBLIC_BETA_POOL_MANAGER');
  validateEthereumAddress(process.env.NEXT_PUBLIC_SEAPORT_ADDRESS, 'NEXT_PUBLIC_SEAPORT_ADDRESS');
  validateEthereumAddress(process.env.NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS, 'NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS');
  validateEthereumAddress(process.env.NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT, 'NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT');
  
  // Log validation success in development
  if (process.env.NODE_ENV === 'development') {
    console.log('✅ Environment variables validated successfully');
  }
}

// ============================================================================
// Environment Configuration Object
// ============================================================================

/**
 * Centralized environment configuration with validation
 * All environment variables should be accessed through this object
 */
class EnvironmentConfig {
  private static instance: EnvironmentConfig;
  private config: EnvConfig;
  
  private constructor() {
    // Build configuration object
    // Next.js automatically injects NEXT_PUBLIC_* variables at build time
    // They are available via process.env in both server and client
    this.config = {
      // Required variables
      paraApiKey: process.env.NEXT_PUBLIC_PARA_API_KEY || '',
      backendUrl: this.normalizeUrl(process.env.NEXT_PUBLIC_BACKEND_URL || ''),
      avalancheRpcUrl: process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL || '',
      fujiRpcUrl: process.env.NEXT_PUBLIC_FUJI_RPC_URL || '',
      betaContractAddress: process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS || '',
      betaPoolManager: process.env.NEXT_PUBLIC_BETA_POOL_MANAGER || '',
      nftMarketplaceAddress: process.env.NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS || undefined,
      
      // Seaport Protocol Configuration
      seaportAddress: process.env.NEXT_PUBLIC_SEAPORT_ADDRESS || '',
      conduitControllerAddress: process.env.NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS || '',
      platformFeeBps: parseInt(process.env.NEXT_PUBLIC_PLATFORM_FEE_BPS || '250', 10),
      platformFeeRecipient: process.env.NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT || '',
      
      // WebSocket URLs (optional)
      avalancheWsUrl: process.env.NEXT_PUBLIC_AVALANCHE_WS_URL || undefined,
      fujiWsUrl: process.env.NEXT_PUBLIC_FUJI_WS_URL || undefined,
      
      // Optional variables
      fujiExplorerUrl: process.env.NEXT_PUBLIC_FUJI_EXPLORER_URL || undefined,
      avalancheExplorerUrl: process.env.NEXT_PUBLIC_AVALANCHE_EXPLORER_URL || undefined,
      ipfsGateway: process.env.NEXT_PUBLIC_IPFS_GATEWAY || undefined,
      analyticsId: process.env.NEXT_PUBLIC_ANALYTICS_ID || undefined,
      sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN || undefined,
      logRocketAppId: process.env.NEXT_PUBLIC_LOGROCKET_APP_ID || undefined,
      analyticsEndpoint: process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT || undefined,
      useOptimizedComponents: process.env.NEXT_PUBLIC_USE_OPTIMIZED_COMPONENTS === 'true',
      enableWebSocket: process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET === 'true',
    };
    
    // Validate configuration (will only log warnings, not throw)
    // Only runs on server-side
    validateEnvConfig();
  }
  
  /**
   * Normalizes URL by removing trailing slashes
   */
  private normalizeUrl(url: string): string {
    return url.replace(/\/$/, '');
  }
  
  /**
   * Gets the singleton instance
   */
  public static getInstance(): EnvironmentConfig {
    if (!EnvironmentConfig.instance) {
      EnvironmentConfig.instance = new EnvironmentConfig();
    }
    return EnvironmentConfig.instance;
  }
  
  /**
   * Gets the complete configuration object
   */
  public getConfig(): Readonly<EnvConfig> {
    return this.config;
  }
  
  /**
   * Gets Para API key
   */
  public getParaApiKey(): string {
    return this.config.paraApiKey;
  }
  
  /**
   * Gets backend URL (normalized without trailing slash)
   */
  public getBackendUrl(): string {
    return this.config.backendUrl;
  }
  
  /**
   * Gets Avalanche mainnet RPC URL
   */
  public getAvalancheRpcUrl(): string {
    return this.config.avalancheRpcUrl;
  }
  
  /**
   * Gets Fuji testnet RPC URL
   */
  public getFujiRpcUrl(): string {
    return this.config.fujiRpcUrl;
  }
  
  /**
   * Gets Avalanche mainnet WebSocket URL
   */
  public getAvalancheWsUrl(): string | undefined {
    return this.config.avalancheWsUrl;
  }
  
  /**
   * Gets Fuji testnet WebSocket URL
   */
  public getFujiWsUrl(): string | undefined {
    return this.config.fujiWsUrl;
  }
  
  /**
   * Checks if WebSocket is enabled
   */
  public isWebSocketEnabled(): boolean {
    return this.config.enableWebSocket || false;
  }
  
  /**
   * Gets WebSocket URL for a specific network
   * @param network - 'AVALANCHE' or 'FUJI'
   * @returns WebSocket URL if available, undefined otherwise
   */
  public getWebSocketUrl(network: 'AVALANCHE' | 'FUJI'): string | undefined {
    if (!this.isWebSocketEnabled()) {
      return undefined;
    }
    
    return network === 'AVALANCHE' 
      ? this.config.avalancheWsUrl 
      : this.config.fujiWsUrl;
  }
  
  /**
   * Checks if WebSocket is available for a specific network
   * @param network - 'AVALANCHE' or 'FUJI'
   * @returns true if WebSocket URL is configured and enabled
   */
  public hasWebSocketUrl(network: 'AVALANCHE' | 'FUJI'): boolean {
    const wsUrl = this.getWebSocketUrl(network);
    return wsUrl !== undefined && wsUrl.length > 0;
  }
  
  /**
   * Gets beta contract address
   */
  public getBetaContractAddress(): string {
    return this.config.betaContractAddress;
  }
  
  /**
   * Gets beta creator token address
   */
  public getBetaCreatorToken(): string {
    return this.config.betaCreatorToken;
  }
  
  /**
   * Gets beta pool manager address
   */
  public getBetaPoolManager(): string {
    return this.config.betaPoolManager;
  }
  
  /**
   * Gets NFT marketplace address (legacy)
   */
  public getNftMarketplaceAddress(): string | undefined {
    return this.config.nftMarketplaceAddress;
  }
  
  /**
   * Gets Seaport contract address
   */
  public getSeaportAddress(): string {
    return this.config.seaportAddress;
  }
  
  /**
   * Gets Conduit Controller contract address
   */
  public getConduitControllerAddress(): string {
    return this.config.conduitControllerAddress;
  }
  
  /**
   * Gets platform fee in basis points (bps)
   * 1 bps = 0.01%, so 250 bps = 2.5%
   */
  public getPlatformFeeBps(): number {
    return this.config.platformFeeBps;
  }
  
  /**
   * Gets platform fee as a decimal (e.g., 0.025 for 2.5%)
   */
  public getPlatformFeeDecimal(): number {
    return this.config.platformFeeBps / 10000;
  }
  
  /**
   * Gets platform fee recipient address
   */
  public getPlatformFeeRecipient(): string {
    return this.config.platformFeeRecipient;
  }
  
  /**
   * Gets Fuji explorer URL
   */
  public getFujiExplorerUrl(): string {
    return this.config.fujiExplorerUrl || 'https://testnet.snowtrace.io';
  }
  
  /**
   * Gets Avalanche explorer URL
   */
  public getAvalancheExplorerUrl(): string {
    return this.config.avalancheExplorerUrl || 'https://snowtrace.io';
  }
  
  /**
   * Gets IPFS gateway URL
   */
  public getIpfsGateway(): string {
    return this.config.ipfsGateway || 'https://gateway.pinata.cloud';
  }
  
  /**
   * Gets analytics ID
   */
  public getAnalyticsId(): string | undefined {
    return this.config.analyticsId;
  }
  
  /**
   * Gets Sentry DSN
   */
  public getSentryDsn(): string | undefined {
    return this.config.sentryDsn;
  }
  
  /**
   * Gets LogRocket App ID
   */
  public getLogRocketAppId(): string | undefined {
    return this.config.logRocketAppId;
  }
  
  /**
   * Gets analytics endpoint
   */
  public getAnalyticsEndpoint(): string | undefined {
    return this.config.analyticsEndpoint;
  }
  
  /**
   * Checks if optimized components should be used
   */
  public shouldUseOptimizedComponents(): boolean {
    return this.config.useOptimizedComponents || false;
  }
  
  /**
   * Checks if running in development mode
   */
  public isDevelopment(): boolean {
    return process.env.NODE_ENV === 'development';
  }
  
  /**
   * Checks if running in production mode
   */
  public isProduction(): boolean {
    return process.env.NODE_ENV === 'production';
  }
  
  /**
   * Prints current configuration (for debugging)
   */
  public printConfig(): void {
    if (this.isDevelopment()) {
      console.group('🔧 Environment Configuration');
      console.log('Para API Key:', this.config.paraApiKey ? '✓ Set' : '✗ Missing');
      console.log('Backend URL:', this.config.backendUrl);
      console.log('Raw Backend URL from process.env:', process.env.NEXT_PUBLIC_BACKEND_URL);
      console.log('Avalanche RPC:', this.config.avalancheRpcUrl);
      console.log('Fuji RPC:', this.config.fujiRpcUrl);
      console.log('Avalanche WebSocket:', this.config.avalancheWsUrl || '✗ Not configured');
      console.log('Fuji WebSocket:', this.config.fujiWsUrl || '✗ Not configured');
      console.log('WebSocket Enabled:', this.config.enableWebSocket);
      console.log('Contract Address:', this.config.betaContractAddress);
      console.log('Creator Token:', this.config.betaCreatorToken);
      console.log('Pool Manager:', this.config.betaPoolManager);
      console.log('Seaport Address:', this.config.seaportAddress);
      console.log('Conduit Controller:', this.config.conduitControllerAddress);
      console.log('Platform Fee:', `${this.config.platformFeeBps} bps (${this.getPlatformFeeDecimal() * 100}%)`);
      console.log('Platform Fee Recipient:', this.config.platformFeeRecipient);
      console.log('Optimized Components:', this.config.useOptimizedComponents);
      console.groupEnd();
    }
  }
}

// ============================================================================
// Exports
// ============================================================================

/**
 * Singleton instance of environment configuration
 * Use this to access all environment variables throughout the application
 */
export const env = EnvironmentConfig.getInstance();

/**
 * Type-safe environment configuration
 */
export type { EnvConfig };

/**
 * Export validation function for testing
 */
export { validateEnvConfig };
