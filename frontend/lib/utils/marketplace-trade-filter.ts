/**
 * Marketplace Trade Filter Utilities
 * 
 * Utilities for filtering and managing trade history from multiple sources
 * (legacy marketplace and Seaport)
 * 
 * Requirements: 11.3, 11.4
 */

import type { TradeHistory } from '@/lib/marketplace-service';

export type TradeSource = 'legacy' | 'seaport' | 'all';

export interface TradeWithSource extends TradeHistory {
  source?: 'legacy' | 'seaport';
}

/**
 * Filter trades by source
 * 
 * @param trades - Array of trades with source information
 * @param filter - Source filter ('legacy', 'seaport', or 'all')
 * @returns Filtered array of trades
 */
export function filterTradesBySource(
  trades: TradeWithSource[],
  filter: TradeSource
): TradeWithSource[] {
  if (filter === 'all') {
    return trades;
  }

  return trades.filter(trade => trade.source === filter);
}

/**
 * Get trade count by source
 * 
 * @param trades - Array of trades with source information
 * @returns Object with counts for each source
 */
export function getTradeCountBySource(trades: TradeWithSource[]): {
  legacy: number;
  seaport: number;
  total: number;
} {
  const legacy = trades.filter(t => t.source === 'legacy').length;
  const seaport = trades.filter(t => t.source === 'seaport').length;

  return {
    legacy,
    seaport,
    total: trades.length
  };
}

/**
 * Get total volume by source
 * 
 * @param trades - Array of trades with source information
 * @returns Object with volume for each source
 */
export function getVolumeBySource(trades: TradeWithSource[]): {
  legacy: number;
  seaport: number;
  total: number;
} {
  const legacyVolume = trades
    .filter(t => t.source === 'legacy')
    .reduce((sum, t) => sum + parseFloat(t.price), 0);

  const seaportVolume = trades
    .filter(t => t.source === 'seaport')
    .reduce((sum, t) => sum + parseFloat(t.price), 0);

  return {
    legacy: legacyVolume,
    seaport: seaportVolume,
    total: legacyVolume + seaportVolume
  };
}

/**
 * Sort trades by timestamp (most recent first)
 * 
 * @param trades - Array of trades
 * @returns Sorted array of trades
 */
export function sortTradesByTimestamp(trades: TradeWithSource[]): TradeWithSource[] {
  return [...trades].sort((a, b) => b.timestamp - a.timestamp);
}
