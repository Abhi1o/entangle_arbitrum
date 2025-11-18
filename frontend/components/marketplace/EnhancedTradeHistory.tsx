/**
 * EnhancedTradeHistory Component
 * 
 * Trade history component with filtering support for legacy and Seaport trades.
 * Combines trades from both sources and allows users to filter by source.
 * 
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */

'use client';

import React, { useState, useMemo } from 'react';
import TradeHistoryTable from './TradeHistoryTable';
import { TradeHistoryFilter } from './TradeHistoryFilter';
import {
  filterTradesBySource,
  getTradeCountBySource,
  type TradeSource,
  type TradeWithSource
} from '@/lib/utils/marketplace-trade-filter';
import type { CreatorTokenInfo } from '@/lib/marketplace-service';

export interface EnhancedTradeHistoryProps {
  trades: TradeWithSource[];
  creatorToken: CreatorTokenInfo;
  itemsPerPage?: number;
  onLoadMore?: () => Promise<void>;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  showFilter?: boolean;
  defaultFilter?: TradeSource;
}

export function EnhancedTradeHistory({
  trades,
  creatorToken,
  itemsPerPage = 5,
  onLoadMore,
  hasMore = false,
  isLoadingMore = false,
  showFilter = true,
  defaultFilter = 'all'
}: EnhancedTradeHistoryProps) {
  const [currentFilter, setCurrentFilter] = useState<TradeSource>(defaultFilter);

  // Calculate trade counts by source
  const tradeCounts = useMemo(() => getTradeCountBySource(trades), [trades]);

  // Filter trades based on current filter
  const filteredTrades = useMemo(
    () => filterTradesBySource(trades, currentFilter),
    [trades, currentFilter]
  );

  return (
    <div className="space-y-4">
      {/* Filter Controls */}
      {showFilter && trades.length > 0 && (
        <div className="flex justify-end">
          <TradeHistoryFilter
            currentFilter={currentFilter}
            onFilterChange={setCurrentFilter}
            tradeCounts={tradeCounts}
          />
        </div>
      )}

      {/* Trade History Table */}
      <TradeHistoryTable
        trades={filteredTrades}
        creatorToken={creatorToken}
        itemsPerPage={itemsPerPage}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        showSourceBadge={currentFilter === 'all'}
      />
    </div>
  );
}

export default EnhancedTradeHistory;
