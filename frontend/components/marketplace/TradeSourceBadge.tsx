/**
 * TradeSourceBadge Component
 * 
 * Displays a badge indicating whether a trade came from the legacy marketplace
 * or the new Seaport marketplace.
 * 
 * Requirements: 11.2, 11.5
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface TradeSourceBadgeProps {
  source: 'legacy' | 'seaport';
  className?: string;
}

export function TradeSourceBadge({ source, className }: TradeSourceBadgeProps) {
  const isLegacy = source === 'legacy';

  return (
    <Badge
      variant={isLegacy ? 'secondary' : 'default'}
      className={cn(
        'text-xs font-medium',
        isLegacy && 'bg-gray-500/10 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400 border-gray-300 dark:border-gray-600',
        !isLegacy && 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 border-blue-300 dark:border-blue-600',
        className
      )}
    >
      {isLegacy ? '🏛️ Legacy Trade' : '🌊 Seaport Trade'}
    </Badge>
  );
}

export default TradeSourceBadge;
