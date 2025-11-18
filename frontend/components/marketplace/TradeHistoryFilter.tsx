/**
 * TradeHistoryFilter Component
 * 
 * Provides filtering controls for trade history to separate legacy marketplace
 * trades from Seaport trades.
 * 
 * Requirements: 11.3, 11.4
 */

'use client';

import React from 'react';
import { Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { TradeSource } from '@/lib/utils/marketplace-trade-filter';

export interface TradeHistoryFilterProps {
  currentFilter: TradeSource;
  onFilterChange: (filter: TradeSource) => void;
  tradeCounts?: {
    legacy: number;
    seaport: number;
    total: number;
  };
  className?: string;
}

export function TradeHistoryFilter({
  currentFilter,
  onFilterChange,
  tradeCounts,
  className
}: TradeHistoryFilterProps) {
  const filterOptions: Array<{ value: TradeSource; label: string; icon: string }> = [
    { value: 'all', label: 'All Trades', icon: '📊' },
    { value: 'legacy', label: 'Legacy Marketplace', icon: '🏛️' },
    { value: 'seaport', label: 'Seaport', icon: '🌊' }
  ];

  const currentOption = filterOptions.find(opt => opt.value === currentFilter);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            'flex items-center gap-2 transition-all hover:scale-105',
            className
          )}
          aria-label="Filter trade history by source"
        >
          <Filter className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">
            {currentOption?.icon} {currentOption?.label}
          </span>
          <span className="sm:hidden">Filter</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Filter by Source</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {filterOptions.map(option => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => onFilterChange(option.value)}
            className={cn(
              'flex items-center justify-between cursor-pointer',
              currentFilter === option.value && 'bg-accent'
            )}
          >
            <span className="flex items-center gap-2">
              <span aria-hidden="true">{option.icon}</span>
              <span>{option.label}</span>
            </span>
            {tradeCounts && (
              <span className="text-xs text-muted-foreground ml-2">
                {option.value === 'all'
                  ? tradeCounts.total
                  : option.value === 'legacy'
                  ? tradeCounts.legacy
                  : tradeCounts.seaport}
              </span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default TradeHistoryFilter;
