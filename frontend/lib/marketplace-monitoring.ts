/**
 * Marketplace Monitoring Service
 * 
 * Post-deployment monitoring system for tracking marketplace performance,
 * transaction success rates, gas costs, and user metrics.
 * 
 * Task 22: Post-deployment monitoring
 * - Set up monitoring for contract events
 * - Track transaction success rates
 * - Monitor gas costs and optimize
 * - Collect user feedback
 * - Track marketplace metrics (volume, trades, fees)
 */

import { ErrorLogger, PerformanceMonitor } from './error-logger';
import type { Address, TransactionReceipt, Log } from 'viem';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface MarketplaceMetrics {
  // Volume metrics
  totalVolume: string; // Total trading volume in creator tokens
  totalTrades: number; // Total number of completed trades
  totalFees: string; // Total platform fees collected
  
  // Activity metrics
  activeListings: number;
  activeOffers: number;
  uniqueTraders: number;
  
  // Performance metrics
  avgTradePrice: string;
  avgTimeToTrade: number; // In seconds
  tradingWindowUtilization: number; // Percentage
  
  // Success metrics
  transactionSuccessRate: number; // Percentage
  avgGasCost: string; // In AVAX
  
  // Time-based metrics
  last24hVolume: string;
  last24hTrades: number;
  last7dVolume: string;
  last7dTrades: number;
}

export interface TransactionMetric {
  txHash: string;
  type: 'listing' | 'offer' | 'trade' | 'cancel';
  success: boolean;
  gasUsed: string;
  gasCost: string; // In AVAX
  timestamp: number;
  duration: number; // In milliseconds
  errorCode?: string;
  errorMessage?: string;
}

export interface EventMetric {
  eventName: string;
  tokenId: string;
  blockNumber: number;
  timestamp: number;
  data: any;
}

export interface UserFeedback {
  userId?: string;
  walletAddress?: string;
  rating: number; // 1-5
  category: 'ui' | 'performance' | 'gas' | 'feature' | 'bug' | 'other';
  message: string;
  timestamp: number;
  context?: any;
}

export interface GasOptimizationSuggestion {
  operation: string;
  currentAvgGas: string;
  suggestedOptimization: string;
  potentialSavings: string;
  priority: 'high' | 'medium' | 'low';
}

// ============================================================================
// MARKETPLACE MONITORING SERVICE
// ============================================================================

export class MarketplaceMonitoringService {
  private static instance: MarketplaceMonitoringService | null = null;
  private errorLogger: ErrorLogger;
  private performanceMonitor: PerformanceMonitor;
  
  // Metrics storage
  private transactionMetrics: TransactionMetric[] = [];
  private eventMetrics: EventMetric[] = [];
  private userFeedback: UserFeedback[] = [];
  
  // Aggregated metrics cache
  private metricsCache: MarketplaceMetrics | null = null;
  private lastCacheUpdate: number = 0;
  private cacheValidityMs = 60000; // 1 minute
  
  // Configuration
  private maxMetricsBuffer = 1000;
  private enableRealTimeMonitoring = true;
  
  private constructor() {
    this.errorLogger = ErrorLogger.getInstance();
    this.performanceMonitor = PerformanceMonitor.getInstance();
    
    // Initialize monitoring
    this.initializeMonitoring();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): MarketplaceMonitoringService {
    if (!MarketplaceMonitoringService.instance) {
      MarketplaceMonitoringService.instance = new MarketplaceMonitoringService();
    }
    return MarketplaceMonitoringService.instance;
  }

  /**
   * Reset instance (for testing)
   */
  public static resetInstance(): void {
    MarketplaceMonitoringService.instance = null;
  }

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  /**
   * Initialize monitoring systems
   */
  private initializeMonitoring(): void {
    console.log('📊 Initializing marketplace monitoring...');
    
    // Set up periodic metrics aggregation
    if (typeof window !== 'undefined') {
      setInterval(() => {
        this.aggregateMetrics();
      }, 60000); // Every minute
      
      // Set up periodic cleanup
      setInterval(() => {
        this.cleanupOldMetrics();
      }, 300000); // Every 5 minutes
    }
    
    console.log('✅ Marketplace monitoring initialized');
  }

  // ============================================================================
  // TRANSACTION MONITORING
  // ============================================================================

  /**
   * Track a transaction
   */
  public async trackTransaction(
    type: TransactionMetric['type'],
    operation: () => Promise<TransactionReceipt>,
    context?: any
  ): Promise<TransactionReceipt> {
    const startTime = performance.now();
    let success = false;
    let receipt: TransactionReceipt | null = null;
    let error: any = null;

    try {
      // Execute transaction with performance monitoring
      receipt = await this.performanceMonitor.measure(
        `marketplace_${type}`,
        operation,
        context
      );
      
      success = receipt.status === 'success';
      
      return receipt;
    } catch (err) {
      error = err;
      throw err;
    } finally {
      const duration = performance.now() - startTime;
      
      // Record transaction metric
      if (receipt) {
        const metric: TransactionMetric = {
          txHash: receipt.transactionHash,
          type,
          success,
          gasUsed: receipt.gasUsed.toString(),
          gasCost: this.calculateGasCost(receipt),
          timestamp: Date.now(),
          duration,
          errorCode: error?.code,
          errorMessage: error?.message,
        };
        
        this.addTransactionMetric(metric);
        
        // Log to error logger if failed
        if (!success) {
          this.errorLogger.logError(
            error || new Error('Transaction failed'),
            'MarketplaceMonitoring',
            {
              operation: type,
              txHash: receipt.transactionHash,
              gasUsed: receipt.gasUsed.toString(),
              ...context,
            }
          );
        }
      }
    }
  }

  /**
   * Calculate gas cost in AVAX
   */
  private calculateGasCost(receipt: TransactionReceipt): string {
    try {
      const gasUsed = BigInt(receipt.gasUsed);
      const effectiveGasPrice = receipt.effectiveGasPrice || BigInt(0);
      const gasCostWei = gasUsed * effectiveGasPrice;
      
      // Convert to AVAX (18 decimals)
      const gasCostAvax = Number(gasCostWei) / 1e18;
      return gasCostAvax.toFixed(6);
    } catch (error) {
      console.error('Failed to calculate gas cost:', error);
      return '0';
    }
  }

  /**
   * Add transaction metric to buffer
   */
  private addTransactionMetric(metric: TransactionMetric): void {
    this.transactionMetrics.push(metric);
    
    // Trim buffer if too large
    if (this.transactionMetrics.length > this.maxMetricsBuffer) {
      this.transactionMetrics = this.transactionMetrics.slice(-this.maxMetricsBuffer);
    }
    
    // Invalidate cache
    this.metricsCache = null;
    
    // Send to analytics
    this.sendToAnalytics('transaction', metric);
  }

  /**
   * Get transaction success rate
   */
  public getTransactionSuccessRate(timeWindowMs?: number): number {
    const now = Date.now();
    const metrics = timeWindowMs
      ? this.transactionMetrics.filter(m => now - m.timestamp < timeWindowMs)
      : this.transactionMetrics;
    
    if (metrics.length === 0) return 100;
    
    const successCount = metrics.filter(m => m.success).length;
    return (successCount / metrics.length) * 100;
  }

  /**
   * Get average gas cost
   */
  public getAverageGasCost(type?: TransactionMetric['type']): string {
    const metrics = type
      ? this.transactionMetrics.filter(m => m.type === type)
      : this.transactionMetrics;
    
    if (metrics.length === 0) return '0';
    
    const totalGas = metrics.reduce((sum, m) => sum + parseFloat(m.gasCost), 0);
    return (totalGas / metrics.length).toFixed(6);
  }

  /**
   * Get gas optimization suggestions
   */
  public getGasOptimizationSuggestions(): GasOptimizationSuggestion[] {
    const suggestions: GasOptimizationSuggestion[] = [];
    
    // Analyze listing gas costs
    const listingGas = this.getAverageGasCost('listing');
    if (parseFloat(listingGas) > 0.01) {
      suggestions.push({
        operation: 'createListing',
        currentAvgGas: listingGas,
        suggestedOptimization: 'Consider batching multiple listings or optimizing storage writes',
        potentialSavings: '20-30%',
        priority: 'medium',
      });
    }
    
    // Analyze offer gas costs
    const offerGas = this.getAverageGasCost('offer');
    if (parseFloat(offerGas) > 0.015) {
      suggestions.push({
        operation: 'makeOffer',
        currentAvgGas: offerGas,
        suggestedOptimization: 'Optimize token approval flow or use permit signatures',
        potentialSavings: '15-25%',
        priority: 'high',
      });
    }
    
    // Analyze trade gas costs
    const tradeGas = this.getAverageGasCost('trade');
    if (parseFloat(tradeGas) > 0.02) {
      suggestions.push({
        operation: 'executeTrade',
        currentAvgGas: tradeGas,
        suggestedOptimization: 'Optimize token transfer logic and reduce storage operations',
        potentialSavings: '10-20%',
        priority: 'high',
      });
    }
    
    return suggestions;
  }

  // ============================================================================
  // EVENT MONITORING
  // ============================================================================

  /**
   * Track a contract event
   */
  public trackEvent(
    eventName: string,
    tokenId: string,
    blockNumber: number,
    data: any
  ): void {
    const metric: EventMetric = {
      eventName,
      tokenId,
      blockNumber,
      timestamp: Date.now(),
      data,
    };
    
    this.eventMetrics.push(metric);
    
    // Trim buffer
    if (this.eventMetrics.length > this.maxMetricsBuffer) {
      this.eventMetrics = this.eventMetrics.slice(-this.maxMetricsBuffer);
    }
    
    // Send to analytics
    this.sendToAnalytics('event', metric);
    
    // Log significant events
    if (['TradeExecuted', 'ListingCreated', 'OfferAccepted'].includes(eventName)) {
      this.errorLogger.logInfo(
        `Marketplace event: ${eventName}`,
        'MarketplaceMonitoring',
        { tokenId, blockNumber, data }
      );
    }
  }

  /**
   * Get event counts by type
   */
  public getEventCounts(timeWindowMs?: number): Record<string, number> {
    const now = Date.now();
    const events = timeWindowMs
      ? this.eventMetrics.filter(e => now - e.timestamp < timeWindowMs)
      : this.eventMetrics;
    
    const counts: Record<string, number> = {};
    events.forEach(event => {
      counts[event.eventName] = (counts[event.eventName] || 0) + 1;
    });
    
    return counts;
  }

  // ============================================================================
  // USER FEEDBACK
  // ============================================================================

  /**
   * Submit user feedback
   */
  public submitFeedback(feedback: Omit<UserFeedback, 'timestamp'>): void {
    const fullFeedback: UserFeedback = {
      ...feedback,
      timestamp: Date.now(),
    };
    
    this.userFeedback.push(fullFeedback);
    
    // Trim buffer
    if (this.userFeedback.length > 500) {
      this.userFeedback = this.userFeedback.slice(-500);
    }
    
    // Log feedback
    this.errorLogger.logInfo(
      `User feedback received: ${feedback.category} - Rating: ${feedback.rating}/5`,
      'MarketplaceMonitoring',
      { feedback: fullFeedback }
    );
    
    // Send to analytics
    this.sendToAnalytics('feedback', fullFeedback);
  }

  /**
   * Get average user rating
   */
  public getAverageRating(category?: UserFeedback['category']): number {
    const feedback = category
      ? this.userFeedback.filter(f => f.category === category)
      : this.userFeedback;
    
    if (feedback.length === 0) return 0;
    
    const totalRating = feedback.reduce((sum, f) => sum + f.rating, 0);
    return totalRating / feedback.length;
  }

  /**
   * Get feedback by category
   */
  public getFeedbackByCategory(): Record<string, number> {
    const counts: Record<string, number> = {};
    this.userFeedback.forEach(feedback => {
      counts[feedback.category] = (counts[feedback.category] || 0) + 1;
    });
    return counts;
  }

  // ============================================================================
  // METRICS AGGREGATION
  // ============================================================================

  /**
   * Get aggregated marketplace metrics
   */
  public getMetrics(forceRefresh: boolean = false): MarketplaceMetrics {
    const now = Date.now();
    
    // Return cached metrics if valid
    if (
      !forceRefresh &&
      this.metricsCache &&
      now - this.lastCacheUpdate < this.cacheValidityMs
    ) {
      return this.metricsCache;
    }
    
    // Aggregate metrics
    this.metricsCache = this.aggregateMetrics();
    this.lastCacheUpdate = now;
    
    return this.metricsCache;
  }

  /**
   * Aggregate all metrics
   */
  private aggregateMetrics(): MarketplaceMetrics {
    const now = Date.now();
    const last24h = now - 24 * 60 * 60 * 1000;
    const last7d = now - 7 * 24 * 60 * 60 * 1000;
    
    // Get trade events
    const tradeEvents = this.eventMetrics.filter(e => e.eventName === 'TradeExecuted');
    const trades24h = tradeEvents.filter(e => e.timestamp > last24h);
    const trades7d = tradeEvents.filter(e => e.timestamp > last7d);
    
    // Calculate volumes
    const totalVolume = tradeEvents.reduce((sum, e) => sum + parseFloat(e.data.price || '0'), 0);
    const volume24h = trades24h.reduce((sum, e) => sum + parseFloat(e.data.price || '0'), 0);
    const volume7d = trades7d.reduce((sum, e) => sum + parseFloat(e.data.price || '0'), 0);
    
    // Calculate fees (2.5% of volume)
    const totalFees = (totalVolume * 0.025).toFixed(2);
    
    // Get unique traders
    const uniqueTraders = new Set([
      ...tradeEvents.map(e => e.data.buyer),
      ...tradeEvents.map(e => e.data.seller),
    ]).size;
    
    // Calculate average trade price
    const avgTradePrice = tradeEvents.length > 0
      ? (totalVolume / tradeEvents.length).toFixed(2)
      : '0';
    
    // Get active listings and offers
    const listingEvents = this.eventMetrics.filter(e => e.eventName === 'ListingCreated');
    const offerEvents = this.eventMetrics.filter(e => e.eventName === 'OfferCreated');
    const cancelledListings = this.eventMetrics.filter(e => e.eventName === 'ListingCancelled');
    const cancelledOffers = this.eventMetrics.filter(e => e.eventName === 'OfferCancelled');
    
    const activeListings = Math.max(0, listingEvents.length - cancelledListings.length - tradeEvents.length);
    const activeOffers = Math.max(0, offerEvents.length - cancelledOffers.length - tradeEvents.length);
    
    // Calculate transaction success rate
    const transactionSuccessRate = this.getTransactionSuccessRate();
    
    // Calculate average gas cost
    const avgGasCost = this.getAverageGasCost();
    
    // Calculate average time to trade (placeholder - would need more data)
    const avgTimeToTrade = 0; // TODO: Implement based on listing creation to trade execution time
    
    // Calculate trading window utilization (placeholder)
    const tradingWindowUtilization = 0; // TODO: Implement based on trades vs available time
    
    return {
      totalVolume: totalVolume.toFixed(2),
      totalTrades: tradeEvents.length,
      totalFees,
      activeListings,
      activeOffers,
      uniqueTraders,
      avgTradePrice,
      avgTimeToTrade,
      tradingWindowUtilization,
      transactionSuccessRate,
      avgGasCost,
      last24hVolume: volume24h.toFixed(2),
      last24hTrades: trades24h.length,
      last7dVolume: volume7d.toFixed(2),
      last7dTrades: trades7d.length,
    };
  }

  // ============================================================================
  // ANALYTICS AND REPORTING
  // ============================================================================

  /**
   * Send data to analytics service
   */
  private async sendToAnalytics(type: string, data: any): Promise<void> {
    if (!this.enableRealTimeMonitoring) return;
    
    try {
      const { env } = require('./env-config');
      const endpoint = env.getAnalyticsEndpoint();
      
      if (!endpoint) return;
      
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: `marketplace_${type}`,
          timestamp: Date.now(),
          data,
        }),
      });
    } catch (error) {
      // Silently fail - don't want analytics to break the app
      console.debug('Failed to send analytics:', error);
    }
  }

  /**
   * Generate monitoring report
   */
  public generateReport(): string {
    const metrics = this.getMetrics(true);
    const gasOptimizations = this.getGasOptimizationSuggestions();
    const eventCounts = this.getEventCounts();
    const avgRating = this.getAverageRating();
    const feedbackByCategory = this.getFeedbackByCategory();
    
    let report = '# Marketplace Monitoring Report\n\n';
    report += `Generated: ${new Date().toISOString()}\n\n`;
    
    report += '## Trading Metrics\n';
    report += `- Total Volume: ${metrics.totalVolume} tokens\n`;
    report += `- Total Trades: ${metrics.totalTrades}\n`;
    report += `- Total Fees Collected: ${metrics.totalFees} tokens\n`;
    report += `- Average Trade Price: ${metrics.avgTradePrice} tokens\n`;
    report += `- Unique Traders: ${metrics.uniqueTraders}\n\n`;
    
    report += '## Recent Activity (24h)\n';
    report += `- Volume: ${metrics.last24hVolume} tokens\n`;
    report += `- Trades: ${metrics.last24hTrades}\n\n`;
    
    report += '## Current State\n';
    report += `- Active Listings: ${metrics.activeListings}\n`;
    report += `- Active Offers: ${metrics.activeOffers}\n\n`;
    
    report += '## Performance Metrics\n';
    report += `- Transaction Success Rate: ${metrics.transactionSuccessRate.toFixed(2)}%\n`;
    report += `- Average Gas Cost: ${metrics.avgGasCost} AVAX\n\n`;
    
    if (gasOptimizations.length > 0) {
      report += '## Gas Optimization Suggestions\n';
      gasOptimizations.forEach(opt => {
        report += `- **${opt.operation}** (${opt.priority} priority)\n`;
        report += `  - Current Avg: ${opt.currentAvgGas} AVAX\n`;
        report += `  - Suggestion: ${opt.suggestedOptimization}\n`;
        report += `  - Potential Savings: ${opt.potentialSavings}\n\n`;
      });
    }
    
    report += '## Event Activity\n';
    Object.entries(eventCounts).forEach(([event, count]) => {
      report += `- ${event}: ${count}\n`;
    });
    report += '\n';
    
    if (this.userFeedback.length > 0) {
      report += '## User Feedback\n';
      report += `- Average Rating: ${avgRating.toFixed(2)}/5\n`;
      report += `- Total Feedback: ${this.userFeedback.length}\n`;
      report += '- By Category:\n';
      Object.entries(feedbackByCategory).forEach(([category, count]) => {
        report += `  - ${category}: ${count}\n`;
      });
    }
    
    return report;
  }

  /**
   * Export metrics as JSON
   */
  public exportMetrics(): {
    metrics: MarketplaceMetrics;
    transactions: TransactionMetric[];
    events: EventMetric[];
    feedback: UserFeedback[];
    gasOptimizations: GasOptimizationSuggestion[];
  } {
    return {
      metrics: this.getMetrics(true),
      transactions: this.transactionMetrics,
      events: this.eventMetrics,
      feedback: this.userFeedback,
      gasOptimizations: this.getGasOptimizationSuggestions(),
    };
  }

  // ============================================================================
  // CLEANUP AND MAINTENANCE
  // ============================================================================

  /**
   * Clean up old metrics (keep last 7 days)
   */
  private cleanupOldMetrics(): void {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    
    this.transactionMetrics = this.transactionMetrics.filter(
      m => m.timestamp > sevenDaysAgo
    );
    
    this.eventMetrics = this.eventMetrics.filter(
      e => e.timestamp > sevenDaysAgo
    );
    
    this.userFeedback = this.userFeedback.filter(
      f => f.timestamp > sevenDaysAgo
    );
    
    console.log('🧹 Cleaned up old metrics');
  }

  /**
   * Clear all metrics (for testing)
   */
  public clearAllMetrics(): void {
    this.transactionMetrics = [];
    this.eventMetrics = [];
    this.userFeedback = [];
    this.metricsCache = null;
    console.log('🗑️ All metrics cleared');
  }

  /**
   * Enable/disable real-time monitoring
   */
  public setRealTimeMonitoring(enabled: boolean): void {
    this.enableRealTimeMonitoring = enabled;
  }
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Get monitoring service instance
 */
export function getMonitoringService(): MarketplaceMonitoringService {
  return MarketplaceMonitoringService.getInstance();
}

/**
 * Track a marketplace transaction
 */
export async function trackMarketplaceTransaction(
  type: TransactionMetric['type'],
  operation: () => Promise<any>,
  context?: any
): Promise<any> {
  return getMonitoringService().trackTransaction(type, operation, context);
}

/**
 * Submit user feedback
 */
export function submitMarketplaceFeedback(
  feedback: Omit<UserFeedback, 'timestamp'>
): void {
  getMonitoringService().submitFeedback(feedback);
}

/**
 * Get marketplace metrics
 */
export function getMarketplaceMetrics(): MarketplaceMetrics {
  return getMonitoringService().getMetrics();
}

// ============================================================================
// EXPORTS
// ============================================================================

export default MarketplaceMonitoringService;
